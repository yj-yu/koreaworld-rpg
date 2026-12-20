// 지방 거리 사람 나이 (public/npc/region-ages.js ageMix; npc.js가 groupMixAt 두 곳에 씀): 시도 65세 이상, 0~14세 비율(행안부 주민등록 2026-11)을
//   서울 값으로 나눈 비를 노년, 아동 묶음에 곱한다. 서울은 그대로, 전남, 경북은 어르신이 더, 세종은 아이가 더 (추정)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ageMix, ageK, OLD_SIDO, KID_SIDO } from '../public/npc/region-ages.js';
import { WALK_SHARE } from '../public/npc/regional-crowd.js';
assert.deepEqual(Object.keys(OLD_SIDO).sort(), Object.keys(WALK_SHARE).sort(), '17개 시도 이름이 regional-crowd와 같음');
assert.deepEqual(Object.keys(KID_SIDO).sort(), Object.keys(OLD_SIDO).sort());
const m = [.3, .25, .15, .1, .2];
assert.equal(ageMix(m, '서울'), m); assert.equal(ageMix(m, null), m); assert.equal(ageMix(null, '전남'), null);
const sum = a => a.reduce((x, y) => x + y, 0);
for (const sd of Object.keys(OLD_SIDO)) { const o = ageMix(m, sd); assert.ok(Math.abs(sum(o) - 1) < 1e-9, sd); }
const jn = ageMix(m, '전남'), sj = ageMix(m, '세종'), gb = ageMix(m, '경북');
console.log('[info] 노년 서울', m[4], '전남', jn[4].toFixed(3), '경북', gb[4].toFixed(3), '세종', sj[4].toFixed(3), '/ 아동 세종', sj[3].toFixed(3));
assert.ok(jn[4] > .24 && gb[4] > .24, '전남, 경북 어르신 더');
assert.ok(sj[4] < .14 && sj[3] > .18, '세종은 어르신 적고 아이 많음');
assert.ok(ageK('세종')[0] > 1.9 && ageK('전남')[1] > 1.35);
const src = fs.readFileSync('public/npc/npc.js', 'utf8');
assert.match(src, /import \{ ageMix \} from '\.\/region-ages\.js';/);
assert.equal((src.match(/ageMix\(dens\??\.groupMixAt\(/g) || []).length, 2, '가까운 군중, 먼 군중 둘 다');
assert.match(src, /curSido = krR\?\.sido \|\| null;/);
console.log('[PASS] region-ages');
