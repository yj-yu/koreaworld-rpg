// Visual references on Commons: Mireuksaji_Stone_Pagoda_20190506002.jpg,
// 익산_미륵사지_석탑(2019년)_야경.jpg, Temple_Miruksa.jpg, 공주_공산성_금서루.jpg
// and Geumseoru_Gate_Pavilion_of_Gongsanseong_Fortress_(2).jpg.
// Original procedural geometry. Individual courses, heights and lighting estimated.
import {NodeIO} from '@gltf-transform/core';
import {PNG} from 'pngjs';
import {addBlob,addBox,addQuad,addPolyFrustum,addStrut,addTaperedBox,addEntasisPillar,
  createHeritageBuilder,exportHeritageGlb,mulberry32} from './lib/heritage-park-kit.mjs';
import {stoneWash} from './lib/stone-wash.mjs';
import {finishStone} from './lib/stone-grain.mjs';
import {templeRoof,writeTemple} from './lib/sansa-halls.mjs';

const both=[-1,1], pale=0xd2cdbc, grey=0x9d998e, light=0xe2dece;
function stonework(seed){
  const b=createHeritageBuilder({matteOpts:{rough:.92,metal:0},waterOpts:{rough:.89,metal:0}});
  const rand=mulberry32(seed);
  const pick=palette=>palette[Math.floor(rand()*palette.length)];
  const rock=()=>pick([0xaea99d,0xbcb5a2,0xc3bdaf,0xbab9b0,0xd0cbbf,0x93938f]);
  const box=(x,y,z,w,h,d,col)=>addBox(b,x-w/2,x+w/2,y,y+h,z-d/2,z+d/2,col,0,{bottom:y>1.4});
  const bar=(a,d,r,col)=>addStrut(b,a,d,r,col);
  return {b,rand,pick,rock,box,bar};
}

