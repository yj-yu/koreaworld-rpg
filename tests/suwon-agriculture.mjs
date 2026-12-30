import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Vector3} from 'three';
import {landmarkSight} from './helpers/landmark-sight.mjs';
import {toWorld} from '../scripts/lib/modern-kit.mjs';
import {terracePads} from '../src/korea-stream.js';
import {sampleTri} from '../src/streamer.js';
import {checkCivic} from './helpers/civic-landmark.mjs';

// A perfect walk can still pass over a buried paddy. Test both edges
// of the last terrace and each irrigation channel against the same
// triangular ground surface used by the player. The first profile
// also runs without an elevation tile.
const rows=JSON.parse(readFileSync('public/data/korea-atlas.json')).cfg.pads.filter(
  ([x,z,q])=>x===0&&z===32&&(q===2348||q===3724));
assert.deepEqual(rows.map(r=>[r[2],r[4]??0]),[[2348,0],[3724,1]]);
for(const [base,entry,lower,missing] of [[51.839,51.8,42,0],[51.127,51,42.4,0],[53.775,53.8,52,1]]){
  const n=105*105,H=new Float32Array(n).fill(base-1),C=new Uint8Array(n);
  H[2348]=entry;H[3724]=lower;
  terracePads(0,32,H,C,new Uint8Array(n).fill(missing),rows);
  assert.ok(Math.abs(H[2348]-entry)<.001&&Math.abs(H[3724]-lower)<.001);
  const clear=(u,v,h)=>{
    const [x,z]=toWorld(u,v,.4912);
    const ground=sampleTri(H,105,105,-20,31980,10,x+362,z+32248,C);
    assert.ok(ground<base+h-.07,'buried field or channel at '+[u,v,base].join(','));
  };
  for(const u of [36.36,50,58,76.3])
    for(const v of [72.79,75.5,77.14])clear(u,v,-3.28);
  for(const u of [52.77,53.04,56.5,56.78])
    for(const v of [60.6,65.8,71.7,79.3,83.2,87.29])
      clear(u,v,.554-.228*(v-54.72));
}

const site=JSON.parse(readFileSync('public/data/world-static.json')).heroLandmarks
  .find(e=>e.id==='suwon-agriculture');
assert.ok(site.excludeYards);
assert.deepEqual(site.yardFootprints.map(b=>[b.tx,b.tz,b.pts.length/2]),[[0,64,15]],'retain the old exhibition wing for parking');

