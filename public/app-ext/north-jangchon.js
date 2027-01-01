// Jangchon vegetable farm. Three closely spaced runs of blue-roofed
// houses have small attached sheds. The two outside rows are taller.
// Keep the shared worker (including bridges) for the rest of this cell.
import homes from './north-homes.js';
export default Object.assign(draw,homes);

const {abs,min,max,hypot,fround,cos,sin,PI,round}=Math;
const both=[-1,1],rgb=n=>[n>>16,n>>8&255,n&255].map(x=>(x/255)**2.2);
const ivory=rgb(0xf9f6ed),plaster=rgb(0xf1e5d0),shell=rgb(0xeadecc),white=rgb(0xfafaf5);
const plinth=rgb(0xd9beaf),line=rgb(0xb69784),shade=rgb(0x9a897a),sand=rgb(0xd8c6aa);
const enamel=5000,paneLow=rgb(0x283432),paneHigh=rgb(0x557181),curtain=rgb(0x95785b);
const wood=rgb(0x794629),oak=rgb(0x965427),brass=rgb(0xe7ad49),dark=rgb(0x3b3532);
const sky=rgb(0x227eca),azure=rgb(0x2979be),tile=rgb(0xf16c32);
const yellow=rgb(0xf3c28c),peach=rgb(0xeeb579),clay=rgb(0xb9714f),brown=rgb(0x846957);
const aluminium=rgb(0xe0edf6),red=rgb(0xde382f),ruby=rgb(0x9e322f);
const tubes=rgb(0x28243a),glint=rgb(0x8b86ab),cell=rgb(0x202440);

// Above each house the collector faces the vegetable yard. The tank
// runs parallel to the ridge. Shared vertices give the shell its sheen.
function collector(g,u,h,v,small){
  const {D,V,Q}=g;
  const span=.83,r=.21,sides=small?10:8,base=h+1.15;
  const roof=z=>h-abs(z)*(h-g.eave)/g.run;
  let a,b;
  for(let i=0;i<=sides;i++){
    const angle=i*(PI*2/sides),c=cos(angle),s=sin(angle);
    const rim=d=>V(D,u+d*span,base+r*c,v+r*s,0,c,s,aluminium);
    const l=rim(-1),t=rim(1);
    if(i)D.q(a,b,t,l);
    a=l;b=t;
  }
  for(const d of both){
    const x=u+d*(span+.012);
    const edge=i=>V(D,x,base+r*cos(i*2*PI/sides),v+r*sin(i*2*PI/sides),d,0,0,red);
    const root=edge(0);let last=edge(1);
    for(let i=2;i<sides;i++){
      const next=edge(i);D.t(root,last,next);last=next;
    }
    // The foot of the A-frame sits on the two slopes.
    const t=base-.03,f=v+.85;
    const y=roof(v-.69)-.023,foot=roof(f)-.025;
    Q(D,[[x,y,v-.69],[x,y,v-.57],[x,t,v+.044],[x,t,v-.043]],d,0,0,ruby);
    Q(D,[[x,foot,v+.74],[x,foot,f],[x,t,v+.05],[x,t,v-.05]],d,0,0,red);
    Q(D,[[x,h+.1,v-.46],[x,h+.1,v+.61],[x,h+.18,v+.56],[x,h+.18,v-.41]],d,0,0,red);
  }
  const low=roof(v+.8)+.051,rise=base-.097-low,q=1/hypot(.756,rise);
  const sheet=(x,w,a,b,d,col)=>{
    const p=(s,k)=>[x+s*w*.5,low+k*rise,v+.8-.756*k+d];
    Q(D,[p(-1,a),p(1,a),p(1,b),p(-1,b)],0,.756*q,rise*q,col);
  };
  sheet(u,span*2,0,1,0,tubes);
  for(let i=-6;i<=6;i++)sheet(u+i*.119,.028,0,1,.022,glint);
  sheet(u,1.74,-.02,.042,.048,red);
  if(!small)return;
  // Small photovoltaic panel beside the tubes.
  sheet(u-1.32,.76,-.05,.35,0,ivory);
  sheet(u-1.32,.71,-.028,.33,.027,cell);
  for(let j=-1;j<=1;j++)sheet(u-1.32+j*.178,.02,-.026,.33,.052,glint);
  sheet(u-1.32,.71,.142,.156,.054,glint);
}

