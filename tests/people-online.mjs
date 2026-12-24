// Together mode with the realistic people: the second look token, how the two halves meet, and the gestures of the emotes.
import assert from 'node:assert/strict';
import { EXTRA, packExtra, withExtra, turnOf } from '../public/online/look-extra.js';
import { GESTURES } from '../public/people/gestures.js';
import { collection } from '../public/avatar/collection.js';

const pick = a => a[Math.floor(Math.random() * a.length)], n = (a, b) => a + Math.floor(Math.random() * (b - a + 1)), hex = () => '#' + Array.from({ length: 3 }, () => n(0, 255).toString(16).padStart(2, '0')).join(''), near = (a, b, step) => [1, 3, 5].every(i => Math.abs(parseInt(a.slice(i, i + 2), 16) - parseInt(b.slice(i, i + 2), 16)) <= step);
const NAMES = ['brow', 'mouth', 'cheek', 'fs', 'ns', 'eyeSize', 'eyeGap', 'eyeTilt', 'irisSize', 'ht', 'hs'];
for (let i = 0; i < 3000; i++) {
  const p = { brow: n(0, 5), mouth: n(0, 9), cheek: n(0, 4), fs: n(0, 4), ns: n(0, 2), hair: pick([null, 'm-crop', 'f-layer', 'f-curl', 'm-suit-head', 'f-scifi-head']), colors: { top: '#123456', shoes: hex() }, irisColor: hex(), acc: {} };
  for (const k of ['eyeSize', 'eyeGap', 'eyeTilt', 'irisSize', 'ht', 'hs']) p[k] = n(-2, 2);
  if (Math.random() < .5) p.trim = pick(['varsity', 'puffer', 'check']); if (Math.random() < .5) p.acc.hat = [pick(['beanie', 'cap', 'bow']), hex()]; if (Math.random() < .5) p.acc.back = [pick(['backpack', 'cross']), hex()]; if (Math.random() < .5) p.acc.ear = [pick(['studs', 'phones'])]; if (Math.random() < .3) p.acc.mask = ['mask'];
  const token = packExtra(p); assert.match(token, EXTRA); assert.match(token, /^[a-z0-9]{2,16}$/, 'the server only passes such tokens');
  const base = { body: 'f', colors: { top: '#abcdef' }, acc: {} }, q = withExtra(base, token); assert.deepEqual(base, { body: 'f', colors: { top: '#abcdef' }, acc: {} }, 'the first look is left alone');
  for (const k of NAMES) assert.equal(q[k], p[k], k); assert.equal(q.hair, p.hair); assert.equal(q.trim, p.trim); assert.equal(q.colors.top, '#abcdef');
  assert.ok(near(q.colors.shoes, p.colors.shoes, 15) && near(q.irisColor, p.irisColor, 15)); for (const k of ['hat', 'back', 'ear', 'mask']) assert.equal(q.acc[k]?.[0], p.acc[k]?.[0], k);
  if (p.acc.hat) assert.ok(near(q.acc.hat[1], p.acc.hat[1], 15)); if (p.acc.back) assert.ok(near(q.acc.back[1], p.acc.back[1], 43));
}
for (const p of [null, {}, { hair: 'unknown', acc: { hat: ['crown', 'red'] }, brow: 99 }, ...collection]) { const t = packExtra(p); if (p) assert.match(t, EXTRA); }
assert.equal(withExtra({ a: 1 }, 'xzzzzzzzzzzzzzzz')?.a, 1, 'a broken token does no harm');
let brief = 0; for (let t = 0; t < 60000; t += 100) brief += turnOf(t); assert.ok(brief / 600 > .1 && brief / 600 < .2);

