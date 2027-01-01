// Facades of the Soongsil University campus: one model for all buildings.
// node scripts/gen-soongsil-campus.mjs [--check]
//
// The street lots keep the volume, roof and collision (scripts/fit-soongsil-campus.mjs runs
// first). This adds the outer skin: glass, storey bands, piers, entrances and name signs.
// Storeys come from the sources in scripts/soongsil-campus.md. Bay widths, materials and
// colours are estimates and the game lists them as such.
import { readFileSync, writeFileSync } from 'node:fs';
import { Document, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { weld } from '@gltf-transform/functions';
import { MeshoptDecoder } from 'meshoptimizer';
import earcut from 'three/src/extras/lib/earcut.js';
import { decodeChunk } from '../src/chunk-format.js';
import { heightAt } from './bake-props.mjs';
import { BUILDINGS, ENTRANCES, BRIDGES, ANCHOR } from './lib/soongsil-buildings.mjs';

export const FILE = 'public/models/heroes/campus-soongsil.glb';
const { glyphs } = JSON.parse(readFileSync(new URL('lib/soongsil-glyphs.json', import.meta.url)));
const demY = heightAt(ANCHOR.x, ANCHOR.z);
const mean = v => v.reduce((a, b) => a + b, 0) / v.length;
const lerp = (a, b, t) => a + (b - a) * t;

// Lit rooms stay the same on every run.
let seed = 20241;
const random = () => (seed = seed * 48271 % 2147483647) / 2147483647;

const PARAPET = 1.05; // the game stands a 1 m parapet on every lot
const ALLOY = 'a2aab0', DARK = '3a444b', WARM = 'e8d9b4';
const surfaces = {
  Cladding: { rough: .8, metal: .02 }, Mullions: { rough: .42, metal: .4 }, LowE: { rough: .2, metal: .35 },
  EveningGlow: { rough: .46, metal: .14, glow: [.65, .43, .225] },
};
for (const s of Object.values(surfaces)) Object.assign(s, { p: [], n: [], c: [], i: [] });
const { Cladding: stone, Mullions: metal, LowE: glass, EveningGlow: lamps } = surfaces;

const linear = v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
// Corners run anticlockwise as seen from the front. World metres, y above sea level.
function face(surface, pts, colour, gain = 1) {
  const [a, b, c] = pts, u = b.map((v, i) => v - a[i]), w = c.map((v, i) => v - a[i]);
  const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...n);
  if (l < 1e-6) return;
  const rgb = [0, 2, 4].map(i => Math.round(linear(Math.min(1, gain * parseInt(colour.slice(i, i + 2), 16) / 255)) * 255));
  const start = surface.p.length / 3;
  for (const [x, y, z] of pts) {
    surface.p.push(x - ANCHOR.x, y - demY, z - ANCHOR.z);
    surface.n.push(...n.map(v => v / l));
    surface.c.push(...rgb);
  }
  for (let i = 2; i < pts.length; i++) surface.i.push(start, start + i - 1, start + i);
}
const wall = (surface, [ax, az], [bx, bz], y0, y1, colour, gain) =>
  y1 - y0 > .02 && face(surface, [[ax, y0, az], [bx, y0, bz], [bx, y1, bz], [ax, y1, az]], colour, gain);
const lid = (surface, quad, y, colour, gain = 1) => face(surface, quad.map(([x, z]) => [x, y, z]), colour, gain);

// Outline of a street lot with the ground and roof the game gives it.
const chunks = {};
function lot(tile, index) {
  const b = (chunks[tile] ||= decodeChunk(readFileSync(`public/chunks/c_${tile}.bin`))).buildings[index];
  const pts = [];
  for (let i = 0; i < b.pts.length; i += 2) pts.push([b.pts[i], b.pts[i + 1]]);
  const area = pts.reduce((s, [x, z], i) => { const [u, v] = pts[(i + 1) % pts.length]; return s + x * v - u * z; }, 0);
  if (area > 0) pts.reverse();
  // Corners that leave the wall line by less than the glass stands out add nothing.
  const line = pts.slice();
  for (let i = 0; i < line.length && line.length > 4;) {
    const n = line.length, [a, b, c] = [line[(i + n - 1) % n], line[i], line[(i + 1) % n]], l = Math.hypot(c[0] - a[0], c[1] - a[1]);
    if (l && Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])) / l < .1) line.splice(i, 1); else i++;
  }
  const ground = pts.map(p => heightAt(...p)), datum = Math.min(mean(ground), heightAt(mean(pts.map(p => p[0])), mean(pts.map(p => p[1]))));
  return { pts, line, top: Math.max(datum + b.h, Math.max(...ground) + 2.6) };
}
const inside = ([x, z], P) => {
  let odd = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const [a, b] = P[i], [u, v] = P[j];
    if ((b > z) !== (v > z) && x < (u - a) * (z - b) / (v - b) + a) odd = !odd;
  }
  return odd;
};

