import assert from 'node:assert/strict';
import { Match } from '../public/grounds/kbo/session.js';
import { encode, decode } from '../public/grounds/kbo/wire.js';
import { pitchCode, location, swingCode, initial, play } from '../public/grounds/kbo/rules.js';
import { fielder } from '../public/grounds/kbo/teams.js';
import { planPark, matchLayout } from '../src/landmarks/ballpark-plan.js';
import site from '../src/landmarks/parks/jamsil.js';

const park={...matchLayout(site,planPark(site)),id:site.id};
let now=1798800000000;
const letters=new Map(),clients=[];
function enter(id,role=0){
  const link={id,token:'',read:()=>Array.from(letters,([id,token])=>({id,token}))};
  const client=new Match(park,now,id.charCodeAt(0));
  assert.ok(client.choose(role));
  clients.push({client,link});
  return client;
}
function leave(client){
  const i=clients.findIndex(c=>c.client===client);
  const [{link}]=clients.splice(i,1);
  client.disconnect();
  assert.equal(link.token,'');
  letters.delete(link.id);
}
// Simulate delayed room broadcasts, with all peers seeing the previous
// broadcast, and occasional missed snapshots. No per-frame pose replication.
function advance(ms){
  for(let i=0;i<ms;i+=50){
    now+=50;
    for(const {client,link} of clients)client.tick(now,link);
    if(now%550===0)for(const {link} of clients){
      assert.match(link.token,/^k[a-z0-9]{15}$/);
      if(now%7150!==0)letters.set(link.id,link.token);
    }
  }
}
const viewer=enter('a');
const pitcher=enter('b',11);
const batter=enter('c',2);
const other=enter('d',2);
advance(2200);
assert.ok(viewer.leader&&!other.leader);
assert.equal(other.role,0);
assert.equal(viewer.count,4);
assert.equal(viewer.owners.get(11),'b');
assert.equal(viewer.owners.get(2),'c');
assert.ok(!other.choose(2));
assert.ok(other.choose(15));
assert.ok(!other.swing(4,now)&&!other.throw(13,now));
assert.ok(!viewer.start(1,0,now));
const centre=pitchCode(1,2,2);
assert.ok(pitcher.throw(centre,now));
assert.ok(!pitcher.throw(12,now));
advance(4250);
assert.equal(batter.pitch,centre);
assert.ok(batter.swing(4,now));
advance(1400);
assert.equal(viewer.bat,swingCode(4,2));
assert.ok(viewer.result.swing);
for(const {client} of clients){
  assert.equal(client.pitch,centre);
  assert.deepEqual(client.result.s,viewer.result.s);
  assert.equal(client.result.kind,viewer.result.kind);
  assert.deepEqual(client.result.ball(.5),viewer.result.ball(.5));
}
const late=enter('0');
advance(1650);
assert.equal(late.t,viewer.t);
assert.ok(!late.leader);
assert.deepEqual(late.s,viewer.s);
const token=encode(viewer.s,viewer.t,1,true,75,46);
assert.ok(!decode(token,now,'gocheok-dome'));
assert.ok(!decode('q'+token.slice(1),now,park.id));
assert.ok(!decode(token,now+120000,park.id));
assert.ok(!decode('kzzzzzzzzzzzzzzz',now,park.id));
leave(viewer);
advance(1600);
assert.ok(late.leader);
assert.equal(late.count,4);
leave(other);
const halves=new Set(),seen=new Set();
let pitched=0,swung=0;
for(let step=0;step<45000&&!late.s.over;step++){
  halves.add(late.s.half);
  if(pitcher.pitcher===11&&pitcher.t-now>2300&&pitcher.throw(pitchCode(pitched%3,2,2),now))pitched++;
  if(batter.batter===2&&batter.pitch&&Math.abs(batter.t-now-50)<51){
    const {x,y}=location(batter.pitch);
    if(x&&y&&x<4&&y<4&&batter.swing((y-1)*3+x-1,now))swung++;
  }
  advance(100);
  if(late.time< -1.4&&late.time> -1.6&&!seen.has(late.t)){
    seen.add(late.t);
    for(const {client} of clients){
      assert.equal(client.t,late.t);
      assert.deepEqual(client.s,late.s);
    }
  }
}
advance(2000);
assert.ok(late.s.over&&halves.size>=17&&seen.size>80&&pitched>30&&swung>0);
assert.deepEqual(pitcher.s,late.s);
assert.deepEqual(batter.s,late.s);
console.log('[PASS] Late join, duplicate role, input, takeover and full game',halves.size,'halves',seen.size,'pitches',pitched,'throws',swung,'swings',late.s.score);
assert.ok(late.start(2,1,now));
advance(1800);
assert.deepEqual(batter.s,late.s);
assert.deepEqual(late.s.clubs,[2,1]);
assert.equal(late.s.half,0);
for(const {client} of [...clients])leave(client);

// Each player holds a single role. Everyone else watches.
for(let i=0;i<22;i++)enter('peer-'+i,i<=20?i:0);
advance(2600);
for(const {client} of clients){
  assert.equal(client.count,22);
  assert.equal(client.owners.size,20);
}
console.log('[PASS] 20 distinct lineup slots and 2 spectators in a simulated room');

for(const {client} of [...clients])leave(client);

