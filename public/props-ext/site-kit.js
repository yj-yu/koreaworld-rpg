// Shapes and lifetime for one hand built place outside Seoul (public/props-ext/gamcheon.js and its neighbours).
//   One mesh and one draw call for a place, plus its shadow. Parts put in `near` come last in the index and are left out from far away.
//   Colours are vertex colours. A second value per corner says how much the part glows at night (lamps, signs, string lights).
// Out of the main bundle. No imports, so node tests can build a place without a browser.
const lin = h => [h >> 16 & 255, h >> 8 & 255, h & 255].map(v => (v / 255) ** 2.2);
export const rnd = (a, b = 0) => { let h = (Math.imul(Math.round(a * 8), 374761393) + Math.imul(Math.round(b * 8), 668265263)) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
export const X = lon => (lon - 126.978) * 88237.38, Z = lat => (37.5665 - lat) * 110950;

// even steps along a line: [x, z, ux, uz, s]
export function walk(line, step) {
  const out = []; let next = 0, s0 = 0;
  for (let i = 1; i < line.length; i++) { const [a, b] = line[i - 1], dx = line[i][0] - a, dz = line[i][1] - b, L = Math.hypot(dx, dz) || 1; for (; next < s0 + L; next += step) { const t = (next - s0) / L; out.push([a + dx * t, b + dz * t, dx / L, dz / L, next]); } s0 += L; }
  return out;
}
export function shapes(ox = 0, oz = 0) {
  const lists = { far: part(), near: part() }; let o = lists.far, tx = 0, ty = 0, tz = 0, c = 1, s = 0, sc = 1, tone = 1;
  const stack = [], solids = [];
  function part() { return { P: [], N: [], C: [], I: [] }; }
  const W = (x, y, z) => [tx + (c * x + s * z) * sc - ox, ty + y * sc, tz + (-s * x + c * z) * sc - oz];
  const V = (p, n, col, g) => { const { P, N, C } = o, a = p[0], b = p[2]; P.push(tx + (c * a + s * b) * sc - ox, ty + p[1] * sc, tz + (c * b - s * a) * sc - oz); N.push(c * n[0] + s * n[2], n[1], c * n[2] - s * n[0]); C.push(col[0] * tone, col[1] * tone, col[2] * tone, g); return P.length / 3 - 1; };
  const cache = new Map(), rgb = h => typeof h === 'number' ? cache.get(h) || (cache.set(h, lin(h)), cache.get(h)) : h;
  const cross = (a, b, d) => { const u = b[0] - a[0], v = b[1] - a[1], w = b[2] - a[2], p = d[0] - a[0], q = d[1] - a[1], r = d[2] - a[2], x = v * r - w * q, y = w * p - u * r, z = u * q - v * p, l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; };
  const K = {
    lists, solids, ox, oz,
    get tris() { return (lists.far.I.length + lists.near.I.length) / 3; },
    near(f) { const was = o; o = lists.near; f(); o = was; },
    // local frame: +x right, +z forward after a turn of yaw about the vertical
    at(x, y, z, yaw, f, scale = 1) {
      stack.push([tx, ty, tz, c, s, sc]);
      const w = W(x, y, z), c2 = Math.cos(yaw), s2 = Math.sin(yaw), nc = c * c2 - s * s2, ns = s * c2 + c * s2;
      tx = w[0] + ox; ty = w[1]; tz = w[2] + oz; c = nc; s = ns; sc *= scale; f();
      [tx, ty, tz, c, s, sc] = stack.pop();
    },
    tone(v, f) { const was = tone; tone = v; f(); tone = was; },
    // corners counter clockwise seen from the outside
    quad(a, b, d, e, col, g = 0, n) { col = rgb(col); n ||= cross(a, b, d); const i = V(a, n, col, g); V(b, n, col, g); V(d, n, col, g); V(e, n, col, g); o.I.push(i, i + 1, i + 2, i, i + 2, i + 3); },
    tri(a, b, d, col, g = 0, n) { col = rgb(col); n ||= cross(a, b, d); const i = V(a, n, col, g); V(b, n, col, g); V(d, n, col, g); o.I.push(i, i + 1, i + 2); },
    // box on y0, w along x, d along z. top: size of the top against the bottom. faces: letters of the sides left out (b bottom, t top, n, s, e, w)
    box(x, y, z, w, h, d, col, { g = 0, top = 1, skip = 'b' } = {}) {
      const a = w / 2, e = d / 2, q = a * top, r = e * top, t = y + h, p = (i, j, k) => k ? [x + i * q, t, z + j * r] : [x + i * a, y, z + j * e];
      if (!skip.includes('s')) K.quad(p(-1, 1, 0), p(1, 1, 0), p(1, 1, 1), p(-1, 1, 1), col, g);
      if (!skip.includes('n')) K.quad(p(1, -1, 0), p(-1, -1, 0), p(-1, -1, 1), p(1, -1, 1), col, g);
      if (!skip.includes('e')) K.quad(p(1, 1, 0), p(1, -1, 0), p(1, -1, 1), p(1, 1, 1), col, g);
      if (!skip.includes('w')) K.quad(p(-1, -1, 0), p(-1, 1, 0), p(-1, 1, 1), p(-1, -1, 1), col, g);
      if (!skip.includes('t')) K.quad(p(-1, 1, 1), p(1, 1, 1), p(1, -1, 1), p(-1, -1, 1), col, g);
      if (!skip.includes('b')) K.quad(p(-1, -1, 0), p(1, -1, 0), p(1, 1, 0), p(-1, 1, 0), col, g);
    },
    // surface of revolution about y, profile [[radius, y], ...] upward, smooth round
    lathe(x, z, prof, col, { n = 8, g = 0, sx = 1, sz = 1, from = 0, cap = false } = {}) {
      const C2 = rgb(col);
      for (let k = 0; k + 1 < prof.length; k++) {
        const [r0, y0] = prof[k], [r1, y1] = prof[k + 1], L = Math.hypot(r1 - r0, y1 - y0) || 1, nr = (y1 - y0) / L, ny = (r0 - r1) / L;
        let a0 = -1, b0 = -1;
        for (let i = 0; i <= n; i++) {
          const a = from + i / n * Math.PI * 2, cx = Math.cos(a) * sx, cz = Math.sin(a) * sz, N = [Math.cos(a) * nr, ny, Math.sin(a) * nr];
          const p = V([x + cx * r0, y0, z + cz * r0], N, C2, g), q = V([x + cx * r1, y1, z + cz * r1], N, C2, g);
          if (i) { if (r0 > 1e-4) o.I.push(a0, b0, p); if (r1 > 1e-4) o.I.push(b0, q, p); }
          a0 = p; b0 = q;
        }
      }
      if (cap) { const [r, y] = prof.at(-1), m = V([x, y, z], [0, 1, 0], C2, g); let a0 = -1; for (let i = 0; i <= n; i++) { const a = from + i / n * Math.PI * 2, p = V([x + Math.cos(a) * r * sx, y, z + Math.sin(a) * r * sz], [0, 1, 0], C2, g); if (i) o.I.push(m, p, a0); a0 = p; } }
    },
    cyl(x, y, z, r, h, col, opt = {}) { K.lathe(x, z, [[r, y], [opt.r1 ?? r, y + h]], col, { cap: true, ...opt }); },
    ball(x, y, z, r, col, { n = 8, m = 4, sy = 1, sx = 1, sz = 1, g = 0, lo = 0 } = {}) {
      const p = []; for (let i = 0; i <= m; i++) { const a = -Math.PI / 2 + Math.PI * (lo + (1 - lo) * i / m); p.push([Math.max(0, Math.cos(a)) * r, y + Math.sin(a) * r * sy]); }
      const at = p, C2 = rgb(col), ids = [];
      for (let k = 0; k <= m; k++) { ids.push([]); for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, [q, yy] = at[k], N = [Math.cos(a) * q / sx, (yy - y) / (sy * sy), Math.sin(a) * q / sz], l = Math.hypot(...N) || 1; ids[k].push(V([x + Math.cos(a) * q * sx, yy, z + Math.sin(a) * q * sz], N.map(v => v / l), C2, g)); } }
      for (let k = 0; k < m; k++) for (let i = 0; i < n; i++) { const [a, b, d, e] = [ids[k][i], ids[k][i + 1], ids[k + 1][i + 1], ids[k + 1][i]]; if (at[k][0] > 1e-4) o.I.push(a, d, b); if (at[k + 1][0] > 1e-4) o.I.push(a, e, d); }
    },
    // round bar along points, r a number or r(t)
    tube(pts, r, col, { n = 5, g = 0 } = {}) {
      const C2 = rgb(col), rings = [], R = typeof r === 'function' ? r : () => r; let side = null;
      const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); }, X3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
      pts.forEach((p, i) => {
        const t = unit(sub(pts[Math.min(pts.length - 1, i + 1)], pts[Math.max(0, i - 1)]));
        if (side) { const k = side[0] * t[0] + side[1] * t[1] + side[2] * t[2]; side = unit(side.map((v, j) => v - k * t[j])); } else side = unit(X3(t, Math.abs(t[1]) > .9 ? [1, 0, 0] : [0, 1, 0]));
        const up = X3(t, side), q = R(i / (pts.length - 1)), ring = [];
        for (let j = 0; j <= n; j++) { const a = j / n * Math.PI * 2, N = side.map((v, k) => v * Math.cos(a) + up[k] * Math.sin(a)); ring.push(V(p.map((v, k) => v + N[k] * q), N, C2, g)); }
        rings.push(ring);
      });
      for (let i = 0; i + 1 < rings.length; i++) for (let j = 0; j < n; j++) { const a = rings[i][j], b = rings[i][j + 1], d = rings[i + 1][j + 1], e = rings[i + 1][j]; o.I.push(a, b, d, a, d, e); }
    },
    // rough boulder: a squashed ball with uneven corners
    rock(x, y, z, r, col, { h = .7, n = 7, m = 4, seed = 0 } = {}) {
      const C2 = rgb(col), G = (i, k) => { const a = (i % n) / n * Math.PI * 2, e = -.35 + 1.92 * k / m, q = r * (.72 + .5 * rnd(i % n + seed * 3.1, k + seed)) * (k === m ? .0 : 1); return [x + Math.cos(a) * Math.cos(e) * q, y + Math.sin(e) * r * h * (.85 + .3 * rnd(k + seed, i % n * (k < m))), z + Math.sin(a) * Math.cos(e) * q]; };
      for (let k = 0; k < m; k++) for (let i = 0; i < n; i++) { const v = .78 + .34 * rnd(i + seed * 5.3, k * 2.7 + seed), q = C2.map(w => w * v), a = G(i, k), b = G(i + 1, k), d = G(i + 1, k + 1), e = G(i, k + 1); K.tri(a, d, b, q); if (k < m - 1) K.tri(a, e, d, q); }
    },
    // solid outline for walking, corners in the local frame, y the top in the local frame
    solid(pts, y, walk = false) { const Q = pts.map(([x, z]) => { const w = W(x, 0, z); return [w[0] + ox, w[2] + oz]; }), xs = Q.map(p => p[0]), zs = Q.map(p => p[1]); solids.push({ pts: new Float32Array(Q.flat()), x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs), top: ty + y * sc, ...(walk && { walkableRoof: true }) }); },
    // a flight along a ground line (world metres), never sinking on the way up. riser: one colour or a list, side: walls [height, colour].
    //   wide: rests on the highest ground across its width, where the slope runs sideways too. walk: the feet stand on the treads
    //   Returns at(t) = [x, y, z, ux, uz], t 0 at the foot, 1 at the top
    stairs(ground, line, { w = 1.4, n = 0, tread = [0xa9a59b, 0xb3aea3], riser = 0x918d84, rail = 0, side = null, y0 = null, y1 = null, lift = .06, wide = false, walk: treads = false } = {}) {
      const pts = walk(line, .5), Y = pts.map(p => Math.max(...(wide ? [0, -.5, .5] : [0]).map(q => ground(p[0] + p[3] * q * w, p[1] - p[2] * q * w)))); if ((y1 ?? Y.at(-1)) < (y0 ?? Y[0])) { pts.reverse(); Y.reverse(); for (const p of pts) { p[2] *= -1; p[3] *= -1; } }
      for (let i = 1; i < Y.length; i++) Y[i] = Math.max(Y[i], Y[i - 1]);
      const m = pts.length, len = m * .5, rise = Y[m - 1] - Y[0], N = n || Math.max(6, Math.round(rise / .17)), d = len / N;
      const at = t => { const q = Math.min(m - 1.001, t * (m - 1)), j = Math.floor(q), f = q - j, p = pts[j]; return [p[0] + p[2] * f * .5, Y[j] + (Y[j + 1] - Y[j]) * f + lift, p[1] + p[3] * f * .5, p[2], p[3]]; };
      for (let k = 0; k < N; k++) {
        const [x, a, z, ux, uz] = at(k / N), h = at((k + 1) / N)[1] - a, e = d * 1.1;
        K.at(x, a, z, Math.atan2(ux, uz), () => {
          K.quad([-w / 2, h, e], [w / 2, h, e], [w / 2, h, 0], [-w / 2, h, 0], tread[k % 3 ? 0 : 1]);
          K.quad([w / 2, -.3, 0], [-w / 2, -.3, 0], [-w / 2, h, 0], [w / 2, h, 0], Array.isArray(riser) ? riser[(k >> 1) % riser.length] : riser);
          if (treads) K.solid([[-w / 2, 0], [w / 2, 0], [w / 2, e], [-w / 2, e]], h, true);
          const [sh, sc] = side || [0, 0x9b978d];
          for (const s of [-1, 1]) {
            const u = s * w / 2, v = s * (w / 2 + .22), f = (A, B, C2, D) => s > 0 ? K.quad(A, B, C2, D, sc) : K.quad(B, A, D, C2, sc);
            f([sh ? v : u, -.7, e], [sh ? v : u, -.7, 0], [sh ? v : u, h + sh, 0], [sh ? v : u, h + sh, e]);
            if (sh) { f([u, h, 0], [u, h, e], [u, h + sh, e], [u, h + sh, 0]); f([u, h + sh, e], [v, h + sh, e], [v, h + sh, 0], [u, h + sh, 0]); }
          }
        });
      }
      if (rail) { const P = []; for (let q = 0; q <= 10; q++) { const [x, y, z, ux, uz] = at(q / 10), a = x - uz * (w / 2 - .06), b = z + ux * (w / 2 - .06); P.push([a, y + 1, b]); K.box(a, y - .1, b, .05, 1.1, .05, rail); } K.tube(P, .03, rail, { n: 4 }); }
      return at;
    },
    block(x, z, w, d, y) { K.solid([[x - w / 2, z - d / 2], [x + w / 2, z - d / 2], [x + w / 2, z + d / 2], [x - w / 2, z + d / 2]], y); },
  };
  return K;
}

