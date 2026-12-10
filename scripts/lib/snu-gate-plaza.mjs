// 서울대 정문(샤) 광장 실측 배치 — import-campus-zones.mjs 가 public/zones/snu.json 에 써 넣는 단일 출처.
// 아래 fitPlaza, plazaDistance 는 캠퍼스를 가리지 않는 공용 함수다(grade-zone-plazas.mjs 도 쓴다).
// 좌표는 public/zones/snu.json 로컬 m (east +x, south +z; src/zones.js toW 와 같은 틀).
//
// 근거 (OpenStreetMap, ODbL 1.0, Overpass osm_base 2026-07-24T11:04:51Z):
//   - 정문 조형물 외곽: way 419542255 (man_made=portal, name=서울대학교 정문) 18.1 × 2.8 m
//   - 보행 광장 외곽: way 1154919683 (highway=pedestrian, area=yes)
//   - 정문 옆 차도 중심선: way 468202819 (highway=service, lanes=4)
//   - 횡단보도: way 456356719 (북), way 456356720 (남), crossing:markings=zebra
//   - 정문 예술 공원 외곽: way 542202534 (leisure=park)
// 추정 (실측 아님, monument.estimated 플래그로 구분): 차도 폭 16 m (4차로 × 3.25 m + 동측 자전거 차로),
//   정문 높이,부재 치수, 교표 바닥 문양,삼각 수조의 크기와 정문에서 떨어진 거리, 동측 석재 담장 (항공 사진 1장 눈 대조).
// 교표와 수조는 절대 좌표가 아니라 정문 축 위 거리로 적는다: 정문 중심선에 가운데 정렬되고 정문과 평행하게 놓인다.

