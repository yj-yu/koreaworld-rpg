// Check two separately accessible wings on one footprint, plus 32 and
// 36 on 63-ro. Use the real chunk worker, collision test and lift probes.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {Vector3} from 'three';
import {roofStop} from '../public/interact/city-interact.js';
import {heightAt} from '../scripts/bake-props.mjs';
import {checkFittedTowers} from './helpers/fitted-towers.mjs';

const base='여의도금호리첸시아';
const map=JSON.parse(readFileSync('public/chunks/manifest.json'));
const twins=map.namedBuildings.filter(row=>row[3].startsWith(base));
assert.equal(twins.length,2);
const sw=twins.find(row=>row[3]===base+' 남서관');
assert.deepEqual(sw.slice(0,3),[-3415,5339,146]);
assert.deepEqual(map.namedBuildings.find(row=>row[0]===-3361&&row[1]===5198).slice(0,4),
  [-3361,5198,250,'63한화생명빌딩']);
const sites=new Map([
  ['yeouido-richensia',{
    index:13,center:[-3385.643,5314.3],address:[-3361,5292],pinName:base+' 북동관',
    landing:[81.1321,5.46385,152],inward:[-.782,.623],floors:40,
  }],
  ['yeouido-river-tower',{
    index:11,center:[-3476.375,5220.05],address:[-3476,5220],
    landing:[-.65,10.36,129.5],inward:[-.001,1],floors:37,
  }],
  ['yeouido-combi',{
    index:8,center:[-3446.863,5282.237],address:[-3447,5282],
    landing:[4.7,-.05,88.2],inward:[1,.004],floors:24,
  }],
]);
for(const [id,site] of sites){
  site.tile='-7_10';
  site.detail=true;
  assert.ok(gzipSync(readFileSync('public/models/heroes/'+id+'.glb')).length<196*1024);
}

