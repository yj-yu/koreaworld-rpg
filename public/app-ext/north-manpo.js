// Manpo, above the road opposite Boldung Island. The two alignments
// are independent. See NORTH_PHOTOS.md for the two river views, the
// seasonal Sentinel comparison and the limits of the reconstruction.
import { footprint, workshop, plotHeight } from './north-display-kit.js';

const {PI,min,max,abs,round,floor,cos,sin,hypot}=Math;
const rad=PI/180;
const white=0xffffff,milk=0xfff8ee,pearl=0xf4e5d7,cream=0xf2d6c4;
const peach=0xf6baa1,rose=0xe49982,terra=0xc77c65,stone=0xa49286,umber=0x7b6456;
const dark=0x423d3b,metal=0x654b41,green=0x426257,shale=0x5d7476;
const coral=0xdf886f,rust=0x994f43,poppy=0xb56755;
const height=304,blank=[209,124,0,0];
const roofing=[4,4,199,90],rail=[4,102,199,46],blocks=[4,156,199,60];
const district=[4,282,199,18],masonry=[4,224,199,51],render=[214,120,94,38],kernels=[214,166,94,48],slabs=[214,222,142,24],slope=[214,253,294,47];
const pane=[214,4,92,108],curtain=[314,4,92,108],door=[414,4,54,108],slit=[476,4,31,108];
const plume=[316,120,192,94],fence=[364,222,144,24];
const finishes=[white,0xe1edf5,0xffe9ce,0xe5f1ea,0xf4e3db];

// One linear-filtered sheet for the standing seams, reveal shadows,
// small windows, open ironwork, perforated blocks and willow sprays.
function* palette(T){
  const pixels=new Uint8Array(512*height*4).fill(255);
  const clamp=t=>min(255,max(0,t));
  const seam=t=>abs(t-round(t));
  function paint([x,y,w,h],shade){
    for(let j=-3;j<h+3;j++)for(let i=-3;i<w+3;i++){
      const k=((height-1-y-j)*512+x+i)*4;
      const u=min(w-.5,max(.5,i+.5))/w,v=min(h-.5,max(.5,j+.5))/h;
      const grain=((abs(13*i*j+427*i-134*j)+19)%53-26)*.28;
      const [r,g,b,a=255]=shade(u,v,grain);
      pixels[k]=clamp(r);pixels[k+1]=clamp(g);pixels[k+2]=clamp(b);pixels[k+3]=a;
    }
  }
  paint(roofing,(u,v,g)=>{
    const wave=u*21-round(u*21),line=seam(4*v);
    const d=abs(wave)<.08?-40:abs(wave)<.19?19:3*cos(6*wave);
    const s=232+g+d-(line<.033?16:0)+4*cos(7*u+8*v);
    return [s,s,s];
  });
  paint(rail,(u,v,g)=>{
    const x=seam(u*13),end=v<.08||v>.91;
    const link=abs(v-.24)<.031||abs(v-.72)<.031;
    const ring=abs(hypot(2.32*x,(v-.475)*3.65)-.68)<.128;
    if(!end&&!link&&!ring&&x>.073)return [73,57,53,0];
    const s=(v<.041||x<.04?56:0)+(link?13:0)+g;
    return [94+s,72+s,64+s];
  });
  yield;
  for(const section of [pane,curtain,door,slit])paint(section,(u,v,g)=>{
    const wide=section===pane||section===curtain;
    const dx=min(u,1-u),dy=min(v,1-v);
    if(dx<.017||dy<.014)return [59,50,47];
    if(section===door&&v>.49&&dx>.073){
      const groove=min(abs(v-.57),abs(v-.86),abs(dx-.142));
      const s=groove<.016?-21:7*sin(u*42+v)+g;
      return [99+s,69+s,53+s];
    }
    const mullion=wide&&(abs(u-.305)<.018||abs(u-.695)<.018);
    if(dx<(wide?.052:.104)||dy<.046||mullion||abs(v-.29)<.018){
      const s=(v<.082?-42:dx<.03?-34:0)+g*.6;
      return section===door?[129+s,94+s,71+s]:[239+s,232+s,220+s];
    }
    const glow=section===curtain?46:0;
    if(v>.31&&section===curtain&&dx<.205+.08*cos(6*v)){
      const s=21*sin(98*u+3*v)+g;
      return [199+s,178+s,153+s];
    }
    const sky=12*cos(v*7+u*4)+9*sin(v*9+u*8)+g*.45;
    const s=glow*.42+sky+((v<.26||u>.68)?16:0)-(v<.11?37:0);
    return [45+s,63+s,73+s];
  });
  yield;
  paint(blocks,(u,v,g)=>{
    const x=seam(u*10),y=seam((v-.14)*2.78);
    const rim=v<.126||v>.871;
    if(!rim&&x>.106&&y>.102)return [143,128,116,0];
    const s=(rim?(v<.05?248:209):x<.04||y<.043?226:172)+g;
    return [s,s-2,s-6];
  });
  paint(render,(u,v,g)=>{
    const s=248+g*.7-29*max(0,1-v*7)-12*max(0,6*v-5)+1.5*sin(21*u+9*v);
    return [s,s,s];
  });
  paint(masonry,(u,v,g)=>{
    const row=floor(v*6),x=seam(u*9+row*.43),y=seam(v*6);
    const s=210+g*2+13*cos(5*floor(u*9+row*.43)+21*row)-((x<.027||y<.056)?42:0);
    return [s+5,s+3,s];
  });
  paint(fence,(u,v,g)=>{
    // A hairline splits the two triangular facets of the mint diamonds.
    const a=u*5,b=v*1.64+.164;
    const x=floor(a+b)+floor(a-b);
    const edge=min(seam(a+b),seam(a-b));
    const mint=abs(x)%2;
    const tilt=a-floor(a)-.5;
    const s=mint?(tilt>0?52:33):4;
    const cut=min(1,max(0,(edge-.014)*10));
    if(v<.058||v>.935)return [240+g,241+g,232+g];
    const r=mint&&seam(a)<.033?.53:cut;
    return [78+(164-s*1.41)*r+g,88+(155-s*.83)*r+g,96+(142-s*.671)*r+g];
  });
  // Stagger, rotate and overlap cobs on a bed of dry husks.
  const cobs=[];
  for(let j=0;j<7;j++)for(let i=0;i<10;i++){
    const k=i+10*j,phi=cos(k*31.3)*1.191+sin(9*k);
    cobs.push([i+.5+.41*cos(42*k),j+.5+.37*sin(15*k),cos(phi),sin(phi),cos(4.6*k)]);
  }
  paint(kernels,(u,v,g)=>{
    let best=1,t=0,f=0;
    for(const [a,b,c,s,h] of cobs){
      const x=u*10-a;
      if(abs(x)>1.12)continue;
      const y=(v*7-b)*.727;
      if(abs(y)>1.12)continue;
      const l=x*c+y*s,w=(x*s-y*c)*2.13;
      const d=l*l+w*w;
      if(d<best){best=d;t=h;f=l;}
    }
    const shine=26*t-44*best+(seam(f*5)<.17?-13:6)+g*1.77;
    return best<1?[255+shine,199+shine,100+shine+t*24]:[169+g*2,98+g*1.73,44+g];
  });
  paint(slabs,(u,v,g)=>{
    const a=v*2,b=u*10+(floor(a)%2)*.5;
    const l=seam(a)<.06||seam(b)<.045;
    const s=222+g*1.51+9*sin(29*floor(b)+13*floor(a))-(l?42:0);
    return [s+4,s+2,s];
  });
  yield;
  paint(slope,(u,v,g)=>{
    const t=v*8+sin(u*8)*.107+.026*sin(u*61+13*v);
    const tuft=cos(328*u+8*t)*13+sin(717*u+13*v)*9+2*g;
    const shade=195+tuft+26*cos(2*PI*t)+11*sin(u*28+11*v);
    const worn=min(u,1-u)<.012||v<.035||1-v<.034;
    const s=worn?163+g*2:shade;
    return [s*.98,s,s*.839];
  });
  // Only a long white panel with red paint can be made out across
  // the river. Letter it with the place name, not a guessed slogan.
  const glyphs=[
    [[0,1,7,1],[0,1,0,7],[7,1,7,7],[0,7,7,7],[10.5,.25,10.5,9],[10,4,14,4],[2,10,2,13],[2,13,12,13]],
    [[.5,.5,13,.5],[3,.5,3,7],[10.5,.5,10.5,7],[.5,7,13,7],[6.75,9,6.75,13],[0,13,14,13]],
    [[5,.5,4,5],[4,5,0,12],[4,5,9,11.5],[13,.25,13,13]]
  ];
  paint(district,(u,v,g)=>{
    const x=u*199-99.5,y=v*18-2;
    let ink=abs(x)>39&&abs(x)<96&&min(abs(y-5),abs(y-8))<1;
    if(abs(x)<39){
      const i=round(x/26)+1,a=x-26*(i-1)+6.9;
      for(const [l,b,r,t]of glyphs[i]){
        const p=r-l,q=t-b;
        const k=max(0,min(1,((a-l)*p+(y-b)*q)/(p*p+q*q)));
        if((a-l-p*k)**2+(y-b-q*k)**2<1.227)ink=true;
      }
    }
    const m=g+7*cos(49*u)-6*v;
    return ink?[180+m,37+m,36+m]:[243+m,238+m,219+m];
  });
  yield;
  willowMap(pixels);
  const map=new T.DataTexture(pixels,512,height);
  map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=true;
  map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;
  map.needsUpdate=true;
  return map;
}

