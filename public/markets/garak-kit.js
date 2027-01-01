// Shapes for Garak Market (가락시장) that a box cannot give: soft cloth, curved glass, tubes, wheels, round edges, painted words, stains on the ground.
//   Everything is ONE mesh with one material; its triangles are sorted by place, and pick(x, z) sends only the places near the player: first what is
//   solid, then words and stains, then glass. Words come from a sheet of ink (one byte a point), pictures from the layers of garak-goods.js.
const { sin, cos, PI, min, max, hypot, floor, round, ceil, abs, sqrt } = Math;
const lin = h => [h >> 16, h >> 8, h].map(v => { v = (v & 255) / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });
/** metres from a place to x, z; a shop in a lane counts metres across the lane more, so the next lanes stay out */
const reach = (e, x, z) => { const a = x - e.x, b = z - e.z; if (!e.thin) return hypot(a, b); const [i, j] = e.along, l = a * i + b * j, c = a * j - b * i; return hypot(l, c * e.thin); };
export const INK = 100, SOFT = 101, MESH = 102;   // layers that are no picture: words, a soft dark stain, wire mesh

/** ground(s), world(s, t), south: as heap() in garak-goods.js. origin: where the mesh stands */
export function kit(ground, world, south, origin) {
  // vertices go straight into small packed lists that grow; plain arrays took over 40 MB for a moment
  let n = 0, room = 1 << 16, P = new Float32Array(room * 3), N = new Int8Array(room * 4), C = new Uint8Array(room * 4), T = new Float32Array(room * 2), X = new Uint8Array(room * 4);
  const more = () => { room = round(room * 1.5); [P, N, C, T, X] = [P, N, C, T, X].map(a => { const b = new a.constructor(room * (a === P ? 3 : a === T ? 2 : 4)); b.set(a); return b; }); }, i8 = v => round(max(-1, min(1, v)) * 127), u8 = v => round(255 * sqrt(max(0, min(1, v))));
  const bins = new Map(); let F = null, bin = null, lay = -1, glow = 0, dirt = .35, alpha = 1, mover = 0, order = 0;
  const K = {
    get count() { return n; },
    trays: [],
    /** a heap of real shapes (garak-fresh.js): name of the cell, its foot at x, y, z */
    tray(name, x, y, z, w, d, more) { K.trays.push({ name, x: F.x + F.c * x + F.s * z + origin[0], y: F.y + y + origin[1], z: F.z - F.s * x + F.c * z + origin[2], yaw: Math.atan2(F.s, F.c), w, d, ...more }); return K; },
    /** what follows belongs to this place: seen within `far` metres of it */
    place(name, s, t, far = 90, thin = 0) { const [x, z] = world(s, t), e = world(s + 1, t); if (!bins.has(name)) bins.set(name, { x: x - origin[0], z: z - origin[2], far, thin, along: [e[0] - x, e[1] - z], I: [[], [], []], from: n, to: 0 }); else throw Error('place twice: ' + name); if (bin) bin.to = n; bin = bins.get(name); return K; },
    /** frame at s, t of the plan: x right, z to the front, y up. mv: number of the vehicle it rides on */
    at(s, t, turn = 0, y = 0, mv = -1) { const [wx, wz] = mv < 0 ? world(s, t) : [0, 0], a = mv < 0 ? south + turn : turn; F = { x: mv < 0 ? wx - origin[0] : s, z: mv < 0 ? wz - origin[2] : t, y: (mv < 0 ? ground(s) - origin[1] : 0) + y, c: cos(a), s: sin(a) }; mover = mv + 1; return K; },
    /** a frame on the frame */
    on(x, y, z, turn, f) { const o = F; F = { x: o.x + o.c * x + o.s * z, z: o.z - o.s * x + o.c * z, y: o.y + y, c: o.c * cos(turn) - o.s * sin(turn), s: o.s * cos(turn) + o.c * sin(turn) }; f(K); F = o; return K; },
    /** paint: picture layer, glow (0 none, 1 lamp by night, 2 lit always, 3 bright), dirt 0..1, alpha */
    paint({ l = -1, g = 0, d = .35, a = 1 } = {}) { lay = l; glow = g; dirt = d; alpha = a; order = a < 1 && l !== SOFT ? 2 : l >= INK && l !== MESH ? 1 : 0; return K; },
    v(x, y, z, nx, ny, nz, c, u = 0, w = 0) { if (n === room) more(); const p = n * 3, q = n * 4; P[p] = F.x + F.c * x + F.s * z; P[p + 1] = F.y + y; P[p + 2] = F.z - F.s * x + F.c * z; N[q] = i8(F.c * nx + F.s * nz); N[q + 1] = i8(ny); N[q + 2] = i8(-F.s * nx + F.c * nz); C[q] = u8(c[0]); C[q + 1] = u8(c[1]); C[q + 2] = u8(c[2]); C[q + 3] = round(alpha * 255); T[n * 2] = u; T[n * 2 + 1] = w; X[q] = lay < 0 ? 255 : lay; X[q + 1] = glow; X[q + 2] = round(dirt * 255); X[q + 3] = mover; return n++; },
    tri(...i) { bin.I[order].push(...i); return K; },
    /** a plane of four corners (all of the mesh is seen from both sides; back: says that it matters here) */
    quad(p, col, { uv = [0, 0, 1, 1], back = false, shade = null } = {}) {
      const [a, b, , d] = p, e = b.map((v, i) => v - a[i]), f = d.map((v, i) => v - a[i]), n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], l = hypot(...n) || 1, c = typeof col === 'number' ? lin(col) : col, U = [[uv[0], uv[1]], [uv[2], uv[1]], [uv[2], uv[3]], [uv[0], uv[3]]];
      for (const h of [1]) { const I = p.map((q, i) => K.v(...q, ...n.map(v => v / l * h), shade ? c.map(v => v * shade[i]) : c, ...U[i])); h > 0 ? K.tri(I[0], I[1], I[2], I[0], I[2], I[3]) : K.tri(I[0], I[2], I[1], I[0], I[3], I[2]); } return K;
    },
    /** a surface f(u, v) -> [x, y, z] of nu by nv panes with smooth normals; tint(u, v) -> brightness; back: seen from behind as well */
    sheet(nu, nv, f, col, { tint = null, back = false, uv = [1, 1], flip = false } = {}) {
      const c = typeof col === 'number' ? lin(col) : col, e = .002;
      for (const h of [1]) { const k = flip ? -h : h, I = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu; let v = j / nv; const p = f(u, v), pole = abs(f(min(1, u + e), v)[0] - f(max(0, u - e), v)[0]) + abs(f(min(1, u + e), v)[1] - f(max(0, u - e), v)[1]) + abs(f(min(1, u + e), v)[2] - f(max(0, u - e), v)[2]) < 1e-7 ? (v > .5 ? -.02 : .02) : 0, w0 = v; v += pole; const a = f(min(1, u + e), v), b = f(max(0, u - e), v), q = f(u, min(1, v + e)), r = f(u, max(0, v - e)), A = a.map((w, n) => w - b[n]), B = q.map((w, n) => w - r[n]), n = [A[1] * B[2] - A[2] * B[1], A[2] * B[0] - A[0] * B[2], A[0] * B[1] - A[1] * B[0]], l0 = hypot(...n), l = l0 || 1, s = tint ? tint(u, v) : 1; I.push(K.v(...p, ...n.map(w => w / l * k), c.map(w => min(1, w * s)), u * uv[0], w0 * uv[1])); }
        const W = nu + 1; for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * W + i; k > 0 ? K.tri(a + I[0], a + 1 + I[0], a + W + 1 + I[0], a + I[0], a + W + 1 + I[0], a + W + I[0]) : K.tri(a + I[0], a + W + 1 + I[0], a + 1 + I[0], a + I[0], a + W + I[0], a + W + 1 + I[0]); } } return K;
    },
    /** a block standing on y with its edges taken off by b: light runs along them */
    block(col, x, y, z, w, h, d, b = .015, { top = null, m = 0 } = {}) {
      const c = typeof col === 'number' ? lin(col) : col, ct = top == null ? c : typeof top === 'number' ? lin(top) : top, q = min(b, w / 3, h / 3, d / 3), I = {};
      for (const i of [-1, 1]) for (const j of [-1, 1]) for (const k of [-1, 1]) { const X0 = i * w / 2, Y0 = j * h / 2, Z0 = k * d / 2, ox = X0 - i * q, oy = Y0 - j * q, oz = Z0 - k * q, u = m ? [w / m, h / m, d / m] : [1, 1, 1], f = v => (v + 1) / 2;
        I[`x${i}${j}${k}`] = K.v(x + X0, y + h / 2 + oy, z + oz, i, 0, 0, c, f(-k * i) * u[2], f(j) * u[1]); I[`y${i}${j}${k}`] = K.v(x + ox, y + h / 2 + Y0, z + oz, 0, j, 0, ct, f(i) * u[0], f(-k) * u[2]); I[`z${i}${j}${k}`] = K.v(x + ox, y + h / 2 + oy, z + Z0, 0, 0, k, c, f(i * k) * u[0], f(j) * u[1]); }
      const face = (a, b1, c1, d1, s) => s > 0 ? K.tri(a, b1, c1, a, c1, d1) : K.tri(a, c1, b1, a, d1, c1);
      for (const s of [-1, 1]) { face(I[`x${s}-11`], I[`x${s}-1-1`], I[`x${s}1-1`], I[`x${s}11`], s); face(I[`y-1${s}1`], I[`y1${s}1`], I[`y1${s}-1`], I[`y-1${s}-1`], s); face(I[`z-1-1${s}`], I[`z1-1${s}`], I[`z11${s}`], I[`z-11${s}`], s);
        for (const r of [-1, 1]) { face(I[`z${s}-1${r}`], I[`x${s}-1${r}`], I[`x${s}1${r}`], I[`z${s}1${r}`], s * r); face(I[`z-1${s}${r}`], I[`z1${s}${r}`], I[`y1${s}${r}`], I[`y-1${s}${r}`], s * r); face(I[`y${s}${r}1`], I[`x${s}${r}1`], I[`x${s}${r}-1`], I[`y${s}${r}-1`], s * r); }
        for (const j of [-1, 1]) for (const k of [-1, 1]) { const a = I[`x${s}${j}${k}`], d2 = I[`y${s}${j}${k}`], e = I[`z${s}${j}${k}`]; s * j * k > 0 ? K.tri(a, d2, e) : K.tri(a, e, d2); } }
      return K;
    },
    /** a round bar along points [x, y, z] */
    tube(pts, r, col, sides = 6, close = false) {
      const c = typeof col === 'number' ? lin(col) : col, R = []; for (let i = 0; i < pts.length; i++) { const a = pts[max(0, i - 1)], b = pts[min(pts.length - 1, i + 1)], d = b.map((v, k) => v - a[k]), l = hypot(...d) || 1, D = d.map(v => v / l), up = abs(D[1]) > .9 ? [1, 0, 0] : [0, 1, 0], s = [D[1] * up[2] - D[2] * up[1], D[2] * up[0] - D[0] * up[2], D[0] * up[1] - D[1] * up[0]], q = hypot(...s), S = s.map(v => v / q), V = [S[1] * D[2] - S[2] * D[1], S[2] * D[0] - S[0] * D[2], S[0] * D[1] - S[1] * D[0]], rr = Array.isArray(r) ? r[i] : r;
        R.push(Array.from({ length: sides + 1 }, (_, k) => { const w = k / sides * 2 * PI, n = S.map((v, m) => v * cos(w) + V[m] * sin(w)); return K.v(...pts[i].map((v, m) => v + n[m] * rr), ...n, c, k / sides, i); })); if (close && (i === 0 || i === pts.length - 1)) { const n = i ? D : D.map(v => -v), m = K.v(...pts[i], ...n, c), E = Array.from({ length: sides + 1 }, (_, k) => { const w = k / sides * 2 * PI; return K.v(...pts[i].map((v, e) => v + (S[e] * cos(w) + V[e] * sin(w)) * rr), ...n, c); }); for (let k = 0; k < sides; k++) i ? K.tri(m, E[k + 1], E[k]) : K.tri(m, E[k], E[k + 1]); } }
      for (let i = 0; i + 1 < R.length; i++) for (let k = 0; k < sides; k++) K.tri(R[i][k], R[i + 1][k + 1], R[i][k + 1], R[i][k], R[i + 1][k], R[i + 1][k + 1]); return K;
    },
    /** a wheel whose axle runs along x */
    wheel(x, y, z, r, w, hub = 0xb9bec0) { const n = 14, h = w / 2, T0 = [[h * .7, r * .62], [h, r * .84], [h * .82, r], [-h * .82, r], [-h, r * .84], [-h * .7, r * .62]]; K.sheet(n, 5, (u, v) => { const k = v * 5, i = min(4, floor(k)), f = k - i, a = T0[i], b = T0[i + 1], R = a[1] + (b[1] - a[1]) * f, A = u * 2 * PI; return [x + a[0] + (b[0] - a[0]) * f, y + sin(A) * R, z + cos(A) * R]; }, 0x1d1e1f, { flip: false });
      for (const s of [-1, 1]) K.sheet(n, 2, (u, v) => { const A = u * 2 * PI, R = r * .64 * (1 - v); return [x + s * h * (.62 + (v > .4 && v < .9 ? .22 : 0)), y + sin(A) * R, z + cos(A) * R]; }, hub, { flip: s > 0 }); return K; },
    /** words of the ink sheet, h metres high, middle at x, y on the plane z, looking to +z. Gives back their width */
    text(ink, word, x, y, z, h, col, { wide = 9, back = false } = {}) { const e = ink.at.get(word); if (!e) { // set from single letters
      const L = [...word].map(c => ink.at.get('\u0001' + c)), k = h / 60, adv = L.map(q => (q ? q[2] - 10 : 14) * k), W = adv.reduce((a, b) => a + b, 0), sx = min(1, wide / (W || 1)), u = (q, i) => [q[0] / ink.w, (q[1] + q[3]) / ink.h, (q[0] + q[2]) / ink.w, q[1] / ink.h], o = [lay, glow, dirt, alpha, order]; let X = x - W * sx / 2; lay = INK; order = 1; alpha = 1;
      for (const [i, q] of L.entries()) { if (q) { const a = X - 5 * k * sx, b = a + q[2] * k * sx; K.quad([[a, y - h / 2, z], [b, y - h / 2, z], [b, y + h / 2, z], [a, y + h / 2, z]], col, { uv: u(q) }); } X += adv[i] * sx; } [lay, glow, dirt, alpha, order] = o; return W * sx; } let w = h * e[2] / e[3]; const sx = min(1, wide / w); w *= sx; const u = [e[0] / ink.w, (e[1] + e[3]) / ink.h, (e[0] + e[2]) / ink.w, e[1] / ink.h], o = [lay, glow, dirt, alpha, order]; lay = INK; order = 1; alpha = 1; K.quad([[x - w / 2, y - h / 2, z], [x + w / 2, y - h / 2, z], [x + w / 2, y + h / 2, z], [x - w / 2, y + h / 2, z]], col, { uv: u }); [lay, glow, dirt, alpha, order] = o; return w; },
    /** a dark or wet stain on the ground */
    stain(x, z, w, d, col = 0x0c0d0e, a = .5, y = .018, turn = 0) { const o = [lay, glow, dirt, alpha, order]; lay = SOFT; order = 1; alpha = a; glow = 0; const q = (i, k) => [x + (i * w * cos(turn) + k * d * sin(turn)) / 2, y, z + (k * d * cos(turn) - i * w * sin(turn)) / 2]; K.quad([q(-1, 1), q(1, 1), q(1, -1), q(-1, -1)], col); [lay, glow, dirt, alpha, order] = o; return K; },
    bins, take: () => { if (bin) bin.to = n; return [[P.slice(0, n * 3), 3], [N.slice(0, n * 4), 4, true], [C.slice(0, n * 4), 4, true], [T.slice(0, n * 2), 2], [X.slice(0, n * 4), 4, false]]; },
  };
  return K;
}

