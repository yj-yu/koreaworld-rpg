#!/usr/bin/env node
// Building sites outside Seoul: data/grounds/construction.json.gz -> public/data/grounds/construction_*.bin (rows: public/grounds/construction/format.js).
// MEASURED (OpenStreetMap landuse=construction through Overture, ODbL): the outline, for some sites what is built and when it opens.
// ESTIMATED: everything that stands there, the kind and stage where the map says nothing. scripts/lib/grounds/construction:
//   kinds.mjs kind and stage    room.mjs free ground    others.mjs what else the game has there    hoarding.mjs outline and gate    bodies.mjs buildings and
//   cranes    yard.mjs material, offices, machines
// The bare earth of the sites is painted into the ground by scripts/paint-construction-ground.mjs.
// Baked after pitches, playgrounds and barriers. Usage: node scripts/bake-grounds-construction.mjs [--check]
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { hash } from '../public/nature/kit.js';
import { packPoints } from '../public/grounds/format.js';
import { LINES, SIZE, encode } from '../public/grounds/construction/format.js';
import { HOARDING, LUFFING, craneHeight, standing } from '../public/grounds/construction/rules.js';
import { createAround } from './lib/grounds/barriers/around.mjs';
import { createTwins } from './lib/grounds/barriers/clip.mjs';
import { bodiesOn } from './lib/grounds/construction/bodies.mjs';
import { DRIVE, besideHomes, closedRound, gateOf, linksOf, openAt, piecesRound, runsRound } from './lib/grounds/construction/hoarding.mjs';
import { NOW, kindOf, neighbours, progress, stageOf, strip, yearOf } from './lib/grounds/construction/kinds.mjs';
import { createOthers } from './lib/grounds/construction/others.mjs';
import { createRoom } from './lib/grounds/construction/room.mjs';
import { aboutYard, alongStrip, atGate, offices } from './lib/grounds/construction/yard.mjs';
import { simple } from './lib/grounds/golf/outline.mjs';
import { lcAt } from './lib/korea-landcover.mjs';
import { writeGroup } from './lib/grounds/pack.mjs';
import { around as beside } from './lib/grounds/playgrounds/place.mjs';
import { area, centroid, inside, smallestRect } from './lib/grounds/shapes.mjs';
import { grow } from '../public/grounds/golf/surface.js';
import { readGrounds } from './lib/grounds/source.mjs';
import { cellOf } from './lib/korea-cells.mjs';

// ids of the sites that the bake looked at and left out, for the ground: scripts/paint-construction-ground.mjs
const LEFT = new URL('../data/grounds/construction-left-out.json', import.meta.url);
const WALK = 2.5;          // metres outside the outline where the hoarding of a zone stands whose edge still holds empty houses
const SQUARE = 4000;      // metres
const LEAST = 120;        // square metres
const CORNERS = 60;
const FINISHED = { under: .3, close: .72, near: 14 }; // shares of the site under buildings, and within `near` metres of one
const PART = 170;         // metres of one part of a large site
const WHOLE = 45000;      // square metres up to which a site is one part
const BARE = .78;         // share of the parts of wide building land where only earth is moved: a new quarter is built one block after the other
const FEW = 3;            // things about on such a part
const DOOR = 5;           // metres, the highest leaves of a gate
const BARRIER = .8;       // metres, a barrier of plastic or concrete beside earthworks
const WIDE = { long: 12, high: 5.6 }; // metres of the arched gate of a large site of Seoul
const PLAIN = 16;       // look of a plain white hoarding, of its arched gates and of white sheets, 17: blue sheets
const FLATS = 6;          // blocks in one part at most

const dm = v => Math.round(v * 10) / 10;
const middle = P => [0, 1].map(k => dm((Math.min(...P.map(p => p[k])) + Math.max(...P.map(p => p[k]))) / 2));
const boxOf = P => [0, 1].map(k => P.map(p => p[k])).flatMap(v => [Math.min(...v), Math.max(...v)]);

/** A house that was taken away keeps its place in the chunk with all corners in one point (scripts/lib/hide-buildings.mjs) */
const stands = P => P.some(p => Math.hypot(p[0] - P[0][0], p[1] - P[0][1]) > .5);

/** Parts of a site: rectangles over it that are worked on each for itself */
export function partsOf(rect, size) {
  const { x, z, yaw, long, wide } = rect;
  if (size <= WHOLE) return [rect];
  const [n, m] = [long, wide].map(l => Math.max(1, Math.round(l / PART)));
  const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
  return Array.from({ length: n * m }, (_, q) => {
    const [u, v] = [((q % n + .5) / n - .5) * long, ((Math.floor(q / n) + .5) / m - .5) * wide];
    return { x: x + c * u + s * v, z: z - s * u + c * v, yaw, long: long / n, wide: wide / m };
  });
}

