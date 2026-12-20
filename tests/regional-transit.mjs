// Offline checks on the published planner and the public bus stop sequences.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createTransitRouter } from '../public/journey/transit-router.js';
import { loadRegional } from '../public/journey/transit-panel.js';
import { parkedIn } from '../public/props-ext/alley-life.js';

const read = f => JSON.parse(fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8'));
const data = read('public/data/regional-transit.json');
const seoul = read('public/data/subway-stations.json');
const bus = read('data/transit/regional-bus.json');
// The phone and subway panel should share a single fetch on a hosted subpath.
// A failed first attempt must not make the other entry point permanently empty.
{
  const { document, fetch } = globalThis;
  const requests = [];
  try {
    globalThis.document = { baseURI: 'https://example.org/ko-op/' };
    globalThis.fetch = async url => {
      requests.push(url.href);
      return requests.length === 1 ? new Response(null, { status: 503 }) : Response.json(data);
    };
    assert.equal(await loadRegional(), null);
    const phone = loadRegional();
    assert.equal(loadRegional(), phone);
    assert.deepEqual(await phone, data);
    assert.equal(await loadRegional(), await phone);
    assert.deepEqual(requests, Array(2).fill('https://example.org/ko-op/data/regional-transit.json'));
  } finally {
    globalThis.fetch = fetch;
    if (document === undefined) delete globalThis.document;
    else globalThis.document = document;
  }
}
const { stations: points, route, regionalDepartures } = createTransitRouter(seoul, data);
const byLine = {};
for (const [id, links] of Object.entries(data.links)) {
  // Each source pattern here is in sequence, including lines with nonsequential station IDs.
  const seq = byLine[id] = [links[0][0]];
  for (const [a, b] of links) {
    assert.equal(a, seq.at(-1), 'discontinuous route: ' + id);
    seq.push(b);
  }
  if (data.lines[id].mode === 'metro') {
    assert.ok(data.seconds[id].every(t => t >= 30 && t <= 1800), 'missing rail timings: ' + id);
  }
}

const names = line => byLine[line].map(id => points.get(id).name);
const byName = (line, name) => {
  const station = byLine[line].find(id => points.get(id).name === name);
  assert.ok(station, line + ' missing ' + name);
  return station;
};
// Same-name stations in different parts of Busan must not create shortcuts.
for (const name of ['동래', '부전', '좌천']) {
  assert.notEqual(byName('부산1', name), byName('동해', name));
}
assert.equal(byName('부산1', '동래'), byName('부산4', '동래'));
assert.equal(points.get(byName('동해', '동래')).est, 1);
assert.equal(byName('부산1', '서면'), byName('부산2', '서면'));
assert.equal(byName('부산2', '사상'), byName('부산김해', '사상'));
assert.equal(byName('부산3', '거제'), byName('동해', '거제'));
assert.deepEqual(names('동해').slice(5, 8), ['안락', '부산원동', '재송']);
assert.equal(byName('대구2', '청라언덕'), byName('대구3', '청라언덕'));
assert.equal(byName('대구1', '동대구역'), byName('대경', '동대구역'));
assert.equal(names('대구1').at(-1), '하양');
assert.deepEqual([names('대전1')[0], names('대전1').at(-1)], ['판암', '반석']);
assert.deepEqual([names('광주1')[0], names('광주1').at(-1)], ['녹동', '평동']);
assert.deepEqual(names('인천1').slice(0, 4), ['검단호수공원', '신검단중앙', '아라', '계양']);
assert.equal(byName('인천1', '인천시청'), byName('인천2', '인천시청'));
assert.equal(byName('인천1', '부평'), byName('1', '부평'));
assert.equal(byName('인천2', '석남'), byName('7', '석남'));
assert.equal(byName('인천1', '계양'), byName('공항', '계양'));
assert.deepEqual(names('1').slice(0, 4), ['온수', '역곡', '소사', '부천']);
assert.deepEqual(names('7').slice(0, 2), ['온수', '까치울']);
assert.deepEqual(names('공항').slice(0, 2), ['김포공항', '계양']);
const tripLines = (a, b) => route(a, b, { mode: 'fewest' }).legs.map(l => l.line);
assert.deepEqual(tripLines(byName('부산1', '노포'), byName('부산2', '해운대')), ['부산1', '부산2']);
assert.deepEqual(tripLines(byName('대구1', '하양'), byName('대구2', '영남대')), ['대구1', '대구2']);
assert.deepEqual(tripLines(byName('인천1', '검단호수공원'), 'gimpo-airport'), ['인천1', '공항']);
assert.equal(route(byName('광주1', '공항'), byName('대전1', '시청')), null);

for (const r of bus.routes) {
  const line = Object.values(data.lines).find(l => l.code === String(r.id));
  assert.deepEqual(line.stops, r.stops);
  assert.deepEqual(data.oneWay[line.id], data.links[line.id]);
  assert.equal(line.towards, r.stops.at(-1));
  assert.ok(line.estimatedSeconds);
  assert.deepEqual(line.hours, r.hours.length === 3 ? r.hours : Array(3).fill(r.hours[0]));
  for (const [index, minutes] of r.timepoints || []) {
    const modeled = data.seconds[line.id].slice(0, index).reduce((a, b) => a + b, 0);
    assert.equal(modeled, Math.round(minutes * 60), line.id + ' timing point drift');
  }
}
const taehwa = byName('동해', '태화강');
for (const stop of ['USB193012313', 'USB193012314']) {
  assert.ok(data.walks.some(pair => pair.includes(taehwa) && pair.includes(stop)));
}
assert.deepEqual(tripLines(taehwa, 'USB196015415'), [null, 'ulsan-196000456']);
assert.deepEqual(tripLines('USB196015416', taehwa), ['ulsan-196000455', null]);
const jeju = 'jeju-405410111';
assert.equal(names(jeju).length, 23);
assert.equal(data.seconds[jeju].reduce((a, b) => a + b), 142 * 60);
assert.equal(data.lines[jeju].hours[0][1], 19 * 60 + 10, 'late short turns do not reach Namwon');
assert.deepEqual(tripLines('JEB405002101', 'JEB406001604'), [jeju]);
// The last service can still pick up riders downstream after it left the terminal.
const stops = data.lines[jeju].stops;
const board = (index, minute) => regionalDepartures(stops.at(index), minute, 1).find(e => e.line === jeju);
assert.equal(board(0, 405).wait, 10);
assert.equal(board(0, 1151).wait, null);
assert.equal(board(-1, 720), undefined);
const offset = data.seconds[jeju].slice(0, 8).reduce((a, b) => a + b) / 60;
const late = 1150 + offset - 2;
assert.equal(board(8, late).to, stops[9]);
assert.equal(board(8, late).wait, 2);
assert.equal(board(8, late + 3).wait, null);
const ride = route(stops[8], stops.at(-1), { minute: late });
assert.equal(ride.legs[0].line, jeju);
assert.ok(Math.abs(ride.arrival - (1150 + 142)) < .001);
assert.equal(ride.legs[0].scheduled, false);
assert.equal(ride.legs[0].offsets.length, ride.ids.length);
assert.deepEqual(regionalDepartures('seoul-stn', 720, 1), []);
// Visiting Ulsan station used to fetch nonexistent adjacent parking files.
const originalFetch = globalThis.fetch, lib = globalThis.__koopLib, requests = [];
try {
  globalThis.__koopLib = { assetUrl: path => path };
  globalThis.fetch = async path => {
    requests.push(path);
    return new Response(fs.readFileSync(new URL('../public/' + path, import.meta.url)));
  };
  const ulsan = points.get('USB196015416');
  const x = Math.floor((ulsan.lon - 126.978) * 88237.38064 / 500);
  const z = Math.floor((37.5665 - ulsan.lat) * 110950 / 500);
  await Promise.all([parkedIn(x, z), parkedIn(x, z + 1), parkedIn(x, z - 1)]);
  assert.deepEqual(requests, [], 'Ulsan should not request Seoul parking tiles');
  assert.ok((await parkedIn(0, 0)).length > 0, 'still loads available parking in Seoul');
  const listed = new Set(read('public/data/parked-tiles.json').parking.split(','));
  assert.equal(requests.length, 4);
  assert.equal(new Set(requests).size, 4);
  for (const path of requests) {
    assert.ok(path.endsWith('.bin'), path);
    assert.ok(listed.has(path.split('/p_')[1].slice(0, -4)), path);
  }
} finally {
  globalThis.fetch = originalFetch;
  if (lib) globalThis.__koopLib = lib;
  else delete globalThis.__koopLib;
}
console.log('Regional planner OK:', data.stations.length, 'stops,', Object.keys(data.lines).length, 'services');
