// Far boxes, sign letters, projecting signs and the landmark patches.
import { json } from '../kit.js';
import { blocks, camera, converted, daylight, picture, steady, steadySlopes, streetMaterials } from './facade-kit.js';
import { eveningFill, eveningWall, prepareLandmarkMaterial, windowRates } from '/src/surface-highlights.js';
import { lightPalace, prepareNight } from '/src/landmarks/night.js';
import { flowChannel, flowSheet, jetGeometry, jetMaterial, useThree } from '/public/app-ext/fountains.js';
import { mergeLandmarkGlb } from '/src/landmarks/merge-glb.js';
import { getSignAtlas, getSignMaterial, setSignFinish } from '/src/sign-glyphs.js';

const patchedBy = (T, options, patch) => Object.assign(new T.MeshStandardMaterial(options), { onBeforeCompile: patch });

async function hlod(T) {
  const { SH, u } = await streetMaterials(T), scene = new T.Scene(), head = '#include <common>\nuniform float uNight;varying vec3 vHw,vHn;varying vec2 vRoof;varying vec4 vBlock;varying vec2 vSize;';
  const m = patchedBy(T, { roughness: .94, metalness: .04 }, s => {
    s.uniforms.uNight = u.uNight; s.uniforms.uWindowRates = u.uWindowRates;
    s.vertexShader = s.vertexShader.replace('#include <common>', head).replace('#include <project_vertex>', SH.hlod[0] + '\n#include <project_vertex>');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', head + 'uniform vec4 uWindowRates;').replace('#include <color_fragment>', '#include <color_fragment>\n' + SH.hlod[1]).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + SH.hlod[2]);
    steadySlopes(s);
  });
  const im = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1, 1, 3, 1).translate(0, .5, 0), converted(T, m), 60), at = new T.Matrix4(), q = new T.Quaternion(), c = new T.Color();
  for (let i = 0; i < 60; i++) {
    at.compose(new T.Vector3(i % 10 * 60 - 300, 0, -(i / 10 | 0) * 90 - 60), q.setFromAxisAngle(new T.Vector3(0, 1, 0), i * .37), new T.Vector3(24 + i % 5 * 5, 12 + i * 7 % 60, 20 + i % 3 * 8));
    im.setMatrixAt(i, at);
    c.setRGB(.35 + i % 4 * .1, .4, (Math.floor((.3 + i % 3 * .1) * 4096) * 8 + i % 8) / 32768); im.setColorAt(i, c);
  }
  scene.add(im); daylight(T, scene);
  const low = camera(T, [0, 40, 160], [0, 20, -200]), high = camera(T, [-200, 220, 260], [0, 0, -260], 45);
  return { scene, views: [['day', low, () => { u.uNight.value = steady.value = 0; }], ['dusk', low, () => { u.uNight.value = .55; }], ['night', high, () => { u.uNight.value = steady.value = 1; }]] };
}

async function letters(T) {
  const { SH } = await streetMaterials(T), scene = new T.Scene(), atlas = getSignAtlas();
  setSignFinish(SH.lettering);
  const pos = [], nor = [], uv = [], col = [], em = [], idx = [];
  [...'약국 KOREA 서울 ABC 123'].forEach((ch, i) => {
    const r = atlas.uv(atlas.glyph(ch), []), x = i % 8 * 1.1 - 4.2, y = 2.2 - (i / 8 | 0) * 1.3, k = pos.length / 3;
    [[0, 0], [1, 0], [1, 1], [0, 1]].forEach(([a, b]) => { pos.push(x + a, y + b, 0); nor.push(0, 0, 1); uv.push(a ? r[2] : r[0], b ? r[1] : r[3]); col.push(.3 + .2 * (i % 4), .9 - .2 * (i % 3), .4); em.push(i % 5 / 4); });
    idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
  });
  atlas.flush();
  const g = new T.BufferGeometry(), put = (k, a, s) => g.setAttribute(k, new T.BufferAttribute(new Float32Array(a), s));
  put('position', pos, 3); put('normal', nor, 3); put('uv', uv, 2); put('color', col, 3); put('aSgEm', em, 1); g.setIndex(idx);
  const m = getSignMaterial(.4), mesh = new T.Mesh(g, converted(T, m));
  // The atlas belongs to the other Three build on the test page. Hand over its bytes.
  const t = m.map, own = new T.DataTexture(t.image.data, t.image.width, t.image.height, T.RedFormat);
  Object.assign(own, { minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, generateMipmaps: true, needsUpdate: true }); m.map = own;
  scene.add(mesh); daylight(T, scene);
  return { scene, views: [['front', camera(T, [0, 1, 6], [0, 1, 0]), () => { m.userData.uSgT.value = 1.3; }], ['slanted', camera(T, [6, 0, 5], [0, 1, 0]), () => { m.userData.uSgT.value = 7; }]] };
}

