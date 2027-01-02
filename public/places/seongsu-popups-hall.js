// What the two pop-up halls share: the shell of an old factory, lamps, visitors who walk about, a capsule machine, a mirror, waiting in frames.
import { shapes } from './shapes.js';
import { tools } from './seongsu-popups-street.js';
import { build, brick, concrete, wood, rng } from './seongsu-popups-art.js';
import { speak, bubble } from '../street/encounters.js';
const { sin, cos, atan2, hypot, min, max, abs, PI, floor, ceil, random } = Math;
const STEEL = '#33383a', PIPE = '#7d7f7c';
export const smooth = t => { t = max(0, min(1, t)); return t * t * (3 - 2 * t); };

/** cells: own pictures of the hall, below y 512 of a sheet of 1024. W: width over x (centred), D: depth over z from the entry, H: height of the eaves */
export function shell(THREE, { W, D, H, roof, cells, hour, tint = [1, .97, .93], rest = '#8a8780' }) {
  const day = hour >= 7.5 && hour < 17.5, sheet = build(THREE, 1024, 1024, [['brick', 0, 0, 512, 512, brick], ['concrete', 512, 0, 256, 256, (g, w, h) => concrete(g, w, h, 21, false)], ['wood', 768, 0, 256, 128, wood],
    ['glass', 768, 128, 128, 128, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#f4f6f4'); q.addColorStop(1, '#cfd6d4'); g.fillStyle = q; g.fillRect(0, 0, w, h); const R = rng(3); for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(120,125,115,${R() * .14})`; g.fillRect(R() * w, R() * h, 4 + R() * 16, 2 + R() * 8); } }],
    ['tin', 896, 128, 128, 128, (g, w, h) => { for (let x = 0; x < w; x += 16) { const q = g.createLinearGradient(x, 0, x + 16, 0); q.addColorStop(0, '#77766f'); q.addColorStop(.5, '#a19f96'); q.addColorStop(1, '#6a6963'); g.fillStyle = q; g.fillRect(x, 0, 16, h); } }], ['white', 512, 256, 32, 32, '#ffffff'], ...cells]);
  const uv = sheet.uv, S = shapes(THREE), G = shapes(THREE), T = tools(THREE, S, G, uv, rng(13)), solids = [], group = new THREE.Group(), glass = day ? '#dfe8ea' : '#26303f', part = T.part;
  const box = (x0, z0, x1, z1, top = 9, y0 = 0) => { solids.push([min(x0, x1), min(z0, z1), max(x0, x1), max(z0, z1), top, y0]); };
  // floor: the sheet is mirrored from tile to tile so that no seam shows
  const nx = ceil(W / 2), nz = ceil(D / 2); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const x0 = -W / 2 + W * i / nx, x1 = x0 + W / nx, z0 = D * j / nz, z1 = z0 + D / nz, k = .93, m = [0, .5, 1, .5, 0], a = m[i % 4], b = m[i % 4 + 1], c = m[j % 4], d = m[j % 4 + 1]; S.quad([x0, 0, z1], [x1, 0, z1], [x1, 0, z0], [x0, 0, z0], [k, k * .985, k * .95], part('concrete', a, d, b, c)); }
  // walls: brick, a painted dado, high steel windows on both long sides
  const wallFrame = i => [[-W / 2, 0, 0, W], [W / 2, D, PI, W], [-W / 2, D, PI / 2, D], [W / 2, 0, -PI / 2, D]][i];
  for (let i = 0; i < 4; i++) {
    const [x, z, yaw, L] = wallFrame(i); S.move(x, 0, z, yaw); G.move(x, 0, z, yaw); const holes = i < 2 ? [] : [...Array(floor(L / 5.4)).keys()].map(k => [k * 5.4 + 1.2, H - 1.95, k * 5.4 + 4.8, H - .45]);
    T.skin('brick', L, H, 0, holes, { tint, dirt: .3 }); T.plane(S, 0, 0, .012, L, 1.15, rest, part('concrete', 0, 0, 1, .4)); S.box(L / 2, 1.15, .02, L, .04, .04, '#4c4a46');
    for (const q of holes) { G.quad([q[0], q[1], -.05], [q[2], q[1], -.05], [q[2], q[3], -.05], [q[0], q[3], -.05], glass, uv.glass); for (let k = 0; k <= 6; k++) S.box(q[0] + 3.6 * k / 6, q[1], .0, .035, 1.5, .05, STEEL); for (let k = 0; k <= 2; k++) S.box((q[0] + q[2]) / 2, q[1] + 1.5 * k / 2 - .015, 0, 3.6, .035, .05, STEEL); S.box((q[0] + q[2]) / 2, q[1] - .1, .06, 3.9, .1, .2, '#9a8f84'); }
    for (let u = 0; u <= L; u += 5.4) if (i > 1) { S.box(u, 0, .12, .34, H, .24, '#7f7068'); }
  }
  S.at(null); G.at(null);
  if (roof === 'saw') { // teeth over z: the tin slope rises to a glass front
    const n = Math.round(D / 5.4), L = D / n, h = 2.3, tin = part('tin', 0, 0, 1, 1); for (let i = 0; i < n; i++) {
      const a = i * L, b = a + L; for (let k = 0; k < 4; k++) { const x0 = -W / 2 + W * k / 4, x1 = x0 + W / 4; S.quad([x0, H, a], [x1, H, a], [x1, H + h, b], [x0, H + h, b], '#b0aca2', [tin[0], tin[1], tin[2], tin[3]]); G.quad([x0, H + .5, b - .01], [x1, H + .5, b - .01], [x1, H + h, b - .01], [x0, H + h, b - .01], glass, uv.glass); }
      S.box(0, H, b, W, .5, .12, '#5e5a54'); for (let k = 0; k <= 16; k++) S.box(-W / 2 + W * k / 16, H + .5, b - .03, .045, h - .5, .06, STEEL); S.box(0, H + 1.3, b - .03, W, .045, .06, STEEL); for (const s of [-1, 1]) { const g = new THREE.BufferGeometry(), x = s * W / 2; g.setAttribute('position', new THREE.Float32BufferAttribute([x, H, a, x, H, b, x, H + h, b], 3)); g.setIndex(s < 0 ? [0, 2, 1] : [0, 1, 2]); g.computeVertexNormals(); S.geo(g, '#7a4a3a'); g.dispose(); }
      truss(b - .2, H - .02, .62);
    }
  } else { // a ridge along z on timber trusses, boards above
    const h = 3.1, n = Math.round(D / 4.4), L = D / n, w = uv.wood; for (let i = 0; i < n; i++) for (const s of [-1, 1]) for (let k = 0; k < 2; k++) { const a = i * L, b = a + L, p = k / 2, q = (k + 1) / 2, A = [s * W / 2 * (1 - p), H + h * p, a], B = [s * W / 2 * (1 - p), H + h * p, b], C = [s * W / 2 * (1 - q), H + h * q, b], E = [s * W / 2 * (1 - q), H + h * q, a]; s < 0 ? S.quad(A, B, C, E, '#d8cbb6', w) : S.quad(B, A, E, C, '#d8cbb6', w); }
    for (let i = 0; i <= n; i++) { const z = min(D - .15, max(.15, i * L)), c = '#6d5138', r = .085; S.bar([-W / 2, H, z], [W / 2, H, z], r, c, 4); S.bar([0, H, z], [0, H + h, z], .07, c, 4); for (const s of [-1, 1]) { S.bar([s * W / 2, H, z], [0, H + h - .05, z], r, c, 4); S.bar([0, H + .3, z], [s * W / 4, H + h / 2, z], .06, c, 4); S.bar([s * W / 4, H, z], [s * W / 4, H + h / 2, z], .05, c, 4); } }
    for (const z of [0, D]) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-W / 2, H, z, W / 2, H, z, 0, H + h, z], 3)); g.setIndex(z ? [0, 2, 1] : [0, 1, 2]); g.computeVertexNormals(); S.geo(g, '#7a4a3a'); g.dispose(); }
  }
  function truss(z, y, h) { S.bar([-W / 2, y, z], [W / 2, y, z], .05, STEEL, 5); S.bar([-W / 2, y - h, z], [W / 2, y - h, z], .05, STEEL, 5); const n = 12; for (let i = 0; i < n; i++) { const a = -W / 2 + W * i / n, b = a + W / n; S.bar(i & 1 ? [a, y, z] : [a, y - h, z], i & 1 ? [b, y - h, z] : [b, y, z], .028, STEEL, 4); } }
  S.bar([-W / 2 + .3, H - .35, 0], [-W / 2 + .3, H - .35, D], .07, PIPE, 7); S.bar([-W / 2 + .5, H - .5, 0], [-W / 2 + .5, H - .5, D], .035, '#8a5a3c', 6);
  // the way out
  S.box(0, 0, .05, 2.5, 2.7, .1, STEEL); G.face(0, 0, .11, 2.3, 2.6, 0, uv.glass, day ? '#c9d3d6' : '#33404f'); for (const x of [-1.15, 0, 1.15]) S.box(x, 0, .13, .05, 2.6, .05, STEEL); for (const y of [0, .9, 2.55]) S.box(0, y, .13, 2.3, .05, .05, STEEL);
  const H0 = { S, G, T, uv, solids, box, group, day, W, D, H, sheet,
    lamp(x, y, z, top = H, r = .19, c = STEEL) { S.bar([x, y + .2, z], [x, top, z], .008, '#1d1d1e', 3); S.tube(x, y, z, r, .05, .17, c, 12); G.ball(x, y + .01, z, r * .42, '#fff1d2', 8); G.geo(new THREE.CircleGeometry(r * .92, 12), '#ffe9bd', new THREE.Matrix4().makeRotationX(PI / 2).setPosition(x, y + .02, z)); },
    hit: (x, z, y = 0) => { if (x < -W / 2 + .34 || x > W / 2 - .34 || z < .45 || z > D - .34) return true; for (const b of solids) if (y < b[4] - .1 && y + 1.6 > b[5] && x > b[0] - .28 && x < b[2] + .28 && z > b[1] - .28 && z < b[3] + .28) return true; return false; },
    block: (x, y, z) => { if (x < -W / 2 + .2 || x > W / 2 - .2 || z < .25 || z > D - .2 || y > H + 1.2) return true; for (const b of solids) if (y < b[4] + .06 && y > b[5] && x > b[0] - .1 && x < b[2] + .1 && z > b[1] - .1 && z < b[3] + .1) return true; return false; },
    mat: new THREE.MeshStandardMaterial({ vertexColors: true, map: sheet.map, roughness: .84, side: THREE.DoubleSide }), lit: new THREE.MeshBasicMaterial({ vertexColors: true, map: sheet.map }),
    finish() { const a = S.mesh(H0.mat, 'pop-hall'), b = G.mesh(H0.lit, 'pop-hall-lit'); a.castShadow = b.castShadow = a.receiveShadow = false; group.add(a, b); return group; } };
  return H0;
}