// Each spray grows from a bent switch. Hanging outer leaves are
// separated by open sky even when seen against the upper balconies.
function willowMap(data){
  const [x,y,w,h]=plume;
  let seed=142;
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  function dot(i,j,t,a=255){
    i=round(i);j=round(j);
    if(i<-3||i>=w+3||j<-3||j>=h+3)return;
    const k=((height-1-y-j)*512+x+i)*4;
    data[k]=t;data[k+1]=t;data[k+2]=t*.93;data[k+3]=a;
  }
  for(let i=-3;i<w+3;i++)for(let j=-3;j<h+3;j++)dot(i,j,170,0);
  // Clusters bow away from a fork. Keep the longer tips close to
  // vertical, with smaller scalloped clusters and sky between them.
  for(let n=0;n<9;n++){
    const r=(n-4+rand()*.629-.3)/4.65;
    const x0=w*(.5+.405*r);
    const start=4+rand()*12+11*r*r;
    const fall=(h-6-start)*(.523+rand()*.477)*(1-.257*r*r);
    const tone=round(152+97*rand());
    const swing=rand()*2*PI;
    for(let i=-2;i<=2;i++){
      const b=start+rand()*11;
      const end=b+fall*(.566+.434*rand())-2*abs(i);
      const tip=tone*(.791+.205*rand());
      for(let j=b;j<end;j+=.8){
        const t=(j-b)/(end-b);
        const x=x0+i*(.945+2.24*t)+5.64*sin(swing+4*t)+8*r*t;
        dot(x,j,tip*.735,t>.75?152:233);
        if(rand()<.37)continue;
        const vx=rand()*2-1,span=1.5+3*rand()*(1-.433*t);
        const leaf=tip*(.864+.198*rand());
        for(let a=0;a<span;a+=.86){
          dot(x+vx*a,j+a,leaf);
          if(a<span*.67)dot(x+vx*a+.77,j+a,leaf*.958);
        }
      }
    }
  }
}
// Roof edges and ribs are actual profiles. UV strips run down
// each roof face so a change of pitch doesn't turn the seams round.
function rod(kit,a,b,w,col){
  const [x,y,z]=a,dx=b[0]-x,dy=b[1]-y,dz=b[2]-z;
  const t=hypot(dx,dz),r=w*.5;
  const ax=t?-dz*r/t:r,az=t?dx*r/t:0,s=hypot(t,dy);
  const bx=dy*az/s,by=-r*t/s,bz=-dy*ax/s;
  const at=(p,k,l)=>[p[0]+k*ax+l*bx,p[1]+l*by,p[2]+k*az+l*bz];
  const q=[[1,0],[0,1],[-1,0],[0,-1]];
  for(let i=0;i<4;i++){
    const f=q[i],g=q[(i+1)%4];
    kit.face(at(a,...f),at(b,...f),at(b,...g),at(a,...g),col,null,.84);
  }
}

function hip(kit,x,h,z,w,d,rise,col,tip=.65,band=milk){
  const {face,box}=kit;
  const a=x-w*.5,b=x+w*.5,f=z+d*.5,r=z-d*.5;
  const e=min(d*tip*.5,w*.45);
  const p=[a+e,h+rise,z],q=[b-e,h+rise,z];
  const A=[a,h,f],B=[b,h,f],C=[b,h,r],D=[a,h,r];
  face(A,B,q,p,col,roofing);face(C,D,p,q,col,roofing);
  face(D,A,p,null,col,roofing);face(B,C,q,null,col,roofing);
  for(const [u,v]of [[A,p],[B,q],[C,q],[D,p],[p,q]])rod(kit,u,v,.151,band);
  box(x,h-.111,z,w+.012,.215,d+.012,band);
  box(x,h-.248,z,w-.43,.137,d-.4,pearl);
}

