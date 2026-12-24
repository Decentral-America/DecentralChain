# syntax=docker/dockerfile:1

# ─── Stage 1: build ──────────────────────────────────────────────────────────
# renovate: image=rust tag=1.100
FROM rust:1.100@sha256:d8efef4176c256ac3b3a94cb964ce570e37906df5a818b4e8a0993a886b5932f AS builder
WORKDIR /app

# Install build-time system deps (protoc for tonic-prost-build, libpq for diesel)
RUN apt-get update && \
    apt-get install -y --no-install-recommends \
        protobuf-compiler \
        libpq-dev && \
    rm -rf /var/lib/apt/lists/*

# Cache dependencies separately from source (layer invalidated only on Cargo.* change)
COPY Cargo.toml Cargo.lock ./
COPY build.rs ./
COPY proto/ ./proto/
COPY migrations/ ./migrations/
# Create a stub lib so `cargo build` resolves deps without compiling our src
RUN mkdir -p src/bin src/lib && \
    echo 'fn main() {}' > src/bin/consumer.rs && \
    echo 'fn main() {}' > src/bin/migration.rs && \
    echo '' > src/lib/lib.rs && \
    cargo build --release --locked && \
    rm -rf src

COPY src/ ./src/
# Force re-compile of our crate (timestamps on stub artefacts are newer)
RUN touch src/lib/lib.rs src/bin/consumer.rs src/bin/migration.rs && \
    cargo build --release --locked

# ─── Stage 2: runtime ────────────────────────────────────────────────────────
# renovate: image=debian tag=13-slim
FROM debian:13-slim@sha256:faa19aad47c2bab02ff384beff2e98af8a452d6a089015a639b502e123d48979 AS runtime
WORKDIR /app

LABEL org.opencontainers.image.source="https://github.com/Decentral-America/blockchain-postgres-sync" \
      org.opencontainers.image.description="Blockchain-to-PostgreSQL sync daemon for DecentralChain" \
      org.opencontainers.image.licenses="Apache-2.0" \
      org.opencontainers.image.vendor="Decentral America"

# Cache-bust: the registry build cache would otherwise replay an old OS-package upgrade.
# CI passes a value that changes every run, so this layer (and the cheap ones after it) is rebuilt.
ARG OS_PKG_EPOCH=unset
RUN echo "OS package epoch: ${OS_PKG_EPOCH}" && \
    apt-get update && \
    apt-get upgrade -y && \
    apt-get install -y --no-install-recommends \
        ca-certificates \
        curl \
        libpq5 && \
    rm -rf /var/lib/apt/lists/*

# Non-root user for security
RUN useradd --system --no-create-home --uid 1001 --shell /bin/false app

COPY --from=builder /app/target/release/consumer ./consumer
COPY --from=builder /app/target/release/migration ./migration
COPY --from=builder /app/migrations ./migrations/
# Healthcheck helper (bash /dev/tcp). curl stays for one release: the infra compose healthchecks still use it.
COPY --chmod=0755 scripts/healthcheck.sh /usr/local/bin/bps-healthcheck

USER app

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
    CMD ["/usr/local/bin/bps-healthcheck", "/health"]

CMD ["./consumer"]
