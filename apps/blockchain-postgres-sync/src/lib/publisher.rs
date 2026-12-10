//! Redis pub/sub publisher — fired after each committed `PostgreSQL` transaction.
//!
//! After each Postgres commit the publisher sends two event classes to Redis:
//!
//! **State events** (`topic://state/{address}/{key}`):
//!   1. `SET`   — caches the current value so late subscribers get it on first read.
//!   2. `SADD topic://state-index/{address}` — records the key in its address's
//!      index set, so multi-topic subscriptions resolve per address instead of
//!      scanning the keyspace. State keys are never deleted, so neither are entries.
//!   3. `PUBLISH` — fans the update to active WebSocket subscribers in real time.
//!
//! **Transaction events** (`topic://transactions?type=all&address={addr}`):
//!   - `PUBLISH` only — no prior state to cache; subscribers receive the raw tx JSON.
//!   - Matches the channel scheme used by wavesplatform/wx-websocket-api, so the
//!     ws-api's `psubscribe("topic://*")` picks these up with no code changes.
//!
//! All Redis operations are fire-and-forget: failures are logged at WARN and skipped.
//! Each command is bounded by a timeout and the client reconnects on its own, so a
//! Redis outage costs the events published during it, never the indexing loop.

use crate::proto::dcc::data_entry::Value;
use base64::{Engine, engine::general_purpose::STANDARD as BASE64};
use fred::clients::Pipeline;
use fred::interfaces::{ClientLike, KeysInterface, PubsubInterface, SetsInterface};
use fred::prelude::*;
use std::sync::atomic::{AtomicU64, Ordering};
use std::time::Duration;

/// How long one Redis command may take before it is counted as failed.
const COMMAND_TIMEOUT: Duration = Duration::from_secs(5);

/// Upper bound of the exponential backoff between reconnection attempts.
const MAX_RECONNECT_DELAY_MS: u32 = 5_000;

/// Redis commands that failed (or could not be queued) since process start.
static PUBLISH_ERRORS: AtomicU64 = AtomicU64::new(0);

fn count_error() {
    PUBLISH_ERRORS.fetch_add(1, Ordering::Relaxed);
}

/// Prometheus exposition of `bps_redis_publish_errors_total` (alert `BpsRedisPublishErrors`).
#[must_use]
pub fn error_metrics() -> String {
    let errors = PUBLISH_ERRORS.load(Ordering::Relaxed);
    format!(
        "# HELP bps_redis_publish_errors_total Redis commands BPS failed to execute.\n\
         # TYPE bps_redis_publish_errors_total counter\n\
         bps_redis_publish_errors_total {errors}\n"
    )
}

/// Prefix of a concrete state channel/key: `topic://state/{address}/{key}`.
const STATE_PREFIX: &str = "topic://state/";

/// Redis set listing every state key BPS has written for one address.
///
/// Returns `None` when `channel` is not a concrete `topic://state/{address}/{key}`.
#[must_use]
pub fn state_index_key(channel: &str) -> Option<String> {
    let rest = channel.strip_prefix(STATE_PREFIX)?;
    let (address, key) = rest.split_once('/')?;
    if address.is_empty() || key.is_empty() {
        return None;
    }
    Some(format!("topic://state-index/{address}"))
}

/// A single data-entry change to publish to Redis.
#[derive(Debug)]
pub struct DataEntryEvent {
    /// Redis channel and key: `topic://state/{base58_address}/{key}`
    pub channel: String,
    /// JSON representation of the value (see [`value_to_json`]).
    pub value: String,
}

/// A single confirmed transaction to broadcast on Redis.
///
/// One `TxEvent` may publish to multiple channels — one per involved address
/// × topic type (e.g. `type=all` and `type=transfer`).
#[derive(Debug)]
pub struct TxEvent {
    /// `topic://transactions?type=…&address=…` channels to publish on.
    pub channels: Vec<String>,
    /// JSON payload — format matches the DCC node REST API response.
    pub value: String,
}

/// Async Redis publisher backed by a single persistent connection.
///
/// `Client` (not `Pool`) is used because PUBLISH and SET are stateless
/// and fred's `Pool` does not implement `PubsubInterface`.
/// Cloning shares the same underlying connection (fred clients are `Arc`-backed).
#[derive(Clone)]
pub struct Publisher {
    client: Client,
}

