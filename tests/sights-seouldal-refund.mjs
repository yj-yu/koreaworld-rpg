// A refund must not consume the ticket until the wallet has actually accepted the credit.
import assert from 'node:assert/strict';
import { createSights } from '../public/sights/index.js';
import { create } from '../public/sights/seouldal.js';
import { AT, BOOTH } from '../public/nature/seouldal.js';
const [x,z,yaw] = AT, [u,v] = BOOTH, pos = {
  x:x + Math.cos(yaw)*u + Math.sin(yaw)*(v+1.95), z:z - Math.sin(yaw)*u + Math.cos(yaw)*(v+1.95),
};
const saved = { ticket:25000 }, said = [];
const oldGame = globalThis.__game, oldGod = globalThis.__god;
try {
  globalThis.__god = { s:{ sights:{ seouldal:saved } } };
  const game = globalThis.__game = {
    manifest:{ origin:{ lat:37.5665, lon:126.978, kx:88237, kz:110950 } }, hour:15, weather:{ mode:'rain' },
    st:{ mode:'walk', pos }, toast:s => said.push(s),
  };
  const api = createSights({userData:{}});
  let credit = 0;
  const wallet = { stats:() => ({ won:0 }), addWon:n => { credit += n; return true; } };
  function open() {
    const abort = new AbortController(), m = create(Object.assign(Object.create(api.ctx), { signal:abort.signal }));
    return {
      run() { const out = []; m.near(pos.x,pos.z,out); assert.equal(out[0].label,'표값 돌려받기'); return out[0].run(); },
      leave() { abort.abort(); m.dispose(); },
    };
  }
  const first = open(), wait = Promise.withResolvers();
  game.ensureQuests = () => wait.promise;
  const request = first.run(); first.leave(); wait.resolve(wallet); await request;
  assert.deepEqual({ credit, ticket:saved.ticket, said }, { credit:0, ticket:25000, said:[] });
  const next = open();
  game.ensureQuests = async () => null; await next.run();
  assert.equal(saved.ticket,25000); assert.equal(said.length,0);
  game.ensureQuests = async () => wallet;
  await Promise.all([next.run(),next.run()]);
  assert.equal(credit,25000); assert.equal(saved.ticket,0); assert.equal(said.length,1);
  next.leave(); api.dispose();
} finally { globalThis.__game = oldGame; globalThis.__god = oldGod; }
