// Seoul only. OSM subway entrances and ways (Geofabrik South Korea, 2026-12-18,
// ODbL) vs the game's quantized building outlines. Each reviewed row contains
// [station id, exit ref, chunk, kind, height, estimated height bit, xz ring,
// evidence, OSM way id]. 'S' means highway=steps. An estimate (way id 0) is
// a narrow, low, estimated-height residential box at a numbered entrance.
// A business, a large connected building or a nearby wall is NOT a mask.
// Keep the exact ring as a precondition. Never reuse an old building index.
import fs from 'node:fs';
import path from 'node:path';
import { decodeChunk } from '../../src/chunk-decode.js';
import { isHiddenFootprint } from './carriageway-buildings.mjs';
import { hideBuildings } from './hide-buildings.mjs';

const round = x => Math.round(x * 10) / 10;
export function stationFootprints(ROOT, stations, check) {
  const dir = path.join(ROOT, 'public/chunks');
  const manTxt = fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8');
  const manifest = JSON.parse(manTxt);
  const rows = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/transit/station-entrance-footprints.json')));
  const chunks = new Map(), targets = [], axes = new Map();
  for (const [id, ref, ck, k, h, hEst, P, evidence] of rows) {
    if (!stations.some(s => s.id === id && (!s.exits || s.exits.some(e => e[3] === ref))))
      throw Error('Missing station entrance: ' + id + '/' + ref);
    if (!chunks.has(ck)) {
      const meta = manifest.chunks[ck], buf = fs.readFileSync(path.join(dir, meta.file));
      chunks.set(ck, { ck, meta, buf, dec: decodeChunk(buf) });
    }
    let cx = 0, cz = 0, len = 0, yaw = 0;
    for (let i = 0; i < P.length; i += 2) {
      cx += P[i]; cz += P[i + 1];
      const j = (i + 2) % P.length, dx = P[j] - P[i], dz = P[j + 1] - P[i + 1];
      const l = Math.hypot(dx, dz);
      if (l > len) { len = l; yaw = Math.atan2(dx, dz) * 180 / Math.PI; }
    }
    cx = round(cx * 2 / P.length); cz = round(cz * 2 / P.length);
    const matches = chunks.get(ck).dec.buildings.flatMap((b, bi) => {
      if (b.k !== k || round(b.h) !== h || b.hEst !== hEst || b.pts.length !== P.length) return [];
      if (isHiddenFootprint(b.pts)) return round(b.pts[0]) === cx && round(b.pts[1]) === cz ? [{ bi, hidden: true }] : [];
      return b.pts.every((v, i) => round(v) === P[i]) ? [{ bi }] : [];
    });
    if (matches.length !== 1) throw Error('Review changed entrance footprint: ' + id + '/' + ref + ' ' + ck);
    const [{ bi, hidden }] = matches;
    if (!hidden) targets.push({ ck, bi, P, h, cx, cz });
    if (evidence === 'elevated') continue;
    const key = id + '/' + ref;
    if (!axes.has(key) || len > axes.get(key).len) axes.set(key, { cx, cz, yaw, len });
  }
  if (targets.length && check) throw Error(targets.length + ' station footprints need rebuilding');
  if (targets.length) hideBuildings({ ROOT, manifest, manTxt, chunks, targets, keepSigns: true, tag: 'station-entrances' });
  separateShopPoints(dir, manifest, check);
  removeEntranceTrim(dir, rows, check);
  return axes;
}

// Six addresses lost the only possible facade within 12.5 m when the stair
// boxes and Sanggye's ground-level proxy were replaced. Keep the original
// shop points for search and deliveries. Do not invent a wall across the road.
function separateShopPoints(dir, manifest, check) {
  const sites = [
    ['-19,4', -9088.2, 2155.9, 2], ['-7,18', -3125.9, 9334.2, 1],
    ['3,18', 1737.31, 9456.59, 1], ['3,18', 1707.5, 9427.6, 1],
    ['7,11', 3711.1, 5539.4, 1], ['16,-21', 8433.4, -10474, 4],
  ];
  const points = manifest.stationShopPoints ??= {};
  let changed = false;
  for (const [key,x,z,count] of sites) {
    const tile = manifest.chunks[key], file = tile.sFile, src = path.join(dir,file);
    const rows = JSON.parse(fs.readFileSync(src)), same = r => r[0] === x && r[1] === z;
    const old = points[file] || [], live = rows.filter(same);
    if (old.filter(same).length + live.length !== count) throw Error('Review station shops in ' + key);
    if (!live.length) continue;
    if (check) throw Error('Unattached station shop signs in ' + key);
    const keep = rows.filter(r => !same(r));
    points[file] = old.concat(live);
    fs.writeFileSync(src, JSON.stringify(keep));
    tile.s = keep.length;
    changed = true;
  }
  if (changed) {
    manifest.stats.signs = Object.values(manifest.chunks).reduce((n,c) => n+(c.s || 0), 0);
    fs.writeFileSync(path.join(dir,'manifest.json'), JSON.stringify(manifest));
  }
}

