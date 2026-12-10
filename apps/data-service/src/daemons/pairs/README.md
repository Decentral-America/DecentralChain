# Data Service Pairs Daemon in Docker

## About the image
This Docker image contains scripts and configs to run the DecentralChain Pairs Daemon. The image is focused on work with pairs precalculation.

Container downloads source code and configuration files from the [repository](https://github.com/Decentral-America/DecentralChain/tree/main/apps/data-service) and runs it.  
 
## Requirements ⚠️

1. PostgreSQL 10 database with a table structure found in [Decentral-America/blockchain-postgres-sync](https://github.com/Decentral-America/blockchain-postgres-sync)
2. Downloaded and continuously updated blockchain data in the database
2. Docker for running the service in a container

## Running the image

The simplest way to run a container:
```
docker run -e PGHOST=*** -e PGDATABASE=*** -e PGUSER=*** -e PGPASSWORD=*** -it ghcr.io/decentral-america/data-service:pairs-daemon
```

**You can run container with environment variables:**

|Env variable|Default|Required|Description|
|------------|-------|--------|-----------|
|`PGHOST`||YES|Postgres host address|
|`PGPORT`|`5432`|NO|Postgres port|
|`PGDATABASE`||YES|Postgres database name|
|`PGUSER`||YES|Postgres user name|
|`PGPASSWORD`||YES|Postgres password|
|`PGPOOLSIZE`|`20`|NO|Postgres pool size|
|`PGSTATEMENTTIMEOUT`|`25000`|NO|Postgres statement timeout in ms (`0` or `false` disables)|
|`LOG_LEVEL`|`info`|NO|Log level `['info','warn','error']`|
|`PAIRS_UPDATE_INTERVAL`|`2500`|NO|Minimum daemon update time. If time is exceeded, the next iteration starts immediately|
|`PAIRS_UPDATE_TIMEOUT`|`20000`|NO|If the update time is exceeded, the daemon terminates|

`PGPOOLSIZE` is used by the `pg-pool` library to determine Postgres connection pool size per NodeJS process instance. A good value depends on your server and db configuration and can be found empirically. You can leave it at the default value to start with.

## Health

After every successful rebuild the daemon rewrites a marker file (`PAIRS_HEALTH_FILE`, default `/tmp/pairs-daemon.ok`, see `health.ts`). The container healthcheck in infra `compose/data-service.yml` fails when the marker is older than 5 minutes, so a daemon that is alive but no longer updating the `pairs` table is reported unhealthy.