function draw(...args){
  const [b,W,D,coll,base,top,height,box,quad]=args;
  const {h,pts,flags,k}=b,n=pts.length/2;
  if(k!==2 || !b.hEst || flags!==((h>=8.5?6:11)*4+64))return homes(...args);
  const high=(h===8.5 || h===11.5) && n===14,shed=h===3.5 && n===4;
  const house=h===5 && (n===10 || n===6 || n===8);
  if(!(high || house || shed))return homes(...args);
  // Use the first, west edge of these particular outlines. A remap,
  // explicit height or roof change should return to the common path.
  const dx=pts[2]-pts[0],dz=pts[3]-pts[1],length=hypot(dx,dz);
  if(dz<3 || abs(dx)>.115*dz)return homes(...args);
  const ax=dz/length,az=-dx/length;
  let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity;
  let l=Infinity,r=-Infinity,back=Infinity,front=-Infinity;
  for(let i=0;i<pts.length;i+=2){
    const x=pts[i],z=pts[i+1],a=x-pts[0],c=z-pts[1];
    const u=ax*a+az*c,v=ax*c-az*a;
    x0=min(x,x0);x1=max(x,x1);z0=min(z,z0);z1=max(z,z1);
    l=min(l,u);r=max(r,u);back=min(back,v);front=max(front,v);
  }
  const half=(r-l)*.5,run=(front-back)*.5;
  if(x0< -100220 || x1> -100098 || z0< -157694 || z1> -157498 ||
     abs(half-(high?9.85:shed?3.47:n===8?7.05:6.36))>.28 ||
     abs(run-(high?6.15:shed?1.84:n===6?3.5:n===8?4.29:4.06))>.33)return homes(...args);
  const x=pts[0]+(r+l)*.5*ax-(front+back)*.5*az,z=pts[1]+(r+l)*.5*az+(front+back)*.5*ax;
  const seed=(round(x*3)^round(z*7))&31;
  const rise=high?2.18:shed?.82:1.46, eave=top-rise;
  const at=(u,y,v)=>[fround(x+u*ax-v*az),fround(y),fround(z+u*az+v*ax)];
  const V=(B,u,y,v,a,b,d,c,material=enamel,s,t)=>B.v(...at(u,y,v),a*ax-d*az,b,a*az+d*ax,c,material,s,t);
  const Q=(B,points,a,b,d,c,m=enamel)=>quad(B,points.map(p=>at(...p)),a*ax-d*az,b,a*az+d*ax,c,m);
  const slab=(B,u,y,v,w,H,L,c,cap=false)=>box(B,...at(u,y,v),w,H,L,c,ax,az,enamel,cap);
  const wall=high?(seed%3?yellow:peach):seed%5?plaster:shell;
  const g={W,D,h,V,Q,slab,at,base,top,half,run,eave,height,seed,wall,windows:0};
  if(shed)outbuilding(g);
  else if(high)apartments(g);
  else cottage(g,n,x< -100175);
  if(D){
    const ridge=[x-half*ax,z-half*az,x+half*ax,z+half*az,rise,run,0,false];
    coll.push({pts,x0,z0,x1,z1,top,k,ridge,gw:false,win:g.windows,proceduralFacade:2});
  }
  return true;
}

