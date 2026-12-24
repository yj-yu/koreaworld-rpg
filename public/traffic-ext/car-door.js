// 길에 선 거리 차의 운전석 앞문 (번들 밖 모듈, accident.js가 쓴다)
// 거리 차는 교통 팩의 한 덩어리 모델이다. 운전자가 나와 있는 동안만 그 칸을 숨기고 같은 형상을 한 벌 그린다: 문짝은 구워 둔 삼각형 범위
//   (public/data/traffic-parts.json, carjack.js가 빼앗은 차의 문을 여는 것과 같은 자료)로 나누어 경첩을 돌리고, 좌석은 비워 보인다.
// 문 자료가 없는 차(버스, 이륜차, 변형 몇 가지)는 문만 열리지 않는다.
//   const c = openCar(THREE, scene, ag, veil);  c.swing(0..1)  c.step()  c.dispose()
const EMPTY = 2048; // 칸 번호가 이보다 크면 차 셰이더가 빈 좌석을 그린다(scripts/patches/car-cabin.mjs)
const WIDE = 1.12;  // 여닫이가 열리는 각도(라디안), carjack.js showDoor와 같다
const cuts = new WeakMap();
let doors = null;
/** 문 자료를 미리 받는다 */
export const readyDoors = () => (doors ||= fetch(new URL('../data/traffic-parts.json', import.meta.url).href).then(r => (r.ok ? r.json() : null)).then(j => (doors.list = j?.doors || {}), () => (doors.list = {})));

/** 같은 모델의 변형은 삼각형 수로 가린다 */
export function doorOf(model, tris, list) {
  for (const k in list) if (k.startsWith(model + ':') && list[k].tris === tris && list[k].mode === 'swing') return list[k];
  return null;
}
/** 형상의 삼각형 목록을 몸과 문짝으로 나눈다. 꼭짓점 자료는 같이 쓴다 */
export function splitDoor(geo, info) {
  const idx = geo.index, n = idx ? idx.count : geo.attributes.position.count, body = [], leaf = [], [t0, tn] = info ? info.door : [0, 0];
  for (let j = 0; j < n; j++) (j >= t0 * 3 && j < (t0 + tn) * 3 ? leaf : body).push(idx ? idx.getX(j) : j);
  return { body, leaf };
}

export function openCar(THREE, scene, ag, veil) {
  const im = ag.im, src = im.rIM, slot = ag.slot, geo = src.geometry, Inst = geo.attributes.aSig.constructor;
  const info = doorOf(ag.model, (geo.index ? geo.index.count : geo.attributes.position.count) / 3, doors?.list || {});
  if (!cuts.has(geo) || cuts.get(geo).info !== info) cuts.set(geo, { info, ...splitDoor(geo, info) });
  const cut = cuts.get(geo), big = geo.attributes.position.count > 65535, sig = new Inst(new Float32Array(1), 1), color = new THREE.Color(1, 1, 1), one = new THREE.Matrix4();
  if (im.instanceColor) im.getColorAt(slot, color);
  const root = new THREE.Group(), own = [];
  root.name = 'accident-car'; root.matrixAutoUpdate = false; im.getMatrixAt(slot, root.matrix); root.matrixWorldNeedsUpdate = true;
  const part = (list, name) => {
    const g = new THREE.BufferGeometry();
    for (const k in geo.attributes) if (!geo.attributes[k].isInstancedBufferAttribute) g.setAttribute(k, geo.attributes[k]);
    g.setAttribute('aSig', sig);
    if (geo.attributes.aPool) g.setAttribute('aPool', new Inst(new Int16Array(4), 4));
    g.setIndex(new THREE.BufferAttribute(big ? new Uint32Array(list) : new Uint16Array(list), 1));
    const m = new THREE.InstancedMesh(g, src.material, 1);
    m.name = name; m.setMatrixAt(0, one); m.setColorAt(0, color); m.frustumCulled = false; m.castShadow = name !== 'accident-car-door'; m.receiveShadow = true;
    own.push(m); root.add(m); return m;
  };
  // 문이 닫혀 있으면 몸통 하나로 다 그린다: 문짝 몫은 색인 끝에 붙여 두고 열 때만 뺀다
  const whole = part(cut.body.concat(cut.leaf), 'accident-car-body').geometry;
  const leaf = cut.leaf.length ? part(cut.leaf, 'accident-car-door') : null;
  if (leaf) leaf.matrixAutoUpdate = false;
  scene.add(root); veil?.(ag, true);
  const car = {
    root, open: 0, hinged: !!leaf,
    swing(k) {
      car.open = k; if (!leaf) return;
      leaf.visible = k > 0; whole.setDrawRange(0, k > 0 ? cut.body.length : Infinity);
      const a = -WIDE * k * k * (3 - 2 * k), c = Math.cos(a), s = Math.sin(a), [x, , z] = info.at, m = leaf.matrix.elements;
      leaf.matrix.makeRotationY(a); m[12] = x - c * x - s * z; m[14] = z + s * x - c * z; leaf.matrixWorldNeedsUpdate = true;
    },
    // 비상등은 원래 칸의 신호 값을 그대로 따른다
    step() { const v = im.sigA[slot] + 32 * (slot + EMPTY); if (sig.array[0] !== v) { sig.array[0] = v; sig.needsUpdate = true; } },
    dispose() {
      root.removeFromParent();
      // 꼭짓점 자료는 거리 차의 것이다. 내 몫만 지운다
      for (const m of own) { for (const k of Object.keys(m.geometry.attributes)) if (m.geometry.attributes[k] === geo.attributes[k]) m.geometry.deleteAttribute(k); m.geometry.dispose(); m.dispose(); }
      veil?.(ag, false);
    },
  };
  car.swing(0); car.step();
  return car;
}
