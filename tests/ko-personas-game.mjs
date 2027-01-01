#!/usr/bin/env node
// KO-Personas-Full-51M 게임 연동 + Participatory Play-as-Data(playlog.js, me.js) 통합 시험
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { sampleKoPersona, normProvince } from '../public/npc/ko-personas.js';
import { create as createSim } from '../public/npc/npc-sim.js';
import { buildPlayDataPayload, ecoSummary, reset as resetPlaylog } from '../public/god/playlog.js';

const rd = p => fs.readFileSync(p, 'utf8');
const rj = p => JSON.parse(rd(p));

// 1. KO-Personas-Full-51M 경량 통계 표 검증 (< 25 KB, 17개 시도, KSCO-7 성별 현실성)
const rawTables = rd('public/data/npc/ko-personas-tables.json');
assert.ok(Buffer.byteLength(rawTables, 'utf8') < 25000, 'tables JSON stays compact (< 25 KB)');
assert.ok(!rawTables.includes('\u00b7'), 'no middle dot in ko-personas-tables.json');
const T = JSON.parse(rawTables);
assert.equal(T.schema, 'ko-personas-game-tables/v1');
assert.equal(T.provinces.length, 17);
assert.equal(T.ksco.length, 9);
assert.equal(T.ksic.length, 16);
assert.equal(T.hobbies.length, 32);
assert.ok(T.totalAgents >= 5_000_000, `built from real KO-Personas microdata (${T.totalAgents})`);
// KOSIS 성별 x KSCO-7 현실성: 기능원(6)/장치조작(7)은 남성 비율이 여성보다 월등히 높고, 서비스(3)는 여성이 높다
assert.ok(T.kscoNat[0][6] > T.kscoNat[1][6] * 3, 'craft workers male-skewed per KOSIS');
assert.ok(T.kscoNat[0][7] > T.kscoNat[1][7] * 3, 'machine operators male-skewed per KOSIS');
assert.ok(T.kscoNat[1][3] > T.kscoNat[0][3] * 1.5, 'service workers female-skewed per KOSIS');

// 2. 결정적 표본 추출(서울, 부산, 제주, 남/여, 연령대별)
assert.equal(normProvince('서울특별시'), '서울');
assert.equal(normProvince('경상남도'), '경남');
assert.equal(normProvince('제주특별자치도'), '제주');
const a1 = sampleKoPersona(T, { sido: '부산광역시', sex: '여자', age: 32, seed: 12345, employed: true });
const a2 = sampleKoPersona(T, { sido: '부산광역시', sex: '여자', age: 32, seed: 12345, employed: true });
assert.deepEqual(a1, a2, 'deterministic sampling for identical seed');
assert.equal(a1.sido, '부산');
assert.equal(a1.hobbies.length, 2);
assert.notEqual(a1.hobbies[0], a1.hobbies[1]);
assert.ok(a1.occupation.includes(' ') && a1.weatherElast >= 0.15 && a1.mpc >= 0.25);

// 대규모 표본(3,000명) 추출 시 KSCO-7 9개 직업군과 16개 산업군이 고르게 등장
const seenKsco = new Set(), seenKsic = new Set();
for (let i = 0; i < 3000; i++) {
  const s = sampleKoPersona(T, { sido: T.provinces[i % 17], sex: i & 1, age: 25 + (i % 40), seed: i * 97 + 1, employed: true });
  seenKsco.add(s.ksco); seenKsic.add(s.ksic);
}
assert.equal(seenKsco.size, 9, 'all 9 KSCO-7 groups represented');
assert.equal(seenKsic.size, 16, 'all 16 KSIC sectors represented');

// 3. npc-sim.js 연동: o.koTables 전달 시 거리 성인 시민에 koPersona, ksco, register, weatherElast, mpc 반영
const rawCap = fs.readFileSync('public/data/citizens/capacity.bin');
const buf = rawCap.buffer.slice(rawCap.byteOffset, rawCap.byteOffset + rawCap.byteLength);
const kx = 111320 * Math.cos(37.5665 * Math.PI / 180);
const toLL = (x, z) => [37.5665 - z / 110950, 126.978 + x / kx];
const S = createSim(buf, {
  sync: true, dongs: rj('public/data/seoul-dongs.json'), toLL, econ: false,
  econBase: rj('public/data/economy/base.json'), kp: null, koTables: T,
});
const tiles = [[-2, 1], [-1, 1], [0, 1]];
S.prep(tiles, 12.5, false);
let adultCount = 0, enriched = 0;
for (const [tx, tz] of tiles) {
  for (let s = 0; s < 25; s++) {
    const res = S.who(tx, tz, s, 12.5, false, []);
    if (!res?.npc || res.npc.age < 19) continue;
    adultCount++;
    if (res.npc.koPersona && res.npc.sim?.ksco && res.npc.sim?.register && res.npc.hobbies_and_interests) enriched++;
  }
}
assert.ok(adultCount > 20 && enriched === adultCount, `all adult street citizens enriched (${enriched}/${adultCount})`);

// 4. Participatory Play-as-Data: zero-PII koop.playdata.v1 계약 검증
resetPlaylog();
const payload = buildPlayDataPayload({
  est: { mu: [0.4, 0.2, -0.3, 0.5, -0.1], rel: [0.7, 0.65, 0.8, 0.72, 0.68] },
  demo: { band: 1, sx: 0, alone: false },
  corr: { rain: 'cafe', social: 'talk', spend: 'auto', history: [['rain', 'auto', 'cafe', '2026-12-14']] },
  optIn: true,
  log: { hours: 1.5, explore: 18, powers: 5, social: 6, together: 0.2, help: 3, aggro: 0, done: 4 },
});
assert.equal(payload.schema, 'koop.playdata.v1');
assert.equal(payload.privacy.pii, false);
assert.equal(payload.privacy.spatialBinMeters, 500);
assert.deepEqual(payload.alterEgoCorrections, { rain: 'cafe', social: 'talk' });
assert.equal(payload.correctionCount, 1);
const jsonStr = JSON.stringify(payload);
for (const bad of ['email', 'lat', 'lon', 'exact_x', 'exact_z', 'device_id', 'raw_cells']) {
  assert.ok(!jsonStr.includes(`"${bad}"`), `no PII key ${bad}`);
}
assert.ok(ecoSummary().hours === 0);

// 5. 수정한 모든 게임 파일에 가운뎃점(U+00B7) 없음 확인
for (const f of ['public/npc/ko-personas.js', 'public/npc/npc-sim.js', 'public/god/playlog.js', 'public/god/me.js']) {
  assert.ok(!rd(f).includes('\u00b7'), `no middle dot in ${f}`);
}
assert.ok(rd('public/god/me.js').includes('data-sci') && rd('public/god/me.js').includes('data-c='), 'Alter-Ego alignment and Citizen Science controls wired');

console.log(`[PASS] ko-personas-game: ${T.totalAgents.toLocaleString()} agents -> 6.5 KB tables, ${enriched}/${adultCount} street NPCs enriched, zero-PII koop.playdata.v1 verified`);
