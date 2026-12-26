#!/usr/bin/env node
// Writes public/data/villages/heritage.json from data/heritage/old-trees.tsv: the protected old trees outside Seoul and Jeju.
// Every place is held against the map of the game first: inside its county, not in a building, not under water. A tree whose published point lies on a
// lane or a wall by less than its own trunk is fine, the game moves it to the nearest free ground.
// It also keeps the drawn woods and park trees out from under their crowns (public/data/landmark-tree-clear.json, entries that start with OURS).
// Usage: node scripts/bake-village-heritage.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { measures } from '../public/villages/species.js';
import { inPoly, korea, near, segD, xz } from './lib/korea-cells.mjs';
import { lcAt } from './lib/korea-landcover.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const OUT = path.join(ROOT, 'public/data/villages/heritage.json');
const CLEAR = path.join(ROOT, 'public/data/landmark-tree-clear.json');
const OURS = '노거수 천연기념물: ';
const COUNTY_REACH = 48000; // metres from the middle of a county to its furthest village
const WATER = 13; // class of public/korea/lc_*.bin

export function table(name) {
  const [head, ...rows] = fs.readFileSync(path.join(ROOT, 'data/heritage', name), 'utf8').trimEnd().split('\n').map(l => l.split('\t'));
  return rows.map(r => Object.fromEntries(head.map((k, i) => [k, r[i] || ''])));
}

const counties = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/gov/korea-sigungu-2025.json'), 'utf8')).rows;

/** What is wrong with a published place, or '' */
export function fault({ county, lat, lon }) {
  if (!korea(+lon, +lat)) return 'not in the South';
  const [x, z] = xz(+lon, +lat);
  const homes = counties.filter(c => c[0] === county || c[1].startsWith(county)).map(c => xz(c[6][1], c[6][0]));
  if (homes.length && !homes.some(([a, b]) => Math.hypot(a - x, b - z) < COUNTY_REACH)) return `far from ${county}`;
  if (lcAt(x, z) === WATER) return 'in water';
  let deep = 0;
  near(x, z, cell => {
    for (const wall of cell.b) {
      if (!inPoly(x, z, wall)) continue;
      let d = Infinity;
      for (let i = 0, j = wall.length - 2; i < wall.length; j = i, i += 2) d = Math.min(d, segD(x, z, wall[j], wall[j + 1], wall[i], wall[i + 1]));
      deep = Math.max(deep, d);
    }
    return false;
  });
  return deep > 1 ? `${deep.toFixed(1)} m inside a building` : '';
}

const number = v => (v === '' ? null : +v);
const lunar = v => (v ? v.split('.').map(Number) : null);

export function bake() {
  const trees = table('old-trees.tsv').map(r => ({
    no: +r.no,
    name: r.name,
    lat: +r.lat,
    lon: +r.lon,
    sp: r.species,
    form: r.form,
    h: number(r.height),
    girth: number(r.girth),
    crown: r.crown ? r.crown.split('x').map(Number) : null,
    age: number(r.age),
    stems: number(r.stems),
    fork: number(r.fork),
    rite: lunar(r.rite),
    // what the description says stands or hangs at the tree
    has: [
      [/prop|pillars/, 'props'], [/pillars/, 'pillars'], [/golden rope/, 'rope'], [/tug of war/, 'tug'], [/stones piled/, 'cairn'], [/stone wall/, 'wall'],
      [/no fence/, 'open'], [/sprouts|shoots/, 'shoots'], [/flat rock/, 'rock'], [/mound/, 'mound'],
    ].filter(([re]) => re.test(r.note)).map(([, k]) => k),
  }));
  return { src: 'Korea Heritage Service open data, kind 16, read 2026-12-26 (data/heritage/README.md)', trees };
}

/** The list of places without drawn trees with ours at its end */
function cleared(trees) {
  const list = JSON.parse(fs.readFileSync(CLEAR, 'utf8'));
  list.circles = list.circles.filter(c => !String(c[3]).startsWith(OURS));
  for (const t of trees) {
    const m = measures(t);
    list.circles.push([t.lat, t.lon, Math.ceil(Math.max(m.x, m.z) + 3), OURS + t.name]);
  }
  return JSON.stringify(list, null, 2) + '\n';
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const data = bake();
  const wrong = table('old-trees.tsv').map(r => [r.name, fault(r)]).filter(([, f]) => f);
  if (wrong.length) {
    for (const [name, f] of wrong) console.error(`${name}: ${f}`);
    process.exit(1);
  }
  const text = JSON.stringify(data).replace(/(\{"no")/g, '\n$1') + '\n';
  if (process.argv.includes('--check')) {
    if (fs.readFileSync(OUT, 'utf8') !== text || fs.readFileSync(CLEAR, 'utf8') !== cleared(data.trees)) {
      console.error('heritage.json or landmark-tree-clear.json is not what the tables give: run node scripts/bake-village-heritage.mjs');
      process.exit(1);
    }
  } else {
    fs.writeFileSync(OUT, text);
    fs.writeFileSync(CLEAR, cleared(data.trees));
  }
  console.log(`[OK] ${data.trees.length} old trees`);
}