// Two independent planes on the west end. A high row of small
// panes spans the step, between the rakes of the red metal sheets.
function split(kit,h){
  const {face,front,box}=kit;
  box(0,h-.132,0,21,.271,12.04,pearl);
  for(const [a,b,lo,hi]of [[-10.52,4.42,.16,3.81],[4.22,10.54,1.59,.09]]){
    const A=[a,h+lo,6.05],B=[b,h+hi,6.05],C=[b,h+hi,-6.05],D=[a,h+lo,-6.05];
    face(A,B,C,D,coral,roofing);
    for(const s of [-1,1]){
      const u=5.75*s;
      face([a,h-.025,u],[b,h-.025,u],[b,h+hi,u],[a,h+lo,u],cream,render);
      rod(kit,[a,h+lo,6.05*s],[b,h+hi,6.05*s],.29,milk);
    }
    rod(kit,A,D,.22,milk);rod(kit,C,B,.24,milk);
    const x=a>0?b-.25:a+.24;
    face([x,h,-5.75],[x,h,5.75],[x,h+(a>0?hi:lo),5.75],[x,h+(a>0?hi:lo),-5.75],pearl);
  }
  box(4.19,h+1.81,0,.21,3.64,11.52,pearl);
  for(let i=0;i<5;i++)front(1.21+i*.54,h+2.12,5.786,.368,1.18,white,slit);
  for(const z of [-3.7,-1.23,1.23,3.7]){
    face([4.34,h+1.94,z+.93],[4.34,h+1.94,z-.93],[4.34,h+3.43,z-.93],[4.34,h+3.43,z+.93],white,pane);
  }
}

// Carve a few centimetres into each reveal. The frames, sill and
// lintel project separately from the jambs and the glass.
function sash(kit,x,y,z,w,h,tex,tone=white,rear=false,depth=.135){
  const side=rear?-1:1;
  const {face}=kit;
  const rim=.107,l=x-w/2,r=x+w/2,low=y-h/2,top=y+h/2;
  function rectangle(a,b,c,d,p,q=p){
    return [[a,c,z+side*p],[b,c,z+side*p],[b,d,z+side*q],[a,d,z+side*q]];
  }
  face(...rectangle(l,r,low,top,.02),tone,tex);
  face(...rectangle(l-rim,r+rim,low-rim,low,depth+.061),pearl);
  face(...rectangle(l,r,low,low+.009,depth+.061,.018),milk);
  face(...rectangle(l-rim,r+rim,top,top+rim,depth),milk);
  for(const s of [-1,1]){
    const u=x+s*w*.5;
    face(...rectangle(u,u+rim*s,low,top,depth),milk);
    face([u,low,z+side*.018],[u,low,z+side*depth],[u,top,z+side*depth],[u,top,z+side*.018],pearl);
  }
}

function railBay(kit,x,y,w,f,col,grille=rail){
  const {face,box,front}=kit;
  box(x,y+.092,f-.77,w+.12,.21,1.58,col);
  box(x,y+1.052,f-.03,w+.06,.072,.094,grille===rail?metal:milk);
  front(x,y+.614,f,w,.876,white,grille);
  for(const a of [x-w*.5,x+w*.5]){
    face([a,y+.17,f],[a,y+.17,f-1.44],[a,y+1.06,f-1.44],[a,y+1.06,f],
      white,grille===rail?[...rail.slice(0,2),77,46]:[...blocks.slice(0,2),79,60]);
  }
}

function pediment(kit,x,y,z,w,h,col,mint=false){
  const {face,front}=kit;
  const cap=mint?.147:.204;
  face([x-w/2,y,z],[x+w/2,y,z],[x,y+h,z],null,col,render);
  for(const s of [-1,1]){
    const u=x+w*s*.5;
    face([u,y,z+.095],[x,y+h,z+.095],[x,y+h,z-3.8],[u,y,z-3.8],mint?0x78b49e:coral,roofing);
    rod(kit,[u,y,z+.13],[x,y+h,z+.13],cap,milk);
  }
  front(x,y-.072,z,w,.16,milk);
  if(mint)for(let k=-1;k<=1;k++)front(x+.251*k,y+.39,z+.03,.126,.29,dark);
  else for(let j=0;j<3;j++)front(x,y+.39+j*.176,z+.028,1.3-j*.24,.07,poppy);
}

