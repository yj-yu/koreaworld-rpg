// 우주 궤도 계산(public/space/orbits.js) 시험: 행성과 달은 실제 천문 현상 날짜와 대조하고, 인공위성은 공개 제원이 궤도에 그대로 나타나는지 본다.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  PLANET_EL, keplerE, planetElements, orbitPointEcl, planetEcl, sunMeanLonDeg, gmstRad, moonEcl,
  SATS, satNodeRad, satDirAt, satDir, altU,
} from '../public/space/orbits.js';

const J2000 = 946728e6, day = iso => (Date.parse(iso) - J2000) / 864e5;
const deg = r => r * 180 / Math.PI, wrap = a => ((a % 360) + 360) % 360, gap = (a, b) => Math.abs(((a - b + 540) % 360) - 180);
const helio = (id, iso) => { const p = planetEcl(id, day(iso)), r = Math.hypot(...p); return { lon: wrap(deg(Math.atan2(p[1], p[0]))), lat: deg(Math.asin(p[2] / r)), r }; };
const sunLon = iso => wrap(helio('earth', iso).lon + 180);
let n = 0; const ok = m => { n++; console.log('[PASS] ' + m); };

// 1) 케플러 방정식과 궤도 요소
{
  for (const [M, e] of [[0, 0], [1, .2], [3, .2056], [-2.5, .0934], [6.2, .9]]) { const E = keplerE(M, e); assert.ok(Math.abs(E - e * Math.sin(E) - M) < 1e-9, `kepler M=${M} e=${e}`); }
  assert.ok(Number.isFinite(keplerE(NaN, NaN)));
  assert.equal(planetElements('pluto', 0), null);
  assert.deepEqual(planetEcl('pluto', 0), [0, 0, 0]);
  assert.ok(planetEcl('mars', NaN).every(Number.isFinite), 'NaN 날짜에도 유한한 값');
  assert.equal(Object.keys(PLANET_EL).length, 8);
  // 궤도 위의 점은 근일점 a(1-e)과 원일점 a(1+e) 사이에 있다
  for (const id of Object.keys(PLANET_EL)) {
    const el = planetElements(id, 9800); let lo = 1e9, hi = 0;
    for (let i = 0; i < 360; i++) { const r = Math.hypot(...orbitPointEcl(el, i * Math.PI / 180)); lo = Math.min(lo, r); hi = Math.max(hi, r); }
    assert.ok(Math.abs(lo - el.a * (1 - el.e)) < 1e-3 && Math.abs(hi - el.a * (1 + el.e)) < 1e-3, `${id} 근일점과 원일점`);
  }
  ok('케플러 방정식, 8개 행성의 근일점과 원일점 거리');
}

// 2) 행성: 실제 충(지구와 행성이 태양에서 같은 쪽에 놓이는 날)과 춘분, 근일점
{
  for (const [id, iso] of [['mars', '2025-01-16T02:30:00Z'], ['jupiter', '2024-12-07T21:00:00Z'], ['saturn', '2025-09-21T06:00:00Z']]) {
    const d = gap(helio('earth', iso).lon, helio(id, iso).lon);
    assert.ok(d < .3, `${id} 충 ${iso}: 황경 차 ${d.toFixed(3)}도`);
  }
  assert.ok(gap(sunLon('2025-03-20T09:01:00Z'), 0) < .5, '2025년 춘분에 해의 황경 0도');
  assert.ok(gap(sunLon('2025-06-21T02:42:00Z'), 90) < .5, '2025년 하지에 해의 황경 90도');
  assert.ok(Math.abs(helio('earth', '2025-01-04T13:00:00Z').r - .98333) < 2e-4, '지구 근일점 거리');
  assert.ok(Math.abs(helio('earth', '2025-07-03T20:00:00Z').r - 1.01664) < 2e-4, '지구 원일점 거리');
  let maxLat = 0; for (let i = 0; i < 88; i++) maxLat = Math.max(maxLat, Math.abs(helio('mercury', new Date(Date.UTC(2025, 0, 1 + i)).toISOString()).lat));
  assert.ok(Math.abs(maxLat - 7.0) < .05, `수성 궤도 기울기 7도 (${maxLat.toFixed(2)})`);
  assert.ok(gap(sunMeanLonDeg(day('2025-03-20T09:01:00Z')), 0) < 2.5, '평균 태양은 실제 태양과 균시차(2도 안팎) 안에서 같다');
  ok('행성 위치: 2024 ~ 2025년 화성, 목성, 토성의 충과 춘분, 하지, 지구 근일점과 원일점');
}

