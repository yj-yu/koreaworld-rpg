import assert from 'node:assert/strict';
import {checkHighrise} from './helpers/regional-highrise.mjs';
import {readFileSync} from 'node:fs';

const asset=JSON.parse(readFileSync('contributions/assets/cheongju-biha-outlet.json'));
const world=JSON.parse(readFileSync('public/data/world-static.json'));
const en=JSON.parse(readFileSync('public/i18n/en.json'));
const site=world.heroLandmarks.find(h=>h.id===asset.id);
assert.equal(site.name,'롯데아울렛 청주점');
assert.equal(en[site.name],'Lotte Outlet Cheongju');
assert.equal(asset.name,'Retail centre in Biha-dong, Cheongju (청주 비하동 복합쇼핑몰)');

const height=(a,d)=>.1062+.005285*a+.037477*d;
await checkHighrise({
  id:'cheongju-biha-outlet',x:39141,z:102232,axis:[146.6,7.4],
  dem:56.19,top:35.3,replaced:[[39141,102232]],
  inspect(m,far){
    assert.ok(m.walkSlope);
    assert.equal(m.plat.filter(p=>p.slope.length===5).length,3);
    assert.equal(m.plat.filter(p=>p.slope[0]===16.46).length,2);
    assert.equal(m.coll.filter(p=>Math.abs(p.h-18.55)<.001&&p.low===16.46).length,4);
    assert.equal(m.coll.filter(p=>p.h===18.57).length,6);
    assert.equal(far.filter(p=>p[5]===.22&&p[4]===46).length,1);
  },
  walk(blocked){
    assert.ok(blocked(53.31,-7.23,.05)&&!blocked(54.71,-7.23,.08),'drum threshold');
    assert.ok(blocked(44.35,-41.7,-1.23)&&!blocked(45.86,-41.7,-1.23),'lower east gate');
    assert.ok(blocked(44.35,30.16,1.48)&&!blocked(45.86,30.16,1.48),'upper east gate');
    assert.ok(blocked(-33.23,1.47,.05)&&!blocked(-35,1.47,.05),'loading recess');
    assert.ok(blocked(-44.34,55.36,2)&&!blocked(-46.06,55.36,2),'southwest gate');
    assert.ok(!blocked(60,28,1.54)&&blocked(60,28,6.91),'shelter clear below');
    assert.ok(blocked(-16.9,-48.92,17.42)&&!blocked(-10.35,-48.92,17.42),'vent aisle');
    assert.ok(blocked(13,2,17.2)&&!blocked(35.5,25,17.2),'skylight and garden');
    for(const d of [-56.8,-33.9]){
      for(const s of [-1,1]){
        assert.ok(blocked(15.2+s*20,d,16.74),'goal on the goal line');
        assert.ok(!blocked(15.2+s*18.76,d,16.74),'goal area');
        assert.ok(blocked(15.2,d+s*11.45,16.74),'fence');
        assert.ok(!blocked(-7.8,d+s*8.19,16.74),'side gate');
      }
      assert.ok(!blocked(15.2,d,16.74),'centre spot');
    }
  },
  visit({raycast,platformAt,blocked}){
    const near=(a,b,why)=>assert.ok(Math.abs(a-b)<.071,why+' measured '+a+' expected '+b);
    const surface=(a,d)=>50-raycast(a,d,50);
    near(surface(39,70),35.3,'top of the light box');
    near(surface(43.3,-7.23),27.6,'rib of the circular stair');
    near(surface(10,48),26.78,'roof of the cinema');
    near(surface(19,6),18.83,'glass ridge');
    near(surface(-16.91+1.71,-48.92),18.565,'fan spindle');
    near(surface(59,28),7.11,'east shelter');
    near(raycast(58,-7.23,2,[-1,0,0]),4.04,'curved entrance');
    near(raycast(60,-7.23,5.67,[-1,0,0]),2.02,'edge of the canopy');
    for(const d of [-56.8,-33.9]){
      for(const a of [-3,15.2,32]){
        near(platformAt(a,d,16.52),16.46,'turf');
        near(surface(a,d),16.46,'inlaid lines');
      }
      near(surface(35.2,d),18.56,'crossbar');
    }
    // Check both door approaches, including the transition into the recess.
    for(const [a,first,last] of [[60.08,-69,70],[-52.9,-65,66]]){
      for(let d=first;d<=last;d+=.5){
        const y=height(a,d);
        near(platformAt(a,d,y+.05),y,'walk');
        near(y+.56-raycast(a,d,y+.56),y,'paving');
        assert.ok(!blocked(a,d,y+.03),'passage along the guide');
      }
    }
    for(let a=-58;a< -35;a+=.25){
      const y=height(a,1.47);
      near(platformAt(a,1.47,y+.05),y,'west gate');
      assert.ok(!blocked(a,1.47,y+.03));
    }
  },
});
console.log('[PASS] Biha store, theatre, glass drum, futsal courts, plant and sloping door approaches');
