// Let the original canvas painters choose every line, typeface and
// mowing pattern. Only these local modules are visible to the paint page.
import { readFileSync } from 'node:fs';
import { paintDocument } from './transport-paint.mjs';

const painters=['ballpark-paint','ballpark-plan','ballpark-entry'];
const root=new URL('../../../',import.meta.url);
export async function paintParks(sites) {
  if (!sites.length) return new Map();
  const output=await paintDocument(add=>{
    for (const stem of painters) {
      const path='src/landmarks/'+stem+'.js';
      add(path,readFileSync(new URL(path,root)));
    }
  },async page=>{
    await page.evaluate(()=>{
      const imports=document.createElement('script');
      imports.type='importmap';
      imports.textContent=JSON.stringify({imports:{three:'/three.module.js'}});
      document.head.append(imports);
    });
    const all=[];
    for (const site of sites) all.push(await page.evaluate(async({site,first})=>{
      const load=file=>import(new URL('src/landmarks/'+file+'.js',document.baseURI).href);
      const art=await load('ballpark-paint');
      const {planPark}=await load('ballpark-plan');
      const sheet=map=>{
        map.updateMatrix();
        if (!map.isCanvasTexture || !map.flipY || map.colorSpace!=='srgb' || !map.matrix.equals(map.matrix.clone().identity()))
          throw Error('Unexpected ballpark surface transform');
        const {image,wrapS,wrapT}=map;
        const png=image.toDataURL('image/png').split(',')[1];
        map.dispose();
        return {png,wrapS,wrapT};
      };
      return [site.id,{grass:sheet(art.turf(site,planPark(site))),signs:sheet(art.signs(site)),
        ...(first ? {concrete:sheet(art.aggregate()),net:sheet(art.netting())}:{})}];
    },{site,first:!all.length}));
    return all;
  });
  if (output.length!==sites.length) throw Error('Incomplete ballpark paint');
  for (const [,images] of output) for (const image of Object.values(images)) {
    image.bytes=Buffer.from(image.png,'base64');
    delete image.png;
  }
  const {concrete,net}=output[0][1];
  return new Map(output.map(([id,t])=>[id,{concrete,net,...t}]));
}