const lots = BUILDINGS.map(b => ({ ...b, ...lot(b.tile, b.index) }));

// Wall lines moved out by d with mitred corners.
function offset(pts, d) {
  const n = pts.length, edge = i => {
    const [ax, az] = pts[i], [bx, bz] = pts[(i + 1) % n], l = Math.hypot(bx - ax, bz - az) || 1;
    return [(bz - az) / -l, (bx - ax) / l];
  };
  return pts.map(([x, z], i) => {
    const [a, b] = edge((i + n - 1) % n), [u, v] = edge(i), k = 1 + a * u + b * v;
    const s = d / Math.max(k, .45);
    return [x + (a + u) * s, z + (b + v) * s];
  });
}

function skin(b) {
  const { line: pts, top } = b, n = pts.length, floors = [];
  const bottom = Math.min(...pts.map(p => heightAt(...p))) - 1;
  for (let y = top - b.parapet - b.storey; y > bottom; y -= b.storey) floors.push(y);
  const rings = Object.fromEntries([['glass', .13], ['band', b.band.out], ['pier', b.pier.out], ['cap', b.band.out + .12]].map(([k, d]) => [k, offset(pts, d)]));
  for (let i = 0; i < n; i++) {
    const a = pts[i], c = pts[(i + 1) % n], len = Math.hypot(c[0] - a[0], c[1] - a[1]);
    if (len < .25) continue;
    const u = [(c[0] - a[0]) / len, (c[1] - a[1]) / len], out = [-u[1], u[0]];
    const spot = (s, d) => [a[0] + u[0] * s + out[0] * d, a[1] + u[1] * s + out[1] * d];
    const ring = (key, s) => s < .01 ? rings[key][i] : s > len - .01 ? rings[key][(i + 1) % n]
      : spot(s, { glass: .13, band: b.band.out, pier: b.pier.out, cap: b.band.out + .12 }[key]);
    // A neighbour hides the wall up to its own roof.
    const hidden = s => Math.max(-1, ...lots.filter(o => o !== b && inside(spot(s, .7), o.pts)).map(o => o.top));
    const steps = Math.max(1, Math.round(len / 1.2)), runs = [];
    for (let k = 0; k < steps; k++) {
      const h = hidden((k + .5) / steps * len), last = runs.at(-1);
      if (last && Math.abs(last.h - h) < .1) last.to = (k + 1) / steps * len;
      else runs.push({ h, from: k / steps * len, to: (k + 1) / steps * len });
    }
    for (const { h, from, to } of runs) {
      if (h > top - 1.2) continue;
      const samples = [0, .25, .5, .75, 1].map(t => heightAt(...spot(lerp(from, to, t), .6)));
      const low = Math.max(h, Math.min(...samples) - .3), wide = to - from, roof = top - b.parapet;
      const cap = () => {
        const colour = b.cap || b.wall;
        lid(stone, [spot(from, -.35), spot(to, -.35), ring('cap', to), ring('cap', from)], top + PARAPET, colour, 1.04);
      };
      if (wide < 1.6 && !b.round) { // a short return stays plain
        wall(stone, ring('pier', from), ring('pier', to), low, top + PARAPET, b.wall);
        cap();
        continue;
      }
      const gain = .97 + .06 * random();
      wall(glass, ring('glass', from), ring('glass', to), low, roof, b.glass, gain);
      const strip = (key, y0, y1, colour) => {
        y0 = Math.max(y0, low);
        if (y1 - y0 < .05) return;
        wall(stone, ring(key, from), ring(key, to), y0, y1, colour);
        lid(stone, [ring('glass', to), ring('glass', from), ring(key, from), ring(key, to)], y0, colour, .7);
      };
      for (const y of floors) if (y + b.band.high > low && y < roof)
        strip('band', y - b.band.high * .25, y + b.band.high * .75, b.band.colour || b.wall);
      strip('cap', roof - .1, top + PARAPET, b.cap || b.wall);
      cap();
      const bays = Math.max(1, Math.round(wide / b.bay)), step = wide / bays;
      const edgeStart = from < .01, edgeEnd = to > len - .01;
      const pier = (s, half) => {
        const s0 = Math.max(from, s - half), s1 = Math.min(to, s + half);
        const p0 = s0 < .01 ? ring('pier', 0) : spot(s0, b.pier.out), p1 = s1 > len - .01 ? ring('pier', len) : spot(s1, b.pier.out);
        const surface = b.pier.metal ? metal : stone, colour = b.pier.colour || b.wall;
        wall(surface, p0, p1, low, roof - .02, colour, 1.02);
        if (b.pier.wide < .2) return; // a slim mullion shows no sides
        if (s0 > .01) wall(surface, spot(s0, .13), p0, low, roof - .02, colour, .9);
        if (s1 < len - .01) wall(surface, p1, spot(s1, .13), low, roof - .02, colour, .9);
      };
      for (let k = 0; k <= bays; k++) {
        const corner = (k === 0 && edgeStart) || (k === bays && edgeEnd);
        if (b.round && corner) continue;
        pier(from + k * step, b.pier.wide / 2 * (corner ? 1.5 : 1));
        if (k < bays && b.mullion && step > b.pier.wide + 1.4) {
          const s = from + (k + .5) * step;
          wall(metal, spot(s - .04, .2), spot(s + .04, .2), low, roof, b.frame || ALLOY);
        }
      }
      for (const y of floors) {
        const y0 = y + b.band.high * .75, y1 = Math.min(roof, y + b.storey - b.band.high * .25);
        if (y0 < low || y1 - y0 < .8) continue;
        if (b.transom) wall(metal, spot(from, .19), spot(to, .19), y0 + (y1 - y0) * .68, y0 + (y1 - y0) * .68 + .06, b.frame || ALLOY);
        for (let k = 0; k < bays; k++) if (random() < b.lit) {
          const s0 = from + k * step + b.pier.wide / 2 + .06, s1 = from + (k + 1) * step - b.pier.wide / 2 - .06;
          if (s1 - s0 > .5) wall(lamps, spot(s0, .16), spot(s1, .16), y0 + .04, y1 - .04, b.glass, 1.05 + .3 * random());
        }
      }
    }
  }
}