export function buildAll(site, K, ctx) { for (const _ of site.build(K, ctx)); return K; }

export function toGeometry(THREE, K) {
  const { far, near } = K.lists, n = far.P.length / 3, nv = n + near.P.length / 3, geo = new THREE.BufferGeometry();
  const P = new Float32Array(nv * 3), N = new Int8Array(nv * 4), C = new Uint16Array(nv * 4), I = nv < 65536 ? new Uint16Array(far.I.length + near.I.length) : new Uint32Array(far.I.length + near.I.length);
  let at = 0; for (const L of [far, near]) { P.set(L.P, at * 3); for (let i = 0; i < L.P.length / 3; i++) for (let k = 0; k < 4; k++) { if (k < 3) N[(at + i) * 4 + k] = Math.round(L.N[i * 3 + k] * 127); C[(at + i) * 4 + k] = Math.round(Math.max(0, Math.min(1, L.C[i * 4 + k])) * 65535); } at += L.P.length / 3; }
  I.set(far.I); for (let i = 0; i < near.I.length; i++) I[far.I.length + i] = near.I[i] + n;
  geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); geo.setAttribute('aCol', new THREE.BufferAttribute(C, 4, true));
  geo.setIndex(new THREE.BufferAttribute(I, 1)); geo.computeBoundingSphere(); geo.userData.far = far.I.length;
  return geo;
}

