// Namyang, Onsong County. The nine footprint returns face the farm
// yard. Keep the mapped corners and cut valleys into the blue roofs.
// The joinery, paint and storage bays are estimates from the two
// seasons in docs/NORTH_PHOTOS.md#namyang-farm.
import homes from './north-homes.js';
export default Object.assign(draw,homes);

const {abs,min,max,hypot,round,fround}=Math;
const signs=[-1,1],plain=5000;
const rgb=n=>[n>>16,n>>8&255,n&255].map(v=>(v/255)**2.2);
const wash=rgb(0xf8f5eb),chalk=rgb(0xfdfcf3),blue=rgb(0x82b7c5),white=rgb(0xe1e4d9);
const shade=rgb(0xafa99e),basecoat=rgb(0x99948a),cinder=rgb(0x77736e);
const red=rgb(0x782f29),ox=rgb(0x993931),timber=rgb(0x796051),night=rgb(0x212a32);
const steel=rgb(0x536066),glass=rgb(0x708792),rim=rgb(0x416474),rust=rgb(0x735044);
const sheets=[0x438dbc,0x519acd,0x397eb0,0x579ed1,0x6594b8].map(rgb);
const village=[
  [-41.9,-66.3],[-15,-65.42],[11.75,-64.92],
  [-41.55,-83.2],[-14.5,-82.42],[12.25,-82.02],
  [-40.9,-99.52],[-13.85,-99.61],[12.9,-99.11]
];
const barns=[
  [-24.75,-47.89,19.71,6.06,6.5],
  [-52.35,-8.64,11.32,4.61,4],
  [-18.1,94.08,26.3,6.27,6.5],[9.05,91.14,23.57,9.36,6.5],
  [-42.05,84.48,10.15,9.37,6.5],[-50.9,-24.17,9.5,9.91,6.5]
];

function draw(...args){
  const [{pts,k,h,hEst},W,D,coll,base,top,height,box,quad]=args;
  if(k!==2 || !hEst || !(pts.length===24||pts.length===8))return homes(...args);
  const house=pts.length===24;
  const xs=[],zs=[];
  for(let i=0;i<pts.length;i+=2){xs.push(pts[i]);zs.push(pts[i+1]);}
  const x0=min(...xs),x1=max(...xs),z0=min(...zs),z1=max(...zs);
  const x=(x0+x1)*.5,z=(z0+z1)*.5;
  const id=(house?village:barns).findIndex(([u,v])=>
    abs(x-253778.45-u)<.19 && abs(z+596851.39-v)<.19);
  if(id<0 || h!==(house?6:barns[id][4]))return homes(...args);
  const start=house?0:1,end=house?5:start+1;
  const dx=xs[end]-xs[start],dz=zs[end]-zs[start],len=hypot(dx,dz);
  const c=dx/len,s=dz/len;
  const us=xs.map((a,i)=>(a-x)*c+(zs[i]-z)*s);
  const vs=zs.map((b,i)=>(b-z)*c-(xs[i]-x)*s);
  const w=(max(...us)-min(...us))/2,r=(max(...vs)-min(...vs))/2;
  if(house){
    const shape=[-8.55,-4,-4,4,4,8.55];
    for(let i=0;i<12;i++){
      const j=i%6,d=i<6?1:-1;
      if(abs(us[i]-d*shape[j])>.24 || abs(vs[i]-d*(j===2||j===3?5.2:4.13))>.22)
        return homes(...args);
    }
  }else if(abs(w*2-barns[id][2])>.35 || abs(r*2-barns[id][3])>.23)return homes(...args);
  const at=(u,y,v)=>[fround(x+u*c-v*s),fround(y),fround(z+v*c+u*s)];
  const ground=(u,v)=>{const [p,,q]=at(u,0,v);return height(p,q);};
  const Q=(m,p,i,j,l,color,style=plain)=>m&&quad(m,p.map(q=>at(...q)),i*c-l*s,j,l*c+i*s,color,style);
  const block=(u,y,v,a,b,d,col,closed=false)=>box(D,...at(u,y,v),a,b,d,col,c,s,plain,closed);
  const wall=house||id===5?wash:id>=2?white:rgb(0xd8cfbc);
  const roof=house?sheets[id%sheets.length]:id===1?rust:id===4?rgb(0x968071):rgb(0x755449);
  const rise=house?2.52:min(2.48,r*.414,h-2.81);
  const g={W,D,at,Q,block,us,vs,c,s,w,r,id,ground,base,top,wall,roof,rise,win:0};
  if(house)dwelling(g);
  else store(g);
  if(!D)return true;
  const run=house?4.54:r+.33;
  const ridge=[x-c*w,z-s*w,x+c*w,z+s*w,rise,run,0,false];
  coll.push({pts,k,top,ridge,x0,x1,z0,z1,gw:false,win:g.win,proceduralFacade:2});
  if(house){
    // The cross gable has a second, perpendicular walking slope.
    const ring=[2,3,8,9].flatMap(i=>[xs[i],zs[i]]);
    coll.push({pts:ring,k,top:top-1.24,x0,x1,z0,z1,gw:false,win:0,
      ridge:[x-s*r,z+c*r,x+s*r,z-c*r,1.28,4.31,0,false]});
  }
  return true;
}

