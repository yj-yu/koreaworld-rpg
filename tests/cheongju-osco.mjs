import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {toLocal} from '../scripts/lib/modern-kit.mjs';
import {createKoreaTiles} from '../scripts/lib/korea-tiles.mjs';
import {terracePads} from '../src/korea-stream.js';
import {checkCivic} from './helpers/civic-landmark.mjs';

const x=31542,z=104275,ry=-1.254027,deck=1.137,upper=7.817;
const tiles=createKoreaTiles('.');
tiles.around(x,z);
const roads=tiles.segsNear(x,z,242);
assert.ok(roads.length>0);
const pads=JSON.parse(readFileSync('public/data/korea-atlas.json')).cfg.pads;
const anchor=30*105+56,plaza=new Set(),other=new Set();
for(const [tx,tz,q,cells]of pads){
  if(tx!==31||tz!==104)continue;
  const group=q===anchor?plaza:other;
  for(const [offset]of [[0],...cells])group.add(q+offset);
}
assert.equal(plaza.size,495);
for(const k of plaza){
  assert.ok(!other.has(k),'another site uses this terrain vertex');
  const a=31000+(k%105-2)*10,d=104000+(Math.floor(k/105)-2)*10;
  for(const [u,v,s,t,w]of roads){
    assert.ok(tiles.segP(a,d,u,v,s,t)[0]>w+Math.SQRT2*10,'pad below the service road');
  }
}
for(const [base,offline]of [[29.9,false],[29.3,false],[30.9,true]]){
  const ground=new Float64Array(105*105).fill(base);
  const mask=new Uint8Array(ground.length).fill(offline?1:0);
  terracePads(31,104,ground,new Uint8Array(ground.length),mask,pads);
  assert.equal(ground[anchor],base);
  for(const [i,j,dy]of [[55,30,.5],[48,32,.4],[62,28,-.2],[44,34,-.2],[66,26,0]])
    assert.ok(Math.abs(ground[j*105+i]-base-dy)<.001);
}

await checkCivic({
  id:'cheongju-osco',x,z,ry,h:26.273,dem:29.9,fallback:30.9,
  entry:toLocal(-2,5,ry),hidden:[15],clearance:32,pathClearance:22,
  meshClearance:22,excludeYards:true,
  clearWalk:[[-71.832,31.634,'회의장 계단'],[-16.282,63.674,'1번 출입구'],
    [28.438,63.511,'2번 출입구'],[72.984,60.941,'3번 출입구']],
  check({wall,roof,walk,sight,dayBelow,nightBelow,nightAt}){
    roof?.(-53.108,14.273,26.273,.017);
    // The concourse curves. Each bank of doors must face its own
    // tactile path, including the paths next to the sign supports.
    for(const [a,b,c,d]of [
      [-27.851,60.6487265,-4.826,60.446724],
      [16.834,59.9140684,39.945,58.9794455],
      [61.531,57.764945,84.673,56.0964749],
    ]){
      const len=Math.hypot(c-a,d-b),s=(c-a)/len,t=(d-b)/len;
      const point=(u,v)=>[(a+c)/2+s*u-t*v,(b+d)/2+t*u+s*v];
      for(const u of [-6.279,0,6.279]){
        const path=[3.368,4.531,6.1,7.121,11.723,14.101];
        walk(path.map(v=>[...point(u,v),deck]));
        wall(...point(u,2.577),deck+1.424,true);
        wall(...point(u,3.499),deck+1.424,false);
        for(const offset of [-2.1435,-.7145,.7145,2.1435]){
          sight?.(...point(u+offset,6.058),deck+1.624,...point(u+offset,2.809));
        }
        if(dayBelow){
          const at=v=>[...point(u,v),deck+.031,.008,deck+1];
          const [r,g,b]=dayBelow(...at(5.497));
          const [m]=dayBelow(...at(3.764));
          assert.ok(r>g&&g>b+68&&r>m+100);
          const [light]=nightBelow(...at(5.497)),[mat]=nightBelow(...at(3.764));
          assert.ok(light>mat+25);
        }
      }
      walk([-7,0,7].map(u=>[...point(u,7.05),deck]));
    }
    // Three separate runs between rails. Test every riser and
    // the three level breaks in both directions.
    for(const u of [-77.967,-71.832,-65.697]){
      const stairs=[[u,12.61,upper]];
      for(let j=0;j<4;j++)for(let k=0;k<10;k++){
        const v=16.053+j*6.144+(k+1)*.415,y=upper-(j*10+k)*.167;
        stairs.push([u,v-.042,y],[u,v+.042,y-.167]);
        roof?.(u,v-.2075,y,.016,y+.361);
      }
      walk([...stairs,[u,39.05,deck],[u,48.726,deck]]);
      sight?.(u+.681375,13.678,upper+1.411,u+.681375,11.93);
    }
    for(const u of [-75.013,-68.651]){
      wall(u,17.342,upper+.435,true);
      wall(u,17.342,upper+1.461,false);
    }
    // Check the low lamps at the ends of the long lawn. At night
    // the light should be visible above the steel shaft.
    for(const [u,v]of [[75.95,103.6],[-39.03,104.74]]){
      const y=deck-.584*(v-75.581)/53.35;
      wall(u,v,y+.717,true);
      wall(u,v,y+1.325,false);
      wall(u+.88,v,y+.717,false);
      if(nightAt){
        const [r,g,b]=nightAt(u,v+1.926,y+.823,u,v+.154,.023);
        assert.ok(r>245&&g>195&&b<151);
        const [pad]=nightBelow(u+.277,v,y+.022,.009,y+.599);
        assert.ok(pad>31);
      }
    }
    // The loading lanes end in recesses, behind the face of the
    // service wall. Keep the metal door visible from the roadway.
    for(let i=0;i<3;i++){
      const gate=-33.447+134.3*(i+.5)/3;
      const yard=v=>.409+.033*(v+45.982);
      walk([[gate,-59.061],[gate,-47.281]],(_,v)=>yard(v));
      for(const v of [-58.457,-50.211,-47.283])
        roof?.(gate+.133,v,yard(v),.015,yard(v)+.618);
      wall(gate,-48.317,6.227,false);
      wall(gate,-48.317,7.196,true);
      wall(gate+3.103,-46.528,1.263,true);
      if(nightAt){
        const [r,g,b]=nightAt(gate+2.849,-50.143,2.19,gate+2.849,-46.356);
        assert.ok(r>249&&g<67&&b<40,'loading door warning');
        const [a,d]=nightBelow(gate,-47.164,yard(-47.164),.018,2.561);
        assert.ok(a>26&&a>d,'work light on the loading drive');
        const [line]=nightBelow(gate-3.103,-57.426,yard(-57.426)+.029,.013,2.297);
        assert.ok(line>49,'edge marking at night');
      }
      for(const u of [gate-2.511,gate,gate+2.511]){
        wall(u,-47.831,1.27,false);
        wall(u,-45.412,1.27,true);
        sight?.(u,-55.613,1.399,u,-46.126);
      }
      for(const u of [gate-4.523,gate+4.523])wall(u,-47.831,1.27,true);
    }
  }
});
