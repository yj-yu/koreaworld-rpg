// Hanjin Building, main wing. 63 Namdaemun-ro, opposite Myeongdong.
// The existing parcel owns the whole mass, shops, signs, collision and roof.
// This finish starts above the doors and stops inside the current roof line.
// https://www.leeko.com/images/location/location_kr.pdf
// https://www.openstreetmap.org/way/348490622
// https://commons.wikimedia.org/wiki/File:Namdaemun-ro,_Seoul_at_night.jpg
// https://data.si.re.kr/node/44710
// https://blog.naver.com/gajisan365/224422497519
// https://www.doohnews.kr/news/articleView.html?idxno=263
// See the accompanying survey for estimates and the distinction from #30.
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ShapeUtils, Vector2 } from 'three';
import { retailMesh } from './lib/myeong-retail.mjs';
import { fixed, installRetail, parcelAt } from './lib/retail-install.mjs';
import { hanjinGlass } from './lib/hanjin-glass.mjs';

const id='hanjin-main';
const {hypot,max}=Math;
const steel=0xb6bfc1, alloy=0x92a1a9, smoke=0x405466, joint=0x1c303e;
const bottom=4.88, base=12.25, glass=.088;
const fronts=[
  // Edge, glass field, widths of corner screens and counts of fine lights.
  [0,'south',3.87,3.87,[12,14,12]],
  [1,'return',3.87,3.18,[10,12,10]],
  [2,'return',3.18,2.46,[12,12]],
  [3,'return',0,0,[5]],
  [4,'return',0,0,[3]],
  [5,'return',0,0,[3]],
  [6,'stone',0,0,[17]],
  [7,'east',4.28,0,[12,14,12]],
  // The short last segment of the street wall is the southeast corner.
  [8,null,0,0,[]],
];

export function hanjinSite(){
  const site=parcelAt(28,'dfa4d02f6d1900c2e1300d7ebee4b9aa52d55a785ac650c99cbfc6225745bcd0');
  const {p,high}=site;
  const top=high-.055,pitch=(top-base)/20;
  const edges=fronts.map(([i,key,left,right,counts])=>{
    const [x,z]=p[i],[u,v]=p[(i+1)%p.length];
    const w=hypot(u-x,v-z), dx=(u-x)/w, dz=(v-z)/w;
    const count=counts.reduce((s,c)=>s+c,0);
    const end=w-right;
    return {i,x,z,w,dx,dz,key,left,end,count,counts,unit:count?(end-left)/count:0};
  });
  return {...site,edges,top,pitch,bottom,base};
}

// A simple set of raised steel capitals. Only the lettering seen from both
// principal streets is modelled. No logotypes or tenant names are imported.
function letters(face,point,centre,y,uv){
  const H=[[0,0],[.2,0],[.2,.4],[.61,.4],[.61,0],[.81,0],[.81,1],[.61,1],[.61,.59],[.2,.59],[.2,1],[0,1]];
  const A=[[0,0],[.22,0],[.29,.21],[.61,.21],[.68,0],[.9,0],[.56,1],[.34,1]];
  const N=[[0,0],[.2,0],[.2,.64],[.62,0],[.82,0],[.82,1],[.62,1],[.62,.36],[.2,1],[0,1]];
  const J=[[0,.28],[.04,.13],[.13,.04],[.26,0],[.42,0],[.57,.055],[.66,.17],
    [.68,.30],[.68,1],[.47,1],[.47,.30],[.45,.225],[.39,.18],[.3,.17],[.23,.2],[.2,.28]];
  const I=[[0,0],[.43,0],[.43,.15],[.32,.15],[.32,.85],[.43,.85],[.43,1],[0,1],[0,.85],[.11,.85],[.11,.15],[0,.15]];
  const word=[H,A,N,J,I,N],gap=.084;
  const width=shape=>max(...shape.map(p=>p[0]));
  let pen=-(word.reduce((s,g)=>s+width(g),0)+gap*(word.length-1))/2;
  const white=uv('white');
  for(const glyph of word){
    const loops=[glyph];
    if(glyph===A)loops.push([[.35,.39],[.45,.71],[.55,.39]]);
    const [outline,...holes]=loops.map(r=>r.map(([x,y])=>new Vector2(x,y)));
    const vertices=loops.flat();
    const p=([x,v],d)=>point(centre-2.48*(x+pen),y+v*2.58,d);
    for(const tri of ShapeUtils.triangulateShape(outline,holes))
      face(tri.map(j=>p(vertices[j],.79)),white);
    for(const ring of loops) for(let i=0;i<ring.length;i++){
      const a=ring[i],b=ring[(i+1)%ring.length];
      face([p(a,.28),p(b,.28),p(b,.79),p(a,.79)],smoke);
    }
    pen+=width(glyph)+gap;
  }
}