function* flats(kit,index){
  const {box,face,front}=kit;
  const low=index===0,centre=index===2,end=index===3;
  const width=low?17.7:19.6,half=width/2;
  const base=low?.66:1.2,step=3.07,h=base+3*step;
  const skin=low?peach:centre?cream:end?pearl:0xf3b299;
  const apron=low?terra:rose;
  const balcony=low?2.65:2.35;
  box(0,(h+.23)*.5-.19,-.54,width,h+.23,9.96,skin,render);
  box(0,(base-.34)/2,-.54,width+.14,base+.34,10.06,terra,masonry);
  box(0,base-.121,-.54,width+.193,.164,10.13,pearl);
  if(!low)for(const u of [-7,-3.5,3.5,7])front(u,.52,4.512,1.12,.418,metal,rail);
  // The taller wings share a three-storey rhythm. Only the centre
  // has glazed-in loggias, and the end wall has a tall stair slot.
  for(let floor=0;floor<3;floor++){
    const y=base+step*floor;
    for(const s of [-1,1]){
      const left=s<0,m=left?0:1;
      const variant=finishes[(index*3+m+floor)%finishes.length];
      const p=(a,y,z,w,ht,d,col)=>box(s*a,y,z,w,ht,d,col);
      const tx=(index+floor+m)%3===1?curtain:pane;
      const enclosed=centre&&floor>0;
      const u=s*balcony;
      if(enclosed){
        p(balcony,y+step/2,5.332,4.604,step,1.808,pearl);
        sash(kit,u,y+1.78,6.236,3.83,1.977,tx,variant);
      }else{
        // A recessed balcony door beside a divided sash.
        sash(kit,u-.93*s,y+1.29,4.44,.938,2.211,door,variant);
        sash(kit,u+.604*s,y+1.71,4.44,1.77,1.583,tx,variant);
        railBay(kit,u,y,4.446,5.929,floor?milk:apron,
          !floor&&(index===1||low)?blocks:rail);
      }
      // End bays cast a deep shadow down the inner frame.
      const outer=low?6.92:7.26;
      const project=centre&&floor<2;
      if(project)p(outer,y+step*.5,4.921,4.238,step,1.117,rose);
      const skinZ=project?5.4795:4.44;
      if(!floor&&end&&left){
        front(-7.12,y+step/2,4.458,4.312,step,terra,render);
      }else{
        sash(kit,s*outer,y+1.666,skinZ,low?1.594:2.027,1.759,tx,variant);
        box(s*outer,y+.695,skinZ+.124,2.34,.103,.269,pearl);
      }
      // Return walls and the inland face get the same window spacing.
      for(const a of [1.95,half-2.08])sash(kit,s*a,y+1.678,-5.52,2.024,1.748,tx,variant,true);
      for(const v of [-3.047,1.485]){
        if(end&&s<0&&v>0)continue;
        const x=(half+.035)*s;
        face([x,y+.78,v+s],[x,y+.78,v-s],[x,y+2.443,v-s],[x,y+2.443,v+s],variant,tx);
        box(x,y+.694,v,.347,.129,2.28,milk);
      }
    }
    if(floor)front(0,y,-5.605,width,.188,milk);
    yield;
  }
  for(const s of [-1,1]){
    // Pale upright surrounds, dark lower feet and contrasting bands.
    const last=low?4.92:4.727;
    for(const x of [s*last,s*(half-.28)]){
      const corner=abs(x)>7;
      const width=corner?.454:.562,z=corner?4.697:5.107;
      box(x,(h+base)*.5,z,width,h-base,corner?.683:1.704,milk);
      box(x,(base-.25)*.5,z,width+.072,base+.25,corner?.795:1.776,terra);
    }
  }
  box(0,(h+base)/2,5.2,.373,h-base,1.612,end?rose:milk);
  box(0,h-.164,.094,width+.39,.409,11.77,cream);
  box(0,h+.046,.061,width+.647,.217,11.96,milk);
  if(end)split(kit,h+.367);
  else{
    hip(kit,0,h+.387,.179,width+1.25,12.437,low?1.71:2.184,coral,low?.88:.79);
    if(centre)pediment(kit,0,h+.346,6.783,10.411,2.15,poppy);
  }
  // The small entrance on the uphill side has a framed, half-lit
  // wooden door, paired side lights and a shallow concrete canopy.
  box(0,h*.469,-5.73,3.513,h*.943,.547,peach);
  sash(kit,0,1.236,-6.0035,1.42,2.359,door,milk,true);
  for(const s of [-1,1])sash(kit,1.191*s,1.62,-6.0035,.535,1.586,slit,pearl,true);
  for(let j=1;j<=2;j++)sash(kit,0,j*step+base-.3,-6.0035,1.91,2.22,pane,milk,true);
  box(0,2.861,-6.677,3.62,.181,1.85,cream);
  box(0,2.975,-6.677,3.71,.074,1.902,rust);
  box(0,.022,-6.553,3.24,.121,1.248,stone);
}

function cottage(kit,i,foot,count,run){
  const {box,face}=kit;
  const roof=[0x7bc4ae,0x87cfb3,0x83c8b7,0x8fd3af][i%4];
  const wall=i%3===1?0xd0e9e0:i%3===2?0xfff4e5:0xf6f3ec;
  const porch=gableSide(i)*2.57;
  box(0,1.713,0,14.2,3.46,7.56,wall,render);
  box(0,-.084,0,14.36,1.342,7.67,i%2?0xa58579:0xbd907b,masonry);
  box(0,.592,0,14.42,.097,7.71,pearl);
  box(0,3.423,0,14.533,.205,7.88,green);
  hip(kit,0,3.804,0,15.525,8.76,1.672,roof,.634,0xe3ead8);
  const side=porch>0?1:-1;
  // The little transverse gable sticks out of the hipped roof.
  // A dark window sits between the two returns of the pale bay.
  box(porch,1.672,4.016,3.8,3.696,1.509,wall,render);
  box(porch,.068,4.159,3.886,1.002,1.407,terra,masonry);
  box(porch,3.454,4.16,3.961,.161,1.62,green);
  pediment(kit,porch,3.621,5.095,4.704,1.183,i%3===1?rose:pearl,true);
  sash(kit,porch,1.905,4.77,1.924,1.509,i%2?pane:curtain,milk);
  for(const x of [-5.443,-2.78,5.435]){
    sash(kit,x*side,1.917,3.78,1.666,1.551,(i+round(abs(x)))%3===1?curtain:pane,
      finishes[(i+round(abs(x)))%5]);
    box(x*side,1.081,3.912,2.062,.128,.282,stone);
  }
  const x=-.537*side;
  box(x,2.977,4.232,2.29,.172,1.015,green);
  sash(kit,x,1.657,3.883,1.281,2.442,door,milk);
  // Each tread goes into the bank, including the lowest, downhill edge.
  const rise=(.431-foot)/count;
  for(let j=0;j<count;j++){
    const top=.431-j*rise,bottom=min(foot-.265,-.319);
    const outside=4.473+run*j;
    box(x,(top+bottom)/2,(outside+3.708)*.5,2+.129*j,top-bottom,outside-3.708,0xc7b4a0);
  }
  for(const s of [-1,1]){
    const u=7.136*s;
    face([u,1.241,.759*s],[u,1.241,-.759*s],[u,2.578,-.759*s],[u,2.578,.759*s],white,pane);
    for(const k of [1.863,5.439])sash(kit,k*s,1.81,-3.78,1.535,1.411,pane,white,true);
  }
  const bx=4.23*side;
  box(bx,5.124,-1.177,.598,1.624,.643,pearl,masonry);
  box(bx,5.972,-1.177,.73,.127,.726,shale);
}

