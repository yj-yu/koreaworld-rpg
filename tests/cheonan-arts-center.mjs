import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {toLocal} from '../scripts/lib/modern-kit.mjs';
import {createKoreaTiles} from '../scripts/lib/korea-tiles.mjs';
import {checkCivic} from './helpers/civic-landmark.mjs';

const x=21856,z=89922,ry=-.529,lobby=.864,gallery=.965;
const head=46.956,going=.367,foot=head+10*going,rise=.151;
const stairs=(_,v)=>gallery-rise*Math.max(0,Math.min(10,Math.ceil((v-head)/going)));
const radial=(i,r)=>{
  const a=(-162.675+i*46.751/16)*Math.PI/180;
  return [122.74+r*Math.cos(a),53.98+r*Math.sin(a)];
};

// Do not raise or lower any of the adjacent roads, even if the tile
// changes from the overview to the full elevation model.
const {pads}=JSON.parse(readFileSync('public/data/korea-atlas.json')).cfg;
const datum=94*105+88;
const rows=pads.filter(([a,d,k])=>a===21&&d===89&&k===datum);
assert.equal(rows.length,1);
const cells=rows[0][3],map=createKoreaTiles('.');
map.roadsAround(x,z);
const roads=map.segsNear(x,z,172);
assert.ok(roads.length&&cells.length>80);
// One paint sample from each parking row beside the site. Changing
// any of the four corners of its 10 m cell can tip a five-metre stripe
// into the ground even when both ends still clear the paving.
const stripes=[
  [21744.135,89922.745],[21959.34,89860.689]
];
const seen=new Set([datum]);
for(const [offset]of cells){
  const i=datum+offset;
  assert.ok(!seen.has(i));
  seen.add(i);
  const u=21000+(i%105-2)*10,v=89000+(Math.floor(i/105)-2)*10;
  for(const [px,pz]of stripes)
    assert.ok(Math.max(Math.abs(u-px),Math.abs(v-pz))>=10,'parking stripe reached at '+[px,pz]);
  for(const [a,d,p,q,w]of roads)
    assert.ok(map.segP(u,v,a,d,p,q)[0]>w+Math.SQRT2*10,'road reached at '+[u,v]);
}