export async function makeHanjin(site){
  const {x,z,edges,top,pitch}=site;
  const {uv,png}=hanjinGlass();
  const {face,finish}=retailMesh(id,x,z,{roughness:.275,metallic:.23,receiveShadow:true});
  function corner(a,b){
    const k=1+a.dx*b.dx+a.dz*b.dz;
    return [(a.dz+b.dz)/k,-(a.dx+b.dx)/k];
  }
  const mitres=edges.map((e,i)=>corner(edges.at(i-1),e));
  for(const edge of edges){
    const {i,x:u,z:v,w,dx,dz,key,left,end,count,counts,unit}=edge;
    const next=(i+1)%edges.length;
    const front=i===0 || i===7;
    // At a shared corner both spans end at the same mitre. Interior bars
    // stay square to the wall, including the slight bend between 7 and 8.
    function p(s,y,d){
      if(s===0 || s===w){
        const a=s===0?i:next;
        return [edges[a].x+mitres[a][0]*d,y,edges[a].z+mitres[a][1]*d];
      }
      return [u+dx*s+dz*d,y,v+dz*s-dx*d];
    }
    function panel(a,b,y,Y,d,c){
      face([p(a,y,d),p(a,Y,d),p(b,Y,d),p(b,y,d)],c);
    }
    function cap(a,b,y,d,D,c){
      face([p(a,y,d),p(b,y,d),p(b,y,D),p(a,y,D)],c);
    }
    function jamb(t,y,Y,d,D,c){
      face([p(t,y,d),p(t,Y,d),p(t,Y,D),p(t,y,D)],c);
    }
    function blade(a,b,y,d,c=alloy,h=.047){
      // A folded blade shows its bright upper surface and a darker return.
      face([p(a,y-h,glass),p(a,y,d),p(b,y,d),p(b,y-h,glass)],smoke);
      face([p(a,y,d),p(a,y+h,glass),p(b,y+h,glass),p(b,y,d)],c);
    }
    function band(a,b,y,Y,d,c){
      cap(a,b,y,d,glass,smoke);
      panel(a,b,y,Y,d,c);
      cap(a,b,Y,glass,d,alloy);
    }

    // All shop signs and the southern convenience-store frontage are lower.
    if(key!=='stone'){
      panel(0,w,bottom,base,glass,uv('plinth',1,1-w/45));
      for(let j=1;j<12;j++)
        blade(0,w,bottom+(base-bottom)*j/12,.32,steel,.061);
    }
    panel(0,w,bottom,bottom+.11,.39,steel);
    cap(0,w,bottom+.11,glass,.39,alloy);
    cap(0,w,bottom,.39,0,i===7?uv('soffit'):smoke);

    // The blue-white strips form ten pairs, separated by two office rows.
    // Only the three exposed corners are illuminated. Between the pairs,
    // every fourth blade projects in relief. The finer slats are baked.
    function screen(a,b,lit){
      const d=pitch*2;
      for(let j=0;j<10;j++){
        const y=base+j*d;
        panel(a,b,y,y+d,glass,uv(lit?'screen0':'screen1'));
        for(let k=4;k<=16;k+=4){
          if(k===16 && j===9)continue;
          blade(a,b,y+d*k/16,.235,alloy,.043);
        }
        if(lit)for(const t of [.085,.138]){
          const m=y+d*t;
          band(a,b,m-.076,m+.076,.309,uv('led'));
        }
      }
    }
    if(!key) screen(0,w,true);
    if(left) screen(0,left,i===0 || i===1 || i===7);
    if(end<w) screen(end,w,i===0);

    if(key==='stone'){
      // The December 2026 view across Young Plaza shows sixteen narrow
      // vertical joints here. The luminous fins end on the avenue side.
      panel(0,w,bottom,top,glass,uv('pier',1,0));
      for(let j=1;j<count;j++){
        const t=w*(j-.38)/(count-.76);
        face([p(t-.019,bottom,glass),p(t-.019,top,glass),p(t,top,.112),p(t,bottom,.112)],0x929ba4);
        face([p(t,bottom,.112),p(t,top,.112),p(t+.019,top,glass),p(t+.019,bottom,glass)],0xb3b8bc);
      }
      for(let floor=-2;floor<20;floor++){
        const y=base+floor*pitch;
        for(const h of [y-.149,y+.149,y+pitch/2])
          blade(0,w,h,.134,0xa6afb7,.028);
      }
    }else if(key){
      // Slim vertical seams run uninterrupted through the glass. The main
      // double mullions have bright front caps and a deeper shadow gap.
      const last=key==='return'?1-count/32:0;
      panel(left,end,base,top,glass,uv(key,1,last));
      for(let floor=1;floor<20;floor++){
        const y=base+floor*pitch;
        blade(left,end,y-.121,.205,steel,.057);
        blade(left,end,y+.121,.204,alloy,.047);
      }
      const major=new Set();
      let total=0;
      for(const n of counts.slice(0,-1))major.add(total+=n);
      for(let j=1;j<count;j++){
        const t=left+unit*j;
        if(major.has(j)){
          panel(t-.25,t+.25,base,top-.16,.218,joint);
          for(const a of [t-.26,t+.086]){
            const b=a+.174;
            panel(a,b,base,top-.16,.426,steel);
            jamb(a,base,top-.16,glass,.426,smoke);
            jamb(b,base,top-.16,.426,glass,alloy);
            cap(a,b,base,.426,glass,smoke);
            cap(a,b,top-.16,glass,.426,steel);
          }
        }else{
          face([p(t-.026,base,glass),p(t-.026,top,glass),p(t,top,.149),p(t,base,.149)],smoke);
          face([p(t,base,.149),p(t,top,.149),p(t+.026,top,glass),p(t+.026,base,glass)],alloy);
        }
      }
      if(front){
        const centre=(left+end)/2,y=top-7.21;
        for(const h of [y+.26,y+2.32])band(centre-6.32,centre+6.32,h,h+.1,.315,joint);
        letters(face,p,centre,y,uv);
      }
    }
    // The joint at the street bend uses its own mitre on edge 8.
    if(i===8){
      panel(0,.128,base,top-.16,.356,steel);
      jamb(0,base,top-.16,glass,.356,smoke);
      jamb(.128,base,top-.16,.356,glass,alloy);
    }
    for(const s of [left,end]){
      if(s===0 || s===w)continue;
      panel(s-.068,s+.068,base,top-.16,.356,steel);
      jamb(s-.068,base,top-.16,glass,.356,smoke);
      jamb(s+.068,base,top-.16,.356,glass,alloy);
    }
    if(key!=='stone')band(0,w,base-.061,base+.06,.353,steel);
    // Keep the streamed roof slab intact and close the reveal from above.
    band(0,w,top-.69,top-.59,.235,alloy);
    panel(0,w,top-.16,top,.329,steel);
    cap(0,w,top-.16,.329,glass,smoke);
    cap(0,w,top,0,.329,alloy);
  }
  const result=await finish(await png());
  assert.ok(result.tris<9000 && result.buffer.length<=216*1024,'Hanjin wall budget');
  return result;
}

async function install(){
  const site=hanjinSite();
  const asset=await makeHanjin(site);
  installRetail(site,{
    id,name:'한진빌딩 본관',h:fixed(site.high),r:41,near:635,pre:100,ev:370,
    emissiveNight:1.36,coll:[]
  },asset,null,'Hanjin Building, Main Wing');
}

if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) await install();