// 정문의 두 겹 판: GD = 판 중심이 축에서 떨어진 거리, GT = 판 반두께 (m, 드론 사진 눈 대조 추정: 판 두께와 판 사이 틈이 비슷하다).
const GD = 1.3, GT = .65;
// 다리는 위아래로 뚫려 있고 양쪽 살만 남는다(src/zones.js: 살 두께 = GT / 2). 판 두 겹의 살 넷의 v 범위.
const RAILS = [-GD, GD].flatMap(c => [[c - GT, c - GT / 2], [c + GT / 2, c + GT]]);
export const SNU_GATE = {
  kind: 'snu_sha_gate', name: '서울대학교 정문 (샤)', x: -227.8, z: -483.2, ry: 0.12, plates: [GD, GT],
  // model: 정문과 광장을 구운 GLB (public/ 기준). 게임은 이 파일만 읽는다. 이 데이터를 바꾸면 node scripts/bake-zone-models.mjs 로 다시 굽는다.
  model: 'zones/snu-gate-plaza.glb',
  // x, z 는 ㅅ 꼭짓점(정문 조형의 대칭축) 자리다. 교표와 수조가 이 축에 가운데 정렬된다. 조형물 외곽 중심은 기둥 쪽으로 0.725 m 떨어진
  // (-228.5, -483.1) 이고, OSM 외곽 중심(-229.5, -483)에서 장축을 따라 차도 반대쪽으로 1 m 옮긴 자리다 (사용자 요청). 방위는 OSM 장축.
  plaza: {
    poly: [-244.8, -511.6, -244.3, -505.7, -242.4, -482.2, -241, -473.2, -221.3, -428.4, -217.3, -422, -213.2, -415.4, -203.6, -408,
      -196.7, -406, -191.2, -404.4, -191.1, -410.4, -190.9, -415.8, -196.8, -421.8, -212.6, -505.9, -212.1, -509.9, -211.6, -514.1,
      -205.5, -517.5, -207.2, -522.8, -208.8, -527.6, -236.3, -520.8, -241.5, -518.6, -243.6, -515.8],
    seal: { at: 13.6, d: 12.4, tex: 'data/zone-src/snu_seal.webp', color: '#959490' },   // at: 정문 중심에서 교내 쪽 거리(m), d: 지름
    // 밑변 : 길이 = 2.3 : 5 인 이등변 삼각형(사용자가 준 3.5 : 5 에서 조금 더 뾰족하게, 사용자 요청), 가로 턱이 꼭짓점 쪽부터 2 : 1.5 : 1.5 로 나누고 밑변 쪽으로 갈수록 낮아진다 (사용자 확인).
    // at: 밑변까지 거리, w: 밑변, l: 길이, tiers: 꼭짓점 쪽부터 [길이 비, 포장 기준 높이 m]. 음수 = 바깥 삼각 테두리만 포장 높이, 안쪽은 단마다 내려가는 계단. 물 없음 (사용자 요청). 절대 크기와 깊이는 추정.
    basin: { at: 22, w: 8.8, l: 19, glow: [.06, .24] /* 바깥 삼각형 세 변을 따라 테두리 위에 놓인 줄 조명(사용자 설명, 폭은 추정) */, tiers: [[2, -.2], [1.5, -.35], [1.5, -.5]] },
    // 담장: 포장 밖 풀밭 쪽에 선다(포장 가장자리에서 약 2 m, 사용자 지시). 정문 쪽 끝(line 첫 점)은 사람 키보다 높고 교내 쪽 끝은 사람 키 절반쯤으로 완만하게 낮아진다. 정문 쪽 끝면은 완만한 사선(rake). 글씨는 정문보다 바깥쪽에 다 들어오고, 교내 쪽 끝은 수조 길이의 절반쯤 (형태와 범위는 사용자 설명, 치수는 추정).
    wall: { line: null /* 아래 squareToGate 가 정문 축에 나란하게 채운다 */, h: [2.9, .9], rake: .65, textAt: 2, text: ['서울대학교', 'SEOUL NATIONAL UNIVERSITY'] },
    // 돌 의자: 정문 바깥 광장의 등받이 높은 화강석 의자. 위치,치수는 보도 사진(중앙일보 2022-09-05, 눈 대조 전용, 저장 안 함)을 보고 잡은 추정.
    // 정문 중심선 위에서 정문을 등지고 앉는다. v 는 담장 글씨의 '교' 위치에 맞춰 squareToGate 가 채운다 (사용자 지시). 색은 교표 색(생략 시 seal.color).
    seats: [{ at: [0, 0], dir: [0, -1], w: 1, d: 1.2, seat: .6, h: 1.65 }],   // at: 정문 축 좌표 [u, v] (앉는 면 앞 가운데), dir: 바라보는 쪽
    // 정문 바닥 조명: ㅅ 이 땅에 박히는 두 발치마다 직육면체 등 상자 8개가 발치를 두른다(네 변에 둘씩, 다리 밑에 가려지는 안쪽 변 포함. 16개). ㅑ 기둥 앞뒤에 둘씩 4개, ㅅ 과 ㅑ 이음부 위에 2개를 더해 모두 22개.
    // 드론 사진(saltworkshop.net, 눈 대조 전용, 저장하지 않는다)과 사용자 설명에 따른 추정: 사진에는 발치마다 6개가 보이고 나머지 둘은 다리 밑이다.
    // 상자는 윗면과 바깥쪽 두 옆면이 막혀 있고 발치 쪽 두 옆면만 열려 구조물 쪽으로만 빛을 보낸다. 노란빛. 상자 모형도 이 값으로 선다(src/zones.js).
    uplights: { color: '#ffcf66', aim: [0, 8.2, 0], beam: .45, w: 3, reach: .22,   // reach: 빛줄기는 상자 앞에서 짧게 끝난다(구조물을 뚫고 나가 보이지 않게)
      box: [.43, .66, .44, .54],   // box: [u 폭, 높이, v 폭, 가운데 높이]
      // [u, v, 제 조준점, 열린 면 부호, 제 빛줄기 끝 폭]. x: 발치 중심. 받침에서 조금 떨어뜨려 둔다(사용자 지시). GD, GT: 판 중심 거리, 판 반두께.
      //   정문과 나란한 줄(좌우 변, u = x ± 2.8, 판마다 하나): 바깥쪽 것은 ㅅ 꼭짓점 밑을 겨눈다.
      //   ㅅ 안쪽(다리 밑)에 놓인 넷은 꼭짓점이 아니라 바로 위 가까운 다리 밑면을 비춘다. 빛이 판 두께 안에 모이도록 폭을 판 두께로 묶는다 (사용자 지시).
      //   정문 앞뒤에 놓인 것(u = x ± 0.9): 꼭짓점이 아니라 다리의 앞면, 뒷면을 비춘다(다리 가운데 높이의 겉면을 겨눈다).
      at: [-8.55, 8.65].flatMap(x => [
        ...[-1, 1].flatMap(s => [-1, 1].map(e => s * x < 0 ? [x + s * 2.8, e * GD, [Math.sign(x) * 4.5, 3.6, e * GD], [-s, -e], GT * 2] : [x + s * 2.8, e * GD, [0, 8.2, e * GD], [-s, -e]])),
        ...[-1, 1].flatMap(e => [-1, 1].map(s => [x + s * .9, e * (GD + GT + 1.6), [x * .5, 4.55, e * (GD + GT + .05)], [-s, -e]])),
      ]).concat(
        // ㅑ(높은 기둥, u = 8.05~9.25, 높이 16.4 m) 앞뒤로 둘씩 더: 기둥의 앞면, 뒷면을 올려 비춘다 (사용자 설명에 따른 추정).
        [-1, 1].flatMap(e => [-1, 1].map(s => [8.65 + s * .9, e * (GD + GT + 2.9), [8.65 + s * .3, 13, e * (GD + GT + .05)], [-s, -e]])),
        // ㅅ 과 ㅑ 가 만나는 이음부 위(오른쪽 다리 윗면, 판마다 하나)에 둘 더: ㅅ 가운데(꼭짓점)를 바라본다 (사용자 설명에 따른 추정). 여섯째 값 = 상자 가운데 높이.
        [-1, 1].map(e => [7.4, e * GD, [0, 10.3, e * GD], [-1, -e], GT * 2, 2.95])),
      // 빛을 받아 빛나는 면 [점 넷 [u, v, 높이], 가장 밝은 곳(0 = 등 쪽, 1 = 먼 쪽)]: 빛이 닿아 멈추는 곳이 가장 밝다. ㅅ 두 다리의 밑면(판 두 겹)과 앞면, 뒷면. 외곽 치수는 src/zones.js 정문 외곽과 같은 값.
      wash: [
        // 이음부 위 두 등이 비추는 오른쪽 다리 윗면. 다리는 가운데가 뚫려 있으므로 양쪽 살(RAILS) 위만 밝힌다.
        ...RAILS.map(([a, b]) => [[7.1, a, 2.83], [7.1, b, 2.83], [0, b, 10.03], [0, a, 10.03], 1]),
        ...[-8, 8.1].flatMap(u => RAILS.map(([a, b]) => [[u, a, -.03], [u, b, -.03], [0, b, 8.17], [0, a, 8.17], .9])),
        ...[-1, 1].map(e => e * (GD + GT + .03)).flatMap(v => [[[-9, v, 0], [-8, v, 0], [0, v, 8.2], [0, v, 10], .5], [[9.25, v, 0], [8.1, v, 0], [0, v, 8.2], [0, v, 10], .5],
          // ㅑ 기둥의 앞면, 뒷면과 가로 획 셋(위 가로대, 오른쪽 두 획). 획은 고르게 옅게.
          [[8.05, v, 0], [9.25, v, 0], [9.25, v, 16.4], [8.05, v, 16.4], .8],
          ...[[9.25, 10.45, 10.9, 11.8], [9.25, 10.45, 12.8, 13.7], [5.85, 8.05, 15.35, 16.4]].map(([a, b, lo, hi]) => [[a, v, lo], [b, v, lo], [b, v, hi], [a, v, hi], .5])]),
      ] },
    crossings: [[-261.2, -505, -245.2, -505.6], [-234.9, -420.1, -219, -421.9]],
  },
  src: 'OSM way 419542255, 1154919683, 468202819, 456356719, 456356720 (ODbL)',
  estimated: ['plaza.poly.east', 'gate.offset', 'gate.height', 'gate.members', 'road.width', 'plaza.seal', 'plaza.basin', 'plaza.wall', 'plaza.seats', 'plaza.uplights', 'plaza.basin.glow'],
};