async function pagoda(east){
  const id=east?'iksan-mireuksa-east-pagoda':'iksan-mireuksa-pagoda';
  const {b,rand,pick,rock,box,bar}=stonework(east?1993:639);
  const ash=()=>east?pick([light,pale,0xdbd7cc]):rock();
  const block=(y,w,h,col)=>box(0,y,0,w,h,w,col);
  // Four flights meet the first-storey stone corridors.
  block(-1.5,12.4,1.68,grey);
  block(.18,11.84,.85,grey);
  block(1.03,12.24,.23,pale);
  for(const side of [false,true])for(const s of both){
    const p=(u,y,d)=>side?[s*d,y,u]:[u,y,s*d];
    const place=(u,y,d,w,h,t,c)=>box(...p(u,y,d),side?t:w,h,side?w:t,c);
    for(let i=-5;i<=5;i++)place(i*1.075,.19,5.932,1.064,.834,.15,ash());
    for(let i=0;i<6;i++)place(0,-.32,6.29+i*.34,2.68,1.58-(i+1)*.18,.34,i%2?pale:light);
    for(const k of both){
      const u=k*1.43;
      bar(p(u,1.31,6.09),p(u,.22,8.15),.143,pale);
      place(u,.02,8.13,.36,.27,.34,pale);
    }
  }
  for(const s of both)for(const t of both){
    // Worn corner stones, approximated as a low irregular silhouette.
    if(!east){
      const x=s*6.49,z=t*6.49;
      box(x,-.33,z,.81,.56,.78,grey);
      addBlob(b,{x,y:.49,z,rx:.34,ry:.39,rz:.32,hex:0xab9f84,jit:.13,sub:1});
      addBlob(b,{x:x+s*.048,y:.794,z:z+t*.054,rx:.205,ry:.176,rz:.196,hex:0xb2aa9b,jit:.12,sub:1});
    }
    const x=s*2.87,z=t*2.87;
    box(x,1.26,z,2.98,2.76,2.98,grey);
    for(const side of [false,true])for(let j=0;j<3;j++){
      const a=s*(1.92+j*.96);
      box(side?s*4.36:a,1.28,side?t*Math.abs(a):t*4.36,side?.23:.944,2.68,side?.944:.23,ash());
    }
    for(const i of [1.42,4.38])for(const j of [1.42,4.38]){
      const px=i*s,pz=j*t;
      box(px,1.26,pz,.86,.14,.86,pale);
      addTaperedBox(b,px-.38,px+.38,pz-.38,pz+.38,px-.31,px+.31,pz-.31,pz+.31,1.4,3.75,ash());
      box(px,3.75,pz,.88,.27,.88,pale);
    }
  }
  block(1.26,1.08,2.76,grey);
  // The west and south masonry broke away. Only the northeastern portions
  // of the upper eaves and their original column lines survive.
  function roof(y,r,h,broken){
    const start=broken ? -.08 : -1;
    const end=broken ? .08 : 1;
    const point=(u,v,dy)=>{
      const t=Math.max(Math.abs(u),Math.abs(v));
      const lift=h*(.13*t**4+.115*(u*v)**4);
      return [u*r,y+lift+dy,v*r];
    };
    const n=broken?6:10;
    for(let i=0;i<n;i++)for(let j=0;j<n;j++){
      const u=start+(1-start)*i/n,v=-1+(end+1)*j/n;
      const du=(1-start)/n,dv=(end+1)/n;
      const corners=[[u,v],[u,v+dv],[u+du,v+dv],[u+du,v]];
      const color=ash(),thick=h*(.27+.025*rand());
      const upper=corners.map(([a,d])=>point(a,d,thick+.36*h*(1-Math.max(Math.abs(a),Math.abs(d)))));
      const lower=corners.map(([a,d])=>point(a,d,0));
      addQuad(b,...upper,color);
      addQuad(b,...lower,grey);
      for(const [k,outer] of [i===0,j===n-1,i===n-1,j===0].entries()){
        if(outer)addQuad(b,lower[k],lower[(k+1)%4],upper[(k+1)%4],upper[k],color);
      }
    }
  }
  let floor=4.02;
  const tops=east?[5.8,8.35,10.71,12.91,15,16.97,18.8,20.53,22.16]:[5.64,7.86,9.8,11.56,13.1,14.5];
  for(const [level,top] of tops.entries()){
    const broken=!east&&level>=2;
    const r=(east?6.37:6.22)-level*(east?.53:.55);
    const h=top-floor, body=r*.762, offset=broken?body*.45:0;
    const course=(w,y,d,c)=>box(offset,y,-offset,2*(w-offset),d,2*(w-offset),c);
    if(level){
      course(body,floor-.08,h*.55+.09,grey);
      for(const side of [false,true])for(const s of both){
        if(broken && (side?s<0:s>0))continue;
        for(let j=0;j<(broken?3:6);j++){
          const u=(j+.5)*body/3-(broken?0:body);
          box(side?s*body:u,floor,side?-u:s*body,side?.158:body/3-.018,h*.49,side?body/3-.018:.158,ash());
        }
        for(const j of broken?[1,3]:[-3,-1,1,3]){
          const u=j*body*.31;
          box(side?s*body:u,floor,side?-u:s*body,.34,h*.51,.34,pale);
        }
      }
    }
    const base=level?floor+.49*h:floor;
    const step=(floor+.73*h-base)/3;
    for(let k=0;k<3;k++)course(body+r*(.039+.047*k),base+k*step,step+.012,k===1?ash():pale);
    roof(floor+.71*h,r,.49*h,broken);
    if(level<tops.length-1)course(r*.739,top-.218*h,.218*h,ash());
    floor=top;
  }
  if(!east){
    // Irregular, receding courses on the exposed western and southern faces.
    for(let row=0;row<15;row++){
      const t=row/15,y=7.8+row*.438,lo=-3.91+3.75*t,hi=2.94-1.21*t;
      const n=Math.ceil((hi-lo)/.91),size=(hi-lo)/n;
      const breaks=Array.from({length:n+1},(_,i)=>lo+i*size+(i===0||i===n?0:(rand()-.5)*.34));
      for(let i=0;i<n;i++)for(let j=0;j<n;j++){
        const x=(breaks[i]+breaks[i+1])/2,z=-(breaks[j]+breaks[j+1])/2;
        if(x>.15&&z<-.15)continue;
        const col=pick([grey,rock(),0x908777,0xb3a88f,0xb5b4ac]);
        const w=breaks[i+1]-breaks[i],d=breaks[j+1]-breaks[j];
        const dx=i===0?rand()*.29:0,dz=j===0?rand()*.28:0;
        addTaperedBox(b,x-w/2+dx,x+w/2-.012,z-d/2,z+d/2-dz-.012,
          x-w/2+dx+.053,x+w/2-.014,z-d/2+.014,z+d/2-dz-.058,
          y,y+.443+.035*rand(),col);
      }
    }
  }else{
    block(22.05,2.13,.43,pale);
    const ring=(y,h,r,t,col)=>addPolyFrustum(b,{cx:0,cz:0,y0:y,y1:y+h,r0:r,r1:t,sides:24,hex:col});
    ring(22.48,.45,.91,.56,grey);
    ring(22.93,.54,.69,.47,pale);
    ring(23.47,3.91,.22,.068,0x95723d);
    for(let i=0;i<9;i++)ring(23.54+i*.398,.145,.77-.05*i,.7-.05*i,0xb98e4d);
    ring(27.38,.42,.18,.012,0xd5b065);
  }
  const outPath='public/models/heroes/'+id+'.glb';
  const stats=await exportHeritageGlb(b,{prefix:id,outPath});
  const io=new NodeIO(),doc=await io.read(outPath);
  stoneWash(doc,30,12,[1,.88,.74]);
  finishStone(doc);
  const prim=doc.getRoot().listMeshes()[0].listPrimitives()[0];
  const tex=prim.getMaterial().getEmissiveTexture(),png=PNG.sync.read(tex.getImage());
  for(let i=128;i<256;i++){
    png.data[i*4+1]*=.59;
    png.data[i*4+2]*=.28;
  }
  tex.setImage(PNG.sync.write(png));
  const pos=prim.getAttribute('POSITION'),uv=prim.getAttribute('TEXCOORD_0');
  for(let i=0;i<pos.getCount();i++){
    const [x,y,z]=pos.getElement(i,[]);
    const radius=Math.max(Math.abs(x),Math.abs(z));
    const center=Math.min(Math.abs(x),Math.abs(z));
    const inside=y>=1.26&&y<=4.02&&center<1.65&&radius<4.34;
    const step=radius>6.12&&center<1.38&&y>0&&y<1.2;
    let amount=uv.getElement(i,[])[0]*(east ? .19 : .305);
    if(inside)amount=(east ? .35 : .8)*(.99-.114*radius);
    if(step)amount+=y*(east ? .02 : .065);
    uv.setElement(i,[Math.min(.99,amount),inside||step ? .75 : .25]);
  }
  await io.write(outPath,doc);
  console.log(id,stats.triangles,stats.maxY);
}

