import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import * as T from '../src/three-ns.js';
import { planPark, matchLayout } from '../src/landmarks/ballpark-plan.js';
import { buildDome } from '../public/places/gocheok-hall.js';
import { teams, positions, hitter, fielder, orderOf, slot } from '../public/grounds/kbo/teams.js';
import { initial, settle, play, autoPitch, autoBat, runner, pitchCode, swingCode, liveBall, location } from '../public/grounds/kbo/rules.js';
import { trace, defense, distance, wallCrossing, BAGS } from '../public/grounds/kbo/diamond.js';
import { picture, troupe, indexCast } from '../public/grounds/kbo/scene.js';
import { saveGame, resumeGame, totals } from '../public/grounds/kbo/book.js';
import { Match } from '../public/grounds/kbo/session.js';
import { encode, decode } from '../public/grounds/kbo/wire.js';
import { checkArrival, checkDomeWatch } from './lib/kbo-arrival.mjs';

// A normal seam and the boundary between two bones can share a position.
const mesh=new T.BufferGeometry();
mesh.setAttribute('position',new T.BufferAttribute(new Float32Array([
  1,2,3, 3,4,5, 5,6,7, 1,2,3, 3,4,5, 5,6,7,
]),3));
mesh.setAttribute('normal',new T.BufferAttribute(new Int8Array([1,2,3,1,8,3]),1,true));
mesh.setAttribute('bone',new T.BufferAttribute(new Uint16Array([2,2,2,2,2,3]),1));
const original=Object.entries(mesh.attributes).map(([k,a])=>[k,a.clone()]);
for(const _ of indexCast(T,mesh)){ /* finish the geometry */ }
assert.equal(mesh.attributes.position.count,5);
for(const [key,before] of original){
  const a=mesh.attributes[key];
  assert.equal(a.normalized,before.normalized);
  for(let i=0;i<mesh.index.count;i++)for(let k=0;k<a.itemSize;k++)
    assert.equal(a.array[mesh.index.array[i]*a.itemSize+k],before.array[i*a.itemSize+k]);
}
mesh.dispose();

const parks = new Map(), dir = new URL('../src/landmarks/parks/',import.meta.url);
for(const name of readdirSync(dir).filter(s=>s.endsWith('.js'))){
  const {default:site}=await import(new URL(name,dir));
  const plan=planPark(site),layout=matchLayout(site,plan);
  await checkArrival(T,site,plan,layout);
  parks.set(site.id,{...layout,id:site.id,turn:0,seats:[]});
}
const doc=globalThis.document;
globalThis.document={createElement:()=>({getContext:()=>null})};
const dome=buildDome(T,{low:true},()=>null,{});
const park=dome.diamond();
globalThis.document=doc;
parks.set(park.id,park);
checkDomeWatch(T,park);
assert.equal(parks.size,9);
assert.equal(teams.length,10);
assert.equal(new Set(teams.map(t=>t.code)).size,10);
const jamsil=parks.get('jamsil-baseball');

