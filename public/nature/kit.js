// Low triangle modelling kit and one shared mesh for the river, stream, park and hill details of Seoul (public/nature/*.js).
//   sculpt() collects triangles with a colour each. The pool (naturePool) copies the finished sites near the player into ONE mesh, so all the
//   modules together cost one draw call and one shadow draw. Shapes and sizes are estimates unless a module names a source.
//   Colours are given as sRGB 0..1 triples and stored linear. Out of the main bundle.
import { SKIN, SURFACE_COLOUR, SURFACE_HEAD, SURFACE_LIGHT, flat, flowerBins, packed, surfaceUniforms } from './surfaces.js';
const { hypot, sin, cos, PI, max, min, floor } = Math;
export const hash = (a, b, c = 0) => { let h = Math.imul(a | 0, 73856093) ^ Math.imul(b | 0, 19349663) ^ Math.imul(c | 0, 83492791); h = Math.imul(h ^ h >>> 15, 0x2c1b3c6d); h = Math.imul(h ^ h >>> 12, 0x297a2d39); return ((h ^ h >>> 15) >>> 0) / 4294967296; };
export const tint = (c, k) => c.map(v => max(0, min(1, v * k)));
export const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
/** Glow of mark() too weak to be seen: the wear of street furniture (rust, chipped paint) leaves these faces alone. WORN: the same for the shader, see app-ext/prop-wear.js */
export const UNWORN = .012, WORN = '(1. - step(.006, vNat.y) * step(vNat.y, .02))';
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = v => { const l = hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };

// Every shape is placed through the current frame: at(x, y, z, yaw) moves the origin, +z is the way a piece faces, y up, metres.
export function sculpt() {
  let uv = null, skin = null, marks = null, P = [], N = [], C = [], K = [], ox = 0, oy = 0, oz = 0, s = 0, c = 1, ground = 0, glow = 0, sway = 0;
  const w = p => [ox + c * p[0] + s * p[2], oy + p[1], oz - s * p[0] + c * p[2]], wn = n => [c * n[0] + s * n[2], n[1], -s * n[0] + c * n[2]];
  const S = {
    // Map the triangles added at the current origin. The street grain
    // and text share a UV buffer but have separate aNat.z flags.
    pattern(project) {
      uv ||= [];
      for (let i = uv.length / 2 * 3; i < P.length; i += 9) project(uv, P, i, ox, oy, oz);
      return S;
    },
    // What the shader draws on the triangles that follow, see surfaces.js: skin('leaf', { at: [x, y, z], colour, radius, open }), at: the middle of the shape,
    // skin('net', { of: point => [along, up] }), skin('water'); skin('ground', { of, bin }), bin: what lies there; skin() ends it. The wear of street furniture stays off
    skin(kind = null, o = {}) {
      if (!kind) { skin = null; return S; }
      if (kind === 'stone') { skin = { mark: SKIN.stone }; return S; } // projected in metres, no UV
      const bins = flowerBins(o);
      const place = o.of ? t => t.flatMap(o.of).map((v, i) => packed(v, i & 1 ? 0 : o.bin || 0, 0)) : t => flat(t, o.at || [0, 0, 0]).map((v, i) => packed(v, bins[i & 1]));
      skin = { mark: SKIN[kind], place };
      return S;
    },
    get tris() { return P.length / 9; },
    at(x, y, z, yaw = 0) { ox = x; oy = y; oz = z; s = sin(yaw); c = cos(yaw); return S; },
    // flat things lying on the ground get the street light fill of the ground at night (ground 1); lamps and lit panels glow at night (glow 0..1). w: grass moves in the wind, fully at w metres over its foot; cloth: w(point) gives the share itself
    mark(g = 0, l = 0, w = 0) { ground = g; glow = l; sway = w; return S; },
    // counter clockwise seen from outside; n: normals per corner for smooth shading
    tri(a, b, d, col, n = null) {
      const f = n || (q => [q, q, q])(norm(cross(sub(b, a), sub(d, a))));
      [a, b, d].forEach((p, i) => { P.push(...w(p)); N.push(...wn(f[i])); for (const v of col) C.push(v ** 2.2); K.push(ground, glow, typeof sway === 'function' ? sway(p) : sway ? max(0, min(1, p[1] / sway)) ** 2 : 0); });
      if (skin) {
        marks ||= [];
        marks[P.length / 9 - 1] = skin.place ? { mark: skin.mark, uv: skin.place([a, b, d]) } : skin;
        if (!glow) for (let i = 1; i < 4; i++) K[K.length - i * 3 + 1] = UNWORN;
      }
      return S;
    },
    quad(a, b, d, e, col, n = null) { S.tri(a, b, d, col, n && [n[0], n[1], n[2]]); return S.tri(a, d, e, col, n && [n[0], n[2], n[3]]); },
    // box centred at x, z with its foot at y (12 triangles; bottom left out: 10). taper: top size as a share of the foot
    box(x, y, z, sx, sy, sz, col, { taper = 1, bottom = false, yaw = 0, top = col } = {}) {
      const a = sx / 2, b = sz / 2, cy = cos(yaw), si = sin(yaw), q = (u, h, v) => [x + cy * u + si * v, h, z - si * u + cy * v];
      const f = [[-a, -b], [a, -b], [a, b], [-a, b]], lo = f.map(([u, v]) => q(u, y, v)), hi = f.map(([u, v]) => q(u * taper, y + sy, v * taper));
      for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; S.quad(lo[j], lo[i], hi[i], hi[j], col); }
      S.quad(hi[3], hi[2], hi[1], hi[0], top); if (bottom) S.quad(lo[0], lo[1], lo[2], lo[3], col);
      return S;
    },
    // round bar from a to b, smooth sides; caps: 1 closes the end at b, 2 both
    bar(a, b, r0, r1, sides, col, caps = 0) {
      const d = norm(sub(b, a)), u = norm(cross(d, Math.abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0])), v = cross(d, u), ring = (p, r) => Array.from({ length: sides }, (_, i) => { const t = i / sides * 2 * PI, k = [0, 1, 2].map(j => u[j] * cos(t) + v[j] * sin(t)); return [[0, 1, 2].map(j => p[j] + k[j] * r), k]; });
      const A = ring(a, r0), B = ring(b, r1);
      for (let i = 0; i < sides; i++) { const j = (i + 1) % sides; S.quad(A[i][0], A[j][0], B[j][0], B[i][0], col, [A[i][1], A[j][1], B[j][1], B[i][1]]); }
      if (caps) for (let i = 1; i < sides - 1; i++) S.tri(B[0][0], B[i][0], B[i + 1][0], col);
      if (caps > 1) for (let i = 1; i < sides - 1; i++) S.tri(A[0][0], A[i + 1][0], A[i][0], col);
      return S;
    },
    // flat topped slab from an outline [[x, z], ...] (either direction), foot y0, top y1
    slab(L, y0, y1, col, { top = col } = {}) {
      let a = 0; for (let i = 0, n = L.length, j = n - 1; i < n; j = i++) a += L[j][0] * L[i][1] - L[i][0] * L[j][1];
      const Q = a > 0 ? [...L].reverse() : L, n = Q.length; // counter clockwise seen from above
      for (let i = 0; i < n; i++) { const p = Q[i], q = Q[(i + 1) % n]; S.quad([p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]], col); }
      for (let i = 1; i < n - 1; i++) S.tri([Q[0][0], y1, Q[0][1]], [Q[i][0], y1, Q[i][1]], [Q[i + 1][0], y1, Q[i + 1][1]], top);
      return S;
    },
    // boulder or shrub: rough ball (rows x sides), half sizes rx, ry, rz, rough 0..1, sunk: share of the height below y. smooth: round shading
    rock(x, y, z, rx, ry, rz, col, { seed = 1, rough = .25, sunk = .3, sides = 7, rows = 3, smooth = false, top = col } = {}) {
      const at = (i, j) => { const pole = i === 0 || i === rows + 1, t = i / (rows + 1) * PI, f = (j % sides) / sides * 2 * PI + (i & 1) * PI / sides, k = 1 - rough * hash(seed * 97 + i, pole ? 0 : j % sides, 5), n = [sin(t) * cos(f), cos(t), sin(t) * sin(f)]; return [[x + n[0] * rx * k, y + ry * (1 - 2 * sunk) + n[1] * ry * k, z + n[2] * rz * k], n]; };
      for (let i = 0; i <= rows; i++) for (let j = 0; j < sides; j++) {
        const o = (i & 1), a = at(i, j), b = at(i, j + 1), d = at(i + 1, j + (o ? 0 : 0)), e = at(i + 1, j + 1), cc = i < 1 ? top : col, T = (p, q, r) => S.tri(p[0], q[0], r[0], cc, smooth ? [p[1], q[1], r[1]] : null);
        if (i < rows) o ? (T(a, b, e), i && T(a, e, d)) : (T(a, e, d), i && T(a, b, e)); else T(a, b, d);
      }
      return S;
    },
    // grass blade or leaf: one triangle, drawn from both sides by turning it twice (2 triangles)
    blade(x, y, z, h, wd, yaw, lean, col) { const u = [cos(yaw) * wd / 2, -sin(yaw) * wd / 2], t = [x + sin(yaw) * lean, y + h, z + cos(yaw) * lean], a = [x - u[0], y, z - u[1]], b = [x + u[0], y, z + u[1]], n = [0, 1, 0]; S.tri(a, b, t, col, [n, n, n]); return S.tri(b, a, t, col, [n, n, n]); },
    // ax, az: a point near the shape that its places are counted from. At the south coast a 32 bit number of world metres moves in steps of 3 cm
    done(ax = 0, az = 0) {
      for (let i = 0; i < P.length; i += 3) { P[i] -= ax; P[i + 2] -= az; }
      const n = P.length / 3, o = {
        n, ax, az, p: new Float32Array(P),
        v: new Int8Array(n * 4), c: new Uint8Array(n * 4), k: new Uint8Array(n * 4),
      };
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < 3; j++) {
          o.v[i * 4 + j] = Math.round(N[i * 3 + j] * 127);
          o.c[i * 4 + j] = Math.round(max(0, min(1, C[i * 3 + j])) * 255);
        }
        o.k[i * 4] = K[i * 3] * 255;
        o.k[i * 4 + 1] = K[i * 3 + 1] * 255;
        o.k[i * 4 + 3] = K[i * 3 + 2] * 255;
        o.c[i * 4 + 3] = 255;
      }
      if (uv) {
        if (uv.length !== n * 2) throw new Error('Incomplete surface pattern');
        o.u = new Uint16Array(uv);
        for (let i = 0; i < n; i++) o.k[i * 4 + 2] = 64;
      }
      if (marks) {
        marks.forEach(({ mark, uv }, t) => {
          if (uv) { o.u ||= new Uint16Array(n * 2); o.u.set(uv, t * 6); }
          for (let i = 0; i < 3; i++) o.k[(t * 3 + i) * 4 + 2] = mark;
        });
      }
      P = N = C = K = uv = marks = null; return o;
    },
  };
  return S;
}

