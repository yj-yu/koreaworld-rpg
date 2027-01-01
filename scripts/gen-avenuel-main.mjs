// Avenuel, 73 Namdaemun-ro. Fit the existing parcel at its existing height.
// https://www.openstreetmap.org/way/233592423 (20 floors, 86 m)
// https://commons.wikimedia.org/wiki/File:Namdaemun-ro,_Seoul_02.jpg
// https://commons.wikimedia.org/wiki/File:Namdaemun-ro,_Seoul_at_night.jpg
// https://blog.naver.com/yuine15/223407690021 (south corner and skybridge)
// https://fashionbiz.co.kr/article/130406 (junction at level 7)
// The stone module, setbacks, colours and occupancy of the offices are
// estimates. The original building, doors, street signs and roof remain.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, lstatSync, realpathSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ShapeUtils, Vector2 } from 'three';
import { retailMesh } from './lib/myeong-retail.mjs';
import { fixed, installRetail, parcelAt } from './lib/retail-install.mjs';
import { avenuelPalette } from './lib/avenuel-palette.mjs';

const id='avenuel-main';
const ivory=0xd5cabc, lip=0xe5dfd2, ash=0xaca295, shade=0x716960;
const silver=0x98a5a6, bronze=0x988060, gold=0xc0a575, steel=0x485461, ink=0x24313b;
const {min,max,hypot}=Math;
const first=2.98, reveal=.132, shoulder=43.46, upper=44.52, pitch=4.03;
export function avenuelSite(){
  const site=parcelAt(115,'4f413c8a052cbdb6868a9c4e00d546c2ca1d4de252072dd600dcaec50737e2c1');
  assert.ok(site.p.length===32 && Math.abs(site.high-85.5)<.05);
  return site;
}

// Reproduce only the two observed names, with individually modelled plain
// capitals. Looking at the wall from the street reverses the edge tangent.
function capitals(face,p,uv,c,y,H,d,light){
  const a=[[0,0],[.12,0],[.21,.27],[.54,.27],[.63,0],[.75,0],[.44,1],[.31,1]];
  const v=[[0,1],[.13,1],[.375,.19],[.62,1],[.75,1],[.44,0],[.31,0]];
  const e=[[0,0],[.59,0],[.59,.105],[.12,.105],[.12,.465],[.535,.465],[.535,.57],[.12,.57],[.12,.895],[.59,.895],[.59,1],[0,1]];
  const n=[[0,0],[.115,0],[.115,.78],[.58,0],[.70,0],[.70,1],[.585,1],[.585,.22],[.12,1],[0,1]];
  const u=[[0,1],[.12,1],[.12,.31],[.145,.20],[.21,.135],[.34,.10],[.47,.135],[.535,.20],[.56,.31],[.56,1],[.68,1],[.68,.30],[.651,.15],[.54,.04],[.34,0],[.14,.04],[.029,.15],[0,.30]];
  const l=[[0,0],[.58,0],[.58,.105],[.12,.105],[.12,1],[0,1]];
  const letters=[a,v,e,n,u,e,l], advance=g=>max(...g.map(q=>q[0]))+.136;
  let cursor=-(letters.reduce((s,g)=>s+advance(g),0)-.136)/2;
  for(const glyph of letters){
    const loops=glyph===a?[a,[[.24,.37],[.375,.82],[.51,.37]]]:[glyph];
    const [outer,...holes]=loops.map(r=>r.map(([x,y])=>new Vector2(x,y)));
    const pos=([s,t],D)=>p(c-(s+cursor)*H,y+t*H,D);
    const vertices=loops.flat();
    for(const tri of ShapeUtils.triangulateShape(outer,holes))
      face(tri.map(i=>pos(vertices[i],d)),uv(light));
    for(const ring of loops)for(let i=0;i<ring.length;i++){
      const A=ring[i],B=ring[(i+1)%ring.length];
      face([pos(A,d-.095),pos(B,d-.095),pos(B,d),pos(A,d)],silver);
    }
    cursor+=advance(glyph);
  }
}