function plane(g,a,b){
  const {W,D,Q,at,c,s,us,vs,base,top,rise,id}=g;
  const i=us[a],j=vs[a],dx=us[b]-i,dz=vs[b]-j,len=hypot(dx,dz);
  const tx=dx/len,tz=dz/len,nx=-tz,nz=tx;
  const p=(u,y,d=0)=>[i+tx*u-tz*d,y,j+tz*u+tx*d];
  const panel=(m,l,r,y,t,d,col,style)=>Q(m,[p(l,y,d),p(r,y,d),p(r,t,d),p(l,t,d)],nx,0,nz,col,style);
  const strip=(m,l,r,y,t,d,col)=>panel(m,len*.5+l,len*.5+r,y,t,d,col);
  const y=top-rise;
  panel(W,0,len,base,y,0,g.wall,7000);
  if(D){
    panel(D,0,len,base,g.floor+.077,.048,basecoat);
    if(len>2)panel(D,0,len,y-.264,y-.05,.056,us.length===12?blue:shade);
  }
  function pane(offset,h,w,height,bar=true){
    const x=offset+len*.5,l=x-w*.5,r=x+w*.5,t=h+height;
    const n=g.win++,phase=512*(1+2*((id*7+n*3)&31));
    const emit=(u,v)=>W.v(...at(...p(l+w*u,h+height*v,.154)),nx*c-nz*s,0,nz*c+nx*s,
      glass,7020,n+.172+u*.656,phase+.187+v*.65);
    panel(W,l-.117,r+.117,h-.105,t+.119,.079,white);
    panel(W,l,r,h,t,.112,night);
    W.q(emit(0,0),emit(1,0),emit(1,1),emit(0,1));
    if(!D)return;
    if(bar){
      panel(D,x-.076,x+.076,h,t,.211,white);
      panel(D,l,r,t-.392,t-.309,.192,white);
    }
    Q(D,[p(l-.171,h-.047,.063),p(l-.171,h-.08,.285),
      p(r+.171,h-.08,.285),p(r+.171,h-.047,.063)],0,.99,0,shade);
  }
  function door(offset,foot){
    const u=len*.5+offset,h=foot+2.174;
    panel(W,u-.723,u+.723,foot-.031,h+.14,.079,white);
    panel(W,u-.64,u+.64,foot,h,.134,night);
    panel(W,u-.567,u+.567,foot+.044,h-.057,.209,id%3?rim:red);
    if(!D)return;
    panel(D,u-.46,u+.46,h-.883,h-.169,.242,night);
    panel(D,u-.05,u+.05,h-.883,h-.169,.284,shade);
    panel(D,u-.453,u+.45,foot+.219,foot+.978,.251,id%3?steel:ox);
    const [x,,z]=p(u,0,.299);
    g.block(x,foot-.397,z,1.622,.397,.841,cinder);
    const [l,,r]=p(u,0,.823);
    g.block(l,foot-.44,r,1.94,.256,.42,shade);
  }
  return {p,len,panel,strip,pane,door,nx,nz};
}