// The street wear map has both fine grain and larger patches. Only the
// ivy and summit stone use them here. Keep the grain fixed when the pool moves.
const GRAIN = `vec3 rockDx = dFdx(vSuAt), rockDy = dFdy(vSuAt);
if (vInk.z > .22 && vInk.z < .28 && uWear > .01) {
  vec2 spot = texture2D(tWear, vInk.xy * 4.).rb;
  diffuseColor.rgb *= clamp(1. + (spot.y - .5) * 3.4 + (spot.x - .33) * .93, .34, 1.85);
} else if (abs(vInk.z * 255. - ${SKIN.stone}.) < .5 && uWear > .01) {
  // The pool origin can move by whole 32 m periods. Keep every scale periodic
  // and blend the three planes so the grain follows vertical faces too.
  vec3 w = vWearN * vWearN;
  w *= w;
  w /= max(dot(w, vec3(1.)), .0001);
  // Bend the metre repeat a few centimetres. Both wave counts divide the period.
  vec3 grainAt = vSuAt + .082 * sin((vSuAt.yzx * 11. + vSuAt.zxy * 5.) * (6.2831853 / 32.));
  vec2 grain = textureGrad(tWear, grainAt.yz, rockDx.yz, rockDy.yz).rb * w.x
             + textureGrad(tWear, grainAt.zx, rockDx.zx, rockDy.zx).rb * w.y
             + textureGrad(tWear, grainAt.xy, rockDx.xy, rockDy.xy).rb * w.z;
  vec2 slope = vec2(.5, -.75), a = vSuAt.xz + vSuAt.y * slope;
  vec2 stain = textureGrad(tWear, a * .125, (rockDx.xz + rockDx.y * slope) * .125, (rockDy.xz + rockDy.y * slope) * .125).rb;
  float mica = smoothstep(.48, .86, grain.x * (.68 + stain.x * .84));
  float quartz = smoothstep(.49, .74, grain.y) * (1. - mica);
  float damp = smoothstep(.32, .85, stain.x);
  float fleck = (grain.y - .5) * 1.35 + quartz * .29 - mica * .39;
  vec3 tone = diffuseColor.rgb * vec3(.82, .92, 1.09);
  tone *= mix(vec3(1.), vec3(.66, .63, .58), damp);
  diffuseColor.rgb = mix(diffuseColor.rgb, tone * clamp(1. + fleck + (stain.y - .5) * .55, .28, 1.72), uWear);
}
`;
const INK = `float ink = vInk.z > .5 ? texture2D(uNatInk, vInk.xy).r : 1.;
#ifdef ALPHA_TO_COVERAGE
if (vInk.z > .5) { diffuseColor.a = smoothstep(.085, .865, ink); if (diffuseColor.a == 0.) discard; }
#else
if (ink < .42) discard;
#endif`;
export const CAP = 30000, LOW = 15000; // corners: 10,000 triangles at most (20,000 with their shadow), 5,000 on low settings, nearest sites first