// Exercise the live cast path as well as the stand-alone equipment geometry.
// Use the game's real wardrobe, gesture registry and actor controller. The
// stage double is the only part here which needs a browser in the game.
{
  const {createActor}=await import('../public/people/gestures.js');
  const {lookFrom}=await import('../public/people/wardrobe.js');
  const {uniform,residents}=await import('../public/grounds/kbo/cast.js');
  const look=await import('../public/avatar/look.js');
  for(let i=0;i<teams.length;i++){
    const other=(i+1)%teams.length;
    const home=uniform(look,[other,i],11),away=uniform(look,[i,other],1);
    assert.equal(home.opts.id,away.opts.id);
    assert.deepEqual(home.profile,away.profile);
    assert.equal(parseInt(home.opts.gear.hat[1].slice(1),16),teams[i].cap);
    assert.notDeepEqual(away.opts.gear.outfit.wear,home.opts.gear.outfit.wear);
  }
  const made=[],root=new T.Group(),avatar={
    async makeDouble(profile,opts){
      assert.ok(opts.stillNeeded());
      const dressed=lookFrom(profile,opts);
      assert.ok(dressed.wear.length>=2&&dressed.shoes);
      const d={obj:new T.Group(),acts:createActor(),body:{row:-1},step(dt,speed,move,c){
        this.speed=speed;this.seated=!!c?.sit;this.pose=this.acts.step(dt);
      },dispose(){assert.ok(!this.disposed);this.disposed=true;this.obj.removeFromParent();}};
      made.push(d);return d;
    },
  };
  const park={...jamsil,seats:[[1,2,3],[2,3,4]]};
  const game=new Match(park,0,33);
  game.tick(game.t-900);
  const cast=residents({avatar},root,game.s.clubs,park,true);
  const draw=async(role=0)=>{
    cast.draw(game,picture(game,role),.12);
    await new Promise(ok=>setImmediate(ok));
  };
  for(let i=0;i<9;i++)await draw();
  assert.equal(root.children.length,16); // nine fielders, batter, four officials, two fans
  assert.equal(made.filter(d=>d.seated).length,2);
  const pitcher=cast.get(game.pitcher),batter=cast.get(game.batter);
  assert.ok(pitcher.lift>0&&pitcher.mitt&&pitcher.hand);
  assert.ok(cast.get(fielder(game.s,1)).down>.4);
  assert.ok(cast.get(21).down>0&&!cast.get(21).mitt);
  const hands=[];
  const [pose]=batter.d.pose;
  pose.run({arg:pose.arg,hips(){},spine(){},head(){},hand:(side,{point})=>hands.push([side,point])});
  assert.deepEqual(hands.map(h=>h[0]),['L','R']);
  assert.deepEqual(hands[0][1],batter.bat.at);
  await draw(game.batter);
  assert.ok(!batter.d.obj.visible&&pitcher.d.obj.visible);
  await draw(game.pitcher);
  assert.ok(!pitcher.d.obj.visible&&batter.d.obj.visible);
  game.s.half++;game.preview=null;
  for(let i=0;i<6;i++)await draw();
  assert.ok(!pitcher.d.obj.visible);
  assert.equal(new Set(root.children.map(o=>o.name)).size,root.children.length);
  assert.equal(root.children.filter(o=>o.visible).length,16);
  cast.dispose();
  assert.ok(made.every(d=>d.disposed));
  assert.equal(root.children.length,0);

  // Returning from a room before a costume is ready cannot resurrect it.
  const late=[];
  const leaving=residents({avatar:{makeDouble:()=>new Promise(ok=>late.push(ok))}},root,game.s.clubs,park,true);
  leaving.draw(game,picture(game),.1);
  await new Promise(ok=>setImmediate(ok));
  leaving.dispose();
  assert.equal(late.length,3);
  let released=0;
  for(const ready of late)ready({dispose(){released++;}});
  await new Promise(ok=>setImmediate(ok));
  assert.equal(released,late.length);
  assert.equal(root.children.length,0);
  console.log('[PASS] Resident outfits, plate poses, identity, camera hand-off and late exit');
}

for(const site of parks.values()){
  assert.ok(site.seat.every(Number.isFinite)&&site.seat[0]<0,site.id);
  assert.ok(site.walls.length>5);
  for(const [a,b,h] of site.walls){
    const q=a.map((x,i)=>x+b[i]),end=[q[0],q[1],2*h];
    const point=wallCrossing([0,0,0],end,site.walls);
    assert.equal(point.height,h);
    assert.ok(Math.abs(point.point[2]-h)<1e-5);
  }
  assert.equal(trace(site,[55,0,24]).kind,'homer',site.id);
  assert.equal(trace(site,[20,22,4]).kind,'foul');
}
const out=trace(jamsil,[20,0,-4]);
assert.equal(out.kind,'ground');
assert.ok(out.arrival<3.95);
assert.equal(trace(jamsil,[20,0,4]).kind,'fly');
assert.equal(trace(jamsil,[20,0,8]).kind,'single');
const wall=trace(jamsil,[28,8,18]);
assert.equal(wall.wall,true);
assert.equal(wall.kind,'double');
for(const field of [out,wall]){
  assert.ok(distance(field.ball(field.pickup),defense(field.glove,{field},field.pickup))<.001);
  assert.ok(distance(field.ball(field.arrival),defense(field.receiver,{field},field.arrival))<.001);
}

