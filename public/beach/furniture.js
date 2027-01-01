// Parasols, loungers, mats, shelters, lookouts and the rope of floats on one beach: a single mesh, so one draw and its shadow.
//   Built again as the player walks: what is near gets the fine model, the rest coarser ones (pieces.js). A few milliseconds at a time.
//   The place of everything is fixed by the site's rows (line.js), so it stands where it stood when one comes back.
import { siteMaterial } from '../props-ext/site-kit.js';
import { hired, towers, floats } from './line.js';
import { piece } from './pieces.js';

export const GRADES = [10, 30]; // metres up to which the fine and the middling model are used
const SHADE = 62, SOLID = 45, STEP = 9, ROPE = 260;
const RED = 0xd8402c, YELLOW = 0xf2c230;

// Copies of pieces in one set of growing lists
export function heap() {
  let P = new Float32Array(3e4), N = new Int8Array(4e4), C = new Uint16Array(4e4), I = new Uint32Array(3e4), nv = 0, ni = 0;
  const grow = (a, n) => { if (n <= a.length) return a; const b = new a.constructor(Math.max(n, a.length * 1.6 | 0)); b.set(a); return b; };
  return {
    clear() { nv = ni = 0; }, get tris() { return ni / 3; },
    // gx, gz: rise of the ground per metre, which the piece follows
    put(m, x, y, z, yaw, gx = 0, gz = 0, tone = 1) {
      const n = m.P.length / 3, c = Math.cos(yaw), s = Math.sin(yaw); P = grow(P, (nv + n) * 3); N = grow(N, (nv + n) * 4); C = grow(C, (nv + n) * 4); I = grow(I, ni + m.I.length);
      for (let i = 0; i < n; i++) {
        const a = m.P[i * 3], b = m.P[i * 3 + 1], d = m.P[i * 3 + 2], u = c * a + s * d, v = c * d - s * a, p = (nv + i) * 3, q = (nv + i) * 4, k = m.N[i * 3], l = m.N[i * 3 + 2];
        P[p] = x + u; P[p + 1] = y + b + gx * u + gz * v; P[p + 2] = z + v; N[q] = (c * k + s * l) * 127; N[q + 1] = m.N[i * 3 + 1] * 127; N[q + 2] = (c * l - s * k) * 127;
        for (let j = 0; j < 3; j++) C[q + j] = Math.min(1, m.C[i * 4 + j] * tone) * 65535; C[q + 3] = m.C[i * 4 + 3] * 65535;
      }
      for (let i = 0; i < m.I.length; i++) I[ni + i] = m.I[i] + nv; nv += n; ni += m.I.length;
    },
    geometry(THREE) {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P.slice(0, nv * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(N.slice(0, nv * 4), 4, true)); g.setAttribute('aCol', new THREE.BufferAttribute(C.slice(0, nv * 4), 4, true));
      g.setIndex(new THREE.BufferAttribute(nv < 65536 ? Uint16Array.from(I.subarray(0, ni)) : I.slice(0, ni), 1)); g.computeBoundingSphere(); return g;
    },
  };
}
const grade = d => d < GRADES[0] ? 0 : d < GRADES[1] ? 1 : 2;

/** Everything that stands at one moment: [{ kind, x, z, yaw, colour, seed, size: half its width for walking, wet }]. duty: the hire and the lookouts are open */
export function standing(site, shore, duty, season) {
  const list = [];
  if (duty) hired(site, shore).forEach((u, unit) => list.push({ ...u, unit, seed: u.seed * 7 % 12 | 0 }));
  else if (season) (site.rows || []).forEach((row, r) => { for (let s = row.a + 12; s < row.b; s += 42) { const [x, z, ox, oz] = shore.at(s, -(row.back + (row.ranks || 1) * (row.gap || 3.2) * .6)); list.push({ kind: 'stack', x, z, yaw: Math.atan2(ox, oz), colour: row.colors?.[0] ?? 0x2f6fb3, seed: 0, s }); } });
  if (season) {
    for (const t of towers(site, shore)) list.push({ kind: 'tower', colour: 0, seed: 0, ...t });
    floats(site, shore).forEach(([x, z], i) => list.push({ kind: 'buoy', x, z, yaw: 0, colour: i % 3 ? RED : YELLOW, seed: 0, wet: true, i }));
  }
  return list;
}