// A box standing on the wall. s runs along the wall from the centre, d outwards.
function frameAt([x, z], b) {
  let best;
  b.pts.forEach(([ax, az], i) => {
    const [bx, bz] = b.pts[(i + 1) % b.pts.length], len = Math.hypot(bx - ax, bz - az);
    if (len < 2) return;
    const u = [(bx - ax) / len, (bz - az) / len], s = Math.max(1, Math.min(len - 1, (x - ax) * u[0] + (z - az) * u[1]));
    const p = [ax + u[0] * s, az + u[1] * s], gap = Math.hypot(x - p[0], z - p[1]);
    if (!best || gap < best.gap) best = { gap, u, p };
  });
  const { u, p } = best, at = (s, d) => [p[0] + u[0] * s - u[1] * d, p[1] + u[1] * s + u[0] * d];
  return at;
}
function box(surface, at, s0, s1, d0, d1, y0, y1, colour) {
  const [a, b, c, d] = [at(s0, d0), at(s1, d0), at(s1, d1), at(s0, d1)];
  wall(surface, d, c, y0, y1, colour);
  wall(surface, a, d, y0, y1, colour, .9);
  wall(surface, c, b, y0, y1, colour, .9);
  lid(surface, [d, c, b, a], y1, colour, 1.03);
  lid(surface, [a, b, c, d], y0, colour, .66);
}
function letters(text, at, d, y, high, colour, surface = metal) {
  const unit = high / 180, gap = 8, SPACE = 60, width = [...text].reduce((s, ch) => s + (ch === ' ' ? SPACE : glyphs[ch].w + gap), -gap) * unit;
  let pen = -width / 2;
  for (const ch of text) {
    if (ch === ' ') { pen += SPACE * unit; continue; }
    const { w, v, t } = glyphs[ch];
    for (let i = 0; i < t.length; i += 3) {
      const tri = [0, 1, 2].map(k => { const [x, z] = at(pen + v[t[i + k] * 2] * unit, d); return [x, y + v[t[i + k] * 2 + 1] * unit, z]; });
      const turn = k => [v[t[i + k] * 2], v[t[i + k] * 2 + 1]], [p, q, r] = [turn(0), turn(1), turn(2)];
      face(surface, (q[0] - p[0]) * (r[1] - p[1]) - (r[0] - p[0]) * (q[1] - p[1]) > 0 ? tri : tri.reverse(), colour);
    }
    pen += (w + gap) * unit;
  }
}

