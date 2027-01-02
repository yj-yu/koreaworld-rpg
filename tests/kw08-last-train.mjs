import assert from 'node:assert/strict';
import { connectionChoices } from '../public/app-ext/regional/access/rail-change.js';

const out = {
  from: ['출발역', 0, 0],
  places: [['환승역', 10, 0], ['도착역', 20, 0]],
  // The first train leaves at 23:20 and reaches the interchange at 23:50.
  trips: [[127, 0, 1001, 1400, 0, 1430, 1, 1450]],
};
const incoming = {
  from: ['도착역', 20, 0],
  places: [['환승역', 10, 0]],
  // In the destination-oriented board, 2879 - 1410 = 1469 is the
  // second train's departure from the interchange.
  trips: [[127, 1, 2001, 1379, 0, 1410]],
};

const normal = connectionChoices(out, incoming, 1, true);
assert.equal(normal.length, 3);
assert.equal(normal[0].length, 1);
assert.equal(normal[0][0].leave, 1400);
assert.equal(normal[0][0].wait, 39);
assert.equal(normal[0][0].lateDeparture, true);
assert.equal(normal[0][0].crossesMidnight, true);

const missed = connectionChoices(out, incoming, 1, true, 1401);
assert.deepEqual(missed, [[], [], []], '놓친 첫 열차보다 이른 출발은 대안에서 제외');
assert.deepEqual(connectionChoices(out, incoming, 6, true, 1401), [[], [], []], '주말도 서비스 요일 경계를 지킨다');

const overnightOut = {
  ...out,
  trips: [[127, 0, 1002, 1430, 0, 1450, 1, 1460]],
};
const overnight = connectionChoices(overnightOut, incoming, 1, true);
assert.equal(overnight[0].length, 1);
assert.equal(overnight[0][0].crossesMidnight, true);
assert.equal(overnight[0][0].serviceDay, 1);

const ui = await import('node:fs');
const source = ui.readFileSync('public/app-ext/regional/access/rail-transfer.js', 'utf8');
assert.match(source, /railxmissed/);
assert.match(source, /놓친 첫 열차 이후 대체 일정/);
assert.match(source, /originalChoices/);
console.log('[PASS] kw08 last-train recompute', {
  normal: normal[0].length,
  missed: missed[0].length,
  late: normal[0][0].lateDeparture
});
