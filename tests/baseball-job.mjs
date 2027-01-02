// A job pays on the scorekeeper's committed result, never on preview or on a HUD update.
import assert from 'node:assert/strict';
import { create, profile } from '../public/jobs/baseball.js';
import { look, near } from '../public/jobs/career.js';
import { roleOf } from '../public/jobs/roles.js';
import { settle, KINDS } from '../public/quests/shift.js';
import { Match } from '../public/grounds/kbo/session.js';
import { teams, slot } from '../public/grounds/kbo/teams.js';
import { parks } from '../public/grounds/kbo/parks.js';
import { THINGS } from '../public/ui/things-to-do.js';
import { requestActivity } from '../public/ui/activity-arrival.js';
import { saveGame, resumeGame } from '../public/grounds/kbo/book.js';
import { checkPlayer } from '../tools/pc/world/progress.mjs';

const me = { kinds: KINDS, career: {}, count: () => 0 };
assert.equal(look('baseball', me).ready, true);
assert.equal(near('delivery', me).k, 'fish');
assert.equal(roleOf('프로야구 선수'), 'baseball');
assert.equal(look('baseball', {...me, job:'야구선수'}).open, true);
assert.equal(profile({club:0,order:10}), null);
assert.equal(profile({club:null,order:0}), null);
assert.equal(profile({club:1,order:3,earned:-100}).earned, 0);
assert.throws(() => checkPlayer({quest:{baseball:{club:10,order:3}}}));

