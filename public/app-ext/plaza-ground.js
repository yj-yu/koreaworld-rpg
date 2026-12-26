// Ground the survey says is paved: toll plazas (traffic-ext/toll-gates) and rest areas (props/rest-survey). The trees the chunk worker
// lines up beside the narrower road of the map would stand among the booths and in the bays, so they are taken out here.
import { tollGates } from '../traffic-ext/toll-gates/load.js';
import { pavedAt } from '../traffic-ext/toll-gates/surface.js';
import { SECTIONS } from '../traffic-ext/toll-gates/codec.js';
import { restStore } from '../props/rest-survey/store.js';

const { abs, floor, hypot, max, min } = Math, CHUNK = 500, CELL = 2000, PATIENCE = 2500, CROWN = 2.5;
const inside = (x, z, R) => { let c = false; for (let i = 0, j = R.length - 1; i < R.length; j = i++) if ((R[i][1] > z) !== (R[j][1] > z) && x < (R[j][0] - R[i][0]) * (z - R[i][1]) / (R[j][1] - R[i][1]) + R[i][0]) c = !c; return c; };
// Paved here, at a toll plaza: between the outer lanes of the cross section, a little more for the crown of the tree.
export function onPlaza(g, x, z) {
  const s = Math.sin(g.angle), c = Math.cos(g.angle), dx = x - g.x, dz = z - g.z, v = dx * s + dz * c, o = -dx * c + dz * s;
  if (abs(v) > SECTIONS.at(-1) || o < g.lo - 20 || o > g.hi + 20) return false;
  g.ground ||= SECTIONS.map(q => pavedAt(g.body().lanes, q));
  return (g.ground[min(SECTIONS.length - 1, max(0, Math.round((v - SECTIONS[0]) / 10)))] || []).some(([a, b]) => o > a - CROWN && o < b + CROWN);
}
export function onRest(s, x, z) {
  const b = s.box ||= s.ring.reduce((b, [p, q]) => [min(b[0], p), min(b[1], q), max(b[2], p), max(b[3], q)], [Infinity, Infinity, -Infinity, -Infinity]);
  if (x < b[0] - 12 || x > b[2] + 12 || z < b[1] - 12 || z > b[3] + 12) return false;
  // Lawns and slopes of a large outline keep their trees: only strips, ways and buildings are cleared.
  const dx = x - s.x, dz = z - s.z, u = dx * s.ux + dz * s.uz, n = -dx * s.uz + dz * s.ux;
  return inside(x, z, s.ring) && s.strips.some(q => u > q.k * 4 - 1.5 && u < (q.k + q.m) * 4 + 1.5 && n > q.n0 - 1.5 && n < q.n1 + 1.5) || s.buildings.some(q => abs((x - q.x) * s.ux + (z - q.z) * s.uz) < q.hu + 2 && abs((z - q.z) * s.ux - (x - q.x) * s.uz) < q.hn + 2);
}

export function createPlazaGround({ gates = tollGates, rests = restStore() } = {}) {
  let grid = null;
  const load = async () => { const G = await gates(); if (!G || grid) return; grid = new Map(); for (const g of G) if (!g.own) { const k = floor(g.x / CELL) + ',' + floor(g.z / CELL); grid.has(k) ? grid.get(k).push(g) : grid.set(k, [g]); } };
  const near = (x, z, r) => { const out = []; if (grid) for (let a = floor((x - r - 100) / CELL); a <= floor((x + r + 100) / CELL); a++) for (let b = floor((z - r - 100) / CELL); b <= floor((z + r + 100) / CELL); b++) for (const g of grid.get(a + ',' + b) || []) if (hypot(g.x - x, g.z - z) < r + 100) out.push(g); return out; };
  const around = (tx, tz) => { const x = (tx + .5) * CHUNK, z = (tz + .5) * CHUNK; return [near(x, z, 380), (rests(tx, tz) || []).filter(s => s.ring.some(p => abs(p[0] - x) < 300 && abs(p[1] - z) < 300))]; };
  const on = ([G, S], x, z) => G.some(g => onPlaza(g, x, z)) || S.some(s => onRest(s, x, z));
  // The street trees ask for one place at a time, chunk after chunk: the last few chunks are kept for a moment.
  const kept = new Map(); let since = -Infinity;
  return {
    at(x, z) {
      const t = performance.now(), tx = floor(x / CHUNK), tz = floor(z / CHUNK), k = tx + ',' + tz; if (t - since > 2000 || kept.size > 30) { kept.clear(); since = t; }
      let l = kept.get(k); if (!l) kept.set(k, l = around(tx, tz)); return (l[0].length > 0 || l[1].length > 0) && on(l, x, z);
    },
    // Before a chunk is built. A slow line does not hold it up for longer than PATIENCE ms.
    async ready(tx, tz) { let t; await Promise.race([Promise.all([load(), rests.ready(tx, tz)]).catch(() => {}), new Promise(r => { t = setTimeout(r, PATIENCE); })]); clearTimeout(t); },
    clearTrees(built) {
      const l = around(built.tx, built.tz); if (!l[0].length && !l[1].length) return;
      for (const key of ['trees0Mats', 'trees1Mats']) {
        const a = built[key]; if (!a) continue; let end = 0;
        for (let i = 0; i < a.length; i += 16) { const px = a[i + 12], pz = a[i + 14]; if (on(l, px, pz)) continue; if (end !== i) a.copyWithin(end, i, i + 16); end += 16; }
        if (end !== a.length) built[key] = end ? a.subarray(0, end) : null;
      }
    },
  };
}