/** Square metres of a part that lie on the site */
function groundOf(part, ring) {
  const [s, c] = [Math.sin(part.yaw), Math.cos(part.yaw)];
  let hits = 0;
  for (let i = 0; i < 12; i++) {
    for (let j = 0; j < 12; j++) {
      const [u, v] = [((i + .5) / 12 - .5) * part.long, ((j + .5) / 12 - .5) * part.wide];
      if (inside(part.x + c * u + s * v, part.z - s * u + c * v, ring)) hits++;
    }
  }
  return hits / 144 * part.long * part.wide;
}

const DISTRICT = 1e5;   // m2: a development district and not one building site
const SOIL_COVER = 12;  // bare in the land cover

/** What one part of a site is used for: building land of a whole quarter is a mixture */
function useOf(kind, seed) {
  if (kind !== 'town') return kind;
  const draw = hash(seed, 1, 63);
  return draw < BARE ? 'earth' : draw < .92 ? 'flats' : 'house';
}

/**
 * Whether work goes on in a part of a development district now. Such a district is built over ten years and more, quarter by quarter, and the map draws it whole.
 * ESTIMATED: work on 7 of 10 parts that the satellite saw bare (ESA WorldCover 2021), on one in four of the others
 */
const atWork = (part, seed) => hash(seed, 6, 67) < (lcAt(part.x, part.z) === SOIL_COVER ? .7 : .25);

function* things(site, ground) {
  const { ring, size, kind, near, share, seed, city, blocks: most = FLATS } = site;
  const { room, ok, parked, blocks } = ground;
  const rect = smallestRect(ring);
  if (kind === 'road') {
    yield* alongStrip(ring, strip(ring, size).wide, { room, seed, parked: [], ok });
    return;
  }
  // the finished frames are buildings of the city, and only their cranes are drawn here
  for (const [i, [x, z]] of (site.cranes || []).entries()) {
    const [long, wide] = SIZE.crane;
    const mast = { x, z, yaw: 0, long, wide };
    if (!room.fits(mast, .6, 1.5)) throw Error(`no room for the crane at ${x}, ${z}`);
    room.take(mast, .6);
    yield { kind: 'crane', x, z, type: LUFFING, yaw: 2 * Math.PI * hash(seed, i, 68), reach: 45, high: craneHeight(standing({ kind: 'tower', floors: near.most, built: near.most }), i % 2), look: Math.floor(hash(seed, i, 69) * 16) };
  }
  let n = 0;
  for (const part of partsOf(rect, size)) {
    const own = seed + 101 * n++;
    const land = groundOf(part, ring);
    if (land < Math.min(size * .5, 3000) || (size > DISTRICT && !city && !atWork(part, own))) continue;
    const use = useOf(kind, own);
    const at = kind === 'town' ? Math.min(.97, Math.max(.02, share + .5 * (hash(own, 2, 64) - .5))) : share;
    const here = parked.filter(([x, z]) => Math.hypot(x - part.x, z - part.z) < Math.hypot(part.long, part.wide) / 2).map(p => p[3]);
    if (use !== 'earth' && !site.stands) yield* bodiesOn(part, { kind: use, room, near, area: land, share: at, seed: own, most: use === 'flats' ? most : 3, blocks, ok });
    yield* aboutYard(part, { room, stage: use === 'earth' ? 'earth' : stageOf(at), area: land, seed: own, parked: here, most: kind === 'town' && use === 'earth' ? FEW : Infinity, ok });
  }
}

