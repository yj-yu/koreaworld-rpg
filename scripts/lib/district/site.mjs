// Shared tools for districts built area by area: scripts/pangyo1 and scripts/pangyo2. See the README.md in those folders.
// One area = one GLB with a standard and a detailed version (at most 3 draws), so the whole district costs a dozen draws.
// Buildings are written in world metres (x east, z south) and in metres above sea level, the same numbers the game uses.
import fs from 'node:fs';
import { NodeIO, VertexLayout } from '@gltf-transform/core';
import { KHRMeshQuantization } from '@gltf-transform/extensions';
import { PNG } from 'pngjs';
import { watermarkGlbBuffer } from '../glb-watermark.mjs';
import { createLeveled, exportLeveled, edge, slab, walls, ringArea, mulberry32, GLASS, GLOW } from '../leveled-kit.mjs';
import { roofSurface, roofCollisions } from './roofs.mjs';
import { minAreaRect, polygonArea } from '../../../src/footprint-metrics.js';

export * from '../leveled-kit.mjs';
export { parapet, plant, roofSurface } from './roofs.mjs';
export { curtain, fin, panels, bands, steps, rect } from '../changwon/modern.mjs';

const round = v => +v.toFixed(2), O = JSON.parse(fs.readFileSync('public/chunks/manifest.json')).origin;
export const toLatLon = (x, z) => [+(O.lat - z / O.kz).toFixed(7), +(O.lon + x / O.kx).toFixed(7)];
const toLonLat = (x, z) => toLatLon(x, z).reverse();
export { GLASS, GLOW, edge };
// Earthworks: the terrain data is from before the district was built. areas/<area>.grade.json lists level pieces, applied in order:
// { "path": [[x, z, y], ...], "half": 6 } a road or terrace edge, or { "ring": [[x, z], ...], "y": 88 } a platform. Beyond it the ground
// may rise by `cut` and fall by `fill` metres a metre (.6 without a value) until it meets the old slope. "raise": false only digs.
const near = ({ path, ring, y, half = 0 }, x, z) => {
  const pts = path || [...ring, ring[0]]; let best = 1e9, at = y, inside = false;
  for (let i = 0; i + 1 < pts.length; i++) {
    const [a, b, h = y] = pts[i], [c, d, k = y] = pts[i + 1], t = Math.min(1, Math.max(0, ((x - a) * (c - a) + (z - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2))), r = Math.hypot(x - a - (c - a) * t, z - b - (d - b) * t);
    if (r < best) { best = r; at = h + (k - h) * t; }
    if (ring && b > z !== d > z && x < a + (c - a) * (z - b) / (d - b)) inside = !inside;
  }
  return [inside ? 0 : Math.max(0, best - half), at];
};
/** Point t of the way along a → b, moved `o` metres to its left. */
export const along = (a, b, t, o = 0) => { const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz); return [a[0] + dx * t + dz / l * o, a[1] + dz * t - dx / l * o]; };
/** Ring grown (or shrunk) by m metres. */
export function offset(ring, m) {
  const s = ringArea(ring) > 0 ? 1 : -1, n = ring.length;
  return ring.map((p, i) => {
    const a = ring[(i + n - 1) % n], c = ring[(i + 1) % n], u = [p[0] - a[0], p[1] - a[1]], v = [c[0] - p[0], c[1] - p[1]], lu = Math.hypot(...u), lv = Math.hypot(...v);
    const nu = [u[1] / lu * s, -u[0] / lu * s], nv = [v[1] / lv * s, -v[0] / lv * s], k = m / Math.max(.3, 1 + nu[0] * nv[0] + nu[1] * nv[1]);
    return [p[0] + (nu[0] + nv[0]) * k, p[1] + (nu[1] + nv[1]) * k];
  });
}
/** Replace the sharp corner i of a ring by an arc of radius r. */
export function roundCorner(ring, i, r, n = 5) {
  const N = ring.length, p = ring[i], a = ring[(i + N - 1) % N], c = ring[(i + 1) % N];
  const ua = [a[0] - p[0], a[1] - p[1]], uc = [c[0] - p[0], c[1] - p[1]], la = Math.hypot(...ua), lc = Math.hypot(...uc);
  const half = Math.acos((ua[0] * uc[0] + ua[1] * uc[1]) / la / lc) / 2, t = Math.min(r / Math.tan(half), la * .49, lc * .49);
  const A = [p[0] + ua[0] / la * t, p[1] + ua[1] / la * t], C = [p[0] + uc[0] / lc * t, p[1] + uc[1] / lc * t];
  const arc = Array.from({ length: n + 1 }, (_, k) => { const s = k / n; return [0, 1].map(j => A[j] * (1 - s) ** 2 + 2 * p[j] * s * (1 - s) + C[j] * s * s); });
  return [...ring.slice(0, i), ...arc, ...ring.slice(i + 1)];
}