async function projecting(T) {
  const { SH } = await streetMaterials(T), scene = new T.Scene(), p = SH.projSign;
  const m = Object.assign(new T.MeshLambertMaterial({ vertexColors: true, emissive: 0x332211 }), { onBeforeCompile: s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + p[0]).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + p[1]);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + p[2]).replace('#include <color_fragment>', '#include <color_fragment>\n' + p[3]).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + p[4]);
  } });
  const box = new T.BoxGeometry(.6, 1, .27).translate(.45, .5, 0); box.setAttribute('color', new T.BufferAttribute(new Float32Array(72).fill(1.1), 3));
  const im = new T.InstancedMesh(box, converted(T, m), 12), at = new T.Matrix4(), q = new T.Quaternion(), c = new T.Color();
  for (let i = 0; i < 12; i++) { at.compose(new T.Vector3(i % 6 * 1.2 - 3.4, (i / 6 | 0) * 2.6, 0), q.setFromAxisAngle(new T.Vector3(0, 1, 0), i * .1), new T.Vector3(1, 1.6 + i % 3 * .4, 1)); im.setMatrixAt(i, at); im.setColorAt(i, c.setRGB(.2 + i % 3 * .2, .5, .7 - i % 4 * .15)); }
  scene.add(im); daylight(T, scene);
  return { scene, views: [['front', camera(T, [0, 2, 8], [0, 2, 0])], ['side', camera(T, [5, 1, 4], [0, 2, 0])]] };
}

// Every named landmark patch on one tower each.
async function landmarks(T) {
  const { maps, SH } = await streetMaterials(T), meta = await json('/public/data/landmarks-meta.json'), scene = new T.Scene(), time = { value: 2 };
  const front = picture(T, 64, (x, y) => [.3 + .5 * x, .4 + .3 * y, .5, 1]);
  const find = (o, k, d = 0) => { if (!o || typeof o !== 'object' || d > 4) return null; if (o[k]) return o[k]; for (const v of Object.values(o)) { const r = find(v, k, d + 1); if (r) return r; } return null; };
  const S = find(meta, 'ashlar'), C = 0x9a8f80, list = [
    ['Curtainwall glass', {}, ''], ['Masonry', {}, ''], ['Pearl glazing', maps, ''], ['Station screens', maps, ''], ['Station dial', maps, ''], ['Sky glazing', maps, 'x', front], ['JonggakStone', {}, ''],
    ['stone', {}, 'gyeongju-cheomseongdae'], ['Timber_Dancheong', {}, 'jongmyo'], ['hall', {}, 'gwangmyeong-ktx'], ['DaejeonKorailTowers_panel', {}, 'daejeon-korail-towers'], ['gochang_panel', {}, 'gochang-dolmen-park'], ['mandaeru_panel', {}, 'andong-byeongsanseowon-mandaeru'], ['roof', {}, 'changdeokgung-donhwamun'], ['x_panel', {}, 'buyeo-naseong-east-gate'],
    ['Jonggak_Glazing', maps, 'jongno-tower'],
  ];
  if (T.MeshStandardNodeMaterial && (await import('/src/webgpu/ports/facade.js')).patched.some(([is]) => is({ fragmentShader: 'uniform float uFacadeFill;' }))) throw new Error('a landmark is taken for a wall of the city');
  list.forEach(([name, more, id, frontage], i) => {
    const m = new T.MeshStandardMaterial({ name, color: C, roughness: .4, metalness: .2, emissive: 0x443322, ...more }), g = new T.BoxGeometry(8, 14, 8);
    prepareLandmarkMaterial(m, undefined, time, frontage, id);
    eveningWall(m);
    const mesh = new T.Mesh(g, converted(T, m)); mesh.position.set((i % 8) * 11 - 38, 7, -(i / 8 | 0) * 22); scene.add(mesh);
  });
  const ashlar = patchedBy(T, { vertexColors: true, roughness: .8 }, s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', S.vCommon).replace('#include <project_vertex>', S.vProj);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', S.fCommon).replace('#include <color_fragment>', S.fColor).replace('#include <roughnessmap_fragment>', S.fRough).replace('#include <normal_fragment_maps>', S.fNorm);
  });
  const stone = new T.Mesh(blocks(T, [{ x: 0, z: 0, w: 30, d: 8, h: 9, c: [.6, .56, .5] }]), converted(T, ashlar)); stone.position.set(0, 0, 24); scene.add(stone);
  daylight(T, scene);
  return { scene, views: [['front', camera(T, [.3, 14.3, 62.4], [0, 6, 0], 70)], ['corner', camera(T, [46, 24, 40], [0, 4, -4], 60), () => { time.value = 9; }], ['close', camera(T, [-14, 5, 14], [-26, 7, 0], 60)], ['stone', camera(T, [3, 3, 38], [0, 4, 24], 50)],
    ['Jongno entrance', camera(T, [40, 1.5, -13], [39, 1.3, -18], 54)],
    ['evening', camera(T, [.3, 14.3, 62.4], [0, 6, 0], 70), () => { eveningFill.value = .05; }]] };
}

