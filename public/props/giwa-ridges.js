// 지방 워커 기와 우진각(충돌체 gw) 용마루 덮개: 먹색 기와 단 하나로 워커의 회백 용마루 상자를 감쌈
// 까닭: 워커는 기와 우진각 용마루에 회백 상자(PALETTE[0], 길이 2hl + 0.3, 폭 0.3, 용마루 −0.1 ~ +0.2, 밑면 원점)와 그 위 어두운 띠(길이 2hl + 0.4, 폭 0.22, +0.2 ~ +0.32)를 그림.
//   gpu-a 촬영(shots-1211-m 2, 전주 한옥마을 35.8150,127.1530)에서 이것이 지붕보다 긴 넓고 평평한 흰 판으로 보임. 워커는 바이트 예산이 차서 못 고침
// 덮개: 충돌체 ridge(용마루 양끝 x,z)와 top(= 용마루 높이 = 워커 top + hipRise)으로 길이 = 용마루 + 0.44, 폭 0.34, 용마루 −0.12 ~ +0.36 상자(먹기와 × 0.78)
//   실제 한옥 용마루도 짙은 기와를 쌓은 단. 서울 청크(manifest에 있는 청크)는 그대로(이 모듈은 지방 청크만)
// 번들 밖 모듈(public/props, totalJS 밖): src/street-props-bundle.js가 처음 쓸 때 URL로 받아 make(L).create(o)
// 메시 1개(DC +1): 단위 상자(Lambert, 단색), 이름 giwa-ridges. 충돌체 없음
//
// Hipped roofs of ordinary low houses (worker colliders with `ridge` and no gw: villas of 9 to 20 m on a plain rectangle, Seoul too).
// The worker draws four flat slopes that end on the wall line. This adds what makes them a built roof: a cap along the ridge and the
// four hips, the shadow line under every course of tiles or shingles, and eaves with a gutter, a front and a shaded underside.
// The colour of the slopes stays the worker's (its shares come from satellite pictures). The parts carry greys and browns of their own,
// since the collider does not know the roof colour. Sizes and tones are estimates (추정): gutter front 0.34 m out, courses about 0.3 m.
// Two shapes: an end (three slopes round the hip corner, twice a house) and a middle (stretched to the ridge). They join the material
// of roof-life.js, so app-ext/prop-levels.js draws them in the same call: no draw of their own. No collision, no texture.
import { kit } from './prop-kit.js';
import { attachLevels } from '../app-ext/prop-levels.js';

const RUN = 4, RISE = 2.2, COURSES = 14; // the house the shapes are modelled on: half width, height, courses up the slope
const grey = (k, t = 0) => [k * (1 + t), k, k * (1 - t)];
/** One part of the roof edge, ridge and courses. end: x from the ridge end (0) to the short eave (1). Otherwise x from -.5 to .5
 *  along the ridge. z = -1 and 1 at the long eaves, y = 0 at the eaves and 1 at the ridge. L: 2 close, 1 usual, 0 far. */
