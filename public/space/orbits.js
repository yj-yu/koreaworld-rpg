// 우주 궤도 계산 (public/space/orbits.js): 행성 타원 궤도, 달, 지구 둘레 인공위성. 번들 밖 모듈이고 space.js만 부른다.
// three.js나 DOM 없이 수만 다뤄서 Node 시험(tests/space-orbits.mjs)에서 그대로 부른다. d는 J2000(2000-01-01 12:00 UTC)부터 센 날수.
// 좌표: 황도 좌표는 [x 춘분점 쪽, y 황경 90도 쪽, z 황도 북쪽], 적도 좌표는 [X 춘분점 쪽, Y 적경 90도 쪽, Z 북극 쪽].
const M = Math, RAD = M.PI / 180, fin = v => (Number.isFinite(v) ? v : 0);
const wrap360 = a => ((a % 360) + 360) % 360;

// ---------- 행성 ----------
// NASA JPL Solar System Dynamics "Approximate Positions of the Planets" 표 1 (1800 ~ 2050년, J2000 평균 황도와 춘분점 기준, 미국 정부 저작물로 퍼블릭 도메인).
// [장반경 AU, 이심률, 기울기 도, 평균 경도 도, 근일점 경도 도, 승교점 경도 도] 다음에 같은 순서의 100년당 변화량. 지구 줄은 지구와 달의 질량 중심이다.
export const PLANET_EL = {
  mercury: [0.38709927, 0.20563593, 7.00497902, 252.25032350, 77.45779628, 48.33076593, 0.00000037, 0.00001906, -0.00594749, 149472.67411175, 0.16047689, -0.12534081],
  venus: [0.72333566, 0.00677672, 3.39467605, 181.97909950, 131.60246718, 76.67984255, 0.00000390, -0.00004107, -0.00078890, 58517.81538729, 0.00268329, -0.27769418],
  earth: [1.00000261, 0.01671123, -0.00001531, 100.46457166, 102.93768193, 0, 0.00000562, -0.00004392, -0.01294668, 35999.37244981, 0.32327364, 0],
  mars: [1.52371034, 0.09339410, 1.84969142, -4.55343205, -23.94362959, 49.55953891, 0.00001847, 0.00007882, -0.00813131, 19140.30268499, 0.44441088, -0.29257343],
  jupiter: [5.20288700, 0.04838624, 1.30439695, 34.39644051, 14.72847983, 100.47390909, -0.00011607, -0.00013253, -0.00183714, 3034.74612775, 0.21252668, 0.20469106],
  saturn: [9.53667594, 0.05386179, 2.48599187, 49.95424423, 92.59887831, 113.66242448, -0.00125060, -0.00050991, 0.00193609, 1222.49362201, -0.41897216, -0.28867794],
  uranus: [19.18916464, 0.04725744, 0.77263783, 313.23810451, 170.95427630, 74.01692503, -0.00196176, -0.00004397, -0.00242939, 428.48202785, 0.40805281, 0.04240589],
  neptune: [30.06992276, 0.00859048, 1.77004347, -55.12002969, 44.96476227, 131.78422574, 0.00026291, 0.00005105, 0.00035372, 218.45945325, -0.32241464, -0.00508664],
};
// 케플러 방정식 E - e sin E = M (라디안). 행성 이심률(0.21 이하)에서는 몇 번 안에 끝난다.
export function keplerE(Mrad, e) {
  const m = fin(Mrad), ec = M.min(.95, M.max(0, fin(e)));
  let E = m + ec * M.sin(m) * (1 + ec * M.cos(m));
  for (let i = 0; i < 12; i++) { const dE = (E - ec * M.sin(E) - m) / (1 - ec * M.cos(E)); E -= dE; if (M.abs(dE) < 1e-11) break; }
  return E;
}
// 그 날짜의 궤도 요소 (각은 라디안, mean은 평균 근점 이각)
export function planetElements(id, d) {
  const el = PLANET_EL[id]; if (!el) return null;
  const T = fin(d) / 36525, v = i => el[i] + el[i + 6] * T;
  const node = v(5), peri = v(4);
  return { a: v(0), e: v(1), inc: v(2) * RAD, node: node * RAD, arg: (peri - node) * RAD, mean: wrap360(v(3) - peri) * RAD };
}
// 궤도 위 한 점: 이심 근점 이각 E(라디안)일 때 태양 중심 황도 좌표 (AU). 궤도선을 그릴 때는 E를 0 ~ 2pi로 돌린다.
export function orbitPointEcl(el, E, out = [0, 0, 0]) {
  if (!el) { out[0] = out[1] = out[2] = 0; return out; }
  const xp = el.a * (M.cos(E) - el.e), yp = el.a * M.sqrt(1 - el.e * el.e) * M.sin(E);
  const cw = M.cos(el.arg), sw = M.sin(el.arg), cO = M.cos(el.node), sO = M.sin(el.node), cI = M.cos(el.inc), sI = M.sin(el.inc);
  out[0] = (cw * cO - sw * sO * cI) * xp + (-sw * cO - cw * sO * cI) * yp;
  out[1] = (cw * sO + sw * cO * cI) * xp + (-sw * sO + cw * cO * cI) * yp;
  out[2] = sw * sI * xp + cw * sI * yp;
  return out;
}
// 그 날짜에 행성이 있는 곳: 태양 중심 황도 좌표 (AU)
export function planetEcl(id, d, out = [0, 0, 0]) {
  const el = planetElements(id, d);
  return orbitPointEcl(el, el ? keplerE(el.mean, el.e) : 0, out);
}
// 평균 태양의 황경 (도). 태양동기궤도의 지방시가 이 평균 태양을 기준으로 정해진다.
export const sunMeanLonDeg = d => wrap360(PLANET_EL.earth[3] + 180 + PLANET_EL.earth[9] * fin(d) / 36525);
// 그리니치 평균 항성시 (라디안): 그리니치 자오선이 향한 적경
export const gmstRad = d => wrap360(280.46061837 + 360.98564736629 * fin(d)) * RAD;