const start=initial(1,0);
let s=start;
for(let i=0;i<4;i++)s=settle(s,'foul').s;
assert.equal(s.strikes,2);
s=settle(s,'miss').s;
assert.equal(s.outs,1);
assert.equal(s.next[0],1);
assert.equal(s.strikes,0);
for(let i=0;i<16;i++)s=settle(s,'ball').s;
assert.deepEqual(s.score,[1,0]);
assert.deepEqual(s.on,[6,5,4]);
assert.equal(hitter(s),7);
const slam=settle(s,'homer');
assert.equal(slam.runs,4);
assert.deepEqual(slam.s.on,[0,0,0]);
assert.deepEqual(s.score,[1,0]);
assert.deepEqual(settle(s,'triple').s.on,[0,0,7]);
assert.deepEqual(settle(s,'double').s.on,[0,7,6]);
assert.deepEqual(settle({...s,on:[0,0,4]},'walk').s.on,[7,0,4]);
assert.deepEqual(runner({...slam,running:4},0,8),BAGS[2]);
assert.equal(runner({...slam,running:4},0,16),null);
const ninth={...s,outs:2,half:16,score:[1,2]};
assert.ok(settle(ninth,'ground').s.over);
const bottom=settle({...ninth,score:[1,1]},'fly').s;
assert.equal(bottom.half,17);
assert.equal(bottom.outs,0);
assert.deepEqual(bottom.on,[0,0,0]);
assert.ok(!bottom.over);
assert.equal(settle({...bottom,on:[13,12,20]},'double').runs,1);
assert.equal(settle({...bottom,on:[13,12,20]},'homer').runs,4);
assert.ok(settle({...bottom,on:[0,0,12]},'single').s.over);
assert.equal(settle({...bottom,outs:2},'strikeout').s.half,18);
assert.ok(settle({...bottom,half:21,outs:2},'fly').s.over);
const fast=pitchCode(0,2,2);
assert.equal(play(start,jamsil,fast,1,3).kind,'strike');
assert.equal(play(start,jamsil,pitchCode(2,4,4),1,3).kind,'ball');
assert.equal(play(start,jamsil,pitchCode(1,1,1),swingCode(8,0),3).kind,'miss');

let total=0;
const calls=new Set();
for(const [home,team] of teams.entries()){
  const site=parks.get(team.park),away=(home+1)%10;
  assert.deepEqual([...team.order].sort(),positions.slice(1).map((_,i)=>i+1));
  assert.equal(team.names.length,10);
  assert.equal(team.english.length,10);
  const match=new Match(site,0,33);
  assert.ok(match.start(away,home,0));
  assert.ok(!match.start(home,home,0));
  const job=troupe(T,[away,home],site,true);
  let part;
  do part=job.next();while(!part.done);
  const cast=part.value;
  const g=cast.mesh.geometry;
  const bytes=Object.values(g.attributes).reduce((n,a)=>n+a.array.byteLength,
    g.index.array.byteLength+cast.mesh.skeleton.boneMatrices.byteLength);
  assert.ok(bytes<2000000&&g.index.count>g.attributes.position.count);
  for(const role of [0,11,2,12]){
    match.choose(role);
    match.tick(1500);
    const view=picture(match,role);
    assert.ok([...view.eye,...view.look].every(Number.isFinite));
    if(!role)assert.deepEqual(view.eye,site.seat);
    if(role===11)assert.equal(view.eye[0],18.44);
    if(role===2)assert.equal(view.eye[1],-.87);
    cast.draw(match,view,.016,0);
  }
  cast.dispose();
  let state=initial(away,home),pitches=0;
  const halves=new Set();
  while(!state.over){
    assert.ok(++pitches<750);
    const seed=Math.imul(173*home+pitches,0x9e3779b1);
    const code=autoPitch(seed), bat=autoBat(state,code,seed);
    const t=1798800000000+total*5150;
    const snapshot=encode(state,t,slot(1,9),true,code,bat);
    assert.equal(snapshot.length,16);
    assert.deepEqual(decode(snapshot,t+1400,site.id).state,state);
    assert.equal(new Set(Array.from({length:9},(_,j)=>fielder(state,j))).size,9);
    assert.equal(orderOf(hitter(state)),state.next[state.half%2]+1);
    halves.add(state.half);
    const p=play(state,site,code,bat,seed);
    calls.add(p.kind);
    assert.ok(p.duration>p.call&&p.ball(p.duration).every(Number.isFinite));
    state=p.s;total++;
  }
  assert.ok(halves.size>=17&&halves.size<=22);
  if(halves.size===17)assert.ok(state.score[1]>state.score[0]);
  console.log('[PASS]',team.code,site.id,pitches,'pitches',halves.size,'halves',state.score);
}
for(const k of ['strike','miss','strikeout','ball','walk','foul','single','double','ground','fly','homer'])assert.ok(calls.has(k),k);
console.log('[PASS] 10 clubs, 9 parks,',total,'pitches and',calls.size,'calls');
dome.dispose();

