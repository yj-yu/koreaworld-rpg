// Protect both original sign positions, the sloping forecourt, the
// bevelled curtain wall and the route from the lift to the roof garden.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {Vector3} from 'three';
import {heightAt} from '../scripts/bake-props.mjs';
import {decodeHLOD} from '../src/chunk-format.js';
import {signMount} from '../src/signs.js';
import {checkFittedTowers} from './helpers/fitted-towers.mjs';
import {checkRoofStairs} from './helpers/roof-stairs.mjs';

const id='lina-tower';
const site={
  tile:'0_-2',index:163,address:[187,-613],center:[173.9,-618.27],
  surveyHeight:104,hEst:1,podium:8.8,detail:true,inward:[0,-1],
  landing:[-13.8,0,104],floors:23,
};
const read=f=>readFileSync('public/'+f);
assert.equal(JSON.parse(read('i18n/en.json'))['라이나타워'],'LINA Tower');
assert.ok(gzipSync(read('models/heroes/'+id+'.glb')).length<196*1024);

// The skyline box follows the surveyed bounds, not the vertex mean.
// A second block at either point would draw through the fitted lobby.
const map=JSON.parse(read('chunks/manifest.json'));
assert.deepEqual(map.hlod.centres['0,-2#163'],site.center);
const sky=decodeHLOD(Uint8Array.from(read('chunks/hlod.bin')).buffer);
const signs=[
  ['시그나 코리아',2,16.9129,1.95,1,42.414,43.174],
  ['시그나타워',5,15.57075,1.25,7,40.668,41.168],
];
const up=new Vector3(0,1,0),down=new Vector3(0,-1,0);
await checkFittedTowers(new Map([[id,site]]),'0_-1',ctx=>{
  const {point,coll,roof,close,ray}=ctx;
  const [,,h,name,X,Z]=site.pin;
  assert.deepEqual([h,name,X,Z],[104,'라이나타워',192.186,-613.722]);
  const walk=heightAt(X,Z);
  close(walk,39.25112,.008);
  close(point(0,0).y,38.5,.008);
  const p=site.parcel;
  const mean=[0,1].map(a=>p.reduce((s,v,i)=>s+(i%2===a?v:0),0)*2/p.length);
  close(mean[0],166.8381);
  close(mean[1],-615.74762);
  const boxes=sky.filter(b=>[mean,site.center].some(([x,z])=>Math.hypot(b.cx-x,b.cz-z)<.6));
  assert.equal(boxes.length,1);
  const [box]=boxes;
  const cm=v=>Math.round(v*100);
  assert.deepEqual([box.cx,box.cz,box.w,box.d,box.h].map(cm),[17390,-61827,3792,4948,880]);
  assert.deepEqual([box.kind,box.yaw,box.r,box.g,box.b],[4,0,150,158,166]);

  for(const slots of [site.signs,site.brandedSigns]){
    assert.equal(slots.length,signs.length);
    for(const [label,edge,t,hw,floor,lo,hi] of signs){
      const slot=slots.find(v=>v[8]===label&&v[6]===floor);
      assert.ok(slot,label);
      const [f,u,w,,bottom,top,,category]=slot;
      assert.equal(category,5);
      assert.deepEqual(f[11].porch,[X,Z,3.2]);
      close(f[0],p[edge*2]);
      close(f[1],p[edge*2+1]);
      close(u,t);
      close(w,hw);
      close(bottom,lo,.008);
      close(top,hi,.008);
      close(signMount(slot),.14);
      const x=f[0]+u*f[8]+1.4*f[6],z=f[1]+u*f[9]+1.4*f[7];
      assert.ok(!coll.push({x,z},.35,heightAt(x,z)+.5),label);
    }
  }

  // Two pairs of glass doors share the covered approach. The revolving
  // door has its own pivot, wings, curved outer glazing and metal head.
  const dir=point(0,-1).sub(point(0,0)).normalize();
  const side=new Vector3(dir.z,0,-dir.x);
  const at=(a,d,y)=>new Vector3(X,walk+y,Z).addScaledVector(side,a).addScaledVector(dir,d);
  function depth(t,y,value){
    const b=at(t,-1,y);
    close(2.2-ray(b,dir).distanceTo(b),value,.016);
  }
  // Adjacent panels of the revolving drum share the central edge.
  // The underside must cover the shaft below the canopy.
  depth(-2.578,2.57,1.302);
  close(ray(at(-2.424,.568,1.61),up).y,walk+2.314,.014);
  depth(-2.578,1.46,.517);
  for(const s of [-1,1]){
    depth(-2.578+s*.45,1.46,1.218);
    depth(-2.578+s*.64,1.46,1.04);
    depth(-2.578+s*.18,2.57,1.277);
    for(const t of [0,2.32]){
      const a=t+s*.64;
      depth(a,1.5,.291);
      depth(t+s*.196,1.5,.427);
      close(ray(at(a,-1,2),up).y,walk+3.992,.015);
      for(let j=-17;j<=4;j++){
        const b=at(a,j*.125,.76),y=heightAt(b.x,b.z);
        assert.ok(!coll.push(b,.35,y+.5),'blocked forecourt');
        const rise=ray(b,down).y-y;
        assert.ok(rise>.01&&rise<.06,'paving above grade '+rise);
      }
      const rise=d=>{
        const p=at(a,d,.76);
        return ray(p,down).y-heightAt(p.x,p.z);
      };
      close(rise(.75),.039,.013);
      close(rise(.552),rise(.534),.01);
      close(rise(-2.27),.011,.008);
      const step=at(a,.75,.76);
      assert.ok(coll.push(step,.35,step.y),'missing door collision');
    }
  }

  // The illuminated reveal sits behind each pair of projecting fins.
  // On the chamfer, glass runs directly between two unpaired uprights.
  for(const y of [29.6,73.7]){
    for(const [x,z] of [[-14.8,16.066],[-14.52,15.862],[-14.25,16.066],
      [0,15.62],[9.36,16.066],[9.633,15.862],[9.9,16.066]]){
      const a=point(x,24,y);
      close(24-ray(a,dir).distanceTo(a),z,.014);
    }
    for(const x of [17.2,18.73]){
      const z=31.29-x,a=point(x+2,z+2,y),b=point(x,z,y);
      close(ray(a,b.clone().sub(a).normalize()).distanceTo(b),0,.014);
    }
  }

  const deck=99.1;
  checkRoofStairs(ctx,[-8.2,0],[1,0],deck);
  roof(13,9,deck+3.44);
  for(const x of [10.88,15.24])roof(x,-9.2,deck+1.43);
  for(const s of [-1,1]){
    roof(-1.83,s*7.49,deck+2.84);
    const path=[[3.62,0],[5.5,0],[5.5,4.26],[14.33,4.26],[5.5,4.26],
      [-6.8,4.26],[-6.8,10.45],[-18.72,10.45]];
    for(let i=1;i<path.length;i++){
      const [a,b]=path[i-1],[x,z]=path[i],n=Math.ceil(Math.hypot(x-a,z-b)/.28);
      for(let j=0;j<=n;j++){
        const p=point(a+(x-a)*j/n,s*(b+(z-b)*j/n),deck);
        close(coll.roofAt(p.x,p.z,Infinity),p.y);
        assert.ok(!coll.push(p,.35,p.y+.5),'blocked roof walk');
      }
      roof(x,s*z,deck);
    }
  }
});
