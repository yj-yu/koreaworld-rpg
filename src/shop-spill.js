import { shopEntry } from '../public/lib/shop-entries.js';
import { sample } from './night-windows-lit.js';

// Keep a constant-size list of *displayed* shop fronts. One entry spans
// up to ten adjacent bays. No new material, texture or worker payload.
export const SHOP_EDGES = 8;
const RADIUS = 70, TILE = 500;
const { min, max, abs, round, floor, sqrt, imul } = Math;
const fade = v => v <= 0 ? 0 : v >= 1 ? 1 : v * v * (3 - 2 * v);
// The low four bits hold the bay count. Each of the next ten pairs is
// 0 = dark or shuttered, 1 = warm, 2 = neutral, 3 = cool. 24 bits fit
// exactly in a highp float. Match shop shOcc, closed and shTemp.
function lighting(f, rate, shutter) {
  let bits = f.n;
  if (rate < 0) return bits;
  for (let j = 0; j < f.n; j++) {
    const bay = f.bay + j * f.dir;
    if (f.closed >> j & 1) continue;
    if (!(f.open >> j & 1) && (sample(f.seed, bay, 29) <= shutter || sample(f.seed, bay, 0) > rate)) continue;
    const ct = sample(f.seed, bay, 31);
    bits |= (ct < .38 ? 1 : ct < .70 ? 2 : 3) << (4 + 2 * j);
  }
  return bits;
}

// Share of shops that keep their shutters down: 5% early in the evening, 22% from about 23:00
// (estimate). The same curve as "shut" in the shop shader and shutShare in shop-frames.js.
export const shutShare = rate => .22 - .17 * fade((rate - .8) / .12);

// A coarse extent is enough to skip most adjacent tiles. Keep only
// the four numbers per geometry, including any long shop overhangs.
function bounds(p) {
  let l = Infinity, h = -Infinity, b = Infinity, t = -Infinity;
  for (let i = 0; i + 11 < p.length; i += 12) {
    l = min(l, p[i], p[i+3]); h = max(h, p[i], p[i+3]);
    b = min(b, p[i+2], p[i+5]); t = max(t, p[i+2], p[i+5]);
  }
  return { l, h, b, t };
}
function gather(geo, x, z, out, seen, cache, r = RADIUS + 12) {
  const { position, normal, uv } = geo.attributes, open = geo.userData?.open;
  if (!uv || !normal) return;
  const p = position.array, n = normal.array, t = uv.array;
  // The broad phase is refreshed after 10 m. Its margin of 12 m exceeds the
  // maximum drift of the cached centre in either axis.
  let box = cache.get(geo);
  if (!box) cache.set(geo, box = bounds(p));
  if (box.l > x+r || box.h < x-r || box.b > z+r || box.t < z-r) return;
  for (let i = 0, j = 0; i + 11 < p.length; i += 12, j += 8) {
    const ax = p[i], az = p[i+2], bx = p[i+3], bz = p[i+5];
    if (min(ax,bx) > x+r || max(ax,bx) < x-r || min(az,bz) > z+r || max(az,bz) < z-r) continue;
    const dx = bx - ax, dz = bz - az, len = sqrt(dx*dx + dz*dz);
    const count = round(t[j+2] - t[j]), block = floor(t[j+1] / 512);
    if ((len < 2.6 && !shopEntry(len, ax, az, bx, bz)) || count < 1 || block < 1 || p[i+10] - p[i+1] < 1.8) continue;
    const inv = 1 / sqrt(n[i]*n[i] + n[i+2]*n[i+2]);
    if (!Number.isFinite(inv)) continue;
    const nx = n[i] * inv, nz = n[i+2] * inv;
    const dir = dz * nx - dx * nz < 0 ? -1 : 1;
    groups: for (let k = 0; k < count; k += 10) {
      const bays = min(10, count-k), mid = (k + bays*.5) / count;
      const cx = ax + dx*mid, cz = az + dz*mid, y = p[i+1], h = len * .5 * bays / count;
      const id = imul(round(cx*20), 73856093) ^ imul(round(cz*20), 19349663);
      const prev = seen.get(id);
      for (let t = prev; t; t = t.next) if (abs(t.x-cx)<.05 && abs(t.z-cz)<.05 && abs(t.y-y)<.1 &&
        abs(t.h-h)<.05 && abs(t.nx-nx)<.02 && abs(t.nz-nz)<.02) continue groups;
      let f = out[out.n];
      if (!f) out[out.n] = f = { score: 0 };
      out.n++;
      f.next = prev; seen.set(id, f);
      f.x = cx; f.z = cz; f.y = y; f.h = h; f.nx = nx; f.nz = nz; f.n = bays;
      f.open = f.closed = 0;
      const hours = geo.userData?.hours;
      if ((open?.size || hours?.size) && !k) for (let j = 0; j < bays; j++) {
        const slot = i/3*4 + (dir < 0 ? bays - 1 - j : j), active = hours?.get(slot);
        if (active === false) f.closed |= 1 << j;
        else if (active || open?.has(slot)) f.open |= 1 << j;
      }
      f.seed = (block-1)>>1; f.dir = dir; f.bay = round(t[j]) + k + (dir < 0 ? bays - 1 : 0);
    }
  }
}

