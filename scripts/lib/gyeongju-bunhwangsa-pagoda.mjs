// Commons visual references Korea-Gyeongju-Bunhwangsa_seoktap-04.jpg,
// Korea-Gyeongju-Bunhwangsa_seoktap-Diamond_Men-01.jpg, 분황사_모전석탑.jpg.
// Present three-storey silhouette. Approximate masonry, carvings and lighting.
import {markHeritageGlb} from './heritage-watermark.mjs';
import {NodeIO} from '@gltf-transform/core';
import {weld} from '@gltf-transform/functions';
import {execFileSync} from 'node:child_process';
import {addBlob,addBox,addQuad,addStrut,createHeritageBuilder,exportHeritageGlb,mulberry32} from './heritage-park-kit.mjs';
import {stoneWash} from './stone-wash.mjs';
import {finishStone} from './stone-grain.mjs';

const id='gyeongju-bunhwangsa-pagoda',outPath='public/models/heroes/'+id+'.glb';
const b=createHeritageBuilder(),rand=mulberry32(634),both=[-1,1];
const pick=colors=>colors[Math.floor(rand()*colors.length)];
const granite=()=>pick([0xada28d,0x938977,0xc5b9a8,0x89816f,0xb0a490]);
const andesite=()=>pick([0x6c6863,0x857f76,0x635e59,0x555353,0x676262,0x756f6a,0x544d49,0x848079]);
const block=(x,y,z,w,h,d,col)=>addBox(b,x-w/2,x+w/2,y,y+h,z-d/2,z+d/2,col);
const oval=([x,y,z],rx,ry,rz,hex,sub=0)=>addBlob(b,{x,y,z,rx,ry,rz,hex,sub,jit:.071,seed:Math.floor(1000*rand())});
const bar=(p,q,r,color)=>addStrut(b,p,q,r,color);
const ash=0xcab79c,light=0xdbc6a6,grey=0x9b8871;
block(0,-1.62,0,12.94,2.15,12.94,0x888070);
block(0,.53,0,12.56,.085,12.56,0x998e78);
for(const i of both)for(const j of both){
  const x=5.36*i,z=5.36*j;
  const p=(d,y,w=0)=>[x+i*d+j*w,y,z+j*d-i*w];
  block(x,.6,z,1.13,.15,1.13,granite());
  oval(p(-.07,1.095),.422,.494,.427,grey,1);
  oval(p(.147,1.53),.343,.352,.338,0xa69887,1);
  oval(p(.344,1.436),.163,.103,.16,grey,1);
  oval(p(.387,1.53),.099,.069,.099,0x685948,1);
  for(const k of both){
    oval(p(.351,1.477,k*.052),.099,.068,.108,0xab9f8d);
    oval(p(.256,1.68,k*.104),.093,.055,.089,grey);
    oval(p(-.157,.954,k*.206),.236,.253,.202,0x9b8d7c,1);
  }
  for(let i=0;i<10;i++){
    const t=i*Math.PI/5;
    oval(p(.086+.192*Math.cos(t),1.408+.171*Math.cos(t),.267*Math.sin(t)),.126,.142,.134,0x837968);
  }
  for(const s of both){
    oval(p(.07,1.74,s*.178),.112,.136,.111,grey);
    oval(p(.195,1.035,s*.14),.128,.355,.125,grey,1);
    oval(p(.257,.825,s*.157),.139,.12,.14,0xaea18f);
    oval(p(.321,1.605,s*.091),.052,.042,.052,0x51493e);
  }
}