// 3) 달: 일식(달과 해가 같은 황경, 황위 0 근처), 보름, 근지점 거리
{
  const ecl = '2024-04-08T18:18:00Z', m = moonEcl(day(ecl));
  assert.ok(gap(deg(m.lon), sunLon(ecl)) < 1 && Math.abs(deg(m.lat)) < 1, `2024-04-08 개기일식: 황경 차 ${gap(deg(m.lon), sunLon(ecl)).toFixed(2)}, 황위 ${deg(m.lat).toFixed(2)}`);
  const full = '2025-01-13T22:27:00Z';
  assert.ok(gap(deg(moonEcl(day(full)).lon) - sunLon(full), 180) < 1, '2025-01-13 보름');
  const peri = moonEcl(day('2024-03-10T07:04:00Z')).dist * 6378.14;
  assert.ok(Math.abs(peri - 356895) < 3000, `2024-03-10 근지점 거리 ${peri.toFixed(0)} km`);
  let lo = 1e9, hi = 0, maxB = 0; for (let i = 0; i < 400; i++) { const x = moonEcl(9000 + i * .25); lo = Math.min(lo, x.dist); hi = Math.max(hi, x.dist); maxB = Math.max(maxB, Math.abs(deg(x.lat))); }
  assert.ok(lo > 55.5 && hi < 64.2 && maxB > 4.8 && maxB < 5.6, '달 거리 56 ~ 64 지구 반지름, 황위 최대 약 5.1도');
  assert.ok(Number.isFinite(moonEcl(NaN).lon));
  ok('달 위치: 2024년 개기일식, 2025년 1월 보름, 근지점 거리');
}