// Facade decorations are baked at the wall midpoint. A retired wall must
// not leave a free-standing villa door or awning on the pavement. Keep
// all shops, shop signs and unrelated props, even on the same pavement.
function removeEntranceTrim(dir, rows, check) {
  const tiles = new Map();
  for (const [, , , , , , p] of rows) for (let i = 0; i < p.length; i += 2) {
    const j = (i + 2) % p.length, x = (p[i] + p[j])/2, z = (p[i+1] + p[j+1])/2;
    const tile = Math.floor(x/1000) + '_' + Math.floor(z/1000);
    if (!tiles.has(tile)) tiles.set(tile, []);
    tiles.get(tile).push([x,z]);
  }
  const removed = new Set();
  for (const [tile, points] of tiles) {
    const file = path.join(dir, 'bake_' + tile + '.json');
    if (!fs.existsSync(file)) continue;
    const props = JSON.parse(fs.readFileSync(file));
    const keep = props.filter(row => {
      const [slot,x,,z] = row;
      if (![4,5,6,17,18].includes(slot) || !points.some(([a,b]) => (x-a)**2 + (z-b)**2 < .25**2)) return true;
      removed.add(JSON.stringify(row));
      return false;
    });
    if (props.length === keep.length) continue;
    if (check || !keep.length) throw Error('Review station facade trim in ' + tile);
    fs.writeFileSync(file, JSON.stringify(keep));
  }
  if (removed.size) {
    const file = path.join(dir, 'bake.json');
    const props = JSON.parse(fs.readFileSync(file));
    fs.writeFileSync(file, JSON.stringify(props.filter(row => !removed.has(JSON.stringify(row)))));
    console.log('[station-entrances] retired facade props', removed.size);
  }
}

// Project walls into canopy space. Clip each edge against the full envelope
// including the fascia. A corner-only test misses thin walls and long edges.
export function touchesEntrance(P, x, z, dx, dz, scale = 1, main = false) {
  let inside = false;
  for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) {
    const ax = P[j] - x, az = P[j + 1] - z, bx = P[i] - x, bz = P[i + 1] - z;
    if ((az > 0) !== (bz > 0) && ax - az * (bx - ax) / (bz - az) > 0) inside = !inside;
    let lo = 0, hi = 1;
    const clip = (a, b, min, max) => {
      if (a === b) return min <= a && a <= max;
      const l = (min - a) / (b - a), r = (max - a) / (b - a);
      lo = Math.max(lo, Math.min(l, r)); hi = Math.min(hi, Math.max(l, r));
      return lo <= hi;
    };
    if (clip(ax * dz - az * dx, bx * dz - bz * dx, -2.1*scale, 2.1*scale) &&
        clip(ax * dx + az * dz, bx * dx + bz * dz, main ? -4.3 : -3.25*scale - .55, 3.15*scale)) return true;
  }
  return inside;
}