/** Draw the lit panes together with the glass, one draw less. A 2 pixel texture says which panes light up. Same way as gen-pangyo-it-center.mjs. */
export async function joinLights(id) {
  const file = `public/models/heroes/${id}.glb`, io = new NodeIO().setVertexLayout(VertexLayout.SEPARATE).registerExtensions([KHRMeshQuantization]);
  const doc = await io.read(file), root = doc.getRoot(), node = key => root.listNodes().find(n => n.getName() === `${id}_${key}`), glass = node('water'), glow = node('glow');
  if (!glass || !glow) return root.listMeshes().length;
  const p = glass.getMesh().listPrimitives()[0], q = glow.getMesh().listPrimitives()[0], n = p.getAttribute('POSITION').getCount();
  const join = (a, c) => { const out = new a.constructor(a.length + c.length); out.set(a); out.set(c, a.length); return out; };
  for (const key of ['POSITION', 'NORMAL', 'COLOR_0']) p.getAttribute(key).setArray(join(p.getAttribute(key).getArray(), q.getAttribute(key).getArray()));
  // Glass, then lights, then the close-up glass, so that the standard version still ends at standardCount.
  const a = [...p.getIndices().getArray()], c = [...q.getIndices().getArray()].map(i => i + n), k = glass.getExtras().standardCount ?? a.length, count = p.getAttribute('POSITION').getCount();
  p.getIndices().setArray(new (count < 65535 ? Uint16Array : Uint32Array)([...a.slice(0, k), ...c, ...a.slice(k)]));
  if (k < a.length) glass.setExtras({ ...glass.getExtras(), standardCount: k + c.length });
  p.setAttribute('TEXCOORD_0', doc.createAccessor().setType('VEC2').setArray(new Float32Array(count * 2).map((_, i) => i % 2 ? .5 : i / 2 < n ? .25 : .75)).setBuffer(root.listBuffers()[0]));
  const image = new PNG({ width: 2, height: 1 }); image.data.set([0, 0, 0, 255, 255, 255, 255, 255]);
  const mat = p.getMaterial().setEmissiveFactor(q.getMaterial().getEmissiveFactor()).setEmissiveTexture(doc.createTexture('lights').setMimeType('image/png').setImage(PNG.sync.write(image, { colorType: 2 })));
  mat.getEmissiveTextureInfo().setMagFilter(9728).setMinFilter(9728);
  const old = [glow.getMesh(), q.getMaterial(), q, ...q.listAttributes(), q.getIndices()]; glow.dispose(); for (const o of old) o.dispose();
  fs.writeFileSync(file, (await watermarkGlbBuffer(await io.writeBinary(doc), `models/heroes/${id}.glb`)).buffer);
  return root.listMeshes().length;
}

/**
 * The tools bound to one folder: its ground.json, outlines*.json, areas/ and out/.
 * gradeFrom: areas/*.grade.json may reshape the ground from this z southward. Left out, the folder leaves the terrain alone.
 */