// Separate posts follow the fall of the shoulder. Leave a full
// pedestrian opening to each door, and a wider cut up the hillside.
function gate(kit,i,u,level,bound,walks){
  const {face,box}=kit,v=-16.037;
  const centre=u-.537*gableSide(i);
  function post(a,h=1.268){
    const y=level(a,v);
    box(a,y+h*.5-.123,v,.433,h+.246,.454,milk,render);
    box(a,y+.101,v,.478,.258,.509,stone);
    box(a,y+h-.016,v,.524,.133,.554,pearl);
    box(a,y+h+.06,v,.397,.073,.449,white);
  }
  function panel(a,b){
    const y0=level(a,v),y1=level(b,v);
    const A=(j,h)=>[a,y0+h,v+j],B=(j,h)=>[b,y1+h,v+j];
    for(const d of [-1,1]){
      const s=.098*d;
      face(A(s,-.22),B(s,-.22),B(s,.224),A(s,.224),0xc3bdb3,masonry,.71);
      face(A(s,.224),B(s,.224),B(s,.957),A(s,.957),white,fence);
      face(A(s,.957),B(s,.957),B(1.34*s,1.056),A(1.34*s,1.056),0x86bcac);
    }
    face(A(.132,1.056),B(.132,1.056),B(-.132,1.056),A(-.132,1.056),milk);
  }
  for(const s of [-1,1]){
    const through=i===5&&s===1||i===6&&s===-1;
    const a=centre+s*1.576,b=u+s*(through?7.583:9.893);
    const m=(a+b)/2;
    post(a,1.483);post(m,1.195);
    if(through)post(b,1.423);
    else if(s<0||i===3||i===along.length-1)post(u+s*10);
    panel(a,m);panel(m,b);
    bound((a+b)*.5,v,abs(b-a)+.422,.531,1.568);
  }
  // The kerb curves east at the last two doors. Ease the last three
  // flags up to the 24 cm sidewalk lip and tuck them just under it.
  const start=-21.028,step=(kerb[i]+.091-start)/14;
  const points=[];
  for(let j=0;j<=14;j++){
    const z=start+step*j;
    const h=.039+.172*max(0,(j-11)/3);
    const corner=d=>{
      const x=centre+.936*d;
      return [x,level(x,z)+h,z];
    };
    const a=corner(-1),b=corner(1);
    if(j>0){
      const [d,c]=points[j-1];
      face(a,b,c,d,j%3?0xdbc8ae:0xd3bfa8,[215,223,71,23]);
      const foot=([x,y,z])=>[x,y-.313,z];
      for(const [l,r]of [[a,d],[c,b]])face(foot(l),foot(r),r,l,stone);
    }
    points.push([a,b]);
  }
  walks.push({centre,start,step,points});
}

// Read the uneven line of light trunks in both bank photographs.
// The drooping switches have a woody skeleton visible in winter.
const willows=[[-72.4,6.91],[-58.1,7.76],[-37.3,5.23],[-21.5,8.1],
  [-13.58,6.44],[8.86,8.35],[23.87,7.28],[50.515,5.29],[60.833,7.93],[83.71,6.6]];

function willow(kit,u,v,y,h,i,leaves){
  const lean=(.029+.047*sin(i*7+2))*h;
  const trunk=(a,w)=>[u+lean*a,y+a*h,v+w];
  const a=trunk(.132,.021),b=trunk(.316,.091);
  rod(kit,trunk(-.045,0),a,.45,milk);
  rod(kit,a,b,.381,0x756554);
  rod(kit,b,trunk(.863,-.053),.232,umber);
  for(let n=0;n<7;n++){
    const phi=n*2.41+i*13.91;
    const co=cos(phi),si=sin(phi),k=n/6;
    const reach=(.26+.034*sin(phi*2)-.054*k)*h;
    const start=trunk(.289+.058*n,0);
    const at=(r,t,w=0)=>[u+lean*t+co*r*reach-si*w,y+h*t,v+si*r*reach+co*w];
    const mid=at(.52,.482+.324*k),crown=at(.864,.594+.34*k);
    rod(kit,start,mid,.189-.013*n,umber);
    rod(kit,mid,crown,.129-.012*n,0x7d7158);
    for(const d of [-1,1]){
      const tip=at(1.11,.673+.309*k,.614*d);
      rod(kit,crown,tip,.078,0x75654d);
      rod(kit,tip,at(1.34,.501+.322*k,.827*d),.036,0x826847);
    }
    leaves.push({at,k,h,phi});
  }
}
function spray(kit,{at,k,h,phi}){
  const top=.819+.175*k+.087*sin(phi*3);
  const fall=top-.49-.124*cos(phi*2);
  const w=(.163+.04*sin(phi)-.021*k)*h;
  const hue=k>.458?0xb8d59a:0x93b677;
  function q(a,b,c,d,tint=hue){
    // Project both edges onto their mean direction for one continuous
    // shading normal across the diagonal of each hanging spray.
    const edge=a.map((v,i)=>(b[i]-v+c[i]-d[i])*.25);
    const end=(l,r,s)=>l.map((v,i)=>(v+r[i])*.5+s*edge[i]);
    kit.face(end(a,b,-1),end(a,b,1),end(d,c,1),end(d,c,-1),tint,plume,.72);
  }
  // Fan out on two unequal planes. Vary the height and cant so
  // adjacent trees don't present the same outline from the road.
  for(const d of [-1,1]){
    const low=fall+.073*d;
    q(at(1.64,low,-.043*d),at(.913,low+.036,1.334*w*d),
      at(.514,top-.043,1.172*w*d),at(.349,top,.031*d));
    q(at(.97,fall,w*.763*d),at(-.166,fall+.15,w*1.17*d),
      at(-.234,top,w*.294*d),at(.646,top+.026,w*.371*d),0x8bb785);
  }
  q(at(.866,fall+.086,-w*1.38),at(.918,fall+.04,w*1.38),at(.44,top,w*.97),at(.383,top,-w));
  q(at(1.583,fall+.098,-w*1.08),at(1.593,fall+.07,w*1.08),
    at(1.045,top-.043,w*.813),at(1.133,top-.06,-w*.846));
  q(at(1.432,top-.216,-w),at(1.657,top-.254,w),at(.15,top+.068,w),at(.1,top+.067,-w));
}

// The dark bands below the split roof are interpreted as steps.
// Sample the north relief at both edges of every tread. The run and
// widths are estimates and the landing stops short of the houses.
const stairX=34.69,stairZ=21.6,run=.352,steps=89,half=1.669;
function stairway(kit,land,rows){
  const {face}=kit;
  for(let i=0;i<steps;i++){
    const v=stairZ+i*run;
    const across=t=>max(...[-half,0,half].map(d=>land(stairX+d,t)));
    const y=max(across(v),across(v+run))+.032;
    rows.push(y);
    const p=(u,b,h)=>[stairX+half*u,h,v+run*b];
    const a=p(-1,1,y),b=p(1,1,y),c=p(1,0,y),d=p(-1,0,y);
    face(a,b,c,d,i%6?0xd1bca8:0xdfcbba,[215,223,110,9]);
    face(p(-1,1,y-.71),p(1,1,y-.71),b,a,0xa28b76);
    for(const s of [-1,1]){
      const x=stairX+half*s;
      const A=(j,h)=>[x,h,v+run*j];
      face(A(0,land(x,v)-.22),A(1,land(x,v+run)-.22),A(1,y),A(0,y),0xae917f);
    }
  }
  for(const s of [-1,1]){
    const edge=stairX+s*half;
    const rim=(i,d,h)=>[edge+s*d,rows[min(i,steps-1)]+h,stairZ+i*run];
    for(let i=0;i<steps;i+=3){
      const j=min(steps,i+3);
      const a=rim(i,0,.239),b=rim(i,.242,.239),d=rim(j,0,.239),e=rim(j,.242,.239);
      face(a,b,e,d,i%6?0xcbb6a1:0xd7c4ac,render);
      face(rim(i,0,-.377),rim(j,0,-.377),d,a,stone);
      face(rim(j,.242,-.749),rim(i,.242,-.749),b,e,0xb8967e,masonry);
      if(!i)face(rim(i,.242,-.276),rim(i,0,-.276),a,b,stone);
      if(j===steps)face(rim(j,0,-.377),rim(j,.242,-.377),e,d,stone);
    }
  }
}

