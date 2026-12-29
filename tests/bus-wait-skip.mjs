import assert from 'node:assert/strict';
import { createBusBoarding } from '../public/traffic-ext/bus-boarding.js';

const original = globalThis.document;
const styles = new Set(), buttons = [];
function element(type) {
  const el = {
    append() {}, setAttribute() {}, addEventListener() {}, replaceChildren() {},
    remove() { styles.delete(el); },
  };
  if (type === 'button') buttons.push(el);
  return el;
}
globalThis.document = {
  createElement: element, head: { append(style) { styles.add(style); } }, body: element(),
};

function exercise(coach, min) {
  buttons.length = 0;
  const edge = { b: true, L: 30, stopS: 15, w: 9, sn: coach ? '강릉' : '남원' };
  const st = { mode: 'walk', pos: { x: 15, y: 1, z: 4 } };
  const pass = { id: 'outbound', no: coach ? '강릉' : '131', coach };
  const skips = [];
  let next = { min, pass, k: 1 }, reads = 0;
  const service = {
    coach, places: () => [],
    due() { reads++; return next ? [next] : []; },
    skip(delta) { skips.push(delta); next = { ...next, min: next.min - delta }; },
  };
  const boarding = createBusBoarding({
    st, fleet: () => [], rider: () => null, trip: () => null, now: () => 0, night: () => 0,
    routes: () => [], service: () => service, eachNear: (x, z, cb) => cb(edge),
    sample: (e, m, o) => Object.assign(o, [15, 0, 1, 0]), uBusDoor: { value: new Float32Array(12) },
  });
  boarding.frame(1.1);
  const jump = buttons.find(b => b.textContent === '다음 버스까지 건너뛰기');
  assert.equal(jump.hidden, false);
  st.pos.x = 900;
  assert.equal(boarding.skip(), false, 'left the bay between frames');
  st.pos.x = 15;
  next = { min, pass, k: 1, bus: {} };
  assert.equal(boarding.skip(), false, 'now a live approach');
  boarding.frame(.2);
  assert.equal(jump.hidden, true, 'a live approach cannot be fast-forwarded');

  next = { min, pass, k: 1 };
  boarding.frame(.16);
  assert.equal(jump.hidden, false);
  next = { min, pass: { ...pass, id: 'inbound' }, k: 2 };
  assert.equal(boarding.skip(), false, 'different departure, same public number');
  next = { min, pass, k: 1 };
  boarding.frame(.16);
  next = { min: min - 2, pass, k: 1 };
  const before = reads;
  assert.equal(boarding.skip(), true);
  assert.deepEqual(skips, [min - 3.5], 'reserve the last 90 seconds of the live wait');
  assert.ok(reads - before <= 2);
  assert.equal(boarding.skip(), false);
  assert.equal(jump.hidden, true);
  boarding.dispose();
  assert.equal(styles.size, 0);
}
try {
  for (const coach of [false, true]) for (const min of [5, 60, 120]) exercise(coach, min);
  console.log('PASS bus and coach wait controls across live and scheduled arrivals');
} finally { globalThis.document = original; }