// A relay, tag and close force play must reach the same bags as the calls.
const loaded={...start,next:[3,0],on:[4,3,2]};
const dp=liveBall(loaded,out,2);
assert.equal(dp.kind,'doublePlay');
assert.deepEqual(dp.field.legs.map(l=>l.bag),[2,1]);
for(const leg of dp.field.legs){
  const spot=dp.field.ball(leg.arrival);
  assert.ok(distance(spot,BAGS[leg.bag])<.001);
  assert.ok(distance(spot,defense(leg.receiver,dp,leg.arrival))<.001);
}
assert.equal(settle(loaded,dp.kind,dp.plan).runs,1);
const third=settle({...loaded,outs:1},dp.kind,dp.plan);
assert.equal(third.runs,0);
assert.equal(third.s.half,1);
assert.equal(liveBall(loaded,out).field.legs[0].bag,4);
const slower=liveBall(loaded,{...out,pickup:2.25},2);
assert.equal(slower.kind,'choice');
assert.deepEqual(settle(loaded,slower.kind,slower.plan).s.on,[5,0,3]);
assert.equal(liveBall(loaded,out,1,true).kind,'sacBunt');
const deep=liveBall(loaded,trace(jamsil,[42,0,14]));
assert.equal(deep.kind,'sacFly');
assert.equal(deep.plan.starts[3],deep.field.pickup);
assert.equal(settle(loaded,deep.kind,deep.plan).runs,1);
assert.equal(liveBall({...loaded,outs:2},deep.field).kind,'fly');
// A playable swing in the right-centre gap at Jamsil. The batter
// beats the relay to third. Check both defenders against the rendered ball.
const gap=play(start,jamsil,fast,swingCode(4,2),-1115154420);
assert.equal(gap.kind,'triple');
assert.equal(gap.s.on[2],hitter(start));
assert.deepEqual(gap.field.legs.map(l=>l.bag),[0,3]);
assert.ok(gap.field.arrival>gap.running*3);
assert.deepEqual(runner(gap,0,gap.field.arrival),BAGS[3]);
for(const leg of gap.field.legs){
  const spot=gap.ball(leg.arrival);
  assert.ok(distance(spot,leg.target)<.001);
  assert.ok(distance(spot,defense(leg.receiver,gap,leg.arrival))<.001);
}
const sprint={...start,next:[1,0],on:[2,0,0]};
const safe=play(sprint,jamsil,fast,1,3*194541,true);
assert.equal(safe.steal,'stolen');
assert.equal(safe.s.strikes,1);
assert.deepEqual(safe.s.on,[0,2,0]);
const caught=play({...sprint,outs:2},jamsil,fast,1,5*194541,true);
assert.equal(caught.steal,'caught');
assert.equal(caught.s.half,1);
assert.deepEqual(caught.s.next,[1,0]);
assert.equal(caught.s.strikes,0);
const strikeDouble=play({...sprint,outs:1,strikes:2},jamsil,fast,1,5*194541,true);
assert.equal(strikeDouble.s.half,1);
assert.deepEqual(strikeDouble.s.next,[2,0]);
assert.equal(play({...sprint,balls:3},jamsil,1,1,1,true).kind,'walk');
assert.ok(Array.from({length:60},(_,seed)=>play({...start,strikes:2},jamsil,fast,93,seed*719))
  .some(p=>p.kind==='strikeout'&&p.field.kind==='foul'));
const pitches=new Set();
for(let i=0;i<5;i++){
  const p=play(start,jamsil,pitchCode(i,2,2),1,12);
  pitches.add(p.ball(-p.pitch.flight/2).join());
}
assert.equal(pitches.size,5);
assert.equal(encode(loaded,0,20,true,125,95,1,4).length,16);
console.log('[PASS] Relays, force outs, sacrifice, steal, third out, bunt foul and five flights');

