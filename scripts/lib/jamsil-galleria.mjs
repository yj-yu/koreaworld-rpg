// The two larger buildings have separate angled wings and a narrow
// section between them. Follow the perimeter through the inner corners
// for the windows, the collision outline and the roof edge alike.
import assert from 'node:assert/strict';
import { officeKit } from './teheran-office.mjs';
import { dogokPodium } from './dogok-tower.mjs';
import { roofTerraces } from './roof-terraces.mjs';
import { galleryGlass,windows } from './galleria-glass.mjs';
import { galleryPlan } from './galleria-plans.mjs';
import { galleryRoof } from './galleria-roofs.mjs';

const pale=0xe4cfb5,cream=0xd9bfa6,stone=0xbfa48a;
const shadow=0x786f61,lintel=0x645f56,metal=0x687c77;

function facade(kit,w,index,site,shape){
  const {base,roof,green}=shape;
  const {length:l,extrusion:rib,surface,cap}=w;
  const narrow=l<1.63,short=l<5;
  const office=site.wing!=='C',steps=44,pitch=(roof-base)/steps;
  const split=office?12:0,first=base+pitch*split;
  const seed=site.wing.charCodeAt(0)+index*5;
  const gallery=green.includes(index);
  if(narrow){
    surface(0,l,base,roof,0,stone);
    rib(0,l,roof-.57,roof,-.01,.28,pale);
    return;
  }
  // The lower twelve courses on Olympic-ro have a dark stone grid.
  if(office){
    windows(kit,w,0,l,base,first,split,seed,2,0);
    const n=Math.max(1,Math.round(l/2.27));
    for(let j=0;j<n;j+=2){
      const t=l*j/n;
      rib(t,t+.26,base,first,-.04,.27,shadow,stone);
    }
    rib(.02,l-.02,first-.7,first,-.06,.53,stone,pale,lintel);
    surface(.02,l-.02,first-.56,first-.44,.55,shadow);
  }
  // A vertical strip of recessed green glass sits between two full
  // height piers. Its position varies with the orientation of the wing.
  const width=gallery?Math.min(l-.64,l>17?5.41:l>10?3.95:2.42):0;
  const a=gallery?Math.max(.32,(l-width)*(l<10?.5:index%2?.81:.19)):0;
  if(gallery){
    windows(kit,w,0,a,first,roof,steps-split,seed,0,0);
    windows(kit,w,a,a+width,first,roof,steps-split,seed+1,1,-.33);
    windows(kit,w,a+width,l,first,roof,steps-split,seed+3,0,0);
    for(const t of [a,a+width])rib(t-.18,t+.18,first,roof,-.41,.42,pale);
    cap(a,a+width,first,-.37,.3,stone);
    cap(a,a+width,roof,.31,-.37,shadow);
    for(let j=1;j<steps-split;j++){
      const y=first+j*pitch;
      surface(a,a+width,y-.2,y+.04,-.31,metal);
    }
  }else windows(kit,w,0,l,first,roof,steps-split,seed,0,0);

  for(const t of [.19,l-.19])rib(t-.18,t+.18,first,roof,-.06,.4,pale);
  if(!short){
    // Course lines end at the gallery instead of crossing the glass.
    const spans=gallery?[[0,a],[a+width,l]]:[[0,l]];
    for(const [left,right] of spans){
      if(right-left<1.6)continue;
      const count=Math.round((right-left)/2.78);
      for(let j=2;j<count;j+=2){
        const t=left+(right-left)*j/count;
        rib(t-.17,t+.17,first,roof,-.03,.24,cream,pale,shadow);
      }
      for(let j=4;j<steps-split;j+=4){
        const y=first+j*pitch;
        surface(left,right,y-.13,y,.023,stone);
        cap(left,right,y,.01,.12,pale);
      }
    }
  }
  rib(-.02,l+.02,roof-.58,roof,-.26,.44,cream,pale,shadow);
}

export async function galleriaPalace(site){
  const shape=galleryPlan(site.wing),{base,plan,roof,masses}=shape;
  const mesh=officeKit(site,galleryGlass(site.wing));
  const coll=[],far=[],walls=[];
  const porch=dogokPodium(mesh,site,base,coll);
  coll[0].lift=false;
  const kit={...mesh,...roofTerraces(mesh,coll,far,walls)};
  const sides=kit.tier(plan,base,roof,0x94877b);
  for(const [j,w] of sides.entries()){
    facade(kit,w,j,site,shape);
    if(w.length>1.55)kit.edge(w,0,w.length,roof,.92);
  }
  for(const mass of masses)kit.proxy(mass,base,roof,0xc8b4a0);
  galleryRoof(kit,site,shape);
  assert.equal(Math.max(...coll.map(p=>p.h)),site.h);
  return {asset:await kit.finish(),coll,far,walls,porch};
}
