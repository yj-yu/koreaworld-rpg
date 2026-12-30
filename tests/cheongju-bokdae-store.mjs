import assert from 'node:assert/strict';
import {checkHighrise} from './helpers/regional-highrise.mjs';
import {readFileSync} from 'node:fs';

const asset=JSON.parse(readFileSync('contributions/assets/cheongju-bokdae-store.json'));
const world=JSON.parse(readFileSync('public/data/world-static.json'));
const en=JSON.parse(readFileSync('public/i18n/en.json'));
const site=world.heroLandmarks.find(h=>h.id===asset.id);
assert.equal(site.name,'현대백화점 충청점');
assert.equal(en[site.name],'Hyundai Department Store Chungcheong');
assert.equal(asset.name,'Department store in Bokdae-dong, Cheongju (청주 복대동 백화점)');

await checkHighrise({
  id:'cheongju-bokdae-store',x:39588,z:102265,axis:[135.4,3.4],
  dem:59,top:46.28,replaced:[[39587,102266]],
  inspect(m){
    assert.ok(m.walkSlope);
    assert.deepEqual(m.plat.map(p=>p.slope[0]).sort((a,b)=>a-b),[15.72,34.46]);
    assert.equal(m.coll.filter(p=>p.h===35.57).length,10);
  },
  walk(blocked){
    assert.ok(!blocked(-3,-69,-1.02)&&blocked(-3,-64,-1.02),'lower north door');
    assert.ok(!blocked(10,69,4.01)&&blocked(10,66,4.01),'south entrance on higher ground');
    assert.ok(blocked(29.75,67.92,11.33)&&!blocked(29.75,67.92,8.52),'U-Plex 2F');
    assert.ok(!blocked(42,-25,1)&&blocked(39,-25,1),'east street');
    assert.ok(!blocked(-43,27,2)&&blocked(-38,27,2),'west pavement');
    assert.ok(!blocked(-11,17,16.58)&&blocked(0,17,16.58),'skylight curb');
    assert.ok(!blocked(0,-49,35.16)&&blocked(7.2,-57.88,35.16),'cafe passage');
  },
  visit({raycast,platformAt,blocked}){
    const near=(a,b,what)=>assert.ok(Math.abs(a-b)<.08,what+' actual '+a+' vs '+b);
    const surface=(a,d)=>60-raycast(a,d,60);
    for(let i=0;i<53;i++){
      const d=7+i;
      near(platformAt(-12,d,15.72),15.72,'third floor');
      near(surface(-12,d),15.72,'stone paving');
      assert.ok(!blocked(-12,d,16.28));
      assert.equal(platformAt(-12,d,2.48),-Infinity);
    }
    for(let i=-27;i<=27;i++){
      const d=-48.25+2.04*Math.sin(i*.24);
      near(platformAt(i,d,34.46),34.46,'sky garden');
      near(surface(i,d),34.46,'stepping path');
      assert.ok(!blocked(i,d,35.26));
    }
    for(let i=0;i<3;i++)for(let j=0;j<2;j++){
      const h=surface(-1.58+i*7.72,14.46+j*8.1);
      assert.ok(h>20.78&&h<21.08,'one apex per bay, got '+h);
    }
    near(surface(7.2,-57.88),37.4,'cafe umbrella');
    near(surface(0,-36.93),43.32,'cultural hall parapet');
    near(raycast(14,-69,-1.31,[0,1,0]),4.05,'north canopy underside');
    near(raycast(10,70,3.51,[0,1,0]),4.29,'south canopy underside');
    near(surface(29.75,67.94),14.68,'upper edge of the landing');
    near(raycast(29.75,67.94,4.23,[0,1,0]),3.83,'street canopy');
    near(raycast(29.75,67.94,8.87,[0,1,0]),.57,'2F sill above canopy');
    const glass=raycast(-6,-78,31.03,[0,0,1]);
    const sill=raycast(-6,-78,28.9,[0,0,1]);
    assert.ok(glass>sill+.41,'recessed sixth floor');
  },
});
console.log('[PASS] Cheongju store slopes, two walkable gardens, six skylights and dining windows');
