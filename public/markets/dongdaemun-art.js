// Dongdaemun markets: pictures of goods and boards, one material a part, and a builder of shapes. Each part is one mesh, so one draw call.
// The pictures are our own: every board, toy, bolt of cloth and shoe box was modelled in 3D and rendered with its shade (scripts/market-dongdaemun/, Blender).
// They come as small WebP files and are packed for the graphics chip in a worker (people/squeeze.js): one byte a pixel, half the width on phones.
import { kindOf, FORMAT } from '../people/squeeze.js';
import { SHEETS } from './dongdaemun-sheet.js';
const { sin, cos, PI, max, min } = Math, TAU = PI * 2;

const kept = new Map(); // part -> { t, n, ready }: the hall and the streets of the fabric market use the same one
function pack(url, kind, half) {
  return new Promise((ok, no) => {
    const w = new Worker(new URL('../people/pictures-worker.js', import.meta.url), { type: 'module' }), end = f => v => { w.terminate(); f(v); };
    w.onmessage = ({ data }) => data.error ? end(no)(new Error(data.error)) : end(ok)(data.out); w.onerror = e => end(no)(new Error(e.message || 'worker')); w.postMessage({ id: 1, url, use: 'colour', kind, half });
  });
}
/** the sheet of a part: { t: texture, ready: promise }. Give it back with letGo(part) */
export function sheet(K, part) {
  let e = kept.get(part); if (e) { e.n++; return e; }
  const { THREE } = K, G = K.G(), renderer = G.renderer, kind = renderer?.writeLayer ? renderer.packing : renderer?.getContext ? kindOf(renderer.getContext()) : null, half = !!G.st?.mobile || !!globalThis.document?.body?.classList?.contains('mobile');
  const t = new THREE.Texture(); Object.assign(t, { flipY: false, generateMipmaps: false, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: 8, unpackAlignment: 1, name: 'dongdaemun-' + part });
  e = { t, n: 1, gone: false, bytes: 0 }; const url = new URL('dongdaemun/' + part + '.webp', import.meta.url).href;
  const load = async () => {
    let list = await pack(url, kind, half); if (e.gone) return; list = list.slice(0, 7); // smaller ones would mix the pictures
    e.bytes = list.reduce((a, l) => a + l.data.byteLength, 0);
    Object.assign(t, { mipmaps: list, image: { data: list[0].data, width: list[0].width, height: list[0].height }, isCompressedTexture: !!kind, isDataTexture: !kind, format: kind ? FORMAT[kind].colour : THREE.RGBAFormat }); t.source.dataReady = true;
    t.onUpdate = () => { for (const l of list) l.data = null; t.image.data = null; }; t.needsUpdate = true;
  };
  // a lost graphics context comes back empty
  e.again = () => { t.source.dataReady = false; load().catch(() => {}); }; e.dom = renderer?.domElement; e.dom?.addEventListener?.('webglcontextrestored', e.again);
  e.ready = load(); kept.set(part, e); return e;
}
export function letGo(part) { const e = kept.get(part); if (!e || --e.n > 0) return; kept.delete(part); e.gone = true; e.dom?.removeEventListener?.('webglcontextrestored', e.again); e.t.dispose(); }

/** U.glow { value }: how much lamps and lit boards shine (night). Colours come in as they look (sRGB) and are turned here.
 *  The fourth byte of a colour says what it is: 0 a picture, 64 a picture of things seen from above with its shade in it, 128 a board that is lit at night, 192 a lamp, 255 plain */
export function paint(K, part, U, more = {}) {
  const { THREE } = K, e = sheet(K, part), m = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .78, metalness: 0, envMapIntensity: .6, map: e.t, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -12, ...more });
  m.onBeforeCompile = s => {
    s.uniforms.uGlow = U.glow; s.fragmentShader = 'uniform float uGlow;\n' + s.fragmentShader
      .replace('#include <map_fragment>', 'if(vColor.a<.6)diffuseColor.rgb*=pow(texture2D(map,vMapUv).rgb,vec3(2.2));')
      .replace('#include <color_fragment>', '{vec3 k=pow(vColor.rgb,vec3(2.2));diffuseColor.rgb*=mix(vec3(dot(k,vec3(.3,.59,.11))),k,.9);}')
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nif(vColor.a>.2&&vColor.a<.4)normal=normalize(mix(normal,(viewMatrix*vec4(0.,1.,0.,0.)).xyz,.8));')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nif(vColor.a>.4&&vColor.a<.9)totalEmissiveRadiance+=diffuseColor.rgb*(vColor.a>.6?.25+3.2*uGlow:.9*uGlow);');
  };
  m.customProgramCacheKey = () => 'dongdaemun-3'; m.userData.ready = e.ready; return m;
}

