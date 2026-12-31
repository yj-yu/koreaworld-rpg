// The shapes of Gwangjang Market (models/markets/gwangjang.glb, made by scripts/blender/gwangjang_market.py) on one sheet of pictures (gwangjang.webp,
// scripts/blender/gwangjang_sheet.py), and one draw for everything that stands in the market: every shape is kept once and set down as often as wanted
// (the renderer's own multi-draw path, as public/places/express-terminal-batch.js does it). Only what is in view and near enough is drawn.
//   kit(url, signal) -> { data, parts, image }      field(THREE, kit, items, material) -> mesh with userData.state(n)
//   item: { k: shape, x, y, z, yaw, sx, sy, sz, tint, far, on } far: metres from which it is left out, on: bits of the hours it is there (1 shut, 2 food only, 4 all open)
// Fourth number of the colours: under .5 how glossy, over .5 how much it shines by itself.
import { hung, FOOT, HIGH, DEEP, WAVES, DISC } from './gwangjang-signs.js';
import { BAYS, CARTS, BEEF, STALLS, GATES, FOOD, front, gateFrame, roofs, HALLS, out, chance } from './gwangjang-plan.js';
const { floor, PI } = Math;
export async function kit(url, signal) {
  const [glb, pic] = await Promise.all(['.glb', '.webp'].map(async e => { const r = await fetch(url + e, { signal }); if (!r.ok) throw new Error(`${url + e}: ${r.status}`); return e === '.glb' ? r.arrayBuffer() : r.blob(); }));
  const v = new DataView(glb), n = v.getUint32(12, true), J = JSON.parse(new TextDecoder().decode(new Uint8Array(glb, 20, n))), at = 28 + n;
  if (signal?.aborted) throw new DOMException('', 'AbortError');
  const image = await createImageBitmap(pic, { imageOrientation: 'none', premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  const { MeshoptDecoder: D } = await import('../lib/meshopt_decoder.js'); await D.ready; if (signal?.aborted) { image.close(); throw new DOMException('', 'AbortError'); }
  return { ...join(J, new Uint8Array(glb, at), D), image };
}
/** all shapes in one block of points (20 bytes each: place, direction, sheet, colour) and one index */
export function join(J, bin, D) {
  const acc = i => J.accessors[i], open = (i, n, size) => { const e = J.bufferViews[i].extensions.EXT_meshopt_compression, t = new Uint8Array(n * size); D.decodeGltfBuffer(t, n, size, bin.subarray(e.byteOffset, e.byteOffset + e.byteLength), e.mode, e.filter); return t; }; let points = 0, corners = 0;
  for (const m of J.meshes) { const p = m.primitives[0]; points += acc(p.attributes.POSITION).count; corners += acc(p.indices).count; }
  const data = new Uint8Array(points * 20), index = points > 65535 ? new Uint32Array(corners) : new Uint16Array(corners), parts = {}; let base = 0, start = 0;
  J.meshes.forEach((m, i) => {
    const p = m.primitives[0], a = acc(p.attributes.POSITION), q = acc(p.indices), I = new Uint16Array(open(q.bufferView, q.count, 2).buffer), k = J.nodes[i].scale[0];
    data.set(open(a.bufferView, a.count, 20), base * 20); for (let j = 0; j < I.length; j++) index[start + j] = I[j] + base;
    const c = [0, 1, 2].map(e => (a.min[e] + a.max[e]) / 2 * k), r = Math.hypot(...[0, 1, 2].map(e => (a.max[e] - a.min[e]) / 2 * k)); parts[m.name] = { start, count: q.count, c, r, min: a.min.map(e => e * k), max: a.max.map(e => e * k), unit: k }; base += a.count; start += q.count;
  });
  return { data, index, points, parts };
}

/** U: { n: how much the lamps burn, d: how bright the day is behind the roof sheets, o: 1 while the market is open } */
export function paint(THREE, image, U) {
  const t = new THREE.Texture(image); t.flipY = false; t.colorSpace = 'srgb'; t.anisotropy = 4; t.name = 'market-gwangjang'; t.needsUpdate = true;
  const m = new THREE.MeshStandardMaterial({ map: t, vertexColors: true, roughness: .85, metalness: 0, envMapIntensity: .7 });
  m.onBeforeCompile = s => {
    s.uniforms.uN = U.n; s.uniforms.uD = U.d; s.uniforms.uO = U.o;
    s.fragmentShader = 'uniform float uN,uD,uO;\n' + s.fragmentShader
      .replace('#include <color_fragment>', 'float gjA=vColor.a,gjGlow=max(0.,gjA*2.-1.),gjGloss=gjA<.505?min(1.,gjA*2.):.25;diffuseColor.rgb*=pow(max(vColor.rgb,0.),vec3(2.2));')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.92,.3,gjGloss);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=.35*smoothstep(.8,1.,gjGloss);')
      // .751 in the fourth number: the milky sheets of the roof, lit by the day from above
      .replace('#include <emissivemap_fragment>', 'float gjRoof=step(abs(gjA-.751),.004);totalEmissiveRadiance+=diffuseColor.rgb*mix(gjGlow*mix(.42,2.6,uN)+gjGlow*gjGlow*gjGlow*1.6*uO+uO*mix(.13,1.15,uN)*vec3(1.,.84,.62),vec3(1.7*uD+.30*uN*uO),gjRoof);');
  };
  m.customProgramCacheKey = () => 'market-gwangjang-kit-1'; m.addEventListener('dispose', () => { t.dispose(); image.close?.(); }); return m;
}

export function field(THREE, K, items, material) {
  const g = new THREE.BufferGeometry(), B = K.data.buffer, n = items.length, { sin, cos } = Math;
  // place and direction keep a fourth number, unused, so that every point starts on four bytes
  const one = (T, size, off, norm) => { const a = new T(K.points * size), s = 20 / T.BYTES_PER_ELEMENT, src = new T(B), o = off / T.BYTES_PER_ELEMENT; for (let i = 0; i < K.points; i++) for (let k = 0; k < size; k++) a[i * size + k] = src[i * s + o + k]; return new THREE.BufferAttribute(a, size, norm); };
  g.setAttribute('position', one(Int16Array, 4, 0, false)); g.setAttribute('normal', one(Int8Array, 4, 8, true)); g.setAttribute('uv', one(Uint16Array, 2, 12, true)); g.setAttribute('color', one(Uint8Array, 4, 16, true)); g.setIndex(new THREE.BufferAttribute(K.index, 1));
  const M = new Float32Array(n * 16), balls = new Float32Array(n * 4), far = new Float32Array(n), on = new Uint8Array(n), start = new Int32Array(n), count = new Int32Array(n), O = [items.reduce((s, e) => s + e.x, 0) / n, items.reduce((s, e) => s + e.y, 0) / n, items.reduce((s, e) => s + e.z, 0) / n];
  items.forEach((e, i) => {
    const p = K.parts[e.k]; if (!p) throw new Error('no shape ' + e.k); const c = cos(e.yaw), s = sin(e.yaw), u = p.unit, sx = e.sx ?? 1, sy = e.sy ?? 1, sz = e.sz ?? 1; M.set([c * sx * u, 0, -s * sx * u, 0, 0, sy * u, 0, 0, s * sz * u, 0, c * sz * u, 0, e.x - O[0], e.y - O[1], e.z - O[2], 1], i * 16);
    const X = p.c[0] * sx, Z = p.c[2] * sz; balls.set([e.x - O[0] + c * X + s * Z, e.y - O[1] + p.c[1] * sy, e.z - O[2] - s * X + c * Z, p.r * Math.max(sx, sy, sz)], i * 4); far[i] = e.far ?? 150; on[i] = e.on ?? 7; start[i] = p.start * K.index.BYTES_PER_ELEMENT; count[i] = p.count;
  });
  const places = new THREE.DataTexture(M, 4, n, 1023, 1015), order = new THREE.DataTexture(new Uint32Array(n), n, 1, 1029, 1014); const paints = new THREE.DataTexture(new Uint8Array(items.flatMap(({ tint: c = 0xffffff }) => [c >> 16, c >> 8 & 255, c & 255, 255])), n, 1, 1023, 1009); places.needsUpdate = order.needsUpdate = paints.needsUpdate = true; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), Infinity);
  const F = new THREE.Frustum(), V = new THREE.Matrix4(), S = new THREE.Sphere(new THREE.Vector3(), 1), eye = new THREE.Vector3(); let bit = 4;
  const list = camera => {
    F.setFromProjectionMatrix(V.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), camera.coordinateSystem, camera.reversedDepth); eye.setFromMatrixPosition(camera.matrixWorld).sub(mesh.position); const ids = order.image.data; let k = 0, changed = false;
    for (let i = 0; i < n; i++) {
      if (!(on[i] & bit)) continue; const x = balls[i * 4], y = balls[i * 4 + 1], z = balls[i * 4 + 2], r = balls[i * 4 + 3], d = (x - eye.x) ** 2 + (z - eye.z) ** 2; if (d > (far[i] + r) ** 2) continue;
      S.center.set(x, y, z).add(mesh.position); S.radius = r; if (!F.intersectsSphere(S)) continue; if (ids[k] !== i) { ids[k] = i; changed = true; } mesh._multiDrawStarts[k] = start[i]; mesh._multiDrawCounts[k++] = count[i];
    }
    mesh._multiDrawCount = k; if (changed) order.needsUpdate = true;
  };
  const mesh = Object.assign(new THREE.Mesh(g, material), { name: 'market-gwangjang', isBatchedMesh: true, frustumCulled: false, raycast() {}, _matricesTexture: places, _indirectTexture: order, _colorsTexture: paints, _multiDrawStarts: new Int32Array(n), _multiDrawCounts: new Int32Array(n), _multiDrawCount: 0, onBeforeRender: (r, s, camera) => list(camera) });
  mesh.position.set(...O); mesh.receiveShadow = true; mesh.userData.state = s => { bit = 1 << s; }; g.addEventListener('dispose', () => { places.dispose(); order.dispose(); paints.dispose(); }); return mesh;
}