// 광장 동쪽 가장자리, 담장을 정문 축에 맞춘다 (사용자 지시: 위에서 볼 때 정문과 직각). OSM 외곽의 동쪽 변은 정문 축과 약 3.7° 어긋나 있어
// 그 변의 두 꼭짓점만 정문 축과 나란한 선(u = EAST_U) 위로 옮긴다(최대 3.4 m). 담장은 그 선에서 WALL_OUT 만큼 풀밭 쪽.
// 정문 축 좌표: u = 정문 장축(들어설 때 오른쪽 +), v = 정문에서 교내 쪽 거리. scripts/lib/zone-plaza-model.mjs 의 on(u, v) 와 같은 식.
// WALL_V: 담장의 정문 바깥쪽 끝, 교내 쪽 끝(v). 바깥쪽 끝을 길게 빼서 글씨가 가로등,가로수 줄(ROW_V0 부터)보다 바깥에 놓인다 (사용자 지시).
let ROW_LINE = null;
const WALL_V = [-29, 33.4], ROW_V0 = -18.5, EAST_U = -20, WALL_OUT = 1.8, EDGE_IN = 2.2 /* 담장 앞 가로등,가로수가 서는 한 줄: 포장 가장자리 안쪽 */, ROW_SP = 16, ROW_START = 2, EAST_OLD = [[-196.8, -421.8], [-212.6, -505.9]];
function squareToGate(g, polys) {
  const cr = Math.cos(g.ry), sr = Math.sin(g.ry), r1 = v => Math.round(v * 10) / 10;
  const on = (u, v) => [r1(g.x - u * cr + v * sr), r1(g.z + u * sr + v * cr)], vOf = (x, z) => (x - g.x) * sr + (z - g.z) * cr;
  for (const [ox, oz] of EAST_OLD) { const q = on(EAST_U, vOf(ox, oz)); for (const p of polys) for (let i = 0; i < p.length; i += 2) if (p[i] === ox && p[i + 1] === oz) { p[i] = q[0]; p[i + 1] = q[1]; } }
  g.plaza.wall.line = [...on(EAST_U - WALL_OUT, WALL_V[0]), ...on(EAST_U - WALL_OUT, WALL_V[1])];
  // 의자 몸통 가운데를 담장 글씨의 '교'(다섯째 글자) 가운데와 같은 v 에 둔다 (사용자 지시). 3.66 m = 글씨 판 시작에서 '교' 가운데까지
  // (scripts/bake-zone-models.mjs 아틀라스: 12 m 판 1024 px, 글자 48 px, 간격 68 px, 첫 글자 16 px), 0.5 m = 앉는 면 앞에서 몸통 가운데까지.
  g.plaza.seats[0].at[1] = Math.round((WALL_V[0] + g.plaza.wall.textAt + 3.66 - .5) * 10) / 10;
  // 충돌체 [u0, v0, u1, v1, 높이]: 사람이 못 지나가는 덩어리만. ㅅ 아래 통로는 비운다(다리 밑 높이가 2.2 m 보다 낮은 발치 쪽만 막는다).
  const uw = EAST_U - WALL_OUT, wl = WALL_V[1] - WALL_V[0], [h0, h1] = g.plaza.wall.h, seat = g.plaza.seats[0], ul = g.plaza.uplights, hb = ul.box[0] / 2;
  g.solids = [
    ...[-GD, GD].flatMap(c => [[-9, c - GT, -5.9, c + GT, 3.3], [5.9, c - GT, 8.05, c + GT, 3.3], [8.05, c - GT, 9.25, c + GT, 16.4]]),                       // 두 발치(판 두 겹)와 ㅑ 기둥
    ...[0, 1, 2, 3].map(i => [uw - .6, WALL_V[0] + wl * i / 4, uw, WALL_V[0] + wl * (i + 1) / 4, r1(h1 + (h0 - h1) * (.5 + .5 * Math.cos(Math.PI * i / 4)))]), // 담장(높이 곡선을 네 토막으로)
    [-(seat.w || .85) / 2, seat.at[1], (seat.w || .85) / 2, r1(seat.at[1] + (seat.d || 1.05)), seat.h || 1.35],                                               // 돌 의자
    ...ul.at.filter(t => t[5] === undefined).map(([u, v]) => [r1(u - hb), r1(v - hb), r1(u + hb), r1(v + hb), r1(ul.box[3] + ul.box[1] / 2)]),               // 바닥의 등 상자
  ].map(q => q.map(t => Math.round(t * 100) / 100));
  ROW_LINE = [...on(EAST_U - WALL_OUT, ROW_V0), ...on(EAST_U - WALL_OUT, WALL_V[1])]; // 가로등,가로수 줄의 기준선(담장 선 위, 줄이 시작하는 곳부터) // 글씨는 정문보다 바깥, 교내 쪽 끝은 수조 길이의 절반쯤
}

