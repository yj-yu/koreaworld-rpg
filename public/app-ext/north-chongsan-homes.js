// Chongsan-ri. Cut three street and lane elevations into the mapped
// outlines. The two storeys of windows belong to the building, even
// beyond the short loading distance of the lettering and harvest.
import homes from './north-homes.js';
import {store,sheds,house,blueDoors,whiteDoors} from './north-chongsan-line.js';
export default Object.assign(draw,homes);

const {abs,min,max,hypot}=Math;
const rgb=n=>[n>>16,n>>8&255,n&255].map(v=>(v/255)**2.2);
const lime=rgb(0xf0ede5),wash=rgb(0xe4dfd6),chalk=rgb(0xfbf8ed),pearl=rgb(0xd8d6cc);
const cladding=rgb(0xbab9b6),stone=rgb(0x958d82),ash=rgb(0x82796d),shade=rgb(0x776f63);
const lintel=rgb(0xb3a38f),tile=rgb(0xbfb6a5),ochre=rgb(0x82735f);
const blue=rgb(0x2978a3),night=rgb(0x114362),sky=rgb(0x4587a3);
const soot=rgb(0x222420),deep=rgb(0x213036),reflection=rgb(0x34494f);
const tint=(c,t)=>c.map(v=>v*t);
const sides=[-1,1];

function draw(...args){
  const {pts,h,hEst,k,flags}=args[0];
  if(!hEst || flags&2 || (k!==2 && k!==0))return homes(...args);
  const match=(line,i,width)=>{
    const j=(i+2)%pts.length;
    return abs((pts[i]+pts[j])*.5-line.x)<.12 &&
      abs((pts[i+1]+pts[j+1])*.5-line.z)<.12 &&
      abs(hypot(pts[j]-pts[i],pts[j+1]-pts[i+1])-width)<.08 &&
      pts[j+1]<pts[i+1];
  };
  // The reverse of the middle house opens onto the drying yard.
  if(pts.length===12&&h===9.5&&k===0&&flags===156&&match(store,2,25.09))
    return homes(...args,{wash:lime,tiles:tile,faces:{1:shop}});
  if(pts.length===8&&h===3.5&&k===2&&flags===88&&match(sheds,2,22.01))
    return homes(...args,{wash,tiles:ochre,faces:{1:stores}});
  if(pts.length===8&&h===8.5&&k===2&&flags===156&&match(house,2,17.02))
    return homes(...args,{wash:lime,tiles:tile,faces:{1:dwelling,3:rear}});
  return homes(...args);
}

// Each window has a real reveal and a recessed back, with no flat wall
// left behind the mullions. Keep the holes identical at near and mid LOD.
// Each column contains a left and right edge, then vertical openings.
function build(f,plinth,columns,paint){
  const {wall:W,detail:D,face,side,len,base,eave,quad,tx,tz,nx,nz}=f;
  const across=(l,r,y,Y,d,c,B=W)=>face(B,l,r,y,Y,d,c,5000);
  const panel=(l,r,y,Y,c)=>{
    if(r-l>.006&&Y-y>.006)across(l,r,y,Y,0,c);
  };
  const depth=.177;
  const pane=(a,b,y,Y,kind,seed)=>{
    const flat=(l,r,h,k,d,c)=>across(l,r,h,k,d-depth,c,D);
    const slot=kind==='slot',door=kind==='door',vent=kind==='vent';
    const sash=kind==='house',window=kind==='shop'||slot||sash;
    const cabinet=kind==='blue',entry=kind==='white';
    const color=cabinet?blue:entry?pearl:vent?soot:tint(seed%3?deep:reflection,.82+.08*(seed%4));
    across(a,b,y,Y,-depth,color);
    // Shadow towards the upper edge, pale sill facing the sky.
    for(const s of sides){
      const x=s<0?a:b,h=s<0?y:Y;
      quad(W,[side(x,y),side(x,Y),side(x,Y,-depth),side(x,y,-depth)],-s*tx,0,-s*tz,s<0?pearl:lintel,5000);
      quad(W,[side(a,h),side(a,h,-depth),side(b,h,-depth),side(b,h)],0,-s,0,s<0?chalk:shade,5000);
    }
    if(!D)return;
    const mid=(a+b)*.5,rail=(x,w,h,k,c=chalk)=>flat(x-w,x+w,h,k,.043,c);
    if(vent){
      for(const u of [.2,.4,.6,.8])rail(a+(b-a)*u,.018,y,Y,shade);
    }else if(window||door){
      const t=door?.082:slot?.036:.048;
      const cross=door?Y-.74:Y-(Y-y)*(sash?.215:.285);
      flat(a,b,cross-t,cross+t,.053,chalk);
      if(door){
        for(const s of sides){
          const u=mid+s*.876;
          rail(u,.052,y,Y);
          rail(mid+s*.42,.36,y,y+.52,cladding);
          for(const x of [a+.03,b-.03])if((x-mid)*s>0)rail(x,.033,y,Y);
        }
        flat(a,b,y+.5,y+.579,.056,chalk);
        rail(mid,.062,y,cross-t);
      }else if(!slot){
        rail(mid,sash?.036:.049,y,cross-t);
        // A curtain pushed aside or an open casement.
        if(seed%4===1)flat(a,a+.19,y,cross-t,.026,lintel);
        if(seed%5===3)flat(mid+.053,b,y,cross-t,.027,soot);
      }
    }else if(cabinet){
      flat(a+.068,b-.068,y+1.05,Y-.078,.046,night);
      flat(a+.102,b-.102,y+1.13,Y-.115,.089,deep);
      for(const t of [.025,.91,1.015])flat(a,b,y+t,y+t+.067,.064,sky);
      for(const t of [.24,.50,.75]){
        const u=a+(b-a)*t;
        rail(u,.015,y+.1,y+.9,night);
      }
      flat(a+.1,a+.22,y+.95,y+1,.09,soot);
    }else if(entry){
      for(const t of [a+.058,b-.058])rail(t,.031,y,Y,lintel);
      flat(a+.09,a+.147,y+.94,y+1.073,.067,ash);
    }
  };
  panel(0,len,base,plinth,stone);
  let edge=0,n=0;
  for(const [a,b,...holes] of columns.sort((a,b)=>a[0]-b[0])){
    panel(edge,a,plinth,eave,paint);
    let bottom=plinth;
    for(const [y,Y,kind] of holes){
      panel(a,b,bottom,y,paint);
      if(kind==='triplet'){
        const u=(a+b)*.5;
        let left=a;
        for(const x of [u-1.06,u,u+1.06]){
          panel(left,x-.32,y,Y,paint);
          pane(x-.32,x+.32,y,Y,'slot',n++);
          left=x+.32;
        }
        panel(left,b,y,Y,paint);
      }else pane(a,b,y,Y,kind,n++);
      bottom=Y;
    }
    panel(a,b,bottom,eave,paint);
    edge=b;
  }
  panel(edge,len,plinth,eave,paint);
  return n;
}