// Clip the narrow cultivated strips and paving to the same 10 m
// triangles as the hillside. Reuse their local UVs at both sides of
// a cut. This avoids long flat quads floating over a change of slope.
function trim(points,k,limit,sign){
  const out=[];
  let p=points[points.length-1];
  for(const q of points){
    const a=(p[k]-limit)*sign,b=(q[k]-limit)*sign;
    if((a>=0)!==(b>=0)){
      const t=a/(a-b);
      out.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t]);
    }
    if(b>=0)out.push(q);
    p=q;
  }
  return out;
}

function* bank(kit,land,origin,coords,strip){
  const {x,z,angle}=origin,c=cos(angle*rad),s=sin(angle*rad);
  const grids=[];
  const xy=(i,j)=>[(i-x)*c+(j-z)*s,(j-z)*c-(i-x)*s];
  for(let i=floor((x-98)/10)*10;i<x+99;i+=10){
    for(let j=floor((z-105)/10)*10;j<z+74;j+=10){
      const a=xy(i,j),b=xy(i+10,j),d=xy(i,j+10),e=xy(i+10,j+10);
      const [u,v]=xy(i+5,j+5);
      grids.push({u,v,halves:[[a,d,b],[b,d,e]]});
    }
  }
  function patch(l,r,b,f,tone,art,slant=0){
    const [x,y,w,h]=art;
    for(const g of grids){
      if(g.u<l-9.1||g.u>r+9.1||g.v<b-7.1||g.v>f+7.1)continue;
      for(let p of g.halves){
        if(slant)p=p.map(([u,v])=>[u-slant*(v-b),v]);
        p=trim(trim(p,0,l,1),0,r,-1);
        if(!p.length)continue;
        p=trim(trim(p,1,b,1),1,f,-1);
        const point=([u,v])=>{
          coords.push(round(65535*(x+w*(u-l)/(r-l))/512),round(65535*(1-(y+h*(v-b)/(f-b))/height)));
          const a=u+slant*(v-b);
          return [a,land(a,v)+.047,v];
        };
        const a=p[0];
        for(let j=2;j<p.length;j++){
          const m=p[j-1],n=p[j];
          if(abs((m[0]-a[0])*(n[1]-a[1])-(n[0]-a[0])*(m[1]-a[1]))<.002)continue;
          kit.face(point(a),point(m),point(n),null,tone);
        }
      }
    }
  }
  // Narrow shoulders of bare earth mark separate plantings.
  const colors=[0x98ac73,0x90a572,0xaeae74,0xb19a75,0x86996d,0x999f68];
  const terraces=[
    [20.2,25.5,-.102,[-62,-34,-20,7,32.1],[2,2,1,0]],
    [25.73,33.58,-.211,[-63,-38,-21,-2,19,32.07],[2,1,0,0,4]],
    [33.94,40.66,.078,[-63,-37,-22,6,31.6],[0,4,1,5]],
    [41.31,47.16,-.175,[-66,-39,-20,9,31.63],[3,4,1,5]],
    [47.5,52.3,-.19,[-64,-36,-15,10],[4,4,2]],
    [52.46,58.4,.166,[-60,-41,-21,-8],[1,1,3]],
    [20.14,28.62,.071,[37.55,53.74,62.8],[1,3]],
    [29.08,36.85,.148,[36.89,51.3],[0]]
  ];
  strip.start=kit.count;
  for(const [b,f,s,x,tones]of terraces){
    for(let i=0;i<tones.length;i++)patch(x[i]+.173,x[i+1],b,f,colors[tones[i]],slope,s);
    yield;
  }
  strip.end=kit.count;
  // Turn at the foot of the hillside to follow the gap between the
  // lower homes. Stop where the verge replaces the door paving.
  for(let j=0;j<7;j++){
    const v=stairZ+steps*run+j*2.219,u=(46-s*(v-96))/c;
    patch(u-1.602,u+1.602,v,v+2.219,0xcdbca5,slabs,-s/c);
  }
  for(let i=0;i<12;i++){
    const a=-62.6+9.061*i;
    patch(a,a+9.061,7.02,10.574,i%3?0xded2be:0xe1cdbb,slabs);
    patch(a,a+9.061,-11.891,-9.84,0xd2c1b5,slabs);
  }
  yield;
  for(const [u,v]of high)patch(u-1.805,u+1.805,-9.84,v-7,0xe8dbc8,slabs);
  for(const u of [-18.629,13.943,42.87]){
    for(let j=0;j<4;j++)patch(u-1.659,u+1.659,-9.84+j*4.215,-5.625+j*4.215,0xe3d6c5,slabs);
  }
  for(let j=0;j<4;j++)patch(stairX-half,stairX+half,10.574+j*2.7565,13.3305+j*2.7565,0xe2cdb3,slabs);
}

// Dry cobs only on the smaller outbuildings, as in the Manpo
// harvest photographs. The sheds and ladders stay up year round.
const stores=[[-56,-22.74,-1],[-16,-24.21,0],[26,-22.29,1]];
const pitch=(x,z,h=0)=>[x,2.768-.285*z+h,z];
function shed(kit,i,d){
  const {box,face,front}=kit;
  const tone=i===1?cream:0xe6dcc5;
  box(0,1.004,0,3.314,2.619,3.195,tone,render);
  box(0,.062,0,3.415,.628,3.266,0x897666,masonry);
  for(const s of [-1,1]){
    const a=s*1.664,b=s*1.96;
    const fl=(z,h)=>[a,h,z];
    face(fl(1.576,2.231),fl(-1.576,2.231),pitch(a,-1.576),pitch(a,1.576),tone,render);
    face(pitch(b,1.957,-.132),pitch(b,-1.947,-.132),pitch(b,-1.947),pitch(b,1.957),umber);
    rod(kit,pitch(b,1.99),pitch(b,-1.98),.146,0x564940);
    for(const t of [1,-1])box(1.647*s,1.167,1.565*t,.139,2.532,.148,metal);
  }
  face([-1.643,2.254,-1.588],[1.643,2.254,-1.588],pitch(1.643,-1.588),pitch(-1.643,-1.588),tone,render);
  face(pitch(-1.96,1.957),pitch(1.96,1.957),pitch(1.96,-1.947),pitch(-1.96,-1.947),0x706157,roofing);
  for(const z of [1.955,-1.947])box(0,pitch(0,z)[1]-.074,z,4.018,.154,.135,metal);
  const side=d||1;
  const x=-side*.454;
  box(x,.921,1.638,1.46,2.15,.134,dark);
  for(let j=0;j<7;j++)front(x+(j-3)*.185,.937,1.707,.176,1.904,j%3?0x82634d:0x977962,render);
  for(const h of [.355,1.614])box(x,h,1.736,1.369,.099,.066,umber);
  rod(kit,[x-.56,.4,1.751],[x+.56,1.571,1.751],.103,0x635044);
  front(side*.97,1.583,1.613,.557,.48,pearl,pane);
  if(!d)return;
  const peg=(s,t)=>[d*1.029+s*(.328-.018*t),t,2.848-.378*t];
  for(const s of [-1,1])rod(kit,peg(s,-.283),peg(s,2.767),.085,0xb29268);
  for(let j=1;j<10;j++)rod(kit,peg(-1,.254*j),peg(1,.254*j),.067,0xc6a275);
}