// The stair end, not the centre of a long roof, is often mapped. Keep the
// entrance on that side. Gasan steps follow OSM ways 313324742, 313324743,
// 552128789. The west connection abuts the office (way 168384916).
const stairs = { 'gasan/2': 199.1, 'gasan/11': 199.3, 'gasan/10': 109.5 };
export function fitEntrance(s, exit, axis, chunk, probes, stats, overview, placed, asphalt) {
  const { cx: x, cz: z } = exit, key = s.id + '/' + exit.ref;
  if (axis && Math.hypot(x-axis.cx, z-axis.cz) > 20) axis = null;
  const walls = [], roads = [];
  for (let tx = Math.floor(x / 500) - 1; tx <= Math.floor(x / 500) + 1; tx++)
    for (let tz = Math.floor(z / 500) - 1; tz <= Math.floor(z / 500) + 1; tz++) {
      const c = chunk(tx, tz);
      if (!c) continue;
      for (const { pts: p } of c.buildings) {
        if (isHiddenFootprint(p)) continue;
        let left = true, right = true, front = true, back = true;
        for (let i = 0; i < p.length; i += 2) {
          left &&= p[i] < x - 26; right &&= p[i] > x + 26;
          front &&= p[i + 1] < z - 26; back &&= p[i + 1] > z + 26;
        }
        if (!(left || right || front || back)) walls.push(p);
      }
      for (const { pts: p, c: kind, flags, w } of c.roads) {
        if (kind > 5 || (flags & 1)) continue;
        for (let j = 2; j < p.length; j += 2) {
          const a = p[j - 2], b = p[j - 1], u = p[j], v = p[j + 1], r = w / 2 + 22;
          if (Math.min(a,u) > x+r || Math.max(a,u) < x-r || Math.min(b,v) > z+r || Math.max(b,v) < z-r) continue;
          roads.push([a, b, u-a, v-b, w/2]);
        }
      }
    }
  if (overview) for (const r of overview) {
    if (r[0] > 4) continue;
    for (let i = 2; i + 3 < r.length; i += 2) {
      const a = r[i], b = r[i+1], u = r[i+2], v = r[i+3], d = 22 + r[1]/2;
      if (Math.min(a,u) > x+d || Math.max(a,u) < x-d || Math.min(b,v) > z+d || Math.max(b,v) < z-d) continue;
      roads.push([a, b, u-a, v-b, r[1]/2]);
    }
  }
  const rad = Math.PI / 180;
  let scale = 1;
  const blocked = (cx, cz, yaw) => walls.some(p => touchesEntrance(p, cx, cz, Math.sin(yaw * rad), Math.cos(yaw * rad), scale + .01, !!overview));
  const rawHit = blocked(x, z, exit.yaw);
  if (rawHit) stats.contacts++;
  const crowded = (cx, cz) => placed.some(q => q.scale !== 0 &&
    (cx-q.cx)**2 + (cz-q.cz)**2 < (3.55*(scale + (q.scale ?? 1)))**2);
  // The drawn street is wider than its centre line and width at corners and side street mouths.
  const rawStreet = asphalt && asphalt(x, z, exit.yaw, 1) > 0;
  if (rawStreet) stats.onStreet++;
  if (!overview && !axis && !rawHit && !rawStreet && !(key in stairs) && !crowded(x,z)) return;
  let yaw = stairs[key] ?? exit.yaw;
  if (axis && !(key in stairs)) {
    yaw = axis.yaw;
    if (Math.cos((yaw - exit.yaw) * rad) < 0) yaw += 180;
  }
  let roadChecks = probes;
  const clear = (cx, cz, angle) => {
    const dx = Math.sin(angle * rad), dz = Math.cos(angle * rad);
    if (blocked(cx, cz, angle) || crowded(cx,cz)) return false;
    for (const [a, b, u, v, r] of roads) for (const [along, across, pad] of roadChecks) {
      const px = cx + dx*along + dz*across - a, pz = cz + dz*along - dx*across - b;
      const t = Math.max(0, Math.min(1, (px*u + pz*v) / (u*u + v*v || 1)));
      if ((px-t*u)**2 + (pz-t*v)**2 < (r+pad+.02)**2) return false;
    }
    return true;
  };
  // Search the same side of the street, starting at the mapped point.
  // Avoid moving across a carriageway to find space on the other side.
  const candidates = key in stairs ? [yaw] : [yaw, exit.yaw, yaw+180, yaw+90, yaw-90, yaw+30, yaw-30, yaw+60, yaw-60];
  const angles = [...new Set(candidates.map(a => round((a + 720) % 360)))];
  // Exits run along their street, so first look for a spot of nearly full size that keeps the bearing. Where none is free of
  // asphalt on this side of an alley, look across it, and only then across a main street (a point drawn between two
  // carriageways). Last, fall back to the roads' own widths as before.
  const along = angles.filter(a => Math.abs(Math.sin((a - yaw) * rad)) < .1), sizes = [[1,8],[.8,9],[.65,11],[.55,20]];
  const passes = rawStreet ? [[1,0,along,sizes.slice(0,2)],[1,0,angles],[1,3.5,angles],[1,Infinity,angles],[0,0,angles]] :
    asphalt ? [[1,0,angles],[0,0,angles]] : [[0,0,angles]];
  for (const [dry, alley, turns, fits = sizes] of passes) for (const [size, range] of fits) for (let r = 0; r <= range; r += .5) {
    if (size !== scale) {
      scale = size;
      roadChecks = probes.map(row => row.map(v => v * size));
      if (overview) roadChecks.push([0,0,1.8], [-3.8,0,1.5], [-3.2,0,.5]);
    }
    const n = r === 0 ? 1 : Math.max(16, Math.ceil(r * 6));
    for (const angle of turns) for (let i = 0; i < n; i++) {
      const a = i * 2 * Math.PI / n;
      // The east stairs run north from node 3192369184. Centre the cover
      // over the first flight, west of the signal mast on Beotkkot-ro.
      const cx = round((key === 'gasan/2' ? -8400.1 : x) + r * Math.cos(a));
      const cz = round((key === 'gasan/2' ? 9407.5 : z) + r * Math.sin(a));
      if (!clear(cx, cz, angle)) continue;
      if (dry && asphalt(cx, cz, angle, size) > 0) continue;
      if (roads.some(([ax,az,u,v,half]) => {
        if (half < alley) return false;
        const d = (cx-x)*v - (cz-z)*u;
        if (!d) return false;
        const t = ((ax-x)*v-(az-z)*u)/d, f = ((ax-x)*(cz-z)-(az-z)*(cx-x))/d;
        return t > 0 && t < 1 && f >= 0 && f <= 1;
      })) continue;
      exit.cx = cx; exit.cz = cz; exit.yaw = angle;
      if (scale < 1) { stats.compact++; exit.scale = scale; }
      if (r) stats.moved++;
      if (asphalt && !dry && asphalt(cx, cz, angle, size) > 0) stats.stillOnStreet.push(key);
      return;
    }
  }
  if (rawHit || crowded(x,z)) {
    if (overview) throw Error('Blocked primary station entrance ' + key);
    // No safe freestanding cover. Retain the mapped link without putting
    // stairs or a pedestrian emitter inside the host building.
    exit.scale = 0;
    stats.linked.push(key);
  } else if (rawStreet) stats.stillOnStreet.push(key);
}
