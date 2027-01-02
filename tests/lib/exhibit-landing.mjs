// Exercise the ten phone destinations at walking height with the game's
// regional height and water grid. No renderer, network, traffic or scenery.
import assert from 'node:assert/strict';
import { S, THREE, manifest, tick } from '../../scripts/stream-test-world.mjs';
import { createKoreaStreamer } from '../../src/korea-stream.js';
import { decodeTerrainTile } from '../../src/chunk-decode.js';
import { settleArrival, canLeave } from '../../src/arrival.js';
import { createWalking } from '../../src/walking.js';
import { createExhibit } from '../../public/exhibits/site.js';
import { SITES } from '../../public/exhibits/places.js';
import { world } from '../../public/exhibits/frame.js';
import { berthed } from '../../public/exhibits/taken.js';
import { goThing, THINGS } from '../../public/ui/things-to-do.js';
import { xz } from '../../public/visit/places.js';
import { activityStarts } from '../../public/lib/visitor.js';

const worker = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() });
await worker.readyP;
assert(worker.kov && worker.atlas);
const tiles = new Map();
const tile = (x,z) => tiles.get(Math.floor(x/1000) + ',' + Math.floor(z/1000));
const H = (x,z) => S.sampleTerrainTile(tile(x,z),x,z);
function coverAt(x,z) {
  const t = tile(x,z);
  return t.cover[Math.round((z-t.z0)/t.cell)*t.n + Math.round((x-t.x0)/t.cell)];
}
const noop = () => {};
const entries = THINGS.flatMap(([,group]) => group)
  .filter(([title]) => ['비행기 야외전시장','군함과 거북선','증기기관차 보기'].includes(title))
  .flatMap(([title,,rows]) => rows.map(row => [title,row]));
assert.equal(entries.length,10);
assert.deepEqual(entries.map(([,row]) => row[3]).sort(), Object.keys(SITES).map(key => 'exhibit-' + key).sort());

