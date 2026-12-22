// Five apartment wings between Seobinggo-ro and the park. The map
// pins for 103 and 104 and the centres of their parcels differ by
// several metres. Keep each pin and build around the measured outline.
import assert from 'node:assert/strict';
import {gzipSync} from 'node:zlib';
import {heightAt} from './bake-props.mjs';
import {installHighrise} from './lib/highrise-site.mjs';
import {centralPark} from './lib/yongsan-central.mjs';

const towers=[
  {wing:'101',tile:'-2_9',index:191,x:-944,z:4525,deg:1.68,r:53,
    flags:16,previous:137,h:137,floors:39,
    offset:[-0.198,-0.383],entry:[0.116,18.211,-1,0.003],
    key:'2984dd41055bbf90f5f0b0de942e20ec5ad001c2ee3462b93e43c7f89427dcf9'},
  {wing:'102',tile:'-2_9',index:192,x:-885,z:4565,deg:1.68,r:43,
    flags:40,previous:137,h:137,floors:39,
    offset:[0.101,0.121],entry:[0.043,-18.507,1,0.015],
    key:'59e1d245d4ab28e9433f501e1f743ede1a4bbc2e676a87761f44bae777e48f8e'},
  {wing:'103',tile:'-2_9',index:193,x:-841,z:4513,deg:3.75,r:41,
    flags:12,previous:150.5,h:149.9,floors:43,
    offset:[-8.778,8.74],entry:[-9.746,28.674,-1,0],
    key:'db42268ff92559f565f6fa420338c7368c51872695e7cad6c23bca25b64dfce3'},
  {wing:'104',tile:'-2_8',index:205,x:-901,z:4473,deg:3.75,r:41,
    flags:16,previous:150.5,h:149.9,floors:43,
    offset:[-6.5,4.309],entry:[-7.45,24.215,-1,0],
    key:'98aa288316f02309072e25fb0213043e9131e4ef055ed7a11615e52a2e6b5d8c'},
  {wing:'105',tile:'-2_8',index:202,x:-951,z:4434,deg:1.68,r:33,
    flags:40,previous:112,h:112,floors:31,
    offset:[0.452,-0.36],entry:[0.764,18.28,-1,-0.001],
    key:'c61232838deec26c4c769c440ce49b649ee95c37f687f87c90ff6cea243335ef'},
];

for(const spec of towers){
  const {wing,h,offset:[u,v]}=spec;
  const site={...spec,gu:'용산구',kind:1,sign:wing,previousName:wing,
    id:'yongsan-central-'+wing,name:'용산 센트럴파크 해링턴 스퀘어 '+wing+'동',
    english:'Yongsan Central Park Harrington Square '+wing,
    base:wing==='101'||wing==='102'?+(29.5-heightAt(spec.x,spec.z)).toFixed(3):10.4,
    roof:h-8.6,landing:[u-2.3,v-1.15],
    lobby:spec.index,ry:spec.deg*Math.PI/180,ground:heightAt};
  const {asset,coll,far,walls,porch,landings}=await centralPark(site);
  const packed=gzipSync(asset.buffer).length;
  console.log(site.name,asset.tris,asset.buffer.length,packed,porch);
  assert.ok(asset.tris<11500 && asset.buffer.length<450*1024 && packed<196*1024);
  installHighrise({...site,porch,landings},asset,coll,far,walls);
}
