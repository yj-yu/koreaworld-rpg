// The pale blue saloon in the Koryo Tours forecourt photograph.
// The wheels settle independently. The glazing, sills and bonnet share a
// rigid frame aligned to the slope between the two axles.
import {windscreen,plate} from './north-jangsusan-ink.js';

const {PI,cos,sin,max,hypot}=Math;
const paint=0x87a9ba,sky=0xa6c3cb,panel=0x648894,blue=0x466372;
const sheet=0x395363,glazing=0x2c4148,black=0x192228,iron=0x465159;
const chrome=0xc7d1cf,silver=0x879596,glint=0xe5ede8,rubber=0x202324;
const amber=0xe48935,red=0xa53427,pearl=0xe3dfcc,white=0xfffaf3;
const sides=[-1,1],tread=.322,axle=1.362;
const park=[8.961,14.733,.456];

function wheel({pt,face},k,v,level){
  const n=12;
  const at=(i,w,r)=>{
    const a=(i+.5)*2*PI/n;
    return pt(k*w,level+max(-tread,r*cos(a)),v+r*sin(a));
  };
  const profile=[[.636,.284],[.656,.333,rubber],[.803,.333,black],[.84,.298,rubber],
    [.845,.222,0x2b2d2c],[.858,.208,chrome],[.852,.167,iron],[.878,.149,silver],
    [.909,.092,glint],[.911,.067,panel]];
  for(let i=0;i<n;i++){
    const j=i+k;
    for(let l=1;l<profile.length;l++){
      const [x,r]=profile[l-1],[w,h,col]=profile[l];
      face(at(i,x,r),at(j,x,r),at(j,w,h),at(i,w,h),col);
    }
    face(pt(k*.915,level,v),at(i,.911,.067),at(j,.911,.067),null,silver);
  }
}

function frame(kit,grade){
  const [x,z,a]=park,c=cos(a),s=sin(a);
  const height=(u,v)=>grade(x+u*c-v*s,z+u*s+v*c);
  const front=(height(.75,axle)+height(-.75,axle))/2;
  const rear=(height(.75,-axle)+height(-.75,-axle))/2;
  const y=(front+rear)/2;
  const mx=(height(.75,axle)+height(.75,-axle)-height(-.75,axle)-height(-.75,-axle))/3;
  const mz=(front-rear)/(2*axle),ny=1/hypot(mx,1,mz),den=1/hypot(mx,1);
  // Columns follow the cross fall, the road normal and their cross product.
  const xx=den,xy=mx*den,yx=-mx*ny,yz=-mz*ny;
  const zx=xy*yz,zy=-xx*yz,zz=xx*ny-xy*yx;
  kit.place(x,y,z,a*180/PI);
  const pt=(u,t,v)=>[xx*u+yx*t+zx*v,xy*u+ny*t+zy*v,yz*t+zz*v];
  const face=kit.face;
  function part(u,h,v,w,r,d,col){
    const p=(k,j,l)=>pt(u+k*w*.5,h+j*r*.5,v+l*d*.5);
    for(const k of sides){
      face(p(-k,-1,k),p(k,-1,k),p(k,1,k),p(-k,1,k),col,null,.82);
      face(p(k,-1,k),p(k,-1,-k),p(k,1,-k),p(k,1,k),col,null,.84);
      face(p(-k,k,1),p(k,k,1),p(k,k,-1),p(-k,k,-1),col);
    }
  }
  function side(k,A,B,C,D,col,fold=false){
    const q=p=>pt(p[0]*k,p[1],p[2]);
    const [a,b,c,d]=(k>0?[A,B,C,D]:[B,A,D,C]).map(q);
    if(fold){
      face(a,b,c,null,col,null,.88);
      face(a,c,d,null,col,null,.88);
    }else face(a,b,c,d,col,null,.88);
  }
  function strip(k,P,Q,width,col){
    const len=hypot(Q[1]-P[1],Q[2]-P[2]);
    const dy=width*(P[2]-Q[2])/(2*len),dz=width*(Q[1]-P[1])/(2*len);
    const edge=(p,j)=>[p[0],p[1]+j*dy,p[2]+j*dz];
    side(k,edge(P,-1),edge(Q,-1),edge(Q,1),edge(P,1),col);
  }
  return {face,pt,side,part,strip,height:(u,v)=>(height(u,v)-y-xy*u-zy*v)/ny};
}

