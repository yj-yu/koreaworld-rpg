#!/usr/bin/env node
// The grounds of schools, kindergartens, universities, hospitals and religious places outside Seoul -> public/data/grounds/campuses_*.bin, format in
// public/grounds/campuses/format.js
//   MEASURED: outlines, level of a school, religion, emergency (data/grounds/campuses.json.gz), OpenStreetMap through Overture, ODbL. Buildings, roads, pitches: the tiles of the game.
//   ESTIMATED: the entrance where the map has neither gate nor road, and everything that stands on the grounds: the rules in lib/grounds/campuses/ say it.
//   gate.mjs walk.mjs arrive.mjs the way in    yard.mjs the yard    school.mjs higher.mjs faith.mjs what stands where    around.mjs what is there already    raster.mjs lay.mjs places
//   Baked last of the grounds: it reads what the others have written.
//   node scripts/bake-grounds-campuses.mjs [--check]     --check: only compare with what is written
import { readFileSync, readdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { pack } from '../public/grounds/campuses/format.js';
import { entranceOf } from '../public/traffic-ext/base-shapes.js';
import { arrival, gateway, keepOpen, paving } from './lib/grounds/campuses/arrive.mjs';
import { readAround } from './lib/grounds/campuses/around.mjs';
import { religious } from './lib/grounds/campuses/faith.mjs';
import { hospital, hospitalFront, levelOfHigher, university } from './lib/grounds/campuses/higher.mjs';
import { TAKEN, createLay } from './lib/grounds/campuses/lay.mjs';
import { isRural, kindergarten, levelOf, school } from './lib/grounds/campuses/school.mjs';
import { LEVEL, boxOf } from '../public/grounds/campuses/format.js';
import { nearShelter } from './lib/country/town-ground.mjs';
import { writeGroup } from './lib/grounds/pack.mjs';
import { area, centroid, inside } from './lib/grounds/shapes.mjs';
import { readGrounds } from './lib/grounds/source.mjs';
import { createSquares } from './lib/grounds/standing/squares.mjs';

const LEAST = 150;     // square metres of a place on which nothing more is laid
const SAME = .8;       // share of the ground at which two outlines are one place
const PART = 160;      // metres of a square in which the campuses are looked up
const GROUND = { school: 2, kindergarten: 1.1, university: 2.5, college: 2.5, hospital: 1.5, religious: 1.3 }; // half the width of the way kept open
const UNBUILT = /construction/;

/** Hospitals to which the game gives the front of an emergency room (public/traffic-ext/base-buildings.js): [{ x, z }] of that entrance */
function emergencyRooms() {
  const dir = new URL('../public/data/base-buildings/', import.meta.url);
  return readdirSync(dir).flatMap(name => JSON.parse(readFileSync(new URL(name, dir))).rows).filter(r => r.k === 'hospital').map(r => {
    const door = entranceOf(r);
    return Number.isFinite(door?.x) ? { x: door.x, z: door.z } : { x: r.x, z: r.z };
  });
}

/** The campuses in the order they are laid: the small ones first, because one may lie on the ground of another. { ...item, at, size, inner: rings on its ground } */
function ordered(items) {
  const all = items.map(s => ({ ...s, at: centroid(s.points), size: Math.abs(area(s.points)) })).sort((a, b) => a.size - b.size || (a.id < b.id ? -1 : 1));
  const squares = createSquares();
  for (const s of all) {
    const [xs, zs] = [0, 1].map(k => s.points.map(p => p[k]));
    s.box = [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)];
    s.inner = [...squares.near((s.box[0] + s.box[2]) / 2, (s.box[1] + s.box[3]) / 2, Math.max(s.box[2] - s.box[0], s.box[3] - s.box[1]) / 2 + PART / 50)].filter(q => inside(...q.at, s.points) || inside(...s.at, q.points));
    s.twice = s.inner.some(q => q.size > SAME * s.size);
    squares.put(s, ...s.box);
  }
  return all;
}