// on a street or a footpath that crosses the sand
const onWay = (S, x, z) => (S.roadSegsAround?.(x, z, 20, 6) || []).some(q => { const dx = q.bx - q.ax, dz = q.bz - q.az, t = Math.max(0, Math.min(1, ((x - q.ax) * dx + (z - q.az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - q.ax - t * dx, z - q.az - t * dz) < (q.w || 2) / 2 + 1.1; });

const HALF = { platform: 1, bed: .95, tent: 1.0, tower: 1.0, stack: 1.2 };
export function createFurniture(scene, site, shore) {
  const G = () => globalThis.__game, pool = heap(), ox = shore.at(shore.length / 2)[0], oz = shore.at(shore.length / 2)[1];
  let mesh = null, list = [], state = '', px = 1e9, pz = 1e9, job = 0, solids = [], dead = false, ground = 0; shore.taken = new Set(); // units left out
  const free = l => { if (l.length) G()?.streamer?.collider?.removeExtra?.(l); };
  function* build(x, z, id) {
    const g = G(), H = g.heightAt, next = [], order = list.map(u => [Math.hypot(u.x - x, u.z - z), u]).sort((p, q) => p[0] - q[0]); pool.clear(); let n = 0, near = -1;
    for (const [d, u] of order) {
      if (++n % 8 === 0) yield; if (id !== job) return; if (near < 0 && d > SHADE) near = pool.tris * 3;
      if (u.wet) { if (d > ROPE && u.i % 3) continue; pool.put(piece('buoy', d > 90 ? 2 : grade(d), u.colour), u.x - ox, Math.max(0, H(u.x, u.z) || 0), u.z - oz, 0); continue; }
      const y = H(u.x, u.z); if (!Number.isFinite(y)) continue; const e = 1.2, gx = (H(u.x + e, u.z) - H(u.x - e, u.z)) / (2 * e) || 0, gz = (H(u.x, u.z + e) - H(u.x, u.z - e)) / (2 * e) || 0;
      if (u.taken === undefined) { const c = g.streamer.collider; u.taken = u.kind !== 'tower' && (!!c.hits?.({ x: u.x, z: u.z }, 1.1) || onWay(g.streamer, u.x, u.z)); if (u.taken) shore.taken.add(u.unit); } if (u.taken) continue; // a model or a wall stands there, or people walk there
      pool.put(piece(u.kind, u.kind === 'tower' && d < 30 ? 0 : grade(d), u.colour, u.seed), u.x - ox, y, u.z - oz, u.yaw, gx, gz, .93 + .14 * ((u.seed * 5 % 7) / 7));
      if (d < SOLID) for (const [w, h, top, a] of u.kind === 'bed' ? [[.36, .8, .45, -.72], [.36, .8, .45, .72], [.05, .05, 2, 0]] : u.kind === 'mat' ? [[.05, .05, 2, 0]] : [[HALF[u.kind] || .5, HALF[u.kind] || .5, { tower: 4.4, platform: .36 }[u.kind] || 1.1, 0]]) {
        const c = Math.cos(u.yaw), s = Math.sin(u.yaw), q = [[-w, -h], [w, -h], [w, h], [-w, h]].map(([i, k]) => [u.x + c * (i + a) + s * k, u.z + c * k - s * (i + a)]), xs = q.map(p => p[0]), zs = q.map(p => p[1]);
        next.push({ pts: new Float32Array(q.flat()), x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs), top: y + top });
      }
    }
    yield; if (id !== job) return;
    if (!pool.tris) { mesh?.removeFromParent(); mesh?.geometry.dispose(); mesh = null; } else {
      const geo = pool.geometry(g.THREE); if (mesh) { mesh.geometry.dispose(); mesh.geometry = geo; } else { mesh = new g.THREE.Mesh(geo, siteMaterial(g.THREE)); mesh.name = 'beach-' + site.id; mesh.position.set(ox, 0, oz); mesh.receiveShadow = true; mesh.castShadow = site.castShadow !== false; scene.add(mesh);
        // only what is near throws a shadow: the list begins with it
        mesh.onBeforeShadow = () => mesh.geometry.setDrawRange(0, mesh.userData.near); mesh.onAfterShadow = () => mesh.geometry.setDrawRange(0, Infinity); }
      mesh.userData.near = near < 0 ? Infinity : near;
    }
    free(solids); solids = next; G().streamer.collider?.addExtra?.(solids); api.stats.tris = pool.tris; api.stats.builds++;
  }
  const api = {
    stats: { tris: 0, builds: 0, maxMs: 0 }, get mesh() { return mesh; }, get list() { return list; },
    // duty: hire and lookouts open. season: inside the bathing season
    update(duty, season) {
      const g = G(), c = g?.camera?.position, p = g?.st?.pos; if (dead || !p) return; const x = c?.x ?? p.x, z = c?.z ?? p.z, now = `${duty} ${season}`, y = Math.round(4 * (g.heightAt(...shore.at(shore.length / 2, -20)) || 0));
      if (now === state && y === ground && Math.hypot(x - px, z - pz) < STEP) return;
      if (now !== state) list = standing(site, shore, duty, season); state = now; ground = y; px = x; pz = z;
      const run = build(x, z, ++job), id = job, step = () => { if (dead || id !== job) return; const t = performance.now(); let r; try { do r = run.next(); while (!r.done && performance.now() - t < 1.5); } catch (e) { console.warn('[beach]', e); return; } api.stats.maxMs = Math.max(api.stats.maxMs, performance.now() - t); if (!r.done) setTimeout(step, 6); }; step();
    },
    dispose() { dead = true; job++; free(solids); solids = []; mesh?.removeFromParent(); mesh?.geometry.dispose(); mesh = null; },
  };
  return api;
}
