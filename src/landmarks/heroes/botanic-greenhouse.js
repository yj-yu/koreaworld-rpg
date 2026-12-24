// [SENTINEL-08] 히어로 랜드마크 근접 지연 로드 빌더, botanic-greenhouse ([JS-DIET-8] 스펙 셀,존 테이블 활용)
import { BOTANIC_SPEC, UV_METRIC, LandmarkAssembler, WATER_UV } from '../index.js';
export const GLASS_LIT_CELLS = BOTANIC_SPEC.litCells;

export function buildBotanicGreenhouse(A) {
  const o = BOTANIC_SPEC, N = o.segs, TAU = Math.PI * 2, UP = [0, 1, 0], DOWN = [0, -1, 0];
  const ang = i => (i / N) * TAU, at = (r, a, y) => [Math.cos(a) * r, y, Math.sin(a) * r];
  const quad = (bucket, a, b, c, d, ref, hex, shade = 1) => {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const flip = (uy * vz - uz * vy) * ref[0] + (uz * vx - ux * vz) * ref[1] + (ux * vy - uy * vx) * ref[2] < 0;
    const w = Math.hypot(ux, uy, uz), h = Math.hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2]);
    if (flip) [a, b, c, d] = [b, a, d, c];
    A.b[bucket].pushQuad(...a, ...b, ...c, ...d, ...A.rgb(hex, shade), w / UV_METRIC, h / UV_METRIC);
  };
  // Stay inside the unlit pane used for water. Office window emission would
  // divide the conservatory into unrelated bright and dark triangles.
  const [cx, cy] = WATER_UV, paneUV = [cx - .085, cy - .064, cx + .085, cy + .064];
  const outward = a => [Math.cos(a), 0, Math.sin(a)];
  const circle = r => Array.from({ length: N }, (_, i) => [Math.cos(ang(i)) * r, Math.sin(ang(i)) * r]);
  A.polyPrism('stone', LandmarkAssembler.orientPoly(circle(o.R0 + 1.4)), o.skirt, o.plinthTop - o.skirt, 0xc2c0ba, false);
  buildGreenhouseFloor(A, o, quad, at, ang, UP);
  A.polyPrism('stone', LandmarkAssembler.orientPoly(circle(o.R0 + 0.1)), o.plinthTop, o.baseTop - o.plinthTop, 0xd9d6cf, false);
  for (let i = 0; i < N; i++) {
    const a0 = ang(i), a1 = ang(i + 1), ri = o.R0 + 0.1, ro = o.R0 + 1.4;
    quad('stone', at(ri, a0, o.plinthTop), at(ri, a1, o.plinthTop), at(ro, a1, o.plinthTop), at(ro, a0, o.plinthTop), UP, 0xc2c0ba);
    // The polygonal sill and the fascia overlap the 159-bay wall.
    quad('stone', at(ri, a0, o.baseTop), at(ri, a1, o.baseTop), at(ri - .2, a1, o.baseTop), at(ri - .2, a0, o.baseTop), UP, 0xd9d6cf);
    quad('stone', at(ri, a0, o.floorTop), at(ri, a1, o.floorTop), at(ri, a1, o.baseTop), at(ri, a0, o.baseTop), [-Math.cos(a0), 0, -Math.sin(a0)], 0xd9d6cf, 0.92);
  }
  A.polyPrism('glow', LandmarkAssembler.orientPoly(circle(o.R0 + 1.42)), o.plinthTop - 0.2, 0.14, 0xffe2b0, false);
  // POSCO, "Conservatory: A Symphony of Steel Triangles". The 3,180
  // panes and ten white supports are documented. Their pitch is estimated.
  // Each outward-facing triangle shares a whole edge with the next one.
  // Recess alternate panes to fit the three steel beads without overlays.
  const wallTop = o.rimY - o.fascia, bays = 159, courses = 10;
  const gasket = A.rgb(0x92a2a6), bead = A.rgb(0xe2e6e5);
  const row = j => Array.from({ length: bays }, (_, i) => {
    const t = j / courses;
    return at(o.R0 + (o.Rw - o.R0) * t, (i + j * .5) * TAU / bays, o.baseTop + (wallTop - o.baseTop) * t);
  });
  function pane(p, q, r, j, inset) {
    const [u, v, s, t] = paneUV;
    if (inset) {
      const pts = [p, q, r];
      const inner = pts.map(a => a.map((value, k) => {
        const b = value * .91 + .03 * (p[k] + q[k] + r[k]);
        return k === 1 ? b : b * .99945;
      }));
      for (let k = 0; k < 3; k++) {
        const n = (k + 1) % 3;
        A.b.metal.pushQuad(...pts[k], ...pts[n], ...inner[n], ...inner[k], ...(k ? bead : gasket), .32, .01);
      }
      [p, q, r] = inner;
    }
    const tint = A.rgb(inset ? 0xe5f5ec : 0xf7fffa, .7 + .046 * j);
    A.b.glass.pushTri(...p, ...q, ...r, ...tint, s, inset ? v : t, u, inset ? v : t, (u+s)/2, inset ? t : v);
  }
  let bottom = row(0);
  for (let j = 0; j < courses; j++) {
    const top = row(j + 1);
    for (let i = 0; i < bays; i++) {
      const n = (i + 1) % bays;
      pane(bottom[n], bottom[i], top[i], j, true);
      pane(top[i], top[n], bottom[n], j, false);
    }
    bottom = top;
  }
  // The structural frame stands outside of the glazing.
  for (let i = 0; i < 10; i++) {
    const a = i * TAU / 10;
    const foot = at(o.R0 + .67, a, o.plinthTop - .09), knee = at(o.Rw - .22, a, 16);
    A.beam('glow', ...foot, ...knee, .48, 0xc1dee1);
    A.frustum('metal', knee[0], knee[1] - .21, knee[2], .54, .54, .54, .54, .42, 8, a, 0xe0e7ea, 0, 0, true, true);
    for (const s of [-1, 1])
      A.beam('glow', ...knee, ...at(o.Rrim - .53, a + s * .085, wallTop + .22), .31, 0xd2e4ef);
  }
  for (let i = 0; i < N; i++) {
    const a0 = ang(i), a1 = ang(i + 1), am = (a0 + a1) * 0.5;
    quad('accent', at(o.Rrim, a0, wallTop), at(o.Rrim, a1, wallTop), at(o.Rrim, a1, o.rimY), at(o.Rrim, a0, o.rimY), outward(am), 0xf2f2ee);
    quad('accent', at(o.Rw - .1, a0, wallTop), at(o.Rw - .1, a1, wallTop), at(o.Rrim, a1, wallTop), at(o.Rrim, a0, wallTop), DOWN, 0xd8dad6, 0.9);
    quad('glow', at(o.Rrim + 0.04, a0, wallTop + 0.12), at(o.Rrim + 0.04, a1, wallTop + 0.12), at(o.Rrim + 0.04, a1, wallTop + 0.34), at(o.Rrim + 0.04, a0, wallTop + 0.34), outward(am), 0xdff2ff);
  }
  // A hexagonal ETFE cushion field clipped to the lip of the dish.
  // Keep the original central skylight. Adjacent cells have identical
  // heights at their shared endpoints, even where the roof changes slope.
  const size = 7.16, edge = o.Rrim - .8, step = size * Math.sqrt(3);
  const roofY = r => o.dishC + (o.rimY - .16 - o.dishC) *
    Math.pow(Math.max(0, (r - o.oculusR) / (edge - o.oculusR)), o.dishExp);
  const clip = points => {
    for (let i = 0; i < N && points.length; i++) {
      const a = ang(i + .5), c = Math.cos(a), s = Math.sin(a);
      const inside = ([x, z]) => edge * Math.cos(Math.PI / N) - x*c - z*s;
      const next = [];
      let p = points.at(-1), d = inside(p);
      for (const q of points) {
        const e = inside(q);
        if ((d < 0) !== (e < 0)) next.push(p.map((v, k) => v + (q[k] - v) * d / (d - e)));
        if (e >= 0) next.push(q);
        p = q; d = e;
      }
      points = next;
    }
    return points;
  };
  const radius = Math.ceil(edge / (size * 1.5));
  for (let i = -radius; i <= radius; i++) for (let j = -radius; j <= radius; j++) {
    if (!i && !j) continue;
    const x = i * size * 1.5, z = (j + (i % 2) * .5) * step;
    const corners = Array.from({ length: 6 }, (_, k) =>
      [x + size * Math.cos(k * TAU / 6), z + size * Math.sin(k * TAU / 6)]);
    const polygon = Math.hypot(x, z) + size > edge - .2 ? clip(corners) : corners;
    if (polygon.length < 3) continue;
    const ring = polygon.map(([x, z]) => [x, roofY(Math.hypot(x,z)), z]);
    const mid = [0,1,2].map(k => ring.reduce((s, p) => s + p[k], 0) / ring.length);
    const lift = Math.min(.64, o.rimY - .12 - mid[1]);
    const shrink = (t, h) => ring.map(([x, y, z]) => [
      x + (mid[0]-x)*t, Math.min(o.rimY - .08, y + (mid[1]-y)*t + h), z + (mid[2]-z)*t,
    ]);
    const seal = shrink(.035, .015), arc = shrink(.42, lift*.86);
    mid[1] += lift;
    const [u, v, U, W] = paneUV;
    const light = A.rgb(Math.sin(x / 18 + z / 21) > 0 ? 0xa6d6ee : 0xc4c8ef, .77);
    const sheen = A.rgb((i+j) % 2 ? 0xffffff : 0xeef7f9, 1.15);
    for (let k = 0; k < ring.length; k++) {
      const l = (k + 1) % ring.length;
      A.b.glow.pushQuad(...ring[l], ...ring[k], ...seal[k], ...seal[l], ...light, 1, .04);
      const g = A.b.glass, a = .5 * (u + U), b = .5 * (v + W);
      g.pushTri(...seal[l], ...seal[k], ...arc[k], ...sheen, U, v, u, v, u, b);
      g.pushTri(...seal[l], ...arc[k], ...arc[l], ...sheen, U, v, u, b, U, b);
      g.pushTri(...arc[l], ...arc[k], ...mid, ...sheen, U, b, u, b, a, W);
    }
  }
  A.ringShell('metal', 0, o.dishC - .6, 0, o.oculusR - .9, o.oculusR + .35, o.oculusR - .9, o.oculusR + .35, 1.25, N/2, 1, 0, 0xe4e7ea);
  const hub = o.oculusR - .78;
  const first = A.b.glass.uv.length;
  A.frustum('glass', 0, o.dishC - .95, 0, hub, hub, hub, hub, .48, N/2, 0, 0xcfe0e8);
  for (let i = first; i < A.b.glass.uv.length; i++) A.b.glass.uv[i] = WATER_UV[i % 2];
  A.ringShell('glow', 0, o.dishC + .64, 0, o.oculusR - .6, o.oculusR + .1, o.oculusR - .6, o.oculusR + .1, .06, N/2, 1, 0, 0xffe6bd);
  A.ringShell('metal', 0, o.rimY - 0.3, 0, o.Rrim - 1.2, o.Rrim + 0.05, o.Rrim - 1.2, o.Rrim + 0.05, 0.3, N, 1, 0, 0xf4f5f6);
}

