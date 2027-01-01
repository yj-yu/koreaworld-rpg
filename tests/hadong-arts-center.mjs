import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {sampleTri} from '../src/streamer.js';
import {checkCivic} from './helpers/civic-landmark.mjs';

const y=.412,mid=y+2.324,deck=mid+2.324;
const a=9.564,d=15.276,r=16.588,v=9.686,w=12.875;

// The offline hillside rises at the end of the river terrace.
// Combine measured heights outside the pad with the generated
// offsets inside it, in the same 10 m triangles as the game.
const atlas=JSON.parse(readFileSync('public/data/korea-atlas.json'));
const ref=74*105+36;
const pads=atlas.cfg.pads.filter(([x,z,k])=>x===67&&z===276&&k===ref);
assert.equal(pads.length,1);
const rows=pads[0][3],cells=new Map(rows);
assert.equal(cells.size,rows.length);
assert.ok(!cells.has(0),'preserve the ground reference');
assert.ok(!cells.has(-5*105+1),'leave the next building on its own ground');
// All six vertices support the outer ends of painted parking bays.
for(const k of [5*105-2,5*105-1,1-4*105,1-3*105,2*105+3,3*105+3])
  assert.ok(!cells.has(k),'parking row is part of the hall pad at '+k);
function checkEdge(i,j,x,z,offline){
  const k=105*j+i;
  const H=[k,k+1,k+105,k+106].map((q,n)=>cells.has(q)?cells.get(q)*.1:offline[n]);
  assert.ok(sampleTri(H,2,2,10*i,10*j,10,x,z)<y-.05,'ground through terrace at '+x+','+z);
}
checkEdge(0,-4,6.95,-36.95,[0,1.9,0,1.3]);
checkEdge(0,-3,8.83,-28.83,[0,1.3,0,0]);
checkEdge(0,-3,8.56,-30,[0,1.3,0,0]);
checkEdge(1,-3,10,-23.8,[1.3,0,0,0]);
checkEdge(0,-5,5.05,-45.05,[0,2.5,0,1.9]);
checkEdge(0,-5,4.52,-47.36,[0,2.5,0,1.9]);
checkEdge(-2,-5,-20,-41.67,[2.8,0,0,0]);
await checkCivic({
  id:'hadong-arts-center',x:67340,z:276720,ry:-1.343,h:22.916,dem:17.9,
  hidden:[4],excludeYards:true,fallback:119.4,clearance:7,meshClearance:7,
  check({wall,walk,roof,sight,floor,nightAt}){
    if(nightAt){
      // Read one raised stroke on each tangent of the curved sign.
      const pts=[[.224,.386],[0,.349],[0,.427],[.224,.386],
        [.182,.386],[0,.427],[.224,.386],[.028,.047]];
      for(const [i,[u,h]] of pts.entries()){
        const x=-17.671+(i-3.5)*1.436,d=-.038*(x+16.843),k=Math.hypot(1,d);
        const a=x+(u-d*.052)/k,p=16.781-.019*(x+16.843)**2+.103+(d*u+.052)/k;
        assert.deepEqual([...nightAt(a,p+2,11.037+h,a,p)],[201,185,153]);
      }
      // The lamps above the seats should pick out the recesses, with
      // a dark section of wall between them.
      const wash=x=>nightAt(x,3.36,deck+1.568,x,1.162)[0];
      for(const x of [15.13,25.01,33.818,39.175]){
        assert.ok(wash(x)>75&&wash(x)>wash(x+1.307)+40);
      }
      assert.equal(wash(20.1),0);
      const stone=(u,h)=>nightAt(-32.041+u,24,y+h,-32.041+u,21.539)[0];
      for(const u of [-.829,0,.829])assert.ok(stone(u,1.494)>68);
      assert.ok(stone(0,2.328)<stone(0,1.494)-20);
    }
    for(const [u,z] of [[-24.008,8.384],[-13.912,8.384],[-.354,12.199]]){
      for(const t of [-1.639,-.574,.574,1.639]){
        wall(u+t,z+.008,y+1.468,true);
        sight?.(u+t,z+1.747,y+1.438,u+t,z);
        walk([[u+t,z+.934,y],[u+t,18.368,y],[u+t,22.899,y]]);
      }
      roof?.(u,z+1.726,y,.056,y+1.258);
    }
    // A continuous route beneath the canopy and between the posts.
    walk([[-27.867,10.31,y],[-16.413,10.31,y],[-7.117,10.31,y]]);
    walk([[.354,13.913,y],[4.683,13.913,y],[8.441,13.913,y]]);
    walk([[5.023,3.841,y],[23.528,3.841,y],[42.37,3.841,y]]);
    walk([[20.409,3.966,y],[20.409,12.734,y],[20.409,18.837,y]]);
    for(let j=0;j<9;j++){
      const u=j===0?-4.883:j===1?4.014:j===8?41.457:-4.468+j*5.86;
      wall(u,j<2?14.968:15.413,y+.926,true);
    }
    walk([[-3.798,15.656,y],[-2.006,13.735,y]]);
    walk([[3.091,16.138,y],[1.308,13.676,y]]);
    walk([[5.162,22.838,y],[5.162,12.875,y],[a,12.875,y]]);
    walk([[-35.913,22.914,y],[-35.913,17.744,y]]);
    // Return flight and two landings. The same point on the sheltered
    // court and the balcony has two floors depending on arrival height.
    for(const t of [-.603,0,.603]){
      walk([[7.438,w+t,y],[a,w+t,y],[d,w+t,mid],[r,w+t,mid],[r,v+t,mid],
        [d,v+t,mid],[a,v+t,deck],[7.438,v+t,deck],[7.438,2.151,deck]]);
      for(let i=0;i<14;i++){
        const x=a+(d-a)*(i+.5)/14,h=(mid-y)*(i+.5)/14;
        floor?.(x,w+t,y+h,y+h);
        floor?.(x,v+t,deck-h,deck-h);
        if(t===0){
          roof?.(x,w,y+(mid-y)*(i+1)/14,.034);
          roof?.(x,v,deck-(mid-y)*i/14,.034);
        }
      }
    }
    walk([[7.438,6.171,deck],[5.152,6.171,deck],[5.152,14.523,deck],[-.354,14.523,deck],[-.354,13.086,deck]]);
    sight?.(.211,13.864,deck+1.562,.211,12.199);
    for(const u of [15.13,25.01,33.818,39.175]){
      wall(u,1.902,deck+.528,true);
      wall(u,1.902,y+.528,false);
    }
    floor?.(7.438,v,y,y);
    floor?.(7.438,v,deck,deck);
    roof?.(7.438,v,y,.028,y+1.666);
    roof?.(7.438,v,deck,.037);
    wall(7.438,v,y+1.732,false);
    wall(7.438,v,deck+1.732,false);
    wall(r,14.46,mid+.664,true);
    wall(r,8.118,mid+.637,true);
    walk([[7.438,6.237,deck],[19.345,6.237,deck],[42.746,6.237,deck],[42.746,15.315,deck],[4.622,15.315,deck]]);
    wall(31.71,16.48,deck+1.042,true);
    // See the glass just behind the mullions and not a flat slab.
    const x=-29.591+8.5*23.383/15;
    const bow=u=>16.781-.019*(u+16.843)**2;
    const front=(bow(x-23.383/30)+bow(x+23.383/30))/2;
    sight?.(x,22.44,8.129,x,front-.192);
    sight?.(x,22.44,6.659,x,front-.192);
    sight?.(x,22.44,4.419,x,front+.026);
    sight?.(.684,19.818,16.787,.684,12.026);
    // Meet the sloping sides of the parking court at the same
    // height in both the collision map and the rendered pavement.
    for(const [u,v,h]of [
      [-46.2854,-15.5326,y-.2*(6.705+5.307)],
      [-19.069,-21.322,y-5.307*.25],
      [45.556,-25.0803,y-5.081*.25-6.189*.1],
      [-45.264,23.604,y-.132*6.705/5.767-.153*14.79/20.405],
      [44.966,23.582,y-.152*5.081/2.968-.131*14.79/20.405],
      // The river corner descends far enough to meet the parking
      // lot even at the low point between two terrain triangles.
      [45.084,28.284,y-.27*5.081/2.968-4.833*14.79/20.405],
      [46.327,24.472,y-1.513*5.081/2.968-1.021*14.79/20.405]
    ]){
      roof?.(u,v,h,.018,h+.936);
      floor?.(u,v,h);
    }
    roof?.(-.354,13.864,deck,.036);
    roof?.(-14.168,13.237,12.594,.039);
    wall(-32.041,21.45,y+1.571,true);
  }
});
