// 택시 시계외 할증(public/lib/taxi-out.js, city-interact.json fare.outCity): 탄 시도 밖 몫만 20 %, 심야와 합해 최대 60 %, 서울에서 광명은 아님.
// Run: node tests/taxi-out-city.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { unitOf, outShare, outFare } from '../public/lib/taxi-out.js';
const U = JSON.parse(fs.readFileSync(new URL('../public/data/gov/korea-gov.json', import.meta.url), 'utf8')).units;
const J = JSON.parse(fs.readFileSync(new URL('../public/data/city-interact.json', import.meta.url), 'utf8')), O = J.fare.outCity;
assert.equal(O.p, 0.2); assert.equal(O.max, 1.6); assert.deepEqual(O.exempt, ['광명시']);
const cityHall = [37.5665, 126.978], gangnam = [37.4979, 127.0276], suwon = [37.2636, 127.0286], gwangmyeong = [37.4786, 126.8646], bundang = [37.3827, 127.1189];
assert.equal(unitOf(U, ...cityHall).short, '서울'); assert.equal(unitOf(U, ...suwon).short, '경기'); assert.equal(unitOf(U, ...gwangmyeong).name, '광명시');
assert.equal(outShare(U, cityHall, gangnam, O.exempt), 0, 'inside Seoul');
assert.equal(outShare(U, cityHall, gwangmyeong, O.exempt), 0, 'Gwangmyeong is one taxi area with Seoul');
const s1 = outShare(U, cityHall, suwon, O.exempt), s2 = outShare(U, gangnam, bundang, O.exempt);
assert.ok(s1 > 0.3 && s1 < 0.9, `City Hall to Suwon partly outside (${s1})`); assert.ok(s2 > 0 && s2 < 1, `Gangnam to Bundang (${s2})`);
assert.ok(outShare(U, suwon, cityHall, O.exempt) > 0, 'from Gyeonggi into Seoul is outside Gyeonggi');
assert.equal(outFare(30000, 1, 0, O), 30000);
assert.equal(outFare(30000, 1, 1, O), 36000, '20 %');
assert.equal(outFare(30000, 1.4, 1, O), 48000, 'night 40 % + 20 % = 60 % cap');
assert.equal(outFare(30000, 1.2, .5, O), Math.round(30000 * (1.2 * .5 + 1.4 * .5) / 100) * 100);
const src = fs.readFileSync(new URL('../public/interact/city-interact.js', import.meta.url), 'utf8');
assert.match(src, /outShare\(U, g\.toLL\(p\.x, p\.z\), g\.toLL\(x, z\), OC\.exempt\)/); assert.match(src, /anyOut && T\.taxiOut/);
console.log(`[PASS] taxi out-of-city surcharge: City Hall to Suwon ${Math.round(s1 * 100)} % outside, Gwangmyeong exempt, night cap 60 %`);