export const GATE_ROAD = [1, 16, -256.4, -527.3, -253.7, -521.7, -253.2, -505.3, -251.1, -480, -248.7, -471, -226.9, -421, -220.2, -394.6];
const ART_PARK = { n: '서울대 정문 예술 공원', p: [-96.1, -429.6, -150, -417.6, -180.1, -412.7, -190.9, -415.8, -196.8, -421.8, -212.6, -505.9, -212.1, -509.9, -211.6, -514.1,
  -205.5, -517.5, -169.2, -537.5, -143.4, -506.1, -133.3, -490.9, -129.3, -485] };
squareToGate(SNU_GATE, [SNU_GATE.plaza.poly, ART_PARK.p]);

const segD = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz, t = l ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l)) : 0; return Math.hypot(x - ax - t * dx, z - az - t * dz); };
const pip = (x, z, p) => { let c = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > z) != (p[j + 1] > z) && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; return c; };
// 광장 외곽(닫힌 다각형)까지, 또는 차도 [class, 폭, ...점] 띠까지의 거리. 안쪽은 0. grade-zone-plazas.mjs 도 같은 함수를 쓴다.
export function plazaDistance(x, z, poly, roads = []) {
  if (pip(x, z, poly)) return 0;
  let d = Infinity;
  for (let i = 0; i < poly.length; i += 2) { const j = (i + 2) % poly.length; d = Math.min(d, segD(x, z, poly[i], poly[i + 1], poly[j], poly[j + 1])); }
  for (const r of roads) for (let i = 2; i + 3 < r.length; i += 2) d = Math.min(d, segD(x, z, r[i], r[i + 1], r[i + 2], r[i + 3]) - r[1] / 2);
  return Math.max(0, d);
}

