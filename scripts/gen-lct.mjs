// Haeundae LCT. KR tile 386,533 records 91 and 109 and tile 386,534 record 0.
// Decimetre outlines from OpenStreetMap contributors. See audit/regional-landmarks/lct.md.
import fs from 'node:fs';
import {exportLeveled} from './lib/leveled-kit.mjs';
import {residence} from './lib/haeundae/lct-residence.mjs';
import {podium} from './lib/haeundae/lct-mall.mjs';
import {registerFiles} from './watermark-assets.mjs';

const read=path=>JSON.parse(fs.readFileSync('public/'+path+'.json'));
const world=read('data/world-static'),catalog=read('data/landmarks-meta'),trees=read('data/landmark-tree-clear');
const origin=read('chunks/manifest').origin;
const ll=(x,z)=>[+(origin.lat-z/origin.kz).toFixed(7),+(origin.lon+x/origin.kx).toFixed(7)];
const towers=[
  {letter:'a',x:193236,z:266862,levels:85,top:339.1,dem:7.17,
    plan:[[-19.9,-31.6],[-6.9,-39.9],[3.7,-23.8],[17.4,-16.4],[36.3,-16.8],[38.1,-2.4],[10.8,2.6],[-1.3,29.1],[-8.2,27.1],[-7.4,25.1],[-15.4,20.8],[-16.2,22.7],[-22.0,18.0],[-6.9,-8.7]]},
  {letter:'b',x:193321,z:266917,levels:83,top:333,dem:12.07,
    plan:[[-27.2,23.8],[-12.7,-1.8],[-24.9,-25.8],[-11.8,-34.2],[-2.7,-19.3],[12.3,-10.5],[29.9,-12.1],[33.0,3.4],[31.9,5.1],[6.7,7.4],[-6.5,35.0],[-26.5,25.8]]},
  {letter:'mall',x:193322,z:266941,top:43.62,dem:10.98,
    plan:[[-86, -46.7],[-107.7,-62.7],[-102.5,-122.8],[-80.5,-122.2],[-23.2,-71.2],[34,-21.1],[18.5,-11],[37.6,27.7],[66.9,25.4],[100.2,39.9],[122.7,64],[128.3,72.5],[2.7,90.3],[-45.3,86.2],[-73.2,46.7]]},
];

// Both detail ranges use the same buffers and lights. The game switches
// the index count when the player approaches the waterfront.

function put(list,value){
  const i=list.findIndex(a=>a.id===value.id);
  list[i<0?list.length:i]=value;
}
const names=read('i18n/en');
for(const tower of towers){
  const {letter,x,z,dem,plan,top}=tower;
  const id='haeundae-lct-'+letter;
  const mall=letter==='mall';
  const name=mall?'해운대 엘시티 상가와 옥상 테라스':'해운대 엘시티 더샵 '+letter.toUpperCase()+'동';
  const title=mall?'Haeundae LCT Mall and Roof Terrace':'Haeundae LCT The Sharp Tower '+letter.toUpperCase();
  const [lat,lon]=ll(x,z),glb='models/heroes/'+id+'.glb';
  const {L,coll,finish}=mall?podium(tower):residence(tower);
  console.log(await exportLeveled(L,id,{finish}));
  if(mall){
    put(catalog.meta,{id,r:169,far:false,near:2450,pre:300,ev:650,approxDims:true,approxFacade:true,
      walkableRoof:true,emissiveNight:.82,glb,ry:0,coll,yOff:0});
  }else{
    put(catalog.meta,{id,r:49,far:true,near:2450,pre:300,ev:650,approxDims:true,approxFacade:true,
      emissiveNight:.84,glb,ry:0,coll:[{pts:plan,h:top}],yOff:0});
    catalog.farShapes[id]=[['f',0,-6,0,30,32,30,32,top-5,9,0,0x57728a],
      ['f',0,top-11,0,30,32,29,31,11,9,0,0x758da0]];
    catalog.skyline.walls[id]=[2,10];
  }
  put(world.heroLandmarks,{id,name,gu:'부산 해운대구',lat,lon,h:top,exclusionRadius:mall?169:47,
    exclusionPoly:plan.map(([a,c])=>ll(x+a,z+c)),kr:1,est:1});
  world.landmarkDemY[id]=dem;
  const label='지방 랜드마크 '+name,i=trees.circles.findIndex(a=>a[3]===label);
  trees.circles[i<0?trees.circles.length:i]=[lat,lon,mall?54:35,label];
  if(!names[name]){
    const file='public/i18n/en.json';
    fs.writeFileSync(file,fs.readFileSync(file,'utf8').trimEnd().slice(0,-1).trimEnd()+',\n  '+JSON.stringify(name)+': '+JSON.stringify(title)+'\n}\n');
  }
  fs.writeFileSync('contributions/assets/'+id+'.json',JSON.stringify({id,kind:'landmark',name:title+' ('+name+')',files:[glb],
    license:'CC-BY-SA-4.0',attribution:'KO-OP (yj-yu/koreaworld-rpg)',author:'yj-yu',ownWork:true,noBrands:true,aiAssisted:true,
    origin:[lon,lat],notes:'Original geometry by scripts/gen-lct.mjs. Placement from OpenStreetMap contributors (ODbL). '+(mall?
      'Pool dimensions from https://www.clubdoasis.com/enjoy/oasis, layout from https://www.clubdoasis.com/guide/floor. Estimated terrace, river and slide routes, facades and lighting.':
      'Heights and floors from https://ko.wikipedia.org/wiki/해운대_엘시티_더샵. Estimated wing tips, balcony depths and lit windows.')},null,2)+'\n');
}
registerFiles(towers.map(({letter})=>'public/models/heroes/haeundae-lct-'+letter+'.glb'));
const text=(data,space)=>JSON.stringify(data,(_,v)=>Object.is(v,-0)?'__NEG_ZERO__':v,space).replaceAll('"__NEG_ZERO__"','-0');
fs.writeFileSync('public/data/world-static.json',text(world)+'\n');
fs.writeFileSync('public/data/landmark-tree-clear.json',text(trees,2)+'\n');
fs.writeFileSync('public/data/landmarks-meta.json',text(catalog));
