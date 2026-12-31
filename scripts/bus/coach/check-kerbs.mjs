// Offline only. Test the location in the game tile and the rounded location
// selected by the journey guide. Neither is a real-world boarding instruction.
import { readFileSync } from 'node:fs';
import { openWorld } from '../../regional-services/island-world.mjs';
import { setSeoulHeroLandmarks } from '../../../src/districts.js';
import { canLeave, settleArrival } from '../../../src/arrival.js';
import { near, nearRail, segD } from '../../lib/korea-cells.mjs';
import { corrections, shiftPoint } from './kerbs.mjs';

const root = new URL('../../../public/', import.meta.url);
const read = file => JSON.parse(readFileSync(new URL(file + '.json', root)));
const landmarks = read('data/world-static').heroLandmarks;
const models = read('data/landmarks-meta').meta;
const { origin } = read('chunks/manifest');
// A custom landmark replaces its ordinary building shell in the streamer.
// In particular, the empty ground floor under the Osong tracks must stay open.
setSeoulHeroLandmarks(landmarks);

function onSameSide(x, z, tx, tz) {
  return near(x, z, cell => cell.r.some(([half, line, kind, bridge]) => {
    if (kind > 4 || bridge) return false;
    for (let i = 2; i < line.length; i += 2) {
      const a = line[i - 2], b = line[i - 1], u = line[i], v = line[i + 1];
      const dx = u - a, dz = v - b, len = Math.hypot(dx, dz);
      if (!len || Math.abs(dx * tx + dz * tz) < .99 * len) continue;
      // Project onto this very segment, not the imaginary line beyond it.
      const along = ((x - a) * dx + (z - b) * dz) / len;
      if (along < -.2 || along > len + .2) continue;
      const side = (a - x) * tz - (b - z) * tx;
      const dist = segD(x, z, a, b, u, v);
      if (side > 0 && Math.abs(dist - half - 1.8) < 2) return true;
    }
    return false;
  }));
}

function outsideLandmarks(x, z) {
  for (const h of landmarks) {
    const dx = x - (h.lon - origin.lon) * origin.kx;
    const dz = z - (origin.lat - h.lat) * origin.kz;
    if (Math.hypot(dx, dz) > (h.exclusionRadius || 52) + 12) continue;
    const model = models.find(m => m.id === h.id);
    if (!model?.coll) return false;
    const c = Math.cos(model.ry || 0), s = Math.sin(model.ry || 0);
    const u = dx * c - dz * s, v = dx * s + dz * c;
    for (const shape of model.coll) {
      if (!Array.isArray(shape) && !shape.pts?.length) return false;
      const [a, b, d, e] = Array.isArray(shape) ? shape : [
        Math.min(...shape.pts.map(p => p[0])), Math.max(...shape.pts.map(p => p[0])),
        Math.min(...shape.pts.map(p => p[1])), Math.max(...shape.pts.map(p => p[1]))
      ];
      if (u > a - 1 && u < b + 1 && v > d - 1 && v < e + 1) return false;
    }
  }
  return true;
}

function arrival(G, x, z) {
  const c = G.streamer.collider, p = { x, z, y: G.surface(x, z) };
  settleArrival(c, p, G.surface);
  return {
    push: Math.hypot(p.x - x, p.z - z),
    leave: canLeave(c, p, G.surface),
    roof: Number.isFinite(c.roofAt(x, z, Infinity)), water: G.coverAt(x, z) === 3
  };
}

async function verify(world, rule) {
  const [name, a, b, dx, dz] = rule;
  const [x, z] = shiftPoint(rule).map(n => n / 10);
  const norm = Math.hypot(dx, dz), tx = dx / norm, tz = dz / norm;
  const G = await world.around(x, z, 64);
  const before = arrival(G, Math.round(a / 10), Math.round(b / 10));
  const fail = reason => { throw Error(name + ' ' + [a, b] + ': ' + reason); };
  if (!before.roof || before.leave && before.push < 3) fail('review original obstruction');
  if (!onSameSide(x, z, tx, tz)) fail('road alignment');
  if (nearRail([[x, z]], 5)) fail('track nearby');
  for (const [u, v] of [[x, z], [Math.round(x), Math.round(z)]]) {
    const now = arrival(G, u, v);
    if (now.push > .001 || now.roof || now.water || !now.leave) fail('landing');
    // Check the short walk away from the carriageway to the waiting side.
    let y = G.surface(u, v);
    for (let i = 0; i <= 8; i++) {
      const x = u - tz * i / 4, z = v + tx * i / 4;
      const c = G.streamer.collider, p = { x, z, y };
      settleArrival(c, p, G.surface);
      if (!Number.isFinite(p.y) || Math.abs(p.y - y) > .35 || Math.hypot(x - p.x, z - p.z) > .001 ||
          G.coverAt(x, z) === 3 || Number.isFinite(c.roofAt(x, z, Infinity)) || !outsideLandmarks(x, z))
        fail('waiting side ' + i);
      y = p.y;
    }
  }
  console.log(name, [a,b], 'was pushed', before.push.toFixed(2), 'could leave', before.leave, 'now', x, z);
}

const world = await openWorld();
try {
  for (const rule of corrections) await verify(world, rule);
  if (process.argv.includes('--all')) {
    const { pages } = read('korea/coach-links/index');
    const seen = new Set();
    for (const [, hash] of pages) for (const rows of read('korea/coach-links/' + hash)) {
      for (const [kind, , x, z, calls] of rows) if (kind === 9) {
        for (const [, u, v] of [[null, x, z], ...calls]) {
          const key = u + ',' + v;
          if (seen.has(key)) continue;
          seen.add(key);
          const G = await world.around(u, v, 28);
          const check = arrival(G, u, v);
          if (!check.leave || check.water || check.push >= 3) throw Error('Review intercity landing ' + key);
        }
      }
    }
    console.log('Checked intercity arrival and departure points:', seen.size);
  }
} finally { world.close(); }