/** Its hoarding or barriers, and the gate with what belongs to it */
function* edges(site, { room, around, twins, others, lines, ok }) {
  const { ring, size, kind, seed, city, hoarding, entry } = site; // hoarding: height and entry: [x, z] where they were seen
  const highAt = at => hoarding || (city || besideHomes(at) ? HOARDING.high : HOARDING.low);
  if (site.fence) return yield* seenEdges(site, closedRound(ring, { around, why: others.why }), room, ok);
  const runs = runsRound(ring, { size: city ? Math.min(size, DISTRICT) : size, room, around, twins, why: others.why });
  for (const P of runs) twins.add(P);
  const low = kind === 'road' || (kind === 'earth' && size > 20000);
  const gate = low ? null : gateOf(runs, lines, ring, entry);
  const look = site.look ?? Math.floor(hash(seed, 4, 65) * 16);
  const links = city ? linksOf(runs, ring, { around, why: others.why }) : [];
  for (const points of piecesRound([...runs, ...links], gate)) {
    for (let i = 1; i < points.length; i++) {
      const [[ax, az], [bx, bz]] = [points[i - 1], points[i]];
      room.take({ x: (ax + bx) / 2, z: (az + bz) / 2, yaw: Math.atan2(az - bz, bx - ax), long: Math.hypot(bx - ax, bz - az), wide: .3 }, .5);
    }
    const [x, z] = middle(points);
    yield low ? { kind: 'barrier', x, z, points, high: BARRIER, look } : { kind: 'hoarding', x, z, points, high: highAt([x, z]), look };
  }
  if (!gate) return;
  const [x, z] = [gate.x, gate.z].map(dm);
  yield { kind: 'gate', x, z, yaw: gate.yaw, long: DRIVE, high: Math.min(DOOR, highAt([x, z])), look };
  if (size > 900) yield* atGate(gate, room, ok);
  yield* offices(gate, room, size, seed, ok);
}

/** A site whose hoarding, gates and covered heaps are known from pictures (data/seoul-sites/sites.json) */
function* seenEdges({ size, seed, fence, gates: places, leaves, covered }, runs, room, ok) {
  const gates = places.map(at => openAt(runs, at, leaves || WIDE.long));
  for (const points of piecesRound(runs, null)) {
    const [x, z] = middle(points);
    yield { kind: 'hoarding', x, z, points, high: fence([x, z]), look: PLAIN };
  }
  for (const [i, gate] of gates.entries()) {
    const [x, z] = [gate.x, gate.z].map(dm);
    yield { kind: 'gate', x, z, yaw: gate.yaw, ...(leaves ? { long: leaves, high: fence([x, z]), look: PLAIN + 1 } : { ...WIDE, look: PLAIN }) };
    yield* atGate(gate, room, ok);
    if (!i) yield* offices(gate, room, size, seed, ok);
  }
  for (const [x, z, turn, long, wide, high, blue] of covered) {
    const heap = { kind: 'heap', x, z, yaw: turn * Math.PI / 180, long, wide, high, look: PLAIN + blue };
    room.take(heap, 1);
    yield heap;
  }
}

/** Sites of the source with their outline, square by square so that the ground round them is read once */
export function readSites() {
  const { items, source, release } = readGrounds('construction');
  const count = { mapped: items.length, 'in tiles of Seoul': 0, 'too small': 0, 'mapped as no building site': 0, 'open since': 0, finished: 0, 'nothing free': 0 };
  const out = [];
  for (const s of items) {
    const size = Math.abs(area(s.points));
    const at = centroid(s.points);
    const near = neighbours(at, Math.sqrt(size) / 2);
    const kind = size < LEAST ? null : kindOf(s, size, near);
    const opened = yearOf(s.tags.opening_date);
    if (cellOf(...at.map(v => Math.floor(v / 500))).seoul) count['in tiles of Seoul']++;
    else if (size < LEAST) count['too small']++;
    else if (!kind) count['mapped as no building site']++;
    else if (opened && opened < NOW - .05) count['open since']++;
    else {
      const seed = Math.floor(hash(Math.round(at[0]), Math.round(at[1]), 66) * 1e6);
      out.push({ id: s.id, ring: simple(s.points, .4, CORNERS), size, kind, near, box: boxOf(s.points), seed, share: progress(kind, s.tags.opening_date, seed), said: !!s.tags.construction, dated: !!opened });
    }
  }
  const order = s => [Math.floor(s.box[0] / SQUARE), Math.floor(s.box[2] / SQUARE), s.size];
  const by = out.map(s => ({ s, o: order(s) })).sort((a, b) => a.o[0] - b.o[0] || a.o[1] - b.o[1] || a.o[2] - b.o[2] || (a.s.id < b.s.id ? -1 : 1));
  return { sites: by.map(e => e.s), count, meta: { source, release } };
}

/** Smaller sites that reach into the box of a site: where one lies in another both are built, and the larger one gives way */
function smaller(sites, site) {
  const [x0, x1, z0, z1] = site.box;
  return sites.filter(o => o.box[0] < x1 && o.box[1] > x0 && o.box[2] < z1 && o.box[3] > z0 && (o.size < site.size || (o.size === site.size && o.id < site.id))).map(o => o.ring);
}

