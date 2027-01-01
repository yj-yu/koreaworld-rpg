import assert from 'node:assert/strict';
import { citizenMemory } from '../../public/npc/citizen-memory.js';
import { atCorner, nextCorner, entryCorner, waterHint, nextWaterway, destinations, selectedStop, outingReplies, outingTurn } from '../../public/npc/outing.js';

export function checkWaterway(citizens,pins,meta,ui,en) {
  const bridge = meta.find(p => p.id === 'mojeongyo');
  assert.ok(bridge?.inline);
  const guides = citizens.filter(n => ['덕수궁 대한문','광화문, 경복궁'].includes(n.anchors.leisure.label));
  assert.equal(guides.length,3);
  const game = globalThis.__game, old = game.landmarks;
  const ordinary = citizens.map(n => destinations(n,pins));
  try {
    game.landmarks = {get:id => id === bridge.id && bridge};
    for (const [i,n] of citizens.entries()) {
      const r = destinations(n,pins);
      for (const kind of ['first','walk','street']) assert.deepEqual(r[kind],ordinary[i][kind]);
      if (!guides.includes(n)) continue;
      assert.equal(ordinary[i].water,undefined);
      assert.equal(r.water.length,2);
      const other = citizens.find(p => p !== n && p.displayName === n.displayName) || guides.find(p => p !== n);
      let journal = citizenMemory(), time = 2000;
      const reload = () => { journal = citizenMemory(JSON.parse(JSON.stringify(journal.snapshot()))); };
      const history = () => journal.recall(n.uuid)?.outing;
      const event = {id:n.uuid,type:'outing',origin:r.first.key};
      const apply = a => journal.apply({...event,at:++time,...a});
      const turn = t => outingTurn(t,t === ui.gr,r,history(),ui.rd.sAsk);
      const arrive = p => apply({action:'arrive',kind:p.kind,pin:p.key,place:p.label});
      const suggestion = pos => nextWaterway(r,history(),pos);
      const below = {x:114.638,y:35.4,z:-299.018};
      const deck = {...below,y:40.282}, south = {x:135,y:35.4,z:-284};
      const square = {x:0,y:39.83,z:-300}, street = {x:135,y:39.9,z:-304.8};
      assert.ok(arrive(r.first).first);
      assert.equal(arrive(r.walk).first,false);
      apply(turn('산책이 좋았어요'));
      assert.equal(suggestion(),undefined);
      apply(turn('거리 구경할래요'));
      assert.equal(arrive(r.street).first,false);
      assert.equal(suggestion(),undefined);
      const like = turn('거리가 좋았어요');
      assert.ok(en[like.line]);
      apply(like);
      time+=86400000;
      reload();
      assert.equal(nextWaterway(ordinary[i],history()),undefined);
      assert.equal(nextWaterway(r,{...history(),street:r.street.key+1}),undefined);
      assert.equal(nextWaterway(r,{...history(),detour:{ref:1}}),undefined);
      assert.equal(selectedStop(r,history()),r.street);
      assert.ok(outingReplies(r,history()).includes('산책할래요'));
      const [out,back] = r.water;
      assert.equal(suggestion(south),out,'a new guide can still suggest the square');
      assert.equal(entryCorner(out.via,square),0);
      for (const stop of r.water) {
        assert.equal(suggestion(),stop);
        const activity = turn(stop.ask);
        assert.ok(en[stop.ask] && en[activity.line]);
        for (const bad of [{id:other.uuid},{ref:0},{pin:r.street.key},{start:r.walk.key}])
          assert.equal(apply({...activity,...bad}),null);
        assert.equal(apply(activity).next,'detour');
        assert.equal(apply(activity),null);
        reload();
        assert.equal(selectedStop(r,history()),stop);
        assert.equal(suggestion(),undefined,'do not offer the return before arrival');
        assert.equal(journal.recall(other.uuid),undefined);
        const ride = {via:stop.via};
        let length = Infinity;
        for (const [j,g] of stop.via.entries()) {
          assert.ok(nextCorner(ride,j));
          assert.equal(ride.gate,g);
          assert.ok(ride.left < length);
          length=ride.left;
          assert.ok(atCorner(0,{y:g[2]},g));
          assert.equal(atCorner(0,{y:35.1},g),false,'stay on the pavement');
          assert.equal(atCorner(g[3]+.1,{y:g[2]},g),false);
          if (g[3] < .6) {
            const b = ride.via[j+1], angle = Math.atan2(b[0]-g[0],b[1]-g[1]);
            const p = {x:g[0]+.65*Math.sin(angle),z:g[1]+.65*Math.cos(angle),y:g[2]};
            assert.ok(atCorner(.65,p,g,ride),'already going around the turn');
            assert.equal(atCorner(.65,{...p,y:35},g,ride),false);
          }
          assert.equal(atCorner(0,{y:g[2]<36 ? 40 : 35.3},g),false,'keep the road and river apart');
        }
        assert.equal(length,0);
        assert.equal(nextCorner(ride,stop.via.length),false);
        assert.equal(arrive(stop).first,false);
        const notice = turn(ui.gr);
        assert.ok(en[notice.line]);
        assert.equal(apply(notice).next,'detour');
        reload();
        assert.equal(history().streetEnd,stop.key);
        assert.equal(history().favorite,'street');
        assert.equal(history().walk,r.walk.key);
        assert.equal(history().street,r.street.key);
        if (stop === out) {
          time+=86400000;
          reload();
          const saved = JSON.stringify(history());
          const ask = (path,pos) => outingTurn(path.ask,false,r,history(),ui.rd.sAsk,false,pos);
          assert.equal(suggestion(below),back);
          assert.equal(ask(back,below).pin,back.key);
          for (const p of [square,south,deck,street,{...below,y:35.1}]) {
            assert.equal(suggestion(p),out);
            assert.equal(ask(back,p)?.action,undefined,'typing the stale button cannot reverse the walk');
            const reply = ask(out,p);
            assert.match(reply.line,/모전교 아치.*북쪽 계단/);
            assert.ok(en[reply.line]);
            assert.equal(reply.action,undefined,'the original walk is still selected');
          }
          assert.equal(JSON.stringify(history()),saved);
          assert.equal(journal.recall(other.uuid),undefined);
          assert.ok(en[waterHint(deck)] && en[waterHint(south)]);
          assert.equal(waterHint(below),undefined);
          assert.equal(entryCorner(out.via,south),0);
          for (const x of [102,127]) {
            const side = {...deck,x};
            assert.equal(waterHint(side),waterHint(deck),'include both outer pavements');
            assert.equal(entryCorner(out.via,side),3);
          }
          const lip = {x:132,y:35.268,z:-294.934};
          assert.equal(suggestion(lip),back,'northern projecting lower step');
          assert.equal(suggestion({...lip,y:35.1}),out,'stream level below the step');
          assert.equal(waterHint({...south,x:162}),waterHint(south));
          for (const p of [street,deck])
            assert.deepEqual(out.via[entryCorner(out.via,p)],out.via[3]);
          const stairs = {x:73.1,y:37.75,z:-302.4};
          assert.equal(entryCorner(out.via,stairs),5);
          assert.equal(entryCorner(back.via,stairs),5);
          for (const path of r.water) {
            for (let i=0;i<path.via.length-1;i++) {
              const a=path.via[i], b=path.via[i+1];
              if (a[2] >= 36 || b[2] >= 36 || Math.abs(a[0]-b[0]) < 2) continue;
              for (const t of [.1,.5,.9]) {
                const p={x:a[0]+t*(b[0]-a[0]),z:a[1]+t*(b[1]-a[1]),y:a[2]+t*(b[2]-a[2])};
                assert.equal(entryCorner(path.via,p),i+1,'no backtracking on the north bank');
                assert.equal(suggestion(p),back);
                assert.equal(suggestion({...p,y:40}),out);
              }
            }
          }
        }
      }
      assert.deepEqual(r.water[0].via,r.water[1].via.slice().reverse());
      assert.equal(suggestion(),r.water[0]);
      const again = outingTurn(out.ask,false,r,history(),ui.rd.sAsk,false,square);
      assert.match(again.line,/모전교 아치/,'remember the arch after a full round trip');
      assert.equal(again.pin,out.key);
      apply(turn('산책할래요'));
      assert.equal(selectedStop(r,history()),r.walk);
      assert.equal(suggestion(),undefined);
      assert.ok(!outingReplies(r,history()).includes('친구가 알려 준 곳으로'));
    }
  } finally {
    if (old === undefined) delete game.landmarks;
    else game.landmarks = old;
  }
}