await checkCivic({
  id:'suwon-agriculture',x:362,z:32248,ry:.4912,h:16.25,dem:51.84,excludeYards:true,
  entry:[18,-42],fallback:53.775,hidden:[15],clearance:8.96,meshClearance:8.96,
  clearWalk:[[20.395,-70.32],[20.395,102.94],[79.42,51.63],[54.78,99.12],[-84.17,-32.23],[-34.86,21.71]],
  check({walk,wall,roof,sight}){
    const hall=v=>1.228-.0116*v;
    const north=v=>hall(-46.7)+.116*(v+46.7);
    const south=v=>hall(54.72)-.126*13-.183*(v-61.012);
    if(sight){
      for(const u of [10.2,14.818,25.972,30.59]){
        for(const i of [0,4,8,13]){
          const v=54.72+i*.484,y=hall(54.72)-i*.126;
          const post=sight(u,v-.301,y+.419,u,v-.074,.006);
          assert.ok(post.emissiveMap,'downhill light at '+[u,v]);
        }
      }
      // Each run between rails has a pair of visible riser lights.
      for(let i=0;i<13;i++){
        const v=54.72+i*.484,y=hall(54.72)-(i+1)*.126;
        for(const u of [10.51,14.508,15.128,25.662,26.282,30.28]){
          const light=sight(u,v+.42,y+.075,u,v+.017,.007);
          assert.ok(light.emissiveMap,'stair marker at '+[u,v]);
        }
      }
    }
    // The lower glass canopy spans two columns in front of the
    // south hall. Keep the crosswalk and both outer routes open.
    for(const u of [13.43,27.36]){
      wall(u,52.46,2.3,true);
      wall(u,51.172,2.3,false);
      wall(u,53.87,2.3,false);
    }
    for(const u of [-28.01,4.305]){
      wall(u,47.68,1.2,true);
      wall(u,48.17,1.2,false);
    }
    wall(20.395,52.46,4.9,false);
    wall(20.395,52.46,5.89,true);
    if(sight){
      for(const u of [-28.46,3.96])
        assert.ok(sight(u,49,1.563,u,47.36).map,'recessed panes in closed doors');
      for(const u of [-31.39,-10.29,7.13]){
        const g=sight(u,49,2.7,u,47.21);
        assert.ok(g.map&&g.emissiveMap,'glass beneath the planted roof at '+u);
      }
    }
    // Enter through the lower passage under the skylight, using the
    // north ramp and all thirteen treads on the south approach.
    for(const u of [17.93,20.395,22.78]){
      const line=[[u,-71.28,north(-71.28)],[u,-46.7,hall(-46.7)],[u,54.69,hall(54.69)]];
      for(let i=0;i<13;i++){
        const v=54.72+(i+.5)*.484,y=hall(54.72)-.126*(i+1);
        line.push([u,v,y]);
        roof?.(u,v,y,.05);
      }
      line.push([u,61.053,south(61.053)],[u,103.07,south(103.07)]);
      walk(line);
      for(const v of [-41,-39.24,-15.9,3.4,32.54,47.2,49.46]){
        roof?.(u,v,hall(v),.05,4.8);
        wall(u,v,7.84,v<=-39.24||v>=47.2);
      }
      for(const v of [-39.24,47.2])wall(u,v,5.87,true);
    }
    for(const v of [-39.24,47.2])for(const u of [15.14,25.62])wall(u,v,2.78,true);
    walk([[6.31,-44.26],[45.6,-44.26]],(_,v)=>hall(v));
    walk([[10.13,51.172],[80.34,51.172]],(_,v)=>hall(v));
    for(const u of [53.72,54.78,55.86]){
      const dyke=v=>hall(54.72)-.228*(v-54.72);
      walk([[u,51.26,hall(51.26)],[u,54.72,hall(54.72)],[u,99.12,dyke(99.12)]]);
      for(const v of [60.28,73.69,97.7])roof?.(u,v,dyke(v),.05);
    }
    for(const [u,v] of [[13.21,-16.17],[27.36,-22.7],[27.217,16.812]])wall(u,v,hall(v)+1.48,true);
    for(const u of [16.54,24.12])walk([[u,-29.74],[u,29.63]],(_,v)=>hall(v));
    // The same local position must serve people on two storeys.
    for(const v of [-25.2,4.72,27.83])roof?.(20.395,v,10.017,.16);
    for(const u of [18.91,20.395,21.88]){
      walk([[u,-38.29,9.58],[u,-38.124,9.58],[u,-35.79,10.017],
        [u,43.77,10.017],[u,46.104,9.58],[u,46.34,9.58]]);
      for(const v of [-38.999,46.959]){
        wall(u,v,10.28,true);
        wall(u,v,hall(v)+1.6,false);
      }
    }
    const grass=u=>9.58+.084*(Math.min(9.5,Math.max(u,-42.34))-9.5)+.219*Math.min(0,u+42.34);
    for(const [u,v]of [[-87.03,-32.22],[-83.21,3.57],[-82.58,37.63]]){
      walk([[u,v],[-42.34,v],[11.02,v]],grass);
      for(const a of [-62.73,-38.91,-12.72,7.63])roof?.(a,v,grass(a),.05);
    }
    walk([[-34.85,-31.46],[-34.85,33.71],[11.02,33.71],[11.02,-32.34],[-34.85,-32.34]],grass);
    for(const v of [-25.306,-18.194,16.784,24.896]){
      wall(-21.82,v,grass(-21.82)+.73,true);
      wall(-34.85,v,grass(-34.85)+.73,false);
    }
    for(const v of [-22.1,20.84]){
      wall(-19.12,v,grass(-19.12),false);
      roof?.(-34.85,v,grass(-34.85),.05);
    }
  }
});