async function visit(title, row) {
  const id = row[3], name = id.slice(8), site = SITES[name], [x,z] = xz(site.lat,site.lon);
  const r = name === 'sacheon' ? 118 : 92;
  for (let i = Math.floor((x-r)/1000); i <= Math.floor((x+r)/1000); i++) {
    for (let j = Math.floor((z-r)/1000); j <= Math.floor((z+r)/1000); j++) {
      tiles.set(i+','+j,decodeTerrainTile(await worker.buildTerrain(i,j),1));
    }
  }
  const coll = new S.ChunkCollider(H), keys = new Set(), person = new THREE.Group();
  const surface = (x,z,c = Infinity) => coll.surfaceAt(x,z,c,2.8);
  for (const k of ['la','ra','ll','rl']) person.userData[k] = new THREE.Group();
  const pos = new THREE.Vector3(x,H(x,z),z);
  const st = { pos, mode:'walk', onGround:true, vy:0, camYaw:0, yaw:0, walkPhase:0 };
  const n = { uuid:'first' }, fees = [], cancel = new AbortController();
  const { updateWalk } = createWalking([coll,st,{},{},keys,new THREE.Vector3()],
    [H,coll.surfaceAt.bind(coll),noop,() => person,noop,noop,noop],{t:[],lsK:[]});
  const game = globalThis.__game = { st, keys, npc: { life: { n } }, streamer: { collider:coll },
    heightAt:H, coverAt, env:{ quality:'low' },
    ensureSearch: async () => ({ visit: async ([,,,a,b]) => {
      pos.set(a,H(a,b),b);
      settleArrival(coll,pos,surface);
      st.tpFrom = {};
      return true;
    } }),
  };
  let hour = 12;
  const kit = { place:{ id }, THREE, scene:new THREE.Scene(), xz, kept:{}, hour:() => hour,
    onFoot:() => st.mode === 'walk', G:() => game, L:key => key, say:noop, save:noop, reward:noop,
    signal:cancel.signal, async pay(amount, valid, decline, issue) {
      await Promise.resolve();
      if (!valid()) return false;
      fees.push(amount); issue(); return true;
    } };
  const exhibit = createExhibit(kit,site);
  game.visit = { get:key => key === id ? exhibit : null };
  function scan() {
    const list = [];
    exhibit.near(pos.x,pos.z,list);
    for (const a of list) a.placeId = id;
    return st.activityTrip?.select(list) ?? list.sort((a,b) => a.d-b.d)[0];
  }
  async function arrive() {
    assert(await goThing(game,title,row));
    exhibit.step(.6);
    assert(canLeave(coll,pos,surface),id + ': a way out');
    return scan();
  }
  try {
    // Pin before the mesh has loaded: the first press cannot spend money.
    const wait = await arrive();
    assert.equal(wait?.icon,'⌛',id);
    await wait.run();
    for (let i = 0; i < 300 && !exhibit.on; i++) { exhibit.step(.05); await tick(); }
    exhibit.step(.6);
    assert(exhibit.on && !fees.length);
    const action = scan();
    assert(action && action.icon !== '⌛' && action.icon !== '📍',id);
    if (!['sacheon','gunsan','yeosu','namhae','tongyeong'].includes(name)) {
      assert.match(action.label,/안내판 읽기/,id);
      await action.run();
      assert.equal(Object.keys(kit.kept.seen).length,1);
      return;
    }
    const start = pos.clone(), distance = ([a,b]) => Math.hypot(pos.x-a,pos.z-b);
    const p = exhibit.state.stage.all.find(o => o.path && distance(o.path[0]) < .05);
    assert(p,id + ': arrive at the boarding point');
    assert(Math.cos((p.ramp || p.f).yaw - st.camYaw) < -.999,id + ': look up the steps');
    if (name === 'namhae') {
      for (let a = -5; a <= 5; a += .25) for (let b = -11.4; b < 11.45; b += .25) {
        const xy = world(p.f,a,b);
        assert(berthed(...xy) && H(...xy) < p.floor,'berth is clear of terrain and fishing boats');
      }
      for (const side of [-.62,0,.62]) for (let z = 0; z < p.ramp.long; z += .1) {
        const { y,top,long,quay } = p.ramp;
        const yAt = y + .04 + (top-.04)*Math.max(0,(z-quay)/(long-quay));
        assert(yAt > H(...world(p.ramp,side,z)),'planks are above the quay');
      }
    }
    // A cached button must not start a guided walk from another street.
    pos.x += 6; await action.run(); pos.copy(start);
    assert(!st.exhibitWalk && !fees.length,id);
    if (site.fee) {
      const asking = scan().run(); n.uuid = 'other';
      await asking; n.uuid = 'first';
      assert(!fees.length && !st.exhibitWalk);
    }
    for (const hz of name === 'sacheon' || name === 'namhae' ? [10,20,60] : [20]) {
      hour = 12;
      await arrive();
      for (const out of [false,true]) {
        const offer = scan();
        assert.match(offer.label,out ? /하선|내리기/ : /승선|기내로/,id);
        await Promise.all([offer.run(),offer.run()]);
        assert(st.exhibitWalk && exhibit.busy,id);
        const dt = 1/hz;
        for (let i = 0; st.exhibitWalk && i < 30*hz; i++) {
          const y = pos.y;
          updateWalk(dt,st.exhibitWalk(dt)); exhibit.step(dt);
          assert(st.onGround && Math.abs(y-pos.y) < .31,id + ': no jump');
        }
        assert(!st.exhibitWalk && !exhibit.busy);
        assert(distance(out ? p.path[0] : p.path.at(-1)) < .16,id);
        if (!out) {
          assert(Math.abs(pos.y - p.floor) < .08);
          hour = 20; exhibit.step(.6);
          assert(!exhibit.state.stage.chains,id + ': do not imprison a visitor at closing');
        }
      }
      assert.deepEqual(fees,site.fee ? [site.fee] : []);
    }
    if (site.hours) {
      exhibit.step(.6); // gate checks are half a second apart
      assert(exhibit.state.stage.chains,id + ': reclose once ashore');
      assert.match((await arrive()).label,/관람 안내|안내판/);
    }
    hour = 12;
    for (const stop of [() => keys.add('KeyA'),() => activityStarts.set(st,{}),() => { n.uuid = 'next'; }]) {
      const again = await arrive();
      await again.run(); assert(st.exhibitWalk);
      stop(); assert.equal(st.exhibitWalk(.05),false); assert(!st.exhibitWalk);
      keys.clear();
    }
    if (site.fee) assert.match((await arrive()).label,/원/,'the next visitor has a separate ticket');
  } finally {
    cancel.abort(); exhibit.dispose(); tiles.clear();
  }
}
const clock = Date.now, g = globalThis.__game;
try {
  Date.now = () => Date.UTC(2026,11,29,3);
  for (const pair of entries) await visit(...pair);
} finally {
  Date.now = clock;
  globalThis.__game = g;
}
console.log('Exhibit arrival: ten local pins, deck and cabin access, steps, closing, payment and interruption');
