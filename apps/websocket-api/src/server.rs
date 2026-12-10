use axum::{
    Router,
    extract::{
        ConnectInfo, State,
        ws::{WebSocket, WebSocketUpgrade},
    },
    http::{HeaderMap, StatusCode},
    response::{IntoResponse, Response},
    routing::get,
};
use prometheus::{Encoder, TextEncoder};
use std::net::{IpAddr, Ipv4Addr, SocketAddr};
use std::sync::Arc;
use std::time::Duration;
use tokio::sync::{Semaphore, oneshot};
use tower_http::request_id::{MakeRequestUuid, PropagateRequestIdLayer, SetRequestIdLayer};
use tower_http::trace::TraceLayer;

use crate::client::{Clients, Topics};
use crate::error::Error;
use crate::limits::{self, IpConnectionLimiter};
use crate::metrics::REGISTRY;
use crate::repo::Repo;
use crate::shard::Sharded;
use crate::websocket;

/// How long a multi-topic subscribe waits for a resolution permit before it is
/// refused with the subscription-limit error.
const MULTITOPIC_PERMIT_TIMEOUT: Duration = Duration::from_secs(2);
/// Per-connection multi-topic subscribe budget: at most this many per window.
const MULTITOPIC_SUBSCRIBES_PER_WINDOW: usize = 10;
const MULTITOPIC_SUBSCRIBE_WINDOW: Duration = Duration::from_secs(10);

pub struct ServerConfig {
    pub port: u16,
    pub client_ping_interval: u64,
    pub client_ping_failures_threshold: u16,
    pub graceful_shutdown_duration: Duration,
    pub max_connections: u32,
    pub max_connections_per_ip: u32,
    pub max_subscriptions_per_client: u32,
    pub max_indirect_subtopics_per_client: u32,
    pub multitopic_resolve_concurrency: u32,
}

pub struct ServerOptions {
    pub client_ping_interval: Duration,
    pub client_ping_failures_threshold: usize,
    pub max_connections: u32,
    pub max_connections_per_ip: u32,
    pub max_subscriptions_per_client: u32,
    pub max_indirect_subtopics_per_client: u32,
    pub multitopic_resolve_concurrency: u32,
}

struct AppState<R: Repo + 'static> {
    repo: Arc<R>,
    clients: Arc<Sharded<Clients>>,
    topics: Arc<Topics>,
    options: Arc<websocket::HandleConnectionOptions>,
    shutdown_signal: tokio::sync::mpsc::Sender<()>,
    connection_semaphore: Arc<Semaphore>,
    ip_limiter: Arc<IpConnectionLimiter>,
}

// Manual Clone implementation so we don't require R: Clone —
// Arc<R> is always Clone regardless of whether R is.
impl<R: Repo + 'static> Clone for AppState<R> {
    fn clone(&self) -> Self {
        Self {
            repo: Arc::clone(&self.repo),
            clients: Arc::clone(&self.clients),
            topics: Arc::clone(&self.topics),
            options: Arc::clone(&self.options),
            shutdown_signal: self.shutdown_signal.clone(),
            connection_semaphore: Arc::clone(&self.connection_semaphore),
            ip_limiter: Arc::clone(&self.ip_limiter),
        }
    }
}

pub fn start<R: Repo + 'static>(
    port: u16,
    repo: Arc<R>,
    clients: Arc<Sharded<Clients>>,
    topics: Arc<Topics>,
    options: ServerOptions,
    shutdown_signal: tokio::sync::mpsc::Sender<()>,
) -> (
    oneshot::Sender<()>,
    impl std::future::Future<Output = Result<(), Error>>,
) {
    let handle_opts = Arc::new(websocket::HandleConnectionOptions {
        ping_interval: options.client_ping_interval,
        ping_failures_threshold: options.client_ping_failures_threshold,
        max_subscriptions_per_client: usize::try_from(options.max_subscriptions_per_client)
            .unwrap_or(usize::MAX),
        max_indirect_subtopics_per_client: usize::try_from(
            options.max_indirect_subtopics_per_client,
        )
        .unwrap_or(usize::MAX),
        multitopic_permits: Arc::new(Semaphore::new(
            usize::try_from(options.multitopic_resolve_concurrency).unwrap_or(1),
        )),
        multitopic_permit_timeout: MULTITOPIC_PERMIT_TIMEOUT,
        max_multitopic_subscribes_per_window: MULTITOPIC_SUBSCRIBES_PER_WINDOW,
        multitopic_subscribe_window: MULTITOPIC_SUBSCRIBE_WINDOW,
    });

    let max_conn = usize::try_from(options.max_connections).unwrap_or(usize::MAX);
    let max_per_ip = usize::try_from(options.max_connections_per_ip).unwrap_or(usize::MAX);
    let state = AppState {
        repo,
        clients,
        topics,
        options: handle_opts,
        shutdown_signal,
        connection_semaphore: Arc::new(Semaphore::new(max_conn)),
        ip_limiter: IpConnectionLimiter::new(max_per_ip),
    };

    // Layer order: first .layer() call = outermost = first to process the request.
    // SetRequestId runs first (assigns the ID), then Propagate forwards it in headers,
    // then TraceLayer sees the request with the ID already present in the span.
    let app = Router::new()
        .route("/ws", get(ws_handler::<R>))
        .route("/metrics", get(metrics_handler))
        .route("/health", get(health_handler::<R>))
        .with_state(state)
        .layer(SetRequestIdLayer::x_request_id(MakeRequestUuid))
        .layer(PropagateRequestIdLayer::x_request_id())
        .layer(TraceLayer::new_for_http());

    // BIND_ADDR (optional) restricts the listener, e.g. 127.0.0.1 behind a reverse proxy.
    let bind_ip = match std::env::var("BIND_ADDR") {
        Ok(v) => v
            .parse::<IpAddr>()
            .map_err(|e| Error::ConfigValidation(format!("BIND_ADDR {v:?}: {e}"))),
        Err(_) => Ok(IpAddr::V4(Ipv4Addr::UNSPECIFIED)),
    };
    let addr = SocketAddr::from((
        *bind_ip
            .as_ref()
            .unwrap_or(&IpAddr::V4(Ipv4Addr::UNSPECIFIED)),
        port,
    ));
    tracing::info!(%addr, "WebSocket server listening");

    let (stop_tx, stop_rx) = oneshot::channel::<()>();

    let server_fut = async move {
        bind_ip?;
        let listener = tokio::net::TcpListener::bind(addr)
            .await
            .map_err(|e| Error::ConfigValidation(format!("bind {addr}: {e}")))?;

        axum::serve(
            listener,
            app.into_make_service_with_connect_info::<SocketAddr>(),
        )
        .with_graceful_shutdown(async move {
            let _ = stop_rx.await;
        })
        .await
        .map_err(|e| Error::ConfigValidation(format!("server error: {e}")))?;

        Ok(())
    };

    (stop_tx, server_fut)
}