/** Waiting, words over heads, held movements and visitors. Call tick from the plan; close when the hall is left */
export function acts(K) {
  const g = K.g, jobs = [], talkers = new Set(); let hall = null, closed = false, doing = null;
  const A = {
    get hall() { return hall; }, set hall(h) { hall = h; }, get closed() { return closed; },
    /** resolves true when ok() holds, false after s seconds or when the hall is left */
    until: (ok, s = 60) => new Promise(done => { closed ? done(false) : jobs.push({ ok, t: s, done }); }),
    pause: s => A.until(() => false, s).then(() => !closed),
    /** each frame for s seconds: f(0 to 1) */
    run: (s, f) => { let t = 0; return new Promise(done => { closed ? done(false) : jobs.push({ ok: dt => { t += dt; f(min(1, t / s), dt); return t >= s; }, t: s + 5, done }); }); },
    doing(name, arg, side = 'R') { if (g.st.doing === doing) g.st.doing = null; doing = name ? { do: name, arg: arg || {}, side, still: true, fresh: true } : null; if (doing) g.st.doing = doing; },
    say(q, text, s = 4, o) { const p = q.room || q, T = q.talk ||= { height: 1.7 }; T.of = p; speak(T, o ? K.fill(K.tr(text), o) : K.tr(text), s); talkers.add(T); },
    tick(dt) {
      if (closed) return; if (doing && g.st.doing !== doing) g.st.doing = doing;
      for (const T of talkers) { T.x = hall.origin.x + T.of.x; T.y = hall.origin.y + (T.of.y || 0); T.z = hall.origin.z + T.of.z; bubble(T, dt); if (!T.el) talkers.delete(T); }
      for (let i = jobs.length - 1; i >= 0; i--) { const j = jobs[i]; j.t -= dt; const r = j.ok(dt); if (r || j.t <= 0) { jobs.splice(jobs.indexOf(j), 1); j.done(!!r); } }
    },
    close() { closed = true; A.doing(null); for (const T of talkers) { T.el?.remove(); T.el = null; } jobs.splice(0).forEach(j => j.done(false)); },
  };
  return A;
}

