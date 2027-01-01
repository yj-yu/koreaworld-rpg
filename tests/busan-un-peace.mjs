import {readFileSync} from 'node:fs';
import {createKoreaTiles} from '../scripts/lib/korea-tiles.mjs';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {landmarkSight} from './helpers/landmark-sight.mjs';
import {checkMemorialTrees} from './helpers/memorial-trees.mjs';
import {checkCivic} from './helpers/civic-landmark.mjs';
import {toLocal} from '../scripts/lib/modern-kit.mjs';
import {withLandmarkPads} from '../scripts/lib/landmark-pads.mjs';

const ry=2.71614,deck=1.18,high=20.93,view=25.47;
const angle=Math.atan2(14.15,-30.83),c=Math.cos(angle),s=Math.sin(angle);
const yard=(u,v)=>[7.42+c*u-s*v,-19.42+s*u+c*v];
const site='busan-un-peace';

// Rebuilding the forecourt after a merge must leave all other pads
// untouched, even when the input now ends in a newline.
for(const end of ['', '\n']){
  const before='{"cfg":{"pads":[[186,270,9413,[]],[186,270,9414,[[-1,0.0]]]]},"other":-0}'+end;
  const pad=[186,270,9413,[[5,36]]];
  const revised=withLandmarkPads(before,[pad]);
  assert.equal(revised,before.replace('9413,[]','9413,[[5,36]]'));
  assert.equal(withLandmarkPads(revised,[pad]),revised);
  assert.equal(withLandmarkPads(revised,[[187,270,9413,[]]]),
    revised.replace(']},"other"',',[187,270,9413,[]]]},"other"'));
}

// One cell beside the rotated stock building fixes the bearing of a
// whole row. Use the same float precision as the game collider.
const mapped=JSON.parse(readFileSync('public/data/world-static.json')).heroLandmarks
  .find(b=>b.id===site).yardFootprints;
assert.equal(mapped?.length,1);
const {pip}=createKoreaTiles('.');
assert.ok(pip(186647,270921,new Float32Array(mapped[0].pts)),'retain the last blocked parking cell');