export function district(dir, { gradeFrom = Infinity } = {}) {
  const local = f => new URL(f, dir);
  const G = JSON.parse(fs.readFileSync(local('ground.json')));
  const BASE = G.dm.map(v => v / 10), H = [...BASE];
  if (gradeFrom < Infinity) for (const f of fs.readdirSync(local('areas/')).filter(f => f.endsWith('.grade.json')).sort()) for (const g of JSON.parse(fs.readFileSync(local('areas/' + f)))) {
    for (let j = Math.max(0, Math.ceil((gradeFrom - G.z0) / G.cell)); j < G.nz; j++) for (let i = 0; i < G.nx; i++) { // north of that the ground blends into the Seoul tiles
      const [d, y] = near(g, G.x0 + i * G.cell, G.z0 + j * G.cell), k = j * G.nx + i;
      if (d < 60) H[k] = Math.min(y + d * (g.cut ?? .6), Math.max(g.raise === false ? -1e9 : y - d * (g.fill ?? .6), H[k]));
    }
  }
  /** Terrain tiles whose rows in cfg.pads this folder replaces as a whole. No other folder may write them. */
  const ownsTile = (tx, tz) => gradeFrom < Infinity && tx >= Math.floor((G.x0 + 20) / 1000) && tx * 1000 < G.x0 + G.nx * G.cell && tz >= Math.floor(gradeFrom / 1000) && tz * 1000 < G.z0 + G.nz * G.cell;
  /** The same earthworks as the game reads them: korea-atlas.json cfg.pads, one row a terrain tile. It owns the tiles that ownsTile() names (see terracePads in korea-stream.js). */
  function gradePads() {
    if (gradeFrom === Infinity) return [];
    const pads = [], change = k => Math.abs(H[k] - BASE[k]) >= .05;
    for (let tz = Math.floor(gradeFrom / 1000); tz * 1000 < G.z0 + G.nz * G.cell; tz++) for (let tx = Math.floor((G.x0 + 20) / 1000); tx * 1000 < G.x0 + G.nx * G.cell; tx++) {
      const cells = []; let anchor = null;
      for (let j = 0; j < 105; j++) for (let i = 0; i < 105; i++) {
        const a = tx * 100 - 2 + i - G.x0 / G.cell, b = tz * 100 - 2 + j - G.z0 / G.cell, k = b * G.nx + a, q = j * 105 + i;
        if (a < 0 || b < 0 || a >= G.nx || b >= G.nz) continue;
        if (change(k)) cells.push([q, H[k]]); else if (!anchor && i > 6 && j > 6 && i < 98 && j < 98) anchor = [q, BASE[k]];
      }
      if (!cells.length) continue;
      pads.push([tx, tz, anchor[0], cells.map(([q, y]) => [q - anchor[0], Math.round((y - anchor[1]) * 10)]), 1]);
    }
    return pads;
  }
  /** Ground of the game at a world point, earthworks included, metres above sea level. */
  function ground(x, z) {
    const u = Math.min(G.nx - 1.001, Math.max(0, (x - G.x0) / G.cell)), v = Math.min(G.nz - 1.001, Math.max(0, (z - G.z0) / G.cell));
    const i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, h = (a, b) => H[b * G.nx + a];
    return (h(i, j) * (1 - f) + h(i + 1, j) * f) * (1 - g) + (h(i, j + 1) * (1 - f) + h(i + 1, j + 1) * f) * g;
  }
  /** Lowest and highest ground along a world ring. */
  function groundSpan(ring) {
    const v = ring.flatMap((p, i) => { const q = ring[(i + 1) % ring.length], n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 5)); return Array.from({ length: n }, (_, k) => ground(p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n)); });
    return [Math.min(...v), Math.max(...v)];
  }
  const outlines = ['outlines.json', 'outlines-estimated.json'].filter(f => fs.existsSync(local(f))).flatMap(f => JSON.parse(fs.readFileSync(local(f))));
  /** Outline by name, or the largest one whose centre is within 6 m of a world point. Mapped (OpenStreetMap, ODbL) or estimated, see README.md. */
  function outline(key) {
    const hit = typeof key === 'string' ? outlines.find(o => o.name === key)
      : outlines.filter(o => Math.hypot(o.at[0] - key[0], o.at[1] - key[1]) < 6).sort((a, b) => b.area - a.area)[0];
    if (!hit) throw Error(`no outline for ${key}`);
    return hit.ring.map(p => [...p]);
  }

  /** Tools handed to every building of an area. `at` turns a world point into model metres; `up` a height above sea level. */
  function createArea({ id, origin: [X, Z], seed = 1, material = {} }) {
    const Y = ground(X, Z), L = createLeveled({ emissive: [1, .86, .64], glass: { rough: .14, metal: .4 }, ...material }), rnd = mulberry32(seed);
    const coll = [], far = [], finish = [], plat = [], used = new Set();
    const at = ([x, z]) => [x - X, z - Z], up = y => y - Y;
    const area = {
      id, X, Z, Y, L, b: L.b, d: L.d, rnd, at, up, ground, groundSpan, coll, far, finish, plat,
      ring: r => r.map(at),
      /** Share p of the panes glow at night (an estimate, the same on every run). */
      lit: p => () => rnd() < p,
      /**
       * A solid the player bumps into, also drawn as one box from far away. World ring, metres above sea level.
       * Collision outlines must be convex: split L and U plans. `low` opens the space below (bridges, piloti).
       * Use roof when a stepped roof lands below the height of the far box.
       * finish: how the far box is lit at night, 2 glass offices, 10 blank wall, 0 none.
       */
      mass(ring, low, top, hex, { box = true, wall = 2, open = false, roof = top } = {}) {
        const P = area.ring(ring), s = Math.sign(ringArea(P));
        P.forEach((p, i) => { const q = P[(i + 1) % P.length], r = P[(i + 2) % P.length]; if (((q[0] - p[0]) * (r[1] - q[1]) - (q[1] - p[1]) * (r[0] - q[0])) * s < -.5) throw Error(`${id}: collision outline is not convex near ${ring[(i + 1) % P.length]}`); });
        coll.push({ pts: P.map(p => p.map(round)), h: round(up(roof)), ...(open ? { low: round(up(low)) } : {}) });
        if (!box) return;
        const flat = P.flat(), m = minAreaRect(flat), k = Math.sqrt(polygonArea(flat) / (m.w * m.d));
        far.push(['b', round(m.cx), round(up(low)), round(m.cz), round(m.w * k), round(top - low), round(m.d * k), round(-m.yaw), hex]); finish.push(wall);
      },
      /** Raised parts of a roof, in world metres. Keep the floors below open. */
      cap(ring, low, top) { roofSurface(L.b, area.ring(ring), up(low), up(top)); },
      /** A raised edge along a wall. Keep the same gaps as the drawing. */
      lip(e, low, top, back, front) {
        const p = (s, o) => { const [x, , z] = e.p(s, 0, o); return [x, z]; };
        roofSurface(L.b, [p(0, back), p(e.len, back), p(e.len, front), p(0, front)], up(low), up(top));
      },
      /** A level the player walks on without a jump: world ring, metres above sea level. deck() calls it. */
      floor(ring, y) { plat.push({ pts: area.ring(ring).map(p => p.map(round)), h: round(up(y)) }); },
      /** The same for a stair or ramp between two world points. stairs() calls it. */
      ramp(from, to, y0, y1, width) {
        const [p, q] = [at(from), at(to)], l = Math.hypot(q[0] - p[0], q[1] - p[1]), dx = (q[0] - p[0]) / l, dz = (q[1] - p[1]) / l, g = (y1 - y0) / l, w = width / 2;
        plat.push({ pts: [[p[0] - dz * w, p[1] + dx * w], [q[0] - dz * w, q[1] + dx * w], [q[0] + dz * w, q[1] - dx * w], [p[0] + dz * w, p[1] - dx * w]].map(v => v.map(round)), slope: [round(up(y0)), +(g * dz).toFixed(5), round(-p[1]), +(g * dx).toFixed(5), round(-p[0])] });
      },
      /** Walls of a closed ring: each(edge, i, length). Edges face outward whatever the ring direction. */
      walls: (ring, each) => walls(area.ring(ring), (e, i) => each(e, i, e.len)),
      /** Roof, floor or soffit (`down`) over a world ring. */
      slab: (ring, y, hex, o = {}) => slab(o.detail ? L.d : L.b, area.ring(ring), up(y), hex, { ...o, holes: (o.holes || []).map(area.ring) }),
      /** Plain wall from the ground (2 m into it) or `low` up to `top`, all round. */
      skirt: (ring, top, hex, low = groundSpan(ring)[0] - 2) => area.walls(ring, e => e.quad(L.b, 0, e.len, up(low), up(top), 0, hex)),
      once: key => !used.has(key) && used.add(key),
    };
    return area;
  }

  /** Write the GLB of an area and its record in out/<id>.json. build.mjs puts the records into the game's catalogue. */
  async function saveArea(area, { name, title, buildings, trees = [], notes }) {
    const stats = await exportLeveled(area.L, area.id);
    stats.drawCalls = await joinLights(area.id); stats.bytes = fs.statSync(`public/models/heroes/${area.id}.glb`).size;
    if (stats.full > 20000 || stats.standard > 12000) console.warn(`${area.id}: ${stats.standard} standard and ${stats.full} detailed triangles, one pull request may add 20000 and this folder aims at 12000 standard`);
    const coll = roofCollisions(area, near);
    const reach = Math.max(...coll.flatMap(c => c.pts.map(p => Math.hypot(...p))));
    const record = {
      id: area.id, name, title, origin: [area.X, area.Z], y: round(area.Y), h: round(stats.max[1]), r: Math.ceil(reach + 4), stats, notes, buildings, trees,
      coll, far: area.far, finish: area.finish, plat: area.plat,
    };
    fs.writeFileSync(local(`out/${area.id}.json`), JSON.stringify(record) + '\n');
    fs.writeFileSync(`contributions/assets/${area.id}.json`, JSON.stringify({
      id: area.id, kind: 'landmark', name: `${title} (${name})`, files: [`models/heroes/${area.id}.glb`], license: 'CC-BY-SA-4.0', attribution: 'KO-OP (yj-yu/koreaworld-rpg)',
      author: 'yj-yu', ownWork: true, noBrands: true, aiAssisted: true, origin: toLonLat(area.X, area.Z), notes,
    }, null, 2) + '\n');
    return stats;
  }
  return { dir, gradePads, ownsTile, ground, groundSpan, outline, createArea, saveArea };
}
