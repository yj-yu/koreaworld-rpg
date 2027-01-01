// 시내버스 문: 자리, 열린 정도, 접히는 문짝, 문 안으로 보이는 실내 (번들 밖 모듈).
// 좌표는 차체 기준: 앞 z+, 연석 쪽 옆면까지 FLANK. 문 범위는 scripts/lib/fleet-bake/models.js FleetShuttle.gates와 같다(tests/bus-boarding.mjs가 대조).
// Doors of a city bus: where they are, how far open, and what shows behind them. Shared by riders, player and drawing.
const { min, max, hypot } = Math;
export const GATES = [[3.894, 4.667], [-.685, .382]], LEN = 11, FLANK = 1.245, FLOOR = .46;
// 바퀴 축 자리, 바퀴 집의 앞뒤 반폭, 안쪽 벽, 천장 (scripts/lib/fleet-bake/buses.js CITY, wheelWell. tests/bus-boarding.mjs가 모델과 대조)
export const WHEELS = [-2.2625, 3.1375], WELL = .59, WELL_X = .65, WELL_TOP = 1.08;
const MOVE = .7; // 여닫는 시간(초, 추정)
// 고속버스 차량은 앞바퀴 앞에 문이 하나다(scripts/lib/fleet-bake/buses.js coach)
export const COACH_GATE = [4.68, 5.42], COACH_LEN = 11.88, COACH_FLOOR = .95;
export const isCoach = ag => ag.kind === 'coach';
// 노선에 맞춰 다른 모델을 쓰는 시내버스(bus-forms.js FORMS). 없으면 시내버스 차체다
const forms = new WeakMap();
export const formOf = ag => forms.get(ag) || null, setForm = (ag, F) => { if (F) forms.set(ag, F); else forms.delete(ag); };
/** 문이 앞문 하나뿐인 차 */
export const oneDoor = ag => isCoach(ag) || formOf(ag)?.gates.length === 1;
export const gateZ = (ag, gate) => { const F = formOf(ag); if (F) { const g = F.gates[gate] || F.gates[0]; return (g[0] + g[1]) / 2; } return (isCoach(ag) ? (COACH_GATE[0] + COACH_GATE[1]) / 2 * ag.len / COACH_LEN : (GATES[gate][0] + GATES[gate][1]) / 2 * ag.len / LEN); };

// 문에서 연석 쪽으로 out m 떨어진 자리 [x, z] (out < FLANK 이면 차 안)
export function doorPoint(ag, gate, out) {
  const m = ag.motion, z = gateZ(ag, gate);
  return [m[4] + m[7] * z - m[8] * out, m[6] + m[8] * z + m[7] * out];
}
// 차체 기준 자리 [연석 쪽, 앞쪽]
export function onBus(ag, x, z) {
  const m = ag.motion, dx = x - m[4], dz = z - m[6];
  return [dz * m[7] - dx * m[8], dx * m[7] + dz * m[8]];
}
/** 0 닫힘 .. 1 다 열림. now: 교통 시계(손을 든 승객을 기다리는 동안 열어 둔다) */
export function doorOpen(ag, now = Infinity) {
  const m = ag?.motion;
  if (!ag?.active || !(ag.isBus || ag.hw) || !(m[2] > 0) || !ag._dw) return 0;
  const left = ag.waitUntil > now ? max(m[2], ag.waitUntil - now) : m[2];
  return max(0, min(1, (ag._dw - m[2]) / MOVE, left / MOVE));
}

// 문 높이까지 오르내리는 만큼(m). 차체 옆면 앞뒤 0.35 m에서 발판을 딛는다
export const stepUp = out => FLOOR * max(0, min(1, (FLANK + .35 - out) / .55));

/** 타는 시민: 문 앞에 닿으면 안으로 한 걸음 더 들어가고, 발판만큼 올라선다. 다 들어가면 npc.js가 a.ab = 1로 감춘다 */
export function climbIn(a, ag) {
  if (!a.st?.h || a.ab) { a.buskLift = 0; return; }
  if (!a.st.in && hypot(a.x - a.st.x, a.z - a.st.z) < .45) {
    const [x, z] = doorPoint(ag, 0, .7);
    a.st = { ...a.st, x, z, in: 1 };
  }
  a.buskLift = a.st.in ? stepUp(onBus(ag, a.x, a.z)[0]) : 0;
}

