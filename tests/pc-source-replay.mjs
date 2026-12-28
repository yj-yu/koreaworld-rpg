// Play the game's own source in a browser once a night and compare the rules and pictures the PC version takes from it.
// About three minutes, so the rules in scripts/ci-tests.mjs pick it for a PR only when this file changes.
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { npm } from '../scripts/lib/npm.mjs';

const system='/usr/bin/google-chrome'; // GitHub's runners
const CHROME_PATH=process.env.CHROME_PATH || process.env.CHROMIUM_PATH || (existsSync(system) ? system : '');
const run=spawnSync(npm[0],[...npm[1],'run','-s','pc:source:check','--','--trace'],{encoding:'utf8',maxBuffer:64<<20,env:{...process.env,CHROME_PATH}});
if (run.status!==0) { console.error((run.stdout+run.stderr).slice(-6000)); process.exit(1); }
console.log('PASS The browser and the PC version agree on today\'s source.');