// A wall in local coordinates. The first argument is positive along
// the eaves on the front, and towards the front on either gable.
function facade(g,x,z,dir=0){
  const {W,D,V,Q}=g,side=abs(dir)===1;
  const a=side?dir:0,b=side?0:dir===2?-1:1;
  const p=(u,y,d=0)=>[x+(side?0:u)+a*d,y,z+(side?u:0)+b*d];
  const patch=(B,l,r,y,t,d,c)=>Q(B,[p(l,y,d),p(r,y,d),p(r,t,d),p(l,t,d)],a,0,b,c,
    d===0 && (c===plaster || c===shell || c===plinth)?7000:enamel);
  const glass=(u,y,w,h,frame=false)=>{
    const l=u-w*.5,r=u+w*.5,t=y+h;
    const row=max(0,Math.floor((y-g.top+g.h)/2.946));
    const phase=(1+g.seed*2)*512+16+row,slot=g.windows++;
    // The street relief pass opens the window at walking distance. Keep
    // a shaded inner pane over the plaster and its horizontal grooves.
    const lining=(u,y,c)=>V(W,...p(u,y,.055),a,0,b,c);
    const bright=(slot+g.seed)%7===2?curtain:paneHigh;
    W.q(lining(l,y,paneLow),lining(r,y,paneLow),lining(r,t,bright),lining(l,t,bright));
    const v=(u,y,i,j)=>V(W,...p(u,y,.088),a,0,b,wood,7020,slot+i,phase+j);
    // Preserve the shared daytime reflection and occupied window lights.
    W.q(v(l,y,.193,.21),v(r,y,.807,.21),v(r,t,.807,.82),v(l,t,.193,.82));
    if(!D || !frame)return;
    for(const s of both){
      const k=s<0?l-.106:r;
      patch(D,k,k+.106,y-.105,t+.106,.13,ivory);
      const e=s<0?k:k+.106;
      Q(D,[p(e,y-.105,.016),p(e,t+.106,.016),p(e,t+.106,.13),p(e,y-.105,.13)],
        side?0:s,0,side?s:0,sand);
      const v=s<0?l:r-.065;
      patch(D,v,v+.065,y,t,.121,wood);
    }
    for(const j of [y-.105,t]){
      patch(D,l,r,j,j+.105,.13,white);
      Q(D,[p(l-.106,j,.01),p(r+.106,j,.01),p(r+.106,j,.145),p(l-.106,j,.145)],0,-1,0,shade);
    }
    patch(D,u-.037,u+.037,y,t,.14,oak);
    if(w>2)for(const d of both)patch(D,u+d*w*.25-.033,u+d*w*.25+.033,y,t,.142,oak);
    for(const v of [y+.086,t-.114])patch(D,l+.054,r-.054,v,v+.027,.171,brass);
  };
  const door=(u,y,w,h,rich=false)=>{
    const t=y+h;
    patch(W,u-w*.5-.08,u+w*.5+.08,y,t+.08,.053,ivory);
    patch(W,u-w*.5,u+w*.5,y,t,.073,wood);
    if(!D || !rich)return;
    for(const d of both)for(let i=0;i<3;i++){
      const x=u+d*w*.156,v=t-.49-i*.361;
      patch(D,x-w*.134,x+w*.134,v,v+.306,.102,dark);
    }
    patch(D,u-w*.35,u+w*.35,y+.145,y+.71,.104,oak);
    patch(D,u-w*.44,u-w*.36,y+.91,y+1.035,.15,brass);
  };
  return {patch,glass,door};
}

// The roof lip, white rake boards and dark underside project beyond
// the wall. Use the game's ceramic texture with this local blue glaze.
function gable(g,l,r,Y,h,v,run,col,inset=.29,sharedEnd=false){
  const {W,D,Q,wall}=g;
  const rise=h-Y,slope=rise/run,q=1/hypot(slope,1);
  const L=l-inset,R=r+inset,V=run+inset,y=Y-inset*slope;
  for(const s of both){
    const z=v+V*s;
    Q(W,[[L,h,v],[R,h,v],[R,y,z],[L,y,z]],0,q,slope*s*q,col,-10000);
    Q(W,[[L,y,z],[R,y,z],[R,y-.159,z],[L,y-.159,z]],0,0,s,ivory);
    const x=s<0?l:r;
    if(!sharedEnd || s<0)Q(W,[[x,Y-.16,v-run],[x,Y-.16,v+run],[x,h+.006,v]],s,0,0,wall);
    if(!D)continue;
    Q(D,[[L,y-.159,z],[R,y-.159,z],[R,Y-.159,v+s*run],[L,Y-.159,v+s*run]],0,-1,0,shade);
    for(const u of (sharedEnd?[L]:[L,R])){
      Q(D,[[u,h,v],[u,y,z],[u,y-.164,z],[u,h-.164,v]],u===L?-1:1,0,0,white);
      const j=u===L?l:r;
      Q(D,[[u,h-.158,v],[u,y-.158,z],[j,y-.158,z],[j,h-.158,v]],0,-1,0,sand);
    }
    if(g.h>3.5)Q(D,[[L,h+.067,v],[R,h+.067,v],[R,h-.008,v+.163*s],[L,h-.008,v+.163*s]],0,.908,s*.419,white);
  }
}