function shop(f){
  const {wall,detail,face,len,top,eave}=f;
  const mid=len*.5,plinth=top-9.5+.224;
  const columns=[[mid-1.53,mid+1.53,[plinth,plinth+2.96,'door'],[eave-2.55,eave-.50,'triplet']]];
  for(const s of sides)for(const d of [3.82,7.11,10.41]){
    const u=mid+s*d;
    columns.push([u-.835,u+.835,[plinth+.79,plinth+2.83,'shop'],[eave-2.55,eave-.50,'shop']]);
  }
  const windows=build(f,plinth,columns,lime);
  const half=(plinth+eave)*.5;
  face(wall,0,len,half-.149,half+.135,.053,cladding,5000);
  if(detail){
    face(detail,0,len,half-.191,half-.143,.096,shade,5000);
    face(detail,0,len,eave-.20,eave,.048,sky,5000);
    for(const s of sides)for(const d of [2.12,5.48,8.76,12.27]){
      const x=mid+s*d;
      face(detail,x-.171,x+.171,plinth,eave,.108,cladding,5000);
      face(detail,x-.156,x+.156,half-.154,half+.163,.142,pearl,5000);
    }
  }
  return windows;
}

function stores(f){
  const plinth=f.top-3.5+.434;
  const columns=blueDoors.map(x=>[x-.477,x+.477,[plinth,plinth+2.074,'blue']]);
  for(const x of [2.18,8.42,10.94,17.63])
    columns.push([x-.238,x+.238,[plinth+1.16,plinth+1.86,'vent']]);
  const windows=build(f,plinth,columns,wash);
  const {detail,eave,face,len}=f;
  if(detail){
    face(detail,0,len,eave-.35,eave-.138,.051,lintel,5000);
    face(detail,0,len,eave-.14,eave+.002,.087,blue,5000);
    const shadow=(u,c)=>detail.v(...f.side(u,c?plinth:plinth+.22,.04),f.nx,0,f.nz,c?ash:wash,5000);
    let edge=0;
    for(const x of [...blueDoors,len+.477]){
      const b=x-.477;
      detail.q(shadow(edge,true),shadow(b,true),shadow(b,false),shadow(edge,false));
      edge=x+.477;
    }
  }
  return windows;
}

function houseWall(f,back){
  const {eave,top,len,detail,face}=f,plinth=top-8.5+.547;
  const columns=[];
  for(let i=0;i<6;i++){
    const u=back?[1.04,2.69,5.61,9.21,13.42,15.97][i]:(i+.5)*len/6;
    const entry=back && whiteDoors.includes(u),w=entry?.508:.556;
    columns.push([u-w,u+w,
      entry?[plinth,plinth+2.165,'white']:[plinth+.591,plinth+2.12,'house'],
      [eave-2.119,eave-.53,'house']]);
  }
  const n=build(f,plinth,columns,lime);
  if(detail)face(detail,0,len,eave-.17,eave,.067,blue,5000);
  return n;
}
function dwelling(f){return houseWall(f,false);}
function rear(f){return houseWall(f,true);}