checkMemorialTrees(site,{
  count:8,
  walk:[[6.41,66.81],[6.54,21.32],[-10.21,41.3],[-26.71,-6.14],yard(30,15.21),[12.95,-18.23]],
  hillside:[[48.89,-.75],[39.5,-25.04],[-46.23,12.3],[16.8,-40.83],
    [-49.23,-16.77],[-28.73,-36.56],[-21.46,55.15]],
});
await checkCivic({
  id:site,excludeYards:true,x:186648,z:270925,ry,h:30.78,dem:65.1,
  entry:toLocal(3,-22,ry),fallback:32.98,hidden:[4],clearance:6.37,pathClearance:3.51,meshClearance:3.51,
  check({wall,roof,walk,floor,sight}){
    if(sight){
      for(let i=0;i<4;i++){
        const u=4.92+i*1.137;
        assert.ok(sight(u,21.6,2.68,u,20.154,.009).emissiveMap);
      }
      // Pulls stand off the glass on two short mounts per leaf.
      for(const u of [6.481,6.771]){
        for(const y of [1.971,2.877])sight(u+.12,20.22,y,u+.031,20.22,.009);
        sight(u,20.86,2.51,u,20.351,.009);
      }
    }
    // Locate each tread in the exported mesh, including both bends
    // of the path. Its centre must agree with the walking plane.
    function run(A,B,y,Y,n){
      const [a,b]=A,[x,z]=B,length=Math.hypot(x-a,z-b);
      const at=(d,h)=>[a+(x-a)*d/length,b+(z-b)*d/length,h];
      const rise=(l,r,h,H,k)=>{
        for(let i=0;i<k;i++){
          const t=(i+.5)/k,p=at(l+(r-l)*t,h+(H-h)*t);
          roof?.(...p,.037,p[2]+1.59);
          floor?.(...p,p[2]-.16);
          // Sight each strip from one tread downhill. Check both rails
          // on the three wide flights and at every change in direction.
          const broad=A[0]===6.413,tower=k===13;
          const spacing=tower?3:broad?6:5;
          if(sight&&(i%spacing===0||i===k-1)){
            const offset=l+(r-l)*i/k,dirX=(x-a)/length,dirZ=(z-b)/length;
            for(const side of [-1,1]){
              const d=broad?(side<0?-.56:12.94)-a:side*((tower?1.675:1.434)-.443);
              const point=q=>[a+q*dirX-d*dirZ,b+q*dirZ+d*dirX];
              const light=sight(...point(offset-.193),p[2]-.043,...point(offset-.019),.006);
              assert.ok(light.emissiveMap,'missing stair light at '+[A,i,side]);
            }
          }
        }
        return [at(l,h),at(r,H)];
      };
      return n?rise(0,length,y,Y,n):{length,rise};
    }
    const u=6.413;
    const main=[[u,68.03,-7.92-2.64*.84]];
    for(let j=7;j>0;j--)main.push([u,65.39+j*.33,-7.92-j*.33*.84]);
    const foot=65.39,a=(foot-46.63-2.24)/3;
    for(let i=0;i<3;i++){
      const v=foot-(a+1.12)*i,y=-7.92+9.1*i/3;
      main.push(...run([u,v],[u,v-a],y,y+9.1/3,18));
    }
    walk([...main,[u,38.76,deck],[u,21.14,deck]]);
    for(const v of [27.64,31.91]){
      walk([[-5.63,v,deck],[13.46,v,deck],[13.46,33.54,deck],[31.41,33.54,deck]]);
    }
    const bend=yard(36.63,-18.45);
    const f=run([-10.1,41.68],[-11.23,23.94]),g=run([-11.23,23.94],bend),q=run(bend,yard(36.63,2.05));
    const trail=[[u,42.71,deck],[-10.1,42.71,deck],
      ...f.rise(0,7.84,deck,4.621,20),...f.rise(8.89,f.length-.97,4.621,8.063,20),
      ...g.rise(.97,g.length-.91,8.063,11.66,22)];
    for(let i=0;i<3;i++){
      const l=.91+6.88*i,h=11.66+3.09*i;
      trail.push(...q.rise(l,i===2?q.length:l+5.83,h,h+3.09,18));
    }
    const bays=(a,b)=>[...yard(a,b),high];
    walk([...trail,bays(36.63,6.41),bays(32.9,6.41),bays(1.25,6.41),bays(1.25,3.08),
      [9.13,-20.56,high],[12.945,-18.38,high],
      ...run([12.945,-17.51],[12.945,-11.47],high,23.2,13),
      ...run([12.945,-10.25],[12.945,-4.21],23.2,view,13),
      [12.945,-2.56,view],[6.08,-2.56,view],[6.08,-15.13,view]]);
    for(const t of [1.96,13.83,25.34])walk([bays(t,1.97),bays(t,14.31)]);
    if(sight){
      // Both sloping rails have to reach the landing. A joint seen
      // along the rail can hide a gap visible across it.
      for(const [x,z] of [[11.27,-4.17],[14.58,-4.21],[14.54,-1.505]]){
        const dir=x<13?1:-1;
        for(const y of [view+.37,view+.95])
          sight(x+.241*dir,z,y,x+.076*dir,z,.006);
      }
      for(const x of [6.481,6.771])for(const y of [1.971,2.877])
        sight(x-.102,20.248,y,x-.031,20.248,.005);
      for(const u of [4.19,9.1])
        assert.ok(sight(u,21.43,3.29,u,20.446,.006).emissiveMap);
      assert.ok(sight(7.43,21.43,4.39,7.43,20.446,.006).emissiveMap);
    }
    wall(6.51,20.41,deck+1.61,true);
    wall(6.51,21.15,deck+1.61,false);
    wall(-1.26,61.13,-4.67,true);
    wall(...yard(.49,4.62),high+1.64,true);
    wall(...yard(9.86,7.81),high+1.64,false);
    // The stone cap and bank should meet at both changes of
    // direction. A gap here was only visible from below the steps.
    for(const [bank,stone] of [
      [[-18.7143,26.3135,4.7914],[-19.1759,26.4599,4.5637]],
      [[-24.9089,16.2234,7.3517],[-25.3242,16.4451,7.0427]]
    ]){
      const [x,z,y]=bank;
      wall(x,z,y-.5,true);
      roof?.(...bank,.054);
      roof?.(...stone,.04);
    }
    // At the return of the upper parking slab the two planted
    // terraces step down to the hillside beside Peace Road.
    wall(...yard(36.4,12.3),12.17,true);
    wall(...yard(36.4,12.3),16.72,false);
    wall(...yard(41.2,12.3),7.13,true);
    wall(...yard(41.2,12.3),12.17,false);
    roof?.(...yard(37.94,11.93),14.24,.035);
    roof?.(...yard(42.9,11.9),9.37,.035);
    wall(10.44,-2.74,view+1.64,false);
    wall(10.44,-7.43,view+1.64,true);
    wall(6.04,-1.21,view+1.64,true);
    roof?.(6.51,21.15,deck,.028,3.61);
    roof?.(6.51,21.15,5.57,.046);
    roof?.(23.76,19.12,18.81,.08);
    roof?.(6.02,-7.62,30.78,.038);
    roof?.(6.02,-7.62,view,.027,view+1.66);
    roof?.(...yard(5.02,12.74),high+4.016,.055);
  },
});

// The observation room has a clear pane above its low sill. A solid
// panel here can leave the stairs usable but hide the map entirely.
const {intersections,finish}=await landmarkSight(site);
for(const v of [-1.98,-2.26,-2.51]){
  const eye=new Vector3(6.14,view+1.65,v),map=new Vector3(6.33,deck,38.76);
  const [nearest]=intersections(eye,map);
  assert.ok(Math.abs(nearest-eye.distanceTo(map))<.075,'the plaza is visible from the gallery at '+v);
}

// Pick points away from panel edges. Two triangles at the same depth
// can make the roof, door surround and soil flicker as the camera moves.
for(const [u,v,y] of [[4.42,14.68,8.69],[3.93,18.81,5.57],[-3.11,5.22,12.04],[12.37,-4.83,17.91]]){
  finish(new Vector3(u,y+.67,v),new Vector3(u,y,v),'roof at '+[u,v]);
}
for(const u of [3.88,9.37]){
  finish(new Vector3(u,4.47,23),new Vector3(u,4.47,20.43),'door surround at '+u);
}
for(const [u,y] of [[39.74,8.3],[41.33,9.5]]){
  const at=v=>{
    const [x,z]=yard(u,v);
    return new Vector3(x,y,z);
  };
  finish(at(0),at(2.05),'retaining wall at '+u);
}
