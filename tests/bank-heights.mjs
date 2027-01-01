// Run the same freshness check as test:street in the affected CI shard.
import { execFileSync } from 'node:child_process';

execFileSync(process.execPath, ['scripts/build-bank-heights.mjs', '--check'], { stdio:'inherit' });