// Two merged landmarks share a program and must keep their own roughness, colours and maps.
async function merged(T) {
  const { maps } = await streetMaterials(T), scene = new T.Scene();
  for (const side of [0, 1]) {
    const group = new T.Group(), all = new Set();
    for (let i = 0; i < 4; i++) {
      const map = maps.map.clone(); map.repeat.set(1 + i, 1 + side * 2); map.needsUpdate = true;
      const m = new T.MeshStandardMaterial({ map, color: side ? 0xbb8866 : 0x88aacc, roughness: .2 + i * .2, metalness: i % 2 * .5, emissive: new T.Color(.03 * i, .02 * side, .04) });
      if (i > 1) prepareLandmarkMaterial(m, true);
      const o = new T.Mesh(new T.BoxGeometry(4, 6, 4), m); o.geometry.clearGroups(); o.position.set(i * 5 - 8, 3 + side * 7, -side * 2); group.add(o); all.add(m);
    }
    if (mergeLandmarkGlb(group, all) !== 3) throw new Error('the parts did not merge');
    if (T.MeshStandardNodeMaterial) for (const o of group.children) o.material = converted(T, o.material);
    scene.add(group);
  }
  // A tower: the wall in vertex colours without a picture, windows with pictures, lamps without either.
  const tower = new T.Group(), all = new Set(), glow = maps.map.clone(); glow.needsUpdate = true;
  [{ vertexColors: true, roughness: .8 }, { map: maps.map, emissiveMap: glow, emissive: new T.Color(.5, .5, .4), roughness: .15 }, { color: 0xffffff, emissive: new T.Color(.9, .6, .2) }].forEach((options, i) => {
    const o = new T.Mesh(new T.BoxGeometry(3, 5, 3), new T.MeshStandardMaterial(options)); o.geometry.clearGroups(); o.position.set(i * 3.4 - 3.4, 2.5, 5); all.add(o.material);
    if (!i) { o.geometry.setAttribute('color', new T.BufferAttribute(new Uint8Array(72).map((_, k) => [170, 90, 60][k % 3]), 3, true)); o.castShadow = o.receiveShadow = true; } else o.material._em = 1;
    o.userData = { standardCount: 24, detailWithin: 170 };
    tower.add(o);
  });
  if (mergeLandmarkGlb(tower, all) !== 2) throw new Error('the tower did not merge');
  if (T.MeshStandardNodeMaterial) for (const o of tower.children) o.material = converted(T, o.material);
  scene.add(tower);
  daylight(T, scene);
  return { scene, views: [['front', camera(T, [0, 8, 22], [0, 6, 0])], ['side', camera(T, [16, 4, 14], [0, 6, 0])]] };
}