function outbuilding(g){
  const {W,half:w,run:v,base,top,eave,wall}=g;
  const hi=eave-.103;
  // Share the rear wall line with the house but keep the low
  // utility roof, its scullery window and the outer end door.
  for(const s of both){
    const f=facade(g,0,s*v,s===1?0:2);
    f.patch(W,-w,w,base,hi,0,wall);
    if(s<0)f.glass(.26,hi-1.23,2.12,.78);
    const edge=facade(g,s*w,0,s);
    edge.patch(W,-v,v,base,hi,0,shell);
    if(s<0)edge.door(-.22,hi-2.27,.91,2.04);
  }
  gable(g,-w,w,eave,top,0,v,sky,.17);
}

function steps(g,x,v,h,w,n){
  const {D,at,Q,height}=g;
  const [u,,z]=at(x,h,v),lo=height(u,z)-.058;
  const up=(h-lo)/n,l=x-w*.5,r=x+w*.5;
  for(let i=0;i<n;i++){
    const a=v-.257*i,b=a-.257,y=lo+i*up,t=y+up;
    Q(D,[[l,y,a],[r,y,a],[r,t,a],[l,t,a]],0,0,1,sand);
    Q(D,[[l,t,a],[r,t,a],[r,t,b],[l,t,b]],0,1,0,ivory);
  }
  for(const s of both){
    const a=x+w*.5*s,b=a+.226*s;
    Q(D,[[a,lo,v],[b,lo,v],[b,h,v],[a,h,v]],0,0,1,plinth);
    Q(D,[[a,h,v],[b,h,v],[b,h,v-n*.257],[a,h,v-n*.257]],0,1,0,ivory);
    for(const u of [a,b])
      Q(D,[[u,lo,v],[u,h,v],[u,h,v-n*.257],[u,lo,v-n*.257]],u===a?-s:s,0,0,plinth);
  }
}