/** the sheet of words: [[word, face]], face: number of the game's sign face, 0 the plain one. White on black, one byte a point */
export function* ink(THREE, words) {
  const w = 1024, h = 2048, S = 60, c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#000'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.textBaseline = 'middle'; x.textAlign = 'left';
  const at = new Map(); let X = 4, Y = 4, n = 0;
  for (const [word, face = 0] of words) { x.font = `${face ? 700 : 800} 48px ${face ? `sg${face},` : ''}"Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif`; const W = ceil(min(w - 8, x.measureText(word.replace('\u0001', '')).width + 10)); if (X + W > w - 4) { X = 4; Y += S + 4; } if (Y + S > h) break; x.fillText(word.replace('\u0001', ''), X + 5, Y + S / 2 + 2, w - 18); at.set(word, [X, Y, W, S]); X += W + 6; if (++n % 8 === 0) yield; }
  const px = x.getImageData(0, 0, w, h).data, data = new Uint8Array(w * h); for (let i = 0; i < data.length; i++) data[i] = px[i * 4]; yield;
  const map = new THREE.DataTexture(data, w, h, 1028, 1009); map.generateMipmaps = true; map.minFilter = THREE.LinearMipmapLinearFilter; map.magFilter = THREE.LinearFilter; map.anisotropy = 4; map.unpackAlignment = 1; map.needsUpdate = true;
  return { map, at, w, h };
}