// Floodlit brick, painted lamp pools on stone, and tower rooms that follow the hour.
async function night(T) {
  const { maps } = await streetMaterials(T), scene = new T.Scene(), box = new T.BoxGeometry(10, 16, 8).translate(0, 8, 0);
  box.clearGroups();
  const put = (id, name, geometry, x) => {
    const group = new T.Group(), m = new T.MeshStandardMaterial({ name, map: maps.map, color: 0xaa8866, roughness: .8, emissive: 0xccaa77 });
    if (id === 'parc1') { m.vertexColors = true; m.map = null; m.emissive.set(0); }
    group.add(new T.Mesh(geometry, m)); group.updateMatrixWorld(true);
    if (prepareNight({ id }, group) === 0 && name !== 'Stone_Lead_and_Joinery') throw new Error(id + ' was not prepared');
    for (const o of group.children) if (o.geometry.index.count) { o.material = converted(T, o.material); o.position.x += x; } else o.visible = false;
    scene.add(group);
  };
  put('myeongdong-cathedral', 'Brickwork', box, -14);
  put('sungnyemun', 'Granite facade', box, 0);
  // A slated roof, and a surveyed palace gate with its eaves.
  const roof = new T.BoxGeometry(9, 1, 9).rotateX(.8).translate(0, 20, 0), gate = new T.Group();
  roof.clearGroups();
  put('myeongdong-cathedral', 'Stone_Lead_and_Joinery', roof, -14);
  const paint = new T.MeshStandardMaterial({ map: maps.map, color: 0xaa8866, roughness: .8 });
  for (const geometry of [new T.BoxGeometry(8, 7, 6).translate(0, 3.5, 0), new T.BoxGeometry(12, .6, 10).translate(0, 8, 0)]) { geometry.clearGroups(); gate.add(new T.Mesh(geometry, paint)); }
  gate.position.set(.3, .37, 14); gate.updateMatrixWorld(true);
  if (lightPalace('gwanghwamun', gate) !== 1) throw new Error('the palace gate was not prepared');
  for (const o of gate.children) { o.material = converted(T, paint); o.onBeforeRender = () => {}; o.material.emissiveIntensity = 1; }
  scene.add(gate);
  const pos = [], nor = [], col = [], idx = [];
  // Two walls: offices, and a block that stands where the hotel is.
  for (const [ox, oz, wide] of [[0, 0, 1.62 * 6], [46, 53, 3.6 * 3]]) for (let f = 0; f < 5; f++) {
    const k = pos.length / 3, y = f * 4;
    pos.push(ox, y, oz, ox + wide, y, oz, ox + wide, y + 2.8, oz, ox, y + 2.8, oz);
    for (let i = 0; i < 4; i++) { nor.push(0, 0, 1); col.push(.3, .4, .5); }
    idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  const g = new T.BufferGeometry();
  for (const [k, a] of [['position', pos], ['normal', nor], ['color', col]]) g.setAttribute(k, new T.BufferAttribute(new Float32Array(a), 3));
  g.setIndex(idx);
  put('parc1', 'InsulatedGlass', g, 9);
  daylight(T, scene);
  const evening = () => { windowRates.value = [.5, .16, .76, .9]; }, late = () => { windowRates.value = [.1, .1, .3, .3]; };
  return { scene, views: [['evening', camera(T, [.7, 9.3, 40], [.2, 8.1, 0], 55), evening], ['late', camera(T, [14, 9, 18], [14, 9, 0], 60), late], ['hotel', camera(T, [60, 9, 74], [60, 9, 53], 55), evening]] };
}

// Upright jets, arcs, splashes and mist, the sliding cascade sheet and the history channel.
async function fountains(T) {
  useThree(T);
  const scene = new T.Scene(), time = { value: 12.3 }, jets = [];
  for (let i = 0; i < 12; i++) jets.push({ at: [i % 4 * 1.4 - 5, 0, (i / 4 | 0) * 1.6], h: 1.6 + i % 3 * .5, phase: i * .7, still: i % 2, glow: i % 3 ? [-1, 0, 0] : [.3, .8, 1], splash: .4 });
  for (let i = 0; i < 6; i++) jets.push({ kind: 1, at: [2, 0, i * .7], h: 3, phase: i, to: [5, 0], glow: [.6, .7, 1], splash: .4 }, { kind: 3, at: [i - 2, .5, -2.6], h: .7, phase: i * 2.7, glow: [.3, .3, .6] });
  const painted = k => picture(T, 256, (x, y) => [.45 + .4 * Math.sin(x * 40 + k) * Math.sin(y * 34), .5 + .3 * Math.sin(x * 23 + y * 9), .55 + .3 * Math.sin(y * 50 + k), 1]);
  const sheet = new T.MeshStandardMaterial({ map: painted(0), emissiveMap: painted(2), emissive: 0x556688, roughness: .3 }), channel = new T.MeshStandardMaterial({ color: 0x5d8fa6, roughness: .2 });
  flowSheet(sheet, time); flowChannel(channel, time);
  const spray = new T.Mesh(jetGeometry(jets), converted(T, Object.assign(jetMaterial(time, 60), { emissiveIntensity: .5 }))); spray.renderOrder = 2;
  const back = new T.Mesh(new T.PlaneGeometry(12, 6).translate(0, 3, -4), converted(T, sheet)), floor = new T.Mesh(new T.PlaneGeometry(16, 10).rotateX(-Math.PI / 2), converted(T, channel));
  scene.add(spray, back, floor);
  daylight(T, scene);
  return { scene, views: [['front', camera(T, [0, 2.2, 11], [0, 1.8, 0])], ['later', camera(T, [6, 1.7, 9], [1, 1.6, 0]), () => { time.value = 13.1; }]] };
}
export default { hlod, letters, projecting, landmarks, merged, night, fountains };
