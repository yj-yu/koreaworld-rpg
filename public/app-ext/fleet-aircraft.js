// 번들 밖 모듈(public/app-ext, src/lazy-entry.js 가 URL로 불러 make(의존성)을 부름; node 테스트,스크립트는 src 의 같은 이름 파일이 같은 make 를 불러 같은 이름으로 내보냄)
// 경비행기(4인승 단발기), 헬리콥터(중형 기동헬기), A321neo급 여객기, 낙하산: 3D 모델 붙이기와 공력 물리
// 형상은 public/craft/*.bin (원본 scripts/lib/craft/aircraft-models.mjs, 굽기 scripts/bake-aircraft-models.mjs). 고른 기체의 파일만 받는다.
import { loadCraft, byDistance } from './craft-pack.js';
import { flightPanel } from './flight-panel.js';

export const JET_ID = 'airliner';
// 왼쪽 조종석에 앉은 눈 [x, y, z](모형 좌표 m, 앞 +z 왼쪽 +x)과 카메라 최소 거리. 좌석 위치는 scripts/lib/craft/aircraft-models.mjs, 눈높이는 방석 위 약 0.75 m(추정)
export const PILOT = { plane: [.26, 1.68, .72, .14], heli: [.4, 1.62, .92, .2] };

export default function make(__lib) {
const { THREE, axes, makeGeo, getSh } = __lib;

const { sin, cos, abs, min, max, pow, tan } = Math, { clamp, lerp } = THREE.MathUtils;
const mat = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: .18, roughness: .36, side: THREE.DoubleSide });
const cloth = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0, roughness: .82, side: THREE.DoubleSide });
const glass = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: .3, roughness: .08, transparent: true, opacity: .55, depthWrite: false, side: THREE.DoubleSide });
// 조종석 안에서 볼 때: 겉면의 뒷면(안쪽 벽)에 바깥 도색이 비치지 않게 내장재 회색으로 칠한다
const cabin = mat.clone();
cabin.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\nif (!gl_FrontFacing) diffuseColor.rgb = vec3(.13, .14, .155);'); };
cabin.customProgramCacheKey = () => 'aircraft-cabin';
/** 조종석 시점을 켜고 끈다. 바깥에서 짙게 보이는 유리는 안에서 앞을 가리므로 숨긴다. 형상을 늦게 받아도 매 프레임 부르면 맞춰진다 */
const inside = (root, kind) => (on, car, dt) => {
  let panel = root.getObjectByName('flight-panel');
  if (on && !panel && (panel = flightPanel(THREE, kind))) root.add(panel);
  if (panel) { panel.visible = on; if (on && car) panel.userData.update(car, dt); }
  for (const o of root.children) { if (o.name === 'glass') o.visible = !on; else if (o.name === 'body') o.material = on ? cabin : mat; }
};
const kindOf = id => { const FC = getSh().ui.fltC; return id === FC[5] ? 'plane' : id === FC[6] ? 'heli' : id === JET_ID ? JET_ID : null; };
const PARTS = () => { const FC = getSh().ui.fltC; return { prop: FC[11], main: FC[12], tail: FC[13] }; };
const toMesh = (d, name, m = mat, cast = true) => { const o = Object.assign(new THREE.Mesh(makeGeo(d), m), { name, castShadow: cast, receiveShadow: true }); o.userData.sharedGeo = true; return [o, d]; };
function assemble(d) {
  const N = PARTS(), out = [toMesh(d.body, 'body')];
  for (const p of d.parts) { const m = toMesh(p.mesh, N[p.name] || p.name); m[0].position.set(...p.at); out.push(m); }
  if (d.glass) out.push(toMesh(d.glass, 'glass', glass, false));
  return out;
}
const built = new Map(), pending = new Map();
/** 형상을 준비한다. 끝나면 풀리는 약속(이미 있으면 바로) */
function loadAircraft(id, livery) {
  const key = id + ':' + (livery || '');
  if (built.has(key)) return Promise.resolve();
  if (!pending.has(key)) pending.set(key, loadCraft(kindOf(id) + (livery ? '-' + livery : '')).then(d => { built.set(key, assemble(d)); }).finally(() => pending.delete(key)));
  return pending.get(key);
}
/** 기체 묶음을 바로 돌려준다. 형상이 아직이면 준비되는 대로 그 안에 채운다 */
function createAircraft(id, livery) {
  if (!kindOf(id)) return null;
  const root = Object.assign(new THREE.Group(), { name: id }), key = id + ':' + (livery || ''), fill = () => root.add(...built.get(key).map(([o, d]) => byDistance(o.clone(), d, makeGeo)));
  root.userData.fleetId = id; if (PILOT[kindOf(id)]) { root.userData.pilot = PILOT[kindOf(id)]; root.userData.inside = inside(root, kindOf(id)); }
  const ready = loadAircraft(id, livery);
  if (built.has(key)) fill(); else ready.then(fill).catch(e => console.warn('aircraft', id, e));
  return root;
}