export async function makeAvenuel(site){
  const {x,z,p:points,high}=site;
  const {uv,png}=avenuelPalette();
  const {face,finish}=retailMesh(id,x,z,{unitsPerMetre:350,roughness:.43,metallic:.08,receiveShadow:true});
  const edges=points.map(([x,z],i)=>{
    const [u,v]=points[(i+1)%points.length], w=hypot(u-x,v-z);
    return {x,z,w,dx:(u-x)/w,dz:(v-z)/w};
  });
  // The existing stepped back wall is retained. Mitre the three street
  // elevations so the angled south corner stays closed from the sidewalk.
  function side(i){
    const {x,z,w,dx,dz}=edges[i];
    function p(t,y,d){
      if(((i===21||i===22)&&t===w) || ((i===22||i===23)&&t===0)){
        const other=edges[t===0?i-1:i+1];
        const h=d/(1+dx*other.dx+dz*other.dz);
        return [x+t*dx+h*(dz+other.dz),y,z+t*dz-h*(dx+other.dx)];
      }
      return [x+t*dx+d*dz,y,z+t*dz-d*dx];
    }
    function panel(a,b,y,Y,d,c){
      assert.ok(a<b && y<Y && a>=0 && b<=w+.001,'invalid panel '+[i,a,b,y,Y]);
      face([p(a,y,d),p(a,Y,d),p(b,Y,d),p(b,y,d)],c);
    }
    function cap(a,b,y,d,D,c){
      face([p(a,y,d),p(b,y,d),p(b,y,D),p(a,y,D)],c);
    }
    function end(a,y,Y,d,D,c){
      face([p(a,y,d),p(a,Y,d),p(a,Y,D),p(a,y,D)],c);
    }
    function rib(a,b,y,Y,d,D,c,under=shade,top=lip){
      panel(a,b,y,Y,D,c);
      cap(a,b,Y,d,D,top);
      cap(a,b,y,D,d,under);
      end(a,y,Y,d,D,under);end(b,y,Y,D,d,under);
    }
    // Continuous ashlar, with the horizontal joints carried around the
    // corner. The projecting restaurant sign remains in front of its shop.
    function wall(a,b,y,Y){
      const count=max(1,Math.round((b-a)/8)), rows=max(1,Math.round((Y-y)/8.2));
      for(let k=0;k<count;k++)for(let j=0;j<rows;j++){
        const at=t=>k+t===count?b:a+(b-a)*(k+t)/count;
        panel(at(0),at(1),y+(Y-y)*j/rows,y+(Y-y)*(j+1)/rows,reveal,uv(y>=shoulder?'stone':'podium'));
      }
    }
    return {w,p,panel,cap,end,rib,wall};
  }

  function podium(i,f){
    const {w,p,panel,cap,rib,wall}=f;
    if(i===22){
      wall(0,27.68,first,6.47);
      wall(28.10,w,first,6.47);
      // A 42 cm reveal behind the projecting blade. The backplate is
      // recessed beyond the sign's minimum clearance of 12 cm.
      panel(27.64,28.14,first,6.47,.074,steel);
      wall(0,w,6.47,shoulder);
    }else wall(0,w,i===23?4.38:4.69,shoulder);
    for(const y of [11.3,15.8,20.3,24.8,29.3,33.8]){
      panel(0,w,y,y+.17,.172,bronze);
      panel(0,w,y-.058,y,.174,ash);
    }
    for(const y of [10.54,33.34,43.12]){
      panel(0,w,y,y+.32,.306,ivory);
      cap(0,w,y,.306,reveal,shade);
      cap(0,w,y+.32,reveal,.306,lip);
      panel(0,w,y-.24,y-.02,.21,shade);
    }
    if(i===22){
      // The two warm lower screens bracket recessed hanging glass above
      // the existing line of playable shop entrances. No ground columns.
      for(const [a,b] of [[0,10.1],[w-10.1,w]]){
        panel(a,b,first,10.28,.237,uv('lattice'));
        panel(a,b,first,first+.105,.30,uv('glow'));
        rib(a,b,first+.12,first+.32,.16,.31,gold,bronze);
      }
      for(const [a,b] of [[10.1,27.68],[28.10,w-10.1]]){
        panel(a,b,first,6.36,.188,uv('gallery'));
        for(let j=0;j<=6;j++){
          const t=a+j*(b-a)/6;
          rib(t-.033,t+.033,first,6.36,.157,.304,steel,bronze);
        }
        rib(a,b,first,first+.136,.15,.35,bronze,steel);
      }
      const a=10.8,b=w-a,mid=w/2;
      panel(a,b,6.68,11.95,.43,uv('lobby'));
      for(let j=0;j<=12;j++){
        const t=a+j*(b-a)/12;
        rib(t-.052,t+.052,6.68,12.01,.385,.548,silver,steel,silver);
        panel(t-.103,t+.103,6.8,7.13,.558,uv('milk'));
      }
      // Steel rim and a shaded underside with small pools of downlight.
      rib(a-.55,b+.55,6.44,6.72,.12,1.57,silver,uv('ceiling'),steel);
      for(let j=0;j<=8;j++){
        const t=a+j*(b-a)/8;
        rib(t-.057,t+.057,6.32,6.44,.22,1.54,steel,bronze,silver);
      }
      panel(a-.48,b+.48,6.485,6.535,1.59,uv('milk'));
      for(const t of [5.4,w-5.4]){
        panel(t-1.33,t+1.33,15,36,.212,uv('aqua'));
        rib(t-1.59,t-1.36,12,38,.132,.31,bronze);
        rib(t+1.36,t+1.59,12,38,.132,.31,bronze);
      }
      // A central seasonal frame, with no borrowed ads, logos or copy.
      const l=mid-7.2,r=mid+7.2;
      panel(l-.47,r+.47,13.78,27.68,.207,ash);
      panel(l,r,14.2,27.26,.268,uv('silk'));
      for(const t of [l,r])rib(t-.11,t+.11,14.11,27.35,.25,.37,bronze);
      for(const y of [14.2,27.26])rib(l-.11,r+.11,y-.094,y+.094,.25,.37,bronze);
      for(const t of [a,b]){
        rib(t-.7,t+.7,12.07,33.16,.135,.322,ivory,ash);
        panel(t-.182,t+.182,12.07,33.16,.354,gold);
      }
      panel(mid-8.02,mid+8.02,29,32.18,.245,ivory);
      capitals(face,p,uv,mid,29.47,2.16,.43,'milk');
      for(let j=0;j<2;j++)panel(6.8,w-6.8,34.33+4.3*j,38.17+4.3*j,.236,uv('floor'));
      for(let j=0;j<=10;j++){
        const t=6.8+j*(w-13.6)/10;
        rib(t-.168,t+.168,34.08,42.8,.204,.363,bronze);
      }
      rib(6.4,w-6.4,38.19,38.55,.192,.45,ivory);
    }else if(i===23){
      // The independent skybridge ends here at t 17.37..22.75. Do not
      // carry a column, balcony, downlight or pilaster through that span.
      panel(0,7.09,4.38,10.31,.237,uv('lattice'));
      panel(0,7.09,4.38,4.52,.30,uv('glow'));
      panel(7.18,10.24,16.51,38.65,.212,uv('aqua'));
      for(const t of [8.08,9.34])rib(t-.235,t+.235,29.36,41.65,.21,.34,gold);
      const a=16.1,b=24.08;
      for(let j=0;j<8;j++){
        const y=5.12+4.03*j;
        const edge=j===5?26.16:y+3.94;
        const base=j===6?30.344:y;
        // Terminate each neighbouring reveal at the steel bridge collar.
        panel(a,b,base,edge,.261,uv('floor',j%2 ? .94:.19,j%2 ? .28:.94));
        if(j!==6)rib(a,b,y,y+.126,.225,.346,gold,steel,bronze);
      }
      panel(a,b,26.16,30.344,.251,uv('gallery'));
      for(const t of [a,b])rib(t-.13,t+.13,5.14,37.25,.19,.374,silver,steel);
      for(const [lo,hi] of [[5.14,26.16],[30.344,37.25]])
        rib(19.96,20.22,lo,hi,.19,.374,silver,steel);
      for(const t of [a-1.26,b+1.26])rib(t-.24,t+.24,5,38,.15,.428,ivory);
      for(let t=26;t<40;t+=3.55)
        panel(t,t+2.4,5.3,10.08,.19,uv('aqua'));
      for(let t=2.5;t<40;t+=4.81){
        if(t>14 && t<26) continue;
        panel(t,t+2.15,37.58,40.54,.22,uv('room2'));
      }
      for(const t of [a,b])rib(t-.18,t+.18,26.17,30.22,.38,.52,steel);
      // Return the narrow illuminated mounting line around the glass link.
      for(const y of [26.16,30.24])rib(a,b,y,y+.104,.316,.48,bronze,shade,gold);
    } else {
      for(let j=0;j<6;j++){
        const y=6.24+j*4.5;
        panel(3.42,w-3.42,y,y+3.12,.21,uv('floor'));
      }
      panel(4.6,w-4.6,34.67,42.51,.207,uv('louvre'));
    }
  }

  function offices(i,f){
    const {w,p,panel,cap,end,rib,wall}=f;
    wall(0,w,shoulder,high);
    const count=i===23?9:11, left=i===23?9.15:1.15, unit=(w-left-1.15)/count;
    for(let j=0;j<count;j++){
      const t=left+unit*(j+.5);
      if(i===22 && j>0 && j<10) continue;
      const black=i===23 && j>=2 && j<=4;
      const a=t-unit*.295, b=t+unit*.295;
      if(black)panel(t-unit*.45,t+unit*.45,upper,80.88,.181,steel);
      for(let k=0;k<9;k++){
        const y=upper+k*pitch+.48, Y=y+2.37;
        const v=(13*j+7*k+11*i+j*k)%17;
        const lit=i===23 && k===1;
        const cell=lit?18+(j%5):v>11?12+(3*j+7*k+i)%12:v;
        panel(a-.096,b+.096,y-.11,Y+.11,.211,ink);
        panel(a,b,y,Y,.247,uv('room'+cell));
        if(i!==21){
          cap(a-.13,b+.13,y,.235,.386,ash);
          panel(a-.13,b+.13,y-.133,y,.386,black?bronze:lip);
          cap(a-.13,b+.13,Y,.385,.235,shade);
          end(a,y,Y,.384,.236,black?ink:ash);
          end(b,y,Y,.236,.384,black?ink:ash);
        }
      }
    }
    if(i===23){
      const a=.35,b=8.64;
      panel(a,b,upper-.6,81.35,.198,uv('fin'));
      for(let j=0;j<=6;j++){
        const t=a+(b-a)*j/6;
        rib(t-.116,t+.116,upper-.58,81.37,.162,.54,silver,steel,ash);
        panel(t-.053,t+.053,upper-.58,81.37,.56,bronze);
      }
      rib(.24,8.76,80.96,82.9,.17,.516,steel,shade,bronze);
      capitals(face,p,uv,4.52,81.18,1.36,.673,'red');
    } else if(i===22) {
      const a=left+unit+.25,b=w-1.15-unit-.25;
      panel(a,b,upper,80.88,.221,uv('court'));
      // Paired window bays. Chamfer the deep piers so lateral sun
      // catches one edge while the opposite reveal stays in shadow.
      const spacing=(b-a)/6;
      for(let j=0;j<=6;j++){
        const t=a+j*spacing;
        const band=(s,d,r,D,c)=>face([p(t+s,upper-.14,d),p(t+s,80.94,d),
          p(t+r,80.94,D),p(t+r,upper-.14,D)],c);
        band(-.84,.213,-.61,.536,ash);
        band(-.61,.536,.61,.536,ivory);
        band(.61,.536,.84,.213,shade);
        rib(t-.117,t+.117,upper-.14,80.94,.53,.634,bronze,shade,gold);
        if(j===6)continue;
        const l=t+.68,r=t+spacing-.68;
        for(let k=1;k<9;k++){
          const y=upper+k*pitch;
          panel(l,r,y-.56,y+.16,.327,ash);
          cap(l,r,y-.56,.327,.217,shade);
          rib(l,r,y-.09,y+.16,.31,.43,ivory,shade,lip);
        }
      }
      rib(a-.85,b+.85,upper-.22,upper+.17,.173,.546,ivory);
    }
    // Parapet medallions and the shadowed ventilation ledge underneath
    // the actual worker roof. No new walkable surface or rooftop billboard.
    for(let j=0;j<count;j++){
      const t=left+unit*(j+.5), r=.534, h=81.84;
      panel(t-r,t+r,h-r,h+r,.231,shade);
      const corners=[[-1,-1],[-1,1],[1,1],[1,-1]].map(([a,b])=>p(t+a*.394,h+b*.394,.286));
      for(let k=0;k<4;k++)
        face([corners[k],corners[(k+1)%4],p(t,h,.565)],[bronze,gold,ash,shade][k]);
    }
    panel(0,w,83.12,high-.34,.182,uv('louvre'));
    for(let j=0;j<count;j++){
      const t=(j+.5)*w/count;
      rib(t-.194,t+.194,83.09,high-.22,.18,.396,ivory);
    }
    for(const [h,l] of [[82.78,.31],[high-.286,.286]]){
      panel(0,w,h,h+l,.456,ivory);
      cap(0,w,h,.456,reveal,shade);
      cap(0,w,h+l,h>84?-.05:reveal,.456,lip);
    }
  }

  for(const i of [21,22,23]){
    const f=side(i);
    podium(i,f);
    offices(i,f);
    if(i!==22){
      const t=i===21?0:f.w;
      f.end(t,4.7,high,t===0?0:reveal,t===0?reveal:0,ash);
    }
  }

  // The stepped party wall faces another parcel. Use a quieter rhythm
  // here, retaining the exact outline instead of spanning the recesses.
  for(let i=0;i<points.length;i++){
    if(i>=21 && i<=23)continue;
    const {w,panel,cap}=side(i);
    panel(0,w,5.2,shoulder,.081,ash);
    panel(0,w,shoulder,high,.081,ivory);
    cap(0,w,high,0,.082,lip);
    if(w>3)for(let k=0;k<9;k++){
      const y=upper+k*pitch+.5;
      panel(.34,w-.34,y,y+2.35,.127,uv('floor'));
    }
  }
  const asset=await finish(await png());
  assert.ok(asset.tris<8200 && asset.buffer.length<216*1024,'Avenuel wall budget');
  return asset;
}

