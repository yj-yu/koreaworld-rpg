// Offline checks on the published planner and the public bus stop sequences.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createTransitRouter } from '../public/journey/transit-router.js';
import { loadRegional } from '../public/journey/transit-panel.js';
import { SEOUL_ORIGIN } from '../src/districts.js';
import { regionalServices } from '../public/metro/metro-service.js';
import { METRO_DATA } from '../public/journey/metro-data.js';
import { regionalEntrances } from '../public/journey/regional-entrances.js';
import { regionalStations, entrancePoint } from '../public/metro/metro-path.js';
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
const { stations: points, route, regionalDepartures, resolve } = createTransitRouter(seoul, data);
// The route panel and in-game station must agree on the first entrance.
{
  const geo = read('public/props-ext/regional-metro.json');
  const physical = regionalStations(METRO_DATA, geo);
  const rail = data.stations.filter(s => s.lines.every(line => data.lines[line].mode !== 'bus'));
  const mapped = regionalEntrances([...points.values()], SEOUL_ORIGIN);
  assert.equal(rail.length, 374);
  assert.equal(physical.length, 193);
  assert.equal(physical.length, METRO_DATA.stations.length);
  assert.equal(mapped.size, physical.length);
  // Neither the bus stops nor any stations loaded from the capital region
  // can steal a match. Input order must not choose among ambiguous stops.
  assert.deepEqual(mapped, regionalEntrances(rail.slice().reverse(), SEOUL_ORIGIN));
  const counts = {};
  let entrances = 0, estimates = 0, maxOffset = 0;
  const { lat, lon, kx, kz } = SEOUL_ORIGIN;
  for (const [i, metro] of physical.entries()) {
    const [name, city, , coords] = METRO_DATA.stations[i];
    assert.equal(metro.id, city + i);
    assert.equal(metro.name, name);
    // Station prompts and the map title append 역 to the short label.
    assert.equal(metro.labelName + '역', name.endsWith('역') ? name : name + '역');
    assert.deepEqual(metro.entries.flatMap(e => e.slice(1, 3)), coords);
    for (const [si] of metro.entries) {
      assert.equal(geo.s[si][0], name);
      assert.equal(geo.s[si][4], city);
    }
    const [, x, z, yaw, , est] = metro.entries[0];
    assert.deepEqual([metro.x, metro.z, metro.exitX, metro.exitZ], [x, z, x, z]);
    assert.equal(entrancePoint({ x, z, yaw: yaw * Math.PI / 180, scale: 1 }, metro).z, 2.6);
    // Independently locate the closest rail station serving all of the
    // walkable lines, including cities with multiple same-name stations.
    const distance = s =>
      Math.hypot((s.lon - lon) * kx - x, (lat - s.lat) * kz - z);
    const nearest = rail.filter(s => s.region === city && metro.lines.every(l => s.lines.includes(l)))
      .sort((a, b) => distance(a) - distance(b))[0];
    assert.deepEqual(mapped.get(nearest.id), { id: metro.id, x, z, lines: metro.lines }, city + '/' + name);
    counts[city] = (counts[city] || 0) + 1;
    entrances += metro.entries.length;
    estimates += est;
    maxOffset = Math.max(maxOffset, distance(nearest));
  }
  assert.deepEqual(counts, { busan: 96, daegu: 55, gwangju: 20, daejeon: 22 });
  assert.equal(entrances, 931);
  assert.equal(estimates, 5);
  assert.ok(maxOffset < 350);
  const merged = rail.filter(s => resolve(s.id) !== s.id);
  assert.equal(merged.length, 88);
  assert.ok(merged.every(s => s.region === 'incheon' && !mapped.has(s.id)));
  assert.equal(rail.length - merged.length - mapped.size, 93);
  // All seven walkable services follow the planner order in either direction.
  // Daegu has eight extra planner stops without a walkable entrance.
  const services = regionalServices(METRO_DATA, physical);
  assert.equal(services.length, 7);
  const plannerIds = new Map([...mapped].map(([id, station]) => [station.id, id]));
  for (const { line, stops } of services) {
    const pairs = data.links[line];
    const route = [pairs[0][0], ...pairs.map(edge => edge[1])];
    const served = route.filter(id => mapped.has(id));
    const actual = stops.map(id => plannerIds.get(id));
    if (served[0] !== actual[0]) served.reverse();
    assert.deepEqual(served, actual, line);
    assert.equal(route.length - served.length, line.startsWith('대구') ? 4 : 0);
  }
  for (const id of ['kr-i26k6-8016', 'kr-i26k6-8001', 'kr-i26k6-8005']) {
    assert.equal(mapped.has(id), false, '동해선 ' + points.get(id).name);
  }
  const dongnae = points.get('kr-s2601-125');
  assert.equal(mapped.get(dongnae.id).id, 'busan0');
  const asList = [dongnae];
  assert.equal(regionalEntrances(asList, null).size, 0);
  assert.equal(regionalEntrances(asList, { ...SEOUL_ORIGIN, kz: NaN }).size, 0);
  for (const rows of [
    [], [null], [dongnae, { ...dongnae, id: 'second' }],
    [{ ...dongnae, lines: ['동해'] }], [{ ...dongnae, lines: null }],
    [{ ...dongnae, lat: null }], [{ ...dongnae, lon: dongnae.lon + .02 }],
    [{ ...dongnae, region: 'daegu' }], [{ ...dongnae, name: '동래역' }],
  ]) assert.equal(regionalEntrances(rows, SEOUL_ORIGIN).size, 0);
}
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

