import { writeFileSync } from 'node:fs';

/**
 * Liveness marker of the pairs daemon (ECO-2122). The daemon rewrites this file after every
 * successful table rebuild; the container healthcheck (infra compose/data-service.yml) fails when the
 * file is older than a few update intervals, i.e. when the daemon is alive but no longer updating
 * (hung query, lost database, revoked grant). The default is on the tmpfs the container mounts.
 */
export const healthFilePath = (env: NodeJS.ProcessEnv = process.env): string =>
  env['PAIRS_HEALTH_FILE'] || '/tmp/pairs-daemon.ok';

/** Records a successful update. Never throws: a marker that cannot be written must not stop the daemon. */
export const touchHealthFile = (file: string = healthFilePath()): void => {
  try {
    // Owner-only: the healthcheck runs as the same user.
    writeFileSync(file, `${new Date().toISOString()}\n`, { mode: 0o600 });
  } catch {
    // The healthcheck then reports unhealthy, which is the right signal for an unwritable marker.
  }
};
