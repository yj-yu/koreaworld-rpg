// The prepared snow of the runs and the light of the masts over them, painted onto the ground itself.
//   The outlines are those of the satellite pictures of three winters (scripts/ski/resort.py). They go into one small map for the whole
//   resort, and the shader of the ground reads it (`slopes` block in data/shaders/streamer-shaders/terrain.1.glsl), so the runs are white
//   from the next hill as from the chair. The map takes the place of the one of the sea, which is free in the mountains
//   (nature/lake-ice.js does the same for ice): no mesh, no draw, no texture unit more. The natural snow of the weather falls on it as anywhere.
//   ESTIMATES: the masts (see masts() in plan.js) and how far their light reaches.
const { floor, ceil, min, max, abs, hypot, round } = Math;
export const CELL = 3, MOST = 960, SUB = 4, POOL = 46;          // metres a pixel at the finest, pixels a side at the most, lines in a pixel, metres round a mast

/** the rectangle that holds a resort: { x, z, size, deep: metres east and south, n, m: pixels } */
export function boxOf(D, pads = []) {
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; const add = (x, z, r = 0) => { x0 = min(x0, x - r); x1 = max(x1, x + r); z0 = min(z0, z - r); z1 = max(z1, z + r); };
  for (const o of D.snow || []) for (let i = 0; i < o.length; i += 2) add(o[i], o[i + 1]); for (const [x, z, r] of pads) add(x, z, r);
  const w = x1 - x0 + 60, h = z1 - z0 + 60, cell = max(CELL, max(w, h) / MOST), n = min(MOST, ceil(w / cell / 32) * 32), m = min(MOST, ceil(h / cell / 32) * 32), size = n * cell, deep = m * cell; return { x: (x0 + x1 - size) / 2, z: (z0 + z1 - deep) / 2, size, deep, n, m };
}
/** Paints rings (even odd: a ring inside another is a wood left standing), round pads and the pools of light. Two bytes a pixel: snow, light. Pauses between rows */
export function* paint(rings, pads, lamps, box) {
  const { n, m: tall, size } = box, k = n / size, out = new Uint8Array(n * tall * 2), rows = Array.from({ length: tall }, () => []), cut = [];
  for (const o of rings) for (let i = 0, m = o.length; i < m; i += 2) {
    const ax = (o[i] - box.x) * k, ay = (o[i + 1] - box.z) * k, bx = (o[(i + 2) % m] - box.x) * k, by = (o[(i + 3) % m] - box.z) * k; if (ay === by) continue;
    for (let y = max(0, floor(min(ay, by))), e = min(tall - 1, floor(max(ay, by))); y <= e; y++) rows[y].push(ax, ay, bx, by);
  }
  const line = new Float32Array(n + 1);
  for (let y = 0; y < tall; y++) {
    const e = rows[y]; if (y % 48 === 47) yield; if (!e.length) continue; line.fill(0);
    for (let s = 0; s < SUB; s++) {
      const py = y + (s + .5) / SUB; cut.length = 0;
      for (let i = 0; i < e.length; i += 4) { const a = e[i + 1], b = e[i + 3]; if (a <= py !== b <= py) cut.push(e[i] + (e[i + 2] - e[i]) * (py - a) / (b - a)); }
      cut.sort((a, b) => a - b);
      for (let i = 0; i + 1 < cut.length; i += 2) { const a = max(0, cut[i]), b = min(n, cut[i + 1]); for (let x = floor(a); x < b; x++) line[x] += (min(b, x + 1) - max(a, x)) / SUB; }
    }
    for (let x = 0, q = y * n * 2; x < n; x++, q += 2) out[q] = round(min(1, line[x]) * 255);
  }
  const disc = (x, z, r, put) => { const cx = (x - box.x) * k, cy = (z - box.z) * k, R = r * k; for (let j = max(0, floor(cy - R)); j <= min(tall - 1, cy + R); j++) for (let i = max(0, floor(cx - R)); i <= min(n - 1, cx + R); i++) put((j * n + i) * 2, hypot(i + .5 - cx, j + .5 - cy) / R); };
  for (const [x, z, r] of pads) disc(x, z, r, (q, d) => { out[q] = max(out[q], round(255 * max(0, min(1, (1 - d) * 5)))); }); yield;
  for (let i = 0; i < lamps.length; i++) { const l = lamps[i]; disc(l.x + l.u * 12, l.z + l.v * 12, POOL, (q, d) => { if (d < 1) out[q + 1] = min(255, out[q + 1] + 150 * (1 - d * d) ** 1.5); }); if (i % 24 === 23) yield; }
  return out;
}

export function createSlopes({ THREE, G }, D, pads, lamps) {
  const box = boxOf(D, pads), { n, m, size, deep } = box; let data = null, tex = null, held = null, dead = false, lit = false, lit0 = null;
  // rows of light for the street light map, as street modules give them (app-ext/street-glow.js). They are read near the player only
  // (index.js gives the row its height once the player is near)
  const high = G().heightAt, rows = lamps.map(l => (l.row = [l.x, l.z, high(l.x, l.z) + 2.9, '', 0, l.u, l.v, 1, 3, 5.2, true]));
  const U = () => globalThis.__koopSea;
  function light(on) { const s = G().streetlights; if (!s || on === lit && s === lit0) return; lit = on; lit0 = s; if (on) (s.areaFronts ||= new Map()).set('ski', rows); else s.areaFronts?.delete('ski'); }
  return {
    box, rows,
    /** generator: a few rows at a time */
    *make() {
      data = yield* paint(D.snow || [], pads, lamps, box); if (dead) return;
      tex = new THREE.DataTexture(data, n, m, THREE.RGFormat ?? 1030); tex.magFilter = tex.minFilter = THREE.LinearFilter; tex.generateMipmaps = false; tex.needsUpdate = true;
    },
    /** 0 to 1: prepared snow at a place */
    at(x, z) { if (!data) return 0; const i = floor((x - box.x) / size * n), j = floor((z - box.z) / deep * m); return i < 0 || j < 0 || i >= n || j >= m ? 0 : data[(j * n + i) * 2] / 255; },
    get lit() { return lit; },
    // The coast can retire its sampler while snow still occupies the slot.
    replaceHeld(previous, replacement) { if (held === previous) held = replacement; },
    /** now and then: holds the map while the player is at the resort. on: the floodlights */
    step(on) {
      const u = U(); if (!tex || !u) return; if (u.uSea.value[3] > 0) return;          // a real sea comes first
      if (!held) { held = u.tSea.value; u.slopes = this; } if (u.tSea.value !== tex) u.tSea.value = tex;
      const v = u.uSea.value; v[0] = box.x; v[1] = box.z; v[2] = 1 / size; v[3] = -2; v[4] = on ? 1 : 0; v[5] = size / deep; light(on);
    },
    dispose() {
      if (dead) return; dead = true; light(false); const u = U(); if (u?.slopes === this) { u.slopes = null; if (u.uSea.value[3] < -1.5) { u.uSea.value[3] = 0; u.uSea.value[4] = u.uSea.value[5] = 0; } if (u.tSea.value === tex) u.tSea.value = held; } tex?.dispose(); data = tex = null;
    },
  };
}
