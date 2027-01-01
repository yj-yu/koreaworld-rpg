// Draws the models of the herb street and of Gyeongdong Market: every shape of one GLB (scripts/blender/gen_gyeongdong_market.py) as often as it is needed,
//   in ONE draw call. The mesh carries the marks of three's batched mesh, as app-ext/arch-instancing.js and campus-draw.js do: a table of places,
//   a table of tints, and a list of ranges made new when the camera has moved. Near things use their full model, far ones a simple one, small ones end early.
//   The alpha of the corner colour says how a face is drawn: 1 the picture of its own herb, 2 burns at night, 3 letters, 4 a lit room, +8 tinted, +16/+32 smoother.
const { max, hypot, ceil, sqrt } = Math;
let loader = null;

/** The GLB as { geometry, map, shapes, meta }. Give the result back with free(). */
export async function model(THREE, url, signal) {
  globalThis.__koopGL ??= THREE.loaderTypes;
  loader ??= import('../lib/gltf-loader.js');
  const [{ GLTFLoader }, r] = await Promise.all([loader, fetch(url, { signal })]);
  if (!r.ok) throw new Error(url + ' ' + r.status);
  const { scene } = await new GLTFLoader().parseAsync(await r.arrayBuffer(), '');
  let m = null; scene.traverse(o => { if (o.isMesh) m = o; });
  const { shapes, scale, ...meta } = m.userData.shapes ? m.userData : m.parent.userData, map = m.material.map;
  map.anisotropy = 4; m.material.dispose();
  return { geometry: m.geometry, map, shapes, scale, meta, free() { m.geometry.dispose(); map.dispose(); } };
}

const table = (THREE, n, per, int) => { const side = per > 4 ? max(4, ceil(sqrt(n * per / 4) / 4) * 4) : max(1, ceil(sqrt(n))); const t = int ? new THREE.DataTexture(new Uint32Array(side * side), side, side, 1029, 1014) : new THREE.DataTexture(new Float32Array(side * side * 4), side, side, THREE.RGBAFormat, 1015); t.needsUpdate = true; return t; };

/** Adds flat ground to the mesh: strips of quads in world metres, each its own shape. strips: [{ name, o: [x, y, z], quads: [[4 corners x y z], [4 uv], [r, g, b]][] }] */
export function lawn(THREE, M, strips) {
  const g = M.geometry, A = g.attributes, n = A.position.count, extra = strips.reduce((s, p) => s + p.quads.length * 4, 0), k = 1 / M.scale / 2, F = 32767, step = a => a.isInterleavedBufferAttribute ? a.data.stride : a.itemSize, raw = a => a.isInterleavedBufferAttribute ? a.data.array : a.array;
  const grow = (a, w) => { const q = step(a), src = raw(a), out = new src.constructor((n + extra) * w); for (let i = 0; i < n; i++) for (let j = 0; j < w; j++) out[i * w + j] = j < q ? src[i * q + j] : 0; return out; };
  const P = grow(A.position, 4), N = grow(A.normal, 4), C = grow(A.color, 4), U = grow(A.uv, 2), I = g.index.array, wide = n + extra > 65535, J = new (wide ? Uint32Array : Uint16Array)(I.length + extra * 1.5); J.set(I);
  let v = n, c = I.length;
  for (const p of strips) {
    const first = c, b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
    for (const [q, uv, t] of p.quads) {
      for (let i = 0; i < 4; i++) { for (let a = 0; a < 3; a++) { const w = q[i * 3 + a] - p.o[a]; P[v * 4 + a] = Math.round(w * k * F); b[a] = Math.min(b[a], w / 2); b[a + 3] = max(b[a + 3], w / 2); } N[v * 4 + 1] = 127; for (let a = 0; a < 3; a++) C[v * 4 + a] = sqrt(t[a]) * 255; U[v * 2] = uv[i * 2] * 65535; U[v * 2 + 1] = uv[i * 2 + 1] * 65535; C[v * 4 + 3] = 5; v++; }
      J.set([v - 4, v - 3, v - 2, v - 4, v - 2, v - 1], c); c += 6;
    }
    M.shapes[p.name] = [[[first, c - first], [first, c - first], [first, c - first]], b];
  }
  const G = new THREE.BufferGeometry(); for (const [name, a, size, w] of [['position', P, 4, 3], ['normal', N, 4, 3], ['color', C, 4, 4], ['uv', U, 2, 2]]) G.setAttribute(name, new THREE.BufferAttribute(a, size, true));
  G.setIndex(new THREE.BufferAttribute(J, 1)); G.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e3); g.dispose(); M.geometry = G;
}

/** How many things have a place in the tables at once: those near enough to be seen */
export const SLOTS = 4000;

