// The page behind preview.mjs: a test world of plain sloping ground, six sites on one sheet, a person of 1.7 m beside each.
import { sculpt } from '/public/nature/kit.js';
import { frame, lowest, downhill } from '/public/heritage-kr/place.js';
import { KINDS } from '/public/heritage-kr/kinds.js';

export const testWorld = slope => ({
  H: (x, z) => 20 - z * slope + Math.sin(x / 9) * slope * 3, cover: () => 1, free: () => true, road: () => null, bare: true, winter: true, low: false,
});

/** Builds one site and returns its two sculptures, the crowns it asked for and the solids. */
export async function siteOf(kind, env, x, z, seed, o) {
  const out = { far: sculpt(), near: sculpt(), words: [], solids: [], crowns: [], text(...a) { this.words.push(a); }, solid(...a) { this.solids.push(a); }, path() {}, crown(...a) { this.crowns.push(a); }, leave() {} };
  if (kind === 'trees') {
    const m = await import('/public/heritage-kr/trees/index.js');
    for (const _ of m.build(m.sample(x, z, seed, o), env, out));
    return out;
  }
  const m = await KINDS[kind].load(), size = m.foot?.({ n: o.n, seed, name: o.name }) || [2, 2], yaw = downhill(env, x, z);
  const at = frame(env, x, z, yaw, lowest(env, x, z, ...size, yaw));
  for (const _ of m.make({ far: out.far, near: out.near, out, at, env, seed, name: o.name, n: o.n, rank: '보물' }));
  return out;
}

const mesh = (T, g) => {
  const b = new T.BufferGeometry(), c = new Float32Array(g.n * 3);
  for (let i = 0; i < g.n; i++) for (let j = 0; j < 3; j++) c[i * 3 + j] = g.c[i * 4 + j] / 255;
  b.setAttribute('position', new T.BufferAttribute(g.p, 3)); b.setAttribute('normal', new T.BufferAttribute(Float32Array.from({ length: g.n * 3 }, (_, i) => g.v[(i / 3 | 0) * 4 + i % 3] / 127), 3)); b.setAttribute('color', new T.BufferAttribute(c, 3));
  const m = new T.Mesh(b, new T.MeshLambertMaterial({ vertexColors: true })); m.castShadow = m.receiveShadow = true; return m;
};

// Letters are drawn as a pale strip: only their place and width matter here.
const words = (T, list) => list.map(([t, x, z, nx, nz, hw, y, h]) => { const m = new T.Mesh(new T.PlaneGeometry(hw * 2, h), new T.MeshBasicMaterial({ color: 0xe8ddb8 })); m.position.set(x + nx * .004, y + h / 2, z + nz * .004); m.rotation.y = Math.atan2(nx, nz); return m; });

const crowns = (T, list) => list.map(([pool, x, y, z, h, w]) => { const m = new T.Mesh(pool === 'pine' ? new T.ConeGeometry(.3 * w, .6, 9) : new T.IcosahedronGeometry(.36 * w, 1), new T.MeshLambertMaterial({ color: pool === 'pine' ? 0x3d5a34 : 0x6f7f45, transparent: true, opacity: .35 })); m.scale.setScalar(h); m.position.set(x, y + h * .66, z); return m; });

export async function studio(T, canvas, job) {
  const g = new T.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true }), env = testWorld(job.slope), counts = [], W = 560, H = 525;
  g.shadowMap.enabled = true; g.toneMapping = T.ACESFilmicToneMapping; g.setScissorTest(true);
  for (const [i, seed] of job.seeds.slice(0, 6).entries()) {
    const s = new T.Scene(), x = 30 * i, z = 12, o = await siteOf(job.kind, env, x, z, seed, job); s.background = new T.Color(job.night ? 0x0b1020 : 0xb9cfe2);
    counts.push([o.far.tris, o.near.tris]);
    const all = new T.Group(); for (const q of [o.far.done(), o.near.done()]) if (q.n) all.add(mesh(T, q)); for (const m of [...words(T, o.words), ...crowns(T, o.crowns)]) all.add(m); s.add(all);
    const P = [], F = []; for (let a = 0; a <= 40; a++) for (let b = 0; b <= 40; b++) { const u = x - 40 + a * 2, v = z - 40 + b * 2; P.push(u, env.H(u, v), v); if (a < 40 && b < 40) { const k = a * 41 + b; F.push(k, k + 1, k + 41, k + 1, k + 42, k + 41); } }
    const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(P, 3)); G.setIndex(F); G.computeVertexNormals();
    const ground = new T.Mesh(G, new T.MeshLambertMaterial({ color: 0x8d8a68 })); ground.receiveShadow = true; s.add(ground);
    const box = new T.Box3().setFromObject(all), C = box.getCenter(new T.Vector3()), q = box.getSize(new T.Vector3()), L = Math.max(q.x, q.y * 1.15, q.z, 1.5);
    const man = new T.Mesh(new T.CapsuleGeometry(.24, 1.2, 4, 8), new T.MeshLambertMaterial({ color: 0xd04020 })); man.position.set(box.max.x + .5, env.H(box.max.x + .5, C.z + q.z / 3) + .84, C.z + q.z / 3); s.add(man);
    s.add(new T.HemisphereLight(0xdfeaff, 0x8a8478, job.night ? .3 : 1.6)); const sun = new T.DirectionalLight(0xfff1dc, job.night ? .15 : 3); sun.position.set(C.x - L * 1.1, C.y + L * 1.6, C.z + L * 1.3); sun.target.position.copy(C); s.add(sun.target);
    sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = .03; Object.assign(sun.shadow.camera, { left: -L * 1.4, right: L * 1.4, top: L * 1.4, bottom: -L * 1.4, far: L * 6 }); s.add(sun);
    const cam = new T.PerspectiveCamera(38, W / H, .05, 500), k = job.close ? .95 : 1.55, a = [.5, -.6, .15, 2.6, -.25, .9][i];
    cam.position.set(C.x + Math.sin(a) * L * k, Math.max(env.H(C.x + Math.sin(a) * L * k, C.z + Math.cos(a) * L * k) + .5, C.y + L * [.25, .3, -.1, .35, .6, .12][i]), C.z + Math.cos(a) * L * k); cam.lookAt(C);
    const px = i % 3 * W, py = (1 - (i / 3 | 0)) * H; g.setViewport(px, py, W, H); g.setScissor(px, py, W, H); g.render(s, cam);
  }
  return counts;
}