function entrance({ of, at: spot, name, wide = 6, high = 3.4, deep = 2.2, letter = .9, signY }) {
  const b = lots.find(l => l.id === of), at = frameAt(spot, b), y = heightAt(...at(0, 1.6)), out = Math.max(b.pier.out, b.band.out);
  const half = wide / 2, front = out + .5;
  box(stone, at, -half - .4, -half, .13, front, y - .8, y + high, DARK);
  box(stone, at, half, half + .4, .13, front, y - .8, y + high, DARK);
  wall(glass, at(-half, out + .12), at(half, out + .12), y - .1, y + high, '6f8f98');
  const doors = Math.max(2, Math.round(wide / 1.8));
  for (let i = 0; i <= doors; i++) {
    const s = lerp(-half + .05, half - .05, i / doors);
    wall(metal, at(s - .05, out + .2), at(s + .05, out + .2), y, y + high, ALLOY);
  }
  wall(metal, at(-half, out + .19), at(half, out + .19), y + 2.3, y + 2.4, ALLOY);
  wall(lamps, at(-half + .1, out + .15), at(half - .1, out + .15), y + 2.45, y + high - .1, WARM, .85);
  box(metal, at, -half - .9, half + .9, .13, out + deep, y + high, y + high + .34, '6d777d');
  if (name) letters(name, at, out + deep + .04, signY ? signY : y + high + .42, letter, 'eef0ee');
}

// Round piers up to a plain head that carries the name, as seen from the main gate.
function colonnade(b, { from, to, count, radius, out, head, sign, colour }) {
  const len = Math.hypot(to[0] - from[0], to[1] - from[1]), at = frameAt([(from[0] + to[0]) / 2, (from[1] + to[1]) / 2], b);
  const low = Math.min(heightAt(...from), heightAt(...to)) - .5, neck = b.top - head, arc = 5;
  for (let i = 0; i < count; i++) {
    const s = -len / 2 + len * (i + .5) / count, p = k => { const a = Math.PI * k / arc; return at(s - Math.cos(a) * radius, .13 + Math.sin(a) * (radius + out)); };
    for (let k = 0; k < arc; k++) wall(stone, p(k), p(k + 1), low, neck, colour, .9 + .12 * Math.sin(Math.PI * (k + .5) / arc));
  }
  box(stone, at, -len / 2 - .6, len / 2 + .6, .13, radius + out + .4, neck, b.top + PARAPET, colour);
  letters(sign, at, radius + out + .46, neck + 1.7, 2.7, '2d4654');
}

function bridge({ from, to, wide, y, high, colour }) {
  const len = Math.hypot(to[0] - from[0], to[1] - from[1]), u = [(to[0] - from[0]) / len, (to[1] - from[1]) / len];
  const side = k => (s, d) => [from[0] + u[0] * s * k + (k < 0 ? to[0] - from[0] : 0) - u[1] * d * k, from[1] + u[1] * s * k + (k < 0 ? to[1] - from[1] : 0) + u[0] * d * k];
  for (const k of [1, -1]) {
    const at = side(k);
    wall(glass, at(0, wide / 2), at(len, wide / 2), y + .4, y + high - .4, '6f8f98');
    wall(stone, at(0, wide / 2 + .06), at(len, wide / 2 + .06), y, y + .8, colour);
    wall(stone, at(0, wide / 2 + .06), at(len, wide / 2 + .06), y + high - .5, y + high, colour);
    for (let s = .8; s < len; s += 2) wall(metal, at(s, wide / 2 + .08), at(s + .1, wide / 2 + .08), y + .8, y + high - .5, ALLOY);
  }
  const at = side(1), h = wide / 2 + .06;
  lid(stone, [at(0, h), at(len, h), at(len, -h), at(0, -h)], y + high, colour, 1.03);
  lid(stone, [at(0, -h), at(len, -h), at(len, h), at(0, h)], y, colour, .66);
}