// ---------- 달 ----------
// 천문력(Astronomical Almanac)의 저정밀 식: 황경 약 0.3도, 황위 약 0.2도 안에서 맞는다. 돌려주는 값은 지구 중심 황경, 황위(라디안)와 거리(지구 반지름 배수).
export function moonEcl(d, out = { lon: 0, lat: 0, dist: 60.27 }) {
  const T = fin(d) / 36525, s = (a, b) => M.sin((a + b * T) * RAD), c = (a, b) => M.cos((a + b * T) * RAD);
  const lon = 218.32 + 481267.8813 * T + 6.29 * s(134.9, 477198.85) - 1.27 * s(259.2, -413335.38) + .66 * s(235.7, 890534.23) + .21 * s(269.9, 954397.70) - .19 * s(357.5, 35999.05) - .11 * s(186.6, 966404.05);
  const lat = 5.13 * s(93.3, 483202.03) + .28 * s(228.2, 960400.87) - .28 * s(318.3, 6003.18) - .17 * s(217.6, -407332.20);
  const par = .9508 + .0518 * c(134.9, 477198.85) + .0095 * c(259.2, -413335.38) + .0078 * c(235.7, 890534.23) + .0028 * c(269.9, 954397.70);
  out.lon = wrap360(lon) * RAD; out.lat = lat * RAD; out.dist = 1 / M.sin(par * RAD);
  return out;
}