let cPara;
function createParachute() {
  const nm = getSh().ui.fltC[14], m = Object.assign(new THREE.Mesh(new THREE.BufferGeometry(), cloth), { name: nm, visible: false, castShadow: true });
  m.userData.sharedGeo = true;
  const fill = d => { m.geometry = makeGeo(d.body); byDistance(m, d.body, makeGeo); };
  (cPara ||= loadCraft('para')).then(fill).catch(e => { cPara = null; console.warn('parachute', e); });
  return m;
}

// 최대 속도는 제원(fleetSpecs maxSpeed) 한 곳에서 읽고, 항공기에는 부스트가 없다. 여객기: 순항 마하 0.78(833 km/h).
//   헬리콥터: 같은 급 H135 최대 259 km/h(제조사 제원). 경비행기: 놀이로 300 km/h(같은 급 172 는 순항 230 km/h).
// 여객기 비행 (조종은 경비행기와 같은 키). 이륙 속도 약 75 m/s(145 kt). 실제의 고도 3 km 아래 250 kt 제한은 두지 않는다(놀이, 게임 최고 고도가 2.6 km).
//   가속은 놀이로 실제(약 2 m/s2)보다 빠르게 두어 활주 거리가 약 350 m 다. 돌기는 기울기로 정해지는 실제 선회율 g tan(기울기) / 속도
const JET = { fly: 62, full: 80, sink: 9, taxi: 9, turn: .22, roll: .5, pitch: .3, gearUp: 25 };
function stepJet(c, ud, lr, acc, brk, air, dt, top) {
  c.speed = acc ? min(top, c.speed + 8 * dt) : brk ? max(air ? 60 : -2, c.speed - (air ? 5 : 9) * dt) : c.speed * pow(air ? .985 : .95, dt);
  const lift = clamp((c.speed - JET.fly) / (JET.full - JET.fly), 0, 1);
  if (air) {
    c.pitch = clamp((c.pitch || 0) + (ud * .22 - (c.pitch || 0) * .7) * dt, -.2, JET.pitch);
    c.roll = clamp((c.roll || 0) + (-lr * .55 - (c.roll || 0) * 1.1) * dt, -JET.roll, JET.roll);
    c.yaw -= 9.81 * tan(c.roll) / max(60, c.speed) * dt;
  } else {
    c.roll = (c.roll || 0) * pow(.05, dt);
    // 앞바퀴는 이륙 속도에 가까워야 들린다. 꼬리가 닿지 않게 10도까지
    c.pitch = clamp((c.pitch || 0) + (max(0, ud) * .2 * lift - (c.pitch || 0) * 1.2) * dt, 0, .17);
    c.yaw += lr * min(abs(c.speed) / 18, JET.turn) * dt;
  }
  c.vy = lerp(c.vy || 0, lerp(-JET.sink * 2, c.speed * sin(c.pitch) * 1.15, lift), min(1, dt * (air ? 1.2 : 2.5)));
}