function dwelling(g){
  const {Q,W,D,ground,w,us,vs,top,rise,roof,wall,id,block}=g;
  const y=top-rise,crown=top-1.24,m=rise/4.54,k=1.28/4.31;
  const v=1.24/m,wide=w+.395,hip=4.31,edge=5.618;
  const main=1/hypot(1,m),cross=1/hypot(1,k);
  const foot=g.floor=ground(0,5.571)+.32;
  const crest=(u,z)=>max(top-m*abs(z),crown-k*abs(u));
  for(let j=0;j<12;j++){
    const next=(j+1)%12,line=plane(g,j,next);
    const a=us[j],b=vs[j],c=us[next],d=vs[next];
    const point=i=>[a+i*(c-a),b+i*(d-b)];
    const cut=t=>{
      const [u,z]=point(t);
      const h=crest(u,z);
      const p=[u,h,z],s=[u,y,z];
      return [s,p];
    };
    // Each long wall changes pitch exactly where the valley meets it.
    const breaks=[0,1];
    for(const r of signs)for(const s of signs){
      const l=m*r*(d-b)-k*s*(c-a);
      if(abs(l)<1e-6)continue;
      const t=(1.24+k*s*a-m*r*b)/l;
      if(t<.01||t>.99)continue;
      const [u,z]=point(t);
      if(u*s>=0&&z*r>=0)breaks.push(t);
    }
    if(a*c<0)breaks.push(a/(a-c));
    if(b*d<0)breaks.push(b/(b-d));
    breaks.sort((a,b)=>a-b);
    for(let i=1;i<breaks.length;i++){
      if((breaks[i]-breaks[i-1])*line.len<.053)continue;
      const [l,t]=cut(breaks[i-1]),[r,h]=cut(breaks[i]);
      Q(W,[l,r,h,t],line.nx,0,line.nz,wall,7000);
    }
    if(j===2||j===8){
      for(const d of signs)line.pane(2.24*d,foot+.876,1.756,1.569);
      if(j===2)line.door(0,foot);
      else line.pane(0,foot+1.148,1.271,1.297);
    }else if(j===5||j===11){
      for(const d of signs)line.pane(d*1.866,foot+1.108,1.649,1.322);
      line.strip(W,-.415,.415,y+.333,y+1.203,.041,blue);
      line.strip(W,-.312,.312,y+.432,y+1.114,.132,steel);
      if(D)for(const h of [.53,.74,.95])line.strip(D,-.362,.362,y+h,y+h+.092,.224,white);
    }else if(line.len>3)line.pane(0,foot+.962,2.194,1.473);
  }

  // Main roof and two smaller gables meet along four shared valleys.
  for(const d of signs){
    const V=d*4.54,E=d*edge;
    Q(W,[[-wide,top,0],[wide,top,0],[wide,crown,d*v],[-wide,crown,d*v]],0,main,main*m*d,roof);
    for(const e of signs){
      const U=wide*e,H=hip*e;
      Q(W,[[0,crown,d*v],[U,crown,d*v],[U,y,V],[H,y,V]],0,main,main*m*d,roof);
      Q(W,[[0,crown,d*v],[H,y,V],[H,y,E],[0,crown,E]],e*cross*k,cross,0,roof);
      Q(W,[[U,top,0],[U,y,V],[U,y-.176,V],[U,top-.176,0]],e,0,0,chalk);
      Q(W,[[0,crown,E],[H,y,E],[H,y-.176,E],[0,crown-.176,E]],0,0,d,chalk);
      Q(W,[[H,y,V],[U,y,V],[U,y-.176,V],[H,y-.176,V]],0,0,d,white);
      Q(W,[[H,y,V],[H,y,E],[H,y-.176,E],[H,y-.176,V]],e,0,0,white);
      if(!D)continue;
      Q(D,[[U,y-.176,V],[H,y-.176,V],[e*3.861,y-.176,d*3.901],[U,y-.176,d*3.901]],0,-1,0,shade);
      Q(D,[[U,top-.176,0],[U,y-.176,V],[e*(w-.162),y-.176,V],[e*(w-.162),top-.176,0]],0,-main,-d*main*m,shade);
      Q(D,[[H,y-.176,V],[H,y-.176,E],[e*3.843,y-.176,E],[e*3.843,y-.176,V]],0,-1,0,shade);
      Q(D,[[0,crown-.176,E],[H,y-.176,E],[H,y-.176,d*5.012],[0,crown-.176,d*5.012]],-e*cross*k,-cross,0,shade);
      const vent=e*5.977;
      if(d<0){
        block(vent,top-1.082,d*1.192,.371,1.774,.451,id%3?basecoat:cinder);
        block(vent,top+.649,d*1.192,.55,.133,.592,steel,true);
      }
    }
  }
  if(D)block(0,top-.071,0,2*wide,.145,.191,rim);
}

