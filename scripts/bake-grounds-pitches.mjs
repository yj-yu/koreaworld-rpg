#!/usr/bin/env node
// Sports pitches and running tracks outside Seoul -> public/data/grounds/pitches_*.bin (public/grounds/pitches/format.js).
//   Input: data/grounds/pitches.json.gz, tracks.json.gz (scripts/fetch-overture-grounds.py; OpenStreetMap through Overture, ODbL 1.0).
//   MEASURED: place, outline, sport, surface, floodlight, as far as the map names them. ESTIMATED: the sport of a pitch without one (flag in its row), the way a
//   ball park looks if its outline is square, lanes, courts within a ring and their fences.
//   scripts/lib/grounds/pitches/: sport.mjs tags, guess.mjs pitches without a sport, fit.mjs courts and lines, lap.mjs tracks, ballpark.mjs, trim.mjs and near.mjs what
//   stands in the way, overlap.mjs pitches on each other, infield.mjs, edges.mjs, places.mjs what the game has already.
// Use: node scripts/bake-grounds-pitches.mjs [--check]
import { pathToFileURL } from 'node:url';
import { SURFACES, encodePitch } from '../public/grounds/pitches/format.js';
import { ARROW, COURTS, FAN, FIELDS, LANE } from '../public/grounds/pitches/sizes.js';
import { korea, O } from './lib/korea-cells.mjs';
import { lcAt } from './lib/korea-landcover.mjs';
import { writeGroup } from './lib/grounds/pack.mjs';
import { ballpark } from './lib/grounds/pitches/ballpark.mjs';
import { fenceOf, widen } from './lib/grounds/pitches/edges.mjs';
import { layCourts, layField } from './lib/grounds/pitches/fit.mjs';
import { guess } from './lib/grounds/pitches/guess.mjs';
import { fieldOf } from './lib/grounds/pitches/infield.mjs';
import { lapFrom } from './lib/grounds/pitches/lap.mjs';
import { round, schoolBy } from './lib/grounds/pitches/near.mjs';
import { local, settle, shelf } from './lib/grounds/pitches/overlap.mjs';
import { readPlaces } from './lib/grounds/pitches/places.mjs';
import { USUAL, sportsOf, surfaceOf } from './lib/grounds/pitches/sport.mjs';
import { isOpen, trim } from './lib/grounds/pitches/trim.mjs';
import { centroid, placer, smallestRect } from './lib/grounds/shapes.mjs';
import { readGrounds } from './lib/grounds/source.mjs';

const TURN = 2 * Math.PI;
const WATER = 13;
const LARGE = 170;  // metres: more is no single pitch; rows of courts and ranges can be longer
const ROUND = 9;    // metres round a pitch that are looked at as well, for the room round its lines

const isWater = r => {
  const at = placer(r);
  return [[0, 0], [.3, .3], [-.3, .3], [.3, -.3], [-.3, -.3]].filter(([u, v]) => lcAt(...at(u * r.long, v * r.wide).map(q => Math.round(q / 10) * 10)) === WATER).length >= 3;
};
const inKorea = (x, z) => korea(O.lon + x / O.kx, O.lat - z / O.kz);

/** A ring that is no rectangle becomes one of the same area in its middle */
function rectOf(points, fill) {
  const r = smallestRect(points);
  if (!r || r.fill >= fill) return r;
  const [x, z] = centroid(points);
  const k = Math.sqrt(r.fill);
  return { ...r, x, z, long: r.long * k, wide: r.wide * k };
}

function parkOf(points, near) {
  const b = ballpark(points);
  if (!b || b.radius < 38) return null;
  const yaw = (Math.atan2(-Math.cos(b.axis), -Math.sin(b.axis)) + TURN) % TURN;
  const [ax, az] = [Math.cos(b.axis), Math.sin(b.axis)];
  for (let radius = Math.min(122, b.radius); radius > b.radius * .72 && radius > 38; radius *= .97) {
    // the corner may move towards the outfield, where a road runs close behind home
    for (const inset of [0, 3, 6]) {
      const [x, z] = [b.x + ax * inset, b.z + az * inset];
      const taken = () => {
        for (let d = 0; d < radius + 3; d += 3) {
          const [e, n] = [Math.min(d, radius), Math.max(1, Math.ceil(d * Math.PI / 12))];
          for (let i = -n; i <= n; i++) {
            const a = b.axis + i / n * Math.PI / 4;
            if (near.blocked(x + e * Math.cos(a), z + e * Math.sin(a))) return true;
          }
        }
        return near.corners.some(([p, q]) => {
          const along = (p - x) * ax + (q - z) * az;
          return Math.hypot(p - x, q - z) < radius && along > Math.hypot(p - x, q - z) * Math.SQRT1_2;
        });
      };
      if (!taken()) return { x: x + ax * FAN.middle * radius, z: z + az * FAN.middle * radius, yaw, long: radius, wide: radius, radius };
    }
  }
  return null;
}

