import assert from 'node:assert/strict';
import { arrivalHandoff, recovery, resumeToken, portLink } from '../public/journey/islands/return-link.js';

const handoff = arrivalHandoff({ port: 'wando', scheduled: 1310, actual: 1335, walk: 15, now: 1335 });
assert.equal(handoff.delay, 25);
assert.equal(handoff.walkReady, 1350);
assert.equal(handoff.last, 1320);
assert.equal(handoff.missed, true);
assert.equal(handoff.nextDay, true);
assert.match(handoff.stop, /완도항/);

const options = [
  { to: 'wando', end: 1500, legs: [] },
  { to: 'mokpo', end: 1510, legs: [] },
];
const overnight = recovery(options, { port: 'wando', now: 1335 });
assert.equal(overnight.mode, 'overnight');
assert.equal(overnight.chosen.to, 'wando');
assert.equal(overnight.chosen.reason, 'missed-bus');
assert.equal(overnight.options.length, 2);

const cancelled = recovery(options, { port: 'wando', now: 1200, cancelled: true });
assert.equal(cancelled.chosen.reason, 'cancelled');
assert.equal(portLink('unknown').last, 1260);
assert.equal(resumeToken({ from: 'cheong', to: 'wando', day: 1, revision: 4 }), 'cheong:wando:1:4');
console.log('KW11 return handoff: delay, walking buffer, missed last bus, cancellation fallback and resume token OK');
