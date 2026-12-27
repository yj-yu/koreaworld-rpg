import assert from 'node:assert/strict';
import {checkHighrise} from './helpers/regional-highrise.mjs';

const axis=[80,-56],bridge={low:14.57,h:19.57};
await checkHighrise({
  id:'busan-centum-department',x:189845,z:266031,top:97,dem:4.59,axis,bridge,
  neighbours:['busan-centum-mall'],
  replaced:[[189774,265973],[189874,266027]],
  inspect(m){
    const span=m.coll.find(c=>c.low===bridge.low);
    assert.equal(span.pts.length,4);
    assert.equal(+(4.59+span.low-6.16).toFixed(2),13);
    assert.equal(+(4.59+span.h-6.16).toFixed(2),18);
  },
  walk(blocked){
    assert.ok(blocked(24,46,1)&&!blocked(24,52,1),'main entry');
    for(let a=-50;a<=15;a++){
      for(const h of [1,6,12])assert.ok(!blocked(a,-90,h),'under the gallery');
    }
    for(let d=-116;d<-62;d+=2)assert.ok(blocked(-24,d,17),'in the gallery');
    assert.ok(!blocked(-24,-89,21),'above the gallery');
    for(let d=-66;d<=-51;d+=.2)assert.ok(blocked(-24,d,17),'store landing');
    assert.ok(!blocked(143,5,1),'other department store');
  },
  visit({raycast,blocked}){
    const roofs=[14,32,47].map(d=>55-raycast(-41,d,55));
    assert.ok(roofs[0]>roofs[1]+2&&roofs[1]>roofs[2]+2);
    const low=raycast(-24,-90,0,[0,1,0]),high=24-raycast(-24,-90,24);
    assert.ok(Math.abs(low-bridge.low)<.11&&Math.abs(high-bridge.h)<.03,'road clearance');
    assert.ok(blocked(-6,-10,50)&&!blocked(-6,-10,53),'oval skylight');
    assert.ok(Math.abs(60-raycast(-6,-10,60)-51.63)<.05,'skylight cap');
    assert.ok(blocked(65,4,96.81)&&!blocked(65,4,98),'roof screen');
    const canopy=raycast(24,61,4.31,[0,0,-1]);
    const door=raycast(24,61,1,[0,0,-1]);
    assert.ok(door-canopy>2.5&&door-canopy<3.8);
  },
});

// Same axes as the store. Convert the north building's position so probes
// follow a common coordinate grid right through the gallery.
const norm=Math.hypot(...axis);
const local=(a,d)=>[a+(104*80-128*56)/norm,d+(128*80+104*56)/norm];
await checkHighrise({
  id:'busan-centum-mall',x:189741,z:265903,top:43,dem:9.52,axis,
  neighbours:['busan-centum-department'],
  replaced:[[189733,265899]],
  inspect(m){
    assert.equal(m.coll[0].pts.length,34);
    assert.deepEqual(m.coll.slice(0,3).map(c=>c.h),[13.26,19.85,35.68]);
  },
  walk(blocked){
    assert.ok(!blocked(...local(-66,-142),1)&&blocked(...local(-57,-147),1),'curved approach');
    assert.ok(blocked(...local(-24,-122),2)&&!blocked(...local(-24,-116),2),'ground-floor approach');
    for(let d=-125;d<-112;d+=.2)assert.ok(blocked(...local(-24,d),12),'gallery landing');
    assert.ok(blocked(...local(-38,-183),39),'garden pavilion');
    assert.ok(!blocked(...local(0,-138),39),'open roof garden');
  },
  visit({raycast}){
    const roof=50-raycast(...local(-25,-181),50);
    assert.ok(Math.abs(roof-42.83)<.03);
    assert.ok(Math.abs(50-raycast(...local(-26,-138),50)-35.68)<.04);
    const heights=[-136,-138,-140,-142,-144].map(d=>40-raycast(...local(-50,d),40));
    assert.deepEqual(heights.map(y=>+y.toFixed(2)),[13.26,13.26,19.85,19.85,19.85]);
  },
});
console.log('[PASS] Centum City, two buildings, gallery road clearance, three arches and roof garden');