/// Largest inbound WebSocket message accepted from a client. Client messages are small JSON
/// subscribe/unsubscribe/ping requests, so 64 KiB is far above any legitimate use while bounding
/// per-connection memory. A larger message closes the connection (tungstenite "message too long").
pub const MAX_WS_MESSAGE_BYTES: usize = 64 * 1024;
/// Largest single inbound WebSocket frame; equal to the message cap so fragmentation cannot evade it.
pub const MAX_WS_FRAME_BYTES: usize = MAX_WS_MESSAGE_BYTES;

async fn ws_handler<R: Repo + 'static>(
    ws: WebSocketUpgrade,
    ConnectInfo(peer): ConnectInfo<SocketAddr>,
    headers: HeaderMap,
    State(state): State<AppState<R>>,
) -> Response {
    let request_id = headers
        .get("x-request-id")
        .and_then(|v| v.to_str().ok())
        .map(str::to_owned);

    // Per-client-IP cap first, so one client cannot take every global slot.
    let ip = limits::client_ip(peer, &headers);
    let Some(ip_guard) = state.ip_limiter.try_acquire(ip) else {
        tracing::warn!(%ip, active = state.ip_limiter.active(ip), "per-IP connection limit reached; rejecting WebSocket connection");
        return StatusCode::TOO_MANY_REQUESTS.into_response();
    };

    // Reject with 503 when at capacity — prevent memory/fd exhaustion.
    let permit = match Arc::clone(&state.connection_semaphore).try_acquire_owned() {
        Ok(p) => p,
        Err(_) => {
            tracing::warn!("connection limit reached; rejecting new WebSocket connection");
            return StatusCode::SERVICE_UNAVAILABLE.into_response();
        }
    };

    ws.max_message_size(MAX_WS_MESSAGE_BYTES)
        .max_frame_size(MAX_WS_FRAME_BYTES)
        .on_upgrade(move |socket| async move {
            // Hold the global permit and the per-IP slot for the lifetime of this connection.
            let _permit = permit;
            let _ip_guard = ip_guard;
            handle_upgraded::<R>(socket, state, request_id).await;
        })
}

async fn handle_upgraded<R: Repo + 'static>(
    socket: WebSocket,
    state: AppState<R>,
    request_id: Option<String>,
) {
    if let Err(e) = websocket::handle_connection(
        socket,
        state.clients,
        state.topics,
        state.repo,
        (*state.options).clone(),
        request_id,
        state.shutdown_signal,
    )
    .await
    {
        tracing::error!(error = %e, "WebSocket connection error");
    }
}

async fn health_handler<R: Repo + 'static>(State(state): State<AppState<R>>) -> StatusCode {
    match tokio::time::timeout(Duration::from_secs(2), state.repo.ping()).await {
        Ok(Ok(())) => StatusCode::OK,
        Ok(Err(e)) => {
            tracing::warn!(error = %e, "health check: Redis ping failed");
            StatusCode::SERVICE_UNAVAILABLE
        }
        Err(_) => {
            tracing::warn!("health check: Redis ping timed out");
            StatusCode::SERVICE_UNAVAILABLE
        }
    }
}

async fn metrics_handler() -> impl IntoResponse {
    let encoder = TextEncoder::new();

    let mut buf = Vec::new();
    if let Err(e) = encoder.encode(&REGISTRY.gather(), &mut buf) {
        tracing::error!(error = %e, "failed to encode custom metrics");
        return (StatusCode::INTERNAL_SERVER_ERROR, "metrics encoding error").into_response();
    }

    let mut output = match String::from_utf8(buf) {
        Ok(s) => s,
        Err(e) => {
            tracing::error!(error = %e, "custom metrics produced non-UTF-8 output");
            return (StatusCode::INTERNAL_SERVER_ERROR, "metrics encoding error").into_response();
        }
    };

    let mut buf = Vec::new();
    if let Err(e) = encoder.encode(&prometheus::gather(), &mut buf) {
        tracing::error!(error = %e, "failed to encode default metrics");
        return (StatusCode::INTERNAL_SERVER_ERROR, "metrics encoding error").into_response();
    }
    if let Ok(s) = String::from_utf8(buf) {
        output.push_str(&s);
    }

    (
        [(
            axum::http::header::CONTENT_TYPE,
            "text/plain; version=0.0.4",
        )],
        output,
    )
        .into_response()
}