// Remote runner and infielder choices are owned by different clients.
// The scorekeeper validates the role before broadcasting the outcome.
const keeper=enter('k'),player=enter('n',2),viewer2=enter('z'),bat2=enter('p',3);
advance(1800);
const onFirst=()=>({...initial(1,0),on:[2,0,0],next:[1,0]});
keeper.s=onFirst();
keeper.begin(now+7500);
advance(1500);
assert.ok(player.stealBase());
assert.ok(!bat2.stealBase());
advance(4500);
assert.equal(keeper.steal,1);
advance(3400);
for(const {client} of clients){
  assert.equal(client.steal,1);
  assert.equal(client.result.steal,keeper.result.steal);
  assert.deepEqual(client.result.s,keeper.result.s);
}
advance(4500);
assert.equal(keeper.book.history[0].steal,player.book.history[0].steal);
assert.equal(keeper.book.history[0].steal,viewer2.book.history[0].steal);
const arm=enter('m',11);
advance(1500);
keeper.s=onFirst();
let count=0,planned;
do{
  keeper.begin(now+7150+50*count++);
  planned=play(keeper.s,park,13,swingCode(4,2),keeper.seed);
  assert.ok(count<170);
}while(planned.kind!=='doublePlay'||planned.field.glove===0);
const glove=fielder(keeper.s,planned.field.glove);
assert.ok(viewer2.choose(glove));
advance(2100);
assert.ok(viewer2.aim(1));
assert.ok(!viewer2.aim(5)&&!player.aim(1));
assert.ok(arm.throw(13,now));
advance(keeper.t-now-50);
assert.ok(bat2.swing(4,now));
advance(1700);
assert.equal(keeper.bag,1);
assert.equal(keeper.result.kind,'ground');
for(const {client} of clients){
  assert.equal(client.bag,1);
  assert.deepEqual(client.result.s,keeper.result.s);
  assert.deepEqual(client.result.ball(2),keeper.result.ball(2));
}
console.log('[PASS] Runner and fielder command ownership, synchronized steal and throw to first');

for(const {client} of [...clients])leave(client);

// Pose scalar and score look travel at different rates. Exercise them
// separately, including a role change with a stale command in flight.
{
  const frame=new Map(),all=[];
  function join(id,role=0){
    const g=new Match(park,now,0);
    g.choose(role);
    const link={id,token:'',read:()=>[...frame.values()]};
    all.push([g,link]);
    return g;
  }
  function step(ms){
    for(let i=0;i<ms;i+=50){
      now+=50;
      for(const [g,link] of all)g.tick(now,link);
      if(now%100===0&&now%1700)for(const [,link] of all){
        const {id,token,action}=link;
        assert.equal(token.length,16);
        const old=frame.get(id);
        frame.set(id,{id,token:!old||now%500===0?token:old.token,action:JSON.parse(JSON.stringify(action))});
      }
    }
  }
  const leader=join('a'),arm=join('b',11),first=join('c',2),fan=join('d');
  step(1800);
  function arrange(ok){
    leader.s=onFirst();
    for(let k=0;k<5000;k++){
      leader.begin(now+6500+50*k);
      if(ok(leader.seed))return;
    }
    assert.fail('No matching live play');
  }
  arrange(()=>true);
  step(1200);
  assert.ok(arm.changePlayer(11));
  assert.ok(!first.changePlayer(11)&&!fan.changePlayer(2));
  step(900);
  for(const [g] of all)assert.equal(g.book.roster[1].arms,1);
  assert.ok(arm.pickoff(1,now));
  step(leader.t-now-450);
  assert.ok(first.diving&&first.dive()&&!arm.dive());
  step(1400);
  for(const [g] of all){
    assert.equal(g.result.kind,'returnSafe');
    assert.equal(g.actions.dive,-.12);
    assert.equal(g.result.pick,1);
    assert.deepEqual(g.result.ball(.3),leader.result.ball(.3));
  }
  step(5000);
  assert.equal(leader.book.pitches,0);
  arrange(seed=>{
    const p=play(leader.s,park,13,24,seed);
    return p.field?.kind==='ground'&&p.field.glove===0&&p.field.pickup<.7&&Math.abs(p.field.point[1])<.9;
  });
  // All clients receive the same pitch and swing. Then the two players
  // move at the same time, independently, and throw the ground ball.
  leader.pitch=13;leader.bat=24;
  step(leader.t-now+50);
  assert.ok(first.run(1)&&!arm.run(1)&&!fan.run(1));
  assert.ok(arm.steer(0,.06)&&arm.catchBall()&&!first.catchBall());
  step(650);
  assert.ok(arm.holding);
  assert.ok(arm.sendTo(1));
  step(800);
  const joiner=join('f');
  step(900);
  for(const [g] of all){
    assert.equal(g.actions.gloves[0].grab,arm.actions.gloves[0].grab);
    assert.equal(g.actions.gloves[0].bag,1);
    assert.deepEqual(g.actions.runs[1],first.actions.runs[1]);
    assert.equal(g.book.roster[1].arms,1);
    assert.deepEqual(g.result.s,leader.result.s);
    assert.deepEqual(g.result.ball(1.3),leader.result.ball(1.3));
  }
  step(8000);
  arrange(seed=>{
    const p=play(leader.s,park,126,1,seed);
    return p.race&&p.race.call!==p.race.out;
  });
  leader.pitch=126;leader.bat=1;
  step(leader.t-now+1100);
  assert.ok(!fan.challenge()&&first.challenge());
  step(1300);
  for(const [g] of all){
    assert.equal(g.result.review,'reversed');
    assert.equal(g.reviewAt,leader.reviewAt);
    assert.ok(!g.challenge());
  }
  step(8100);
  for(const [g] of all){
    assert.deepEqual(g.s,leader.s);
    assert.equal(g.book.roster[0].used,1);
    assert.equal(g.book.history[0]?.review,'reversed');
  }
  assert.deepEqual(joiner.s.on,[2,0,0]);
  console.log('[PASS] Pose and look sync, remote bench, dive, simultaneous fielding and running, late join and review');
}
