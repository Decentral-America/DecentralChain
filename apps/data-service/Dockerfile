# syntax=docker/dockerfile:1.7

# =============================================================================
# Build from the monorepo root:
#   docker build -f apps/data-service/Dockerfile -t decentralchain/data-service:latest .
# =============================================================================

# -----------------------------------------------------------------------------
# Workspace manifests: the package.json of every app and of e2e, nothing else.
# pnpm-lock.yaml records every workspace project, and pnpm 12 refuses a frozen
# install when a recorded project's package.json is missing. Copying only the
# manifests keeps the install valid without pulling the other apps' sources, and
# this stage's output changes only when a manifest does, so the cache holds.
# -----------------------------------------------------------------------------
# renovate: image=node tag=26-alpine
FROM node:26-alpine@sha256:5f34ae846dc28d3666d2929d94301a3cf79ca946c36f467525ee869dfb171e33 AS manifests
WORKDIR /src
COPY apps ./apps
COPY e2e ./e2e
RUN for f in apps/*/package.json e2e/package.json; do \
      mkdir -p "/out/${f%/*}" && cp "$f" "/out/$f"; \
    done

# -----------------------------------------------------------------------------
# Stage 1: builder
# Installs all workspace dependencies, builds SDK packages and the data-service,
# then uses `pnpm deploy` to produce a fully self-contained deployment directory.
# -----------------------------------------------------------------------------
# renovate: image=node tag=26-alpine
FROM node:26-alpine@sha256:5f34ae846dc28d3666d2929d94301a3cf79ca946c36f467525ee869dfb171e33 AS builder

# Install system deps required for native build tools (e.g. node-gyp) and git
# (git is required by pnpm lifecycle scripts during install)
RUN apk add --no-cache python3 make g++ git

WORKDIR /workspace

# Enable Corepack so pnpm version is driven by package.json#packageManager
RUN npm install -g corepack@0.37.0 && corepack enable

# Copy workspace manifests and all package sources.
# Copying all packages (not just direct deps) avoids fragile enumeration of
# transitive workspace dependencies and mirrors the scanner Dockerfile pattern.
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY tsconfig.base.json biome.json nx.json .node-version ./
# vitest.base.config.ts is imported by all 22 package vitest.config.ts files via
# relative paths (../../../vitest.base.config). Without it the @nx/vitest plugin
# fails to process package vitest configs during project graph construction.
COPY vitest.base.config.ts ./
COPY scripts ./scripts
COPY tools ./tools
COPY packages ./packages
# Every workspace manifest first (see the manifests stage), then this app's source.
COPY --from=manifests /out/ ./
COPY apps/data-service ./apps/data-service

# git init is required because pnpm prepare scripts (lefthook) call git rev-parse
RUN --mount=type=cache,id=pnpm,target=/pnpm/store git init && pnpm install --frozen-lockfile \
      --filter . --filter './packages/**' --filter ./apps/data-service

# Build the data-service and all its workspace dependencies via Nx task graph
RUN pnpm nx run data-service:build --skip-nx-cache

# `pnpm deploy --prod` creates a self-contained directory with:
#   - Production node_modules (no devDependencies)
#   - Workspace dependencies resolved and inlined
#   - The package directory contents (including dist/)
# --legacy bypasses ERR_PNPM_DEPLOY_NONINJECTED_WORKSPACE (pnpm v10+ requirement)
RUN pnpm --filter @decentralchain/data-service deploy --legacy --prod /app/standalone

# -----------------------------------------------------------------------------
# Stage 2: production
# Minimal runtime image — no build tools, no source, no dev dependencies.
# -----------------------------------------------------------------------------
# renovate: image=node tag=26-alpine
FROM node:26-alpine@sha256:5f34ae846dc28d3666d2929d94301a3cf79ca946c36f467525ee869dfb171e33 AS production

# Apply Alpine security fixes published after the base image was built. CI changes OS_PKG_EPOCH every
# run so the registry build cache cannot replay an old upgrade.
ARG OS_PKG_EPOCH=unset
RUN echo "OS package epoch: ${OS_PKG_EPOCH}" && apk upgrade --no-cache

# Security: run as non-root
RUN addgroup -S dcc && adduser -S -G dcc -u 1001 dcc

WORKDIR /app

# Copy only the standalone deployment from the builder
COPY --from=builder --chown=dcc:dcc /app/standalone .

# node:24-alpine ships npm's own bundled node_modules (tar, brace-expansion,
# sigstore, ip-address, etc.) as part of the base image. This service never
# invokes npm at runtime (started via `node dist/index.mjs`), so those vendored
# packages are pure unused surface — remove them rather than wait on upstream
# alpine/npm patches for CVEs in code that never executes here.
RUN rm -rf /usr/local/lib/node_modules/npm

USER dcc

# Health check — GET /health returns {"status":"ok"} with HTTP 200.
# Production deployments set PORT=8080 via the compose environment block.
HEALTHCHECK --interval=30s --timeout=10s --start-period=30s --retries=3 \
  CMD wget -qO- "http://localhost:${PORT:-3000}/health" || exit 1

# Production port is 8080 (set via PORT env var). 3000 is the default fallback
# for local development without the compose PORT override.
EXPOSE 3000

ENV NODE_ENV=production

# Default: run the API server.
# Override CMD to run the pairs daemon:
#   docker run ... node dist/daemons/pairs/index.mjs
CMD ["node", "dist/index.mjs"]