function corn(kit,i){
  const lo=-1.72+i*.083,hi=1.713-.082*(2-i),top=-1.43+.176*i;
  const p=(x,z,h=.08)=>pitch(x,z,h);
  for(let j=0;j<3;j++)for(let k=0;k<2;k++){
    const a=lo+(hi-lo)*j/3,b=a+(hi-lo)/3;
    const z=top+(1.64-top)*.5*k,w=z+(1.64-top)*.5;
    kit.face(p(a,w),p(b,w),p(b,z),p(a,z),k===j?0xffeece:white,kernels);
  }
  for(const x of [lo,hi])rod(kit,p(x,1.73),p(x,top-.09),.14,0x966c44);
  for(const z of [1.64,top])rod(kit,p(lo-.028,z),p(hi+.028,z),.164,0x7b5a38);
  // Individual ears at the edge catch the low autumn light.
  for(let j=0;j<58;j++){
    const t=i*31+j*2.457,x=lo+.087+(hi-lo-.174)*((j*83)%67)/66;
    const z=1.553-(j<17?.036*(1+cos(t)):(.731+.702*cos(5*t)))*1.861;
    const dx=.13*cos(t),dz=.125*sin(t);
    const h=.077+.005*cos(7*t),col=[0xffc657,0xfaa333,0xffdf88,0xe4902f][j%4];
    const a=p(x-dx,z-dz,h),b=p(x+dx,z+dz,h);
    const l=p(x-.48*dz,z+.48*dx,h),r=p(x+.48*dz,z-.48*dx,h);
    const tip=p(x+.27*dx,z+.27*dz,h+.061+.054*(.55+.46*sin(17*t)));
    for(const [u,v] of [[a,l],[l,b],[b,r],[r,a]])kit.face(u,v,tip,null,col,null,.764);
  }
}

const high=[[-53.05,-1.377],[-34.4,0],[-2.31,.381],[30.39,-1.159]];
const along=[-66,-46,-26,-6,16,36,56,76];
const kerb=[-11.39,-11.31,-11.21,-11.15,-11.07,-10.99,-10.85,-10.51];
const gableSide=i=>i%3===2?-1:1;
const bend=-17.55;
const c=cos(bend*rad),s=sin(bend*rad);
const lower=(u,v)=>[c*u-s*v,96+s*u+c*v];