// a small page, enough for online.js to receive people
const element = () => ({ style: {}, dataset: {}, classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, children: [], append() {}, querySelector: element, appendChild() {}, remove() {}, addEventListener() {}, setAttribute() {}, getContext: () => ({ measureText: () => ({ width: 60 }), beginPath() {}, rect() {}, fill() {}, fillText() {} }) });
globalThis.addEventListener = () => {}; globalThis.localStorage = { getItem: () => null, setItem() {} }; globalThis.document = { getElementById: element, body: element(), head: element(), createElement: element, addEventListener() {} };
const THREE = await import('three'), { createOnline, EMOTE_GESTURES } = await import('../public/online/univ-online.js');
assert.equal(EMOTE_GESTURES.length, 8); for (const g of EMOTE_GESTURES) assert.ok(GESTURES[g], g);
const st = { mode: 'walk', pos: new THREE.Vector3(), yaw: 0 }, wait = ms => new Promise(ok => setTimeout(ok, ms)), V = 'v7aaaat7eesvzz10', later = globalThis.setTimeout;
const peer = { hair: 'f-layer', ht: 1, colors: { shoes: '#c02020' }, acc: { hat: ['beret', '#902030'] } }, X = packExtra(peer);
async function meet(realistic) {
  const made = [], played = [], lines = []; let steps = 0;
  const acts = { start: g => played.push(g), stop: g => played.push('-' + g), playing: () => false }, avatar = { realistic, makeDouble: async (p, o) => { made.push([p, o]); return { obj: new THREE.Group(), ...(realistic && { acts }), step(dt, v, move, c, line) { steps++; if (line) lines.push(line); }, dispose() {} }; }, ensureReady: async () => true, untok: t => ({ token: t, colors: {}, acc: {} }) };
  globalThis.__game = { avatar }; const online = createOnline({ THREE, st, scene: new THREE.Scene(), COLORS: ['#778899'], makePerson: () => new THREE.Group(), makeSuit: () => new THREE.Group() });
  const state = (third, mode = 'mw') => { globalThis.setTimeout = (...a) => later(...a).unref(); online._onState([{ id: 'peer', name: 'Dana', x: 3, y: 0, z: 0, look: ['c100x100y0', mode, third] }]); globalThis.setTimeout = later; };
  return { made, played, lines, online, state, steps: () => steps };
}
{ const a = await meet(true); a.state(V); await wait(5); assert.equal(a.made.length, 0, 'waits a moment for the second half');
  a.state(X); await wait(5); assert.equal(a.made.length, 1); const [p, o] = a.made[0]; assert.equal(p.token, V); assert.equal(p.hair, 'f-layer'); assert.equal(p.acc.hat[0], 'beret'); assert.equal(o.seed, 'peer');
  for (const t of [V, X, V, V, X]) a.state(t); await wait(5); assert.equal(a.made.length, 1, 'taking turns dresses nobody again');
  a.state(packExtra({ ...peer, hair: 'f-curl' })); await wait(5); assert.equal(a.made.length, 2); assert.equal(a.made[1][0].hair, 'f-curl');
  a.state(V, 'mf'); a.online.update(.1); assert.ok(a.played.includes('hover')); a.state(V, 'mw'); a.online.update(.1); assert.ok(a.played.includes('-hover'));
  a.state(V, 'mwdown'); a.online.update(.1); assert.ok(a.played.includes('knocked_down') && a.online.peers()[0].shown, 'a friend who collapsed is seen lying in the same street'); a.state(V, 'mw'); a.online.update(.1); assert.ok(a.played.includes('-knocked_down')); assert.ok(a.steps() > 1); }
{ const a = await meet(false); a.state(V); await wait(5); assert.equal(a.made.length, 1, 'the present people do not wait'); a.state(X); a.state(V); a.state(X); await wait(5); assert.equal(a.made.length, 1, 'and pass over the second half'); assert.equal(a.made[0][0].hair, undefined); assert.equal(a.online.peers()[0].avTok, V); }
console.log('people online ok: 3000 looks through two tokens, 8 emotes');
process.exit(0);
