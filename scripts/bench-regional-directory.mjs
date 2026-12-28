// node scripts/bench-regional-directory.mjs db67bbe0f91
// Compare one cold phone directory and subsequent searches in each area.
// Calendar, data and coordinates are identical on both sides. File reads,
// pack preparation and cross-area joins are outside the timed section.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { calendar, withCalendar } from '../public/phone/transit/calendar.js';
import { preparePack } from '../public/phone/transit/catalog.js';
import { findStops } from '../public/phone/transit/directory.js';
import { joinAreas, linkedAreas } from '../public/phone/transit/network.js';

const baseline = process.argv[2];
if (!/^[0-9a-f]{7,40}$/i.test(baseline ?? '')) throw Error('Supply a trusted baseline commit hash');
const root = new URL('../', import.meta.url);
const directory = 'public/phone/transit/directory.js';
const source = execFileSync('git', ['show', baseline + ':' + directory], {
  cwd: fileURLToPath(root), encoding: 'utf8'
}).replace(/from '([^']+)'/g, (_, name) => "from '" + new URL(name, new URL(directory, root)).href + "'");
const old = await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));
globalThis.document = { baseURI: 'https://offline.invalid/' };
const { match } = await import('../public/phone/phone.js');
delete globalThis.document;

// Previous phone predicate, before skipping conversion for literal queries.
const initials = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
const cho = s => s.replace(/[가-힣]/g, c => initials[Math.floor((c.charCodeAt(0) - 44032) / 588)]);
const norm = s => s.toLowerCase().replace(/\s+/g, '');
const originalMatch = (s, q) => !q || norm(s).includes(q) || cho(norm(s)).includes(q);

const load = id => JSON.parse(readFileSync(new URL('public/data/regional-transit/' + id + '.json', root)));
const date = calendar('2026-12-22');
function open(id) {
  const pack = preparePack(load(id), id, (lat, lon) =>
    [(lon - 126.978) * 88237.38064104556, (37.5665 - lat) * 110950]);
  return id.startsWith('kr-') ? withCalendar(pack, date) : pack;
}

const totals = { directories: 0, queries: 0, beforeMs: 0, afterMs: 0 };
const native = s => s;
function compare(pack) {
  const center = pack.stops[pack.stops.length >> 1];
  // New exact station and terminal aliases have separate functional tests.
  // Only compare existing search forms with identical semantics here.
  const cases = [
    ['터미널', ''], ['정류소', ''], ['ㅎㄱ', ''], ['학교', ''], ['35', ''],
    [center.id, ''], ['', 'rail'], ['', 'port'], ['', 'coach']
  ];
  function run(key, find, predicate) {
    const start = performance.now();
    const result = cases.map(([q, filter]) => find(pack, center, q, native, predicate, filter, 'board', 420));
    totals[key] += performance.now() - start;
    return result;
  }
  const before = () => run('beforeMs', old.findStops, originalMatch);
  const after = () => run('afterMs', findStops, match);
  if (totals.directories % 2) assert.deepEqual(after(), before(), pack.id);
  else assert.deepEqual(before(), after(), pack.id);
  totals.queries += cases.length;
  totals.directories++;
}

const { regions } = load('index');
for (const [i, region] of regions.entries()) {
  const pack = open(region.id);
  compare(pack);
  if (i % 8) continue;
  const neighbor = linkedAreas(regions, region.id)[0];
  if (!neighbor) continue;
  const joined = joinAreas(pack, open(neighbor.id));
  compare(joined);
  compare(joined.views[1]);
}
console.log({ node: process.version, baseline, regions: regions.length, ...totals });