/** city: sites of Seoul (scripts/bake-seoul-sites.mjs) are fenced all round, high, and worked on everywhere, also where houses stand close on every side */
export function plan({ sites, count, meta } = readSites()) {
  const [around, twins, others] = [createAround(), createTwins(), createOthers()];
  const [rows, kept, left, blocks] = [[], [], [], []]; // blocks: the flats of all sites, for their light
  for (const site of sites) {
    const { ring, size, kind } = site;
    const [x0, x1, z0, z1] = site.box;
    const { buildings: all, lines } = beside(ring);
    const buildings = all.filter(stands);
    const parked = [...others.parked(x0, z0, x1, z1)];
    const room = createRoom(ring, { buildings: [...buildings, ...smaller(sites, site)], lines, spots: parked }, size);
    const { under, close } = room.covered(FINISHED.near);
    if (kind !== 'road' && !site.stands && (under > FINISHED.under || (!site.city && close > FINISHED.close)) || others.course(ring, site.box)) {
      count.finished++;
      left.push(site.id);
      continue;
    }
    // corners and middle of a thing lie on nothing that another module draws
    const ok = ({ x, z, yaw, long, wide }) => {
      const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
      return [[0, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]].every(([a, b]) => {
        const [u, v] = [a * long / 2, b * wide / 2];
        return !others.why(x + c * u + s * v, z - s * u + c * v);
      });
    };
    const ground = { room, around, twins, others, lines, parked, blocks, ok };
    const whole = site.down && (area(ring) > 0 ? ring : [...ring].reverse());
    // the hoarding of such a zone stands on the pavement, before the walls of the empty houses
    const own = [...edges(site.down ? { ...site, ring: grow(whole, WALK) } : site, ground)];
    // where only a part is pulled down, work goes on there and the hoarding goes round the houses that still stand
    if (site.down) {
      const spots = [...parked, ...own.filter(s => !LINES.has(s.kind)).map(s => [s.x, s.z, Math.hypot(s.long || 6, s.wide || 3) / 2])];
      own.push(...things({ ...site, ring: site.down, size: Math.abs(area(site.down)) }, { ...ground, room: createRoom(site.down, { buildings, lines, spots }, size) }));
    } else own.push(...things(site, ground));
    if (!own.length) {
      count['nothing free']++;
      left.push(site.id);
      continue;
    }
    kept.push({ ring, size, kind, stage: stageOf(site.share), said: site.said, dated: site.dated });
    rows.push(...own);
  }
  return { rows, kept, left: left.sort(), count, meta };
}

/** Outlines of the sites that are built, without the work of the bake */
export function keptRings() {
  const left = new Set(JSON.parse(readFileSync(LEFT)).sites);
  return readSites().sites.filter(s => !left.has(s.id)).map(s => s.ring);
}

/** Writes the list of what is left out. Answers its name if it differs */
function writeLeft(sites, meta, check) {
  const text = JSON.stringify({ ...meta, sites }, null, 1) + '\n';
  if (existsSync(LEFT) && readFileSync(LEFT, 'utf8') === text) return [];
  if (!check) writeFileSync(LEFT, text);
  return ['construction-left-out.json'];
}

export function bake({ check = false } = {}) {
  const { rows, kept, left, count, meta } = plan();
  const items = rows.map(s => ({ x: s.x, z: s.z, row: [...encode(s), ...(LINES.has(s.kind) ? packPoints(s.points, s.x, s.z) : [])] }));
  const written = writeGroup('construction', items, meta, { check });
  return { ...written, differ: [...written.differ, ...writeLeft(left, meta, check)], rows, kept, count };
}

const tally = (list, of) => Object.entries(list.reduce((t, p) => ({ ...t, [of(p)]: (t[of(p)] || 0) + 1 }), {})).sort((a, b) => b[1] - a[1]).map(e => e.join(' ')).join(', ');

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes('--check');
  const { rows, kept, count, tiles, bytes, differ } = bake({ check });
  console.log(`[construction] ${kept.length} sites kept, left out:`, count);
  console.log('kinds:', tally(kept, s => s.kind), '| stages:', tally(kept, s => s.stage), '| kind of the map', kept.filter(s => s.said).length, '| date of the map', kept.filter(s => s.dated).length);
  const by = {};
  for (const s of rows) by[s.kind] = (by[s.kind] || 0) + 1;
  console.log(`${rows.length} things:`, Object.entries(by).map(e => e.join(' ')).join(', '));
  console.log(`${tiles} tiles, ${bytes} bytes, ${differ.length} files ${check ? 'differ' : 'written'}`);
  if (check && differ.length) throw Error('run node scripts/bake-grounds-construction.mjs');
}