// Sloping glass with a frame along each edge and three lines across.
function pyramid(base, apex, colour) {
  base.forEach((a, i) => {
    const b = base[(i + 1) % base.length];
    face(glass, [a, b, apex], colour, [1.04, .92, 1][i % 3]);
    const push = p => { const n = normal(a, b, apex); return p.map((v, k) => v + n[k] * .07); };
    const mix = (p, q, t) => p.map((v, k) => lerp(v, q[k], t));
    const bar = (p, q, w) => {
      const n = normal(a, b, apex), d = q.map((v, k) => v - p[k]), l = Math.hypot(...d);
      const s = [n[1] * d[2] - n[2] * d[1], n[2] * d[0] - n[0] * d[2], n[0] * d[1] - n[1] * d[0]].map(v => v / l * w / 2);
      face(metal, [p.map((v, k) => v - s[k]), q.map((v, k) => v - s[k]), q.map((v, k) => v + s[k]), p.map((v, k) => v + s[k])].map(push), 'd5dadc');
    };
    bar(a, b, .3); bar(a, apex, .3); bar(b, apex, .3);
    for (const t of [.25, .5, .75]) { bar(mix(a, apex, t), mix(b, apex, t), .1); bar(mix(a, b, t), mix(mix(a, b, t), apex, .96), .1); }
  });
}
function normal(a, b, c) {
  const u = b.map((v, i) => v - a[i]), w = c.map((v, i) => v - a[i]);
  const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...n);
  return n.map(v => v / l);
}

// Flat slab from an outline with an optional hole.
function slab(outline, hole, y0, y1, colour) {
  const all = [...outline, ...hole || []], t = earcut(all.flat(), hole && [outline.length]);
  for (let i = 0; i < t.length; i += 3) {
    let tri = [t[i], t[i + 1], t[i + 2]].map(k => all[k]);
    const [[a, b], [c, d], [e, f]] = tri;
    if ((c - a) * (f - b) - (e - a) * (d - b) > 0) tri = tri.reverse();
    lid(stone, tri, y1, colour, 1.03);
    lid(stone, tri.slice().reverse(), y0, colour, .8);
  }
  const area = P => P.reduce((s, [x, z], i) => { const [u, v] = P[(i + 1) % P.length]; return s + x * v - u * z; }, 0);
  for (const [P, out] of [[outline, true], [hole, false]]) {
    if (!P) continue;
    const Q = area(P) > 0 === out ? P.slice().reverse() : P;
    Q.forEach((p, i) => wall(stone, p, Q[(i + 1) % Q.length], y0, y1, colour));
  }
}

const by = id => lots.find(l => l.id === id);
const count = () => Object.values(surfaces).reduce((s, v) => s + v.i.length / 3, 0);
for (const b of lots) {
  const from = count();
  skin(b);
  if (b.columns) colonnade(b, b.columns);
  if (process.argv.includes('--list')) console.log(b.id, count() - from);
}
ENTRANCES.forEach(entrance);
BRIDGES.forEach(bridge);