// Most lettering belongs to the base. A notice can be built entirely
// in the near mesh even when the monument has its own far inscription.
export function recordText(out, line) {
  if (line[9] === 'near') (out.nearWords ||= []).push(line);
  else out.words.push(line);
}

/** Append base geometry before its lettering and close-up details. A site
 * made of detail alone (no far geometry) can still stand on its own. */
export function appendSite(parts, big, id, b, d, low) {
  const k = low && !b.own ? .55 : 1, to = b.own ? big : parts;
  const parent = b.far.n ? id : b.requires;
  if (d < b.from) return; // stands in for another module's site, which is drawn in full up to here
  if (d < b.R * k && b.far.n) to.push({ id, d, g: b.far, requires: b.requires });
  if (d < b.F * k && b.near.n) {
    const detail = id + '+';
    to.push({ id: detail, d: d + (b.own ? 1e4 : 5), g: b.near, requires: parent });
    // Equal priority, stable order: a board can fit without its lettering,
    // but the lettering must never be selected without its board.
    if (b.near.words && d < 45 && !b.own) {
      parts.push({ id: detail + '"', d: d + 5, g: b.near.words, requires: detail });
    }
  }
  // Large sites use a different pool without an atlas.
  if (b.words && d < 45) parts.push({ id: id + '"', d, g: b.words, requires: b.own ? null : parent });
}

/** A small detail can fit in the remaining vertex budget when its support
 * did not. Skip it and keep looking for a complete site that fits. */
export function selectParts(parts, cap, use) {
  const selected = new Set();
  let n = 0;
  for (const p of parts) {
    if (!p.g.n || n + p.g.n > cap || (p.requires && !selected.has(p.requires))) continue;
    use.push(p);
    selected.add(p.id);
    n += p.g.n;
  }
  return n;
}