// Sample off the diagonals of the triangles, at the centre of each
// inlaid joint. The long strip should occupy the whole crossing.
const {finish}=await landmarkSight('suwon-agriculture');
function joint(u,v,y){
  finish(new Vector3(u,y+.22,v),new Vector3(u,y+.023,v),'inlay at '+[u,v]);
}
for(const [a,d] of [[-71.36,-46.7],[-46.7,-39.24],[-39.24,47.2],[47.2,54.72]]){
  const count=Math.ceil((d-a)/2.61);
  for(let i=0;i<count;i++){
    const v=a+(d-a)*i/count+.042;
    const y=1.228-.0116*Math.max(-46.7,v)+.116*Math.min(0,v+46.7);
    for(const u of [17.594,19.497,21.412,23.308])joint(u,v,y);
  }
}
for(let i=0;i<30;i++){
  const v=54.72+i*1.493+.038;
  for(const u of [53.21,56.372])joint(u,v,1.228-.0116*54.72-.228*(v-54.72));
}

// The straight glazed cornice hides the folded roof from the field.
// Check across the former slot below the roof and under its peaks.
for(const x of [42.18,59.77,74.21]){
  for(const y of [14.221,14.861]){
    finish(new Vector3(x,y,49),new Vector3(x,y,47.245),'conservatory at '+[x,y]);
  }
}
for(let i=0;i<5;i++){
  for(const t of [1.66,4.83]){
    const v=15.22+i*6.396+t,h=14.256+.236*Math.min(t,6.396-t);
    for(const x of [42.18,59.77,74.21]){
      finish(new Vector3(x,16,v),new Vector3(x,h,v),'glass slope at '+[x,v]);
    }
  }
}

// A floating water surface can pass the terrain clearance check.
// Look into the gap between the old round edging and the sloped bank.
for(const [x,dir] of [[52.74,-1],[56.82,1]]){
  const level=v=>1.228-.0116*54.72-.228*(v-54.72);
  for(const v of [55.62,68.37,83.21]){
    const y=level(v);
    finish(new Vector3(x+.016*dir,y-.073,v),new Vector3(x,y-.073,v),'channel wall at '+[x,v]);
    for(const [d,h] of [[.021,.009],[.163,-.039],[.309,.009]]){
      const u=x-dir*d;
      finish(new Vector3(u,y+.09,v),new Vector3(u,y+h,v),'channel section at '+[u,v]);
    }
  }
  for(const [v,side] of [[55.18,-1],[87.3,1]]){
    const u=x-dir*.135,y=level(v)-.052;
    finish(new Vector3(u,y,v+.087*side),new Vector3(u,y,v),'channel end at '+[u,v]);
  }
}

// The grass lip of each bed stops short of the open water. Check both
// sides from above the terrace, where the old edging hid the channel.
for(let i=0;i<3;i++){
  const a=55.41+i*8.148,v=a+2.517;
  const h=1.228-.0116*54.72-.228*(a+.586-54.72);
  for(const [x,s] of [[52.72,1],[56.84,-1]]){
    // The field on the right tapers by 22 cm between its corners.
    const side=x+(s<0?.22*(v-a-1.09)/(7.507-1.82-1.09):0);
    const u=x+.122*s,r=side-.088*s;
    finish(new Vector3(u,h+.4,v),new Vector3(u,h-.228*(v-a-.586)-.039,v),'open water at '+[u,v]);
    finish(new Vector3(r,h+.4,v),new Vector3(r,h+.1,v),'paddy edge at '+[r,v]);
  }
}