await checkFittedTowers(sites,'-4_5',({site,roof,point,coll,close,ray,checkProbes})=>{
  function threshold(pin,inward){
    const [,,,,x,z]=pin;
    const normal=point(...inward).sub(point(0,0)).normalize();
    const walk=heightAt(x,z);
    const at=(shift,forward=0)=>new Vector3(x+normal.z*shift,walk,z-normal.x*shift)
      .addScaledVector(normal,forward);
    const depth=(a,h)=>{
      const p=at(a,-2).setY(h);
      return 4.49-ray(p,normal).distanceTo(p);
    };
    const underside=ray(at(0).setY(walk+2.68),new Vector3(0,1,0)).y-walk;
    if(site.index===13){
      close(underside,3.664,.02);
      close(depth(1,walk+4.213),3.124,.021);
      // The number plates are on opposing uphill jambs. The liner
      // behind the edge of each plate must sit clear of its lettering.
      const d=pin===sw?2.82:-2.87;
      const p=at(d,2.49-.512);
      const y=heightAt(p.x,p.z)+1.531;
      for(const a of [-.485,.485])close(depth(d+a,y),.617,.02);
    }else if(site.index===11){
      close(underside,3.82,.025);
      close(depth(-4.63,walk+4.212),3.491,.021);
    }else{
      close(underside,3.842,.023);
      close(depth(4.11,walk+4.211),2.912,.018);
      assert.ok(depth(-4.11,walk+4.211)<.64);
    }
    // At the southwest entrance the paving at the search pin is over
    // 15 cm higher than the door. Check the actual lip at four leaves.
    for(const d of [-2,-.46,.46,2]){
      const p=new Vector3(x-normal.z*d,0,z+normal.x*d).addScaledVector(normal,2.059);
      const y=heightAt(p.x,p.z);
      close(ray(p.setY(y+.59),new Vector3(0,-1,0)).y,y+.074,.025);
      for(let j=-16;j<=4;j++){
        const q=at(d,j*.25);
        assert.ok(!coll.push(q,.35,heightAt(q.x,q.z)+.59));
      }
    }
  }
  threshold(site.pin,site.inward);
  const distance=(a,b)=>ray(a,b.sub(a).normalize()).distanceTo(a);
  if(site.index===11){
    // The blue curtain stands in front of both the new centre light
    // and the limestone pier at the edge of the next broad opening.
    const probe=(y,x=0)=>distance(point(x,-26,y),point(x,-25,y));
    close(probe(11.72)-probe(16.23),.266,.033);
    close(probe(11.72,-2.81)-probe(16.23,-2.81),.266,.012);
    // Check the plain ends of the residential slab and the deeper
    // stone bands of the five setback floors on the river side.
    const floor=(121.38-20.9)/31;
    for(const s of [-1,1]){
      const z=s<0?15.26:4.63,y=20.9+11.5*floor;
      close(distance(point(30*s,z,y),point(29*s,z,y)),s<0?3.94:4.94,.012);
    }
    const rear=y=>distance(point(2.56,24,y),point(2.56,23,y));
    for(let i=1;i<=4;i++){
      const y=121.38-i*floor;
      close(rear(y+.97)-rear(y-.48),.376,.012);
    }
    // Street terrace, back of the high slab, air handlers and open frame.
    roof(0,-10.18,20.9);
    roof(-21.8,-15.4,22.364);
    roof(8.7,1.61,121.38);
    roof(14.76,9.82,128.46);
    return;
  }
  if(site.index===8){
    // Keep five shop fronts. Give each of the two projecting signs a
    // separate support beside its own shop, below the 7.11 m joint.
    const fronts=site.signs.filter(it=>it[6]===1);
    const blades=site.signs.filter(it=>it[6]===5);
    assert.equal(fronts.length,5);
    assert.deepEqual(blades.map(it=>it[8]).sort(),['더마블링','유식당']);
    for(const [f,t,,,lo,hi,,,label] of blades){
      const shop=fronts.find(it=>it[0]===f && it[8]===label);
      assert.ok(shop,label);
      close(t-shop[1]-shop[2],.5);
      close(f[19],.02);
      close(f[5]+f[21],point(0,0,7.11).y);
      assert.ok(hi+.5<=f[5]+f[21]);
      const x=f[0]+t*f[8],z=f[1]+t*f[9];
      assert.ok(lo-heightAt(x,z)>4.37);
      const dir=new Vector3(-f[6],0,-f[7]);
      for(const y of [lo,hi,hi+.5]){
        const eye=new Vector3(x,y,z).addScaledVector(dir,-.76);
        const depth=.76-ray(eye,dir).distanceTo(eye);
        assert.ok(depth>.03 && depth<.135,label+' has no backing or crosses the trim');
      }
    }
    // Distinguish the two cooling units and the open gap between them.
    for(const x of [-3.77,10.96])roof(x,12.65,84.8);
    roof(3.1,12.65,82.88);
    roof(28.1,0,85.5);
    // The broad end fins now coincide with the curtain wall joints.
    // The ventilated face of the pad sits outside its solid base.
    close(distance(point(-.715,-20,29.5),point(-.715,-19,29.5)),2.49,.012);
    close(distance(point(13,-4,83.94),point(12,-4,83.94)),1.878,.012);
    return;
  }
  // Sample each reflected plan in the wing's own frame. The paired
  // bays, projecting bands and crown must survive both near ranges.
  for(const s of [-1,1]){
    const h=s>0?152:146,ledge=h-15.43;
    const a=37.4*Math.PI/180,c=Math.cos(a),t=Math.sin(a);
    function wing(u,v,y){
      const x=-6.5+u*c-v*t;
      return point(s>0?79.4-x:x,11.7+u*t+v*c,y);
    }
    const facade=(u,y)=>distance(wing(u,4,y),wing(u,3,y));
    for(let i=3;i<29;i+=3){
      const y=27.2+i*(ledge-27.2)/29;
      const glass=facade(1.77,y+.93);
      close(glass-facade(1.77,y-.56),.21,.012);
      close(glass-facade(-.075,y+.93),.36,.012);
    }
    close(facade(.74,ledge+4.9)-facade(.74,ledge+2.61),.476,.012);
    const below=wing(5.8,-7.85,h-3.7);
    close(ray(below,new Vector3(0,1,0)).y,wing(0,0,h-.83).y,.018);
  }
  const stop=point(-1.7321,5.46385,146);
  threshold(sw,[.802,.598]);
  for(const x of [-4,0,4])for(const z of [-4,0,4])roof(-1.7321+x,5.46385+z,146);
  for(let x=28;x<52;x+=.5)roof(x,7.82,27.2);
  const [,,,,X,Z]=sw;
  const dir=point(.802,.598).sub(point(0,0)).normalize();
  for(const shift of [-1.18,0,1.18]){
    const p=new Vector3(X-dir.z*shift,heightAt(X,Z)+1.55,Z+dir.x*shift);
    const ride=roofStop(coll,p.x,p.z,p.y);
    assert.equal(ride?.n,40);
    close(ride.x,stop.x);
    close(ride.z,stop.z);
    close(ride.top,stop.y);
    checkProbes(coll,p,dir,ride);
    close(ray(p.clone().setY(heightAt(X,Z)+5.07),new Vector3(0,-1,0)).y,heightAt(X,Z)+4.27,.08);
    for(let s=-16;s<=4;s++)assert.ok(!coll.push(p.clone().addScaledVector(dir,s/4),.35,p.y));
    const pane=ray(p,dir);
    assert.ok(coll.push(pane.clone().addScaledVector(dir,-.05),.35,p.y));
  }
});
console.log('[PASS] Yeouido, separate twin lobbies, river terrace and Combi roof');
