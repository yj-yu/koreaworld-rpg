import assert from 'node:assert/strict';
import { ChunkCollider } from '../src/streamer.js';
import { villages } from '../scripts/regional-services/hamlets.mjs';
import { customsOf } from '../public/countryside/village/customs.js';
import { interruptVisitors } from '../public/lib/visitor.js';
import { buildCommon } from './lib/village-stone-fixture.mjs';
import { testEnv } from './lib/countryside.mjs';

const fixtures = new Map();
for (const v of villages()) {
  const [sido,county,town] = v.area.split('|');
  if (!['강원','경북','전남','제주'].includes(sido) || fixtures.has(sido)) continue;
  const c = customsOf(v,{sido,county,town});
  if (c.hall.includes('board') && c.hall.includes('exercise')) fixtures.set(sido,v);
  if (fixtures.size === 4) break;
}
assert.equal(fixtures.size,4);
const pos = {}, st = { pos,mode:'walk' };
const registered = [], built = new Map();
let reads = 0;
const game = globalThis.__game = {
  st, scene:{ userData:{nature:{built}} },
  interact:{ register:p => registered.push(p), show:(title,lines) => ({ title,lines }) },
};
function scan() {
  const out = [];
  for (const p of registered) p.near(pos.x,pos.z,out);
  assert(out.length <= 1);
  return out[0];
}

for (const v of fixtures.values()) {
  const controller = new AbortController();
  const env = await testEnv({ day:180, year:2026, hour:12, H:()=>20, signal:controller.signal });
  const visit = await buildCommon(v,env,game,new ChunkCollider(),'board',(data,look) => {
    // Leave during the first import. A late completion must not restore the prompt.
    look(1e6,1e6);
    assert.equal(data.boards.length,0);
    assert(!data.provider);
  });
  const { board,look,key,data } = visit;
  const front = d => Object.assign(pos,{ x:board.x+d*Math.sin(board.yaw),y:20,z:board.z+d*Math.cos(board.yaw) });
  front(1.4);
  assert.equal(registered.length,1);
  assert.equal(data.boards.length,1);
  game.townBoards = visit => {
    reads++;
    const [,county,town] = v.area.split('|');
    visit('서울|' + county + '|' + town,board.x+20,board.z);
    visit(v.area,board.x,board.z-9001);
    visit(v.area,board.x,board.z-970);
    visit(v.area,board.x+340,board.z);
  };
  const before = reads;
  const action = scan();
  assert.equal(action.kind,'visit');
  assert.equal(reads,before);
  const panel = action.run();
  assert.equal(reads,before+1);
  assert.equal(panel.title,v.area.split('|').slice(1).join(' '));
  assert(panel.lines.some(line => line.startsWith('마을 입구')));
  assert(panel.lines.some(line => line.startsWith('운동 기구')));
  assert.deepEqual(panel.lines.filter(line => line.includes('안내판')),['읍면 안내판  동 340 m']);
  globalThis.__i18n = { on:true, place:s => 'EN-' + s };
  const english = scan().run();
  assert(english.title.startsWith('EN-'));
  assert(english.lines.includes('Town board  E 340 m'));
  delete game.townBoards;
  assert(!scan().run().lines.some(line => line.includes('Town board')));
  delete globalThis.__i18n;
  for (const d of [-1.4,3]) {
    front(d);
    assert(!scan());
    assert(!action.run());
  }
  front(1.4);
  pos.y += 4;
  assert(!scan());
  pos.y = 20;
  st.bike = true;
  assert(!scan());
  st.bike = false;
  interruptVisitors(st);
  assert(!action.run());
  for (let i=0;i<12;i++) {
    const old = scan();
    look(1e6,1e6);
    assert(!scan());
    assert(!old.run());
    assert(!data.provider);
    assert.equal(data.boards.length,0);
    look();
    assert(!old.run());
  }
  const last = scan();
  const controllerBefore = game.interact;
  game.interact = {};
  assert(!last.run());
  game.interact = controllerBefore;
  const drawn = built.get(key);
  built.set(key,{ ...drawn,coll:[] });
  assert(!last.run());
  assert(!scan());
  built.set(key,drawn);
  controller.abort();
  assert(!last.run());
  assert(!scan());
  visit.away();
  built.clear();
  assert(!data.provider);
  assert.equal(data.boards.length,0);
}
assert.equal(registered.length,1);
console.log('Village boards OK: four provinces, exact local matches, 48 returns, one shared provider');
