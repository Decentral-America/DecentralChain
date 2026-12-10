// typedoc 0.28.20 calls Minimatch#matchOne to decide which directories to walk. The workspace pins
// minimatch 11 (advisory fix), which no longer has it; the public partial match does the same job.
// Loaded with --import before typedoc. Delete when typedoc supports minimatch 11.
import { Minimatch } from 'minimatch';

Minimatch.prototype.matchOne ??= function matchOne(segments) {
  return this.match(segments.join('/'), true);
};