// Ranges in metres, number of surviving courses inferred from the photographs.
const layers=[];
function stack(y,h,n,r,R,style){
  for(let i=0;i<n;i++)layers.push([y+i*h/n,h/n,r+(R-r)*i/Math.max(1,n-1),style]);
}
stack(.615,3.82,34,3.64,3.47,'base');
stack(4.435,.77,7,3.57,4.33,'eave');
stack(5.205,.5,5,4.17,2.94,'slope');
stack(5.705,.78,7,2.72,2.68,'wall');
stack(6.485,.64,6,2.78,3.39,'eave');
stack(7.125,.415,4,3.26,2.29,'slope');
stack(7.54,.58,5,2.12,2.08,'wall');
stack(8.12,.61,6,2.19,2.77,'eave');
stack(8.73,.43,4,2.64,1.85,'slope');
block(0,9.16,0,2.58,.14,2.58,0x655d56);
for(const side of [false,true])for(const s of both){
  const p=(u,y,d)=>side?[d*s,y,-u*s]:[u*s,y,d*s];
  const box=(u,y,d,w,h,t,col)=>block(...p(u,y,d),side?t:w,h,side?w:t,col);
  for(let i=0;i<12;i++)box((i-5.5)*1.05,-.49,6.32,1.044,1.08+.055*rand(),.38+.078*rand(),granite());
  for(const [index,[y,h,r,style]] of layers.entries()){
    const lower=style==='base'&&index<20;
    const next=layers[index+1]?.[2]??1.29;
    const prev=layers[index-1]?.[2]??r;
    function course(l,right){
      const quad=(a,c,d,e,col)=>addQuad(b,a,c,d,e,col);
      const fill=0x383431;
      quad(p(l,y,r),p(right,y,r),p(right,y+h,r),p(l,y+h,r),fill);
      for(let x=l;x<right-.001;){
        const end=right-x<.77?right:x+.34+rand()*.32;
        const d=r+.007+rand()*.018;
        const offset=.005+rand()*.009;
        quad(p(x,y+.006,d),p(end-.012,y+.006,d),p(end-.012,y+h-offset,d),p(x,y+h-offset,d),andesite());
        x=end;
      }
      // Horizontal stone returns close the underside and the stepped roof.
      if(next<r)quad(p(l,y+h,r),p(right,y+h,r),p(right*next/r,y+h,next),p(l*next/r,y+h,next),andesite());
      if(prev<r)quad(p(l,y,r),p(right,y,r),p(right*prev/r,y,prev),p(l*prev/r,y,prev),0x434040);
    }
    if(lower){course(-r,-1.27);course(1.27,r);}
    else course(-r,r);
  }
  // Recess and granite frame. Alternate raised arms on the two door guardians.
  box(0,.61,2.55,2.71,2.28,.32,0x211d18);
  box(0,.615,3.41,2.82,.17,1.67,0xada48e);
  box(0,2.615,3.31,2.84,.265,1.29,ash);
  for(const k of both){
    box(k*.944,.785,3.295,.808,1.83,1.27,ash);
    box(k*.483,.799,3.09,.114,1.8,.771,grey);
    const q=(x,y,d)=>p(k*(.94+x),y,3.92+d);
    const relief=(x,y,d,w,h,t,col,sub=0)=>oval(q(x,y,d),side?t:w,h,side?w:t,col,sub);
    relief(0,1.635,.056,.239,.392,.129,grey,1);
    relief(0,1.852,.079,.24,.216,.142,light,1);
    relief(0,2.225,.084,.167,.224,.118,ash,1);
    relief(0,2.44,.048,.131,.103,.092,grey);
    relief(0,2.207,.197,.033,.062,.043,light);
    relief(0,2.13,.189,.07,.016,.019,0x80684a);
    relief(0,2.105,.167,.087,.049,.035,ash);
    relief(0,2.398,.144,.121,.054,.064,grey);
    bar(q(-.206,1.821,.16),q(.217,1.715,.189),.025,grey);
    relief(0,1.436,.094,.264,.176,.131,ash,1);
    for(const t of both){
      relief(.062*t,2.264,.196,.055,.018,.023,0x74624e);
      bar(q(.03*t,2.278,.2),q(.112*t,2.308,.179),.017,light);
      relief(.156*t,2.191,.128,.04,.088,.044,ash);
      relief(.112*t,1.897,.162,.118,.089,.055,ash);
      relief(.177*t,1.18,.129,.082,.108,.076,ash);
      relief(.137*t,1.246,.069,.117,.217,.106,light,1);
      bar(q(.157*t,1.25,.073),q(.191*t,.926,.092),.071,ash);
      relief(.2*t,.888,.102,.129,.063,.112,grey);
      const raised=t===k;
      const elbow=q(.29*t,raised?1.956:1.658,.093);
      const hand=q((raised?.218:.167)*t,raised?2.257:1.55,.18);
      bar(q(.131*t,1.921,.084),elbow,.079,ash);
      bar(elbow,hand,.057,light);
      oval(hand,.079,.103,.08,ash,1);
    }
    for(let j=0;j<4;j++)bar(q(-.18,1.56+j*.061,.189),q(.175,1.505+j*.061,.193),.018,j%2?light:grey);
  }
}

const stats=await exportHeritageGlb(b,{prefix:id,outPath});
const io=new NodeIO(),doc=await io.read(outPath);
finishStone(doc);
stoneWash(doc,10,12,[.68,.48,.28]);
const mesh=doc.getRoot().listMeshes()[0].listPrimitives()[0];
const pos=mesh.getAttribute('POSITION'),uv=mesh.getAttribute('TEXCOORD_0'),color=mesh.getAttribute('COLOR_0');
for(let i=0;i<pos.getCount();i++){
  const [x,y,z]=pos.getElement(i,[]),[r]=color.getElement(i,[]);
  const u=Math.min(Math.abs(x),Math.abs(z));
  const reveal=Math.max(Math.abs(x),Math.abs(z))<3.55&&y<2.65;
  const gain=(.43+.55*Math.exp(-((u-1)**2)/1.75))*(1-.052*y);
  const [nx,ny,nz]=mesh.getAttribute('NORMAL').getElement(i,[]);
  const shade=Math.max(.18,.6+.27*ny+.22*nz-.14*nx);
  const amount=reveal?.008:gain*(.02+.91*r)*shade;
  uv.setElement(i,[Math.min(.98,amount),.5]);
}
color.setArray(Uint8Array.from(color.getArray(),v=>Math.round(v*255))).setNormalized(true);
await doc.transform(weld());
await io.write(outPath,doc);
execFileSync('node_modules/.bin/gltfpack',['-i',outPath,'-o',outPath,'-kn','-km','-ke','-vp','16','-vt','16','-vn','8']);
markHeritageGlb(id, outPath);
console.log(id,stats.triangles,stats.maxY);
