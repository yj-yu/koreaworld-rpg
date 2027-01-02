import assert from 'node:assert/strict';
import { createLateTransferPlanner, findTransferOptions, TRANSFER_STORE_KEY } from '../public/props-ext/timetable/late-transfer.js';
const legs = [
  { id: 'bongyang-last', from: '봉양', to: '제천', departure: '23:52', arrival: '00:08' },
  { id: 'jecheon-night', from: '제천', to: '원주', departure: '00:20', arrival: '01:04' },
  { id: 'bongyang-weekend', from: '봉양', to: '제천', departure: '23:45', arrival: '00:02', weekdayMask: 65 },
];
let rows = findTransferOptions({ legs, from: '봉양', to: '원주', now: '23:30', weekday: 1, minTransfer: 8 });
assert.equal(rows.length, 1);
assert.deepEqual(rows[0].legs.map(x => x.id), ['bongyang-last', 'jecheon-night']);
assert.equal(rows[0].wait, 12);
rows = findTransferOptions({ legs, from: '봉양', to: '원주', now: '23:55', weekday: 1, minTransfer: 8 });
assert.equal(rows.length, 0, '놓친 막차는 선택지에서 제외');
rows = findTransferOptions({ legs, from: '봉양', to: '제천', now: '23:30', weekday: 6 });
assert.equal(rows[0].legs[0].id, 'bongyang-weekend');
const mem = new Map(); const storage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v), removeItem: k => mem.delete(k) };
const planner = createLateTransferPlanner({ storage, now: () => 23.5 });
const chosen = planner.choose(rows[0], { from: '봉양', to: '제천' });
assert.equal(JSON.parse(mem.get(TRANSFER_STORE_KEY)).option.legs[0].id, 'bongyang-weekend');
assert.equal(planner.restore().to, '제천'); planner.clear(); assert.equal(planner.restore(), null);
console.log('[PASS] KW08 late transfer planner: midnight normalization, weekday/weekend, missed-train fallback, save/restore/clear');
