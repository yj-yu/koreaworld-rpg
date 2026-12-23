// Teheran-ro 134 and 142. Keep the existing search addresses, street
// outlines and elevations on opposite sides of the 5 km tile boundary.
import assert from 'node:assert/strict';
import {gzipSync} from 'node:zlib';
import {heightAt} from './bake-props.mjs';
import {installHighrise} from './lib/highrise-site.mjs';
import {yeoksamOffice} from './lib/yeoksam-offices.mjs';

const sites=[
  {id:'posco-tower-yeoksam',name:'포스코타워 역삼',english:'POSCO Tower Yeoksam',
    x:4925,z:7443,angle:20.7,tile:'9_14',index:335,flags:40,previous:132.6,
    // Keep the shop fronts clear of the fins. On the long return the
    // 9.16 m lobby also supports four single signs above the shops.
    signMountCm:{0:[10,13,0,261],2:[0,13]},
    oldLabel:'포스코피엔에스타워',labelOrigin:[4921.9,7440.3],
    key:'1d32a5a133f76959d8eb8d6205d024b076095feeb047365c7cc80b6b44e788e1',
    number:'134',entry:[-11.55,-18.06],base:9.16,landing:[-17.46,-8.94],h:132.6,r:37,floors:27},
  {id:'arc-place',name:'ARC PLACE',english:'Arc Place',
    x:5025,z:7406,angle:20.94,tile:'10_14',index:231,flags:48,previous:1026*.1,
    signMountCm:{1:[0,13],23:[31,0]},
    key:'85793f66761565dc92ed894a6359867ca0b909332d17f8a335b6fb2c6d5e9d3f',
    number:'142',entry:[-.52,-14.48],base:8.29,landing:[26.87,2.11],h:102.6,r:42,floors:24},
];
for(const row of sites){
  const site={...row,lobby:row.index,ground:heightAt,ry:row.angle*Math.PI/180,
    letters:{P:'1a 11 71 92 95 76 16',L:'11 1a 9a',W:'11 3a 56 7a 91',' ':''}};
  const {asset,porch,coll,far,walls}=await yeoksamOffice(site);
  const packed=gzipSync(asset.buffer).length;
  console.log(site.id,'gzip',packed,'porch',porch);
  assert.ok(asset.tris<=11000 && asset.buffer.length<=440000 && packed<194*1024,site.id);
  installHighrise({...site,porch},asset,coll,far,walls);
}