/** the mesh. pick(x, z): the triangles of the places near there */
export function build(THREE, K, U, inkMap, origin, movers) {
  const src = K.take(), n = src[0][0].length / 3, all = [...K.bins.values()];
  // everything stays here as plain numbers; the card holds only what is near, as much as the fullest spot needs
  let vMax = 0, iMax = 0;
  for (const b of all) { b.size = b.I.reduce((r, i) => r + i.length, 0); b.I = b.I.map(i => new Uint32Array(i)); }
  for (const b of all) for (const [dx, dz] of [[0, 0], [30, 0], [-30, 0], [0, 30], [0, -30]]) { let v = 0, i = 0; for (const e of all) if (reach(e, b.x + dx, b.z + dz) < e.far + 8) { v += e.to - e.from; i += e.size; } vMax = max(vMax, v); iMax = max(iMax, i); }
  const g = new THREE.BufferGeometry(), at = src.map(([a, s, norm], i) => { const b = new THREE.BufferAttribute(new a.constructor(vMax * s), s, norm); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(['position', 'normal', 'aC', 'aT', 'aX'][i], b); return b; }), idx = new THREE.BufferAttribute(new Uint32Array(iMax), 1); idx.setUsage(THREE.DynamicDrawUsage); g.setIndex(idx); g.setDrawRange(0, 0);
  const m = new THREE.MeshStandardMaterial({ roughness: .62, metalness: .06, envMapIntensity: .7, transparent: true, side: THREE.DoubleSide, forceSinglePass: true });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, { uInk: { value: inkMap } });
    s.vertexShader = `attribute vec4 aC,aX; attribute vec2 aT; varying vec4 kC; varying vec2 kT; varying vec3 kW; flat varying vec3 kX; uniform vec4 uMove[${max(1, movers)}];\n` + s.vertexShader
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal=normal.xyz; if(aX.w>.5){vec4 M=uMove[int(aX.w-.5)];float c=cos(M.w),d=sin(M.w);objectNormal=vec3(c*objectNormal.x+d*objectNormal.z,objectNormal.y,-d*objectNormal.x+c*objectNormal.z);}')
      .replace('#include <begin_vertex>', 'vec3 transformed=position; kW=position; if(aX.w>.5){vec4 M=uMove[int(aX.w-.5)];float c=cos(M.w),d=sin(M.w);transformed=vec3(c*transformed.x+d*transformed.z,transformed.y,-d*transformed.x+c*transformed.z)+M.xyz;} kC=vec4(aC.rgb*aC.rgb,aC.a); kT=aT; kX=aX.xyz;');
    s.fragmentShader = `precision highp sampler2DArray; uniform sampler2DArray uPics; uniform sampler2D uInk; uniform float uNight; varying vec4 kC; varying vec2 kT; varying vec3 kW; flat varying vec3 kX;
float kh(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));} float kn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(kh(i),kh(i+vec3(1,0,0)),f.x),mix(kh(i+vec3(0,1,0)),kh(i+vec3(1,1,0)),f.x),f.y),mix(mix(kh(i+vec3(0,0,1)),kh(i+vec3(1,0,1)),f.x),mix(kh(i+vec3(0,1,1)),kh(i+vec3(1,1,1)),f.x),f.y),f.z);}
float kL,kG;\n` + s.fragmentShader
      .replace('#include <map_fragment>', `kL=kX.x; kG=kX.y; vec4 kc=kC; if(kL<99.5){vec4 tx=texture(uPics,vec3(kT.x,1.-kT.y,kL)); if(tx.a<.5)discard; kc.rgb*=tx.rgb;}
else if(kL<100.5){float i=texture2D(uInk,kT).r; float w=max(fwidth(i),.04); kc.a=smoothstep(.45-w,.45+w,i); if(kc.a<.02)discard;}
else if(kL<101.5){vec2 q=kT*2.-1.; float r=dot(q,q)+.5*(kn(kW*vec3(2.3))-.5)+.3*(kn(kW*vec3(7.))-.5); kc.a*=smoothstep(1.,.15,r); if(kc.a<.01)discard;}
else if(kL<102.5){vec2 q=fract(vec2(kT.x+kT.y,kT.x-kT.y)); vec2 e=min(q,1.-q)/max(fwidth(kT),vec2(1e-4)).x; float a=.13/max(fwidth(kT).x*3.,.13); if(min(q.x,1.-q.x)>.09&&min(q.y,1.-q.y)>.09&&a>.5)discard; kc.rgb*=mix(.45,1.,a);}
float kd=kX.z/255.; if(kd>.01){float a=kn(kW*vec3(1.7)),c=kn(kW*31.); vec3 gn=normalize(cross(dFdx(kW),dFdy(kW))); float up=smoothstep(.5,.9,abs(gn.y)),b=mix(kn(kW*vec3(9.,1.1,9.)),kn(kW*vec3(.55,1.,.55)+7.),up); kc.rgb*=1.-kd*(mix(.34,.16,up)*smoothstep(.3,.8,a)+.3*smoothstep(.5,.9,b)+mix(.16,.1,up)*c); kc.rgb=mix(kc.rgb,kc.rgb*vec3(.86,.78,.66),kd*.5*smoothstep(.55,.8,b));}
diffuseColor=kc;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=roughness; if(kC.a<.95&&kL>200.)roughnessFactor=.08; else if(kL>100.5&&kL<101.5)roughnessFactor=.32;')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=kG>4.5?diffuseColor.rgb*.42:kG>2.5?kC.rgb*3.:kG>1.5?diffuseColor.rgb*.75:kG>.5?kC.rgb*mix(.4,3.2,uNight):diffuseColor.rgb*vec3(1.,.96,.88)*(uNight*.22);');
  };
  m.customProgramCacheKey = () => 'garak-kit-' + movers;
  const mesh = new THREE.Mesh(g, m); mesh.name = 'garak-kit'; mesh.position.set(...origin); mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.renderOrder = 1;
  let key = '';
  return { mesh, vertices: n, room: vMax, get drawn() { return g.drawRange.count / 3; },
    pick(x, z) {
      const a = x - origin[0], b = z - origin[2], on = all.filter(e => reach(e, a, b) < e.far), k = on.map(e => e.from).join(); if (k === key) return; key = k; let v = 0, o = 0; const A = idx.array, near = [];
      for (const e of on) { const c = e.to - e.from; if (v + c > vMax) continue; src.forEach(([d, s], i) => at[i].array.set(d.subarray(e.from * s, e.to * s), v * s)); near.push([e, v - e.from]); v += c; }
      for (let r = 0; r < 3; r++) for (const [e, d] of near) { const I = e.I[r]; if (o + I.length > iMax) break; for (let i = 0; i < I.length; i++) A[o++] = I[i] + d; }
      at.forEach((q, i) => { q.clearUpdateRanges(); q.addUpdateRange(0, v * src[i][1]); q.needsUpdate = true; }); idx.clearUpdateRanges(); idx.addUpdateRange(0, o); idx.needsUpdate = true; g.setDrawRange(0, o);
    } };
}
