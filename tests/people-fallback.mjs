// The built game without any pack of the realistic people: the city runs without them and asks again later, no error, and with the switch off not one new file.
// Runs where dist is (the build job). The checks with the packs: PEOPLE_PACKS=<folder> node scripts/people-check.mjs
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

if (!existsSync('dist/index.html')) { console.log('[SKIP] people-fallback: no build'); process.exit(0); }
const chrome = process.env.CHROMIUM_PATH || ['/usr/bin/google-chrome', '/opt/pw-browsers/chromium'].find(existsSync);
const r = spawnSync(process.execPath, ['scripts/people-check.mjs', 'off', 'missing'], { stdio: 'inherit', env: { ...process.env, ...(chrome && { CHROMIUM_PATH: chrome }) } });
assert.equal(r.status, 0, 'the game does not cope without the packs');
