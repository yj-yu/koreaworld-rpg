// 번들 밖 모듈(public/app-ext/fleet.js가 부름)
// 직접 모는 차의 세 형상. 거리 차량과 같은 기준이다(src/traffic/index.js): 중화질 이상은 25 m 안에서 디테일, 60 m 안에서 일반, 그 밖은 멀리.
// 저화질은 가까이도 일반을 쓴다. 가벼운 형상은 처음 필요할 때 그 차 것만 받고, 받기 전에는 디테일 형상으로 보인다.
import { wheelRig } from './fleet-wheels.js';
import { dented, overhang, seat, wheelVertices } from './car-dents.js';

/** 0 디테일, 1 일반, 2 멀리. d는 카메라까지 거리(m), zoom은 시야각 60도에서 1 */
export const lightLevel = (d, low, zoom = 1) => (d > 60 * zoom ? 2 : low || d > 25 * zoom ? 1 : 0);

const PARTS = /^(body|door-\d|windscreen|glass|bus-door-\d-(-1|1)|shuttle-interior|soft-top|ambulance-kit|(patrol|em)-(red|blue))$/;

export function carLevels(THREE, model, load, spec) {
  const meshes = [], none = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(0), 3));
  const near = wheelRig(model), own = [], turned = new Map(); // 형상마다 마지막으로 돌린 거리
  let road = 0, wheel = 0, sway, burst;
  // 쉬던 형상도 다시 보일 때 그동안 굴러간 만큼과 지금 조향각을 한 번에 따라잡는다.
  const roll = () => {
    const turn = [near, rig][level];
    if (turn) turn(road - (turned.get(turn) || 0), wheel, sway, burst), turned.set(turn, road);
  };
  model.traverse(o => {
    if (!o.isMesh) return;
    const at = [0, 0, 0]; for (let p = o; p && p !== model; p = p.parent) p.position.toArray().forEach((v, i) => { at[i] += v; });
    meshes.push({ o, geo: [o.geometry], at });
  });
  let level = 0, state = load ? 0 : 3, rig, dead = false;
  const body = model.getObjectByName('body');
  if (near && body) own.push(body.geometry);
  // 찌그러진 자리(car-dents.js). 보이는 거리의 형상만 그때그때 휘고, 나머지는 보일 때 만든다
  let dents = null, bent = [], wheelsOf = [wheelVertices(model)];
  const pick = ({ geo, soft }, n) => (dents && soft?.[n]) || geo[n];
  const dress = () => {
    if (dents && !bent[level]) {
      bent[level] = true;
      for (const m of meshes) {
        if (m.o.isInstancedMesh || !m.geo[level] || m.geo[level] === none) continue;
        const isBody = m.o === body, old = m.soft?.[level];
        // 바퀴를 돌리던 형상에서 다시 만들면 지금 돌아간 각이 그대로 이어진다
        (m.soft ||= [])[level] = dented(THREE, m.geo[level], dents, m.at, isBody ? wheelsOf[level] : null, { high: spec?.height > 2.2, fine: spec?.length > 6 ? .24 : undefined });
        if (old) old.dispose();
      }
    }
    for (const m of meshes) m.o.geometry = pick(m, level);
    const turn = [near, rig][level]; if (turn && body) { turn.aim(body.geometry); }
    roll();
  };
  const show = n => { if (n !== level) { level = n; dress(); } };
  const room = spec && overhang(model, spec);
  return {
    room, // 앞뒤로 눌릴 수 있는 깊이
    get level() { return level; },
    // 바퀴가 돈 각(라디안). 어느 형상을 보이든 이어진다. PC판(tools/pc/world/frame.mjs)도 이 값을 쓴다
    get spin() { return near ? Math.atan2(Math.sin(road / near.radius), Math.cos(road / near.radius)) : null; },
    move(travel, steer, ride, flat) { road += travel; wheel = steer; sway = ride; burst = flat; roll(); },
    want(n) {
      if (state === 2 || !n) return show(state === 2 ? n : 0);
      if (state) return;
      state = 1;
      load().then(([std, far]) => {
        if (dead) return;
        rig = wheelRig(std);
        wheelsOf.push(wheelVertices(std), wheelVertices(far));
        if (rig) own.push(std.getObjectByName('body').geometry);
        for (const { o, geo } of meshes) {
          const at = root => PARTS.test(o.name) && root.getObjectByName(o.name)?.geometry;
          geo.push(at(std) || geo[0], at(far) || none); // 순찰차 글자판, 추진 장치 같은 나머지는 일반까지 그대로, 멀리에서는 뺀다
        }
        state = 2;
      }, () => { state = 3; }); // 못 받으면 디테일 형상을 계속 쓴다
    },
    /** 찌그러진 자리의 목록. 비어 있으면 원래 모습으로 돌아간다. 지금 보이는 찌그러진 형상들을 돌려준다 */
    dent(list) {
      dents = list?.length ? list : null; bent = [];
      if (dents && body) seat(dents, meshes.find(m => m.o === body).geo[0].attributes.position, spec);
      if (!dents) for (const m of meshes) { m.soft?.forEach(g => g?.dispose()); m.soft = null; }
      dress();
      return dents ? meshes.map(m => m.soft?.[level]) : [];
    },
    // 바퀴를 돌리려고 복제한 형상만 버린다. 나머지는 다음에 같은 차를 탈 때 다시 쓴다.
    dispose() { dead = true; level = 0; this.dent(null); for (const g of own) g.dispose(); },
  };
}