const c = {st:{pos:{x:0,z:0},mode:'walk'}}, paid = [], state = {};
const quests = {state, saveBaseball(row){ state.baseball = structuredClone(row); }};
globalThis.__game = {quests,st:c.st,manifest:{origin:{lat:37,lon:127,kx:89000,kz:111000}}};
const D = {
  me:()=>c.st.pos, here(){}, show(m){ this.mission = quests.dutyNow = m; },
  done(terms){ paid.push(terms); return settle({...terms, now:1000}); },
};
const job = create(c,D);
assert.equal(job.rest().setup,true);
assert.equal(job.sign(10,0),false);
for (const [club,team] of teams.entries()) {
  const m = new Match({id:team.park,walls:[]},0,0);
  assert.ok(m.start((club+1)%10,club,0));
  for (let order=0;order<=9;order++) {
    assert.ok(job.sign(club,order));
    assert.equal(job.role(m),slot(1,order));
    const t = job.rest();
    assert.equal(t.name,parks[team.park][0]);
    assert.ok(Number.isFinite(t.x+t.z));
    assert.ok(c.st.costume.dress({}).gear.hat);
  }
}
assert.equal(paid.length,0);
const [, , pins] = THINGS.flatMap(([, groups]) => groups).find(([name]) => name === 'KBO 야구 경기');
assert.deepEqual(pins, Object.values(parks));
assert.equal(new Set(pins.map(p => p[3])).size, 9);
const game = globalThis.__game;
let trips = 0;
game.safeTeleport = (x, z, name, lat, lon, { signal }) => {
  assert.deepEqual([name, lat, lon], parks[teams[job.player.club].park].slice(0, 3));
  assert.ok(Number.isFinite(x + z) && !signal.aborted);
  trips++;
  c.st.pos = { x, z };
};
const travel = () => job.rest().acts.find(a => a[0] === 'park')[2];
for (const [club, team] of teams.entries()) {
  job.sign(club, 0);
  assert.equal(await travel()(), true);
  assert.equal(c.st.activityTrip.id, parks[team.park][3]);
  assert.equal(c.st.activityTrip.close(), true);
}
assert.equal(trips, 10);
assert.equal(paid.length, 0);
// Signing elsewhere cancels a pending jump. A stale card must never
// use the previous club's coordinates with the new club's pin.
const old = travel(), prior = c.st.activityTrip;
let finishMove, signal;
game.safeTeleport = (...args) => new Promise(resolve => {
  signal = args.at(-1).signal; finishMove = resolve;
});
const moving = old();
assert.equal(await old(), false, 'one tap per move');
job.sign(0, 0);
assert.ok(signal.aborted);
finishMove(true);
assert.equal(await moving, false);
assert.equal(await old(), false);
assert.equal(c.st.activityTrip, prior);
const late = travel()();
requestActivity(game);
finishMove(true);
assert.equal(await late, false);
assert.equal(c.st.activityTrip, prior);
game.safeTeleport = () => false;
assert.equal(await travel()(), false);
assert.equal(c.st.activityTrip, prior);
const park = {id:teams[0].park,walls:[]};
const m = new Match(park,0,0);
m.career = () => job;
function finish() {
  m.tick(m.t+300);
  assert.ok(m.result);
  const result=m.result;
  const n=paid.length;
  m.tick(m.t+350);
  assert.equal(paid.length,n);
  m.tick(m.t+Math.ceil(result.duration*1000)+1);
  return result;
}
job.sign(0,0);
m.s.strikes=2;
m.pitch=13;m.bat=1;finish();
assert.equal(paid.length,0,'spectator');
m.choose(11);
m.s.strikes=2;m.bat=1;m.pitch=13;finish();
assert.equal(paid.length,0,'automatic pitch');
assert.ok(m.throw(13,m.t-4000));m.bat=1;finish();
assert.equal(paid.length,0,'count still live');
assert.ok(m.throw(13,m.t-4000));m.bat=1;finish();
assert.ok(m.throw(13,m.t-4000));m.bat=1;finish();
assert.equal(paid.length,1);
assert.ok(paid[0].tip>0 && job.paid(m));
assert.equal(job.player.so,1);
assert.equal(job.player.pitches,3);
assert.equal(job.player.games,1);
const storage = new Map();
saveGame(m,{setItem:(k,v)=>storage.set(k,v)});
const other=new Match(park,0,1);
other.career=()=>job;
assert.ok(resumeGame(other,100,{getItem:k=>storage.get(k)}));
assert.equal(other.book.appearance,true);
other.tick(other.t-4000);
assert.equal(paid.length,1);
assert.ok(m.start(1,0,0));
job.sign(1,1);m.choose(2);
assert.equal(job.role(m),2);
m.pitch=13;assert.ok(m.swing(4,m.t-800));finish();
m.s.balls=3;m.pitch=1;m.bat=1;
assert.equal(finish().kind,'walk');
assert.equal(job.player.walks,1);
assert.equal(job.player.pa,1);
assert.equal(job.player.games,2);
assert.equal(paid.length,2);
assert.ok(m.start(1,0,0));
m.pitch=13;assert.ok(m.swing(4,m.t-800));finish();
assert.ok(m.changePlayer(2));
m.s.strikes=2;m.pitch=13;m.bat=1;finish();
assert.equal(paid.length,2,'the previous batter swung, the substitute did not');
assert.ok(m.start(1,0,0));
m.s.strikes=2;m.pitch=13;assert.ok(m.swing(4,m.t-800));m.choose(0);finish();
assert.equal(paid.length,2,'left before the result');
assert.ok(m.start(1,0,0));
m.choose(11);m.s.strikes=2;m.bat=1;assert.ok(m.throw(13,m.t-4000));finish();
assert.equal(paid.length,2,'other team');
assert.ok(m.start(1,0,0));m.choose(2);
m.s.strikes=2;m.pitch=13;assert.ok(m.swing(4,m.t-800));job.stop();finish();
assert.equal(paid.length,2,'off duty');
assert.equal(job.sign(1,2),false);
// A play handled by another peer, despite the same final lineup slot,
// cannot be claimed as the local player's glove or legs.
const work = create(c,D);
m.career=()=>work;
function launch(order,seed) {
  assert.ok(m.start(1,0,0));
  work.sign(order ? 1 : 0,order);
  m.choose(order ? 2 : 11);
  m.s.next=[1,0];m.s.on=[2,0,0];m.pitch=13;m.bat=24;m.seed=seed*1234567;
  m.tick(m.t+50);
}
function end() {m.tick(m.t+Math.ceil(m.result.duration*1000)+1);}
launch(0,4);
assert.ok(m.steer(0,.2) && m.catchBall());
m.tick(m.t+200);m.tick(m.t+490);
assert.ok(m.holding && m.sendTo(2));
m.tick(m.t+520);end();
assert.equal(work.player.catches,1);
assert.equal(paid.length,3);
launch(1,5);
assert.ok(m.run(1));m.tick(m.t+900);end();
assert.equal(paid.length,4);
launch(1,5);
m.actions.runs[1]={dir:1,at:1,goal:2,when:0};
end();
assert.equal(paid.length,4);
launch(0,4);
m.actions.gloves[0]={grab:.43,throwAt:.87,bag:2};
end();
assert.equal(work.player.catches,1);
assert.equal(paid.length,4);
assert.ok(m.start(1,0,0));work.sign(1,1);m.choose(2);
m.pitch=13;m.seed=5*1234567;
assert.ok(m.swing(4,m.t-50));m.tick(m.t);end();
assert.equal(work.player.hits,1);
assert.ok(paid.at(-1).tip>0);
assert.equal(paid.length,5);
checkPlayer({quest:state});
const next=create(c,D);
assert.deepEqual(next.player,work.player);
assert.ok(next.player.earned>0);
console.log('[PASS] Ten clubs, 100 lineup spots, manual pay, no automatic or duplicate pay, career save');