// Lit fronts as rows for the ground light map (glowSources in public/app-ext/street-glow.js): one for
// about 5 m of front, as strong as the share of it that is lit. They already follow the hour.
export function litFronts(faces, n, rate, shutter) {
  const rows = [];
  for (let k = 0; k < n; k++) {
    const f = faces[k], bits = lighting(f, rate, shutter), bay = f.h * 2 / f.n, step = max(1, round(5 / bay));
    for (let i = 0; i < f.n; i += step) {
      const end = min(f.n, i + step);
      let lit = 0, at = 0;
      for (let j = i; j < end; j++) if (bits >> (4 + 2 * j) & 3) { lit++; at += (j + .5) * bay - f.h; }
      if (lit) rows.push([f.x - f.nz * at / lit, f.z + f.nx * at / lit, f.y + 2.9, '', 0, f.nx, f.nz, 1, 1.2 * min(1, lit * bay / 4.5), 1.3, true]);
    }
  }
  return rows;
}

export function createShopSpill(loaded) {
  const value = new Float32Array(SHOP_EDGES * 8);
  const keys = [], refs = [], opens = [], trading = [], faces = [], picks = [], seen = new Map(), cache = new WeakMap();
  let lastLimit, px = Infinity, pz = Infinity, tx, tz, oldY, oldX, oldZ, lf, lg, lr, ls;
  function update(cam, night, retail, limit = SHOP_EDGES) {
    const m = cam.matrixWorld.elements, x = m[12], y = m[13], z = m[14], fx = -m[8], fz = -m[10];
    // Make the heading continuous even at vertical pitch. A fixed backwards
    // penalty gives the shop in front priority without hard frustum edges.
    const cx = floor(x/TILE), cz = floor(z/TILE);
    if (tx !== cx || tz !== cz) {
      tx = cx; tz = cz;
      keys.length = 0;
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) keys.push((tx+i)+','+(tz+j));
    }
    let dirty = abs(x - px) > 10 || abs(z - pz) > 10;
    for (let i = 0; i < keys.length; i++) {
      const e = loaded.get(keys[i]);
      const g = (e?.waiting ? e.back : e)?.group?.userData.shopGeo;
      const o = g?.userData?.open, h = g?.userData?.hours;
      if (g !== refs[i] || o !== opens[i] || h !== trading[i]) { refs[i] = g; opens[i] = o; trading[i] = h; dirty = true; }
    }
    if (dirty) {
      px = x; pz = z;
      faces.n = 0; seen.clear();
      for (const g of refs) if (g) gather(g, px, pz, faces, seen, cache);
    }
    const d = fade((night-.2)/.72), rate = night <= .24 ? -1 : retail*(.26+.74*d*d);
    const shutter = night > .85 ? shutShare(retail) : .05;
    if (!dirty && limit === lastLimit && oldX === x && oldZ === z && oldY === y && lf === fx && lg === fz && lr === rate && ls === shutter) return;
    lastLimit = limit; oldX = x; oldZ = z; oldY = y; lf = fx; lg = fz; lr = rate; ls = shutter;
    picks.length = 0;
    let cutoff = RADIUS;
    for (let k = 0; k < faces.n; k++) {
      const f = faces[k];
      const dx = x-f.x, dz = z-f.z;
      const t = min(f.h, max(-f.h, dz*f.nx - dx*f.nz));
      const u = dx + t*f.nz, v = dz - t*f.nx;
      const r2 = u*u + v*v;
      if (r2 >= cutoff*cutoff) continue;
      const r = sqrt(r2);
      const score = r + .86*max(0, .72*r + u*fx + v*fz)
        + 1.35*max(0,-dx*f.nx - dz*f.nz) + 2*max(0,abs(y-f.y)-5);
      if (score >= cutoff) continue;
      f.score = score;
      let i = picks.length;
      while (i && picks[i-1].score > score) { picks[i] = picks[i-1]; i--; }
      picks[i] = f;
      if (picks.length > limit) cutoff = picks.pop().score;
    }
    let offset = 0;
    const soft = max(6, cutoff*.19);
    for (const f of picks) {
      // Selection order changes only at ties. A front crossing the cutoff
      // reaches zero before its slot is reused. No per-frame transition state.
      const weight = fade((cutoff - f.score) / soft);
      if (weight <= 0) break;
      value[offset++] = f.x; value[offset++] = f.z;
      value[offset++] = f.y; value[offset++] = f.h;
      value[offset++] = f.nx; value[offset++] = f.nz;
      value[offset++] = weight;
      value[offset++] = lighting(f,rate,shutter);
    }
    value.fill(0, offset);
  }
  // Painted shops within 170 m, for the light map.
  let rows = [], was = '', old = [], schedules = [];
  function fronts(cx, cz) {
    if (!(lr > 0)) { was = ''; return rows = []; }
    const tiles = [];
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      const e = loaded.get((floor(cx/TILE)+i)+','+(floor(cz/TILE)+j)), g = (e?.waiting ? e.back : e)?.group?.userData.shopGeo;
      if (g) tiles.push(g);
    }
    const key = [cx, cz, lr.toFixed(2), ls.toFixed(2), ...tiles.map(g => g.userData?.open?.size || 0)].join();
    if (key === was && tiles.length === old.length && tiles.every((g, i) => g === old[i] && schedules[i] === g.userData?.hours)) return rows;
    was = key; old = tiles; schedules = tiles.map(g => g.userData?.hours);
    const all = [], met = new Map();
    all.n = 0;
    for (const g of tiles) gather(g, cx, cz, all, met, cache, 170);
    return rows = litFronts(all, all.n, lr, ls);
  }
  return { value, update, fronts };
}
