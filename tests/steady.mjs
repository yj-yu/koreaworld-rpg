// src/steady.js and src/steady-fetch.js: one failing part does not stop the frame, and a silent network does not stop the city.
import assert from 'node:assert/strict';
import http from 'node:http';
import { part, piece, faults, throwFaults, steadyBody } from '../src/steady.js';
import { startJson, steadyBuffer } from '../src/steady-fetch.js';

const said = [], real = console.error; console.error = (...a) => said.push(a[0]);
{
  let n = 0, good = 0;
  const broken = { update() { n++; throw Error('broken'); } }, fine = { update(dt, b) { assert.equal(dt, .1); assert.equal(b, 2); good++; } };
  for (let i = 0; i < 100; i++) { part('broken', broken, .1); part('fine', fine, .1, 2); part('missing', null, .1); }
  assert.equal(good, 100, 'the parts after a broken one still run');
  assert.ok(n >= 5 && n < 12, 'a part that keeps failing rests between tries, ran ' + n);
  assert.equal(said.length, 1, 'the console hears of it once');
  assert.equal(faults()[0].name, 'broken');
  // It takes its place again as soon as it works.
  let back = 0; broken.update = () => { back++; };
  for (let i = 0; i < 60; i++) part('broken', broken, .1);
  assert.ok(back > 25, 'a repaired part runs on every frame again, ran ' + back);
  assert.equal(piece('sum', (a, b) => a + b, 1, 2), 3);
  assert.deepEqual(piece('all', (...a) => a, 1, 2, 3, 4), [1, 2, 3, 4], 'every value of the call arrives');
  throwFaults(true);
  assert.throws(() => part('broken', { update() { throw Error('seen by the test'); } }), /seen by the test/);
  throwFaults(false);
}
{
  const vec = (x, y, z) => ({ x, y, z, set(a, b, c) { this.x = a; this.y = b; this.z = c; }, copy(o) { this.set(o.x, o.y, o.z); } });
  const st = { pos: vec(5, 1, 7), yaw: 1, camYaw: 2, camPitch: 0, vy: 0, mode: 'walk', flyVel: vec(0, 0, 0) }, vel = vec(1, 0, 0), camera = { position: vec(5, 3, 9) };
  const keep = steadyBody({ st, vel, camera });
  assert.equal(keep(), true);
  st.pos.x = NaN; st.yaw = NaN; vel.x = NaN; camera.position.z = Infinity;
  assert.equal(keep(), false);
  assert.deepEqual([st.pos.x, st.pos.y, st.pos.z, st.yaw, vel.x], [5, 1, 7, 1, 0]);
  assert.equal(keep(), true, 'the next frame is a normal one');
}
console.error = real;

let hits = 0;
const server = http.createServer((q, r) => {
  hits++;
  if (q.url === '/silent') return;                                   // never answers
  if (q.url === '/once') { if (hits > 1) r.end('fresh'); return; }   // the first request is lost, the second one arrives
  if (q.url === '/json') { if (hits > 2) r.end('{"a":"가"}'); return; }
  if (q.url === '/half') { r.write('ab'); if (hits > 1) r.end('cd'); return; }
  if (q.url === '/slow') { let i = 0; const t = setInterval(() => { r.write('x'); if (++i === 8) { clearInterval(t); r.end(); } }, 60); return; }
  r.writeHead(404); r.end();
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const at = 'http://127.0.0.1:' + server.address().port, text = b => new TextDecoder().decode(b), O = { quiet: 200, rest: 20 };
const go = (u, sig) => { hits = 0; return steadyBuffer(at + u, sig, O); };
assert.equal(text(await go('/once')), 'fresh'); assert.equal(hits, 2);
assert.equal(text(await go('/half')), 'abcd');
assert.equal(text(await go('/slow')), 'xxxxxxxx', 'a slow line that keeps sending is not cut'); assert.equal(hits, 1);
await assert.rejects(go('/silent'), e => e.name !== 'AbortError' && /no answer/.test(e.message)); assert.equal(hits, 2);
await assert.rejects(go('/none'), e => e.status === 404); assert.equal(hits, 1, 'a clear no is not asked twice');
{ const c = new AbortController(), p = go('/silent', c.signal); setTimeout(() => c.abort(), 30); await assert.rejects(p, e => e.name === 'AbortError'); assert.equal(hits, 1); }
hits = 0; assert.deepEqual(await startJson(at + '/json', { quiet: 200, rest: 20, tries: 3 }), { a: '가' }); assert.equal(hits, 3, 'a start file is asked a third time');
server.closeAllConnections(); server.close();
console.log('steady OK');
