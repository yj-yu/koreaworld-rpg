// A rebuild of the far building file must keep the podium sizes set by scripts/patch-landmark-podiums.mjs.
import { execFileSync } from 'node:child_process';
execFileSync(process.execPath, ['scripts/patch-landmark-podiums.mjs', '--check'], { stdio: 'inherit' });
console.log('landmark-podiums ok');
