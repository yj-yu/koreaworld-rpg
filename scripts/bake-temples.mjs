#!/usr/bin/env node
// The day of the great mountain temples: data/temples/temples.json (hours, orders of striking, sources) and the map of the game ->
//   public/data/country/temples.json, played by public/temples, and the circles named NOTE of public/data/landmark-tree-clear.json, so that no tree
//   grows through the lanterns. ESTIMATED: every spot and way, scripts/lib/temples/layout.mjs.
// Usage: node scripts/bake-temples.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import { createPlaces, encode } from '../public/temples/places.js';
import { ORIGIN, toWorld } from './heritage-kr/ground.mjs';
import { createYard, outlines } from './lib/temples/ground.mjs';
import { layout } from './lib/temples/layout.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const OUT = path.join(ROOT, 'public/data/country/temples.json');
const read = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
const CLEAR = path.join(ROOT, 'public/data/landmark-tree-clear.json');
const NOTE = '산사 마당의 연등 자리(추정)';
const CROWN = 2; // metres a crown may hang over from outside
const REACH = 190; // metres round the landmark that are searched

/** The usual hours, moved with the one of the round and the service of the dawn that a temple does give */
function hours(usual, own) {
  const between = usual.dawn - usual.round;
  const day = { ...usual, ...own };
  if (own.round !== undefined && own.dawn === undefined) day.dawn = own.round + between;
  if (own.dawn !== undefined && own.round === undefined) day.round = own.dawn - between;
  return day;
}

export function bake() {
  const { usual, usualOrder, temples } = read('data/temples/temples.json');
  const heroes = read('public/data/world-static.json').heroLandmarks;
  const metas = new Map(read('public/data/landmarks-meta.json').meta.map(m => [m.id, m]));
  return temples.map(t => {
    const hero = heroes.find(h => h.id === t.hero);
    const [hx, hz] = toWorld(hero.lat, hero.lon);
    const yard = createYard(hx, hz, REACH, outlines(heroes, metas, toWorld, hx, hz, REACH));
    const { pieces, way, door, yaw } = layout(t, hx, hz, yard);
    const [x, z] = [Math.round(hx + t.yard[0]), Math.round(hz + t.yard[1])];
    const flat = line => line.flatMap(([a, b]) => [Math.round((a - x) * 10), Math.round((b - z) * 10)]);
    const point = q => (q ? flat([[hx + q[0], hz + q[1]]]) : undefined);
    const wide = Math.ceil(Math.max(...pieces.map(p => Math.hypot(p.x - x, p.z - z) + 4)));
    return {
      id: t.id, name: t.ko, x, z, wide,
      day: hours(usual, t.day), said: Object.keys(t.day), order: { ...usualOrder, ...t.order },
      door: flat([door]), front: Math.round(yaw * 100) / 100, pavilion: point(t.pavilion), bell: point(t.bell),
      drummers: t.drummers, chime: t.chime, kimchi: t.kimchi, sect: t.sect,
      ways: Object.fromEntries(Object.entries(way).map(([k, line]) => [k, flat(line)])), at: encode(pieces, x, z),
    };
  });
}

/** The list of tree clearings with those of the temples at their old place, or before the middle where there is none yet */
export function withClearings(list, temples) {
  const places = createPlaces({ places: temples.map(t => ({ ...t })) });
  const own = places.all.flatMap(t => {
    const hung = places.near(t.x, t.z, 1).find(p => p.id === t.id).pieces.filter(p => p.role === 'lanterns');
    if (!hung.length) return [];
    const [x, z] = ['x', 'z'].map(k => hung.reduce((sum, p) => sum + p[k], 0) / hung.length);
    const r = Math.max(...hung.map(p => Math.hypot(p.x - x, p.z - z) + p.r)) + CROWN;
    return [[+(ORIGIN.lat - z / ORIGIN.kz).toFixed(6), +(ORIGIN.lon + x / ORIGIN.kx).toFixed(6), Math.ceil(r), NOTE]];
  });
  const at = list.circles.findIndex(c => c[3] === NOTE);
  const rest = list.circles.filter(c => c[3] !== NOTE);
  const cut = at < 0 ? rest.length >> 1 : at;
  return { ...list, circles: [...rest.slice(0, cut), ...own, ...rest.slice(cut)] };
}

if (process.argv[1] === import.meta.filename) {
  const temples = bake();
  const text = `{"v":1,"estimated":"every spot and way","source":"data/temples/README.md","places":[\n${temples.map(t => JSON.stringify(t)).join(',\n')}\n]}\n`;
  const clear = `${JSON.stringify(withClearings(read('public/data/landmark-tree-clear.json'), temples), null, 2)}\n`;
  for (const [file, now] of [[OUT, text], [CLEAR, clear]]) {
    if (!process.argv.includes('--check')) fs.writeFileSync(file, now);
    else if (fs.readFileSync(file, 'utf8') !== now) throw Error('run node scripts/bake-temples.mjs');
  }
  console.log(`${temples.length} temples, ${text.length} bytes`);
}
