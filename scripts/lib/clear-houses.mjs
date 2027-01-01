// What leaves with houses that are gone, shared by scripts/clear-old-estates.mjs and scripts/clear-building-sites.mjs:
// the stairs, gates, bins and hydrants baked onto them, the neighbourhood props and parked cars where something new stands,
// and at last the houses themselves (hide-buildings.mjs). Building numbers stay.
import { existsSync, readFileSync, readdirSync, unlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { isHiddenFootprint } from './carriageway-buildings.mjs';
import { hideBuildings } from './hide-buildings.mjs';

/**
 * chunks: Map 'tx,tz' -> { ck, meta, buf, dec } of the city, targets: houses to hide [{ ck, bi, h, P, cx, cz }], all as hide-buildings.mjs has them.
 * bare(x, z): whether a place is cleared ground, where no baked thing at all stays
 * add: { chunk: [[height, kind, id, outline]] } of what stands there now, lots: { chunk: [outline] } of ground that lost its lanes. Outlines are [x, z, ...]
 */
export function clearHouses({ ROOT, manifest, manTxt, chunks, targets, add = {}, lots: grounds = {}, bare = () => false, tag }) {
  const DIR = path.join(ROOT, 'public/chunks');
  // Fittings: on a cleared house or within 1.2 m of its walls, unless a house that stays is nearer than 0.9 m
  const G = 20, gone = new Map(), towers = new Map(), stays = new Map(), taken = new Set(targets.map(t => t.ck + '#' + t.bi));
  const put = (grid, P) => {
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
    for (let i = 0; i < P.length; i += 2) { x0 = Math.min(x0, P[i]); x1 = Math.max(x1, P[i]); z0 = Math.min(z0, P[i + 1]); z1 = Math.max(z1, P[i + 1]); }
    for (let i = Math.floor((x0 - 2) / G); i <= (x1 + 2) / G; i++) for (let j = Math.floor((z0 - 2) / G); j <= (z1 + 2) / G; j++) {
      const k = i + ',' + j; (grid.get(k) || grid.set(k, []).get(k)).push(P);
    }
  };
  // Distance to the outline, 0 inside
  const reach = (grid, x, z) => {
    let best = Infinity;
    for (const P of grid.get(Math.floor(x / G) + ',' + Math.floor(z / G)) || []) {
      let odd = false;
      for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) {
        const ax = P[j], az = P[j + 1], dx = P[i] - ax, dz = P[i + 1] - az;
        const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
        best = Math.min(best, Math.hypot(x - ax - t * dx, z - az - t * dz));
        if ((P[i + 1] > z) !== (az > z) && x < ax + dx * (z - az) / dz) odd = !odd;
      }
      if (odd) return 0;
    }
    return best;
  };
  for (const t of targets) put(gone, t.P);
  for (const list of Object.values(add)) for (const [, , , P] of list) { put(gone, P); put(towers, P); }
  for (const c of chunks.values()) c.dec.buildings.forEach((b, i) => { if (!taken.has(c.ck + '#' + i) && !isHiddenFootprint(b.pts)) put(stays, b.pts); });
  const free = (x, z) => reach(gone, x, z) > 1.2 || reach(gone, x, z) > 0 && reach(stays, x, z) < .9;
  const kept = r => free(r[1], r[3]) && !bare(r[1], r[3]);
  let fittings = 0;
  const tiles = readdirSync(DIR).filter(f => /^bake_-?\d+_-?\d+\.json$/.test(f));
  for (const f of ['bake.json', ...tiles]) {
    const file = path.join(DIR, f);
    if (!existsSync(file)) continue;
    const rows = JSON.parse(readFileSync(file, 'utf8')), rest = rows.filter(kept);
    if (rest.length === rows.length) continue;
    if (f === 'bake.json') fittings = rows.length - rest.length;
    if (rest.length) writeFileSync(file, JSON.stringify(rest));
    else unlinkSync(file);
  }
  const index = path.join(DIR, 'bake-tiles.json');
  writeFileSync(index, JSON.stringify(JSON.parse(readFileSync(index, 'utf8')).filter(k => existsSync(path.join(DIR, `bake_${k}.json`)))));
  // Neighbourhood props placed by hand rules: [lat, lon, ...] in lists by kind. The largest reach 1.9 m from their middle.
  const COMMUNITY = path.join(ROOT, 'public/data/seoul-community-props.json'), O = manifest.origin;
  const text = readFileSync(COMMUNITY, 'utf8'), sites = JSON.parse(text);
  let props = 0;
  for (const site of sites) for (const [kind, list] of Object.entries(site)) {
    if (!Array.isArray(list) || !Array.isArray(list[0])) continue;
    const rest = list.filter(([lat, lon]) => {
      const x = (lon - O.lon) * O.kx, z = (O.lat - lat) * O.kz;
      return free(x, z) && !bare(x, z) && reach(towers, x, z) > 1.95;
    });
    props += list.length - rest.length;
    site[kind] = rest;
  }
  if (props) writeFileSync(COMMUNITY, JSON.stringify(sites) + (text.endsWith('\n') ? '\n' : ''));
  console.log(`[${tag}] ${props} neighbourhood props left`);
  console.log(`[${tag}] ${fittings} fittings left with the houses`);
  // Cars parked along a cleared alley, where a tower of the same chunk goes (tiles of 2 km, places in steps of 0.05 m, scripts/bake-alley-parking.mjs)
  const lots = new Map(), PARK = path.join(ROOT, 'public/data/parking');
  for (const ck of new Set([...targets.map(t => t.ck), ...Object.keys(grounds)])) { for (const [, , , P] of add[ck] || []) put(lots, P); for (const P of grounds[ck] || []) put(lots, P); }
  let cars = 0;
  for (const f of readdirSync(PARK)) {
    const m = f.match(/^p_(-?\d+)_(-?\d+)\.bin$/), b = m && readFileSync(path.join(PARK, f));
    if (!b || b.length < 8 || b.readUInt32LE(0) !== 0x4b504c41) continue;
    const rest = [];
    for (let o = 8; o < b.length; o += 6) if (reach(lots, +m[1] * 2000 + b.readUInt16LE(o) * .05, +m[2] * 2000 + b.readUInt16LE(o + 2) * .05) > 2.7) rest.push(b.subarray(o, o + 6));
    const less = (b.length - 8) / 6 - rest.length;
    if (!less) continue;
    const head = Buffer.from(b.subarray(0, 8)); head.writeUInt32LE(rest.length, 4);
    writeFileSync(path.join(PARK, f), Buffer.concat([head, ...rest])); cars += less;
  }
  console.log(`[${tag}] ${cars} parked cars left`);

  hideBuildings({ ROOT, manifest, manTxt, chunks, targets, tag });
}