/** Visitors go from one thing to see to the next over a free lane. spots: [x, z, yaw, mode?, seat?], lane: x of the aisle */
export function visitors(spots, n, { lane = 0, seed = 1 } = {}) {
  const R = rng(seed), free = spots.map((s, i) => i), list = [];
  for (let i = 0; i < n && free.length; i++) { const s = free.splice(R() * free.length | 0, 1)[0], p = spots[s]; list.push({ x: p[0], y: p[5] || 0, z: p[1], yaw: p[2], mode: p[3] || 'stand', seatHeight: p[4], age: [16, 48], an: R() < .25 ? -1 : 0, spot: s, path: null, rest: 4 + R() * 22 }); }
  const step = (p, dt, me) => {
    if (p.path) { const q = p.path[0], dx = q[0] - p.x, dz = q[1] - p.z, d = hypot(dx, dz); if (me && hypot(me.x - p.x, me.z - p.z) < .75 && (me.x - p.x) * dx + (me.z - p.z) * dz > 0) { p.mode = 'stand'; return; } const s = min(d, .95 * dt); if (d < .05) { p.path.shift(); if (!p.path.length) { p.path = null; p.mode = 'stand'; p.yaw = spots[p.spot][2]; p.rest = 7 + random() * 20; } return; } p.mode = 'walk'; p.an = 0; p.x += dx / d * s; p.z += dz / d * s; const y = atan2(dx, dz) - p.yaw; p.yaw += atan2(sin(y), cos(y)) * min(1, dt * 7); return; }
    if (p.stay || p.mode === 'sit' || (p.rest -= dt) > 0) return; p.rest = 6 + random() * 14; const c = free.filter(i => spots[i][3] !== 'sit'); if (!c.length) return; const to = c[random() * c.length | 0]; free.splice(free.indexOf(to), 1); free.push(p.spot); p.spot = to; const t = spots[to], l = lane + (random() - .5) * 1.1; p.path = [[l, p.z], [l, t[1]], [t[0], t[1]]];
  };
  return { list, tick: (dt, me) => { for (const p of list) step(p, dt, me); } };
}

