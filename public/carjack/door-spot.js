// 타고 내리고 빼앗는 자리: 차마다 실제 운전석 문과 버스 앞문이 어디인지, 그 앞 어디에 서고 어디로 끌어내리는지 (번들 밖 모듈, carjack.js가 쓴다).
// 자리는 차 기준 [앞(+), 왼쪽(+)] m. 문은 어림하지 않고 모델의 문짝(traffic-parts.json의 삼각형 범위, 플레이어 모델의 door-0)에서 잰다.
// Where a driver's door or the front door of a bus really is, and where people stand, reach in and are pulled down beside it.
import { GATES, LEN, COACH_GATE, COACH_LEN, FLOOR, FLANK, formOf, isCoach, mine } from '../traffic-ext/bus-doors.js';
const { min, max, hypot, PI } = Math;

// 큰 트럭은 1톤 트럭의 사양을 빌리지만 운전석은 훨씬 앞, 훨씬 위에 있다. 좌석, 운전대는 scripts/lib/fleet-bake의 trucks.js cabin(), tow-truck.js가 그리는 자리다
const big = z => ({ wheel: [1.86, z + .5], rim: .2, lean: -.95, roof: 2.66, floor: 1.22, seats: [[.62, 1.5, z], [-.62, 1.5, z]] });
// 고속버스와 2층버스의 기사석은 coach-interior.js, bus-form-rooms.js DRIVER와 같은 앞뒤 자리이고 높이는 어림이다
const wheelman = (z, y, roof, floor) => ({ wheel: [y + .36, z + .5], rim: .22, lean: -.95, roof, floor, seats: [[.62, y, z], [-.62, y, z - 1.6]] });
/** 빌린 사양과 좌석이 다른 거리 차의 좌석표(occupants.js CABIN과 같은 꼴). 키는 traffic-parts.json doors와 같다 */
export const CABS = {
  'truck_1t:tow': { roof: 2.55, floor: 1.06, seats: [[.56, 1.18, 2.2], [-.56, 1.18, 2.2]] },
  'truck_1t:dump': big(2.83), 'truck_1t:container': big(7.11), 'truck_1t:mixer': big(3.53), 'truck_1t:crane': big(3.46),
  coach: wheelman(4.72, 1.4, 3.2, .95), metro: wheelman(4.72, 1.4, 3.2, .95), double: wheelman(5.06, 1.08, 2.1, .36), village: wheelman(3.05, 1.08, 2.7, .46),
};

/** 버스의 앞문. 운전석 쪽에는 문이 없으므로 기사도 승객도 오른쪽 앞문으로 다닌다. ag가 없으면 내 셔틀버스 */
export function busGate(ag) {
  const F = ag && formOf(ag), coach = ag && isCoach(ag), g = F ? F.gates[0] : coach ? COACH_GATE : GATES[0], one = coach || F?.gates.length === 1;
  const k = F || !ag ? 1 : (ag.len || LEN) / (coach ? COACH_LEN : LEN), cab = coach ? 'coach' : KIND[F?.name] || null;
  return { z: (g[0] + g[1]) / 2 * k, w: g[1] - g[0], y0: .42, y1: F?.top ?? (coach ? 2.3 : 2.56), floor: cab ? CABS[cab].floor : FLOOR, fold: !cab, plug: one, cab, white: F?.name === 'policecoach' };
}
const KIND = { metrocoach: 'metro', doublecoach: 'double', villageBus: 'village', policecoach: 'metro' }; // bus-forms.js FORMS의 이름

/** 형상의 삼각형 [첫, 개수]가 차지하는 앞뒤, 높이. 한 번 잰 형상은 기억한다 */
const spans = new WeakMap();
export function spanOf(geo, t0 = 0, n = Infinity) {
  const seen = spans.get(geo); if (seen && seen.t0 === t0 && seen.n === n) return seen;
  const P = geo.attributes.position, I = geo.index, end = min((t0 + n) * 3, I ? I.count : P.count), s = { t0, n, z0: 1e9, z1: -1e9, y0: 1e9, y1: -1e9 };
  for (let j = t0 * 3; j < end; j++) { const i = I ? I.getX(j) : j, z = P.getZ(i), y = P.getY(i); s.z0 = min(s.z0, z); s.z1 = max(s.z1, z); s.y0 = min(s.y0, y); s.y1 = max(s.y1, y); }
  spans.set(geo, s); return s;
}
/** 거리 차의 운전석 문: info는 parts.js door(), geo는 그 삼각형이 든 형상. { hinge, rear: 앞뒤 자리, y0, y1: 높이 } */
export function streetDoor(geo, info) { const s = spanOf(geo, ...info.door); return { hinge: info.at[2], rear: s.z0, y0: s.y0, y1: s.y1 }; }
/** 플레이어 모델의 문 부품(door-0) */
export function modelDoor(src) { const s = spanOf(src.geometry), p = src.userData.rest || src.position.toArray?.() || [src.position.x, src.position.y, src.position.z]; return { hinge: p[2], rear: p[2] + s.z0, y0: p[1] + s.y0, y1: p[1] + s.y1 }; }

