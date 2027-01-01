// The realistic people: skin, eyes, teeth, lashes, cloth and hair from public/people/materials.js on a small rig.
// The shapes are stand-ins. They carry every attribute the packs have, so the shader text runs in full.
import { W, H } from '../kit.js';
import { camera, converted, picture, steadySlopes } from './facade-kit.js';

const wave = (x, f, p = 0) => .5 + .5 * Math.sin(6.2832 * (x * f + p));
const n = value => ({ value });

function rig(T) {
  const hip = new T.Bone(), chest = new T.Bone(); chest.position.y = .5; hip.add(chest); hip.updateMatrixWorld(true);
  return { hip, chest, skeleton: new T.Skeleton([hip, chest]) };
}
// A patch of a round surface with the attributes of the packs.
function patch(T, seed) {
  const g = new T.SphereGeometry(.5, 26, 20).toNonIndexed(), P = g.attributes.position, U = g.attributes.uv, count = P.count, own = { color: [], point: [], lid: [], strand: [], skinIndex: [], skinWeight: [] };
  for (let i = 0; i < count; i++) {
    const x = P.getX(i) + .5, y = P.getY(i) + .5, up = Math.min(1, Math.max(0, y));
    own.color.push(wave(x, 1, seed), .4 + .4 * wave(y, 1), .3 + .7 * y, 1);
    own.point.push(Math.round(x * 15) + Math.round(y * 15) * 16);
    own.lid.push(wave(x, 1.5), wave(y, 1.5), wave(x + y, 1), .2 + .75 * wave(x - y, .8));
    own.strand.push(.2, -1, .1); own.skinIndex.push(0, 1, 0, 0); own.skinWeight.push(1 - up, up, 0, 0);
  }
  for (const [k, size] of [['color', 3], ['point', 1], ['lid', 4], ['strand', 3], ['skinWeight', 4]]) {
    const from = k === 'color' ? own.color.filter((_, i) => i % 4 < 3) : own[k];
    g.setAttribute(k, new T.Float32BufferAttribute(from, size));
  }
  g.setAttribute('skinIndex', new T.Uint16BufferAttribute(own.skinIndex, 4)); U.needsUpdate = true;
  return g;
}
function moves(T) {
  // seven expressions of 4096 points, then their normals
  const px = new Float32Array(256 * 224 * 4); for (let i = 0; i < 7 * 4096 * 2; i++) { const p = i % 4096, k = i >> 12; px[i * 4] = .02 * Math.sin(p * .3 + k); px[i * 4 + 1] = .02 * Math.cos(p * .2 + k); px[i * 4 + 2] = .03 * Math.sin(p * .11 + k * 2); }
  const t = new T.DataTexture(px, 256, 224, T.RGBAFormat, T.FloatType); t.needsUpdate = true; return t;
}