await checkCivic({
  id:'cheonan-arts-center',x,z,ry,h:35.839,dem:122.8,fallback:136.2,
  hidden:[15],entry:toLocal(4,-2,ry),excludeYards:true,
  clearance:12.1,pathClearance:4.6,meshClearance:4.6,
  clearWalk:[[-9.2,-34.55,'대공연장'],[-44.117,30.873,'미술관'],[-30.77,10.12,'통로'],
    [-76.713,4.683,'야외공연장'],[-82.421,-12.481,'아래층']],
  check({wall,walk,floor,roof,sight,nightAt,nightBelow}){
    // The front slope crosses the east-west terrain edge at Z=89880.
    // Interpolate that edge under the same stones the player walks on.
    const heights=new Map(cells);
    for(const [X,h]of [[21842.1,-2.862],[21844.67,-2.453],[21851.4,-1.872],[21858.2,-1.611]]){
      const fx=(X-21000)/10,i=Math.floor(fx),t=fx-i;
      const k=90*105+i+2-datum;
      const ground=((1-t)*heights.get(k)+t*heights.get(k+1))*.1;
      assert.ok(h-ground>.2,'grass reaches the entrance paving at '+X);
      const [u,v]=toLocal(X-x,89880-z,ry);
      floor?.(u,v,h,h);
      roof?.(u,v,h,.015,h+1.6);
    }
    if(nightAt){
      // Sample the first, middle and last characters on the turned stage house.
      for(const [offset,h]of [[-5.281,32.529],[0,31.974],[5.5,31.417]]){
        const u=12.899-offset;
        const x=(u+8.175)*Math.SQRT1_2,z=(8.175-u)*Math.SQRT1_2;
        const [r,g,b]=nightAt(x-1,z-1,h,x,z,.008);
        assert.ok(r>225&&r>g&&g>b,'unlit stage house letter at '+offset);
      }
    }
    if(nightBelow){
      const glow=(u,v)=>nightBelow(u,v,gallery,.01,gallery+1)[0];
      for(const u of [-49.638,-43.041,-36.418]){
        assert.ok(glow(u,29.391)>55,'dark patch beneath gallery light at '+u);
        assert.ok(glow(u,42.174)<7,'light outside the gallery canopy');
      }
      for(let i=0;i<10;i++){
        const v=head+(i+.5)*going,h=gallery-(i+1)*rise;
        const light=u=>nightBelow(u,v,h,.01,h+.53)[0];
        for(const u of [-51.237,-38.647,-24.196,-21.142])
          assert.ok(light(u)>46&&light(u)>light(-31.148)+38,'tread light at '+[u,v]);
      }
    }
    // Follow the curve at the fronts of the columns. Both doorways
    // are set back behind the upper glass and accessible from the side.
    walk(Array.from({length:16},(_,i)=>[...radial(i+.51,159.662),lobby]));
    for(const i of [5.347,5.649,6.316,6.692]){
      walk([[...radial(i,161.273),lobby],[...radial(i,156.661),lobby]]);
      wall(...radial(i,155.786),lobby+1.43,true);
      wall(...radial(i,156.879),lobby+1.43,false);
      roof?.(...radial(i,156.771),lobby,.019,lobby+1.43);
    }
    for(const i of [1,5,6,7,14]){
      wall(...radial(i,157.331),lobby+1.712,true);
      wall(...radial(i,159.119),lobby+1.712,false);
    }

    // Follow the ten paving courses beyond the tree pits. Test just
    // inside the break in grade so rounding cannot select the downhill side.
    walk([.241,.201,.168,-.25].map((y,i)=>[...radial(i+1,169.502),y]));

    // Climb from the south, pass beneath the bridge and turn into the
    // sheltered gallery. Its staircase is separate from the curved walk.
    for(const u of [-46.171,-34.924,-28.179,-21.719]){
      const treads=Array.from({length:10},(_,i)=>[u,head+(i+.5)*going]);
      walk([[u,45.713],...treads,[u,foot-.038]],stairs);
      walk([[u,45.713,gallery],[u,35.364,gallery],[-46.193,35.364,gallery],[-46.193,29.237,gallery]]);
    }
    for(const u of [-33.172,-30.741,-28.038]){
      walk([[u,43.482,gallery],[u,19.664,gallery]]);
      wall(u,36.484,gallery+1.64,false);
      wall(u,36.484,gallery+11.787,true);
      roof?.(u,36.484,gallery,.024,gallery+1.74);
    }
    for(const u of [-50.157,-43.871,-35.697])wall(u,31.471,gallery+1.617,true);
    sight?.(-46.171,34.312,gallery+1.641,-46.171,28.173);
    wall(-46.171,28.118,gallery+1.641,true);
    wall(-46.171,29.238,gallery+1.641,false);
    roof?.(-46.171,foot-1.24,stairs(0,foot-1.24),.016,1.764);
    roof?.(16.289,1.482,35.839,.024);

    // Step across the taper between the oblique ramp and the gallery.
    const [a,b]=radial(0,163.884);
    wall(-35.697,16.697,gallery+1.617,true);
    for(const v of [8.124,12.77,16.858]){
      const t=(v-b)/(19.463-b),end=a+(-34.689-a)*t,h=lobby+(gallery-lobby)*t;
      walk([[-34.814,v,gallery],[-34.689,v,gallery],[end,v,h],[-33.481,v,h]]);
      roof?.((end-34.689)/2,v,(gallery+h)/2,.014,2.386);
    }

    // The lower door and the open-air stage are on different levels.
    walk([[-82.392,-12.479,-6.474],[-80.132,-12.479,-6.474]]);
    walk([[-83.814,4.212,-4.314],[-71.542,4.212,-4.314]]);
    for(const u of [-81.948,-81.091,-80.593]){
      const flight=Array.from({length:13},(_,i)=>[u,-3.483+(i+.5)*3.501/13]);
      walk([[u,-12.479],...flight,[u,4.216]],(_,v)=>
        -6.474+2.16/13*Math.max(0,Math.min(13,Math.ceil((v+3.483)*13/3.501))));
    }

    // The chord in the middle of each aisle lies a little inside the
    // nominal seating radius. Climb all twelve half-steps each way.
    const half=(159.653-38.317)*Math.PI/(360*14);
    for(const j of [3,8,10]){
      const angle=38.317*Math.PI/180+(2*j+1)*half;
      const point=r=>[-76.713+r*Math.cos(angle),4.683+r*Math.sin(angle)];
      const grade=(u,v)=>{
        const r=Math.hypot(u+76.713,v-4.683)/Math.cos(half);
        return -4.314+.161*Math.max(0,Math.min(12,Math.ceil((r-6.982)/.642)));
      };
      // Sample away from shared edges rounded in world coordinates.
      const line=Array.from({length:13},(_,i)=>point((6.607+i*.642)*Math.cos(half)));
      walk([point(3.291),...line,point(14.927)],grade);
      for(const p of line)roof?.(...p,grade(...p),.019,-1.467);
    }
    for(const i of [1.95,3,3.78,7.9]){
      wall(...radial(i,165.54),1.947,true);
      wall(...radial(i,163.181),1.947,false);
    }
    for(const u of [-39.127,-23.729])wall(u,47.694,1.293,true);
    wall(-79.019,-12.479,-5,true);
    wall(-81.06,-12.479,-5,false);
    // Look back along the two ends of the curved lobby, beneath the
    // paving and above the low terrain outside its retaining wall.
    for(const [i,r,y,sign]of [[16,158.93,.486,1],[16,162.24,-.553,1],[0,165.638,.076,-1]]){
      const [u,v]=radial(i,r);
      sight?.(...radial(i+sign*.043,r),y,u,v);
    }
    sight?.(-63.613,46.342,.47,-63.28,46.342);
    sight?.(-63.613,48.431,-.887,-63.28,48.431);
    sight?.(-63.613,53.7,-5.003,-63.28,53.7);
    sight?.(-10.94,47.273,.48,-11.195,47.273);
    sight?.(-53.619,24.245,.446,-53.271,24.245);
    sight?.(-34.882,7.124,.341,-34.882,7.561);
    sight?.(-76.235,-21.372,-6.789,-76.547,-21.372);
    for(const i of [2,6,12]){
      const v=-3.483+(i+.5)*3.501/13,y=-6.474+(i+1)*2.16/13;
      sight?.(-79.449,v,y-.083,-79.781,v);
    }
    roof?.(-76.713,4.683,-4.271,.019,-2.68);
  }
});