impl Publisher {
    /// Connect to Redis and initialise the client.
    ///
    /// Accepts a Redis URL (`redis://:password@host:port/`) but immediately
    /// parses it into a typed `Config` so the password string is not retained
    /// in memory longer than necessary and never appears in formatted output.
    ///
    /// # Errors
    ///
    /// Returns an error if the URL is invalid or the initial connection fails.
    pub async fn new(url: &str) -> Result<Self, fred::error::Error> {
        // Parse into typed config immediately; the URL string is dropped.
        let parsed = Config::from_url(url)?;
        let config = Config {
            server: parsed.server,
            username: parsed.username,
            password: parsed.password,
            ..Config::default()
        };
        // fred's defaults neither reconnect nor time commands out, so a publish issued after a
        // lost connection stays pending forever and stalls the caller, the indexing loop.
        let client = Builder::from_config(config)
            .set_policy(ReconnectPolicy::new_exponential(
                0, // retry without limit
                100,
                MAX_RECONNECT_DELAY_MS,
                2,
            ))
            .with_performance_config(|performance| {
                performance.default_command_timeout = COMMAND_TIMEOUT;
            })
            .build()?;
        client.init().await?;
        tracing::info!("Redis publisher connected");
        Ok(Self { client })
    }

    /// Publish a batch of data-entry changes to Redis.
    ///
    /// For each event, one pipeline (a single round trip, commands applied in order):
    /// - `SET` stores the current value so new subscribers see it on first read.
    /// - `SADD` records the key in its address's state index (see [`state_index_key`]).
    /// - `PUBLISH` notifies active WebSocket subscribers in real time.
    ///
    /// Because the commands share one connection and are queued in this order, a
    /// subscriber reacting to the `PUBLISH` can already read the value and index entry.
    /// Failures are logged at WARN level and skipped — they do not propagate.
    pub async fn publish_batch(&self, events: &[DataEntryEvent]) {
        for event in events {
            let pipeline = self.client.pipeline();
            let ops = match Self::queue_state_event(&pipeline, event).await {
                Ok(ops) => ops,
                Err(e) => {
                    count_error();
                    tracing::warn!(channel = %event.channel, error = %e, "Redis pipeline build failed; continuing");
                    continue;
                }
            };
            let results = pipeline.try_all::<fred::types::Value>().await;
            for (op, result) in ops.iter().zip(results) {
                if let Err(e) = result {
                    count_error();
                    tracing::warn!(channel = %event.channel, op, error = %e, "Redis command failed; continuing");
                }
            }
        }
    }

    /// Queues SET, SADD (concrete state keys only) and PUBLISH for `event` on
    /// `pipeline`, in that order. Queueing only buffers in memory; command errors
    /// are reported per command by `try_all`. Returns the queued command names.
    async fn queue_state_event(
        pipeline: &Pipeline<Client>,
        event: &DataEntryEvent,
    ) -> Result<Vec<&'static str>, fred::error::Error> {
        let mut ops = Vec::with_capacity(3);
        // No TTL: blockchain state is permanent.
        pipeline
            .set::<(), _, _>(&event.channel, &event.value, None, None, false)
            .await?;
        ops.push("SET");
        if let Some(index_key) = state_index_key(&event.channel) {
            pipeline.sadd::<(), _, _>(index_key, &event.channel).await?;
            ops.push("SADD state index");
        }
        pipeline
            .publish::<(), _, _>(&event.channel, &event.value)
            .await?;
        ops.push("PUBLISH");
        Ok(ops)
    }

    /// Broadcast confirmed transactions to all subscribed WebSocket clients.
    ///
    /// Publishes to every channel in each `TxEvent`. No `SET` — transactions
    /// are point-in-time events, not queryable state.
    pub async fn publish_tx_batch(&self, events: &[TxEvent]) {
        for event in events {
            for channel in &event.channels {
                if let Err(e) = self
                    .client
                    .publish::<i64, _, _>(channel, &event.value)
                    .await
                {
                    count_error();
                    tracing::warn!(channel = %channel, error = %e, "Redis tx PUBLISH failed; continuing");
                }
            }
        }
    }
}

