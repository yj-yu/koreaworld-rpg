// Jungbu and Bangsan markets: the picture sheet (markets/jungbu/, drawn by scripts/markets/jungbu-*.py), one material, and a builder of simple shapes.
// Everything of both markets is one mesh: sections of the lanes are built once, kept as packed arrays, and the ones near the player are copied into it.
import { W, H, SPOT, EDGE } from './jungbu/spots.js';
const { sin, cos, PI, min, max, round, hypot } = Math, TAU = PI * 2;

/** sheet(K, ready): the texture, a grey texel until the worker has packed the picture */
export function sheet(K, ready) {
  const { THREE } = K, gl = K.G().renderer.getContext(), s3 = gl.getExtension('WEBGL_compressed_texture_s3tc'), etc = !s3 && gl.getExtension('WEBGL_compressed_texture_etc'), kind = s3 ? 'bc1' : etc ? 'etc1' : '', url = new URL('./jungbu/sheet.webp', import.meta.url).href;
  let dead = false, w = null, tex = null; const done = t => { if (dead) return t.dispose(); t.name = 'jungbu-sheet'; t.anisotropy = 8; t.needsUpdate = true; tex = t; ready(t); };
  const plain = async (half) => { const { read, smaller } = await import('./jungbu-pack.js'), a = await read(url); let d = a.data, x = a.width, y = a.height; if (half) { d = smaller(d, x, y); x >>= 1; y >>= 1; } const t = new THREE.DataTexture(d, x, y, THREE.RGBAFormat); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; done(t); };
  const packed = L => { const t = new THREE.Texture(); t.isCompressedTexture = true; t.image = { width: L[0].width, height: L[0].height }; t.mipmaps = L; t.format = kind === 'bc1' ? 33776 : 37492; t.type = 1009; t.flipY = false; t.generateMipmaps = false; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; done(t); };
  const fail = () => { w?.terminate(); w = null; if (!dead && !tex) plain(true).catch(e => console.warn('Jungbu sheet', e)); };
  if (!kind) fail(); else try { w = new Worker(new URL('./jungbu-pack.js', import.meta.url), { type: 'module' }); w.onmessage = e => { if (e.data.levels && !dead) packed(e.data.levels); else if (!dead) return fail(); w?.terminate(); w = null; }; w.onerror = fail; w.postMessage({ url, kind }); } catch { fail(); }
  return { get tex() { return tex; }, dispose() { dead = true; w?.terminate(); w = null; tex?.dispose(); tex = null; } };
}

// ---- how a face is lit, kept in the last byte of its colour
export const PIC = 1, LAMP = 2, SIGN = 4, WARM = 8, ROOM = 16, CARDB = 32; // picture; bulb; board lit from inside at night; goods under bulbs; lit room behind a front; card, plain behind
/** U.night: 0 to 1, U.on: 1 while the market is open */
export function paint(THREE, U) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .72, metalness: 0, envMapIntensity: .6, side: THREE.DoubleSide });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uSheet: U.sheet, uNight: U.night, uOn: U.on, uHas: U.has });
    s.vertexShader = 'attribute vec2 aUv;varying vec2 vJb;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvJb=aUv;');
    s.fragmentShader = 'uniform sampler2D uSheet;uniform float uNight,uOn,uHas;varying vec2 vJb;\n' + s.fragmentShader
      .replace('#include <color_fragment>', `float jf=floor(vColor.a*255.+.5);bool jPic=mod(jf,2.)>.5,jLamp=mod(floor(jf/2.),2.)>.5,jSign=mod(floor(jf/4.),2.)>.5,jWarm=mod(floor(jf/8.),2.)>.5,jRoom=mod(floor(jf/16.),2.)>.5,jCard=mod(floor(jf/32.),2.)>.5&&!gl_FrontFacing;
        vec3 jc=pow(vColor.rgb,vec3(2.2));if(jCard)jc=vec3(.42,.31,.19);else if(jPic)jc*=mix(vec3(.2),pow(texture2D(uSheet,vJb).rgb,vec3(2.2)),uHas);diffuseColor=vec4(jc,1.);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        if(jLamp)totalEmissiveRadiance+=jc*uOn*(1.6+3.*uNight);if(jSign)totalEmissiveRadiance+=jc*uOn*.75*uNight;
        if(jWarm)totalEmissiveRadiance+=jc*vec3(1.,.93,.80)*uOn*(.46+.16*uNight);if(jRoom)totalEmissiveRadiance+=jc*vec3(1.,.95,.86)*uOn*(.68+.06*uNight);`);
  };
  m.customProgramCacheKey = () => 'jungbu-3'; return m;
}

