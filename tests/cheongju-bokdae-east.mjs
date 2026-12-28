import assert from 'node:assert/strict';
import {checkHighrise} from './helpers/regional-highrise.mjs';
import {readFileSync} from 'node:fs';
import {PNG} from 'pngjs';
import {unpack} from '../scripts/asset-mark.mjs';

const id='cheongju-bokdae-east';
const near=(a,b,msg,epsilon=.062)=>assert.ok(Math.abs(a-b)<epsilon,msg+' actual '+a+' expected '+b);
const towers=[
  [0,0,0,141],[73,3,-2.28,141],[143,0,-4.48,141],
  [143,83,-4.19,132],[156,165,-4.37,123],[83,171,-2.08,123],
  [1,167,.48,123],[-4,82,.34,132],
];
// The outward normal and the local terrain height at each lobby.
const entrances=[[17.9,-5.4,0.6891,0.7247,-0.62],
  [89.8,-3.8,0.6532,0.7572,-2.84],
  [126.8,13.45,-0.7198,0.6942,-3.91],
  [150.05,70.05,-0.7182,-0.6959,-4.47],
  [172,167.05,0.6858,-0.7278,-4.87],
  [89.45,158.65,-0.7015,-0.7127,-2.28],
  [16.7,168.7,0.701,-0.7131,-0.04],
  [11.9,95.95,0.7511,0.6602,-0.11]];

// Check the actual night atlas. An over-bright warm lamp used to roll
// its red byte over to zero and turn the affected pane green.
const {doc,bin}=unpack(readFileSync('public/models/heroes/'+id+'.glb'));
const texture=doc.textures[doc.materials[0].emissiveTexture.index];
const view=doc.bufferViews[doc.images[texture.source].bufferView];
const start=view.byteOffset||0;
const image=PNG.sync.read(bin.subarray(start,start+view.byteLength));
let warm=0,cool=0,closed=0;
for(let y=128;y<488;y++)for(let x=0;x<256;x++){
  const i=(y*image.width+x)*4;
  const [r,g,b]=image.data.subarray(i,i+3);
  if(g<90){closed++;continue;}
  assert.ok(r>=g||b>=g&&r>g*.7,'lamp channel wrapped at '+[x,y,r,g,b]);
  if(r>b)warm++;else cool++;
}
assert.ok(warm>1800&&cool>500&&closed>65000,'occupied and dark rooms');

function routes(blocked){
  for(const [x,z,y,h] of towers){
    assert.ok(blocked(x,z,y+.51)&&blocked(x,z,y+h-8.28),'wing at '+[x,z]);
    assert.ok(blocked(x,z,y+h-3.22)&&!blocked(x,z,y+h+.25),'head at '+[x,z]);
  }
  for(const [x,z,nx,nz,y] of entrances){
    assert.ok(blocked(x-.52*nx,z-.52*nz,y+.94),'threshold '+[x,z]);
    assert.ok(!blocked(x+1.41*nx,z+1.41*nz,y+.94),'approach '+[x,z]);
  }
  for(let x=-23;x<160;x++){
    assert.ok(!blocked(x,33,1.28),'north path '+x);
    assert.ok(!blocked(x,122,1.08),'south path '+x);
  }
  for(let z=-13;z<181;z++)assert.ok(!blocked(37.8,z,-.25),'axial walk '+z);
  // The 64 m neighbour starts at x=170.609. Exercise the narrow gap next to it.
  for(let z=52;z<128;z++)assert.ok(!blocked(168.5,z,-4.1),'officetel access '+z);
}
await checkHighrise({
  id,x:39768,z:102379,dem:58.85,top:141,
  replaced:towers.map(([x,z])=>[39768+x,102379+z]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]),
  inspect(m,far){
    assert.equal(m.coll.filter(p=>p.low===-8.18).length,8);
    assert.equal(m.plat.length,1);
    assert.equal(far.length,24);
    for(const [x,z,y,h] of towers){
      const frames=far.filter(p=>p[1]===x&&p[3]===z);
      assert.equal(frames.length,3);
      near(Math.max(...frames.map(p=>p[2]+p[5])),y+h,'far roof',.005);
    }
  },
  walk:routes,
  visit({blocked,raycast,platformAt}){
    routes(blocked);
    for(const [x,z,y,h] of towers){
      near(155-raycast(x+7.36,z+1.66,155),y+h,'lift frame');
      near(155-raycast(x+1.55,z+1.46,155),y+h-.44,'core vent');
    }
    for(const [x,z,nx,nz,y] of entrances){
      near(raycast(x+2.19*nx,z+2.19*nz,y+.44,[0,1,0]),3.68,'canopy');
      const a=x+4.21*nx,d=z+4.21*nz;
      near(raycast(a,d,y+1.39,[-nx,0,-nz]),3.97,'doors',.21);
    }
    for(let i=-48;i<=48;i++){
      const x=39+i/4,h=-.908-.031*(x-39);
      near(platformAt(x,77,h),h,'garden plane',.008);
      near(h+.88-raycast(x,77,h+.88),h,'paving');
    }
  },
});
console.log('[PASS] Cheongju east towers, eight entrances, neighbours, window colours, heights and garden routes');