function shell({pt,face,side,part,strip}){
  // The lower edge follows both tyre cutouts. Close each arch to the
  // inner sill. A folded shoulder carries the double highlight.
  const hem=[[-2.264,.383],[-2.106,.267]];
  for(const a of [-axle,axle]){
    hem.push([a-.399,.221]);
    for(let j=0;j<=8;j++)hem.push([a-.384*cos(PI*j/8),.327+.384*sin(PI*j/8)]);
    hem.push([a+.399,.221]);
  }
  hem.push([2.059,.259],[2.252,.371]);
  part(0,.502,0,1.238,.493,4.361,black);
  for(const k of sides){
    for(let i=1;i<hem.length;i++){
      const [v,h]=hem[i-1],[b,r]=hem[i];
      const x=.876-.095*max(0,Math.abs(v)-1.878),y=.876-.095*max(0,Math.abs(b)-1.878);
      const p=[x-.044,h,v],q=[y-.044,r,b];
      side(k,q,p,[x,.738,v],[y,.738,b],i%13===1?panel:paint,true);
      side(k,p,q,[.586,r,b],[.586,h,v],iron);
    }
    const run=[[-2.264,.838,.819],[-1.674,.877,.858],[-1.267,.877,.86],
      [1.03,.877,.87],[1.91,.865,.844],[2.252,.839,.791]];
    for(let i=1;i<run.length;i++){
      const [v,x,h]=run[i-1],[b,y,r]=run[i];
      side(k,[y,.737,b],[x,.737,v],[x-.018,h,v],[y-.018,r,b],sky);
      strip(k,[x+.005,.75,v],[y+.005,.75,b],.033,chrome);
      if(i===3)continue;
      side(k,[y-.018,r,b],[x-.018,h,v],[0,h+.029,v],[0,r+.029,b],i<3?paint:0x90b4c3);
    }
    part(k*.861,.234,-.013,.063,.084,1.932,iron);
    for(const [z,length]of [[-1.912,.431],[0,2.091],[1.883,.378]]){
      part(k*.871,.494,z,.033,.053,length,blue);
      part(k*.892,.513,z,.019,.025,length,chrome);
    }
    for(const z of [-.974,-.021]){
      part(k*.887,.695,z,.037,.063,.219,black);
      part(k*.905,.701,z,.033,.047,.185,chrome);
      strip(k,[.886,.723,z-.197],[.854,.264,z-.056],.012,blue);
    }
    strip(k,[.884,.732,.925],[.853,.239,.904],.012,blue);
  }
  for(const k of sides){
    const z=k>0?2.227:-2.242;
    const end=k>0?2.252:-2.264,t=k>0 ? .791:.819;
    for(const i of sides){
      const l=k*i>0?0:-.821,r=k*i>0?.821:0;
      const tip=(u,h)=>pt(k*u,h,end);
      face(tip(l,.689),tip(r,.689),tip(r,r===0?t+.029:t),tip(l,l===0?t+.029:t),paint);
    }
    if(k<0){
      part(0,.802,-2.279,1.619,.074,.046,paint);
      part(0,.759,-2.297,1.648,.029,.035,chrome);
      part(0,.62,-2.303,.068,.033,.027,iron);
    }
    part(0,.585,z,1.658,.411,.108,k>0?panel:paint);
    part(0,.337,z+.033*k,1.826,.133,.193,silver);
    part(0,.366,z+.059*k,1.839,.046,.182,chrome);
    part(0,.314,z+.074*k,1.851,.05,.153,rubber);
    part(0,.274,z+.159*k,.384,.129,.02,iron);
    part(0,.28,z+.175*k,.353,.099,.014,k>0?pearl:0x819375);
    const lip=z+.184*k;
    face(pt(-k*.177,.231,lip),pt(k*.177,.231,lip),
      pt(k*.177,.33,lip),pt(-k*.177,.33,lip),k>0?white:0xb4be96,plate);
  }
}

