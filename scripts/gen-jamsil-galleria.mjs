// Galleria Palace on Olympic-ro. Three buildings with two pairs of
// angled wings. Preserve the shops, street footprints and front paths.
import assert from 'node:assert/strict';
import { gzipSync } from 'node:zlib';
import { heightAt } from './bake-props.mjs';
import { installHighrise } from './lib/highrise-site.mjs';
import { galleriaPalace } from './lib/jamsil-galleria.mjs';

const sites=[
  {wing:'A',x:10191,z:6110,index:28,previous:1319*.1,flags:4,kind:3,
    signMountCm:{2:[0,16],6:[0,21],7:[0,20],23:[0,21],25:[0,21]},
    ry:8*Math.PI/180,entrance:[22,10.32],landing:[37.1,2.85],
    addPin:true,arc:[12,17],r:62,
    key:'cd16a593368c7784a6e84547cd0162baf9d11bc28fabb8b9850e3b3287f3e64b'},
  {wing:'B',x:10272,z:6101,index:29,previous:1494*.1,flags:56,kind:1,
    ry:53*Math.PI/180,entrance:[29,12.64],landing:[1.81,5.28],
    previousName:'갤러리아팰리스',r:37,
    key:'a1129776f3c08e1a025a8da0200781e218c2f6c7b4b069072d9b4ff3fc67666b'},
  {wing:'C',x:10253,z:6185,index:26,previous:1319*.1,flags:52,kind:3,
    signMountCm:{12:[0,21],16:[0,26],21:[0,26],22:[0,20],26:[0,20],27:[0,20],34:[20,11],36:[0,16],39:[0,10]},
    ry:0,entrance:[43,9.85],landing:[-23.58,3.88],
    addPin:true,r:55,
    key:'8f0f1f20fb9b1fc054e8299d0b6861fb737996a20ab5abd5df73e72b573e78b2'},
];

for(const item of sites){
  const {wing,index}=item;
  const id='jamsil-galleria-'+wing.toLowerCase();
  const site={...item,id,name:'갤러리아팰리스 '+wing+'동',english:'Galleria Palace '+wing,
    gu:'송파구',sign:wing+'46F',tile:'20_12',h:149.6,floors:46,lobby:index,
    phase:2,ground:heightAt,unitsPerMetre:180};
  const {asset,coll,far,walls,porch}=await galleriaPalace(site);
  const packed=gzipSync(asset.buffer).length;
  console.log(id,asset.tris,asset.buffer.length,packed,porch);
  assert.ok(asset.tris<11500 && asset.buffer.length<450*1024 && packed<196*1024);
  installHighrise({...site,porch},asset,coll,far,walls);
}