export function naturePool(THREE, scene, wear = m => m, atlas = null, name = 'nature-details', size = name === 'nature-large' ? 3000 : CAP) { // size: corners there is room for at first, it grows up to CAP when more are shown
  const BA = THREE.BufferAttribute, geo = new THREE.BufferGeometry(), U = { uNatFill: { value: new THREE.Color(0) }, uNatGlow: { value: 0 }, uNatInk: { value: atlas?.texture || null }, uNatV: { value: 1 }, uNatT: { value: 0 } };
  if (atlas) U.uNatV.value = atlas.vScale;
  let at; const room = v => { size = v; geo.dispose(); at = { position: new BA(new Float32Array(v * 3), 3), normal: new BA(new Int8Array(v * 4), 4, true), color: new BA(new Uint8Array(v * 4), 4, true), aNat: new BA(new Uint8Array(v * 4), 4, true), aNatUv: new BA(new Uint16Array(v * 2), 2, true) }; for (const k in at) { at[k].usage = THREE.DynamicDrawUsage; geo.setAttribute(k, at[k]); } };
  room(size);
  geo.setDrawRange(0, 0); geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1);
  const mat = wear(new THREE.MeshLambertMaterial({ vertexColors: true })), prev = mat.onBeforeCompile;
  mat.onBeforeCompile = (s, r) => {
    prev?.call(mat, s, r); Object.assign(s.uniforms, U, surfaceUniforms(THREE));
    s.vertexShader = 'attribute vec4 aNat;\nattribute vec2 aNatUv;\nuniform float uNatV;\nuniform float uNatT;\nvarying vec2 vNat;\nvarying vec3 vInk;\nvarying vec3 vSuAt;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvNat = aNat.xy;\nvSuAt = position;\nif (abs(aNat.z * 255. - ' + SKIN.stone + '.) < .5) vSuAt.xz += mod(modelMatrix[3].xz, 32.);\nvInk = vec3(aNatUv.x, aNatUv.y * (aNat.z > .5 ? uNatV : 1.), aNat.z);\nif (aNat.w > 0.) { float natA = uNatT * 1.3 + (modelMatrix * vec4(position, 1.)).x * .22 + (modelMatrix * vec4(position, 1.)).z * .13; transformed.xz += aNat.w * vec2(.17, .08) * (sin(natA) + .45 * sin(natA * 2.7) + .6); }');
    s.fragmentShader = 'varying vec2 vNat;\nvarying vec3 vInk;\nuniform sampler2D uNatInk;\nuniform vec3 uNatFill;\nuniform float uNatGlow;\n' + SURFACE_HEAD + s.fragmentShader
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + SURFACE_COLOUR)
      .replace('#include <alphatest_fragment>', s.uniforms.tWear && s.uniforms.uWear ? GRAIN + INK : INK).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * (vNat.x * min(uNatFill / .17, vec3(1.)) + vNat.y * uNatGlow * 2.2);\n' + SURFACE_LIGHT);
  };
  const key = mat.customProgramCacheKey?.bind(mat); mat.customProgramCacheKey = () => (key ? key() : '') + '|nature-5';
  const mesh = new THREE.Mesh(geo, mat); mesh.name = name; mesh.castShadow = mesh.receiveShadow = true; mesh.visible = false;
  // letters are quads of the same mesh with the glyph sheet of the signs; their edges are smoothed by the multisampled screen where there is one
  let first = true; mesh.onBeforeRender = r => { U.uNatT.value = performance.now() / 1000 % 1e4; if (first) { first = false; if (atlas && r.getContextAttributes?.()?.antialias) { mat.alphaToCoverage = true; mat.needsUpdate = true; } } if (atlas) { atlas.upload?.(r); U.uNatV.value = atlas.vScale; U.uNatInk.value = atlas.texture; } };
  let drawn = new Map(); // id -> the shape that is in the mesh
  return {
    mesh, U, get count() { return geo.drawRange.count; }, get drawn() { return drawn; },
    // parts: [{ id, g: done() result }], nearest first
    show(parts, cap = CAP) {
      const use = [], n = selectParts(parts, cap, use);
      if (use.length === drawn.size && use.every(p => drawn.get(p.id) === p.g)) return n; drawn = new Map(use.map(p => [p.id, p.g])); // a site that was built anew has its old name and a new shape
      if (n > size) room(min(CAP, Math.ceil(n * 1.25 / 3000) * 3000)); // the new arrays are filled below
      let o = 0, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; const mx = use[0]?.g.ax || 0, mz = use[0]?.g.az || 0, A = at.position.array;
      for (const { g } of use) { const dx = (g.ax || 0) - mx, dz = (g.az || 0) - mz; for (let i = 0; i < g.p.length; i += 3) { A[o * 3 + i] = g.p[i] + dx; A[o * 3 + i + 1] = g.p[i + 1]; A[o * 3 + i + 2] = g.p[i + 2] + dz; } at.normal.array.set(g.v, o * 4); at.color.array.set(g.c, o * 4); at.aNat.array.set(g.k, o * 4); if (g.u) at.aNatUv.array.set(g.u, o * 2); o += g.n; for (let i = 0; i < g.p.length; i++) { const j = i % 3, v = g.p[i] + (j === 0 ? dx : j === 2 ? dz : 0); if (v < lo[j]) lo[j] = v; if (v > hi[j]) hi[j] = v; } }
      for (const k in at) { at[k].clearUpdateRanges(); at[k].addUpdateRange(0, o * at[k].itemSize); at[k].needsUpdate = true; }
      geo.setDrawRange(0, o); mesh.visible = o > 0;
      mesh.position.set(mx, 0, mz); mesh.updateMatrixWorld();
      if (o) { geo.boundingSphere.center.set((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2); geo.boundingSphere.radius = hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 2; if (!mesh.parent) scene.add(mesh); }
      return o;
    },
    dispose() { drawn.clear(); mesh.removeFromParent(); geo.dispose(); mat.dispose(); },
  };
}
