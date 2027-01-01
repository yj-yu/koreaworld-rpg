// The shared podium follows w1052213212 and r15932145. The west, middle
// and east blocks follow the individual mapped parts with a shared seam
// up to the middle roof. All distances are in metres.
import { TEX, PI, TAU, sin, cos, mix, tint } from './model-kit.mjs';
const { hypot, round, min, max, abs, atan2 }=Math;
const shell=0xf3efe1, chalk=0xfffbf0, shade=0xb9b5ad, brick=0xcf673d, ochre=0xd97744;
const rust=0x993e29, copper=0xbb5830, orange=0xe98a50, smoke=0x364454, basalt=0x4b525c;
const glass=0x53687d, gold=0xf1b350, bronze=0x795139, sun=0xffda8e, wall=0xe3d3bd, lead=0x656c70;
const panes=TEX.tower, lobby=TEX.station, spine=TEX.clock;
const deck=[
  [-65.06,-19.21],[-59.64,20.1],[-58.01,21.88],[-55.07,23.54],[-52.55,23.68],[-14.67,18.63],
  [-12.76,22.75],[-15.86,24.74],[-14.55,27.54],[-11.17,31],[-6.55,33.87],[-1.39,35.38],
  [4.72,35.62],[9.75,33.97],[14.18,31.94],[16.94,29.48],[18.88,26.06],[16.33,24.22],
  [18.66,19.81],[49.34,26.05],[57.51,27.32],[59.92,26.86],[61.62,25.04],[62.48,23],
  [70.53,-14.48],[36.87,-22.88],[11.92,-25.66],[-19.5,-26.57],[-50.91,-21.54],
];
const wings=[
  {top:148,levels:40,points:[[-52.7,11.8],[-25.44,9.57],[-26.15,5.89],[-30.11,-14.82],[-30.64,-17.63],[-57.45,-13.14]]},
  {top:120,levels:30,points:[[-26.15,5.89],[15.72,6.28],[19.28,-12.37],[-2.29,-15.09],[-30.11,-14.82]]},
  {top:172,levels:50,points:[[15.72,6.28],[45.42,14.01],[50.47,-12.45],[20.47,-18.63],[19.28,-12.37]]},
];
const sides=[-1,1];
function cut(l,t,r,b){
  const x=(l-2.304)/251.392,y=1-(b-2.304)/251.392;
  const u=(r-2.304)/251.392,v=1-(t-2.304)/251.392;
  return [[x,y],[u,y],[u,v],[x,v]];
}
const warm=cut(25,181,64,199), amber=cut(101,184,139,201), white=cut(185,180,224,204);
const louvers=cut(131,212,251,251), shopSign=cut(3,212,124,251), blue=cut(4,3,249,171);
const pt=([x,z],scale,y)=>[x*scale,y,z*scale];
const axis=(a,b)=>atan2(b[1]-a[1],b[0]-a[0]);
function span(m,a,b,fn){
  const c=mix(a,b,.5);
  m.frame(...c,axis(a,b),()=>fn(hypot(a[0]-b[0],a[1]-b[1])));
}
function face(m,x,z,w,h,t,c,tex=0,uv){
  const u=x-w*.5,v=x+w*.5;
  m.face([u,h,z],[v,h,z],[v,t,z],[u,t,z],c,tex,uv);
}
function floor(m,points,h,c){
  const center=points.reduce(([x,z],[u,v])=>[x+u/points.length,z+v/points.length],[0,0]);
  points.forEach((a,j)=>m.tri(pt(center,1,h),pt(a,1,h),pt(points[(j+1)%points.length],1,h),c));
}
function ribbon(m,poly,k,h,u,t,c,tex=0,uv){
  poly.forEach((a,j)=>{
    const b=poly[(j+1)%poly.length];
    m.face(pt(a,k,h),pt(b,k,h),pt(b,u,t),pt(a,u,t),c,tex,uv);
  });
}
function bays(m,x,z,w,b,t,n,r,c=0xffffff,start=0,texture=panes){
  // Shuffle the window phase of long elevations, keeping whole storeys.
  const left=x-w*.5;
  for(let i=0;i<n;i+=8)for(let j=0;j<r;j+=8){
    const cols=min(8,n-i),rows=min(8,r-j),o=(start+i*3+j*5)%(9-cols);
    const y0=(start+3*i+j)%(9-rows);
    face(m,left+w*(i+cols*.5)/n,z,w*cols/n,b+(t-b)*j/r,b+(t-b)*(j+rows)/r,c,texture,
      cut(max(3,32*o+.5),max(3,256-32*(y0+rows)+.5),min(253,(o+cols)*32-.5),min(253,256-y0*32-.5)));
  }
}
function orbit(m,x,y,z,w) {
  // A separate plaque with raised orbital bands and a projecting centre.
  const r=w*.408;
  face(m,x,z,w,y-w*.49,y+w*.49,0xf2bd62);
  if(!m.near)return;
  m.box(x,z-.066,w*.994,.125,y-w*.489,y+w*.489,0x795139);
  for(const s of sides){
    m.box(x+w*.498*s,z+.043,.119,.134,y-w*.5,y+w*.5,gold);
    m.box(x,z+.043,w,.145,y+w*.469*s-.073,y+w*.469*s+.073,s===1?sun:gold);
  }
  for(const a of [0,PI/3,PI*2/3]){
    const p=t=>[x+r*(cos(t)*cos(a)-.317*sin(t)*sin(a)),y+r*(cos(t)*sin(a)+.317*sin(t)*cos(a)),z+.177+sin(t)*.083];
    for(let j=0;j<20;j++)m.beam(p(j*PI/10),p((j+1)*PI/10),.117,0x78421d,4);
    const [xx,yy,zz]=p(1.02);
    m.disc(xx,zz,.158,yy-.149,yy+.149,0xffe3a1,7);
  }
  m.disc(x,z+.246,.258,y-.26,y+.26,0x63341b,8);
}
function curvedStack(m,x,b,h,rows,side){
  // Small D-shaped balconies between the long window runs.
  const r=1.12,z=.21;
  for(let i=0;i<rows;i++){
    const y=b+i*h;
    for(let q=0;q<4;q++){
      const a=q*PI/4,t=(q+1)*PI/4;
      const p=(v,e)=>[x+r*cos(v),e,z+.86*sin(v)];
      m.face(p(a,y+.06),p(t,y+.06),p(t,y+1.09),p(a,y+1.09),i<5?ochre:chalk);
      m.face(p(a,y+.08),p(t,y+.08),[x+r*cos(t),y+.08,0],[x+r*cos(a),y+.08,0],shade);
    }
  }
  m.box(x+side*1.23,.055,.31,.36,b,b+rows*h,wall);
}
function riverFront(m,w,h,n,middle,idx){
  const base=10,unit=(h-base)/n;
  const belt=base+unit*5,core=middle?6.19:4.51,main=middle?12.8:10.6;
  face(m,0,0,w,base,h,brick);
  const textured=m.near;
  if(!textured){
    bays(m,0,.066,w,base,belt,round(w/4),5,0xe79567,idx);
    bays(m,0,.066,w,belt,h,round(w/4),n-5,0xfff9ee,idx+2);
    face(m,0,.108,main,base,h,ochre);
    face(m,0,.155,core,base,h,glass);
    orbit(m,0,h-unit*6.4,.19,min(6.7,core+.28));
    return;
  }
  for(const side of sides){
    const width=(w-main)*.5,mid=(w+main)*.25*side;
    const glassWidth=width-.38;
    const cols=max(2,round(glassWidth/2.32));
    const wide=middle?2.51:1.68;
    const end=side*(w*.5-wide*.5);
    // The ochre setbacks contain smaller stair windows. A continuous
    // pale frame runs down each side of the steel-coloured spine.
    m.box(side*(core*.5+.157),.21,.314,.76,base,h+.535,chalk);
    m.box(side*(main*.5-.111),.11,.223,.53,base,h+.19,shell);
    const inset=(main-core)*.5-.63,turn=side*(core*.5+.32+inset*.5);
    for(let j=0;j<n;j++){
      const u=base+j*unit,top=u+unit,deep=j<5;
      const c=deep?ochre:chalk,inner=middle?chalk:orange;
      face(m,turn,.042,inset,u,top,inner);
      face(m,turn,.066,inset*.6,u+unit*.344,top-unit*.174,shade);
      face(m,turn,.084,inset*.58,u+unit*.391,top-unit*.174,glass,TEX.glass,cut(32,32,60,60));
      face(m,turn,.109,inset,.942*unit+u,top,0xfaf5e9);
      const y=u+unit*.387;
      // White overhanging sill and returns at both ends of each ribbon.
      m.box(mid,.107,glassWidth,.418,u+.058,y,c);
      face(m,mid,.321,glassWidth,u,u+.102,deep?copper:0xd4d9d9);
      if(!middle){
        face(m,end,.358,wide*.57,y+.05,top-.066,0xa3a6a1,TEX.glass,cut(70,65,93,90));
      }
    }
    bays(m,mid,.063,glassWidth,base,h,cols,n,0xe1ecf1,2*idx+(side>0?2:1));
    for(let k=0;k<=cols;k++)m.box(mid-glassWidth*.5+glassWidth*k/cols,.086,.063,.154,base,h,shade);
    if(middle){
      const u=(main*.5+width*.74)*side;
      m.box(u,.356,.39,.15,base,h+.101,copper);
      curvedStack(m,(w*.5-1.31)*side,base,unit,n,side);
    }
  }
  for(let j=0;j<n;j+=6){
    const count=min(n-j,6);
    face(m,0,.134,core,base+j*unit,base+(j+count)*unit,0xe7f1e9,spine,blue);
  }
  for(const s of sides)m.box(s*(core*.5-.194),.174,.126,.186,base,h,lead);
  orbit(m,0,h-unit*6.4,.453,min(6.7,core+.28));
}
// Staggered red fins, white portals and an open frame over the lift core.
// Their placement on each roof is inferred from the angled street views.
function canopy(m,w,h,wing){
  const dir=wing===0?-1:1;
  const roof=wing===1?4.7:6.55;
  m.box(0,-8,w*.62,10,h-.13,h+2.12,shade,0,1,1,shell);
  for(const s of sides){
    const u=w*.5-.19;
    m.box(s*u,-4.53,.38,9.08,h-.12,h+1.55,ochre);
    m.box(s*w*.267,-6.06,1,10.84,h,h+roof-.71,s===dir?brick:orange);
    if(m.near){
      m.box(s*w*.225,-6.04,.41,8.36,h,h+roof-.36,copper);
      m.box(s*w*.189,-6.04,.29,7.22,h,h+roof-.05,orange);
    }
  }
  m.box(0,-.19,w,.54,h-.19,h+1.41,ochre);
  m.box(0,-.24,w,.68,h+1.41,h+1.57,shell);
  const width=min(11,w*.42);
  for(const s of sides){
    m.box(s*width*.46,-2.88,.64,4.82,h-.05,h+roof,s===dir?orange:ochre);
    m.box(s*width*.36,-1.26,.386,.49,h+.74,h+roof*.82,shell);
  }
  m.box(0,-.95,width*.98,.88,h+roof-1.22,h+roof,brick);
  m.box(0,-1.24,width*.74,.45,h+roof*.82-.41,h+roof*.82,shell);
  // The orange lamps in the street photographs pick out the top
  // of each portal. The middle block has a cooler cap.
  for(const s of sides){
    const cap=s*width*.46;
    face(m,cap,-.44,.575,h+1.6,h+roof-.34,orange,spine,amber);
    face(m,s*width*.36,-.976,.29,h+1.61,h+roof*.82,wall,spine,white);
  }
  face(m,0,-.486,width*.96,h+roof-.64,h+roof-.23,orange,spine,wing===1?white:warm);
  if(!m.near)return;
  const radius=2.47;
  for(let k=0;k<10;k++){
    const p=t=>[radius*cos(PI*t/10),h+1.46+radius*sin(PI*t/10),-1.57];
    m.beam(p(k),p(k+1),.24,wall);
  }
  for(let k=0;k<9;k++)m.box(k*.49*dir, -3.75,.22,1.5,h+1.12,h+3.65-abs(4-k)*.42,copper);
  m.box(0,-7.1,8.1,3.06,h+2.11,h+4.11,smoke);
  face(m,0,-5.542,7.84,h+2.31,h+3.83,wall,spine,louvers);
  face(m,0,.107,w,h+.69,h+.89,orange,spine,amber);
  for(const s of sides)m.disc(s*width*.44,-2.87,.061,h+roof,h+roof+1.49,lead,6);
}
function residence(m,{points,top,levels},idx){
  const peak=top-(idx===1?4.7:6.55),rows=levels-2;
  const east=idx===2, middle=idx===1;
  // There is no second facade inside the two shared walls on the lower storeys.
  const seam=middle?[1,4]:east?[4]:[2];
  for(let j=0;j<points.length;j++){
    const shared=seam.includes(j);
    if(shared && middle)continue;
    const point=points[j],next=points[(j+1)%points.length];
    span(m,point,next,w=>{
      if(!j){
        riverFront(m,w,peak,rows,middle,idx);
        canopy(m,w,peak,idx);
        return;
      }
      const start=shared?wings[1].top-4.71:10;
      if(w<4.33){
        face(m,0,0,w,start,peak,idx===2?orange:brick);
        return;
      }
      const n=shared?round((peak-start)*rows/(peak-10)):rows;
      const back=(east&&j===2) || (idx===0&&j===4) || (middle&&[2,3].includes(j));
      const red=back?ochre:copper;
      const count=max(1,round(w/3.32));
      if(!m.near){
        bays(m,0,0,w,start,peak,count,n,back?0xfff8e9:0xdab3a0,j+idx);
        return;
      }
      const band=min(4.55,w*.15);
      face(m,0,0,w,start,peak,red);
      bays(m,0,.033,w-band*2,start,peak,count,n,back?0xf5eee2:0xe6c0ac,j+idx);
      for(const s of sides){
        m.box(s*(w*.5-band),.078,.317,.313,start,peak+.45,back?shell:orange);
        const x=s*(w-band)*.5;
        if(back){
          bays(m,x,.073,band-.38,start,peak,1,n,0xfff9ed,idx+2,TEX.office);
          m.box(x,.136,band-.322,.201,peak-.26,peak+.411,brick);
        }else{
          for(let k=1;k<n;k++)face(m,x,.043,band,start+(peak-start)*k/n-.098,start+(peak-start)*k/n+.065,0xffe7cb);
        }
      }
      m.box(0,.023,w,.455,peak-.18,peak+.13,wall);
    });
  }
  floor(m,points,peak,0xc3cace);
  m.block(points,peak,10);
}
function inset(points,amount){
  // Bisector of the two inward normals. Keep the reveals at constant
  // depth even around the concave ends of the round shop front.
  return points.map(([x,z],i)=>{
    const a=axis(points[(i+points.length-1)%points.length],[x,z]);
    const b=axis([x,z],points[(i+1)%points.length]);
    const k=amount/(1+cos(b-a));
    return [x+(sin(a)+sin(b))*k,z-(cos(a)+cos(b))*k];
  });
}
function vestibule(m,w){
  const d=min(w*.85,5.85);
  for(const s of sides){
    const x=s*d*.5;
    m.box(x,.13,.292,.69,-.5,3.84,basalt);
    m.rect(x,.13,.292,.69,3.84);
    m.box(x*.92,.496,.166,.125,.31,3.51,wall);
    const inside=s*.79;
    face(m,inside,.063,1.49,.136,3.195,0xb6c6d4,lobby,cut(47,26,151,208));
    m.box(s*.10,.109,.085,.104,.097,3.284,lead);
    m.box(inside,.111,1.53,.109,1.166,1.235,shade);
    m.box(s*.27,.232,.064,.058,.788,1.793,gold);
    for(const y of [.846,1.717])m.box(s*.27,.174,.067,.14,y,y+.065,gold);
    m.box(s*1.547,.129,.072,.126,.106,3.324,shade);
  }
  face(m,0,.08,d-.28,3.26,3.67,orange,spine,louvers);
  m.box(0,.438,d+.324,1.678,3.48,3.67,smoke);
  m.rect(0,.438,d+.324,1.678,3.7,3.46);
  m.box(0,.412,d+.27,1.68,3.658,3.743,chalk);
  face(m,0,1.286,d+.186,3.531,3.61,sun,spine,warm);
  for(let k=-2;k<=2;k++){
    const x=k*d/6;
    m.face([x-.262,3.473,.705],[x+.262,3.473,.705],[x+.262,3.473,.93],[x-.262,3.473,.93],sun,spine,warm);
  }
}
function stair(m,w,levels,rise,x=0,z=0){
  for(let j=0;j<levels;j++){
    const top=rise*(levels-j),v=z+.212+.424*j;
    m.box(x,v,w,.424,-.32,top,0xa6a5a3);
    m.tread(x,v,w,.424,top);
    m.box(x,v+.182,w+.046,.093,top-.043,top+.006,wall);
  }
}
function podium(m) {
  const inner=inset(deck,1.12);
  const edging=inset(deck,.46);
  const doors=new Set([0,4,8,12,18,23,24,27]);
  const ledge=[[-7,.29,basalt],[.29,1.13,copper],[1.13,3.74,glass],[3.74,4.14,brick]];
  for(const [y,t,c] of ledge)ribbon(m,inner,1,y,1,t,c);
  for(const [y,t,c] of [[4.14,5.22,copper],[5.22,7.69,smoke],[7.69,9.28,ochre],[9.28,9.44,shell],[9.44,10,brick]])ribbon(m,deck,1,y,1,t,c);
  deck.forEach((point,j)=>{
    const b=(j+1)%deck.length;
    m.face(pt(point,1,4.14),pt(deck[b],1,4.14),pt(inner[b],1,4.14),pt(inner[j],1,4.14),basalt);
    if(!m.near)return;
    span(m,point,deck[b],w=>{
      const n=max(1,round(w/5.37));
      for(let i=0;i<n;i++){
        const x=(i+.5-n*.5)*w/n;
        face(m,x,.034,w/n,5.21,7.70,0xdeebfb,lobby);
        m.box(x-w/n*.5,.065,.111,.14,5.19,7.73,basalt);
      }
      face(m,0,.034,w,4.84,4.933,orange,spine,amber);
      m.box(0,.038,w,.224,7.61,7.69,shell);
      if(j>=7&&j<=15)face(m,0,.034,w,9.704,9.82,orange,spine,warm);
      if(j===11){
        m.box(0,.12,4.47,.218,7.79,9.231,copper);
        face(m,0,.248,4.321,7.831,9.153,0xffffff,spine,shopSign);
        for(const s of sides){
          m.box(1.61*s,.276,.111,.624,9.221,9.374,smoke);
          m.box(1.61*s,.577,.627,.306,9.126,9.305,lead);
        }
      }
      if(w>13){
        m.box(-w*.428,.096,1.97,.35,7.76,9.21,copper);
        face(m,-w*.428,.278,1.71,7.905,9.08,chalk,spine,louvers);
      }
    });
    span(m,inner[j],inner[b],w=>{
      const n=max(1,round(w/5.25));
      for(let i=0;i<n;i++){
        const x=(i+.5-n*.5)*w/n;
        const goldTrim=(i+3*j)%7===2 || (j===18&&i===4);
        const bluePane=!goldTrim && (i+3*j)%4===0;
        if(bluePane || goldTrim){
          face(m,x,.029,w/n,1.157,3.674,bluePane?0x71a0ce:0x967e75,TEX.glass,cut(28,32,3*32,64));
          const span=w/n;
          for(const s of sides)m.box(x+s*span*.177,.074,.056,.124,1.159,3.683,copper);
          m.box(x,.129,span,.254,3.592,3.734,smoke);
        }else face(m,x,.029,w/n,1.157,3.674,0xe8ecf4,lobby);
        m.box(x-w/n*.5,.073,.081,.113,1.12,3.717,lead);
        m.box(x,.081,w/n,.178,1.029,1.17,shade);
        if(i%2===0 && w>10 && (!doors.has(j)||abs(x)>3.3)){
          m.box(x,.12,.418,.416,-.045,4.125,brick);
          m.box(x,.127,.433,.433,.161,1.162,copper);
          m.rect(x,.12,.42,.42,4.135);
        }
      }
      if(!doors.has(j))return;
      vestibule(m,w);
      stair(m,min(6.2,w*.96),1,.14);
    });
    m.face(pt(point,1,10),pt(deck[b],1,10),pt(edging[b],1,10),pt(edging[j],1,10),shell);
  });
  floor(m,[...deck.slice(0,6),...deck.slice(18)],m.near?9.87:10,shade);
  floor(m,deck.slice(5,19),m.near?9.87:10,shade);
  if(m.near){
    ribbon(m,edging,1,9.87,1,10,shade);
    m.block(inner,4.141);
    m.block(deck,10,4.14);
  }
}
function cornerBlock(m){
  // w426075494, the low white and brick slab directly in front of Unha
  // when looking west. The open frame rises above twenty window courses.
  const base=[[-104.41,33.28],[-71.36,35.29],[-70.66,18.43],[-103.71,16.42]];
  const roof=65.59,step=roof/20;
  base.forEach((p,i)=>{
    span(m,p,base[(i+1)%base.length],w=>{
      const narrow=i%2;
      const margin=narrow?2.14:3.16;
      const gap=w-margin*2;
      const c=narrow?rust:brick;
      face(m,0,0,w,-7,roof,0xc2beb5);
      for(const s of sides) {
        const x=s*(w-margin)*.5;
        face(m,x,.041,margin,-.22,roof,c);
        if(m.near){
          m.box(s*(gap*.5+.049),.078,.29,.314,-.22,roof+.033,shell);
          for(let j=1;j<20;j++)face(m,x,.086,margin,j*step,j*step+.107,0xe6dfd6);
          m.box(s*(w*.5-.121),.059,.246,.166,0,roof+.07,0xe9e5dd);
        }
      }
      bays(m,0,.051,gap,.221,step*4,round(gap/3.08),4,0xeb9b6f,i);
      bays(m,0,.051,gap,step*4,roof,round(gap/3.08),16,0xeef3ee,i+2);
      if(!m.near)return;
      m.box(0,.076,w,.34,roof-.25,roof+.2,shell);
      for(let j=1;j<20;j++){
        m.box(0,.138,gap,.313,j*step,j*step+.81,j<4?copper:chalk);
      }
      if(i===1||i===0){
        m.box(0,.161,6.28,.484,-1,3.67,basalt);
        m.rect(0,.161,6.28,.484,3.67);
        m.frame(0,.405,0,()=>{
          vestibule(m,6.6);
          stair(m,6,2,.138);
        });
      }
    });
  });
  floor(m,base,roof,shade);
  m.block(base,roof);
  m.frame(-87.53,25.86,3.48*PI/180,()=>{
    m.box(0,0,12,6.49,roof,68.344,shade);
    for(const s of sides){
      for(const a of sides)m.box(5.59*s,3.142*a,.48,.423,roof,70,shell);
      m.box(s*5.59,0,.482,6.77,69.373,70,shell);
      m.box(0,s*3.142,11.26,.432,69.47,70,shell);
      if(m.near){
        m.box(7.46*s,1.01,2.82,2.39,roof,67.29,lead);
        face(m,7.46*s,2.25,2.34,roof+.162,67.055,shell,spine,louvers);
      }
    }
  });
}
function outsideLights(m,x,z) {
  m.disc(x,z,.19,-.24,.33,lead,8);
  m.disc(x,z,.084,.32,3.67,basalt,8);
  m.rect(x,z,.29,.29,3.72);
  for(let i=0;i<9;i++){
    const p=k=>[x+.733*(1-cos(PI*k/9)),3.616+.744*sin(PI*k/9),z];
    m.beam(p(i),p(i+1),.077,lead);
  }
  m.disc(x+1.466,z,.104,3.452,3.631,bronze,8);
  const p=(r,y,t)=>[x+1.466+r*cos(t),y,z+r*sin(t)];
  const sections=[[.09,3.049],[.227,3.15],[.24,3.315],[.156,3.478],[.088,3.49]];
  for(let j=0;j<4;j++){
    const [r,y]=sections[j],[u,t]=sections[j+1];
    for(let k=0;k<8;k++){
      const b=k*TAU/8,c=(k+1)*TAU/8;
      m.face(p(r,y,b),p(r,y,c),p(u,t,c),p(u,t,b),sun,spine,warm);
    }
  }
}
function courtyard(m){
  // Freestanding lamps and low flower beds are outside the map's traffic
  // lanes. The long area in front of the curved bay stays open for cars.
  for(const side of sides){
    for(let j=0;j<3;j++){
      const x=side*(50+j*6.3),z=(side>0?32:29.3)+j*.338;
      outsideLights(m,x,z);
    }
    const x=side*42.75,z=side>0?30.26:28.53;
    m.frame(x,z,side*.147,()=>{
      m.box(0,0,6.68,1.93,-.43,.532,shade,TEX.stone,1.46,1.2);
      m.box(0,0,6.91,2.12,.483,.687,shell);
      m.box(0,0,6.49,1.794,.677,.714,0x644732);
      m.rect(0,0,6.94,2.13,.775);
      for(let j=0;j<13;j++){
        const v=(j-6)*.49,h=.92+.143*sin(j*2.364);
        m.ring(v,.148,.352,.626,.685,.192,.336,h,0x526c3a,6);
      }
      m.foliage(()=>{
        for(let i=0;i<43;i++){
          const u=i%14,x=(u-6.5)*.428,z=.572*sin(3.81*i)+.105,h=1.007+.22*cos(i*5.72);
          m.ring(x,z,.081,.079,.738,.128,.135,h,0x667c40,5);
          m.ring(x,z,.162,.165,h-.109,.113,.12,h+.049,[0xd65b63,0xe69058,0xfdedab][(u+i)%3],5);
        }
      });
    });
  }
}
export function miraeResidences(m){
  podium(m);
  wings.forEach((wing,idx)=>residence(m,wing,idx));
  cornerBlock(m);
  if(m.near)courtyard(m);
}
