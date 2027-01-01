import assert from 'node:assert/strict';
import {checkHighrise} from './helpers/regional-highrise.mjs';
import {readFileSync} from 'node:fs';
import {PNG} from 'pngjs';
import {unpack} from '../scripts/asset-mark.mjs';

const id='daegu-gamsam-westend';
const {doc,bin}=unpack(readFileSync('public/models/heroes/'+id+'.glb'));
const texture=doc.textures[doc.materials[0].emissiveTexture.index];
const view=doc.bufferViews[doc.images[texture.source].bufferView],start=view.byteOffset||0;
const night=PNG.sync.read(bin.subarray(start,start+view.byteLength));
const lit=(x,y)=>{
  const q=(y*night.width+x)*4;
  return Math.max(...night.data.subarray(q,q+3))>60;
};
// Two openings per apartment should agree. A whole lit or dark line
// across seven towers is particularly conspicuous from the high road.
for(let row=0;row<44;row++){
  const y=128+8*row+3;
  let n=0;
  for(let flat=0;flat<16;flat++){
    const x=flat*16+3;
    assert.equal(lit(x,y),lit(x+8,y),'paired lights '+[row,flat]);
    if(lit(x,y))n++;
  }
  assert.ok(n>=3&&n<=6,'occupied apartments on line '+row+' = '+n);
}
const roofs=[[81.78,-50.37,.62,143],[80.83,13.73,.74,152],[77.78,84.53,.91,149],
  [31.66,64.09,.45,126],[-2.79,3.57,0,153.7],[-27.36,-54.68,-.15,119],[31.37,-88.55,.03,137]];
const gates=[[73.95,-59,.54,-.725,-.6887],[73,5.1,.68,-.7311,-.6823],
  [69.95,75.9,.8,-.725,-.6887],[38.25,57.5,.48,.7601,-.6498],
  [3.8,-3,.04,.7541,-.6568],[-20.75,-61.25,-.16,.7652,-.6438],[30.7,-97.95,.01,-.1362,-.9907]];
const near=(a,b,k,tol=.042)=>assert.ok(Math.abs(a-b)<tol,k+' actual '+a+' expected '+b);
await checkHighrise({
  id,x:137429,z:190640,dem:35.99,top:153.7,
  replaced:[[137402,190583],[137426,190641],[137460,190549],[137461,190702],
    [137507,190723],[137510,190652],[137511,190588]],
  inspect(m,far){
    const blocks=m.coll.filter(p=>p.low< -8);
    assert.equal(blocks.length,7);
    for(const [i,[a,d,y,h]] of roofs.entries()){
      near(blocks[i].h,y+h-5.14,'deck '+i);
      const top=far.find(q=>q[1]===a&&q[3]===d);
      near(top[2]+top[5],y+h,'distant lift room '+i);
    }
    assert.equal(m.plat.length,8);
    for(const entry of m.plat)assert.equal(entry.slope.length,5);
    const first=blocks[0];
    assert.ok(first.pts.every(([x,z])=>z>=-72.39),'clear low shop north of 101');
  },
  walk(blocked){
    for(const [a,d,y,dx,dz] of gates){
      assert.ok(blocked(a-dx,d-dz,y+.22),'inside gate '+[a,d]);
      for(let k=1;k<=5;k++)assert.ok(!blocked(a+dx*k,d+dz*k,y+.22),'approach '+[a,d,k]);
    }
    for(const [a,d,y,h] of roofs){
      assert.ok(blocked(a,d,y+11)&&blocked(a,d,y+h-1.6),'core '+[a,d]);
      assert.ok(!blocked(a,d,y+h+.54),'above pad');
    }
    for(const [a,d] of [[36.8,11.1],[4,-54],[69,-87],[122,17]]){
      assert.ok(!blocked(a,d,2),'retained neighbour '+[a,d]);
    }
  },
  visit({raycast,platformAt,blocked}){
    for(const [a,d,y,h] of roofs){
      near(180-raycast(a,d,180),y+h,'centre of H');
      near(180-raycast(a+3.83,d,180),y+h-.032,'roof surface');
    }
    const grades=[[.00878,.00233],[.01008,.00907],[.01007,.00007],[.01037,-.00032],
      [.00971,.00026],[-.00369,-.00947],[-.00473,-.00824]];
    for(const [i,[a,d,y,dx,dz]] of gates.entries()){
      const [gx,gz]=grades[i];
      for(let j=2;j<=15;j++)for(const offset of [-1.49,0,1.49]){
        const x=a+dx*j*.5+dz*offset,z=d+dz*j*.5-dx*offset;
        const foot=y+.063+gx*(x-a)+gz*(z-d);
        near(platformAt(x,z,foot+.04),foot,'approach grade '+[i,j,offset],.008);
        near(foot+1-raycast(x,z,foot+1),foot,'approach paving '+[i,j,offset],.052);
        assert.ok(!blocked(x,z,foot+.08),'gate walk '+[i,j,offset]);
      }
      // From the street, the first 1 must be to the left of the 0.
      const badge=(u,h)=>raycast(a+dx*5+dz*u,d+dz*5-dx*u,y+h,[-dx,0,-dz]);
      near(badge(-.422,4.77),.899,'left numeral on canopy',.012);
      near(badge(0,4.67),.931,'inside the zero',.012);
      near(raycast(a+2.49*dx,d+2.49*dz,y+2.46,[-dx,0,-dz]),2.08,'glass threshold',.085);
      near(raycast(a+2.17*dx,d+2.17*dz,y+1.57,[0,1,0]),3.234,'canopy soffit',.055);
    }
    for(const a of [102,104,106,108,110,112,114,116,118]){
      for(let d=-24;d<=-2;d++){
        const y=1.003+.0038*(d+14)+.00862*(a-109);
        near(platformAt(a,d,y+.09),y,'forecourt grade',.007);
        near(y+1-raycast(a,d,y+1),y,'stone and inlay',.049);
        assert.ok(!blocked(a,d,y+.09),'east forecourt '+[a,d]);
      }
    }
    for(const [a,d] of [[100,-19],[115,-29],[115,1.5],[119.86,-20]]){
      assert.ok(blocked(a,d,1.24),'seating or post '+[a,d]);
    }
  },
});
console.log('[PASS] Gamsam seven roofs, mirrored entrances, neighbouring buildings and paired room lights');