function updateAircraft(mesh, id, c, keys, dt, heightAt, clampWorld, velVec, coll, spec) {
  // Space 상승, Shift 하강(휴대폰 하강 버튼은 ControlLeft). C 는 차와 같이 시점이라 여기서 읽지 않는다
  const FC = getSh().ui.fltC, [fb, side, shift, , acc, brk] = axes(keys), lr = -side, ud = +keys.has('Space') - +(shift || keys.has('ControlLeft'));
  const g = heightAt(c.pos.x, c.pos.z), isJ = id === JET_ID, isC = id === FC[5] || isJ;
  const top = spec.maxSpeed;
  if (isJ) stepJet(c, ud, lr, acc, brk, c.pos.y > g + .35, dt, top);
  else if (isC) {
    c.speed = acc ? min(top, c.speed + 25 * dt) : brk ? max(-4, c.speed - 24 * dt) : c.speed * pow(.94, dt);
    if (c.pos.y > g + .35) {
      c.pitch = clamp((c.pitch || 0) + (ud * .85 - (c.pitch || 0) * 1.3) * dt, -.55, .65);
      c.roll = clamp((c.roll || 0) + (-lr * 1.6 - (c.roll || 0) * 2.4) * dt, -.85, .85);
      c.yaw -= c.roll * 1.15 * dt;
    } else {
      c.roll = (c.roll || 0) * pow(.05, dt);
      c.pitch = clamp((c.pitch || 0) + (ud * .75 - (c.pitch || 0) * 3.5) * dt, -.1, .4);
      c.yaw += lr * (c.speed / 12) * dt;
    }
    // 오르내림은 기수 방향을 따른다: 수평이면 고도를 지키고, Shift 로 기수를 내리면 내려간다. 뜨는 속도 22~32 m/s(같은 급 이륙 약 28 m/s) 아래에서는 가라앉는다
    c.vy = lerp(c.vy || 0, lerp(-9, c.speed * sin(c.pitch || 0), clamp((c.speed - 22) / 10, 0, 1)), min(1, dt * 3));
  } else {
    c.vy = lerp(c.vy || 0, ud * 22, min(1, dt * 3.5));
    c.speed = lerp(c.speed, fb * top, min(1, dt * 2.4));
    c.yaw += lr * 1.45 * dt;
    const air = c.pos.y > g + .3;
    c.pitch = air ? clamp(-c.speed / 130, -.35, .28) : 0; c.roll = air ? clamp(-lr * .28, -.35, .35) : 0;
  }
  const fx = -sin(c.yaw), fz = -cos(c.yaw), py = c.pos.y;
  c.pos.x += fx * c.speed * dt; c.pos.z += fz * c.speed * dt; c.pos.y += c.vy * dt;
  if (c.pos.y < 200) coll?.push?.(c.pos, isJ ? 2.6 : 1.8, c.pos.y + .8);
  const g1 = heightAt(c.pos.x, c.pos.z);
  c.agl = max(0, c.pos.y - g1);
  // 계기에 보일 출력: 누른 조작이 엔진에 천천히 전해진다(추정). 헬리콥터는 떠 있기만 해도 절반쯤 쓴다
  c.power = lerp(c.power || 0, isC ? acc ? 1 : brk ? .05 : .2 : c.agl > .3 || ud > 0 ? clamp(.55 + ud * .25 + abs(fb) * .15, .2, 1) : .2, min(1, dt * 1.6));
  if (c.pos.y <= g1) { c.pos.y = g1; if (c.vy < 0) c.vy = 0; if (!isC) c.speed *= pow(.2, dt); }
  const tall = isJ ? 6 : 2.4, ceil = coll?.roadCeilAt ? coll.roadCeilAt(c.pos.x, c.pos.z, py, c.pos.y + tall) : Infinity;
  if (c.pos.y + tall > ceil) { c.pos.y = max(g1, ceil - tall); if (c.vy > 0) c.vy = 0; }
  c.pos.y = min(c.pos.y, 2600); clampWorld(c.pos); velVec.set(fx * c.speed, c.vy, fz * c.speed);
  mesh.position.copy(c.pos); mesh.rotation.set(0, 0, 0); mesh.rotateY(c.yaw); mesh.rotateX(c.pitch || 0); mesh.rotateZ(-(c.roll || 0));
  if (isJ) {
    for (const n of ['fanL', 'fanR']) { const f = mesh.getObjectByName(n); if (f) f.rotation.z -= (5 + abs(c.speed) * .25) * dt; }
    const gear = mesh.getObjectByName('gear'); if (gear) gear.visible = c.pos.y - g1 < JET.gearUp;
  } else if (isC) { const prop = mesh.getObjectByName(FC[11]); if (prop) prop.rotation.z += (6 + abs(c.speed) * .9) * dt; }
  else {
    const air = c.pos.y > g + .3, mr = mesh.getObjectByName(FC[12]), tr = mesh.getObjectByName(FC[13]);
    if (mr) mr.rotation.y += (air ? 24 : 11) * dt; if (tr) tr.rotation.x += (air ? 32 : 16) * dt;
  }
}
return { createAircraft, loadAircraft, createParachute, updateAircraft };
}