// Four steps under the portico, a smaller side entrance and a pair
// of square columns. Nothing projects past the occupied building plan.
function cottage(g,n,west){
  const {W,D,half:w,run:v,eave,base,top,wall,Q,slab,seed}=g;
  const relief=n===10,front=relief?v-1.03:v,back=n===8?-v+2.37:-v;
  const floor=top-4.32,p=-4.62,r=-.435,l=relief?p:-w;
  const f=facade(g,0,front),inner=facade(g,0,v-1.86);
  const side=facade(g,0,back,2);
  const panel=(f,a,b,t)=>{
    f.patch(W,a,b,base,floor,0,plinth);
    f.patch(W,a,b,floor,t,0,wall);
    if(!D)return;
    if(!west)for(let i=0;i<6;i++){
      const y=floor+.775+i*.332;
      f.patch(D,a,b,y,y+.058,.021,line);
    }
    f.patch(D,a,b,floor-.013,floor+.065,.027,ivory);
  };
  panel(f,r,w,eave-.09);
  const width=west?2.78:1.47;
  f.glass(1.18,floor+.896,width,1.41,true);
  f.glass(w-1.66,floor+.896,width,1.41,true);
  if(relief){
    panel(f,-w,p,eave-.51);
    f.door(-5.27,floor-.57,.89,2);
    gable(g,-w,p,eave-.37,top-.7,-.5,v-.5,sky,.21,true);
  }else{
    panel(f,-w,p,eave-.09);
    f.door(-5.42,floor-.57,1.01,2.11);
  }
  panel(inner,p,r,eave-.09);
  const x=-1.65;
  inner.door(x,floor,.975,2.08,true);
  inner.glass(-3.53,floor+.896,1.23,1.41,true);
  for(const s of both){
    const u=s<0?p:r;
    const col=facade(g,u,0,-s);
    col.patch(W,v-1.86,front,base,eave-.085,0,shell);
    slab(W,u,floor-.04,front+.036,.309,eave-floor-.084,.362,white);
    const end=facade(g,s*w,0,s);
    end.patch(W,back,front,base,floor,0,plinth);
    end.patch(W,back,front,floor,eave-(s<0&&relief?.49:.116),0,wall);
    end.glass(-.28,floor+.89,1.26,1.23);
  }
  const step=v-.052,landing=step-1.028;
  const apron=facade(g,0,landing);
  apron.patch(W,p-.153,r+.153,base,floor,0,plinth);
  Q(W,[[p,floor,landing],[r,floor,landing],[r,floor,v-1.86],[p,floor,v-1.86]],0,1,0,sand);
  side.patch(W,-w,w,base,eave-.12,0,shell);
  side.glass(3.7,floor+.86,1.62,1.24);
  if(n===8)slab(W,0,base,-v+1.22,6.94,eave-base,2.45,wall);
  gable(g,l,w,eave,top,0,v,seed&2?azure:sky);
  if(!D)return;
  if(relief)facade(g,p,0,-1).patch(D,-v,front,eave-.5,eave+.05,0,plaster);
  Q(D,[[l,eave-.142,front],[w,eave-.142,front],[w,eave-.142,v],[l,eave-.142,v]],0,-1,0,sand);
  Q(D,[[p,eave-.142,v-1.86],[r,eave-.142,v-1.86],[r,eave-.142,front],[p,eave-.142,front]],0,-1,0,plaster);
  steps(g,x,step,floor,1.49,4);
  slab(D,3.88,top-.4,-.39,.54,.66,.43,white);
  slab(D,3.88,top+.26,-.39,.44,.132,.35,dark);
  slab(D,3.88,top+.392,-.39,.62,.081,.5,white,true);
  if(west){
    // The wide-window version has a small cross gable over the porch.
    const u=(p+r)*.5,y=eave-.093,z=v+.23;
    Q(D,[[p,y,z],[r,y,z],[u,y+.98,z]],0,0,1,wall);
    for(const s of both){
      const x=u+s*2.33;
      Q(D,[[x,y,z+.18],[u,y+1.06,z+.18],[u,y+1.06,z-3.4],[x,y,z-1.21]],s*.414,.91,0,sky,-10000);
      Q(D,[[x,y-.153,z+.18],[u,y+.907,z+.18],[u,y+1.094,z+.18],[x,y+.034,z+.18]],0,0,1,white);
      Q(D,[[x,y-.136,z+.18],[x,y-.136,z-1.17],[x,y,z-1.17],[x,y,z+.18]],s,0,0,ivory);
    }
    const vent=facade(g,0,z);
    vent.patch(D,u-.27,u+.27,y,y+.666,.035,shade);
    for(let i=0;i<5;i++)vent.patch(D,u-.237,u+.237,y+.065+i*.115,y+.11+i*.115,.068,sand);
    vent.patch(D,p,r,y-.14,y+.012,.059,white);
  }
  collector(g,west?.96:-1.6,top,.1,true);
}

