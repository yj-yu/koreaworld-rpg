// Central viewing ground of the Boseong tea garden: a bare clearing on the
// hillside where three paths meet, among clipped rows of tea that follow the
// slope. The lines of the rows, the outline of the clearing and the paths were
// laid out by comparing with the satellite view; hedge size, benches, ropes,
// shrubs and the sign are estimated. Heights follow the terrain at the pivot.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, finishModel, hexToLinear, jitter, startModel, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';

const b = startModel(1939, [.6, .46, .26]), id = 'tea-boseong-green-tea', G = 11.25, RAD = 37;   // G: ground at the pivot
const mix = (a, c, t) => a + (c - a) * t;
// Terrain around the pivot every 8 m, x and z from -40 to 40.
const DEM = [[24.6,23,21.1,18.8,16.3,14.2,12.5,10.9,9.2,7.3,5.2],[20.8,19.2,17.5,15.4,13.2,11.4,9.9,8.3,6.7,5.1,3.4],[16.4,14.7,13.2,11.5,9.9,8.6,7.3,5.8,4.2,2.6,1.1],[12.2,10.4,9,7.8,6.8,5.8,4.7,3.2,1.7,0.2,-1.1],[8.2,6.4,5.3,4.4,3.7,3,2.1,0.7,-0.8,-2.1,-3.2],[4.5,2.9,1.9,1.1,0.6,0,-0.7,-1.9,-3.2,-4.3,-5.2],[1.3,-0.2,-1.3,-2,-2.5,-3.1,-3.6,-4.4,-5.3,-6.4,-7.1],[-1.5,-2.8,-3.7,-4.4,-5.1,-5.6,-6.2,-6.7,-7.4,-8.3,-9],[-4,-4.8,-5.5,-6.3,-7.1,-7.7,-8.3,-8.8,-9.4,-10.1,-10.6],[-6.2,-6.6,-7.1,-7.9,-8.9,-9.6,-10.1,-10.7,-11.2,-11.8,-12.4],[-8.3,-8.5,-8.7,-9.5,-10.4,-11.2,-11.7,-12.2,-12.8,-13.6,-14.3]];
const ground = (x, z) => {
  const u = Math.min(9.999, Math.max(0, x / 8 + 5)), v = Math.min(9.999, Math.max(0, z / 8 + 5)), i = u | 0, j = v | 0;
  return G + mix(mix(DEM[j][i], DEM[j][i + 1], u - i), mix(DEM[j + 1][i], DEM[j + 1][i + 1], u - i), v - j);
};
const inside = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > z !== P[j][1] > z && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
const away = (L, x, z) => Math.min(...L.slice(1).map(([bx, bz], i) => { const [ax, az] = L[i], dx = bx - ax, dz = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - ax - dx * t, z - az - dz * t); }));

const court = [[-9.6, -9.3], [-.6, -13.6], [5, -7], [10.5, 0], [14.7, 5.8], [12.6, 10.4], [8.7, 14.2], [2, 16.8], [-4, 18.4], [-5.4, 9.8], [-7.6, .5]];
const paths = [   // centre line and half width
  [[[-32, 24.6], [-24, 22.4], [-12, 19], [-4, 17]], 1.5], [[[-5.5, 18], [-9, 25.6], [-12.6, 33], [-13.4, 35.4]], 1.35], [[[12.8, 7], [19, 2.6], [26, .6], [36, 2.4]], 1.5]];
const bare = (x, z, m = 0) => inside(court, x, z) || paths.some(([L, w]) => away(L, x, z) < w + m);

// Four rows read from above; the rows between them are spaced evenly.
const curve = P => x => { let i = 0; while (i < P.length - 2 && x > P[i + 1][0]) i++; const [[a, p], [c, q]] = [P[i], P[i + 1]], t = (x - a) / (c - a); return mix(p, q, t < 0 || t > 1 ? t : t * .55 + t * t * (3 - 2 * t) * .45); };
const key = [curve([[-50, -29.5], [-8, -52], [22, -66], [45, -78]]), curve([[-50, 6.5], [-8, -9], [1, -12.4], [12, -18], [22, -23], [33, -25], [45, -22]]),
  curve([[-50, 25], [-11, 18.5], [2, 17.4], [11, 14.6], [18, 7], [26, 3.8], [33, 3.4], [45, 6]]), curve([[-50, 52], [-24, 49.5], [5, 45], [16, 40], [27, 31.5], [33, 31], [45, 39]])];
const rows = []; [20, 12, 15].forEach((n, k) => { for (let i = 0; i < n; i++) rows.push(x => mix(key[k](x), key[k + 1](x), i / n)); });