/** Lays one campus: { things, why (no gate), ...facts } */
export function layOut(campus, around, more) {
  const { kind, tags, points } = campus;
  const seen = around.look(campus);
  for (const q of campus.inner || []) seen.raster.polygon(q.points, .6, TAKEN);
  const arrive = arrival({ points, kind }, seen);
  const { places } = around;
  const lay = createLay(campus, seen, around);
  if (kind === 'hospital') hospitalFront({ ...lay, seen }, arrive);
  keepOpen(lay, arrive, GROUND[kind]);
  const level = kind === 'school' ? levelOf(tags) : kind === 'kindergarten' ? LEVEL.kindergarten : kind === 'religious' ? LEVEL.religious : levelOfHigher(kind);
  const why = gateway(lay, arrive, places, level);
  const paved = kind === 'hospital' ? 0 : paving(lay, arrive, around.open);
  const facts = {
    school: () => school(lay, arrive, { places, level, rural: isRural(seen) }),
    kindergarten: () => kindergarten(lay, arrive, { places }),
    university: () => university(lay, arrive, { places, shelters: more.shelters }),
    college: () => university(lay, arrive, { places, shelters: more.shelters }),
    hospital: () => hospital(lay, arrive, { emergency: tags.emergency === 'yes', base: more.rooms.find(p => inside(p.x, p.z, points)) }),
    religious: () => religious(lay, arrive, { heritage: places.heritage }),
  }[kind]();
  for (const t of lay.things) if (t.kind !== 'path') places.put(t.x, t.z, Math.min(...boxOf(t)) / 2);
  return { ...facts, things: lay.things, why, paved, from: arrive.gate?.from ?? 'none', way: !!arrive.way };
}

/** only(campus): to lay a part of them, for the tests */
export function plan(only = () => true) {
  const { items, source, release } = readGrounds('campuses');
  const around = readAround();
  const more = { shelters: (x, z, r) => nearShelter(x, z, r), rooms: emergencyRooms() };
  const [things, laid, lost] = [[], [], {}];
  const leave = (why, kind) => {
    lost[why] ||= {};
    lost[why][kind] = (lost[why][kind] || 0) + 1;
  };
  for (const campus of ordered(items)) {
    if (!only(campus)) continue;
    const { kind, tags, at, size } = campus;
    if (campus.twice) leave('twice in the map', kind);
    else if (size < LEAST) leave('too small', kind);
    else if (tags.construction || UNBUILT.test(tags.landuse || '')) leave('not built yet', kind);
    else {
      const why = around.drawn(kind, ...at);
      if (why) leave(why, kind);
      else {
        const done = layOut(campus, around, more);
        if (!done.things.length) leave('no room', kind);
        else {
          laid.push({ id: campus.id, kind, at, ...done, things: done.things.length });
          for (const t of done.things) things.push({ ...t, of: kind });
        }
      }
    }
  }
  return { things, laid, lost, mapped: items.length, source, release };
}

export const rowsOf = things => things.map(t => ({ x: t.x, z: t.z, row: pack(t) }));

export function bake({ check = false } = {}) {
  const made = plan();
  return { ...writeGroup('campuses', rowsOf(made.things), { source: made.source, release: made.release }, { check }), ...made };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const check = process.argv.includes('--check');
  const { things, laid, lost, mapped, tiles, bytes, differ } = bake({ check });
  const count = (list, of) => JSON.stringify(list.reduce((t, p) => ({ ...t, [of(p)]: (t[of(p)] || 0) + 1 }), {}));
  console.log(`campuses: ${laid.length} laid of ${mapped}:`, count(laid, t => t.kind));
  console.log(`${things.length} things:`, count(things, t => t.kind));
  console.log('trees:', things.reduce((n, t) => n + (t.count && t.kind === 'row' ? t.count : 0), 0), ' metres of paving:', Math.round(laid.reduce((n, t) => n + t.paved, 0)));
  console.log('entrance known from:', count(laid, t => `${t.kind} ${t.from}`));
  console.log('no gate of ours:', count(laid.filter(t => t.why), t => `${t.kind}: ${t.why}`));
  console.log('yards of schools:', count(laid.filter(t => t.yard), t => t.yard), ' emergency roofs:', count(laid.filter(t => t.er), t => t.er), ' faiths:', count(laid.filter(t => t.faith), t => t.faith));
  for (const [why, of] of Object.entries(lost)) console.log(`  left out, ${why}: ${Object.values(of).reduce((a, b) => a + b)}`, JSON.stringify(of));
  console.log(`${tiles} tiles, ${bytes} bytes`);
  if (check && differ.length) {
    console.error('differ:', differ.slice(0, 40).join(' '));
    process.exit(1);
  }
}