const names = line => byLine[line].map(id => points.get(resolve(id)).name);
const byName = (line, name) => {
  const station = byLine[line].find(id => points.get(resolve(id)).name === name);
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
// Routes 5001 and 5002 both end at Kkotbawi but have different return stops.
// Walk from each drop-off to the return platform. Only the latter lists departures.
for (const number of [5001, 5002, 5003, 5004, 5005]) {
  const lines = Object.values(data.lines).filter(l => l.name === '울산 ' + number);
  const away = lines.find(l => l.stops[0] === 'USB196015416');
  const home = lines.find(l => l.towards === 'USB196015415');
  assert.ok(away && home, 'both directions of Ulsan ' + number);
  const end = away.stops.at(-1), start = home.stops[0];
  assert.equal(points.get(end).name.replace(/\(종점\)$/, ''), points.get(start).name.replace(/\(기점\)$/, ''));
  assert.deepEqual(regionalDepartures(end, 720, 1), []);
  assert.deepEqual(regionalDepartures(start, 720, 1).map(x => x.line), [home.id]);
  const trip = route(end, home.towards, { minute: 720 });
  assert.ok(trip, away.name + ' return from the terminal');
  assert.deepEqual(trip.legs.map(leg => leg.line), [null, home.id]);
  assert.deepEqual(trip.legs[0].ids, [end, start]);
  assert.ok(trip.legs[0].minutes > 1 && trip.legs[0].minutes < 2);
  assert.equal(trip.transfers, 0);
  assert.deepEqual(tripLines(away.stops[0], start), [away.id, null]);
}
// Opposing platforms at Mureungni used to require an 85 or 258 minute detour.
// Walking must not combine the two stop boards or reverse the one-way bus.
const mureung = ['JEB406001568', 'JEB406001567'];
for (const [a, b] of [mureung, mureung.toReversed()]) {
  const trip = route(a, b, { minute: 480 });
  assert.deepEqual(trip.ids, [a, b]);
  assert.deepEqual(trip.legs.map(leg => leg.line), [null]);
  assert.equal(trip.transfers, 0);
  assert.ok(trip.minutes > 1 && trip.minutes < 2);
  assert.deepEqual(regionalDepartures(a, 480, 1).map(x => x.line).sort(), [...points.get(a).lines].sort());
}
assert.deepEqual(data.walks, [...bus.walks, ...bus.oppositeStops]);
assert.ok(bus.oppositeStops.some(pair => pair.includes('USB195026323') && pair.includes('USB195026324')));
// Topyeong shares a name, but the two stops serve different bus numbers.
assert.ok(!data.walks.some(pair => pair.includes('JEB406001592') && pair.includes('JEB406001593')));
const jeju = 'jeju-405410111';
assert.equal(names(jeju).length, 23);
// The first bus is on the road at 08:00, still 37 minutes from Goseong.
// Don't send a rider to catch it upstream and ride back past their own stop.
const goseong = 'JEB406001088', sinsan = 'JEB406001057';
const firstWait = at => regionalDepartures(goseong, at, 1).find(x => x.line === jeju).wait;
assert.equal(firstWait(384), null);
assert.equal(firstWait(385), 132);
assert.equal(firstWait(480), 37);
assert.deepEqual(route(goseong, sinsan, { minute: 480 }).ids, [goseong, sinsan]);
// At Sinchon, boarding the same airport bus farther up the route used to
// beat the direct trip by a floating point rounding error.
const airport = route('JEB405000242', 'JEB405002101', { minute: 480 });
assert.deepEqual(airport.legs.map(l => l.line), ['jeju-405410112', null]);
assert.equal(airport.transfers, 0);
assert.equal(airport.ids.length, new Set(airport.ids).size);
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
// The shared station keeps Incheon 2's 01:03 close even after resolving the ID.
{
  const [a, b] = data.links['인천2'][0];
  const [first, last, regular] = data.lines['인천2'].hours[0];
  assert.equal(last, 1503);
  const calls = at => regionalDepartures(a, at, 1).find(x => x.to === resolve(b) && x.line === '인천2');
  assert.deepEqual(regionalDepartures(a, 720, 1), regionalDepartures(resolve(a), 720, 1));
  assert.equal(calls(720).wait, Math.round(regular / 2));
  assert.equal(calls(first - 5).wait, 5);
  assert.equal(calls(last - 1440).wait, 0);
  assert.equal(calls(last - 1439).wait, null);
  assert.equal(route(a, b, { day: 1, minute: last - 1440 }).legs[0].departure, last);
  assert.equal(route(a, b, { day: 1, minute: last - 1439 }), null);
}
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