const uNight = { value: 0 };
let mat = null;
export function siteMaterial(THREE) {
  if (mat) return mat;
  mat = new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide ?? 2 });
  mat.onBeforeCompile = sh => {
    sh.uniforms.uSiteNight = uNight;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aCol; varying vec4 vSite; varying vec3 vSiteP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSite = aCol; vSiteP = (modelMatrix * vec4(position, 1.)).xyz;');
    // weathering: soft patches and fine grain, in metres, fading with distance
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
uniform float uSiteNight; varying vec4 vSite; varying vec3 vSiteP;
float siteH(vec3 p) { p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float siteN(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(mix(siteH(i), siteH(i + vec3(1,0,0)), f.x), mix(siteH(i + vec3(0,1,0)), siteH(i + vec3(1,1,0)), f.x), f.y), mix(mix(siteH(i + vec3(0,0,1)), siteH(i + vec3(1,0,1)), f.x), mix(siteH(i + vec3(0,1,1)), siteH(i + vec3(1,1,1)), f.x), f.y), f.z); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
float siteD = length(vViewPosition); vec3 siteP = mod(vSiteP, 512.);
diffuseColor.rgb *= vSite.rgb * (.86 + .22 * siteN(siteP * 1.3) + .12 * (siteN(siteP * 14.) - .5) * smoothstep(60., 8., siteD));`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vSite.rgb * vSite.a * uSiteNight * 1.5;');
  };
  mat.customProgramCacheKey = () => 'busan-site-v1';
  return mat;
}
export function nightNow(g) {
  const h = +g?.hour >= 0 ? +g.hour % 24 : +g?.clockH?.(), dk = +g?.env?.dark, glow = g?.streamer?.mats?.shop?.emissiveIntensity ?? 0;
  return Math.max(Math.min(1, Math.max(0, (glow - .2) / .6)), Number.isFinite(dk) ? Math.min(1, dk) : 0, Number.isFinite(h) ? (h >= 18 || h < 6.5 ? 1 : 0) : 0);
}

// One place: built when the player comes within `show` metres and its ground is there, given back after leaving.
//   site = { id, x, z, show, near, probes: [[x, z], ...], *build(K, ctx) }, ctx = { ground, streamer, THREE }. after(mesh, THREE, material, K) may add moving parts as children
export function createSite(scene, site) {
  const G = () => globalThis.__game; let mesh = null, listed = [], sums = null, job = 0, dead = false, away = 0, wait = 0, tries = 0;
  let owner = null, building = false;
  const drop = () => {
    if (!mesh) return;
    mesh.removeFromParent();
    for (const m of mesh.children) { m.geometry.dispose(); m.dispose?.(); }
    mesh.geometry.dispose();
    mesh = null;
    if (listed.length) owner?.removeExtra?.(listed);
    owner = null;
    listed = [];
  };
  function cancel() {
    job++;
    building = false;
    sums = null;
    wait = 0;
  }
  const api = {
    get mesh() { return mesh; }, stats: null,
    update() {
      const g = G(), p = g?.st?.pos, sr = g?.streamer; if (dead || !p || !sr || !g.heightAt) return;
      const cam = g.camera?.position || p, d = Math.min(Math.hypot(p.x - site.x, p.z - site.z), Math.hypot(cam.x - site.x, cam.z - site.z));
      if (d > site.show) {
        if (building) cancel();
        if (mesh) {
          mesh.visible = false;
          if (++away > 60) { drop(); sums = null; }
        }
        return;
      }
      away = 0; const now = performance.now();
      if (now > wait) {
        wait = now + 2000;
        const ctx = { ground: g.heightAt, streamer: sr, THREE: g.THREE, hero: id => g.landmarks?.entries?.find(e => e.id === id)?.y }, q = site.probes.map(([x, z]) => g.heightAt(x, z)), extra = site.sign?.(ctx) ?? 0;
        // rebuild when finer ground or more houses arrived
        if (q.every(Number.isFinite) && (!sums || extra !== sums.extra || q.some((y, i) => Math.abs(y - sums.q[i]) > .25))) {
          if (site.ready && !site.ready(ctx) && ++tries < 30) return;
          building = true; sums = { q, extra };
          const K = shapes(site.x, site.z), run = site.build(K, ctx), id = ++job; let ms = 0;
          const done = () => {
            const t0 = performance.now(); drop();
            mesh = new g.THREE.Mesh(toGeometry(g.THREE, K), siteMaterial(g.THREE)); mesh.name = 'site-' + site.id; mesh.position.set(site.x, 0, site.z); mesh.castShadow = mesh.receiveShadow = true; site.shadow === false && (mesh.castShadow = false); site.after?.(mesh, g.THREE, siteMaterial(g.THREE), K); scene.add(mesh);
            listed = K.solids; owner = sr.collider; owner?.addExtra?.(listed); api.stats = { tris: K.tris, far: K.lists.far.I.length / 3, ms: ms + performance.now() - t0 };
          };
          // a section at a time, so no frame waits for the whole place
          const step = () => {
            if (dead || id !== job) return;
            const current = G(), p = current?.st?.pos, c = current?.camera?.position || p;
            if (!p || current.streamer !== sr ||
                (Math.hypot(p.x - site.x, p.z - site.z) > site.show &&
                 Math.hypot(c.x - site.x, c.z - site.z) > site.show)) return cancel();
            const t0 = performance.now();
            try {
              const r = run.next();
              ms += performance.now() - t0;
              if (!r.done) return setTimeout(step, 4);
              building = false;
              done();
            } catch (e) {
              console.warn('[site ' + site.id + ']', e?.message || e);
              cancel();
              wait = performance.now() + 60000;
            }
          };
          step();
        }
      }
      if (mesh) { mesh.visible = true; const f = mesh.geometry.userData.far, all = mesh.geometry.index.count; mesh.geometry.setDrawRange(0, d < site.near ? all : f || all); uNight.value = nightNow(g); }
    },
    dispose() { dead = true; drop(); },
  };
  return api;
}