function store(g){
  const {W,D,Q,top,rise,w,r,ground,id,roof}=g;
  const y=top-rise,R=r+.33,U=w+.28,slope=rise/R,n=1/hypot(slope,1);
  const floor=g.floor=ground(0,0)+.273;
  for(let i=0;i<4;i++){
    const j=(i+1)%4,line=plane(g,i,j);
    const {len,p,panel,nx,nz}=line;
    if(abs(nx)>.5){
      Q(W,[p(0,y),p(len,y),p(len*.5,top)],nx,0,nz,g.wall);
      if(D){
        const k=top-.855;
        line.strip(D,-.549,.549,k,k+.512,.066,white);
        line.strip(D,-.454,.454,k+.063,k+.439,.147,steel);
        for(const h of [.132,.274])line.strip(D,-.487,.487,k+h,k+h+.052,.226,timber);
      }
      continue;
    }
    const yard=id<=1||id===5?nz>0:nz<0;
    const slots=max(2,round(len/3.65));
    const step=len/slots,opening=yard?Math.floor(slots*.46):-1;
    for(let j=0;j<slots;j++){
      const u=(j+.5)*step;
      if(j!==opening){
        if(id===1||j%3!==1)line.pane(u-len/2,min(y-1.585,floor+1.044),1.524,1.131);
        continue;
      }
      const h=min(y-.387,floor+2.694),t=floor;
      panel(W,u-1.462,u+1.462,t-.18,h+.263,.082,wash);
      panel(W,u-1.302,u+1.302,t-.055,h+.071,.133,night);
      for(const d of signs){
        const x=u+.635*d;
        panel(W,x-.598,x+.598,t,h,.195,red);
        if(!D)continue;
        for(let k=0;k<3;k++){
          const a=x-.554+k*.379;
          panel(D,a,a+.337,t+.095,h-.124,.234,ox);
        }
        panel(D,x-.594,x+.595,h-.824,h-.276,.29,night);
        panel(D,x-.074,x+.074,h-.823,h-.281,.36,timber);
        panel(D,x-.591,x+.598,h-1.401,h-1.315,.321,timber);
        const latch=x-d*.48;
        panel(D,latch-.074,latch+.074,t+.961,t+1.261,.386,steel);
      }
    }
  }
  for(const d of signs){
    Q(W,[[-U,top,0],[U,top,0],[U,y,d*R],[-U,y,d*R]],0,n,n*d*slope,roof,-10000);
    Q(W,[[-U,y,d*R],[U,y,d*R],[U,y-.183,d*R],[-U,y-.183,d*R]],0,0,d,timber);
    for(const e of signs){
      Q(W,[[e*U,top,0],[e*U,y,R*d],[e*U,y-.183,R*d],[e*U,top-.183,0]],e,0,0,white);
    }
    if(D)Q(D,[[-U,y-.181,d*R],[U,y-.181,d*R],[U,y-.181,d*(r-.11)],[-U,y-.181,d*(r-.11)]],0,-1,0,shade);
  }
  if(D)g.block(0,top-.102,0,2*U,.233,.298,shade);
}