// Two outward-facing balcony bays on each long block. The edge trim
// runs up both sides of the pediment, around a small circular vent.
function apartments(g){
  const {W,D,V,Q,slab,half:w,run:v,eave,top,base,wall}=g;
  const lower=top-g.h+.64,levels=g.h===11.5?3:2;
  const floors=Array.from({length:levels},(_,i)=>lower+i*2.946);
  const front=v-1.57,b=-v+.98;
  const f=facade(g,0,front),back=facade(g,0,b,2);
  f.patch(W,-w,w,base,lower,0,brown);
  f.patch(W,-w,w,lower,eave+.56,0,wall);
  back.patch(W,-w,w,base,eave+.35,0,yellow);
  for(const s of both){
    const e=facade(g,w*s,0,s);
    e.patch(W,b,front,base,lower,0,clay);
    e.patch(W,b,front,lower,eave,0,wall);
    for(const y of floors.slice(1))e.patch(W,b,front,y,y+.17,.04,ivory);
    if(D)e.patch(D,b,front,lower,lower+.08,.04,white);
  }
  slab(W,2.82,base,-v+.53,13.76,eave-base,1.09,peach);
  const rear=facade(g,0,-v-.015,2);
  for(const floor of floors){
    const y=floor+.75;
    for(const u of [-8.21,-.45,1.74,9.03])
      f.glass(u,y,abs(u)>8.5?1.03:1.43,1.47);
    back.glass(-7.18,y,1.75,1.44);
    for(let i=0;i<5;i++)rear.glass(-2.74+2.72*i,y,1.48,1.53);
  }
  for(const y of floors.slice(1))f.patch(W,-w,w,y,y+.17,.045,ivory);
  gable(g,-w,w,eave,top,0,v,tile,.286);
  if(D)for(const s of both){
    const t=s<0?b:front;
    Q(D,[[-w,eave-.13,s*v],[w,eave-.13,s*v],[w,eave-.13,t],[-w,eave-.13,t]],0,-1,0,ivory);
  }
  for(const u of [-4.46,5.55]){
    const z=v-.05,L=u-2.32,R=u+2.32,depth=z-front;
    f.door(u-.55,lower,1.12,2.17,true);
    f.glass(u+.91,lower+.88,.91,1.33);
    const bay=facade(g,0,z);
    for(const s of both){
      // Three exposed faces, sharing the wall behind and the soffit above.
      const x=u+s*1.997;
      bay.patch(W,x-.315,x+.315,base,eave,0,wall);
      for(const d of both)facade(g,x+d*.315,0,d).patch(W,front,z,base,eave,0,wall);
      for(const y of floors.slice(1))f.glass(u+s*.814,s<0?y+.1:y+.68,1.11,s<0?2.06:1.48);
    }
    for(const floor of floors.slice(1)){
      slab(W,u,floor-.13,z-depth/2,4.64,.194,depth+.14,ivory,true);
      if(!D)continue;
      for(const s of both)bay.patch(D,u+s*1.65-.045,u+s*1.65+.045,floor+.069,floor+.96,.057,brown);
      for(let i=0;i<5;i++)bay.patch(D,u-1.737,u+1.737,floor+.14+i*.187,floor+.187+i*.187,.069,i===4?white:aluminium);
      // The little PV modules are tilted out from the front rail.
      for(const s of both){
        const x=u+s*.624;
        for(const [w,h,c,d] of [[.41,.29,aluminium,.09],[.371,.253,cell,.135]]){
          const p=(a,b)=>[x+a*w,floor+.63+h*b,z+d+.151-.44*b*h];
          Q(D,[p(-1,-1),p(1,-1),p(1,1),p(-1,1)],0,.405,.914,c);
        }
      }
    }
    const y=eave-.125,rise=1.29;
    Q(W,[[L,y,z],[R,y,z],[u,y+rise,z]],0,0,1,wall);
    if(!D)continue;
    for(const d of both){
      const x=u+d*2.54;
      const dz=z+.24;
      Q(D,[[x,y,dz],[u,y+rise,dz],[u,y+rise,z-3.89],[x,y,z-1.52]],d*.454,.891,0,tile,-10000);
      Q(D,[[x,y-.12,dz],[u,y+rise-.12,dz],[u,y+rise+.1,dz],[x,y+.1,dz]],0,0,1,white);
      Q(D,[[x,y-.12,dz],[x,y-.12,z-1.59],[x,y+.1,z-1.59],[x,y+.1,dz]],d,0,0,white);
    }
    bay.patch(D,L,R,y-.21,y+.013,.071,ivory);
    const dot=V(D,u,y+.48,z+.04,0,0,1,dark);
    let last,out;
    for(let i=0;i<=10;i++){
      const a=2*PI*i/10;
      const edge=(r,c)=>V(D,u+r*cos(a),y+.48+r*sin(a),z+.04,0,0,1,c);
      const p=edge(.171,dark),k=edge(.247,white);
      if(i){D.t(dot,last,p);D.q(last,p,k,out);}
      last=p;out=k;
    }
    const edge=z-5*.257;
    const left=u-.55-.936,right=u-.55+.936;
    Q(D,[[left,lower,front],[right,lower,front],[right,lower,edge],[left,lower,edge]],0,1,0,ivory);
    for(const x of [left,right])facade(g,x,0,x===left?-1:1).patch(D,front,edge,base,lower,0,plinth);
    steps(g,u-.55,z,lower,1.42,5);
  }
  if(D)for(const u of [-4.46,5.55]){
    for(let i=0;i<levels;i++)collector(g,u+(i-(levels-1)*.5)*1.96,top,.123,false);
  }
}