export function buildGreenhouseFloor(A, o, quad, at, ang, UP) {
  const N = o.segs, y0 = o.floorTop, R = o.R0 + 0.1, RINGS_PER = { pond: 1, pave: 2, bed: 3 };
  const isPath = i => (i % 12) < 2, hash = (a, b) => { const h = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return h - Math.floor(h); };
  for (const [ra, rb, kind] of o.zones) {
    const nr = RINGS_PER[kind];
    for (let k = 0; k < nr; k++) {
      const r0 = ra + (rb - ra) * (k / nr), r1 = ra + (rb - ra) * ((k + 1) / nr);
      for (let i = 0; i < N; i++) {
        const a0 = ang(i), a1 = ang(i + 1);
        if (kind === 'pond') { if (r0 < 0.01) A.b.stone.pushTri(0, y0 + 0.02, 0, ...at(r1, a1, y0 + 0.02), ...at(r1, a0, y0 + 0.02), ...A.rgb(0x3d6468, 1)); continue; }
        if (kind === 'bed' && !isPath(i)) {
          const g = hash(i, Math.round(r0 * 10)), yt = y0 + 0.32, edgeHex = 0x9c968a;
          quad('accent', at(r0, a0, yt), at(r0, a1, yt), at(r1, a1, yt), at(r1, a0, yt), UP, g < 0.33 ? 0x4f7a3c : g < 0.66 ? 0x5d8a44 : 0x6b8f3f, 0.95 + 0.1 * g);
          if (k === 0) quad('stone', at(r0, a0, y0), at(r0, a1, y0), at(r0, a1, yt), at(r0, a0, yt), [-Math.cos((a0 + a1) / 2), 0, -Math.sin((a0 + a1) / 2)], edgeHex);
          if (k === nr - 1 && r1 < R - 0.01) quad('stone', at(r1, a0, y0), at(r1, a1, y0), at(r1, a1, yt), at(r1, a0, yt), [Math.cos((a0 + a1) / 2), 0, Math.sin((a0 + a1) / 2)], edgeHex);
          if (isPath(i - 1)) quad('stone', at(r0, a0, y0), at(r1, a0, y0), at(r1, a0, yt), at(r0, a0, yt), [Math.sin(a0), 0, -Math.cos(a0)], edgeHex);
          if (isPath(i + 1)) quad('stone', at(r0, a1, y0), at(r1, a1, y0), at(r1, a1, yt), at(r0, a1, yt), [-Math.sin(a1), 0, Math.cos(a1)], edgeHex);
          continue;
        }
        quad('stone', at(r0, a0, y0), at(r0, a1, y0), at(r1, a1, y0), at(r1, a0, y0), UP, ((i + k) & 1) ? 0xb9b2a6 : 0xa9a397, 0.94 + 0.1 * hash(i * 3 + k, Math.round(r0 * 7)));
      }
    }
  }
}