export function hipPart(end, L) {
  const K = kit(), S = RISE / RUN;
  // Any flat piece, turned so that its front looks towards `out`.
  const face = (p, c, out) => {
    const a = [0, 1, 2].map(i => p[1][i] - p[0][i]), b = [0, 1, 2].map(i => p[2][i] - p[0][i]);
    const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    K.poly(n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0 ? p.slice().reverse() : p, c);
  };
  // The slopes in one shape: side(d, y) gives the two ends of a level line d metres from the ridge, and where that slope looks.
  const X = end ? 0 : RUN / 2, sides = [1, -1].map(s => [(d, y) => [[-X, y, s * d], [end ? d : X, y, s * d]], [0, 0, s]]);
  if (end) sides.push([(d, y) => [[d, y, -d], [d, y, d]], [1, 0, 0]]);
  const at = d => RISE - d * S;
  for (const [line, o] of sides) {
    const band = (d0, y0, d1, y1, c, up) => { const [a, b] = line(d0, y0), [e, f] = line(d1, y1); face([a, b, f, e], c, [o[0], up, o[2]]); };
    if (L) for (let i = 1; i < COURSES; i++) {
      const d = RUN * i / COURSES, w = L > 1 ? .03 : .036;
      band(d - w, at(d - w) + .012, d, at(d) + .03, grey(.085 + .05 * (i * 5 % 7) / 7, .14), 1);
    }
    // Eaves: flashing over the edge, front of the gutter, shaded underside. Close up the gutter is an open trough.
    band(RUN - .1, at(RUN - .1) + .03, RUN + .22, -.07, grey(.155, .08), 1);
    if (L > 1) { band(RUN + .22, -.07, RUN + .22, -.15, grey(.10), 0); band(RUN + .22, -.15, RUN + .32, -.15, grey(.08), 1); band(RUN + .32, -.15, RUN + .32, -.05, grey(.16), 0); band(RUN + .32, -.05, RUN + .34, -.05, grey(.40), 1); }
    else if (L) band(RUN + .22, -.07, RUN + .34, -.07, grey(.16), 1);
    band(RUN + (L ? .34 : .22), L ? -.05 : -.07, RUN + .34, -.22, grey(.30, .02), L ? 0 : .3);
    band(RUN + .34, -.22, RUN, -.22, grey(.24, .06), -1);
  }
  // Caps: a low tent over the ridge or hip, in lengths of about 0.4 m close up.
  const cap = (a, b, px, pz, drop, n) => {
    for (let i = 0; i < n; i++) for (const s of [-1, 1]) {
      const p = t => a.map((v, k) => v + (b[k] - v) * t), q = p(i / n), r = p((i + 1) / n), k = i % 2 ? .115 : .15, h = L > 1 && i % 2 ? .085 : .10;
      const low = v => [v[0] + s * px, v[1] - drop + .02, v[2] + s * pz], top = v => [v[0], v[1] + h, v[2]];
      face([low(q), low(r), top(r), top(q)], grey(k, .1), [s * px, .3, s * pz]);
    }
  };
  const W = .13, e = RUN + .24;
  if (end) for (const s of [-1, 1]) cap([0, RISE, 0], [e, at(e) + .02, s * e], W * .71, -s * W * .71, W * .71 * S, L > 1 ? 14 : 1);
  else cap([-X, RISE, 0], [X, RISE, 0], 0, W, W * S, L > 1 ? 10 : 1);
  return K.scale(1 / (end ? RUN : 2 * X), 1 / RISE, 1 / RUN).done();
}