// 4) 인공위성: 제원이 궤도에 그대로 나타난다
{
  const now = day('2026-12-16T12:00:00Z');
  assert.ok(SATS.length >= 5 && new Set(SATS.map(s => s.id)).size === SATS.length);
  for (const s of SATS) {
    assert.ok([s.alt, s.inc, s.per, s.size].every(Number.isFinite) && s.color.length === 3 && s.name && s.info, s.id + ' 자료');
    // 추정한 항목은 화면 설명에도 '추정'이라고 밝힌다
    if (s.est) assert.ok(s.info.includes('추정'), s.id + ' 추정 표시');
    const v = satDir(s, now); assert.ok(Math.abs(Math.hypot(...v) - 1) < 1e-9, s.id + ' 방향 벡터');
    assert.ok(satDir(s, NaN).every(Number.isFinite), s.id + ' NaN 안전');
    // 높이와 주기는 케플러 제3법칙으로 서로 맞아야 한다 (지구 중력 상수 398600.4418 km3/s2, 적도 반지름 6378.137 km)
    const T = 2 * Math.PI * Math.sqrt((6378.137 + s.alt) ** 3 / 398600.4418) / 60;
    assert.ok(Math.abs(T - s.per) / s.per < .005, `${s.id} 주기 ${s.per}분과 높이 ${s.alt} km (계산 ${T.toFixed(2)}분)`);
  }
  // 정지궤도: 언제나 적도 위 동경 128.2도
  const geo = SATS.find(s => s.kind === 'geo');
  for (const d of [0, now, now + .37, now + 123.4]) {
    const v = satDir(geo, d);
    assert.ok(Math.abs(v[2]) < 1e-12 && gap(deg(Math.atan2(v[1], v[0])) - deg(gmstRad(d)), geo.lon) < 1e-6, '정지궤도 위성은 지구와 함께 돈다');
  }
  // 태양동기궤도: 승교점이 늘 평균 태양에서 (지방시 - 12시) x 15도 떨어져 있고, 가장 높은 위도는 180 - 기울기
  for (const s of SATS.filter(s => s.kind === 'sso')) {
    for (const d of [now, now + 91, now + 200.5]) assert.ok(gap(deg(satNodeRad(s, d)) - sunMeanLonDeg(d), (s.ltan - 12) * 15) < 1e-6, s.id + ' 승교점 지방시');
    let maxDec = 0; const node = satNodeRad(s, now); for (let i = 0; i < 720; i++) maxDec = Math.max(maxDec, Math.abs(deg(Math.asin(satDirAt(s, node, i * Math.PI / 360)[2]))));
    assert.ok(Math.abs(maxDec - (180 - s.inc)) < .05, `${s.id} 최고 위도 ${maxDec.toFixed(2)}`);
  }
  // 국제우주정거장: 위도 51.6도를 넘지 않고, 한 주기 뒤 같은 자리로 돌아온다
  const iss = SATS.find(s => s.id === 'iss'); let top = 0;
  for (let i = 0; i < 2000; i++) top = Math.max(top, Math.abs(deg(Math.asin(satDir(iss, now + i * .0007)[2]))));
  assert.ok(top <= iss.inc + 1e-6 && top > iss.inc - .5, `국제우주정거장 최고 위도 ${top.toFixed(2)}`);
  const a = satDir(iss, now), b = satDir(iss, now + iss.per / 1440), half = satDir(iss, now + iss.per / 2880);
  assert.ok(a[0] * b[0] + a[1] * b[1] + a[2] * b[2] > .9999 && a[0] * half[0] + a[1] * half[1] + a[2] * half[2] < -.99, '한 주기에 한 바퀴');
  ok(`인공위성 ${SATS.length}개: 높이와 주기, 정지궤도 경도, 태양동기궤도 지방시, 궤도 기울기`);
}

// 5) 화면 축척: 낮은 궤도는 우주선이 다가갈 수 있는 높이(지구 반지름 1.12배) 위, 정지궤도는 달(4배)보다 안쪽
{
  let prev = 1; for (const km of [200, 424, 528, 550, 685, 2000, 20200, 35786, 384400]) { const u = altU(km); assert.ok(u > prev, 'altU 단조 증가'); prev = u; }
  assert.ok(altU(0) === 1 && altU(NaN) === 1 && altU(-5) === 1);
  assert.ok(Math.min(...SATS.map(s => altU(s.alt))) > 1.15, '가장 낮은 위성도 우주선 최저 높이 위');
  assert.ok(altU(35786) > 1.6 && altU(35786) < 3 && Math.abs(altU(384400) - 4) < .02, '정지궤도는 달 궤도 안쪽, 달 거리에서 4배');
  assert.equal(altU(424, 6), 6 * altU(424));
  ok('궤도 높이 축척');
}

// 6) 우주 장면이 이 계산을 쓰고, 시점 전환과 인공위성 키가 있다
{
  const src = fs.readFileSync(new URL('../public/space/space.js', import.meta.url), 'utf8');
  assert.match(src, /from '\.\/orbits\.js'/);
  assert.match(src, /planetEcl\(b\.id, d, _e3\)/, '행성은 타원 궤도 위치를 쓴다');
  assert.match(src, /e\.code === 'KeyV'\) setView\(S\.view \+ 1\)/, 'V 키로 시점 전환');
  assert.match(src, /e\.code === 'KeyB'\) nextSat\(\)/, 'B 키로 인공위성');
  assert.match(src, /const VIEWS = \['따라가기', '고정: 태양계', '고정: 천체'\]/);
  ok('우주 장면 연결');
}
console.log(`\nALL space-orbits tests PASSED (${n} groups)`);