/** list: { s: shape, x, y, z, yaw, tint: [r, g, b] linear, pick: herb, k: size, w: stretch along x, to: [x, y, z] for wires, seen: metres, rise: how much higher its right end lies than its left, for one metre, lean: the same towards the front, when: 1 only while open, 0 only while closed }[] */
export function draw(THREE, M, list, { name, night = () => 0, lit = () => 1, open = () => true, day = 0, sky = () => null }) {
  const all = list.length, n = Math.min(all, SLOTS), places = table(THREE, n, 16), tints = table(THREE, n, 4), order = table(THREE, n, 1, true), m4 = new THREE.Matrix4(), u = { gdNight: { value: 0 }, gdOpen: { value: 1 }, gdDay: { value: .5 }, gdShop: { value: day }, gdWet: { value: 0 }, gdSnow: { value: 0 } };
  const O = [0, 1, 2].map(a => { let lo = Infinity, hi = -Infinity; for (const q of list) { const v = [q.x, q.y, q.z][a]; lo = Math.min(lo, v); hi = max(hi, v); } return (lo + hi) / 2; });
  const items = list.map((q, i) => {
    const [steps, b] = M.shapes[q.s], k = (q.k || 1), c = Math.cos(q.yaw || 0), s = Math.sin(q.yaw || 0), X = q.x - O[0], Y = q.y - O[1], Z = q.z - O[2], w = q.w || 1;
    const cx = (b[0] + b[3]) / 2 * k * w, cy = (b[1] + b[4]) / 2 * k, cz = (b[2] + b[5]) / 2 * k, r = q.to ? 1.5 : hypot((b[3] - b[0]) * w, b[4] - b[1], b[5] - b[2]) / 2 * k;
    return { i, q, steps, r, x: X + (q.to ? 0 : c * cx + s * cz), y: Y + cy, z: Z + (q.to ? 0 : c * cz - s * cx), seen: q.seen || 30 + r * 60, when: q.when, flat: q.flat, d: 0, slot: -1, age: 0 };
  });
  function write({ q, slot }) {
    const f = (q.k || 1) * M.scale, c = Math.cos(q.yaw || 0), s = Math.sin(q.yaw || 0), X = q.x - O[0], Y = q.y - O[1], Z = q.z - O[2], w = q.w || 1, S = M.scale;
    if (q.to) { const [dx, dy, dz] = [q.to[0] - q.x, q.to[1] - q.y, q.to[2] - q.z], l = hypot(dx, dz); places.image.data.set([dx * S, dy * S, dz * S, 0, 0, S, 0, 0, -dz * S / l, 0, dx * S / l, 0, X, Y, Z, 1], slot * 16); }
    else places.image.data.set([c * f * w, (q.rise || 0) * f, -s * f * w, 0, 0, f, 0, 0, s * f, (q.lean || 0) * f, c * f, 0, X, Y, Z, 1], slot * 16);
    tints.image.data.set([...(q.tint || [1, 1, 1]), q.pick || 0], slot * 4);
  }
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, map: M.map, roughness: .86, metalness: 0, envMapIntensity: .7 });
  material.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = 'varying float gdK;\n' + sh.vertexShader.replace('#include <color_vertex>', `float gdA=floor(color.a*255.+.5);gdK=gdA;
      vec4 gdT=getBatchingColor(getIndirectIndex(gl_DrawID));vColor=vec4(color.rgb*color.rgb,1.);if(mod(floor(gdA/8.),2.)>.5)vColor.rgb*=gdT.rgb;
      if(mod(gdA,8.)==1.){float p=floor(gdT.a+.5);vMapUv+=uv.y<.6?vec2(mod(p,5.)*192.,floor(p/5.)*192.)/1024.:vec2(mod(p,8.)*128.,floor(p/8.)*64.)/1024.;}`);
    sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nif(gdK==5.)gl_Position.z-=.0012*gl_Position.w*min(1.,20./gl_Position.w);');
    sh.fragmentShader = 'uniform float gdNight,gdOpen,gdDay,gdShop,gdWet,gdSnow;varying float gdK;\n' + sh.fragmentShader
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nfloat gdQ=mod(gdK+.5,8.)-.5;roughnessFactor=gdK>31.5?.34:gdK>15.5?.58:roughness;if(abs(gdK-5.)<.5){roughnessFactor=mix(roughness,.32,gdWet);diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.45*gdWet),vec3(.78,.8,.84),gdSnow*.85);}')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        if(gdQ>5.5)totalEmissiveRadiance+=diffuseColor.rgb*mix(gdDay,.05,gdNight);
        else if(gdQ>4.5)totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.82,.58)*gdNight*.06;
        else if(gdQ>3.5)totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.9,.74)*mix(.45,1.15,gdNight)*gdOpen;
        else if(gdQ>2.5)totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.94,.86)*max(gdNight*.7,gdShop*3.*gdOpen);
        else if(gdQ>1.5)totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.8,.5)*gdNight*2.2;
        else totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.86,.66)*(gdQ>.5?max(gdNight*.34,gdShop*2.*gdOpen):max(gdNight*.10,gdShop*gdOpen));`);
  };
  material.customProgramCacheKey = () => 'gyeongdong-2';
  const frustum = new THREE.Frustum(), eye = new THREE.Vector3();
  const mesh = Object.assign(new THREE.Mesh(M.geometry, material), {
    name, isBatchedMesh: true, frustumCulled: false, raycast() {}, castShadow: true, receiveShadow: true, _matricesTexture: places, _colorsTexture: tints, _indirectTexture: order,
    _multiDrawStarts: new Int32Array(n), _multiDrawCounts: new Int32Array(n), _multiDrawCount: 0,
    onBeforeRender: (r, sc, cam) => { u.gdNight.value = night(); u.gdOpen.value = lit(); const w = sky(); u.gdWet.value = Math.min(1, w?.groundWet || 0); u.gdSnow.value = Math.min(1, w?.lying || 0); pick(cam, false); }, onBeforeShadow: (r, o, cam, light) => pick(light, true),
  });
  mesh.position.set(...O);
  const size = M.geometry.index.array.BYTES_PER_ELEMENT;
  // Only what is near enough is looked at in each frame. The list is made anew after two metres of way.
  let close = 0, cast = 0, turn = 0, from = [1e9, 0, 0], was = null; const box = new Float32Array(n * 6), which = new Int32Array(n), rows = new Array(n).fill(null), PL = new Float32Array(24);
  function gather() {
    const now = !!open(); if (now === was && hypot(eye.x - from[0], eye.y - from[1], eye.z - from[2]) < 2) return;
    was = now; from = [eye.x, eye.y, eye.z]; const L = [];
    for (const e of items) { if (e.when !== undefined && !!e.when !== now) continue; e.d = hypot(e.x - eye.x, e.y - eye.y, e.z - eye.z); if (e.d < e.seen + 2) L.push(e); }
    L.sort((a, b) => a.d - b.d); if (L.length > n) L.length = n; close = L.length;
    // a row of the tables for each: those that have one keep it, the others take the rows of what has gone
    turn++; for (const e of L) e.age = turn; let f = 0, fresh = false; for (const e of L) if (e.slot < 0) { while (rows[f] && rows[f].age === turn) f++; if (rows[f]) rows[f].slot = -1; rows[f] = e; e.slot = f++; write(e); fresh = true; }
    if (fresh) places.needsUpdate = tints.needsUpdate = true;
    cast = L.findIndex(e => e.d > 55); if (cast < 0) cast = close;                     // the shadow needs only the nearest, which come first
    L.forEach((e, k) => { const j = k * 6; which[k] = e.i; box[j] = e.x; box[j + 1] = e.y; box[j + 2] = e.z; box[j + 3] = e.r; box[j + 4] = e.d < 3.5 + e.r * 4 ? 0 : e.d < 12 + e.r * 9 ? 1 : 2; box[j + 5] = !(e.flat || e.r < .7); });
  }
  function pick(cam, shadow) {
    m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).multiply(mesh.matrixWorld); const F = frustum.setFromProjectionMatrix(m4, cam.coordinateSystem, cam.reversedDepth).planes;
    for (let j = 0; j < 6; j++) { const p = F[j]; PL[j * 4] = p.normal.x; PL[j * 4 + 1] = p.normal.y; PL[j * 4 + 2] = p.normal.z; PL[j * 4 + 3] = p.constant; }
    if (!shadow) { eye.setFromMatrixPosition(cam.matrixWorld).sub(mesh.position); gather(); }
    let k = 0, moved = false; const ids = order.image.data, S = mesh._multiDrawStarts, C = mesh._multiDrawCounts;
    outer: for (let c = 0, end = shadow ? cast : close; c < end; c++) {
      const b = c * 6; if (shadow && !box[b + 5]) continue; const x = box[b], y = box[b + 1], z = box[b + 2], r = -box[b + 3];
      for (let j = 0; j < 24; j += 4) if (PL[j] * x + PL[j + 1] * y + PL[j + 2] * z + PL[j + 3] < r) continue outer;
      const e = items[which[c]], i = e.slot, q = e.steps[shadow ? max(1, box[b + 4]) : box[b + 4]];
      if (ids[k] !== i) { ids[k] = i; moved = true; } S[k] = q[0] * size; C[k++] = q[1];
    }
    mesh._multiDrawCount = k; if (moved) order.needsUpdate = true;
  }
  mesh.userData.gyeongdong = { items, rows, get close() { return close; } };
  mesh.free = () => { mesh.removeFromParent(); material.dispose(); for (const t of [places, tints, order]) t.dispose(); };
  return mesh;
}