// An id as the only argument rebuilds that one landmark.
const only=process.argv[2];
if(!only||only==='iksan-mireuksa-pagoda')await pagoda(false);
if(!only||only==='iksan-mireuksa-east-pagoda')await pagoda(true);

async function gate(){
  const id='gongju-gongsanseong-geumseoru';
  const {b,rand,pick,box,bar}=stonework(1993);
  const green=0x326255,oak=0x8b3c27,blue=0x426575,gold=0xd49948;
  const masonry=()=>pick([0x8c7a5c,0x9b8a69,0x7c6c53,0xa8936c,0x6f6554,0xb0a17e,0x857a68,0x94805c]);
  const uv=[];
  const tile=(a,d,e,f,side)=>{
    addQuad(b,a,d,e,f,0xffffff,1);
    for(const [x,,z] of [a,d,e,f])uv.push(...(side?[z/2,x/2]:[x/2,z/2]));
  };
  // Heading, plan and the second opening follow the satellite view: the path
  // passes the wall 8 m north of the pavilion (to its left from outside), and
  // a smaller timber door stands above the bank below the pavilion itself.
  // The wall climbs with the hill to the south, to the viewer's right.
  const line=pts=>x=>{
    let i=1;
    while(i<pts.length-1&&x>pts[i][0])i++;
    const [a,p]=pts[i-1],[d,q]=pts[i];
    return p+(q-p)*(x-a)/(d-a);
  };
  const crest=line([[-22,3.3],[-10.4,4.05],[-5.4,5.4],[5.4,5.4],[22,8.7]]);
  const foot=line([[-22,-1.9],[0,-2.2],[10,-1.2],[22,1.2]]);
  const FRONT=2.7;
  // Courses of rough local stone, cut along the sloping top of the wall.
  function wall(left,right,back,bottom,top){
    const low=bottom??Math.min(foot(left),foot(right)),high=x=>top??crest(x);
    const n=Math.ceil((Math.max(high(left),high(right))-low)/.37);
    for(const s of both)for(let i=0;i<n;i++){
      const y=low+i*.37;
      let x=left;
      while(x<right-.01){
        const step=(s>0?1:1.7)*(.52+rand()*.62),w=right-x<step+.6?right-x:step,l=x+.012,r=x+w-.012;
        x+=w;
        const yl=Math.min(y+.355,high(l)),yr=Math.min(y+.355,high(r));
        if(yl<y+.03||yr<y+.03)continue;
        const col=masonry(),f=s>0?FRONT:back;
        if(s<0){addQuad(b,[l,y,f],[l,yl,f],[r,yr,f],[r,y,f],col);continue;}
        const o=f+.03+rand()*.075+.022*Math.max(0,5-y);
        addQuad(b,[l,y,o],[r,y,o],[r,yr,o],[l,yl,o],col);
        addQuad(b,[l,yl,o],[r,yr,o],[r,yr,f],[l,yl,f],col);
        addQuad(b,[l,y,f],[l,y,o],[l,yl,o],[l,yl,f],col);
        addQuad(b,[r,y,o],[r,y,f],[r,yr,f],[r,yr,o],col);
      }
    }
    // Mortar core behind the stones and the trodden earth on the wall walk.
    const joint=0x6d614c,k=.012,hl=high(left)-.02,hr=high(right)-.02;
    addQuad(b,[left,low,FRONT-k],[right,low,FRONT-k],[right,hr,FRONT-k],[left,hl,FRONT-k],joint);
    addQuad(b,[right,low,back+k],[left,low,back+k],[left,hl,back+k],[right,hr,back+k],joint);
    addQuad(b,[left,low,back],[left,low,FRONT],[left,hl,FRONT],[left,hl,back],joint);
    addQuad(b,[right,low,FRONT],[right,low,back],[right,hr,back],[right,hr,FRONT],joint);
    addQuad(b,[left,hl+.02,FRONT+.05],[right,hr+.02,FRONT+.05],[right,hr+.02,back],[left,hl+.02,back],0xb59d78);
    const m=Math.max(1,Math.round((right-left)/1.35));
    for(let i=0;i<m;i++){
      const x=left+(i+.5)*(right-left)/m;
      box(x,high(x)-.08,FRONT-.2,(right-left)/m-.03,.3+rand()*.08,.5,masonry());
    }
  }
  const PASS=-8.1,W=1.75,IN=-1.6;
  for(const [l,r] of [[-22,-18],[-18,-14],[-14,PASS-W],[PASS+W,-5.4],[5.4,9.5],[9.5,13.6],[13.6,17.8],[17.8,22]])wall(l,r,IN);
  wall(-5.4,-1.1,-2.7,-2.2);
  wall(1.1,5.4,-2.7,-2.2);
  wall(-1.1,1.1,-2.7,4.3);
  wall(-1.1,1.1,-2.7,-2.2,1.55);
  box(0,1.55,-2.2,2.2,2.75,.9,0x8c7a5c);
  wall(PASS-W,PASS+W,IN,3.25);
  // Long granite lintel and jambs of the path opening.
  box(PASS,2.75,(FRONT+IN)/2,5.1,.5,FRONT-IN+.5,pale);
  for(const s of both)for(let i=0;i<8;i++)
    box(PASS+s*(W+.16),-1.25+i*.5,(FRONT+IN)/2,.62,.49,FRONT-IN+.3-.05*(i%2),i%2?pale:0xbab5ab);
  // Timber door under the pavilion, lintel, jambs and sill.
  box(0,3.88,2.5,3.7,.44,.72,pale);
  for(const s of both){
    box(s*1.22,1.55,2.45,.36,2.33,.74,0xbab5ab);
    box(s*.5,1.6,1.7,.97,2.28,.1,0x7a3324);
    for(let j=0;j<3;j++)box(s*.5,1.8+j*.8,1.77,.95,.1,.05,0x3f3530);
  }
  box(0,1.4,2.55,2.9,.18,.8,pale);
  // Grass bank from the foot of the door down to the slope.
  const bank=[[-5.6,.2,.4],[-3,1.1,2.6],[0,1.45,3.6],[4,1.6,3.6],[9,2.1,3.4],[15,3.2,3],[22,4.6,2]];
  for(let i=1;i<bank.length;i++){
    const [x0,y0,d0]=bank[i-1],[x1,y1,d1]=bank[i];
    const a=[x0,foot(x0)-.4,FRONT+d0+1.2],d=[x1,foot(x1)-.4,FRONT+d1+1.2];
    const e=[x1,y1-.65,FRONT+d1*.55],f=[x0,y0-.65,FRONT+d0*.55];
    addQuad(b,a,d,e,f,0x74704a);
    addQuad(b,f,e,[x1,y1,FRONT],[x0,y0,FRONT],0x827d53);
  }
  // Upright banners along the inner edge of the walk.
  for(const x of [-20,-16,-12.2,9,13.4,17.6]){
    const y=crest(x);
    bar([x,y,-1],[x,y+3,-1],.035,0x4d382a);
    for(const [t,h,col] of [[.95,.3,oak],[1.25,1.3,0xc98a4b],[2.55,.3,oak]]){
      addQuad(b,[x+.04,y+t,-1],[x+.8,y+t,-.9],[x+.8,y+t+h,-.9],[x+.04,y+t+h,-1],col);
      addQuad(b,[x+.8,y+t,-.9],[x+.04,y+t,-1],[x+.04,y+t+h,-1],[x+.8,y+t+h,-.9],col);
    }
  }
  box(0,5.4,0,10.3,.18,5,0x715035);
  const X=4.4,Z=2.02,H=8.3,E=9.5;
  for(const side of [false,true])for(const s of both){
    const U=side?Z:X,V=side?X:Z,count=side?2:3;
    const p=(u,y,d)=>side?[s*(V+d),y,-s*u]:[s*u,y,s*(V+d)];
    const block=(u,y,d,w,h,t,col)=>box(...p(u,y,d),side?t:w,h,side?w:t,col);
    for(let i=0;i<=count;i++){
      if(side&&(i===0||i===count))continue;
      const [x,,z]=p(U*(2*i/count-1),0,0);
      box(x,5.74,z,.68,.19,.68,pale);
      addEntasisPillar(b,x,z,5.93,H,.213,.231,.18,oak,8);
    }
    for(const y of [5.88,6.42])block(0,y,.17,2*U+.36,.13,.12,green);
    for(let i=0;i<=count*8;i++)block(U*(i/(count*4)-1),5.94,.17,.074,.51,.07,oak);
    block(0,H,0,2*U+.38,E-H,.31,oak);
    for(let j=0;j<4;j++)block(0,H-.17+j*.35,.16+.13*j,2*U+.43,.16,.28,[green,blue,gold,green][j]);
    for(let j=0;j<=3*count;j++){
      const u=U*(2*j/(3*count)-1);
      for(let k=0;k<3;k++){
        const d=.27+.32*k,y=H-.31+k*.405;
        block(u,y,d,.173,.224,.59,green);
        block(u,y+.17,d,.47+.19*k,.13,.26,k===1?oak:blue);
        block(u,y+.052,d+.299,.126,.12,.024,gold);
      }
      bar(p(u,H+.25,.4),p(u,E-.1,1.38),.09,green);
    }
  }
  box(0,E-.21,0,9,.2,4.2,0x62523b);
  for(let i=-4;i<=4;i++)box(i,E-.36,0,.16,.15,4.15,green);
  box(0,7.25,2.58,2.48,.84,.23,0x32231b);
  addQuad(b,[-1.18,7.3,2.707],[1.18,7.3,2.707],[1.18,8.04,2.707],[-1.18,8.04,2.707],0xffffff,2);
  templeRoof({b,bar,tile,small:false,X,Z,H,E,green,oak,rafters:20,hipWidth:2.2},false,6.2,3.72,11.75);
  const stats=await writeTemple({b,id,uv,labels:['樓西錦'],F:5.56,baseLight:(x,y,z)=>Math.abs(x+8.1)<2.6||Math.abs(x)<2.2&&z<3.6 ? .98 : .48});
  console.log(id,stats.triangles,stats.maxY,stats.bytes);
}
if(!only||only==='gongju-gongsanseong-geumseoru')await gate();