async function people(T) {
  const { createMaterials } = await import('/public/people/materials.js'), M = createMaterials(T);
  const colour = picture(T, 64, (x, y) => [.62 + .1 * wave(x, 3), .45 + .1 * wave(y, 3), .36, .5 + .5 * wave(x, 2)], { srgb: true }), older = picture(T, 64, (x, y) => [.5 + .2 * wave(x, 5), .4, .33 + .1 * wave(y, 4), 1], { srgb: true });
  const fine = picture(T, 64, (x, y) => [.46 + .08 * wave(x, 2), .46 + .08 * wave(y, 2), .5 + .3 * wave(x - y, 2), 1]), marks = picture(T, 64, (x, y) => [.4 * wave(x, 4), .5 * wave(y, 4), .4 * wave(x + y, 3), 1]);
  const strand = picture(T, 64, (x, y) => [wave(x, 6), .55 + .45 * wave(x, 6), .5, 1]), relief = picture(T, 64, (x, y) => [.45 + .1 * wave(x, 3), .45 + .1 * wave(y, 3), .95, 1]);
  const face = { uMoves: n(moves(T)), uMood: n([.4, .3, .1, 0]), uMood2: n([.1, .2, .1, .8]), uLife: n([.05, .02, .37, 1]), uFit: n(1) };
  const list = [
    M.skin({ map: colour, old: older, fine, tile: 6, hair: [.03, .02, .015], tone: [1, .95, .9], age: .7, crease: .6, lips: [.9, .5, .5], marks, cheek: { freckles: .6, blush: .5 }, moles: [[.4, .5, .03, 1]], stubble: .5, nails: [.6, .1, .1], face }),
    M.eyes({ map: colour, size: .3, face }), M.teeth({ age: .4, face }),
    M.cloth({ map: colour, normalMap: relief, fine, tile: 8, amount: .8, fuzz: .7, rough: .85, tint: [.4, .5, .7], lift: .01 }),
    M.hair({ map: strand, colour: [.06, .04, .03] }), M.hair({ map: strand, colour: [.12, .07, .04], soft: true }),
    M.lash({ map: strand, colour: [.02, .015, .01], opacity: .9, cell: [.25, .25, .5, .5], near: .002, face }),
  ];
  const scene = new T.Scene(), rigs = [];
  scene.background = new T.Color(.45, .55, .65); scene.add(new T.HemisphereLight(0xbfd4ff, 0x7a6a55, 1.2));
  const sun = new T.DirectionalLight(0xfff0dd, 2.2); sun.position.set(4, 6, 7); scene.add(sun);
  list.forEach((m, i) => {
    const patched = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { patched(s, r); steadySlopes(s); }; m.alphaToCoverage = false;
    const mesh = new T.SkinnedMesh(patch(T, i * .13), converted(T, m)), r = rig(T); mesh.add(r.hip); mesh.bind(r.skeleton); mesh.frustumCulled = false;
    mesh.position.set((i % 4) * 1.05 - 1.55, i < 4 ? .55 : -.55, 0); mesh.scale.setScalar(.95); scene.add(mesh); rigs.push(r);
  });
  const set = (t, bend, eye = 0) => () => { M.clock.value = t; for (const r of rigs) r.chest.rotation.set(0, bend, bend * .6); face.uMood.value[0] = eye; scene.updateMatrixWorld(true); };
  const front = camera(T, [0, 0, 4.2], [0, 0, 0], 40), side = camera(T, [2.6, 1.2, 2.6], [0, 0, 0], 40);
  return { scene, views: [['still', front, set(0, 0)], ['bent and talking', front, set(3.7, .5, .8)], ['from the side', side, set(8.2, -.4)]] };
}

