// 로또 6/45: 판매 중지 시간, 추첨 시각, 실제 당첨 확률, 세후 금액, 복권 판매점 분류와 판매점 창
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { LOTTO, lottoDrawOf, lottoNet, lottoOnSale, lottoPrize, lottoRank } from '../public/lib/lotto.js';

const kst = (y, m, d, h, mi = 0) => Date.UTC(y, m - 1, d, h - 9, mi);
// 2026-12-19는 토요일
assert.equal(lottoDrawOf(kst(2026, 12, 16, 12)), kst(2026, 12, 19, 20, 35), '수요일에 사면 그 주 토요일');
assert.equal(lottoDrawOf(kst(2026, 12, 19, 19, 59)), kst(2026, 12, 19, 20, 35), '토 19:59');
assert.equal(lottoDrawOf(kst(2026, 12, 20, 7)), kst(2026, 12, 26, 20, 35), '일요일에 사면 다음 토요일');
assert.ok(lottoOnSale(kst(2026, 12, 19, 19, 59)));
assert.ok(!lottoOnSale(kst(2026, 12, 19, 20, 0)), '토 20시 판매 중지');
assert.ok(!lottoOnSale(kst(2026, 12, 20, 5, 59)), '일 6시 전');
assert.ok(lottoOnSale(kst(2026, 12, 20, 6, 0)));
// 6/45 조합: 1등 1/C(45,6), 5등 약 1/45
const C = (n, k) => { let r = 1; for (let i = 0; i < k; i++) r = r * (n - i) / (i + 1); return r; };
assert.equal(C(45, 6), 8145060);
const p = r => LOTTO.ranks.find(x => x[0] === r)[1];
assert.ok(Math.abs(p(2) - 6 / 8145060) < 1e-12, '2등 6/C');
assert.ok(Math.abs(p(3) - C(6, 5) * 38 / 8145060) / p(3) < 1e-9, '3등');
assert.ok(Math.abs(p(4) - C(6, 4) * C(39, 2) / 8145060) / p(4) < 1e-9, '4등');
assert.ok(Math.abs(p(5) - C(6, 3) * C(39, 3) / 8145060) / p(5) < 1e-9, '5등');
assert.equal(lottoRank(0), 1); assert.equal(lottoRank(0.5), 0); assert.equal(lottoRank(0.02), 5);
assert.equal(lottoPrize(4), 50000); assert.equal(lottoPrize(5), 5000);
// 세금: 200만 이하 비과세, 3억까지 22%, 넘는 부분 33%
assert.equal(lottoNet(1500000), 1500000);
assert.equal(lottoNet(60000000), 46800000);
assert.equal(lottoNet(2e9), 2e9 - (3e8 * 0.22 + 17e8 * 0.33));
// 판매점 분류
const J = JSON.parse(fs.readFileSync(new URL('../public/data/city-interact.json', import.meta.url)));
const kindOf = n => J.shop.find(([, re]) => re && new RegExp(re, 'i').test(n))?.[0];
for (const n of ['OO복권방', '로또명당 판매점', '행운복권']) assert.equal(kindOf(n), 'lotto', n);
assert.notEqual(kindOf('로또커피'), 'lotto');
assert.match(J.t.lottoSub, /추정/);
console.log('lotto OK');
