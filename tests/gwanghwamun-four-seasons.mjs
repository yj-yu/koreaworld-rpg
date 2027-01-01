// node tests/gwanghwamun-four-seasons.mjs
import assert from 'node:assert/strict';
import {checkRoofStairs} from './helpers/roof-stairs.mjs';
import {readFileSync} from 'node:fs';
import {Vector3} from 'three';
import {decodeChunk} from '../src/chunk-format.js';
import {pointInPoly,segProj} from '../src/streamer.js';
import {heightAt} from '../scripts/bake-props.mjs';
import {checkFittedTowers} from './helpers/fitted-towers.mjs';

const id='four-seasons-seoul';
const site={
  tile:'-1_-1',index:176,center:[-227.75714,-455.4],address:[-231,-462],
  surveyHeight:101,podium:10.8,hEst:1,canopyHeight:5.017,
  landing:[6.2,5.4,100.9],floors:25,inward:[-.1,-16.4],detail:true,
};

// The original north-west corner extended across the 6.1 m service
// lane and its two approaches. Sample the bend at its full width,
// plus a margin for the base cladding and the street furniture.
const {buildings,roads}=decodeChunk(readFileSync('public/chunks/c_-1_-1.bin'));
const {pts:lot}=buildings[site.index];
let lanes=0;
for(const {pts,w} of roads){
  let onBend=false;
  for(let i=2;i<pts.length;i+=2){
    const a=pts[i-2],b=pts[i-1],dx=pts[i]-a,dz=pts[i+1]-b;
    const n=Math.ceil(Math.hypot(dx,dz)*10);
    if(!n)continue;
    for(let j=0;j<=n;j++){
      const x=a+dx*j/n,z=b+dz*j/n;
      if(x<-265 || x>-256 || z<-485 || z>-471)continue;
      onBend=true;
      assert.ok(!pointInPoly(x,z,lot),'hotel across the service lane');
      for(let u=0,v=lot.length-2;u<lot.length;v=u,u+=2){
        const d2=segProj(x,z,lot[u],lot[u+1],lot[v],lot[v+1])[3];
        assert.ok(d2>(w*.5+1)**2,'street clearance at '+x+', '+z);
      }
    }
  }
  if(onBend)lanes++;
}
assert.ok(lanes>=3,'check the turn and both approaches');

function inspect(ctx){
  const {site,point,coll,roof,close,ray}=ctx;
  checkRoofStairs(ctx,[6.45,.41],[0,-1],96.4);
  // Use the actual worker slots, including the two perpendicular blades.
  // The shared helper checks the full face of every sign against the mesh.
  // Also check that each sign still has a window directly behind it.
  const names=site.signs.map(s=>s[8].replaceAll(' ','')+'/'+s[6]);
  assert.deepEqual(names.sort(),[
    // Since the shared sign rules of December the board of 보칼리노 hangs at street level across the lane.
    '홈플러스익스프레스/1','아빠곰탕/1','오븐에빠진닭/1','아빠곰탕/5',
  ].sort());
  for(const [f,t,,,lo,hi] of site.signs){
    const n=new Vector3(f[6],0,f[7]);
    const p=new Vector3(f[0]+t*f[8],(lo+hi)/2,f[1]+t*f[9]);
    const hit=ray(p.clone().addScaledVector(n,1),n.clone().negate());
    close(hit.sub(p).dot(n),.047,.007);
  }

  // Right and outward in the frame of the surveyed south entrance.
  const n=new Vector3(.1,0,16.4).normalize(),r=new Vector3(n.z,0,-n.x);
  const origin=point(2.5,25.55);
  const at=(u,d)=>origin.clone().addScaledVector(r,u).addScaledVector(n,d);
  const grade=(u,d)=>{const p=at(u,d);return heightAt(p.x,p.z);};
  const depth=(u,y)=>{
    const hit=ray(at(u,5).setY(y),n.clone().negate());
    return hit.sub(origin).dot(n);
  };
  const pin=at(0,1.77);
  close(pin.x,site.pin[4],.006);
  close(pin.z,site.pin[5],.006);
  for(const s of [-1,1]){
    // The low door leaf follows the paving. The two glazed drums have
    // an open mouth, a spindle further in and a projecting bronze header.
    const foot=grade(.58*s,.313),c=2.962*s,y=grade(c,.89);
    for(const h of [.093,1.44])close(depth(.58*s,foot+h),.313,.009);
    close(depth(.184*s,grade(0,.316)+1.27),.448,.01);
    close(depth(c,y+1.48),.278,.016);
    close(depth(c+s*.42,y+1.44),.62,.04);
    close(depth(c,y+3.06),1.221,.01);
    close(depth(5.46*s,y+1.5),1.22,.015);
    close(depth(6.88*s,grade(6.88*s,.916)+.28),1.303,.01);
  }
  for(const u of [-3.405,-2.96,-1,0,1,2.96,3.405]){
    for(const d of [1.77,2.12,2.8,3.67,4.5,5.6,6.81]){
      const p=at(u,d).setY(grade(u,d)+.42);
      assert.ok(!coll.push(p,.35,p.y),'blocked hotel forecourt');
    }
    const y=grade(u,1.77);
    assert.ok(ray(at(u,1.77).setY(y+1.55),new Vector3(0,1,0)).y>y+4.17);
  }

  // The podium covers two levels. On the south elevation the next
  // eight public floors and fifteen guest floors have distinct bands.
  for(const [x,z] of [[-7,24],[-2,-22.4],[22,-4]])roof(x,z,10.8);
  const normal=new Vector3(.2,0,31.94).normalize();
  function band(y){
    const p=point(-.27,22,y).addScaledVector(new Vector3(normal.z,0,-normal.x),.91);
    const hit=ray(p.clone().addScaledVector(normal,2),normal.clone().negate());
    return hit.sub(p).dot(normal);
  }
  for(let i=1;i<=8;i++)close(band(10.8+3.95*i-.43),i===8?.074:.045,.008);
  for(let i=1;i<=15;i++)close(band(42.4+3.6*i-.205),.028,.008);
  assert.ok(band(97.675)>.49,'missing upper nameplate');

  // The upper wing recedes on the north-west. Check open sky over
  // the lounge, its ground contact and the inward-facing entrance.
  for(const [x,z] of [[-8,-8],[-13,-8],[-1,-12]])roof(x,z,56.8);
  const g=point(-11.079,4.082,58.18);
  const out=new Vector3(-10.707,0,-17.421).normalize();
  const hit=ray(g.clone().addScaledVector(out,2),out.clone().negate());
  close(hit.sub(g).dot(out),.502,.01);
  for(const [x,z] of [[-11.58,-12.86],[-3.21,-12.98],[-12.17,-4.63]]){
    const table=ray(point(x+.46,z,58.28),new Vector3(0,-1,0));
    close(table.y,point(x,z,57.546).y,.012);
    assert.ok(coll.push(table,.24,table.y-.15));
    roof(x,z,59.99);
  }
  // All five fan banks and the louvre rack remain on the reduced roof.
  for(const [x,z] of [[12.22,-11.73],[12.22,-4.52],[-10.8,10.12],[-10.8,16.16],[10.66,15.87]])
    roof(x,z,98.442);
  roof(.2,16.8,97.72);
}

await checkFittedTowers(new Map([[id,site]]),'-1_-1',inspect);