// The same people drawn as one crowd: joints and settings in textures, a draw list shared by all.
async function crowd(T, gl, renderer) {
  if (!gl) await import('/src/webgpu/draw-lists.js');
  const { createBatches, LIVE_BONES } = await import('/public/people/batch.js'), { BALLS } = await import('/public/people/ground.js');
  const one = (fill, srgb) => picture(T, 64, fill, { srgb }), many = (name, slot, fill, srgb) => ({ name, at: slot, texture: n(picture(T, 64, fill, { layers: 3, srgb })) });
  const colour = (x, y, l = 0) => [.5 + .2 * wave(x, 3 + l), .42 + .1 * wave(y, 3), .36, .5 + .5 * wave(x, 2)], relief = (x, y, l = 0) => [.45 + .1 * wave(x, 3 + l), .45 + .1 * wave(y, 3), .95, 1];
  const plain = { eye: one(colour, true), hairline: one((x, y) => [wave(x, 6), wave(x, 6, .3), .5, 1]), strand: one((x, y) => [wave(x, 6), .55 + .45 * wave(x, 6), .5, 1]), marks: one((x, y) => [.4 * wave(x, 4), .5 * wave(y, 4), .4, 1]), 'weave-pores': one(relief) };
  const art = { plain: k => plain[k], skin: many('uSkins', 'at_skin', colour, true), old: many('uOlds', 'at_old', colour, true), weave: many('uWeaves', 'at_weave', relief), big: { c: many('bigC', 'at_big', colour, true), n: many('bigN', 'at_big', relief) }, small: { c: many('smallC', 'at_small', colour, true), n: many('smallN', 'at_small', relief) } };
  const live = 3, sizes = Object.fromEntries(['skin', 'eyes', 'teeth', 'lash', 'cloth', 'prop', 'hair', 'far'].map(k => [k, [4000, 4000]]));
  const B = createBatches({ THREE: T, renderer, live, people: 6, sizes, art }); B.look.uMoves.value = moves(T);
  const kinds = ['skin', 'eyes', 'teeth', 'cloth', 'hair', 'lash', 'prop'], settings = {
    skin: { uTone: [1, .95, .9], uLips: [.9, .5, .5], uHair: [.03, .02, .015], uTile: 6, uAge: .6, uCrease: .6, uMark: [.5, .6, .2, .5], uNail: [.6, .1, .1, 1], at_skin: 1, at_old: 2 },
    eyes: { uIris: [.1, .055, .032], uIrisR: .46 }, teeth: { uAge: .4 }, cloth: { uTint: [.4, .5, .7], uTile: 8, uAmt: .8, uFuzz: .7, uLift: .01, roughness: .85, at_big: -1, at_small: 1, at_weave: 2, uPattern: 1, uCuff: .05 },
    hair: { uHair: [.12, .07, .04] }, soft: { uHair: [.12, .07, .04] }, lash: { uInk: [.02, .015, .01], uAmount: [.9, .6], uCell: [.25, .25, .5, .5], uNear: .002 },
  };
  const ranges = kinds.map((k, slot) => {
    const g = patch(T, slot * .13), count = g.attributes.position.count, of = (name, size, scale, A, pad = 0) => { const a = new A(count * (size + pad)), from = g.attributes[name].array; for (let i = 0; i < count; i++) for (let c = 0; c < size + pad; c++) a[i * (size + pad) + c] = c < size ? Math.round(from[i * size + c] * scale) : scale; return a; };
    const position = Float32Array.from(g.attributes.position.array), tag = new Uint16Array(count * 2); for (let i = 0; i < count; i++) { position[i * 3] += (slot % 3) * 1.05 - 1.05; position[i * 3 + 1] += .55 - Math.floor(slot / 3) * 1.1; tag[i * 2] = slot + 1; tag[i * 2 + 1] = k === 'hair' ? i % 2 : g.attributes.point.array[i]; }
    return B.stores[k].put({ position, normal: of('normal', 3, 127, Int8Array, 1), uv: k === 'prop' ? Float32Array.from(g.attributes.uv.array) : of('uv', 2, 65535, Uint16Array), color: k === 'prop' ? of('color', 3, 65535, Uint16Array, 1) : of('color', 3, 255, Uint8Array, 1), joints: Uint8Array.from(g.attributes.skinIndex.array), weights: of('skinWeight', 4, 255, Uint8Array), tag, lid: of('lid', 4, 255, Uint8Array), pat: Int16Array.from({ length: count * 4 }, (_, i) => Math.round(g.attributes.uv.array[(i >> 2) * 2 + i % 2] * .6 * 16383)), finish: Float32Array.from({ length: count * 4 }, (_, i) => [.5, .2, .3, 0][i % 4]), strand: of('strand', 3, 127, Int8Array, 1), index: Uint32Array.from({ length: count }, (_, i) => i) });
  });
  const farShape = (() => { const g = patch(T, .4), count = g.attributes.position.count, joints = new Uint8Array(count * 4), color = new Uint8Array(count * 4), normal = new Int8Array(count * 4); for (let i = 0; i < count; i++) { joints.set([0, 1, Math.round(g.attributes.skinWeight.array[i * 4] * 255), 0], i * 4); color.set([200, 120 + i % 80, 90, 230], i * 4); for (let c = 0; c < 3; c++) normal[i * 4 + c] = Math.round(g.attributes.normal.array[i * 3 + c] * 127); } return B.stores.far.put({ position: g.attributes.position.array, normal, color, joints, index: Uint32Array.from({ length: count }, (_, i) => i) }); })();
  const J = B.joints.image.data, put = (row, bone, angle, x, y, z) => J.set([Math.cos(angle), 0, Math.sin(angle), x, 0, 1, 0, y, -Math.sin(angle), 0, Math.cos(angle), z], (row * LIVE_BONES + bone) * 12);
  const bake = new Float32Array(27 * 3 * 4 * 2); for (let step = 0; step < 2; step++) for (let b = 0; b < 27; b++) bake.set([1, 0, 0, step * .2, 0, 1, 0, .5, 0, 0, 1, 0], (step * 27 + b) * 12);
  const baked = new T.DataTexture(bake, 81, 2, T.RGBAFormat, T.FloatType); baked.needsUpdate = true; B.bake.value = baked;
  B.setRigs([{ bones: BALLS.map(([name, side], i) => ({ name: side ? `${name}.${side}` : name, bindP: [.1 * i - .4, .1, .05 * i] })) }], BALLS.map(([name, side]) => side ? `${name}.${side}` : name));
  for (let row = 0; row < 2; row++) { kinds.forEach((k, i) => settings[k] && B.set(row, i + 1, settings[k], B.layouts[k])); B.set(row, 0, { uMood: [.4 * row, .3, .1, 0], uMood2: [.1, .2, .1, .8], uLife: [.05, .02, .37 + row * .2, 1], uFit: 1 }, B.layouts.face); }
  kinds.forEach((k, i) => B.stores[k].show([ranges[i], 1, ranges[i], 0])); B.stores.soft.show([ranges[4], 1]);
  const P = B.place.image.data; [[-1.8, 1.7, 0], [.2, 1.7, 1], [1.8, 1.7, 0]].forEach(([x, y, own], i) => P.set([0, 1, .3 * i, own ? 1 : 0, x, y, 0, 0, Math.cos(i), Math.sin(i), .8, 0, 0, 0, 0, 1], i * 16)); P.set([.5], 2 * 16 + 7); P.set([.3 + 4, .6], 2 * 16 + 8); /* the third one leans (levels.js lean) */ B.place.needsUpdate = true;
  P.set([.3, 1, 0, 0, -.4, -1.3, .6, 0, 1, 0, 1, 0], 3 * 16); P.set([.7, 1, 0, 0, 1.2, -1.3, .4, 0, .8, .6, 1, 0], 4 * 16);
  B.lists.far = [farShape, 0, farShape, 1, farShape, 2]; B.stores.ground.show([B.square, 3, B.square, 4]);
  const scene = new T.Scene(); scene.background = new T.Color(.45, .55, .65); scene.add(new T.HemisphereLight(0xbfd4ff, 0x7a6a55, 1.2), B.group); const sun = new T.DirectionalLight(0xfff0dd, 2.2); sun.position.set(4, 6, 7); scene.add(sun);
  for (const k in B.stores) { const m = B.stores[k].mesh, patched = m.material.onBeforeCompile; m.material.onBeforeCompile = (s, r) => { patched(s, r); if (m.material.isMeshStandardMaterial) steadySlopes(s); }; m.material.alphaToCoverage = false; m.material = converted(T, m.material); }
  const pose = (t, bend) => () => { B.clock.value = t; for (let row = 0; row < 2; row++) for (let b = 0; b < LIVE_BONES; b++) put(row, b, b % 66 === 1 ? bend : row * .4, row * 1.6 - .8, 0, row * -1.2); B.joints.needsUpdate = true; };
  return { scene, views: [['two people', camera(T, [0, .4, 8], [0, .4, 0], 40), pose(1, 0)], ['bent', camera(T, [2.5, 1.8, 7], [0, .4, 0], 40), pose(5, .5)]] };
}
export default { people, crowd };
