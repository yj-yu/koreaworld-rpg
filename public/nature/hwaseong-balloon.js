// The tethered helium balloon outside Changnyongmun, Suwon: rises on its cable, stays, and comes down again. Its ring shaped gondola is a
//   moving solid (traffic-ext/moving-solids.js): whoever steps aboard while it stands on the pad goes up with it.
//   One mesh, one draw call, no shadow pass, drawn within SEEN; it hangs over the same height for every player (wall clock). No name or logo on it.
//   ESTIMATES: size (22 m across, 28 m tall), height of the flight, colours. A flight takes 5 minutes here, a real one longer. It stays down in rain or snow.
import { sculpt, mix } from './kit.js';
import { solidsOf } from '../traffic-ext/moving-solids.js';
const { hypot, sin, cos, PI, max, min } = Math;
export const PAD = [4233, 30937], PAD_R = 11, SEEN = 2600, TOP = 120, CYCLE = 300, WAIT = 75, RISE = 60, FLOOR = .32;
const NEAR = 420, SPEED = 2.4, sm = t => t * t * (3 - 2 * t);
/** Top of the round deck: just over the highest ground under it */
export function padY(H) { let y = H(PAD[0], PAD[1]); for (let i = 0; i < 16; i++) y = max(y, H(PAD[0] + sin(i / 8 * PI) * (PAD_R - 2.2), PAD[1] + cos(i / 8 * PI) * (PAD_R - 2.2))); return y + .06; }
/** Height of the gondola above its pad at a time in seconds */
export function altitude(t) { t = ((t % CYCLE) + CYCLE) % CYCLE; const down = CYCLE - RISE; return t < WAIT ? 0 : t < WAIT + RISE ? TOP * sm((t - WAIT) / RISE) : t < down ? TOP : TOP * (1 - sm((t - down) / RISE)); }
const oct = (r, i) => { const a = (i + .5) / 8 * 2 * PI; return [sin(a) * r, cos(a) * r]; };
/** Collision of the gondola [side, ahead]: floor plates, inner and outer rail. The last outer rail (ahead of it lies the way in) opens on the ground */
export function gondola() {
  const P = [], q = (r0, r1, i, low, top, o) => ({ low, top, pts: [oct(r0, i), oct(r1, i), oct(r1, i + 1), oct(r0, i + 1)].reverse(), ...o });
  for (let i = 0; i < 8; i++) P.push(q(1.3, 3, i, -.1, FLOOR, {}), q(1.3, 1.38, i, FLOOR - .1, 1.5, { in: true, see: true, guard: 1 }));
  for (let i = 0; i < 8; i++) P.push(q(2.92, 3, i, FLOOR - .1, 1.5, { in: true, see: true, guard: 1 }));
  const area = p => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0); for (const p of P) if (area(p.pts) < 0) p.pts.reverse();
  return { parts: P, gate: P[8 * 2 + 7] };
}
export function shape() {
  const S = sculpt(), white = [.93, .93, .9], blue = [.16, .36, .6], green = [.45, .66, .3], net = [.55, .55, .53], steel = [.4, .42, .45], M = 24, r = 11, cy = 17;
  // envelope: a ball drawn down to a throat
  const rows = [[28, 0], [27.6, 3.2], [26.3, 6.2], [24.2, 8.7], [21.4, 10.4], [18.2, 11], [15, 10.7], [12.2, 9.5], [9.8, 7.4], [8, 5], [6.9, 2.9], [6.3, 1.2]], at = (i, j) => { const a = j / M * 2 * PI, [y, q] = rows[i]; return [sin(a) * q, y, cos(a) * q]; }, nr = (i, j) => { const a = rows[max(0, i - 1)], b = rows[min(rows.length - 1, i + 1)], dy = a[0] - b[0], dr = b[1] - a[1], l = hypot(dy, dr) || 1, t = j / M * 2 * PI; return [sin(t) * dy / l, dr / l, cos(t) * dy / l]; };
  for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j < M; j++) {
    const c = i === 5 ? blue : i === 6 ? green : mix(white, [.8, .82, .84], j & 1 ? .35 : 0);
    S.mark(0, i > 3 ? .5 : .32); if (i) S.quad(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1), c, [nr(i, j), nr(i + 1, j), nr(i + 1, j + 1), nr(i, j + 1)]); else S.tri(at(0, j), at(1, j), at(1, j + 1), c, [[0, 1, 0], nr(1, j), nr(1, j + 1)]);
  }
  S.mark();
  for (let i = 0; i < 8; i++) {
    const a = oct(2.95, i), b = oct(2.95, i + 1), c = oct(1.34, i), d = oct(1.34, i + 1), k = (i + .5) / 8 * 2 * PI, y = FLOOR;
    S.quad([c[0], y, c[1]], [a[0], y, a[1]], [b[0], y, b[1]], [d[0], y, d[1]], [.5, .47, .42]); S.quad([a[0], -.08, a[1]], [c[0], -.08, c[1]], [d[0], -.08, d[1]], [b[0], -.08, b[1]], steel); S.quad([a[0], -.08, a[1]], [b[0], -.08, b[1]], [b[0], y, b[1]], [a[0], y, a[1]], blue);
    for (const h of [.9, 1.45]) { S.bar([c[0], h, c[1]], [d[0], h, d[1]], .025, .025, 3, steel); if (i !== 7) S.bar([a[0], h, a[1]], [b[0], h, b[1]], .03, .03, 3, steel); }
    S.bar([a[0], y, a[1]], [a[0], 2.5, a[1]], .035, .035, 4, steel).bar([c[0], y, c[1]], [c[0], 1.5, c[1]], .025, .025, 3, steel).bar([a[0], 2.5, a[1]], [b[0], 2.5, b[1]], .05, .05, 4, steel);
    S.bar([a[0], 2.5, a[1]], [sin(k) * 7.45, 9.8, cos(k) * 7.45], .02, .02, 3, net).bar([a[0], 2.5, a[1]], [sin(k + .39) * 7.45, 9.8, cos(k + .39) * 7.45], .02, .02, 3, net);
  }
  for (let i = 0; i < 4; i++) { const a = oct(2.95, i * 2); S.bar([a[0], 2.5, a[1]], [0, -1.6, 0], .018, .018, 3, net); }
  const g = S.done(), n = g.n; // the cable is written behind: 6 corners a face, its foot moves
  return { ...g, n, r, cy };
}
export function createBalloon(env, scene) {
  const { THREE } = env, BA = THREE.BufferAttribute, U = { uBalGlow: { value: 0 }, uBalFill: { value: new THREE.Color(0) } }; let mesh = null, raf = 0, dead = 0, solid = null, rail = null, alt = null, y0 = 0, last = 0, foot = null, near = false;
  function make() {
    const g = shape(), K = 3, n = g.n + K * 6, p = new Float32Array(n * 3), v = new Int8Array(n * 4), c = new Uint8Array(n * 4), k = new Uint8Array(n * 4); p.set(g.p); v.set(g.v); c.set(g.c); k.set(g.k); foot = [];
    for (let i = 0; i < K; i++) { const a = i / K * 2 * PI, b = (i + 1) / K * 2 * PI, A = [sin(a) * .04, cos(a) * .04], B = [sin(b) * .04, cos(b) * .04], q = [[A, 0], [B, 0], [B, 1], [A, 0], [B, 1], [A, 1]]; q.forEach(([w, up], j) => { const o = g.n + i * 6 + j; p[o * 3] = w[0]; p[o * 3 + 1] = -1.6; p[o * 3 + 2] = w[1]; v[o * 4] = sin(a) * 127; v[o * 4 + 2] = cos(a) * 127; c[o * 4] = c[o * 4 + 1] = c[o * 4 + 2] = 40; if (!up) foot.push(o); }); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new BA(p, 3)); geo.setAttribute('normal', new BA(v, 4, true)); geo.setAttribute('color', new BA(c, 4, true)); geo.setAttribute('aBal', new BA(k, 4, true)); geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, -45, 0), 78);
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
    mat.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = 'attribute vec4 aBal;\nvarying vec2 vBal;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvBal = aBal.xy;'); s.fragmentShader = 'uniform float uBalGlow;\nuniform vec3 uBalFill;\nvarying vec2 vBal;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * (vBal.y * uBalGlow * vec3(1.5, 1.35, 1.1) + uBalFill * .3);'); };
    mat.customProgramCacheKey = () => 'hwaseong-balloon-1'; mesh = new THREE.Mesh(geo, mat); mesh.name = 'hwaseong-balloon'; mesh.position.set(PAD[0], 0, PAD[1]); scene.add(mesh);
  }
  const closed = () => { const w = globalThis.__game?.weather; return (w?.rain || 0) > .15 || (w?.snow || 0) > .15; };
  function place(now) {
    const want = closed() ? 0 : altitude(Date.now() / 1000), dt = min(.1, (now - last) / 1000); last = now;
    alt = alt === null || Math.abs(want - alt) > 30 && !near ? want : alt + max(-SPEED * 1.6 * dt, min(SPEED * 1.6 * dt, want - alt));
    mesh.position.y = y0 + alt; const P = mesh.geometry.attributes.position; if (P.getY(foot[0]) !== -max(1.7, alt)) { for (const o of foot) P.setY(o, -max(1.7, alt)); P.clearUpdateRanges(); P.addUpdateRange(foot[0] * 3, (P.count - foot[0]) * 3); P.needsUpdate = true; }
    if (solid) { const open = alt < .02; rail.low = open ? -9 : FLOOR - .1; rail.top = open ? -8 : 1.5; solidsOf()?.move(solid, PAD[0], mesh.position.y, PAD[1], 0, 1); }
  }
  const frame = now => { raf = 0; if (dead || !mesh?.visible) return; place(now); raf = requestAnimationFrame(frame); };
  const leave = () => { if (solid) { solidsOf()?.remove(solid); solid = null; } };
  const free = () => { leave(); if (mesh) { mesh.removeFromParent(); mesh.geometry.dispose(); mesh.material.dispose(); mesh = null; alt = null; } };
  return {
    get mesh() { return mesh; }, get height() { return alt; },
    /** called twice a second with the player's place */
    tick(x, z, ready, lamp, glow) {
      const d = hypot(x - PAD[0], z - PAD[1]); if (d > SEEN + 300) { if (mesh) free(); return; } if (d > SEEN) { if (mesh) mesh.visible = false; return; }
      const y = padY(env.H); if (!Number.isFinite(y)) return; if (!mesh) make(); mesh.visible = true; y0 = y + .04; near = d < NEAR;
      if (near && !solid && solidsOf()) { const g = gondola(); rail = g.gate; solid = solidsOf().add(g.parts); } else if (!near && d > NEAR + 40) leave();
      U.uBalGlow.value = glow || 0; if (lamp) U.uBalFill.value.copy(lamp); raf ||= requestAnimationFrame(frame);
    },
    dispose() { dead = 1; cancelAnimationFrame(raf); free(); },
  };
}
