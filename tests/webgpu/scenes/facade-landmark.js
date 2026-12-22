// Far boxes, sign letters, projecting signs and the landmark patches.
import { json } from '../kit.js';
import { blocks, camera, converted, daylight, picture, steady, steadySlopes, streetMaterials } from './facade-kit.js';
import { prepareLandmarkMaterial } from '/src/surface-highlights.js';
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
  ];
  list.forEach(([name, more, id, frontage], i) => {
    const m = new T.MeshStandardMaterial({ name, color: C, roughness: .4, metalness: .2, emissive: 0x443322, ...more }), g = new T.BoxGeometry(8, 14, 8);
    prepareLandmarkMaterial(m, undefined, time, frontage, id);
    const mesh = new T.Mesh(g, converted(T, m)); mesh.position.set((i % 8) * 11 - 38, 7, -(i / 8 | 0) * 22); scene.add(mesh);
  });
  const ashlar = patchedBy(T, { vertexColors: true, roughness: .8 }, s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', S.vCommon).replace('#include <project_vertex>', S.vProj);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', S.fCommon).replace('#include <color_fragment>', S.fColor).replace('#include <roughnessmap_fragment>', S.fRough).replace('#include <normal_fragment_maps>', S.fNorm);
  });
  const stone = new T.Mesh(blocks(T, [{ x: 0, z: 0, w: 30, d: 8, h: 9, c: [.6, .56, .5] }]), converted(T, ashlar)); stone.position.set(0, 0, 24); scene.add(stone);
  daylight(T, scene);
  return { scene, views: [['front', camera(T, [.3, 14.3, 62.4], [0, 6, 0], 70)], ['corner', camera(T, [46, 24, 40], [0, 4, -4], 60), () => { time.value = 9; }], ['close', camera(T, [-14, 5, 14], [-26, 7, 0], 60)], ['stone', camera(T, [3, 3, 38], [0, 4, 24], 50)]] };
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
  daylight(T, scene);
  return { scene, views: [['front', camera(T, [0, 8, 22], [0, 6, 0])], ['side', camera(T, [16, 4, 14], [0, 6, 0])]] };
}
export default { hlod, letters, projecting, landmarks, merged };
