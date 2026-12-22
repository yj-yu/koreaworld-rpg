// 밤하늘 별(public/lib/star-sky.js): 별 자리, 도시 빛에 따른 맨눈 한계 등급, 달빛
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { skyRot, skySqm, nelm, cityGlow, lstDeg, createStarSky, planetsAt, extinct, EXT_K } from '../public/lib/star-sky.js';
import * as THREE from 'three';
const data = JSON.parse(readFileSync(new URL('../public/data/stars-bsc5.json', import.meta.url)));
const R = Math.PI / 180;
const toGame = (m, ra, de) => { const v = [Math.cos(de * R) * Math.cos(ra * R), Math.cos(de * R) * Math.sin(ra * R), Math.sin(de * R)]; return [0, 1, 2].map(i => m[i * 3] * v[0] + m[i * 3 + 1] * v[1] + m[i * 3 + 2] * v[2]); };
const altAz = g => ({ alt: Math.asin(g[1]) / R, az: ((Math.atan2(g[0], -g[2]) / R) + 360) % 360 });
// 1. 북극성(RA 37.95, Dec 89.26): 서울에서 고도가 위도와 같고 북쪽
const at = Date.UTC(2026, 11, 24, 12, 0); // 21시 KST
const p = altAz(toGame(skyRot(at, 37.5665, 126.978), 37.95, 89.26));
assert.ok(Math.abs(p.alt - 37.57) < 1, 'polaris alt ' + p.alt); assert.ok(p.az < 2 || p.az > 358, 'polaris az ' + p.az);
// 2. 시리우스: 표준 식(시간각)과 같은 고도, 방위
const ra = 101.29, de = -16.72, H = (lstDeg(at, 126.978) - ra) * R, la = 37.5665 * R;
const alt = Math.asin(Math.sin(de * R) * Math.sin(la) + Math.cos(de * R) * Math.cos(la) * Math.cos(H)) / R;
const az = (Math.atan2(-Math.sin(H) * Math.cos(de * R), Math.sin(de * R) * Math.cos(la) - Math.cos(de * R) * Math.sin(la) * Math.cos(H)) / R + 360) % 360;
const s = altAz(toGame(skyRot(at, 37.5665, 126.978), ra, de));
assert.ok(Math.abs(s.alt - alt) < .01 && Math.abs(s.az - az) < .01, JSON.stringify({ s, alt, az }));
assert.ok(alt > 0 && az > 90 && az < 180, '12월 밤 9시 시리우스는 남동쪽 하늘 ' + alt + ' ' + az);
// 3. 하늘 밝기: 서울 도심 < 대전 < 영양(먼 산골), 한계 등급 서울 약 3, 산골 6 이상
const seoul = nelm(skySqm(37.5665, 126.978)), dj = nelm(skySqm(36.3504, 127.3845)), dark = nelm(skySqm(36.66, 129.15));
assert.ok(seoul > 2.3 && seoul < 3.5, 'seoul ' + seoul); assert.ok(dj > seoul + .5 && dj < 5, 'daejeon ' + dj); assert.ok(dark > 5.8, 'yeongyang ' + dark);
assert.equal(cityGlow(NaN, 1), 0);
// 4. 보름달이 높이 뜨면 산골에서도 별이 줄고, 박명(해 -10도)이면 더 줄어듦
const full = nelm(skySqm(36.66, 129.15, { up: true, alt: 60, frac: 1 })), tw = nelm(skySqm(36.66, 129.15, null, -10));
assert.ok(full < dark - .8 && full > 4, 'full moon ' + full); assert.ok(tw < full, 'twilight ' + tw);
// 5. 그리기: 별 수, 보이는 별 수가 도시에서 적음, 구름이면 k 0
const sky = createStarSky(THREE, data); assert.equal(sky.points.geometry.attributes.position.count, data.s.length / 4 + 5);
sky.set({ at, lat: 37.5665, lon: 126.978, k: 1 }); const nS = sky.info.seen;
sky.set({ at, lat: 36.66, lon: 129.15, k: 1 }); const nD = sky.info.seen;
assert.ok(nS < 120 && nD > 1500, JSON.stringify({ nS, nD }));
sky.frame({ position: new THREE.Vector3(5, 6, 7) }); assert.equal(sky.points.matrixWorld.elements[12], 5);
sky.set(null); assert.equal(sky.points.visible, false); sky.dispose();
// 6. 행성: 충(해 반대편) 날짜에 이각 약 180도, 금성은 47도 넘게 떨어지지 않음, 밝기 어림
const el = (d, nm) => planetsAt(Date.parse(d)).find(q => q.name === nm);
assert.ok(el('2026-01-10T12:00Z', '목성').elong > 175, '목성 충 ' + el('2026-01-10T12:00Z', '목성').elong);
assert.ok(el('2025-09-21T12:00Z', '토성').elong > 175, '토성 충');
const ma = el('2027-02-19T12:00Z', '화성'); assert.ok(ma.elong > 170 && ma.mag < -.8 && ma.mag > -1.6, '화성 충 ' + JSON.stringify(ma));
for (let d = 0; d < 600; d += 20) { const v = planetsAt(Date.UTC(2026, 0, 1) + d * 864e5).find(q => q.name === '금성'); assert.ok(v.elong < 48 && v.mag < -3.5 && v.mag > -5, JSON.stringify(v)); }
const ju = el('2026-01-10T12:00Z', '목성'); assert.ok(ju.mag < -2.4 && ju.mag > -2.9, '목성 밝기 ' + ju.mag);
// 목성 충 때 적경 약 7시간 20분, 적위 약 +22도(쌍둥이자리)
const jra = (Math.atan2(ju.v[1], ju.v[0]) / R + 360) % 360 / 15, jde = Math.asin(ju.v[2]) / R;
assert.ok(Math.abs(jra - 7.33) < .3 && Math.abs(jde - 22.2) < 1.5, '목성 자리 ' + jra + ' ' + jde);
// 7. 밤 지평선 도시 빛 번짐(environment uCitySkyglow): cityGlow 로그 눈금(서울 1, 대전 .87 남짓, 영양 .2 아래)
const env = readFileSync(new URL('../src/environment.js', import.meta.url), 'utf8');
assert.match(env, /skyglow\.value = eve && eve \* glowAt\(\)/); assert.match(env, /Math\.log10\(1 \+ starMod\.cityGlow\(sunAt\.lat, sunAt\.lon\)\) \/ 2/);
const gk = (a, o) => Math.min(1, Math.log10(1 + cityGlow(a, o)) / 2);
assert.equal(gk(37.5665, 126.978), 1); assert.ok(gk(36.3504, 127.3845) > .8 && gk(36.3504, 127.3845) < 1); assert.ok(gk(36.66, 129.15) < .2);
// 8. 대기 소광: 천정 0, 고도 30도 1공기량 더(.25), 10도 약 1.2등급, 2도 아래 안 보임; 셰이더도 같은 식
assert.equal(+extinct(90).toFixed(6), 0); assert.ok(Math.abs(extinct(30) - EXT_K) < 1e-9); assert.ok(extinct(10) > 1 && extinct(10) < 1.3); assert.equal(extinct(1), Infinity);
const vs = createStarSky(THREE, data).points.material.vertexShader; assert.match(vs, /X=1\.\/max\(al,\.035\)/); assert.match(vs, new RegExp('aV-' + EXT_K + '\\*\\(X-1\\.\\)'));
console.log('star-sky OK', { ju: [+jra.toFixed(2), +jde.toFixed(1), ju.mag], seoul: +seoul.toFixed(2), dj: +dj.toFixed(2), dark: +dark.toFixed(2), full: +full.toFixed(2), nS, nD });