/** Capsule machine, 1.75 m tall, facing yaw. turn() is one third of a round, drop() lets one fall into the tray */
export function capsules(THREE, h, x, z, yaw, { sign, body = '#a5522f' }) {
  const { S, G, uv } = h, C = ['#b9623d', '#d8b56a', '#6f7d63', '#4e6a73', '#d9cfbb'], N = 54, low = new THREE.Group(); low.position.set(x, 0, z); low.rotation.y = yaw; h.group.add(low);
  S.move(x, 0, z, yaw); G.move(x, 0, z, yaw); S.box(0, 0, 0, .78, .10, .70, '#2c2d2e'); S.box(0, .10, 0, .74, .72, .66, body); S.box(0, .82, 0, .80, .05, .72, '#d9d2c2'); S.box(0, 1.60, 0, .80, .06, .72, '#d9d2c2'); S.box(0, 1.66, 0, .70, .22, .5, body); G.face(0, 1.675, .255, .62, .19, 0, uv[sign]); for (const a of [-.37, .37]) for (const b of [-.33, .33]) S.box(a, .87, b, .03, .73, .03, '#d9d2c2');
  S.box(.0, .20, .335, .34, .26, .02, '#1d1a18'); S.box(0, .17, .43, .38, .03, .2, '#d9d2c2'); S.box(0, .2, .52, .38, .06, .02, '#d9d2c2'); const p = new THREE.CylinderGeometry(.12, .12, .03, 18); p.rotateX(PI / 2); S.geo(p, '#d9d2c2', new THREE.Matrix4().makeTranslation(0, .64, .34)); p.dispose(); S.at(null); G.at(null); h.box(x - .42, z - .42, x + .42, z + .42, 1.8);
  const c = shapes(THREE); c.box(0, -.022, .03, .19, .044, .035, '#c8c4ba'); c.ball(0, 0, .02, .045, '#c8c4ba', 10); const crank = c.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .35 }), 'pop-crank'); crank.position.set(0, .64, .36); low.add(crank);
  const s = shapes(THREE); s.ball(0, 0, 0, .062, '#ffffff', 10); const balls = new THREE.InstancedMesh(s.geometry(), new THREE.MeshStandardMaterial({ roughness: .4 }), N + 1), M = new THREE.Matrix4(), col = new THREE.Color(), R = rng(17), at = []; balls.frustumCulled = false; low.add(balls);
  for (let i = 0; i <= N; i++) { const l = i / 15 | 0, k = i % 15; at.push({ x: -.28 + (k % 5) * .138 + (l & 1) * .03, y: .935 + l * .105 + R() * .02, z: -.22 + (k / 5 | 0) * .19 + (l & 1) * .05, o: R() * 7 }); balls.setColorAt(i, col.set(C[R() * 5 | 0])); }
  const pane = new THREE.Mesh(new THREE.BoxGeometry(.73, .72, .65), new THREE.MeshStandardMaterial({ color: '#dfe9ea', transparent: true, opacity: .16, roughness: .08, depthWrite: false })); pane.position.y = 1.235; low.add(pane);
  let shake = 0, turn = 0, out = null; const draw = t => { for (let i = 0; i <= N; i++) { const q = at[i], e = i === N ? out || { x: 0, y: -5, z: 0 } : q, j = i === N ? 0 : shake * .018; balls.setMatrixAt(i, M.makeTranslation(e.x + sin(t * 31 + q.o) * j, e.y + abs(sin(t * 27 + q.o * 2)) * j * 1.6, e.z + cos(t * 29 + q.o) * j)); } balls.instanceMatrix.needsUpdate = true; }; draw(0); let t = 0;
  return { x, z, yaw, front: d => ({ x: x + sin(yaw) * d, z: z + cos(yaw) * d }), get out() { return !!out; },
    turn: (A, k = 1) => { const a = turn, b = turn += 2 * PI / 3 * k; return A.run(.8, u => { crank.rotation.z = -(a + (b - a) * smooth(u)); shake = sin(u * PI); }); },
    drop: A => { out = { x: 0, y: .42, z: .30 }; return A.run(.7, u => { out.z = .30 + .15 * smooth(u); out.y = max(.262, .42 - .5 * u * u + (u > .6 ? .03 * sin((u - .6) * 12) : 0)); }); }, take: () => { out = null; shake = .001; },
    tick(dt) { t += dt; if (shake > 0 || out) { draw(t); if (shake && shake < .002) shake = 0; } } };
}