/** The end of a range that is farther from buildings gets the targets: they stand at -u */
function rangeOf(rect, near) {
  const range = ARROW(rect.long);
  if (!range) return null;
  const at = placer(rect);
  const crowd = e => {
    const [x, z] = at(e * rect.long / 2, 0);
    return Math.min(...near.built.map(P => Math.hypot(P[0] - x, P[1] - z)), 200);
  };
  return { ...rect, yaw: crowd(-1) < crowd(1) - .01 ? rect.yaw + Math.PI : rect.yaw, range };
}

/** The pitch of a mapped ring, or the reason why there is none */
function pitchOf(s, places) {
  const sports = sportsOf(s.tags);
  if (sports[0] === 'other') return 'no pitch of the ground';
  if (sports[0] === 'running') return null; // goes to the tracks
  if (s.tags.covered === 'yes') return 'under a roof';
  const outline = smallestRect(s.points);
  if (!outline || outline.wide < 5 || outline.long < 9) return 'too small';
  if (outline.long > (COURTS[sports[0]] || sports[0] === 'archery' ? 215 : LARGE)) return 'too large';
  if (!inKorea(outline.x, outline.z)) return 'not in the country';
  const half = Math.hypot(outline.long, outline.wide) / 2;
  const own = places.own(outline.x, outline.z, Math.min(outline.wide, 40) / 2);
  if (own) return 'the game has one: ' + own;
  const near = round(outline.x, outline.z, half + ROUND, places.models(outline.x, outline.z));
  const mapped = surfaceOf(s.tags);
  let [kind] = sports;
  const estimated = kind === 'none' || kind === 'multi';
  if (kind === 'none') kind = guess({ rect: outline, points: s.points, surface: mapped, school: schoolBy(outline.x, outline.z, outline.wide / 2) });
  if (kind === 'multi') kind = outline.long > 45 ? 'yard' : 'basketball';
  if (kind === 'volleyball' && mapped === 'sand') kind = 'beach';
  const base = { id: s.id, near, estimated, lit: !!s.tags.lit && s.tags.lit !== 'no' };
  const surfaced = k => mapped || (k === 'yard' && s.tags.surface === 'recreation_grass' ? 'grass' : USUAL[k]);
  if (kind === 'baseball') {
    const park = parkOf(s.points, near);
    if (park) return isWater(park) ? 'on water' : { ...base, kind, ...park, surface: surfaced(kind) };
    return 'taken by the game';
  }
  const whole = rectOf(s.points, kind === 'yard' || kind === 'plain' ? .93 : .8);
  if (isWater(whole)) return 'on water';
  const rect = trim({ x: whole.x, z: whole.z, yaw: whole.yaw, long: whole.long, wide: whole.wide }, near);
  if (!rect) return 'taken by the game';
  if (kind === 'skate' && rect.long < 16) kind = 'plain';
  const lay = lays(kind, rect, near);
  const made = lay ? { ...base, kind, ...rect, ...lay } : { ...base, kind: 'plain', ...rect };
  if (made.kind === 'plain' && Math.min(rect.long, rect.wide) < 6) return 'too small';
  return { ...made, surface: made.kind === 'plain' && kind !== 'plain' ? mapped || USUAL[kind] : surfaced(made.kind) };
}

/** Lines within the free rectangle. The ground they need beyond it must be free too */
function lays(kind, rect, near) {
  if (kind === 'plain' || kind === 'skate') return {};
  if (kind === 'archery') return rangeOf(rect, near);
  const lay = COURTS[kind] ? layCourts(kind, rect) : FIELDS[kind] ? layField(kind, rect) : null;
  return lay && (lay.long > rect.long + .01 || lay.wide > rect.wide + .01) && !isOpen({ ...rect, long: lay.long, wide: lay.wide }, near) ? null : lay;
}

/** A place along the lanes, d metres from the line down the middle */
function* lanesOf(t, from, to) {
  for (const d of [from, from + (to - from) / 3, to - (to - from) / 3, to]) {
    const [n, m] = [Math.ceil(t.straight / 3), Math.ceil(d * Math.PI / 3)];
    for (let i = 0; i <= n; i++) for (const e of [-1, 1]) yield [(i / n - .5) * t.straight, e * d];
    for (let i = 0; i <= m; i++) for (const e of [-1, 1]) yield [e * (t.straight / 2 + d * Math.sin(i * Math.PI / m)), d * Math.cos(i * Math.PI / m)];
  }
}

