// 응급헬기의 몸 (번들 밖 모듈, air-ambulance.js만 쓴다): public/craft/heli-medic, heli-119 형상을 그리기 한 번(그림자까지 두 번)으로 그린다.
// 모는 헬기(app-ext/fleet-aircraft.js)는 몸, 주 로터, 꼬리 로터, 문이 따로라 다섯 번 그린다. 여기서는 한 메시로 합치고 도는 것마다 뼈 하나를 준다.
// 유리는 색의 네 번째 값(투명도)으로 가르고 색인의 끝에 두어, 몸을 다 그린 위에 비친다.
// 그림자에는 멀리 버전을 쓴다. 세부는 일반 버전 그대로라 삼각형은 다 해서 1만 6천 개쯤이다.
import { loadCraft } from '../app-ext/craft-pack.js';

const PARTS = ['main', 'tail', 'door'], REACH = 7.4, GLASS = .55; // 뼈 1, 2, 3. 뼈 0은 몸이다. 기체를 감싸는 공의 반지름(m), 유리의 짙기

const made = new Map(); // 이름 -> 여러 대가 함께 쓰는 형상과 재질 { n 쓰는 수, ready }
/** 형상을 받아 { root, main, tail, door, dispose } 를 만든다. main, tail, door: 돌리거나 미는 뼈 */
export async function loadHeli(THREE, name) {
  let kit = made.get(name); if (!kit) made.set(name, kit = { n: 0, ready: shape(THREE, name) }); kit.n++;
  const drop = () => { if (--kit.n || made.get(name) !== kit) return; made.delete(name); kit.ready.then(k => { k.geo.dispose(); k.paint.dispose(); }, () => {}); };
  try { return put(THREE, await kit.ready, drop); } catch (e) { drop(); throw e; }
}
async function shape(THREE, name) {
  const d = await loadCraft(name), list = [{ at: [0, 0, 0], mesh: d.body, bone: 0 }, ...d.parts.map(p => ({ at: p.at, mesh: p.mesh, bone: PARTS.indexOf(p.name) + 1 })), ...(d.glass ? [{ at: [0, 0, 0], mesh: d.glass, bone: 0, clear: true }] : [])];
  // 색인: 일반 버전을 모두 앞에, 멀리 버전을 모두 뒤에
  const total = list.reduce((n, q) => n + q.mesh.pos.length, 0), pos = new Float32Array(total), norm = new Float32Array(total), col = new Float32Array(total / 3 * 4), skin = new Uint16Array(total / 3 * 4), weight = new Float32Array(total / 3 * 4), near = [], far = []; let o = 0;
  for (const { mesh: m, bone, at, clear } of list) {
    for (let i = 0; i < m.pos.length; i++) pos[o + i] = m.pos[i] + at[i % 3]; norm.set(m.norm, o); const v = o / 3; o += m.pos.length;
    for (let i = v; i < o / 3; i++) { skin[i * 4] = bone; weight[i * 4] = 1; for (let k = 0; k < 3; k++) col[i * 4 + k] = m.col[(i - v) * 3 + k]; col[i * 4 + 3] = clear ? GLASS : 1; }
    const cut = m.near ? m.near * 3 : m.idx.length; for (let i = 0; i < m.idx.length; i++) if (i < cut) near.push(m.idx[i] + v); else if (!clear) far.push(m.idx[i] + v); if (!m.near && !clear) for (const i of m.idx) far.push(i + v);
  }
  const geo = new THREE.BufferGeometry(), put = (g, k, a, n) => g.setAttribute(k, new THREE.BufferAttribute(a, n)), I = [...near, ...far];
  put(geo, 'position', pos, 3); put(geo, 'normal', norm, 3); put(geo, 'color', col, 4); put(geo, 'skinIndex', skin, 4); put(geo, 'skinWeight', weight, 4);
  geo.setIndex(new THREE.BufferAttribute(total / 3 < 65536 ? Uint16Array.from(I) : Uint32Array.from(I), 1));
  const paint = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: .18, roughness: .36, side: THREE.DoubleSide, transparent: true, forceSinglePass: true });
  paint.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nif (vColor.a < .9) roughnessFactor = .08;'); };
  paint.customProgramCacheKey = () => 'air-craft';
  return { list, geo, paint, near, far };
}
function put(THREE, { list, geo, paint, near, far }, drop) {
  const root = new THREE.Group(), body = new THREE.SkinnedMesh(geo, paint), bones = [0, 1, 2, 3].map(() => new THREE.Object3D()), ball = () => new THREE.Sphere(new THREE.Vector3(0, 1.6, -1.6), REACH);
  for (const q of list) bones[q.bone].position.set(...q.at); const rest = bones.map(b => b.position.clone());
  body.add(...bones); body.updateMatrixWorld(true); body.bind(new THREE.Skeleton(bones)); body.name = 'body'; body.castShadow = body.receiveShadow = true; body.boundingSphere = ball(); geo.boundingSphere = ball(); root.add(body);
  body.onBeforeRender = () => geo.setDrawRange(0, near.length); body.onBeforeShadow = () => geo.setDrawRange(near.length, far.length); geo.setDrawRange(0, near.length);
  return {
    root, main: bones[1], tail: bones[2], triangles: (near.length + far.length) / 3,
    /** 왼쪽 문: 바깥으로 side, 뒤로 back 만큼 민다(m) */
    slide(side, back) { bones[3].position.set(rest[3].x + side, rest[3].y, rest[3].z - back); },
    dispose() { root.removeFromParent(); body.skeleton.dispose?.(); drop(); },
  };
}