function cabin({side,pt,part,strip,face}){
  const top=1.419;
  const A=[.839,.848,1.031],B=[.844,.842,-1.268];
  const D=[.676,top,.398],C=[.683,top,-.836];
  for(const k of sides){
    side(k,A,B,C,D,glazing);
    side(k,[.847,.878,.985],[.846,.87,-1.191],[.684,1.375,-.785],[.68,1.375,.342],sheet);
    side(k,[.701,1.302,.242],[.704,1.295,-.786],[.692,1.356,-.779],[.691,1.363,.309],blue);
    const rib=(v,r,w,col)=>strip(k,[.85,.863,v],[.69,1.412,r],w,col);
    rib(1.036,.399,.062,paint);
    rib(.988,.342,.028,chrome);
    rib(-.143,-.157,.077,black);
    rib(-.187,-.188,.031,silver);
    rib(-1.181,-.754,.147,paint);
    rib(-1.269,-.846,.064,panel);
    rib(-.948,-.584,.029,chrome);
    rib(.67,.656,.023,chrome);
    for(let l=0;l<2;l++){
      const t=l ? .326:-.477;
      side(k,[.828,.965,t+.077],[.829,.96,t-.056],
        [.731,1.291,t+.132],[.729,1.285,t+.238],0x52666a);
    }
    part(k*.864,.898,.813,.156,.059,.068,black);
    part(k*.971,.968,.822,.052,.156,.079,iron);
    part(k*.982,1.009,.861,.171,.092,.079,silver);
    part(k*.98,1.01,.82,.152,.069,.012,glint);
    // The crowned roof rolls over into a slim gutter on each side.
    side(k,[.7,1.383,.433],[.7,1.383,-.878],[.691,1.437,-.854],[.691,1.437,.403],silver);
    side(k,[.691,1.436,.403],[.691,1.436,-.854],[.53,1.483,-.824],[.53,1.483,.375],sky);
  }
  face(pt(-.53,1.483,.375),pt(.53,1.483,.375),pt(.53,1.483,-.824),pt(-.53,1.483,-.824),sky);
  for(const k of sides){
    const [x,y,z]=k>0?A:B,[u,h,b]=k>0?D:C;
    const cross=(i,f,off=0)=>pt((x*(1-f)+u*f)*i,(1-f)*y+f*h,z*(1-f)+b*f+k*off);
    const bar=(l,r,off,col,ink)=>face(cross(-k,l,off),cross(k,l,off),
      cross(k,r,off),cross(-k,r,off),col,ink);
    bar(0,1,0,glazing);
    bar(.051,.931,.006,k>0?white:0xb2bfbb,windscreen);
    bar(.869,.924,.012,k>0?0x607986:0x32444b);
    if(k>0){
      part(0,1.381,.468,.026,.091,.021,black);
      part(0,1.338,.532,.213,.05,.018,black);
      part(-.577,.944,.961,.135,.074,.016,0xb8b8a2);
    }
    bar(.014,.044,.016,chrome);
    bar(.935,.978,.018,chrome);
    if(k>0)for(let j=0;j<2;j++){
      const d=-.86+.91*j;
      face(cross(d,.091,.017),cross(d+.68,.143,.017),cross(d+.68,.183,.017),cross(d,.131,.017),black);
    }
    const l=k>0 ? .403:-.854,r=k>0 ? .375:-.824;
    face(cross(-k,1),cross(k,1),pt(k*.691,1.437,l),pt(-k*.691,1.437,l),paint);
    face(pt(-k*.691,1.437,l),pt(k*.691,1.437,l),pt(k*.53,1.483,r),pt(-k*.53,1.483,r),sky);
  }
}

function lamps({pt,part,face}){
  const panel=(u,t,w,h,z,col)=>{
    const k=z>0?1:-1,l=u-k*w/2,r=u+k*w/2;
    face(pt(l,t,z),pt(r,t,z),pt(r,t+h,z),pt(l,t+h,z),col);
  };
  part(0,.608,2.284,.766,.488,.129,silver);
  panel(0,.394,.701,.415,2.353,black);
  for(let j=-6;j<=6;j++)panel(.053*j,.41,.012,.382,2.359,silver);
  for(let j=0;j<5;j++)panel(0,.44+.078*j,.691,.009,2.366,chrome);
  panel(0,.387,.029,.437,2.372,glint);
  for(const k of sides){
    const x=.59*k;
    panel(x,.478,.39,.238,2.294,iron);
    panel(k*.793,.502,.094,.193,2.302,amber);
    panel(k*.783,.633,.074,.026,2.308,pearl);
    for(let i=0;i<2;i++){
      const z=i===0?2.317:2.319,u=k*(.483+i*.18),r=i===0 ? .077:.092;
      const at=(n,t=1)=>pt(u+r*t*cos(n*PI/5),.603+r*t*sin(n*PI/5),z+.03*(1-t));
      for(let j=0;j<10;j++){
        face(at(j),at(j+1),at(j+1,.83),at(j,.83),j<5?glint:chrome);
        face(at(0,0),at(j,.83),at(j+1,.83),null,j<4?pearl:white);
      }
    }
    panel(k*.608,.489,.436,.182,-2.299,iron);
    panel(k*.595,.523,.382,.107,-2.31,red);
    panel(k*.746,.519,.104,.128,-2.32,amber);
    panel(k*.442,.521,.045,.112,-2.32,pearl);
    panel(k*.593,.612,.209,.012,-2.325,0xd36b53);
  }
}

export function* saloon(kit,grade,bound){
  const car=frame(kit,grade);
  shell(car);
  cabin(car);
  yield;
  lamps(car);
  for(const k of sides){
    for(const v of [-axle,axle])wheel(car,k,v,car.height(k*.749,v)+tread);
    yield;
  }
  bound(...park,.929,2.429,1.486);
}
