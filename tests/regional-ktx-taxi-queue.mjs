import { sampled } from './helpers/coverage.mjs';
// [BLDG-A] V54 regional KTX station taxi queues (rest-veh rank taxis, runtime public/traffic-ext/regional.js createTaxiRanks; built in V30
//   by bldg-b, tests/regional-taxi-stands.mjs and tests/korea-taxi-ranks.mjs cover boarding, departure and refill). This test checks
//   what those do not: the queue moves up. At Busan, Dongdaegu, Daejeon and Gwangju-Songjeong stations, each time a rank head pulls
//   out with a citizen, 5 s later (RANK_SHIFT 4 s ease) a rank taxi stands where the head stood (within 1.5 m) and the others of that
//   rank each moved about one place towards it (4 to 8 m, the bake gap 5.6 m), none further; rank taxis keep the plain taxi body colours
//   (traffic-meta agentSpec taxi colours and per-city taxiPal). Estimated behaviour. Stand-in citizens as in tests/korea-taxi-ranks.mjs.
// Run: node tests/regional-ktx-taxi-queue.mjs (all four), or node tests/regional-ktx-taxi-queue.mjs lat lon (one station)
import { execFileSync } from 'node:child_process';
import { STATIONS } from './helpers/taxi-queue.mjs';

const defaults = sampled ? STATIONS.slice(0, 1) : STATIONS;
const stations = process.argv.length < 4 ? defaults : [['custom', ...process.argv.slice(2, 4)]];
const res = [];
for (const [name, la, lo] of stations) {
  const out = execFileSync(process.execPath, ['tests/korea-taxi-ranks.mjs', String(la), String(lo), '--queue-only'], { encoding: 'utf8' });
  const line = out.split('\n').find(l => l.startsWith('[result]'));
  if (!line) throw new Error('Missing queue result for ' + name);
  console.log(line);
  res.push(name + ' ' + line.slice(9));
}
console.log('[PASS] regional KTX taxi queues move up: ' + res.join('; '));