// ---------- 지구 둘레 인공위성 ----------
// 높이, 기울기, 주기, 승교점 지방시(ltan, 시), 정지궤도 경도(lon, 동경 도)는 공개 제원이다.
//   국제우주정거장: Wikidata Q25271 (CC0), 근지점 419 km, 원지점 429 km, 기울기 51.63도, 주기 92.92분
//   아리랑 3호, 3A호, 5호와 천리안 2A, 2B호: 한국항공우주연구원 공개 제원을 정리한 ESA eoPortal 위성 임무 문서의 수치
// 추정: 궤도 위 어디쯤인지(u0)는 실시간 추적 자료(TLE) 없이는 알 수 없어 임의로 두었다. 국제우주정거장은 궤도면 방향(raan0)도 추정이고,
//   하루 약 4.95도씩 서쪽으로 도는 빠르기(raanRate)만 지구 편평도(J2)로 계산한 값이다. 태양동기궤도는 지방시가 제원이라 궤도면 방향이 실제와 같다.
// est: 화면에 '추정'으로 밝히는 항목.
export const SATS = [
  { id: 'iss', name: '국제우주정거장', kind: 'leo', alt: 424, inc: 51.63, per: 92.92, raan0: 40, raanRate: -4.95, u0: 0, size: 2.2, color: [1, .95, .8], est: 'plane',
    info: '여러 나라가 함께 운영하는 유인 우주정거장입니다. 높이 약 420 km에서 적도와 51.6도 기운 궤도를 약 93분에 한 바퀴 돕니다. 궤도면 방향과 궤도 위 위치는 추정입니다.' },
  { id: 'kompsat3', name: '아리랑 3호', kind: 'sso', alt: 685.1, inc: 98.13, per: 98.5, ltan: 13.5, u0: 70, size: 1, color: [.55, .9, 1], est: 'phase',
    info: '2012년에 발사한 지구관측 위성입니다. 높이 685 km 태양동기궤도를 98.5분에 한 바퀴 돌고, 늘 지방시 오후 1시 30분쯤 적도를 북쪽으로 지납니다. 궤도 위 위치는 추정입니다.' },
  { id: 'kompsat3a', name: '아리랑 3A호', kind: 'sso', alt: 528, inc: 97.513, per: 95.2, ltan: 13.5, u0: 205, size: 1, color: [.6, 1, .75], est: 'phase',
    info: '2015년에 발사한 지구관측 위성으로 적외선 센서를 함께 실었습니다. 높이 528 km 태양동기궤도를 95.2분에 한 바퀴 돕니다. 궤도 위 위치는 추정입니다.' },
  { id: 'kompsat5', name: '아리랑 5호', kind: 'sso', alt: 550, inc: 97.6, per: 95.78, ltan: 6, u0: 140, size: 1, color: [1, .8, .55], est: 'phase',
    info: '2013년에 발사한 영상레이더 위성입니다. 높이 550 km에서 낮과 밤의 경계를 따라 도는 여명 황혼 궤도(승교점 지방시 오전 6시)를 95.8분에 한 바퀴 돕니다. 궤도 위 위치는 추정입니다.' },
  { id: 'geokompsat2', name: '천리안 2A, 2B호', kind: 'geo', alt: 35786, inc: 0, per: 1436.07, lon: 128.2, size: 1.3, color: [1, .7, .95], est: '',
    info: '적도 위 높이 35,786 km 정지궤도의 동경 128.2도 부근에 있습니다. 지구 자전과 같은 빠르기로 돌아 한반도 쪽 하늘에 늘 떠 있습니다. 2A호(2018년 발사)는 기상을, 2B호(2020년 발사)는 바다와 대기 환경을 관측합니다.' },
];
// 궤도면의 승교점 적경 (라디안)
export function satNodeRad(s, d) {
  if (s.kind === 'sso') return wrap360(sunMeanLonDeg(d) + (s.ltan - 12) * 15) * RAD;
  return wrap360(fin(s.raan0) + fin(s.raanRate) * fin(d)) * RAD;
}
// 궤도면 안의 각 u(승교점에서 잰 각, 라디안)에 있는 점: 지구 중심 적도 좌표의 방향 벡터
export function satDirAt(s, node, u, out = [0, 0, 0]) {
  const i = s.inc * RAD, cu = M.cos(u), su = M.sin(u), cO = M.cos(node), sO = M.sin(node), ci = M.cos(i);
  out[0] = cO * cu - sO * su * ci; out[1] = sO * cu + cO * su * ci; out[2] = su * M.sin(i);
  return out;
}
// 그 날짜에 위성이 있는 방향 (지구 중심 적도 좌표의 방향 벡터)
export function satDir(s, d, out = [0, 0, 0]) {
  if (s.kind === 'geo') { const a = gmstRad(d) + s.lon * RAD; out[0] = M.cos(a); out[1] = M.sin(a); out[2] = 0; return out; }
  const rev = fin(d) * 1440 / s.per;
  return satDirAt(s, satNodeRad(s, d), (wrap360(fin(s.u0)) / 360 + (rev - M.floor(rev))) * 2 * M.PI, out);
}
// 화면에서의 궤도 반지름: 지구 반지름 er의 몇 배인가. 실제 비율로는 낮은 궤도가 지표에 붙고 정지궤도가 달 너머로 나가서
// (이 장면의 달은 지구 반지름 4배 거리) 높이를 0.398 제곱으로 줄였다. 달 거리(384,400 km)에서 4배가 되게 맞춘 식이다.
export const altU = (km, er = 1) => er * (1 + .587 * (M.max(0, fin(km)) / 6371) ** .398);