const rgb = h => { const v = typeof h === 'string' ? parseInt(h.slice(1), 16) : h; return [v >> 16 & 255, v >> 8 & 255, v & 255]; };
/** a colour made lighter or darker */
export const shade = (h, k) => '#' + rgb(h).map(v => max(0, min(255, Math.round(v * k))).toString(16).padStart(2, '0')).join('');
const PLAIN = [.5, .5], CUTS = {};

/** Flat shapes in the frame of the last at(): x along the wall, z out of it, y up. part('open' | 'both' | 'shut') sorts them, so that opening hours only change what is drawn. */
export function builder(THREE, part) {
  const S = SHEETS[part], HI = {};
  const V = [], C = [], U = [], I = { open: [], both: [], shut: [] }; let I0 = I.both, o = [0, 0, 0], cs = 1, sn = 0, tone = 255;
  const B = {
    get triangles() { return (I.open.length + I.both.length + I.shut.length) / 3; },
    at(x, y, z, yaw = 0) { o = [x, y, z]; cs = cos(yaw); sn = sin(yaw); return B; },
    to: (x, y, z) => [o[0] + cs * x + sn * z, o[1] + y, o[2] - sn * x + cs * z],
    part(k) { I0 = I[k]; return B; },
    /** four corners, counter-clockwise as seen. uv [u0, v0, u1, v1]; glow: lit at night (a lamp when it has no picture) */
    quad(a, b, c, d, hex, uv = null, glow = false) {
      const n = V.length / 3, k = rgb(hex), al = uv ? glow === 'top' ? 64 : glow ? 128 : 0 : glow ? 192 : 255;
      for (const p of [a, b, c, d]) { V.push(o[0] + cs * p[0] + sn * p[2], o[1] + p[1], o[2] - sn * p[0] + cs * p[2]); C.push(...k, al); }
      if (uv) U.push(uv[0], uv[1], uv[2], uv[1], uv[2], uv[3], uv[0], uv[3]); else for (let i = 0; i < 4; i++) U.push(...PLAIN);
      I0.push(n, n + 1, n + 2, n, n + 2, n + 3); return B;
    },
    tri(a, b, c, hex) { const n = V.length / 3, k = rgb(hex); for (const p of [a, b, c]) { V.push(o[0] + cs * p[0] + sn * p[2], o[1] + p[1], o[2] - sn * p[0] + cs * p[2]); C.push(...k, 255); U.push(...PLAIN); } I0.push(n, n + 1, n + 2); return B; },
    /** upright picture or board facing out of the wall, middle of its lower edge at x, y, z. turn: other side */
    face(x, y, z, w, h, hex = '#ffffff', uv, glow) { return B.quad([x - w / 2, y, z], [x + w / 2, y, z], [x + w / 2, y + h, z], [x - w / 2, y + h, z], hex, uv, glow); },
    /** the same, facing along the wall: s 1 towards +x, -1 towards -x */
    side(x, y, z, w, h, s, hex = '#ffffff', uv, glow) { return B.quad([x, y, z + s * w / 2], [x, y, z - s * w / 2], [x, y + h, z - s * w / 2], [x, y + h, z + s * w / 2], hex, uv, glow); },
    /** lying picture seen from above */
    flat(x, y, z, w, d, hex = '#ffffff', uv, glow) { return B.quad([x - w / 2, y, z + d / 2], [x + w / 2, y, z + d / 2], [x + w / 2, y, z - d / 2], [x - w / 2, y, z - d / 2], hex, uv, glow); },
    /** box on its foot; top and front may have a picture; sides 'flrtbu' to draw: front, left, right, top, back, under */
    box(x, y, z, w, h, d, hex, { top, front, sides = 'flrt', topHex, glow } = {}) {
      const x0 = x - w / 2, x1 = x + w / 2, z0 = z - d / 2, z1 = z + d / 2, y1 = y + h;
      for (const s of sides) if (s === 'f') B.quad([x0, y, z1], [x1, y, z1], [x1, y1, z1], [x0, y1, z1], hex, front, glow); else if (s === 'b') B.quad([x1, y, z0], [x0, y, z0], [x0, y1, z0], [x1, y1, z0], hex, front, glow); else if (s === 'l') B.quad([x0, y, z0], [x0, y, z1], [x0, y1, z1], [x0, y1, z0], hex); else if (s === 'r') B.quad([x1, y, z1], [x1, y, z0], [x1, y1, z0], [x1, y1, z1], hex); else if (s === 't') B.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], topHex || (top ? '#ffffff' : hex), top, glow); else B.quad([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], hex, null, glow);
      return B;
    },
    /** round thing from a to b (three numbers each), radii ra and rb, n sides; ends closed with `cap` */
    rod(a, b, ra, rb, n, hex, cap, uv, glow) {
      const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d), q = Math.abs(d[1]) > l * .9 ? [1, 0, 0] : [0, 1, 0], X = (p, r) => [p[1] * r[2] - p[2] * r[1], p[2] * r[0] - p[0] * r[2], p[0] * r[1] - p[1] * r[0]], u = X(d, q), ul = Math.hypot(...u), e = u.map(v => v / ul), f = X(d, e).map(v => v / l);
      const P = (c, r, k) => { const t = k / n * TAU, A = cos(t) * r, D = sin(t) * r; return [c[0] + e[0] * A + f[0] * D, c[1] + e[1] * A + f[1] * D, c[2] + e[2] * A + f[2] * D]; };
      for (let k = 0; k < n; k++) B.quad(P(a, ra, k + 1), P(a, ra, k), P(b, rb, k), P(b, rb, k + 1), hex, uv, glow);
      if (cap) for (const [c, r, s] of [[a, ra, 1], [b, rb, -1]]) for (let k = 0; k < n; k += 2) B.quad(c, P(c, r, s > 0 ? k : k + 2), P(c, r, k + 1), P(c, r, s > 0 ? k + 2 : k), cap);
      return B;
    },
    /** has(name), size(name) in metres, ground colour of a board */
    has: n => !!S.cells[n], size: n => S.cells[n].slice(4, 6), tint: n => S.cells[n][6], flat1: n => typeof S.cells[n][6] === 'string',
    /** a part of a picture, in shares of it from the lower left */
    pic(n, a = 0, b = 0, c = 1, d = 1) { const [x, y, w, h] = S.cells[n]; return [(x + w * a) / S.w, (y + h * (1 - b)) / S.h, (x + w * c) / S.w, (y + h * (1 - d)) / S.h]; },
    /** a picture on a wall, repeated in its true size over w metres; `from` where to start in it, up to h metres high */
    wall(n, x, y, z, w, h, from = 0, hex = '#ffffff', glow) { const [pw, ph] = B.size(n), v = min(1, h / ph); let u = from % 1, l = x - w / 2; const end = x + w / 2; while (l < end - .001) { const step = min(end - l, (1 - u) * pw); B.face(l + step / 2, y, z, step, h, hex, B.pic(n, u, 0, u + step / pw, v), glow); l += step; u = 0; } return B; },
    /** Things seen from above, as high as they are: from x - w/2 to x + w/2, front edge z1 at height y1, back edge z0 at y0. nx, nz: how many steps; the edges go down to the board */
    heap(n, x, w, z0, y0, z1, y1, from = 0, nx = 0, k = 1) {
      const q = S.cells[n], [, , , , pw, ph, cols, rows, up, code] = q, H = HI[n] ||= Uint8Array.from(atob(code), c => c.charCodeAt(0)), d = Math.hypot(z1 - z0, y1 - y0), nz = max(3, Math.round(d / .2)); nx ||= max(3, Math.round(w / .19)); const v1 = min(1, d / ph), span = w / pw, u0 = from % max(.001, 1 - min(1, span)), uw = min(1, span);
      const hi = (u, v) => { const a = min(cols - 1, Math.round(u * (cols - 1))), b = min(rows - 1, Math.round(v * (rows - 1))); return H[b * cols + a] / 255 * up * k; }, at = (i, j) => { const s = i / nx, t = j / nz, e = i === 0 || i === nx || j === 0 ? .35 : 1; return [x - w / 2 + w * s, y1 + (y0 - y1) * t + hi(u0 + uw * s, v1 * t) * e, z1 + (z0 - z1) * t]; };
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) B.quad(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1), '#ffffff', B.pic(n, u0 + uw * i / nx, v1 * j / nz, u0 + uw * (i + 1) / nx, v1 * (j + 1) / nz), 'top'); return B;
    },
    /** A board with raised letters, w metres wide on a wall painted in its colour: middle of the lower edge */
    board(n, x, y, z, w, { deep = .1, h = w / 4, hex } = {}) { B.box(x, y, z + deep / 2, w, h, deep, hex || shade(B.tint(n), .82), { sides: 'lrtu' }); return B.face(x, y, z + deep + .002, w, h, '#ffffff', B.pic(n), true); },
    /** What stands free of a wall (letters without a board, painted figures), cut along its outline, `deep` thick: left edge x, lower edge y */
    cut(n, x, y, z, h, deep = .03, hex = '#2c2b31') {
      const c = S.cells[n], w = h * c[4] / c[5], [u0, v0, u1, v1] = B.pic(n); for (const P of CUTS[part + n] ||= c[6].map(l => { const p = []; for (let i = 0; i < l.length; i += 2) p.push(new THREE.Vector2(l[i], 1 - l[i + 1])); if (THREE.ShapeUtils.isClockWise(p)) p.reverse(); return { p, f: THREE.ShapeUtils.triangulateShape(p, []) }; })) {
        const at = q => [x + q.x * w, y + q.y * h, z + deep], uv = q => [u0 + (u1 - u0) * q.x, v0 + (v1 - v0) * q.y]; for (const f of P.f) B.quad3(...f.map(i => at(P.p[i])), ...f.map(i => uv(P.p[i])));
        if (deep) P.p.forEach((q, i) => { const e = P.p[(i + 1) % P.p.length], a = at(q), b = at(e); if (Math.hypot(a[0] - b[0], a[1] - b[1]) > .03) B.quad([a[0], a[1], z], [b[0], b[1], z], b, a, hex); });
      } return B;
    },
    /** a triangle with a picture, lit at night as a board */
    quad3(a, b, c, ua, ub, uc) { const n = V.length / 3; for (const [p, t] of [[a, ua], [b, ub], [c, uc]]) { V.push(o[0] + cs * p[0] + sn * p[2], o[1] + p[1], o[2] - sn * p[0] + cs * p[2]); C.push(255, 255, 255, 128); U.push(...t); } I0.push(n, n + 1, n + 2); return B; },
    /** a number of up to three figures, h high */
    number(t, x, y, z, h) { const s = String(t), w = h * .58; [...s].forEach((c, i) => { const k = +c * 28 / 384; B.face(x + (i - (s.length - 1) / 2) * w, y, z, w, h, '#ffffff', B.pic('digits', k, 0, k + 28 / 384, 1)); }); return B; },
    /** One mesh. Corners alike are kept once and there are no normals (the material shades every face flat), places are whole numbers of 16 bits: about a third of the memory */
    mesh(name, material) {
      const n = V.length / 3, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < V.length; i++) { const a = i % 3; lo[a] = min(lo[a], V[i]); hi[a] = max(hi[a], V[i]); }
      const m = lo.map((v, a) => (v + hi[a]) / 2), k = max(.01, ...hi.map((v, a) => (v - lo[a]) / 2)) / 32767, once = new Map(), put = new Uint32Array(n), P = [], D = [], T = [];
      for (let i = 0; i < n; i++) { const p = [0, 1, 2].map(a => Math.round((V[i * 3 + a] - m[a]) / k)), c = C.slice(i * 4, i * 4 + 4), t = [0, 1].map(a => Math.round(max(0, min(1, U[i * 2 + a])) * 65535)), key = p + '/' + c + '/' + t; let q = once.get(key); if (q === undefined) { once.set(key, q = P.length / 4); P.push(...p, 0); D.push(...c); T.push(...t); } put[i] = q; }
      const g = new THREE.BufferGeometry(), all = [...I.open, ...I.both, ...I.shut].map(i => put[i]), big = P.length / 4 > 65535;
      g.setAttribute('position', new THREE.BufferAttribute(new Int16Array(P), 4)); g.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(D), 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(new Uint16Array(T), 2, true));
      g.setIndex(new THREE.BufferAttribute(big ? new Uint32Array(all) : new Uint16Array(all), 1)); g.computeBoundingSphere();
      const q = new THREE.Mesh(g, material); q.name = name; q.position.set(...m); q.scale.setScalar(k); q.castShadow = q.receiveShadow = true; q.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 3, polygonOffsetUnits: 6 });
      const a = I.open.length, b = a + I.both.length; q.userData.open = on => on ? g.setDrawRange(0, b) : g.setDrawRange(a, all.length - a); q.userData.open(true); return q;
    },
  };
  return B;
}