// ---- 그리기 ----
// 가까운 버스는 차체 셰이더(data/shaders/traffic-meta/veh.4.glsl)가 문짝 네 장을 경첩에서 안쪽으로 접는다. U.value = [x, z, 열린 정도] x SLOTS.
// 문 안쪽은 바닥, 기둥, 좌석만 있는 간단한 실내를 인스턴스 한 메시로 그린다(추정 배치). 더 먼 버스는 regional.js busDoors의 어두운 판을 쓴다.
export const SLOTS = 4, SEE = 55;

export function inside(T) {
  const pos = [], col = [], c = new T.Color();
  const box = (hex, x, y, z, w, h, d) => {
    const g = new T.BoxGeometry(w, h, d).toNonIndexed(), P = g.attributes.position;
    c.setHex(hex);
    for (let i = 0; i < P.count; i++) { pos.push(P.getX(i) + x, P.getY(i) + y, P.getZ(i) + z); col.push(c.r, c.g, c.b); }
    g.dispose();
  };
  // 바닥과 벽은 바퀴 집을 비켜 간다. 그대로 지나가면 바깥에서 바퀴 위가 하얗게 막혀 보인다
  const wells = WHEELS.map(z => [z - WELL, z + WELL]), ends = [-5.3, ...wells.flat(), 5.3];
  for (let i = 0; i < ends.length; i += 2) box(0x50565c, 0, FLOOR - .03, (ends[i] + ends[i + 1]) / 2, 2.4, .06, ends[i + 1] - ends[i]);
  for (const [a, b] of wells) {
    box(0x50565c, 0, FLOOR - .03, (a + b) / 2, 2 * WELL_X, .06, b - a);
    for (const s of [-1, 1]) {                                      // 바퀴 집 덮개: 윗면, 통로 쪽, 앞뒤
      const x = s * (WELL_X + 1.2) / 2, w = 1.2 - WELL_X, h = WELL_TOP - FLOOR;
      box(0xb9bfc0, x, WELL_TOP + .01, (a + b) / 2, w, .02, b - a);
      box(0xb9bfc0, s * WELL_X, FLOOR + h / 2, (a + b) / 2, .02, h, b - a);
      for (const z of [a, b]) box(0x24292e, x + s * .005, FLOOR + h / 2 - .035, z, w + .01, h + .07, .024); // 바깥에서 바퀴 뒤로 보이는 면이라 어둡게
    }
  }
  box(0xd9dcda, 0, 2.74, 0, 2.3, .03, 10.4);                        // 천장
  for (const z of [-3.6, -1.2, 1.2, 3.4]) box(0xffffff, .55, 2.71, z, .16, .03, 1.5); // 등
  for (let i = 0; i < ends.length; i += 2) box(0xb9bfc0, 1.19, .92, (ends[i] + ends[i + 1]) / 2, .03, .92, ends[i + 1] - ends[i]); // 운전석 쪽 벽
  for (const [a, b] of wells) box(0xb9bfc0, 1.19, (WELL_TOP + 1.38) / 2, (a + b) / 2, .03, 1.38 - WELL_TOP, b - a);
  box(0x33434d, 1.19, 1.95, 0, .02, 1.05, 10.2);                    // 그 위 창
  box(0xb9bfc0, 0, 1.6, -5.25, 2.3, 2.3, .03);
  box(0x24292e, 0, .98, 5.1, 2.34, 1.1, .05); box(0x33434d, 0, 2.02, 5.16, 2.34, .98, .02); box(0x24292e, 0, 2.62, 5.1, 2.34, .24, .05); // 계기판, 앞유리, 행선지판 뒷면
  for (const z of [-3.9, -3.1, -2.3, -1.5, -.4, .5, 1.4, 2.3]) {    // 좌석
    const up = wells.some(([a, b]) => z > a && z < b) ? .25 : 0;    // 바퀴 집 위 좌석은 그만큼 높다
    box(0x3c6a94, .87, .92 + up, z, .46, .09, .42); box(0x3c6a94, .87, 1.27 + up, z - .21, .46, .66, .07); if (!up) box(0x70777c, .87, .68, z, .08, .44, .08);
  }
  for (const [z, w] of GATES.map(([a, b]) => [(a + b) / 2, b - a])) {
    box(0xe0b63a, -1.13, FLOOR + .012, z, .08, .02, w - .04);       // 발판 끝
    for (const s of [-1, 1]) box(0xe0b63a, -.95, 1.55, z + s * (w / 2 + .03), .032, 2.2, .032); // 봉
  }
  box(0xe0b63a, .42, 2.32, -.6, .028, .028, 8.2);
  box(0x59636b, .1, 1.12, 3.72, 1.7, 1.3, .04);                     // 운전석 칸막이(문 뒤쪽)
  box(0x2b3036, -.22, 1.02, 4.72, .2, 1.1, .2);                     // 요금함
  box(0x35c08a, -.33, 1.42, 4.72, .02, .16, .12);                   // 카드 단말기
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

// 문짝이 있는 모델(seoul-bus, seoul-bus-fine)로 그려지고 있나 (src/traffic/index.js syncHi가 고른다)
function drawn(im, m) {
  if (!im?.visible) return false;
  const A = im.instanceMatrix.array;
  for (let i = 0; i < im.count; i++) if (hypot(A[i * 16 + 12] - m[4], A[i * 16 + 14] - m[6]) < 3) return true;
  return false;
}

let rooms = null;
/** 내가 타고 내리는 시내버스(carjack/door-spot.js): at 거리에서 가져온 외장, open 앞뒤 문이 열린 정도. 문짝 셰이더는 인스턴스 자리로 버스를 찾는데 이 외장은 인스턴스 자리가 0이다 */
export const mine = { at: null, open: 0 };
/** 문을 연 가까운 버스에 문짝 자리와 실내를 놓는다. hide(ag): 실내 모듈이 직접 그리는 버스 */
export function drawDoors(T, scene, agents, now, eye, uniform, night = 0, hide) {
  const U = uniform.value;
  // The door shader still needs a slot for the bus with its own detailed cabin.
  let n = 0, visible = 0, changed = false;
  const room = M => {
    if (!rooms) {
      rooms = new T.InstancedMesh(inside(T), new T.MeshLambertMaterial({ vertexColors: true, emissive: 0xffffff, emissiveIntensity: 0 }), SLOTS);
      rooms.name = 'bus-inside'; rooms.count = 0; scene.add(rooms);
    }
    const i = visible++, dst = rooms.instanceMatrix.array;
    if (!changed) {
      let j = 0;
      while (j < 16 && dst[i * 16 + j] === Math.fround(M.elements[j])) j++;
      if (j === 16) return;
      changed = true;
    }
    rooms.setMatrixAt(i, M);
  };
  if (mine.at?.parent && mine.open > 0) { U[0] = U[1] = 0; U[2] = mine.open; room(mine.at.matrixWorld); n++; }
  if (agents && eye) for (const a of agents) {
    a._leaf = false;
    if (n >= SLOTS || a.hw || isCoach(a) || formOf(a) || !a.im?.hiIM) continue;
    const f = doorOpen(a, now), m = a.motion;
    if (f <= .01 || hypot(m[4] - eye.x, m[5] - eye.y, m[6] - eye.z) > SEE || !drawn(a.im.hiIM, m) && !drawn(a.im.fi?.hiIM, m)) continue;
    a._leaf = true;
    U[n * 3] = m[4]; U[n * 3 + 1] = m[6]; U[n * 3 + 2] = f * f * (3 - 2 * f);
    n++;
    if (hide?.(a)) continue;
    const M = drawDoors.m ||= new T.Matrix4();
    a.im.getMatrixAt(a.slot, M);
    room(M);
  }
  for (let i = n; i < SLOTS; i++) U[i * 3 + 2] = 0;
  if (!rooms) return;
  changed ||= rooms.count !== visible;
  rooms.count = visible; rooms.visible = visible > 0;
  if (visible && changed) {
    const attr = rooms.instanceMatrix;
    attr.clearUpdateRanges();
    attr.addUpdateRange(0, visible * 16);
    attr.needsUpdate = true;
    rooms.computeBoundingSphere();
  }
  // 문이 열린 안쪽은 지붕 그늘이라 낮에도 조금, 밤에는 실내등만큼 스스로 밝다
  rooms.material.emissive.setScalar(1); rooms.material.emissiveIntensity = .04 + .16 * night;
}