// Feed the same commands as the UI for the entire game, holding one slot
// through changes of sides. Also leave mid-game and restore the saved book.
const memory=new Map(),storage={getItem:k=>memory.get(k),setItem:(k,v)=>memory.set(k,v)};
for(const role of [11,2,0]){
  let game=new Match(jamsil,0,1),throws=0,swings=0,count=0,picks=0;
  game.start(1,0,0);game.choose(role);
  const halves=new Set();
  while(!game.s.over){
    assert.ok(++count<750);
    halves.add(game.s.half);
    if(game.pitcher===role){
      game.tick(game.t+20000);
      assert.equal(game.pitch,0);
      assert.ok(game.throw(pitchCode(throws++%5,1+count%3,2),game.t-3100));
    }
    game.tick(game.t-400);
    if(game.batter===role){
      const q=location(game.pitch);
      if(q.inside)assert.ok(game.swing((q.y-1)*3+q.x-1,game.t-50,swings++%3));
    }
    game.tick(game.t+210);
    assert.ok(game.result);
    if(game.result.pick)picks++;
    game.tick(game.t+Math.ceil(game.result.duration*1000)+1);
    assert.equal(game.role,role);
    assert.equal(game.book.pitches,count-picks);
    if(count===93){
      saveGame(game,storage);
      const next=new Match(jamsil,game.t,3);
      assert.ok(resumeGame(next,game.t,storage));
      assert.deepEqual(next.s,game.s);
      assert.deepEqual(next.book,game.book);
      assert.equal(next.role,role);
      game=next;
    }
  }
  assert.ok(halves.size>=17);
  assert.equal(totals(game.book,1).p+totals(game.book,11).p,count-picks);
  for(const i of [0,1]){
    assert.equal(game.book.lines[i].reduce((a,b)=>a+b,0),game.s.score[i]);
    const arms=totals(game.book,slot(1-i,0));
    const lineup=Array.from({length:9},(_,j)=>totals(game.book,slot(i,j+1)));
    for(const key of ['h','hr','bb','k'])assert.equal(arms[key],lineup.reduce((n,b)=>n+b[key],0));
  }
  if(role===11)assert.equal(throws,game.book.players[11].p);
  if(role===2)assert.ok(swings>1);
  console.log('[PASS] Role',role,halves.size,'halves',count-picks,'pitches',throws,'deliveries',swings,'swings',game.s.score);
}
assert.ok(!resumeGame(new Match(jamsil,0,0),0,{getItem:()=>'{bad'}));

// Dead balls and the bench must not consume a turn twice or change the
// identity of a room participant. Check the same after a saved checkpoint.
{
  const m=new Match(jamsil,0,0);
  m.s={...loaded,balls:2,strikes:1};
  m.choose(2);
  m.book.players[2].ab=1;
  assert.ok(m.changePlayer(2));
  assert.equal(m.book.changes[0].reason,'pinchRun');
  assert.equal(m.book.changes[0].stats.ab,1);
  assert.equal(m.book.players[2].ab,0);
  assert.deepEqual(m.s.on,loaded.on);
  assert.ok(m.changePlayer(5)&&m.changePlayer(5));
  assert.equal(m.book.changes[0].reason,'pinchHit');
  assert.ok(!m.changePlayer(2));
  assert.ok(m.changePlayer(11)&&m.changePlayer(11)&&m.changePlayer(11));
  assert.ok(!m.changePlayer(11));
  saveGame(m,storage);
  const again=new Match(jamsil,0,1);
  assert.ok(resumeGame(again,2000,storage));
  assert.deepEqual(again.book,m.book);
  assert.equal(again.role,2);
  assert.ok(!again.changePlayer(5));
  m.choose(11);
  assert.ok(!m.pickoff(4,0)&&m.pickoff(3,0));
  assert.ok(!m.throw(13,0)&&!m.changePlayer(11));
  m.tick(m.t+200);
  assert.equal(m.result.pick,3);
  assert.deepEqual(m.result.s.next,m.s.next);
  assert.equal(m.result.s.balls,2);
  assert.equal(m.result.s.strikes,1);
  m.tick(m.t+6000);
  assert.equal(m.book.pitches,0);
  assert.equal(m.book.players[11].p,0);
  const pick=play({...sprint,outs:2,balls:3},jamsil,126,1,4,false,0,{lead:true,review:true});
  assert.equal(pick.kind,'picked');
  assert.equal(pick.s.half,1);
  assert.equal(pick.s.balls,0);
  assert.equal(pick.s.next[0],1);
  assert.equal(play(sprint,jamsil,126,1,4,false,0,{dive:-.12,review:true}).kind,'returnSafe');
  const wide=pitchCode(0,0,2);
  let seed=0;
  while(seed<500&&play(loaded,jamsil,wide,1,seed*719).kind!=='hbp')seed++;
  assert.ok(seed<500);
  const hbp=play(loaded,jamsil,wide,1,seed*719);
  assert.equal(hbp.runs,1);
  assert.deepEqual(hbp.s.on,[5,4,3]);
  assert.equal(play(loaded,jamsil,wide,47,seed*719).kind,'miss');
  const h=new Match(jamsil,0,0);
  h.s=loaded;h.pitch=wide;h.bat=1;h.seed=seed*719;
  h.tick(h.t+8000);
  assert.equal(h.book.players[5].ab,0);
  assert.equal(h.book.players[5].hbp,1);
  assert.equal(h.book.players[11].hbp,1);
  assert.equal(h.book.players[5].rbi,1);
  for(const [seed,fault] of [[19,'bobble'],[362,'throw']]){
    const game=new Match(jamsil,0,0);
    game.s=loaded;game.pitch=13;game.bat=24;game.seed=1234567*seed;
    game.tick(game.t+200);
    const p=game.result;
    assert.equal(p.kind,'error');
    assert.equal(p.fault,fault);
    game.tick(game.t+22000);
    assert.equal(game.book.players[fielder(loaded,p.error)].e,1);
    assert.equal(game.book.players[5].h,0);
    assert.equal(game.book.players[5].rbi,0);
  }
  console.log('[PASS] Substitutions, frozen lines, restart, pickoff, hit batter, fielding and throwing errors');
}