// Pair this exact row with the equivalent guard in build-tower-names.mjs.
// Never overwrite another reconciliation in the same map tile or label file.
function estimatedLabelRemoval(){
  const path=resolve('public/data/tower-names.json');
  const text=readFileSync(path,'utf8'), rows=JSON.parse(text);
  const matches=rows.filter(([x,z,,,,,,n])=>n==='에비뉴엘' && hypot(x-324.2,z-254.2)<45);
  if(!matches.length)return;
  assert.deepEqual(matches,[[324.2,254.2,.967,.256,26.3,25.7,85.6,'에비뉴엘']]);
  assert.equal(text,JSON.stringify(rows)+'\n');
  const s=lstatSync(path);
  assert.ok(s.isFile() && s.nlink===1 && realpathSync(path)===path);
  assert.ok(!process.argv.includes('--check'),'remove estimated Avenuel label');
  if(process.argv.includes('--write'))
    return ()=>writeFileSync(path,JSON.stringify(rows.filter(r=>r!==matches[0]))+'\n');
}

if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const site=avenuelSite(), removeLabel=estimatedLabelRemoval();
  const asset=await makeAvenuel(site);
  installRetail(site,{
    id,name:'에비뉴엘 본점',h:fixed(site.high),r:70,near:650,pre:95,ev:390,
    emissiveNight:1.16,coll:[]
  },asset,null,'Avenuel Main Store');
  removeLabel?.();
}