export function createScenery({T,scene,terrain,collider,sites:[origin]}){
  const {x,z,angle,y}=origin;
  const tx=floor(x/1000),tz=floor(z/1000);
  const co=cos(angle*rad),si=sin(angle*rad);
  const world=(u,v)=>[x+u*co-v*si,z+u*si+v*co];
  const bounds=[],roofs=[],treads=[],walks=[];
  let gone=false,mesh,job;
  const surface={x0:x-160,z0:z-160,x1:x+160,z1:z+160,
    floor(px,pz){
      const x=px-origin.x,z=pz-origin.z;
      if(abs(x*co+z*si-stairX)<=half){
        const k=floor((z*co-x*si-stairZ)/run);
        if(k>=0&&k<treads.length)return treads[k];
      }
      // Inverse of lower(). Interpolate on the rendered diagonal of
      // each flag so the player meets the existing pavement smoothly.
      const a=x*co+z*si,b=z*co-x*si-96,v=b*c-a*s;
      if(v>=-21.028&&v<=-10.41)for(const path of walks){
        const u=(a*c+b*s-path.centre)/1.872+.5;
        const t=(v-path.start)/path.step,j=floor(t);
        if(u<0||u>1||j<0||j>=14)continue;
        const [[,d],[,e]]=path.points[j],[[,f],[,g]]=path.points[j+1];
        const q=t-j;
        return u+q<1?d+(e-d)*u+(f-d)*q:g+(f-g)*(1-u)+(e-g)*(1-q);
      }
      for(const roof of roofs){
        const dx=px-roof.x,dz=pz-roof.z;
        const u=dx*roof.c+dz*roof.s,v=dz*roof.c-dx*roof.s;
        if(abs(u)>roof.width||abs(v)>roof.depth)continue;
        const h=roof.profile(u,v);
        if(h!=null)return h+roof.y;
      }
    }};
  function at(u,v,h,t=0){
    const [a,b]=world(u,v);
    return {x:a,z:b,y:h,angle:angle+t};
  }
  function house(p,w,d,b,f,top,profile){
    roofs.push({...p,c:cos(p.angle*rad),s:sin(p.angle*rad),width:w-.51,depth:d,
      profile:(u,v)=>v>=b&&v<=f?profile(u,v):undefined});
    const rect=footprint(p,w-.51,b,f,top);
    rect.low-=1.15;
    bounds.push(rect);
  }

  const strip={};
  let readSeason,lastDay,state='summer',firstLeaf,firstIndex,firstCorn,summer;
  function season(){
    if(!mesh)return;
    const g=mesh.geometry,color=g.attributes.color;
    g.setDrawRange(0,state==='bare'?firstIndex:state==='autumn'?g.index.count:firstCorn);
    if(strip.green){
      const tint=state==='bare'?[1.21,.88,.92]:state==='autumn'?[1.36,1.04,.769]:[1,1,1];
      for(let i=0;i<strip.green.length;i++)color.array[strip.start*3+i]=round(strip.green[i]*tint[i%3]);
      color.needsUpdate=true;
    }
    if(state==='bare')return;
    const [red,green,blue]=state==='autumn'?[1.65,.737,.302]:state==='spring'?[1.13,1.05,.894]:[1,1,1];
    for(let i=0,k=firstLeaf*3;i<summer.length;i+=3,k+=3){
      color.array[k]=min(65535,round(summer[i]*red));
      color.array[k+1]=min(65535,round(summer[i+1]*green));
      color.array[k+2]=min(65535,round(summer[i+2]*blue));
    }
    color.needsUpdate=true;
  }
  function watch(read,now=Date.now()){
    if(gone||!read)return;
    const day=floor((now+32400000)/86400000);
    if(read===readSeason&&day===lastDay)return;
    readSeason=read;lastDay=day;
    const next=read(now,41.11,184).k;
    if(state!==next){state=next;season();}
  }
  function* build(ground){
    const kit=workshop(T,height,blank);
    const place=p=>kit.place(p.x-x,p.y-y,p.z-z,p.angle);
    for(const [i,[u,v]] of high.entries()){
      const p=at(u,v,y);
      place(p);
      yield* flats(kit,i);
      const width=i===0?9.475:10.425,base=i===0?10.257:10.797;
      const rise=i===0?1.71:2.184;
      const profile=(a,b)=>base+rise*max(0,min(1-abs(b-.179)/6.22,(width-abs(a))/(i===0?5.472:4.914)));
      house(p,width,6.36,-5.813,5.958,i===3?14.377:base+rise,i===3?
        (a,b)=>10.937+(a<4.32?3.65*(a+10.52)/14.94:1.44-1.5*(a-4.22)/6.32):profile);
      yield;
    }
    const land=(u,v)=>ground(...world(u,v));
    place(at(0,0,0));
    const offset=kit.count,coords=[];
    yield* bank(kit,land,origin,coords,strip);
    // A low masonry panel on the river side of the terrace. Keep
    // the central walkway and both ends of the front pavement open.
    const panel=at(-14.58,11.348,y);
    place(panel);
    kit.box(0,.216,0,10.264,.487,.654,terra,masonry);
    kit.box(0,.99,0,10.094,1.249,.398,pearl,render);
    kit.front(0,1.017,.205,9.985,1.057,white,district);
    kit.box(0,1.642,0,10.288,.118,.513,milk);
    for(const s of [-1,1]){
      kit.box(s*5.178,.768,0,.343,1.788,.577,rose);
      kit.box(s*5.178,1.647,0,.438,.224,.693,milk);
      kit.box(s*5.178,.182,0,.526,.556,.785,stone);
    }
    bounds.push(footprint(panel,5.409,-.349,.349,1.728));
    place(at(0,0,0));
    stairway(kit,land,treads);
    yield;
    const level=(u,v)=>land(...lower(u,v));
    for(const [i,u] of along.entries()){
      const p=at(...lower(u,-26),level(u,-26),bend);
      place(p);
      const side=gableSide(i),entry=u-.537*side,edge=4.473,outside=5.387;
      const foot=level(entry,-26+outside)-p.y;
      const count=.431-foot>.501?4:3,run=(outside-edge)/(count-1);
      cottage(kit,i,foot,count,run);
      house(p,7.7625,4.38,-3.833,3.83,5.476,
        (a,b)=>3.804+1.672*max(0,min(1-abs(b)/4.38,(7.7625-abs(a))/2.776)));
      const bump=at(...lower(u+gableSide(i)*2.57,-26),p.y,bend);
      bounds.push(footprint(bump,1.94,3.753,4.796,4.804));
      // Keep the edge of the overhanging roof off the stairs.
      roofs.push({...p,c:cos(p.angle*rad),s:sin(p.angle*rad),width:4.52,depth:outside,
        profile(a,b){
          if(b>=3.83&&b<=4.796&&abs(a-2.57*side)<=1.94)
            return 3.621+1.183*(1-abs(a-2.57*side)/2.352);
          if(b<3.83)return;
          const j=max(0,min(count-1,Math.ceil((b-edge)/run)));
          if(abs(a+.537*side)<=1+.0645*j)return .431-j*(.431-foot)/count;
        }});
      yield;
    }
    const places=stores.map(([u,v])=>at(...lower(u,v),level(u,v),bend));
    for(const [i,p] of places.entries()){
      const [u,v,d]=stores[i];
      place(p);
      shed(kit,i,d);
      house(p,2.179,1.95,-1.606,1.692,3.34,(a,b)=>pitch(a,b)[1]);
      if(d)bounds.push(footprint(at(...lower(u+d*1.029,v),p.y,bend),.326,1.68,2.817,2.76));
      yield;
    }
    const bound=(u,v,w,d,h)=>{
      const y0=level(u-w/2,v),y1=level(u+w/2,v);
      const p=at(...lower(u,v),min(y0,y1),bend);
      bounds.push(footprint(p,w/2,-d/2,d/2,h+abs(y0-y1)));
    };
    place(at(0,96,0,bend));
    for(const [i,u]of along.entries()){
      gate(kit,i,u,level,bound,walks);
      yield;
    }
    const leaves=[];
    for(const [i,[u,h]]of willows.entries()){
      const v=-18.18+.69*sin(i*13);
      willow(kit,u,v,level(u,v),h,i,leaves);
      bound(u,v,.404,.404,h);
      yield;
    }
    firstLeaf=kit.count;
    for(const crown of leaves)spray(kit,crown);
    const harvest=kit.count;
    for(const [i,p] of places.entries()){
      place(p);
      corn(kit,i);
      yield;
    }
    const map=yield* palette(T);
    const geometry=kit.finish();
    geometry.attributes.uv.array.set(coords,offset*2);
    const mat=new T.MeshLambertMaterial({map,vertexColors:true,side:T.DoubleSide,alphaTest:.37});
    mesh=new T.Mesh(geometry,mat);mesh.name='KP Manpo village';
    mesh.position.set(x,y,z);
    mesh.castShadow=true;mesh.receiveShadow=true;
    mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    firstIndex=geometry.index.array.indexOf(firstLeaf);
    firstCorn=geometry.index.array.indexOf(harvest);
    strip.green=geometry.attributes.color.array.slice(strip.start*3,strip.end*3);
    summer=geometry.attributes.color.array.slice(firstLeaf*3,harvest*3);
    season();
    scene.add(mesh);
    collider?.addExtra(bounds);
  }
  const ready=terrain(tx,tz).then(tile=>{
    if(gone)return;
    job=build(plotHeight(tx,tz,tile));
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* synchronous source preview */ }
  });
  return {ready,surface,watch,dispose(){
    if(gone)return;
    gone=true;job?.return();
    if(mesh){
      collider?.removeExtra(bounds);scene.remove(mesh);
      globalThis.__koopRest?.discard?.(mesh.geometry);
      mesh.geometry.dispose();mesh.material.map.dispose();mesh.material.dispose();
    }
    walks.length=treads.length=roofs.length=0;
    mesh=job=strip.green=summer=null;
  }};
}