export const rgb = h => { const v = parseInt(h.slice(1), 16); return [v >> 16 & 255, v >> 8 & 255, v & 255]; };
const C = new Map(), col = h => { let c = C.get(h); if (!c) C.set(h, c = rgb(h)); return c; };
/** part of a picture as [u0, v0, u1, v1], v from its lower edge; shares a, b, c, d of it from the lower left */
export const pic = (n, a = 0, b = 0, c = 1, d = 1) => { const q = SPOT[n]; if (!q) throw new Error('no picture ' + n); const e = .5, X = q[0] + e, Y = q[1] + q[3] - e, w = q[2] - 2 * e, h = q[3] - 2 * e; return [(X + w * a) / W, (Y - h * b) / H, (X + w * c) / W, (Y - h * d) / H]; };
export const ratio = n => SPOT[n][2] / SPOT[n][3];

export function builder() {
  let V = [], K = [], T = [], I = { open: [], both: [], shut: [] }, I0 = I.both, o = [0, 0, 0], cs = 1, sn = 0, n = 0;
  const vert = (x, y, z, c, f, u, v) => { V.push(o[0] + cs * x + sn * z, o[1] + y, o[2] - sn * x + cs * z); K.push(c[0], c[1], c[2], f); T.push(u, v); return n++; };
  const B = {
    at(x, y, z, yaw = 0) { o = [x, y, z]; cs = cos(yaw); sn = sin(yaw); return B; },
    to: (x, y, z) => [o[0] + cs * x + sn * z, o[1] + y, o[2] - sn * x + cs * z],
    part(k) { I0 = I[k]; return B; },
    get size() { return n; },
    /** four corners, counter-clockwise as seen, from the lower left */
    quad(a, b, c, d, hex, uv = null, light = 0) {
      const k = col(hex), f = light | (uv ? PIC : 0), u = uv || [0, 0, 0, 0], q = vert(...a, k, f, u[0], u[1]); vert(...b, k, f, u[2], u[1]); vert(...c, k, f, u[2], u[3]); vert(...d, k, f, u[0], u[3]); I0.push(q, q + 1, q + 2, q, q + 2, q + 3); return B;
    },
    /** four corners whose place in the picture uv(p) tells */
    quadUv(a, b, c, d, uv, light = 0) { const q = n; for (const p of [a, b, c, d]) vert(...p, col('#ffffff'), light | PIC, ...uv(p)); I0.push(q, q + 1, q + 2, q, q + 2, q + 3); return B; },
    /** upright, facing out, the middle of its lower edge at x, y, z; lean: how far the upper edge stands back */
    face: (x, y, z, w, h, hex = '#ffffff', uv, light, lean = 0) => B.quad([x - w / 2, y, z], [x + w / 2, y, z], [x + w / 2, y + h, z - lean], [x - w / 2, y + h, z - lean], hex, uv, light),
    /** facing along the wall, both sides alike */
    side(x, y, z, w, h, hex = '#ffffff', uv, light, t = .06) { for (const s of [1, -1]) B.quad([x + s * t / 2, y, z + s * w / 2], [x + s * t / 2, y, z - s * w / 2], [x + s * t / 2, y + h, z - s * w / 2], [x + s * t / 2, y + h, z + s * w / 2], hex, uv, light); return B; },
    /** lying, seen from above; y1: height of the far edge (towards the wall) */
    flat: (x, y, z, w, d, hex = '#ffffff', uv, light, y1 = y) => B.quad([x - w / 2, y, z + d / 2], [x + w / 2, y, z + d / 2], [x + w / 2, y1, z - d / 2], [x - w / 2, y1, z - d / 2], hex, uv, light),
    /** box on its foot, sharing its corners where a side has no picture. front, top: pictures; sides: which are drawn, f l r t b u */
    box(x, y, z, w, h, d, hex, { front, top, sides = 'flrt', light = 0, topHex } = {}) {
      const X = [x - w / 2, x + w / 2], Y = [y, y + h], Z = [z - d / 2, z + d / 2]; let q = -1; const c = (i, j, k) => { if (q < 0) { q = n; const e = col(hex); for (let a = 0; a < 8; a++) vert(X[a & 1], Y[a >> 1 & 1], Z[a >> 2], e, light, 0, 0); } return q + i + j * 2 + k * 4; }, Q = (a, b, e, f) => I0.push(a, b, e, a, e, f);
      for (const s of sides) {
        if (s === 'f' && front) B.quad([X[0], Y[0], Z[1]], [X[1], Y[0], Z[1]], [X[1], Y[1], Z[1]], [X[0], Y[1], Z[1]], '#ffffff', front, light); else if (s === 'b' && front) B.quad([X[1], Y[0], Z[0]], [X[0], Y[0], Z[0]], [X[0], Y[1], Z[0]], [X[1], Y[1], Z[0]], '#ffffff', front, light);
        else if (s === 't' && (top || topHex)) B.quad([X[0], Y[1], Z[1]], [X[1], Y[1], Z[1]], [X[1], Y[1], Z[0]], [X[0], Y[1], Z[0]], topHex || '#ffffff', top, light);
        else if (s === 'f') Q(c(0, 0, 1), c(1, 0, 1), c(1, 1, 1), c(0, 1, 1)); else if (s === 'b') Q(c(1, 0, 0), c(0, 0, 0), c(0, 1, 0), c(1, 1, 0)); else if (s === 'l') Q(c(0, 0, 0), c(0, 0, 1), c(0, 1, 1), c(0, 1, 0)); else if (s === 'r') Q(c(1, 0, 1), c(1, 0, 0), c(1, 1, 0), c(1, 1, 1)); else if (s === 't') Q(c(0, 1, 1), c(1, 1, 1), c(1, 1, 0), c(0, 1, 0)); else Q(c(0, 0, 0), c(1, 0, 0), c(1, 0, 1), c(0, 0, 1));
      }
      return B;
    },
    /** round thing standing (or lying, along: 'x' | 'z') with m sides; skin: a picture wound round it once or `turns` times; cap: colour of its end */
    rod(x, y, z, r, l, m, hex, { r1 = r, skin = null, turns = 1, cap = null, core = null, along = 'y', light = 0 } = {}) {
      const P = (a, k, q) => { const t = k / m * TAU, u = cos(t) * q, v = sin(t) * q; return along === 'y' ? [x + u, y + a * l, z + v] : along === 'x' ? [x - l / 2 + a * l, y + v, z + u] : [x + u, y + v, z - l / 2 + a * l]; }, c = col(hex), f = light | (skin ? PIC : 0), q = n;
      for (let k = 0; k <= m; k++) { const e = skin ? (k * turns / m) % 1.0001 : 0; for (const a of [0, 1]) { const p = P(a, k, a ? r1 : r); vert(...p, c, f, skin ? skin[0] + (skin[2] - skin[0]) * e : 0, skin ? skin[1] + (skin[3] - skin[1]) * a : 0); } if (k < m) { const i = q + k * 2; I0.push(i, i + 1, i + 3, i, i + 3, i + 2); } }
      if (cap) for (const a of along === 'y' ? [1] : [0, 1]) { const w = n, e = col(cap); for (let k = 0; k < m; k++) vert(...P(a, k, a ? r1 : r), e, light, 0, 0); for (let k = 2; k < m; k++) I0.push(w, w + k - 1, w + k); if (core) { const w2 = n, g = col(core); for (let k = 0; k < 6; k++) { const t = k / 6 * m, p = P(a, t, r * .32); if (along === 'y') p[1] += .004; else p[along === 'x' ? 0 : 2] += a ? .006 : -.006; vert(...p, g, light, 0, 0); } for (let k = 2; k < 6; k++) I0.push(w2, w2 + k - 1, w2 + k); } }
      return B;
    },
    /** thin straight thing between two points, a flat band of width w facing out */
    line(a, b, w, hex, light = 0) { const dx = b[0] - a[0], dy = b[1] - a[1], l = hypot(dx, dy) || 1, u = -dy / l * w / 2, v = dx / l * w / 2; return B.quad([a[0] - u, a[1] - v, a[2]], [b[0] - u, b[1] - v, b[2]], [b[0] + u, b[1] + v, b[2]], [a[0] + u, a[1] + v, a[2]], hex, null, light); },
    /** a heap: p x p points with real height over w x d, its foot at y (y1 at the far edge), h high; f(i, j): unevenness 0 to 1 */
    heap(x, y, z, w, d, h, uv, { p = 5, y1 = y, light = WARM, hex = '#ffffff', round: rd = 1, f = null } = {}) {
      const q = n, e = col(hex); for (let j = 0; j < p; j++) for (let i = 0; i < p; i++) { const a = i / (p - 1) * 2 - 1, b = j / (p - 1) * 2 - 1, r = min(1, rd ? hypot(a, b) : max(Math.abs(a), Math.abs(b))), k = rd ? max(Math.abs(a), Math.abs(b)) / (hypot(a, b) || 1) : 1; vert(x + a * k * w / 2, y + (y1 - y) * (1 - (b + 1) / 2) + h * (1 - r * r) * (f ? .7 + .6 * f(i, j) : 1), z + b * k * d / 2, e, light | PIC, uv[0] + (uv[2] - uv[0]) * (a + 1) / 2, uv[3] + (uv[1] - uv[3]) * (b + 1) / 2); }
      for (let j = 0; j < p - 1; j++) for (let i = 0; i < p - 1; i++) { const a = q + j * p + i; I0.push(a, a + p, a + p + 1, a, a + p + 1, a + 1); } return B;
    },
    /** a fish cut out along its outline. a: head, b: tail (both in this frame), up: direction of its back, high: its height */
    fish(name, a, b, up, high, hex = '#ffffff', light = WARM) {
      const L = EDGE[name], u = pic(name), q = n, e = col(hex); L.forEach(([t, lo, hi], i) => { for (const s of [lo, hi]) { const w = (s - .5) * high; vert(a[0] + (b[0] - a[0]) * t + up[0] * w, a[1] + (b[1] - a[1]) * t + up[1] * w, a[2] + (b[2] - a[2]) * t + up[2] * w, e, light | PIC, u[0] + (u[2] - u[0]) * t, u[1] + (u[3] - u[1]) * s); } if (i) { const k = q + i * 2; I0.push(k - 2, k, k + 1, k - 2, k + 1, k - 1); } }); return B;
    },
    /** a white LED lamp with a flat round head, on its cord from `top` */
    bulb(x, y, z, top, r = .042, far = false) { const e = col('#f6f9ff'), q = n, m = far ? 4 : 9, L = far ? [[0, 1.2]] : [[-1.3, .95], [-.9, 1.22], [.9, 1.12], [1.7, .5]]; vert(x, y - r * 1.42, z, e, LAMP, 0, 0); for (const [h, w] of L) for (let k = 0; k < m; k++) vert(x + Math.cos(k / m * TAU) * w * r, y + h * r, z + Math.sin(k / m * TAU) * w * r, e, LAMP, 0, 0); for (let k = 0; k < m; k++) { const a = 1 + k, b = 1 + (k + 1) % m; I0.push(q, q + b, q + a); for (let l = 1; l < L.length; l++) { const u = (l - 1) * m, v = l * m; I0.push(q + a + u, q + b + u, q + b + v, q + a + u, q + b + v, q + a + v); } } return B.box(x, y + r * 1.65, z, .034, .06, .034, '#d9dcdd', { sides: 'flrb' }).line([x, y + r, z], [x, top, z], .01, '#2a2724'); },
    /** what was built, packed: places in steps of the shared frame F = { x, y, z, sx, sy, sz } */
    done(F) {
      const P = new Int16Array(n * 4), D = new Uint8Array(K), U = new Uint16Array(n * 2); for (let i = 0; i < n; i++) { P[i * 4] = round((V[i * 3] - F.x) / F.sx); P[i * 4 + 1] = round((V[i * 3 + 1] - F.y) / F.sy); P[i * 4 + 2] = round((V[i * 3 + 2] - F.z) / F.sz); U[i * 2] = round(T[i * 2] * 65535); U[i * 2 + 1] = round(T[i * 2 + 1] * 65535); }
      const out = { n, P, D, U, I: { open: new Uint16Array(I.open), both: new Uint16Array(I.both), shut: new Uint16Array(I.shut) } }; V = []; K = []; T = []; I = { open: [], both: [], shut: [] }; I0 = I.both; n = 0; return out;
    },
  };
  return B;
}