// ---- what of it stands where (gwangjang-plan.js), y: height of the ground
// no two shops keep their shelves alike: older lamps, faded paint, newer white ones
const WEAR = [0xffffff, 0xf3e6d2, 0xe2ebf2, 0xffffff, 0xe9dcc6, 0xd9dcd8, 0xfff4e4];
const KIND = { silk: 3 }, tint = c => parseInt(c.slice(1), 16);
/** alone: the boards the game makes up for these shops are gone (floor.js), so every shop has one of ours */
export function place(K, y, alone = false) {
  const list = [], put = (k, f, a, h, b, more) => { const [x, z] = out(f, a, b); list.push({ k, x, y: y(f[0], f[1]) + h, z, yaw: f[2], ...more }); }; 
  BAYS.forEach((b, i) => {
    const t = b[4], food = FOOD.has(t), sx = b[3] / 4.3, f = front(b), on = food ? 6 : 4, wear = WEAR[floor(chance(i, 12) * WEAR.length)];
    if (f.deep > .5) put(t + (i + floor(chance(i, 9) * 3)) % (KIND[t] || 1), b, 0, 0, .02, { sx, on, far: 70, tint: wear }); else if (f.deep) put(t + (t === 'silk' ? i % 2 : 0) + '_flat', b, 0, 0, .02, { sx, on, far: 60, tint: wear });
    if (f.deep) put('shutter', b, 0, 0, .02, { sx, on: 7 - on, far: 120, tint: wear });
  });
  // over the shops: their signs (gwangjang-signs.js; the letters are written by kit/signs.js), and here what is not a letter: louvres, discs, ripples, pictures of the food
  for (const { s, at, W, bays, disc, u } of hung()) {
    if (!alone && !bays.some(i => BAYS[i][5])) continue; // the game's own board of that shop hangs here
    const o = s[4], sx = W / 4.3; put('fascia', at, 0, FOOT + HIGH, .02, { sx, far: 160 });
    if (o.w) put('waves', at, o.w * (W / 2 - WAVES / 2 - .02), FOOT, .02 + DEEP + .008, { far: 90 }); if (o.pic) put('fruits', at, W / 2 - .48, FOOT, .02 + DEEP + .008, { far: 90 });
    if (disc) { const form = disc[0], d = { far: 150 }, ring = form === 'ring'; put('disc', at, u, DISC, .02, d); put(ring ? 'disc_ring' : form === 'top' ? 'disc_top' : 'disc_full', at, u, DISC, .02, { ...d, tint: tint(disc[1]) }); if (form === 'bulb') put('disc_bulbs', at, u, DISC, .02, { far: 90 }); }
    for (const i of bays) if (FOOD.has(BAYS[i][4])) { const b = BAYS[i], v = front(b); put('dishes', b, 0, FOOT - .47, .02, { sx: b[3] / 4.3, on: 6, far: 70 }); if (v.staffed && i % 3 !== 1) put('menu' + (b[4] === 'pancake' ? 0 : b[4] === 'yukhoe' ? 1 : 2), b, (i % 2 ? 1 : -1) * (b[3] / 2 - .3), .72, .1, { far: 70 }); }
  }
  CARTS.forEach((c, i) => { put('stall' + [0, 1, 2, 0, 2, 1, 1][i % 7], [c[0], c[1], c[2] + (i % 2 ? PI : 0)], 0, 0, 0, { on: 6, far: 120 }); put('cover0', c, 0, 0, 0, { on: 1, far: 120 }); });
  BEEF.forEach(b => put('beefbar', b, 0, 0, 0, { far: 120 })); STALLS.forEach((s, i) => put('canopy', [s[0], s[1], s[2]], 0, 0, 0, { far: 140 }));
  roofs().forEach((q, i) => { put('roof', q, 0, 0, 0, { sz: q[3] / 8.2, far: 400 }); if (i % 2 && !(q[0] > 2033 && q[0] < 2051 && q[1] < -424)) put('post', q, 2.3, 0, (i % 4 > 1 ? 1 : -1) * (q[3] / 2 - .22), { far: 160 }); if (i % 6 === 2) put('exit', [q[0], q[1], q[2] + PI / 2], 0, 3.98, 0, { far: 90 }); });
  HALLS.forEach(([at], i) => put('roof_hall' + i, [...at, 0], 0, 0, 0, { sx: 2, sy: 2, sz: 2, far: 400 }));
  GATES.map(gateFrame).forEach((g, i) => { const G = GATES[i], sx = g.wide / 13; put('gate_' + G.form, g.at, 0, 0, 0, { sx, far: 500 }); for (const e of [-1, 1]) put('plate' + ['북1문', '북2문', '동문', '남1문', '남2문', '남3문'].indexOf(G.name), g.at, e * (g.wide / 2 - .1), 3.0, .36, { far: 120 }); if (G.banner || i === 2) put('gate_cloth', g.at, 0, G.form === 'b' ? 4.95 : 4.5, .3, { sx: sx * .95, far: 220 }); });
  return list;
}