/// Serialise a protobuf data-entry value to a JSON string.
///
/// Format matches what the DCC REST API returns for individual data entries:
/// - Integer → bare number: `42`
/// - Boolean → `true` / `false`
/// - String  → JSON-quoted string: `"hello"`
/// - Binary  → `"base64:<standard-b64>"`
/// - Deleted (None) → `null` (the WebSocket API filters these as tombstones)
#[must_use]
pub fn value_to_json(value: Option<&Value>) -> String {
    match value {
        None => "null".to_owned(),
        Some(Value::IntValue(n)) => n.to_string(),
        Some(Value::BoolValue(b)) => b.to_string(),
        Some(Value::StringValue(s)) => {
            serde_json::to_string(s).unwrap_or_else(|_| "null".to_owned())
        }
        Some(Value::BinaryValue(b)) => {
            format!("\"base64:{}\"", BASE64.encode(b))
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::sync::Arc;
    use std::sync::atomic::{AtomicBool, AtomicUsize};
    use tokio::io::{AsyncBufReadExt, AsyncWriteExt, BufReader};
    use tokio::net::{TcpListener, TcpStream};

    // ── Redis outages ─────────────────────────────────────────────────────────
    // A publish must never block the consumer loop: on testnet, 2026-12-10, a Redis
    // restart left the next PUBLISH pending forever and indexing stopped for 12 h.

    /// Minimal RESP server: answers every command, or none while `mute` is set.
    struct FakeRedis {
        publishes: Arc<AtomicUsize>,
        mute: Arc<AtomicBool>,
        accept: tokio::task::JoinHandle<()>,
    }

    impl FakeRedis {
        async fn start(port: u16) -> (Self, u16) {
            let listener = TcpListener::bind(("127.0.0.1", port)).await.expect("bind");
            let port = listener.local_addr().expect("local addr").port();
            let publishes = Arc::new(AtomicUsize::new(0));
            let mute = Arc::new(AtomicBool::new(false));
            let (seen, muted) = (publishes.clone(), mute.clone());
            let accept = tokio::spawn(async move {
                // Dropped with this task, which closes every open connection.
                let mut connections = tokio::task::JoinSet::new();
                while let Ok((socket, _)) = listener.accept().await {
                    connections.spawn(Self::serve(socket, seen.clone(), muted.clone()));
                }
            });
            let server = Self {
                publishes,
                mute,
                accept,
            };
            (server, port)
        }

        async fn serve(socket: TcpStream, publishes: Arc<AtomicUsize>, mute: Arc<AtomicBool>) {
            let (read, mut write) = socket.into_split();
            let mut lines = BufReader::new(read).lines();
            while let Ok(Some(header)) = lines.next_line().await {
                let Some(args) = header
                    .strip_prefix('*')
                    .and_then(|n| n.parse::<usize>().ok())
                else {
                    return;
                };
                let mut command = Vec::with_capacity(args);
                for _ in 0..args {
                    let _length = lines.next_line().await;
                    let Ok(Some(arg)) = lines.next_line().await else {
                        return;
                    };
                    command.push(arg.to_ascii_uppercase());
                }
                if mute.load(Ordering::SeqCst) {
                    continue;
                }
                let reply: &[u8] = match command.first().map(String::as_str) {
                    Some("PING") => b"+PONG\r\n",
                    Some("PUBLISH") => {
                        publishes.fetch_add(1, Ordering::SeqCst);
                        b":0\r\n"
                    }
                    Some("SADD") => b":1\r\n",
                    _ => b"+OK\r\n",
                };
                if write.write_all(reply).await.is_err() {
                    return;
                }
            }
        }

        async fn stop(self) {
            self.accept.abort();
            let _ = self.accept.await;
        }
    }

    fn one_tx() -> Vec<TxEvent> {
        vec![TxEvent {
            channels: vec!["topic://transactions?type=all&address=3MA".to_owned()],
            value: "{}".to_owned(),
        }]
    }

    async fn publisher_for(port: u16) -> Publisher {
        Publisher::new(&format!("redis://127.0.0.1:{port}"))
            .await
            .expect("connect to the fake server")
    }

    #[tokio::test(flavor = "multi_thread")]
    async fn publish_returns_and_recovers_after_redis_restarts() {
        let (server, port) = FakeRedis::start(0).await;
        let publisher = publisher_for(port).await;
        publisher.publish_tx_batch(&one_tx()).await;
        assert_eq!(server.publishes.load(Ordering::SeqCst), 1);

        server.stop().await;
        tokio::time::timeout(
            Duration::from_secs(15),
            publisher.publish_tx_batch(&one_tx()),
        )
        .await
        .expect("a publish during an outage must return");

        let (restarted, _) = FakeRedis::start(port).await;
        tokio::time::timeout(Duration::from_secs(30), async {
            while restarted.publishes.load(Ordering::SeqCst) == 0 {
                publisher.publish_tx_batch(&one_tx()).await;
                tokio::time::sleep(Duration::from_millis(200)).await;
            }
        })
        .await
        .expect("publishing must resume once Redis is back");
    }

    #[tokio::test(flavor = "multi_thread")]
    async fn publish_returns_when_redis_stops_replying() {
        let (server, port) = FakeRedis::start(0).await;
        let publisher = publisher_for(port).await;
        server.mute.store(true, Ordering::SeqCst);

        let events = vec![DataEntryEvent {
            channel: "topic://state/3MA/key".to_owned(),
            value: "1".to_owned(),
        }];
        tokio::time::timeout(Duration::from_secs(15), publisher.publish_batch(&events))
            .await
            .expect("a publish to a stalled Redis must return");
    }

    // ── value_to_json — happy-path and edge cases ─────────────────────────────

    #[test]
    fn error_metrics_exposes_the_counter() {
        count_error();
        let text = error_metrics();
        assert!(text.contains("# TYPE bps_redis_publish_errors_total counter\n"));
        assert!(text.contains("\nbps_redis_publish_errors_total 1\n"));
    }

    // ── state_index_key ──────────────────────────────────────────────────────

    #[test]
    fn state_index_key_is_per_address() {
        assert_eq!(
            state_index_key("topic://state/3MA/some/key").as_deref(),
            Some("topic://state-index/3MA")
        );
    }

    #[test]
    fn state_index_key_rejects_non_state_channels() {
        assert_eq!(state_index_key("topic://transactions?type=all"), None);
        assert_eq!(state_index_key("topic://state//k"), None);
        assert_eq!(state_index_key("topic://state/3MA"), None);
    }

    #[test]
    fn value_to_json_none_is_null() {
        assert_eq!(value_to_json(None), "null");
    }

    #[test]
    fn value_to_json_integer_positive() {
        assert_eq!(value_to_json(Some(&Value::IntValue(42))), "42");
    }

    #[test]
    fn value_to_json_integer_negative() {
        assert_eq!(value_to_json(Some(&Value::IntValue(-1))), "-1");
    }

    #[test]
    fn value_to_json_integer_zero() {
        assert_eq!(value_to_json(Some(&Value::IntValue(0))), "0");
    }

    #[test]
    fn value_to_json_integer_max() {
        assert_eq!(
            value_to_json(Some(&Value::IntValue(i64::MAX))),
            i64::MAX.to_string()
        );
    }

    #[test]
    fn value_to_json_bool_true() {
        assert_eq!(value_to_json(Some(&Value::BoolValue(true))), "true");
    }

    #[test]
    fn value_to_json_bool_false() {
        assert_eq!(value_to_json(Some(&Value::BoolValue(false))), "false");
    }

    #[test]
    fn value_to_json_string_plain() {
        assert_eq!(
            value_to_json(Some(&Value::StringValue("hello".to_owned()))),
            r#""hello""#
        );
    }

    #[test]
    fn value_to_json_string_with_special_chars() {
        // serde_json escapes quotes and backslashes — verify round-trip fidelity.
        let raw = r#"say "hi" \ bye"#;
        let json = value_to_json(Some(&Value::StringValue(raw.to_owned())));
        let parsed: String = serde_json::from_str(&json).expect("valid JSON string");
        assert_eq!(
            parsed, raw,
            "round-trip: JSON → parse must restore original"
        );
    }

    #[test]
    fn value_to_json_string_empty() {
        assert_eq!(
            value_to_json(Some(&Value::StringValue(String::new()))),
            r#""""#
        );
    }

    #[test]
    fn value_to_json_binary_is_base64_prefixed() {
        let bytes = vec![0u8, 1, 2, 255];
        let result = value_to_json(Some(&Value::BinaryValue(bytes.clone())));
        // Must be a JSON string starting with base64:
        assert!(
            result.starts_with(r#""base64:"#),
            "must start with base64: prefix"
        );
        assert!(result.ends_with('"'), "must be quoted");

        // Round-trip: strip prefix and quotes, decode base64, compare bytes.
        let inner = &result[r#""base64:"#.len()..result.len() - 1];
        let decoded = BASE64.decode(inner).expect("valid base64");
        assert_eq!(
            decoded, bytes,
            "round-trip: base64 decode must restore original bytes"
        );
    }

    #[test]
    fn value_to_json_binary_empty() {
        let result = value_to_json(Some(&Value::BinaryValue(vec![])));
        assert_eq!(result, r#""base64:""#);
    }
}