/**
 * 광장과 새 차도가 차지하는 자리에 남아 있는 옛 차도,보행 광장 띠(class ≤ 6)를 치우고 새 차도를 넣는다.
 * 좌표를 하나하나 지목하지 않고 자리로 판정한다(여유 MARGIN): 통째로 안에 있으면 삭제, 끝 구간만 걸치면 새 차도 위의 접속점 하나를 남기고 자른다.
 * 보도,계단(class ≥ 7)과 광장을 가로질러 지나가는 길은 건드리지 않는다. 멱등: 새로 반입한 문서와 이미 보정된 문서의 결과가 같다.
 */
const MARGIN = 6;
export function fitPlaza(doc, gate, road, areas = []) {
  const same = r => r.length === road.length && r.every((v, i) => v === road[i]);
  const inside = (x, z) => plazaDistance(x, z, gate.plaza.poly, [road]) <= MARGIN;
  const kept = [];
  for (const r of doc.roads) {
    if (same(r)) continue;
    if (r[0] > 6) { kept.push(r); continue; }
    const n = (r.length - 2) / 2, hit = Array.from({ length: n }, (_, i) => inside(r[2 + i * 2], r[3 + i * 2]));
    if (hit.every(Boolean)) continue;
    // 끝 구간이 자리에 걸치면 접속점 하나만 남긴다. 그 점이 새 차도 위가 아니면 포장 속에서 끊긴 막다른 길이므로 마저 자른다.
    const onRoad = i => plazaDistance(r[2 + i * 2], r[3 + i * 2], [], [road]) === 0;
    let a = 0, b = n;
    while (hit[a] && hit[a + 1]) a++;
    if (hit[a] && !onRoad(a)) a++;
    while (hit[b - 1] && hit[b - 2]) b--;
    if (hit[b - 1] && !onRoad(b - 1)) b--;
    if (b - a < 2) continue;
    kept.push(a || b < n ? [r[0], r[1], ...r.slice(2 + a * 2, 2 + b * 2)] : r);
  }
  doc.roads = [...kept, road.slice()];
  // 광장 포장이 대신하는 square 면은 빼고, 이름이 같은 면은 최신 외곽으로 바꾼다.
  const mid = p => { let x = 0, z = 0; for (let i = 0; i < p.length; i += 2) { x += p[i]; z += p[i + 1]; } return [x / (p.length / 2), z / (p.length / 2)]; };
  doc.areas = doc.areas.filter(a => !(a.t === 'square' && plazaDistance(...mid(a.p), gate.plaza.poly) === 0));
  for (const u of areas) { const a = doc.areas.find(q => q.n === u.n); if (a) a.p = u.p.slice(); }
  doc.monuments = [structuredClone(gate), ...doc.monuments.filter(m => m.kind !== gate.kind)];
  return doc;
}