const leaf = [0x26391f, 0x3f5829, 0x627a3a], lin = leaf.map(hexToLinear);
rows.forEach((line, k) => {
  // Points along the row, broken where the ground is bare.
  const runs = []; let run = null;
  for (let x = -RAD; x <= RAD; x += .35) {
    const z = line(x), ok = Math.hypot(x, z) < RAD - .8 * Math.abs(Math.sin(k * 2.3)) && !bare(x, z, .75);
    if (ok) { if (!run) runs.push(run = []); run.push([x, z]); } else run = null;
  }
  for (const r of runs) {
    if (r.length < 5) continue;
    let d = 0; const pts = [r[0]];
    for (let i = 1; i < r.length; i++) { d += Math.hypot(r[i][0] - r[i - 1][0], r[i][1] - r[i - 1][1]); if (d > 4 && r.length - i > 6) { pts.push(r[i]); d = 0; } }
    pts.push(r.at(-1));
    const pos = [], col = [], nor = [], idx = [];
    pts.forEach(([x, z], i) => {
      const [p, q] = [pts[Math.max(0, i - 1)], pts[Math.min(pts.length - 1, i + 1)]], l = Math.hypot(q[0] - p[0], q[1] - p[1]), nx = -(q[1] - p[1]) / l, nz = (q[0] - p[0]) / l, tip = i === 0 || i === pts.length - 1 ? .8 : 1, g = ground(x, z), e = .82 + b.rng() * .36;
      [[.66, -.45, 0, .1], [.6, .4, 1, .3], [.36, .76, 2, .9], [-.36, .8, 2, .9], [-.66, -.3, 1, .1]].forEach(([o, h, c, up]) => {
        const w = o * tip * (.94 + b.rng() * .12); pos.push([x + nx * w, Math.max(0, mix(g, ground(x + nx * w, z + nz * w), .5) + h * tip), z + nz * w]);
        col.push(lin[c].map(v => v * e)); const s = Math.sign(o) * (1 - up * .75); nor.push([nx * s, up + .25, nz * s]); });
      if (i) for (let j = 0; j < 4; j++) { const a = (i - 1) * 5 + j, c = i * 5 + j; idx.push(a, c, c + 1, a, c + 1, a + 1); }
    });
    b.pushIndexedMesh(0, pos, nor, col, idx);
    const n = pos.length - 5; addQuad(b, pos[0], pos[1], pos[2], pos[4], leaf[0]); addQuad(b, pos[n + 4], pos[n + 2], pos[n + 1], pos[n], leaf[0]);
  }
});
// Loose sprays on the rows beside the bare ground, where people stand close.
for (let i = 0, made = 0; i < 9000 && made < 640; i++) {
  const x = -20 + b.rng() * 46, line = rows[b.rng() * rows.length | 0], z = line(x), o = (b.rng() - .5) * .9;
  if (Math.hypot(x, z) > RAD - 2 || bare(x, z, .9) || !bare(x, z, 3.2) && !inside(court, x * .82, z * .82)) continue;
  made++; const y = ground(x, z + o) + .72, r = .16 + b.rng() * .15, a = b.rng() * 6.3, c = Math.cos(a) * r, s = Math.sin(a) * r;
  b.pushQuad(0, [x - s * .6, y + .06, z + o + c * .6], [x + c, y - .02, z + o + s], [x + s * .6, y + .05, z + o - c * .6], [x - c, y - .03, z + o - s], jitter(b, b.rng() < .4 ? 0x7d9450 : 0x557234, .2), [.1, 1, .1]);
}

// Bare earth, laid just above the terrain.
const sand = 0xa58d68, lift = .13;
for (let z = -14; z < 19; z += 1.65) for (let u = 0; u < 7; u++) {
  const span = q => { const X = court.map((p, i) => { const n = court[(i + 1) % court.length]; return p[1] > q !== n[1] > q ? p[0] + (n[0] - p[0]) * (q - p[1]) / (n[1] - p[1]) : null; }).filter(v => v !== null); return X.length ? [Math.min(...X), Math.max(...X)] : null; };
  const z0 = Math.max(z, -13.5), z1 = Math.min(z + 1.65, 18.3), A = span(z0), B = span(z1); if (!A || !B) continue;
  const P = (S, q, t) => { const x = mix(S[0], S[1], t); return [x, ground(x, q) + lift, q]; };
  addQuad(b, P(B, z1, u / 7), P(B, z1, (u + 1) / 7), P(A, z0, (u + 1) / 7), P(A, z0, u / 7), jitter(b, sand, .025));
}
for (const [[...L], w] of paths) for (let i = 1; i < L.length; i++) {
  const [p, q] = [L[i - 1], L[i]], l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.round(l / 2.2), nx = -(q[1] - p[1]) / l * w, nz = (q[0] - p[0]) / l * w;
  for (let k = 0; k < n; k++) { const at = (t, s) => { const x = mix(p[0], q[0], t) + s * nx, z = mix(p[1], q[1], t) + s * nz; return [x, ground(x, z) + lift - .02, z]; }, e = k / n, g = (k + 1) / n;
    for (const [s, t] of [[-1, 0], [0, 1]]) addQuad(b, at(e, t), at(g, t), at(g, s), at(e, s), jitter(b, 0x9c8663, .03)); }
}
// Sleeper steps and rope posts on the path that climbs from the valley.
const wood = 0x7c5f43, dark = 0x54402f, up = paths[1][0];
{ const walk = []; for (let i = 1; i < up.length; i++) for (let k = 0; k < 12; k++) walk.push([mix(up[i - 1][0], up[i][0], k / 12), mix(up[i - 1][1], up[i][1], k / 12)]);
  for (const [x, z] of walk) { if (Math.hypot(x, z) > RAD) continue; const y = ground(x, z); addBox(b, x - 1.2, x + 1.2, y - .15, y + .24, z - .12, z + .12, jitter(b, wood, .12)); }
  for (const s of BOTH) walk.filter((_, i) => i % 5 === 0).reduce((last, [x, z]) => { if (Math.hypot(x, z) > RAD) return last; const p = [x + s * 1.35, ground(x + s * 1.35, z), z]; addStrut(b, [p[0], p[1] - .3, z], [p[0], p[1] + 1, z], .06, dark); if (last) addStrut(b, [last[0], last[1] + .86, last[2]], [p[0], p[1] + .86, z], .025, 0xb09a72); return p; }, null); }
