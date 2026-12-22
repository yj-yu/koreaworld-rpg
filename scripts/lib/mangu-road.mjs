// Manguro, between Sangbong and Mangu stations. Use the existing street
// outline for shop glass. Only the floors above it take the tower outline.
import assert from 'node:assert/strict';
import { officeKit } from './teheran-office.mjs';
import { dogokPodium } from './dogok-tower.mjs';
import { shopfront } from './yeouido-facades.mjs';
import { roofTerraces } from './roof-terraces.mjs';
import { saemunanGlass,grid } from './saemunan-glass.mjs';
import { amco,duotris } from './mangu-towers.mjs';
import { terrace,shopRail } from './mangu-garden.mjs';

const letters={
  상:'31 33 15/33 55/71 76/74 94/37 77 88 89 7a 3a 29 28 37',
  봉:'21 24 84 81/22 82/55 56/16 96/37 77 88 89 7a 3a 29 28 37',
  동:'81 21 24 84/54 56/16 96/37 77 88 89 7a 3a 29 28 37',
  서:'31 35 19/35 59/55 85/81 8a',
  관:'11 51 55/36 33/16 66/71 77/74 94/28 2a 8a',
  정:'11 51/31 33 15/33 55/71 76/74 54/37 77 88 89 7a 3a 29 28 37',
  원:'22 42 53 44 24 13 22/16 66/36 38/81 88/87 67/29 2a 8a',
};
const {round,max,min,cos,sin}=Math;
const silver=0xc7ccc9,steel=0x536979,clay=0xb06142;

function entrances(k,coll){
  const {site,entry}=k;
  const {x,z,ry,base,ground}=site,c=cos(ry),s=sin(ry);
  if(site.wing!=='D'){
    const porch=dogokPodium(k,site,base,coll);
    coll[0].lift=false;
    for(const part of coll.slice(1))part.lift=0;
    return porch;
  }
  const plinth=shopfront(k,site,base);
  coll.push({...plinth,lift:false});
  const sides=k.sides(plinth.pts);
  for(const w of sides){
    if(w.length<.34)continue;
    w.extrusion(0,w.length,base-.47,base,-.03,.3,steel,silver);
    w.surface(.04,w.length-.04,base-.27,base-.2,.312,k.uv('light'));
  }
  const door=(index,t,lift,label)=>{
    const {p,length}=sides[index];
    const edge=d=>{
      const [u,,v]=p(t+d,0,.093);
      return [u,v];
    };
    assert.ok(t>6.1&&t+6.1<length);
    const [u,,v]=p(t,0,1.86);
    const porch=[+(x+u*c+v*s).toFixed(2),+(z+v*c-u*s).toFixed(2),6.64];
    const y=ground(...porch)-ground(x,z);
    assert.ok(y+4.58<base);
    for(const part of entry(edge(-5.83),edge(5.83),y,base,label))coll.push({...part,lift});
    return porch;
  };
  door(17,13.8,1,'서관');
  return door(...site.entrance,0,site.sign);
}

function shops(k,outline,top){
  const {site:{wing,base}}=k;
  const duo=wing==='D',rows=duo?3:4;
  const step=(top-base)/rows;
  for(const [i,w]of k.tier(outline,base,top,duo?0x9faba7:0xb5b6a9).entries()){
    const {length:l,extrusion:rib,surface}=w;
    if(l<.59){
      surface(0,l,base,top,0,steel);
      continue;
    }
    grid(k,w,0,l,base,top,rows,max(1,round(l/2.44)),i,0);
    const count=max(1,round(l/6.41));
    for(let j=0;j<count;j++){
      const s=l*(j+.5)/count,r=min(l*.22,duo?.28:.53);
      rib(s-r,s+r,base,top,-.02,.19,duo?steel:silver,silver);
    }
    for(let j=1;j<=rows;j++){
      const h=base+j*step,high=j===rows;
      rib(0,l,h-(high?1.09:.63),h,-.02,.24,duo?0x817668:high?clay:silver,silver,steel);
      if(high)surface(.02,l-.02,h-.55,h-.44,.262,duo?0x3b4344:0xd38859);
    }
    shopRail(k,w,i,top);
  }
}

export async function manguRoad(site){
  const duo=site.wing==='D';
  const kit=officeKit({...site,letters,strokeRadius:.45},saemunanGlass(duo?'S':'H'));
  const coll=[],far=[],walls=[];
  const k={...kit,site,...roofTerraces(kit,coll,far,walls)};
  k.diagonal=(bounds,low,h,color,angle,wall=-14)=>{
    far.push([...bounds,low,h,color,angle]);
    walls.push(wall);
  };
  const porch=entrances(k,coll);
  const top=duo?20.08:+(50.46-site.ground(site.x,site.z)).toFixed(3);
  shops(k,coll[0].pts,top);
  if(duo)duotris(k,top);
  else amco(k,top);
  const landings=site.wing==='B'?terrace(k,top):site.landings;
  assert.equal(Math.max(...coll.map(v=>v.h)),site.h);
  assert.ok(coll.every(v=>v.lift!==undefined));
  return {asset:await kit.finish(),coll,far,walls,porch,landings};
}