/**
 * 서는 자리들. door: streetDoor나 modelDoor, 없으면 차 길이로 어림한다. gate: busGate. seat: [왼쪽, 높이, 앞].
 * side 1 왼쪽(운전석), -1 오른쪽(버스 앞문). stance: 손잡이 앞, reach: 열린 문 안으로 손을 뻗는 곳, sill: 문턱, retreat: 물러서는 곳, drop: 끌려 나온 사람의 발,
 * out: 내려서 서는 곳
 */
export function places({ door, gate, moto, hl, hw, seat }) {
  if (moto) return { side: 1, stance: [0, hw + .45], retreat: [.36, hw + 1.32], drop: [-.85, hw + 1.06], seat: [0, 0], sill: [0, hw], reach: [0, (hw + .45) * .65] };
  if (gate) {
    const z = gate.z, s = seat || [.56, .9, z - .1];
    return { side: -1, stance: [z, -hw - .62], retreat: [z - 1.35, -hw - 1.25], drop: [z + .1, -hw - 1.0], seat: [s[2], s[0]], sill: [z, -hw + .1], reach: [z, -hw + .72], aisle: [z - .05, -.12], out: [z, -hw - .95] };
  }
  // 문이 없는 모델(굴착기 등)만 예전처럼 어림한다
  const h = door ? door.hinge : hl * .42, r = door ? door.rear : h - min(1.1, hl * .45), L = h - r, s = seat || [hw * .42, .45, r + .35 * L];
  return { side: 1, hinge: h, leaf: L, low: door?.y0, top: door?.y1, stance: [r - .12, hw + .52], reach: [r + .3 * L, hw + .44], sill: [r + .42 * L, hw + .14],
    retreat: [r + .25, hw + 1.35], drop: [r - .5, hw + 1.0], seat: [s[2], s[0]], out: [r + .15, hw + 1.1] };
}
/** 꺾인 길 위의 자리. pts: [{x, z}], f 0..1 */
export function along(pts, f) {
  let L = 0; for (let i = 1; i < pts.length; i++) L += hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z);
  let d = L * max(0, min(1, f));
  for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], l = hypot(b.x - a.x, b.z - a.z); if (d <= l || i === pts.length - 1) { const k = l ? min(1, d / l) : 1; return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k }; } d -= l; }
  return pts[0];
}
/** 버스 옆면에서 밖으로 out m(안쪽이면 음수)인 자리에서 발판을 오른 정도: 0 땅 .. 1 바닥 */
export const climb = out => max(0, min(1, (.3 - out) / .6));

/**
 * 내가 타고 내리는 버스의 앞문을 그린다. 가까운 시내버스는 거리 버스와 같은 셰이더가 문짝을 접고(bus-doors.js mine), 셔틀버스 모델은 제 문짝을 돌리고,
 * 문짝이 따로 없는 고속버스와 먼 형상은 문 자리에 어두운 문간을 두고 유리문 한 장을 옆으로 민다(추정: 플러그 도어).
 */
export function createGate(THREE) {
  let sheet = null, open = 0, leaves = null;
  const paint = c => new THREE.MeshLambertMaterial({ color: c });
  function panel(gate, root, f) {
    if (!sheet) {
      const o = new THREE.Group(), box = c => { const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), paint(c)); o.add(m); return m; };
      sheet = { o, hole: box(0x121519), leaf: box(0x1b2229), rim: box(0x5b646c) }; o.name = 'carjack-gate';
    }
    const { o, hole, leaf, rim } = sheet, h = gate.y1 - gate.y0, y = gate.y0 + h / 2, x = -FLANK - .012;
    if (o.parent !== root) root.add(o);
    o.rotation.y = PI; hole.position.set(x, y, gate.z); hole.scale.set(.02, h, gate.w);
    leaf.visible = rim.visible = gate.plug;
    if (gate.plug) { const out = min(1, f * 4) * .1, back = max(0, f - .15) / .85 * gate.w; leaf.position.set(x - .03 - out, y, gate.z - back); leaf.scale.set(.035, h - .02, gate.w - .02); const low = gate.white ? .62 : .5; rim.material.color.setHex(gate.white ? 0xd6d9db : 0x5b646c); rim.position.set(x - .031 - out, gate.y0 + .05 + low / 2, gate.z - back); rim.scale.set(.04, low, gate.w - .06); }
  }
  return {
    get open() { return open; },
    /** f 0 닫힘 .. 1 열림. skin: 거리에서 가져온 외장(가까운 시내버스면 fine), model: 셔틀버스 모델 */
    set(gate, f, { root, skin, fine, model }) {
      open = f; const e = f * f * (3 - 2 * f);
      if (skin && fine && gate.fold) { mine.open = f > .01 ? e : 0; skin.updateWorldMatrix?.(true, false); mine.at = skin; return; }
      leaves = !skin && model ? [-1, 1].map(s => model.getObjectByName?.('bus-door-0-' + s)).filter(Boolean) : [];
      if (leaves.length) { for (const d of leaves) d.rotation.y = (d.name.endsWith('--1') ? 1 : -1) * e * 1.33; return; }
      if (f > .01) panel(gate, root, e); else sheet?.o.removeFromParent();
    },
    shut() { open = 0; mine.open = 0; mine.at = null; for (const d of leaves || []) d.rotation.y = 0; leaves = null; sheet?.o.removeFromParent(); },
  };
}