{
  function launch(role){
    const m=new Match(jamsil,0,0);
    m.s=sprint;m.choose(role);m.pitch=13;m.bat=24;m.seed=4*1234567;
    m.tick(m.t+50);
    return m;
  }
  const m=launch(11);
  const eye=picture(m,11).eye;
  assert.ok(!m.run(1)&&!m.sendTo(2)&&m.steer(0,.2)&&m.catchBall());
  m.tick(m.t+200);
  assert.notDeepEqual(picture(m,11).eye,eye);
  m.tick(m.t+490);
  assert.ok(m.holding&&!m.sendTo(0)&&m.sendTo(2)&&!m.sendTo(1));
  m.tick(m.t+520);
  assert.deepEqual(m.result.field.legs.map(l=>l.bag),[2,1]);
  assert.equal(m.result.kind,'doublePlay');
  const missed=launch(11);
  missed.steer(-1,0);
  missed.tick(missed.t+500);
  assert.equal(missed.result.kind,'error');
  assert.equal(missed.result.error,0);
  const run=launch(2);
  assert.ok(!run.steer(1,0)&&run.run(1));
  run.tick(run.t+900);
  const place=runner(run.result,1,run.time);
  assert.ok(distance(place,BAGS[1])>6);
  assert.ok(run.run(-1));
  run.tick(run.t+1200);
  assert.ok(distance(runner(run.result,1,run.time),BAGS[1])>distance(place,BAGS[1]),'a force cannot be ignored');
  const review=new Match(jamsil,0,0);
  review.s=sprint;review.choose(11);review.pitch=126;review.bat=1;review.seed=3;
  review.tick(review.t+1000);
  assert.ok(!review.challenge());
  // A teammate off the bases can still request a review at 8x.
  assert.ok(review.choose(4));
  assert.ok(review.canChallenge && review.hasControl);
  review.choose(2);
  assert.ok(review.challenge()&&!review.challenge());
  review.tick(review.t+2500);
  assert.ok(!review.replay.done);
  assert.equal(review.result.review,'reversed');
  assert.equal(review.shown,review.s);
  assert.equal(review.book.history.length,0);
  review.tick(review.t+8000);
  assert.equal(review.book.history.length,1);
  assert.equal(review.book.roster[0].used,1);
  assert.deepEqual(review.s.on,[2,0,0]);
  console.log('[PASS] First-person movement, catch, throw, force, missed ball and corrected pickoff on replay');
}

// Only an actual catch at the bag can start the second half of a relay.
{
  const game=()=>{const g=new Match(jamsil,0,0);g.s=sprint;g.pitch=13;g.bat=24;g.seed=4*1234567;g.tick(g.t+40);return g;};
  const m=game(),bad=game(),leg=m.result.field.legs[0];
  const role=fielder(sprint,leg.receiver);
  bad.choose(role);
  bad.steer(1,0);
  bad.tick(bad.t+1900);
  assert.equal(bad.result.error,leg.receiver);
  assert.equal(bad.result.fault,'relay');
  assert.equal(bad.result.s.outs,0);
  m.choose(role);
  m.tick(m.t+Math.round(leg.arrival*1000)-60);
  assert.ok(m.catchBall());
  m.tick(m.t+Math.round(leg.arrival*1000)+80);
  assert.ok(m.holding&&m.sendTo(1));
  m.tick(m.t+Math.round(leg.arrival*1000)+120);
  assert.equal(m.result.kind,'doublePlay');
  console.log('[PASS] Uncovered bag, receiving a relay in person, turn to first');
}