/** A real mirror on a wall that looks towards -z: the hall drawn once more from behind the glass, only while the player is near */
export function mirror(THREE, K, h, x, y, z, w, hh, near) {
  const rt = new THREE.WebGLRenderTarget(K.low ? 384 : 800, Math.round((K.low ? 384 : 800) * hh / w), { type: THREE.HalfFloatType }), geo = new THREE.PlaneGeometry(w, hh), t = geo.attributes.uv, topFirst = !!K.g?.renderer?.isWebGPURenderer; for (let i = 0; i < t.count; i++) t.setXY(i, 1 - t.getX(i), topFirst ? 1 - t.getY(i) : t.getY(i)); // a picture drawn on WebGPU starts with its top row
  geo.rotateY(PI);
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: rt.texture, color: '#e4ebe8' })); m.position.set(x, y + hh / 2, z); h.group.add(m); const cam = new THREE.PerspectiveCamera(60, 1, .1, 60), ev = new THREE.Vector3(), eye = new THREE.Vector3(); let e = null, seen = false;
  m.onBeforeRender = (r, s, c) => { if (c !== cam && c.matrixWorld) { eye.setFromMatrixPosition(c.matrixWorld); seen = true; } }; // where the glass was last seen from
  cam.updateProjectionMatrix = function () { if (!e) return; const n = max(.05, e.d); this.near = n; this.far = 60; this.projectionMatrix.makePerspective(e.l, e.r, e.t, e.b, n, 60, this.coordinateSystem, this.reversedDepth); this.projectionMatrixInverse.copy(this.projectionMatrix).invert(); };
  return { mesh: m, tick(hall, p) {
    const on = near(p); if (!on || !hall || !seen) return; const g = K.g, R = g.renderer, o = hall.origin, c = g.camera, scene = hall.scene; ev.copy(eye); ev.x -= o.x; ev.y -= o.y; ev.z -= o.z; const d = z - ev.z; if (d < .1) return;
    // the eye behind the glass looks back into the room through the frame of the mirror
    e = { d, l: x - w / 2 - ev.x, r: x + w / 2 - ev.x, b: y - ev.y, t: y + hh - ev.y }; cam.position.set(o.x + ev.x, o.y + ev.y, o.z + z + d); cam.rotation.set(0, 0, 0); cam.layers.mask = c.layers.mask; cam.updateMatrixWorld(true); cam.updateProjectionMatrix();
    const b = g.getPerson(), par = b?.parent, vis = b?.visible; if (b) { b.position.copy(g.st.pos); b.rotation.set(0, g.st.yaw, 0); b.visible = true; scene.add(b); } m.visible = false; const was = R.getRenderTarget();
    try { R.setRenderTarget(rt); R.clear?.(); R.render(scene, cam); } finally { R.setRenderTarget(was); m.visible = true; if (b && par) { par.add(b); b.visible = vis; } }
  }, dispose() { rt.dispose(); } };
}
/** The screen as a paper print for some seconds, not kept. Must run after the frame was drawn */
export function print(K, text) {
  return new Promise(done => setTimeout(() => requestAnimationFrame(() => { try {
    const s = K.g.renderer.domElement, c = document.createElement('canvas'), h = s.height * .8, w = min(s.width * .9, h * .8); c.width = 300; c.height = 300 * h / w | 0; c.getContext('2d').drawImage(s, (s.width - w) / 2, (s.height - h) / 2, w, h, 0, 0, c.width, c.height);
    const f = document.createElement('figure'); f.setAttribute('role', 'status'); f.style.cssText = 'position:fixed;left:50%;top:46%;z-index:39;margin:0;padding:10px 10px 8px;background:#f7f3ea;box-shadow:0 10px 34px rgba(0,0,0,.5);transform:translate(-50%,-50%) rotate(-3deg);pointer-events:none;text-align:center;font:600 13px system-ui,sans-serif;color:#3a2f27'; c.style.cssText = 'display:block;max-height:46vh;max-width:60vw'; const p = document.createElement('figcaption'); p.textContent = text; p.style.marginTop = '7px'; f.append(c, p); document.body.append(f);
    const l = document.createElement('div'); l.style.cssText = 'position:fixed;inset:0;background:#fff;z-index:40;pointer-events:none;transition:opacity .5s'; document.body.append(l); requestAnimationFrame(() => { l.style.opacity = 0; }); setTimeout(() => l.remove(), 700); setTimeout(() => f.remove(), 4200); K.cue('shutter', .5);
  } catch {} finally { done(); } })));
}
/** The gift of a capsule, after three turns of the handle. st: { coin }, prizes: Korean texts */
export function capsuleGame(K, A, m, st, prizes, id) {
  let n = 0, busy = false;
  const at = m.front(.95);
  const P = { ...at, r: 1.5, icon: '🎰', label: '캡슐 손잡이 돌리기', run: async () => {
    if (busy || A.closed || m.out) return;
    if (!st.coin) { K.toast(st.need); return; }
    busy = true;
    const f = m.front(.82);
    A.hall.move(f.x, f.z, 0, m.yaw + PI);
    A.doing('valve'); K.cue('switch', .4);
    await m.turn(A);
    if (A.closed) return;
    A.doing(null);
    if (++n === 3) { n = 0; K.cue('note', .35); await m.drop(A); }
    busy = false;
  } };
  const Q = { ...at, r: 1.5, icon: '🎁', label: '캡슐 꺼내기', run: async () => {
    if (busy || A.closed || !m.out || !st.coin) return;
    busy = true;
    A.doing('pick_up');
    await A.pause(1.1);
    if (A.closed) return;
    m.take(); A.doing('sort'); K.cue('switch', .3);
    await A.pause(1.2);
    if (A.closed) return;
    A.doing(null);
    // The tray disappears when the hall closes. Spend the coin only when the prize is safe.
    const p = prizes[(K.times(id) + (random() * 2 | 0)) % prizes.length];
    st.coin--;
    st.prize = p;
    busy = false;
    await K.reward(id, 25, { fx: 'fun', icon: '🎁' });
    if (!A.closed) K.say('캡슐에서 {p} 나왔어요', { p: K.tr(p) });
  } };
  return out => { if (!busy && !A.closed) A.hall.offer(out, m.out ? Q : P); };
}
