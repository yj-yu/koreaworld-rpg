// Five park-facing blocks. The existing parcels retain their shops
// and pavements. Use each tower's frame for walls, lifts and roof plant.
import assert from 'node:assert/strict';
import { officeKit } from './teheran-office.mjs';
import { dogokPodium } from './dogok-tower.mjs';
import { roofTerraces } from './roof-terraces.mjs';
import { saemunanGlass } from './saemunan-glass.mjs';
import { shervill,lotte } from './boramae-south.mjs';
import { omni,parkSquare } from './boramae-north.mjs';
import { constructionHall } from './boramae-hall.mjs';
import { parkEntrance,parkLetters } from './boramae-lobby.mjs';

const designs={
  S:[shervill,'C'],L:[lotte,'H'],O:[omni,'H'],P:[parkSquare,'C'],C:[constructionHall,'S'],
};

// Keep the underlying blind and room pattern, with a separate daytime
// tint per glass type. Leave the limestone opening tiles unfiltered.
function parkGlass(glass,wing){
  const filters={S:[.89,1.18,1.17],L:[.84,.87,.91],O:[1.02,1.16,1.13],
    P:[1.12,1.28,1.22],C:[1.01,1.06,1.37]};
  const rgb=filters[wing];
  return cell=>saemunanGlass(glass)((name,x,y,w,h,paint)=>{
    cell(name,x,y,w,h,(u,v,i,j)=>{
      const [day,night]=paint(u,v,i,j);
      if(i>=312)return [day,night];
      const shade=wing==='S'&&j%16===13;
      const reflect=wing==='P'?17:wing==='O'||wing==='C'?10:4;
      const pane=day.map((c,k)=>Math.min(255,Math.round(c*rgb[k]+reflect)));
      return [shade?[150,171,170]:pane,night];
    });
  });
}

export async function boramaeTower(site){
  const [build,glass]=designs[site.wing];
  const kit=officeKit({...site,letters:parkLetters,strokeRadius:.425},parkGlass(glass,site.wing));
  const coll=[],walls=[],far=[];
  const porch=dogokPodium(kit,site,site.base,coll);
  coll[0].lift=false;
  const frame={...kit,...roofTerraces(kit,coll,far,walls),site};
  parkEntrance(frame,coll[0].pts,porch);
  build(frame);
  assert.equal(Math.max(...coll.map(t=>t.h)),site.h);
  assert.equal(coll.filter(t=>t.lift===0).length,1);
  return {asset:await kit.finish(),coll,far,walls,porch};
}