// Low rail on the valley edge of the clearing.
{ const E = [[-3.2, 17.9], [2, 16.4], [8.5, 13.8], [12.2, 10.2]].map(([x, z]) => [x, ground(x, z), z]);
  for (let i = 1; i < E.length; i++) { const p = E[i - 1], q = E[i], n = 3; for (const h of [.55, 1]) addStrut(b, [p[0], p[1] + h, p[2]], [q[0], q[1] + h, q[2]], .05, wood); for (let k = i > 1 ? 1 : 0; k <= n; k++) { const x = mix(p[0], q[0], k / n), z = mix(p[2], q[2], k / n), y = mix(p[1], q[1], k / n); addBox(b, x - .07, x + .07, Math.min(y, ground(x, z)) - .3, y + 1.12, z - .07, z + .07, dark); } } }
// Round planted rings, benches on levelled footings and the sign.
for (const [x, z, r] of [[-2.2, -5.8, 1.2], [2.8, -.4, 1.4], [-1.4, 2.2, 1.1]]) { const y = ground(x, z); addPolyFrustum(b, { cx: x, cz: z, y0: y - .6, y1: y + .32, r0: r, r1: r * .96, sides: 10, hex: 0x8d8371 }); for (let k = 0; k < 3; k++) addBlob(b, { x: x + Math.cos(k * 2.1) * r * .4, y: y + .75, z: z + Math.sin(k * 2.1) * r * .4, rx: r * .55, ry: .55, rz: r * .5, midHex: 0x40592f, jit: .25, seed: k + 3 * r, sub: 0 }); }
for (const [x, z] of [[4.2, 12.6], [-.6, 14.4], [8.6, 9.4]]) { const y = ground(x, z) + .1; for (let i = 0; i < 4; i++) addBox(b, x - 1.1, x + 1.1, y + .44, y + .5, z - .27 + i * .14, z - .16 + i * .14, jitter(b, 0x9a7a57, .1), 0, { bottom: true }); for (const k of BOTH) addBox(b, x + k * .8 - .07, x + k * .8 + .07, y - .8, y + .44, z - .24, z + .24, dark); }
{ const x = -4.4, z = 12.6, y = ground(x, z), f = wallFrame('front', .09, x, z);
  for (const k of BOTH) addStrut(b, [x + k * 1.55, y - .5, z], [x + k * 1.55, y + 2.5, z], .1, dark);
  addBox(b, x - 1.8, x + 1.8, y + 1.45, y + 2.3, z - .08, z + .08, 0x6b4f37, 0, { bottom: true }); signText(b, f, '보성 녹차밭', 0, y + 1.66, .44, { d: .02, hex: 0xe8dcbd, gap: .14 }); addBox(b, x - 1.95, x + 1.95, y + 2.42, y + 2.5, z - .35, z + .35, dark, 0, { bottom: true }); }
for (const [x, z] of [[-5.2, 16.6], [11.4, 6.4], [-8.2, -7.6]]) { const y = ground(x, z); addPolyFrustum(b, { cx: x, cz: z, y0: y - .3, y1: y + .7, r0: .09, r1: .09, sides: 6, hex: dark }); addPolyFrustum(b, { cx: x, cz: z, y0: y + .7, y1: y + .92, r0: .1, r1: .1, sides: 6, hex: 0xe6cf9a, bucket: GLOW }); }
await finishModel(b, id, { fine: 1, quantum: .002 });