// 선 [x,z,...] 위에서 점 (x, z) 에 가장 가까운 곳까지의 거리(선을 따라 잰 길이).
export function arcAt(pts, x, z) {
  let best = Infinity, at = 0, s = 0;
  for (let i = 0; i + 3 < pts.length; i += 2) {
    const ax = pts[i], az = pts[i + 1], dx = pts[i + 2] - ax, dz = pts[i + 3] - az, l = Math.hypot(dx, dz), t = l ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (l * l))) : 0, d = Math.hypot(x - ax - t * dx, z - az - t * dz);
    if (d < best) { best = d; at = s + t * l; }
    s += l;
  }
  return at;
}

/**
 * 정문 일대 가로등 줄 (존 JSON 의 lamps, src/zones.js 가 기존 가로등 시스템에 넘긴다). 위치와 수는 사용자 지시, 실측 아님.
 *   1. 정문 차도 양쪽: 32 m 간격 3자리. 교내 쪽 첫 자리가 수조 꼭짓점과 나란하다.
 *   모두 양쪽으로 비추는 T 자형(tee, 사용자 지시).
 *   2. 정문 왼쪽(포장 동쪽 가장자리, 풀밭 가장자리에 붙여): 16 m 간격, 사이사이에 가로수(snuTrees).
 */
const LAMP_POOL = 2, LAMP_DIM = .8; // 바닥 빛 범위 배율, 세기 배율: 넓고 옅게 (사용자 지시)
export function snuLamps(gate = SNU_GATE, road = GATE_ROAD) {
  const cr = Math.cos(gate.ry), sr = Math.sin(gate.ry), b = gate.plaza.basin, v = b.at + b.l, path = road.slice(2);
  const SP = 32, N = 3, apex = arcAt(path, gate.x + v * sr, gate.z + v * cr);
  const [x0, z0, x1, z1] = ROW_LINE, l = Math.hypot(x1 - x0, z1 - z0), F = WALL_OUT + EDGE_IN - .9, nx = -(z1 - z0) / l * F, nz = (x1 - x0) / l * F; // 담장 앞(광장 쪽) 선: 가로등은 그 선에서 광장 쪽 0.9 m(배치기의 연석 띄움), 곧 포장 가장자리 안쪽 EDGE_IN 에 선다
  const r1 = v => Math.round(v * 10) / 10;
  return [
    { path, w: road[1], c: 1, sp: SP, start: r1(apex - SP * (N - 1)), count: N, tee: true, pool: LAMP_POOL, dim: LAMP_DIM },
    { path: [x0 + nx, z0 + nz, x1 + nx, z1 + nz].map(r1), c: 2, sp: ROW_SP, start: ROW_START + ROW_SP, side: 1, tee: true, pool: LAMP_POOL, dim: LAMP_DIM }, // 글씨 바로 앞 첫 자리는 비운다 (사용자 지시)
  ];
}

// 담장 앞 가로등 사이사이(가운데)에 서는 가로수 [x, z, 높이 m, 수종, 보호판 한 변 m, 방위]. 가로등과 같은 선 위. 사용자 지시, 실측 아님.
export function snuTrees(gate = SNU_GATE) {
  const [x0, z0, x1, z1] = ROW_LINE, l = Math.hypot(x1 - x0, z1 - z0), tx = (x1 - x0) / l, tz = (z1 - z0) / l, F = WALL_OUT + EDGE_IN, out = [];
  for (let s = ROW_START + ROW_SP / 2; s + ROW_SP / 2 <= l; s += ROW_SP) out.push([Math.round((x0 + tx * s - tz * F) * 10) / 10, Math.round((z0 + tz * s + tx * F) * 10) / 10, 7.5, 'zelk', 1.8, gate.ry]); // 높이 7.5 m 느티(청크 가로수와 같은 나무), 밑동에 1.8 m 보호판
  return out;
}
// LAY_ROAD: 정문 옆 차도 띠를 존 도로로 깔지 여부. 끄면 옛 도로 정리와 가로등 줄(차도 중심선 기준)은 그대로 두고 띠와 횡단보도만 뺀다 (사용자 지시 2026-12-10).
const LAY_ROAD = false, same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
export const applySnuGatePlaza = doc => {
  fitPlaza(doc, SNU_GATE, GATE_ROAD, [ART_PARK]);
  if (!LAY_ROAD) doc.roads = doc.roads.filter(r => !same(r, GATE_ROAD));
  for (const m of doc.monuments || []) if (m.plaza?.crossings && !LAY_ROAD) m.plaza.crossings = [];
  doc.lamps = snuLamps(); doc.trees = snuTrees(); return doc;
};