{ // Shinyang Hall: the third floor is a glass pyramid over the west corner.
  const b = by('shinyang'), y = b.top + PARAPET;
  pyramid([[-1763.2, 7811.2], [-1745.4, 7826.2], [-1741.6, 7804.6]].map(([x, z]) => [x, y, z]), [-1750.2, y + 9.5, 7813.6], '7fa3ad');
}
{ // The library's glazed rooftop floor.
  const y = by('library').top, P = [[-1712.9, 7784.1], [-1716.3, 7802], [-1708.2, 7803.4], [-1704.9, 7785.5]];
  P.forEach((p, i) => {
    const q = P[(i + 1) % 4], len = Math.hypot(q[0] - p[0], q[1] - p[1]), at = (s, d) => [p[0] + (q[0] - p[0]) / len * s - (q[1] - p[1]) / len * d, p[1] + (q[1] - p[1]) / len * s + (q[0] - p[0]) / len * d];
    wall(glass, p, q, y, y + 3.8, '6f8f98');
    for (let s = 0; s <= len; s += len / Math.round(len / 2)) wall(metal, at(s - .06, .08), at(s + .06, .08), y, y + 3.8, ALLOY);
  });
  slab([[-1713.6, 7783], [-1717.4, 7802.9], [-1707.4, 7804.6], [-1703.8, 7784.7]], null, y + 3.8, y + 4.2, 'd9d9d3');
}
{ // Canopy with a round opening between Cho Man-sik and Westminster Halls.
  const y = heightAt(-1756, 7731) + 9;
  slab([[-1748, 7725], [-1750.3, 7738.3], [-1762.4, 7736.4], [-1761.6, 7722.2]],
    [[-1753.6, 7726.5], [-1756, 7727.4], [-1757.4, 7729.3], [-1757.4, 7731.2], [-1756.5, 7732.1], [-1753.2, 7732.6], [-1751.3, 7731.7], [-1750.3, 7729.8], [-1750.8, 7727.4]],
    y, y + .5, 'd4d2ca');
}
{ // Student Union: a balcony on every floor looks over the playing field.
  const deck = (a, b, levels, d0) => {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
    const at = (s, d) => [a[0] + u[0] * s - u[1] * d, a[1] + u[1] * s + u[0] * d];
    levels.forEach((y, i) => {
      const d = d0 - i * .55;
      if (Math.max(heightAt(...at(len / 2, d)), heightAt(...at(2, d)), heightAt(...at(len - 2, d))) > y - 2.4) return;
      box(stone, at, .4, len - .4, .13, d, y - .3, y, 'd6d5cf');
      wall(glass, at(.5, d - .05), at(len - .5, d - .05), y, y + 1.05, '9db4ba');
      wall(metal, at(.5, d - .02), at(len - .5, d - .02), y + 1.05, y + 1.13, ALLOY);
    });
  };
  const levels = id => { const b = by(id), v = []; for (let y = b.top - b.parapet - b.storey; y > 84; y -= b.storey) v.push(y); return v.reverse(); };
  deck([-1885, 7720.65], [-1974, 7714.96], levels('union-south'), 2.9);
  deck([-1870.2, 7646], [-1874.4, 7711], levels('union-east'), 2.9);
}

const doc = new Document(), buffer = doc.createBuffer(), scene = doc.createScene('campus-soongsil');
doc.getRoot().getAsset().copyright = 'KO-OP contributors, CC-BY-SA-4.0. Outlines (c) OpenStreetMap contributors, ODbL';
let triangles = 0;
for (const [name, s] of Object.entries(surfaces)) {
  const accessor = (type, array) => doc.createAccessor().setType(type).setArray(array).setBuffer(buffer);
  const material = doc.createMaterial(name).setRoughnessFactor(s.rough).setMetallicFactor(s.metal);
  if (s.glow) material.setEmissiveFactor(s.glow);
  const primitive = doc.createPrimitive().setMaterial(material)
    .setAttribute('POSITION', accessor('VEC3', new Float32Array(s.p))).setAttribute('NORMAL', accessor('VEC3', new Float32Array(s.n)))
    .setAttribute('COLOR_0', accessor('VEC3', new Uint8Array(s.c)).setNormalized(true)).setIndices(accessor('SCALAR', new Uint32Array(s.i)));
  scene.addChild(doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(primitive)));
  triangles += s.i.length / 3;
  console.log(name, s.i.length / 3);
}
await doc.transform(weld());
console.log(`${lots.length} lots, ${triangles} triangles, demY ${demY.toFixed(2)}`);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
if (process.argv.includes('--check')) {
  await MeshoptDecoder.ready;
  const old = await io.registerDependencies({ 'meshopt.decoder': MeshoptDecoder }).read(FILE);
  const count = old.getRoot().listMeshes().flatMap(m => m.listPrimitives()).reduce((s, p) => s + p.getIndices().getCount() / 3, 0);
  if (Math.abs(count - triangles) > triangles * .002) throw Error(`${FILE} has ${count} triangles, run the generator again`);
} else writeFileSync(FILE, await io.writeBinary(doc));