export function make(L) {
  const { THREE, createStreetProps, run, mergeParts } = L;
  const { hypot: Mhypot, atan2: Matan2 } = Math;
  const RIDGE = [0.196, 0.212, 0.235].map(v => (v * 0.78) ** 2.2);
  const isKr = (o, { tx, tz }) => !!o.manifest?.chunks && !o.manifest.chunks[tx + ',' + tz];
  // 반환 [{ x, y, z, yaw, s }]
  function* placeSteps({ coll: list }) {
    const out = [];
    let k = 0;
    for (const b of list) {
      if (++k % 256 === 0) yield;
      if (!b.gw || !(b.ridge?.length >= 4)) continue;
      const [x0, z0, x1, z1] = b.ridge, l = Mhypot(x1 - x0, z1 - z0), ex = l > 1e-6 ? (x1 - x0) / l : 1, ez = l > 1e-6 ? (z1 - z0) / l : 0;
      out.push({ x: (x0 + x1) / 2, y: b.top + 0.12, z: (z0 + z1) / 2, yaw: Matan2(-ez, ex), s: [l + 0.44, 0.48, 0.34] });
    }
    return out;
  }
  // Houses with a plain hipped roof. x, y, z: middle of the roof at eaves height. u: half length along the ridge, w: half width across,
  // as vectors, so that a slightly skewed plan fits too. h: half length of the ridge. Plans further from a parallelogram stay as they are.
  const TONES = [[1, 1, 1], [1.35, 1.35, 1.33], [.82, .74, .66], [.7, .72, .76]];
  function* houseSteps({ coll: list }) {
    const out = [];
    let k = 0;
    for (const b of list) {
      if (++k % 256 === 0) yield;
      const P = b.pts, R = b.ridge;
      if (b.gw || b.k !== 2 || !(R?.length >= 7) || !(R[6] > 1) || P?.length !== 8) continue;
      const g = Mhypot(P[2] - P[0], P[3] - P[1]) < Mhypot(P[4] - P[2], P[5] - P[3]) ? 2 : 0, p = i => P[(i + g) % 8];
      const ux = (p(2) + p(4) - p(0) - p(6)) / 4, uz = (p(3) + p(5) - p(1) - p(7)) / 4, wx = (p(4) + p(6) - p(0) - p(2)) / 4, wz = (p(5) + p(7) - p(1) - p(3)) / 4;
      if (Mhypot(p(0) - p(2) + p(4) - p(6), p(1) - p(3) + p(5) - p(7)) > .8) continue; // corners within 0.2 m
      const x = (p(0) + p(2) + p(4) + p(6)) / 4, z = (p(1) + p(3) + p(5) + p(7)) / 4;
      const t = Math.sin(Math.round(x) * 12.9898 + Math.round(z) * 78.233) * 43758.5453;
      out.push({ x, y: b.top - R[4], z, u: [ux, uz], w: [wx, wz], h: Mhypot(R[2] - R[0], R[3] - R[1]) / 2, rise: R[4], col: TONES[Math.floor((t - Math.floor(t)) * TONES.length)] });
    }
    return out;
  }
  const partGeometry = (end, L) => {
    const d = hipPart(end, L), g = new THREE.PlaneGeometry(1, 1), A = g.attributes.position.constructor;
    g.deleteAttribute('uv');
    for (const k of ['position', 'normal', 'color']) g.setAttribute(k, new A(d[k], 3));
    g.setIndex(d.index); g.computeBoundingSphere();
    return g;
  };
  const HOUSES = 700;
  function createHouses(o) {
    const M4 = new THREE.Matrix4(), C = new THREE.Color(), mid = new THREE.InstancedMesh(partGeometry(false, 1), new THREE.MeshLambertMaterial({ vertexColors: true }), HOUSES);
    const spare = mid.material;
    let levels = null;
    const api = createStreetProps({
      ...o, geometry: partGeometry(true, 1), maxCount: HOUSES * 2, radius: [200, 120], move: 40, target: 'coll', col: true,
      compute: houseSteps, write: () => {}, onRebuild: () => draw(), onDispose: () => { levels?.forEach(l => l.dispose()); o.scene.remove(mid); mid.dispose(); mid.geometry.dispose(); spare.dispose(); },
    });
    const ends = api.mesh, own = ends.material;
    ends.name = 'house-roof-ends'; mid.name = 'house-roof-ridges';
    mid.setColorAt(0, C.set(1, 1, 1)); mid.count = 0; mid.receiveShadow = true; mid.visible = false;
    o.scene.add(mid);
    // Basis (a, 0, c), up, (d, 0, f), then the place.
    const put = (m, i, it, a, c, d, f, x, z) => { m.setMatrixAt(i, M4.set(a, 0, d, x, 0, it.rise, 0, it.y, c, 0, f, z, 0, 0, 0, 1)); m.setColorAt(i, C.setRGB(...it.col)); };
    function draw() {
      const list = levels ? api.items.slice(0, HOUSES) : []; // nothing until the shared material is there: no draw of its own
      list.forEach((it, i) => {
        const [ux, uz] = it.u, l = Mhypot(ux, uz), ex = ux / l, ez = uz / l, turn = ex * it.w[1] - ez * it.w[0] < 0 ? -1 : 1, wx = it.w[0] * turn, wz = it.w[1] * turn, a = l - it.h;
        put(ends, i * 2, it, ex * a, ez * a, wx, wz, it.x + ex * it.h, it.z + ez * it.h);
        put(ends, i * 2 + 1, it, -ex * a, -ez * a, -wx, -wz, it.x - ex * it.h, it.z - ez * it.h);
        put(mid, i, it, ex * it.h * 2, ez * it.h * 2, wx, wz, it.x, it.z);
      });
      ends.count = list.length * 2; mid.count = list.length;
      for (const m of [ends, mid]) { m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; if (m.count) m.computeBoundingSphere(); }
      mid.visible = mid.count > 0;
    }
    const step = api.update, dispose = api.dispose;
    api.update = (dt, p) => {
      if (!levels) {
        const base = o.scene.getObjectByName('roof-life');
        if (base) {
          ends.material = mid.material = base.material;
          levels = [ends, mid].map((mesh, i) => attachLevels({ scene: o.scene, mesh, hi: () => partGeometry(!i, 2), far: () => partGeometry(!i, 0) }));
          draw();
        }
      }
      step(dt, p);
    };
    api.dispose = e => { ends.material = own; dispose(e); };
    return api;
  }
  const MAX = 6000;
  const create = o => {
    const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), S = new THREE.Vector3();
    const api = createStreetProps({
      ...o, geometry: mergeParts([[new THREE.BoxGeometry(1, 1, 1), RIDGE]]), maxCount: MAX, radius: [450, 280], move: 60, target: 'coll',
      compute: function* (ctx) { return isKr(o, ctx) ? yield* placeSteps(ctx) : []; },
      write: (it, i, m) => m.setMatrixAt(i, M4.compose(V.set(it.x, it.y, it.z), Q.setFromAxisAngle(UP, it.yaw), S.set(...it.s))),
    });
    api.mesh.name = 'giwa-ridges';
    const houses = createHouses(o);
    return {
      mesh: api.mesh, houses, get items() { return api.items; }, get busy() { return api.busy || houses.busy; },
      update(dt, p) { api.update(dt, p); houses.update(dt, p); }, dispose() { api.dispose(); houses.dispose(); },
    };
  };
  return { placeSteps, place: o => run(placeSteps(o)), placeHouses: o => run(houseSteps(o)), partGeometry, RIDGE, create };
}