function trackOf(s, places) {
  const r = smallestRect(s.points);
  if (!r || r.long < 50) return 'too small';
  if (!inKorea(r.x, r.z)) return 'not in the country';
  const own = places.own(r.x, r.z, 20);
  if (own) return 'the game has one: ' + own;
  const near = round(r.x, r.z, Math.hypot(r.long, r.wide) / 2 + 14, places.models(r.x, r.z));
  const base = { id: s.id, near, x: r.x, z: r.z, yaw: r.yaw, estimated: false, lit: s.tags.lit === 'yes', surface: surfaceOf(s.tags) || 'urethane' };
  if (r.wide < 13 && r.long < 145 && r.wide < 11 + r.long * .02) {
    const lanes = r.wide > 2 ? Math.max(1, Math.min(8, Math.round(r.wide / LANE))) : 4; // a bare line: ESTIMATED
    const strip = { ...base, kind: 'sprint', long: r.long, wide: lanes * LANE, lanes };
    if (r.wide > 2 || r.long > 95) return isOpen(strip, near) ? strip : 'taken by the game';
    return 'a line, not a track';
  }
  if (r.fill < .74) return 'no closed lap';
  const lap = lapFrom(r);
  if (!lap) return 'no shape of a track';
  const at = placer(r);
  for (let lanes = lap.lanes; lanes >= 2; lanes--) {
    // lanes go from the outside, so that the field keeps its size
    const t = { ...base, kind: 'track', straight: lap.straight, radius: lap.radius, lap: lap.lap, lanes };
    const outer = t.radius + lanes * LANE;
    if (![...lanesOf(t, t.radius, outer)].every(([u, v]) => !near.blocked(...at(u, v)))) continue;
    if (!isOpen({ ...r, long: t.straight + t.radius, wide: 1.4 * t.radius }, near, 6)) break;
    return isWater(r) ? 'on water' : { ...t, long: t.straight + 2 * outer, wide: 2 * outer };
  }
  return 'taken by the game';
}

/** One colour for courts that stand together */
const variantOf = p => {
  const [i, j] = [Math.floor(p.x / 120), Math.floor(p.z / 120)];
  return ((i * 7 + j * 13) % 4 + 4) % 4;
};

export function bake() {
  const [pitches, tracks] = [readGrounds('pitches'), readGrounds('tracks')];
  const luges = new Set(readGrounds('courses').items.map(s => s.id)); // mapped as leisure=track too: ../rides
  tracks.items = tracks.items.filter(s => !luges.has(s.id));
  const places = readPlaces();
  const left = {};
  const drop = (p, why) => { left[why] = (left[why] || 0) + 1; };
  const take = (list, make) => list.flatMap(s => {
    const p = make(s, places);
    if (p && typeof p === 'object') return [p];
    drop(s, p || 'no shape of a track');
    return [];
  });
  // tiles of the land are read cell by cell: neighbours one after the other
  const cell = s => Math.floor(s.points[0][0] / 8000) * 1e4 + Math.floor(s.points[0][1] / 8000);
  const order = list => list.map(s => [cell(s), s]).sort((a, b) => a[0] - b[0] || (a[1].id < b[1].id ? -1 : 1)).map(e => e[1]);
  const runs = s => sportsOf(s.tags)[0] === 'running';
  const lapped = s => s.kind === 'track' && ['running', 'none', 'multi', 'soccer'].includes(sportsOf(s.tags)[0]);
  const laps = settle(take(order([...tracks.items.filter(lapped), ...pitches.items.filter(runs)]), trackOf), drop);
  const others = tracks.items.filter(s => !lapped(s)).length;
  if (others) left['stadium outlines and tracks for other sports'] = others;
  let all = take(order(pitches.items.filter(s => !runs(s))), pitchOf);

  const ground = shelf();
  all.forEach(ground.put);
  const gone = new Set();
  const fields = [];
  for (const t of laps.filter(p => p.kind === 'track')) {
    const inner = ground.near(t).filter(p => {
      const [u, v] = local(t, p.x, p.z);
      return !gone.has(p) && Math.hypot(Math.max(0, Math.abs(u) - t.straight / 2), v) < t.radius;
    });
    const f = fieldOf(t, inner, p => gone.add(p));
    if (f) fields.push({ ...f, near: t.near });
  }
  left['became the field of a track'] = gone.size;
  all = settle([...laps, ...fields, ...all.filter(p => !gone.has(p))], drop);

  const kept = shelf();
  all.forEach(kept.put);
  for (const p of all) widen(p, p.near, kept.near(p, 8));
  for (const p of all) {
    p.fence = fenceOf(p, kept.near(p, 10));
    p.variant = variantOf(p);
  }
  all.sort((a, b) => a.x - b.x || a.z - b.z || (a.id < b.id ? -1 : 1));
  const items = all.map(p => ({ x: p.x, z: p.z, row: encodePitch({ ...p, infield: SURFACES.indexOf(p.infield || 'none') }) }));
  return { items, all, left, read: pitches.items.length + tracks.items.length, meta: { source: pitches.source, release: pitches.release } };
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const check = process.argv.includes('--check');
  const { items, all, left, read, meta } = bake();
  const { differ, tiles, bytes } = writeGroup('pitches', items, meta, { check });
  const kinds = {};
  for (const p of all) {
    kinds[p.kind] ||= [0, 0];
    kinds[p.kind][+!!p.estimated]++;
  }
  console.log(`[bake-grounds-pitches] ${read} rings read, ${items.length} pitches in ${tiles} tiles, ${bytes} bytes`);
  console.log('kept, by kind (named by the map, estimated):', JSON.stringify(kinds));
  console.log('left out:', JSON.stringify(left));
  if (check && differ.length) {
    console.error(`differs from the bake: ${differ.slice(0, 5).join(', ')}`);
    process.exit(1);
  }
}
