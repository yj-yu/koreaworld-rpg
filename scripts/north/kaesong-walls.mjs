// Kaesong walls, UNESCO maps 10-3 and 10-10. The first wall is cut into a
// hillside. The second runs between existing town buildings. Heights, erosion
// and access steps are interpreted. The demolished gates are left absent.
import { TEX, TAU, cos, sin, abs, min, max, round, mix, tint } from './model-kit.mjs';

const stone=0xaaa99e, flint=0x7e7c6e, ochre=0xa6875c, turf=0x898849;
const joints=0x514e40, bark=0x624b36, side=[-1,1];
const patches={
  flake:[4,4,124,74], granite:[132,4,252,74], sod:[4,82,124,148],
  path:[132,82,252,148], bond:[5,157,175,251], east:[185,157,213,251], inner:[219,157,247,251]
};
function uv(key,x,y) {
  const [l,t,r,b]=patches[key];
  return [((l+(r-l)*x)/256-.009)/.982,1-((b+(t-b)*y)/256-.009)/.982];
}
function skin(m,p,key,color=0xffffff,u=0,v=0,U=1,V=1) {
  m.face(...p,color,TEX.screen,[uv(key,u,v),uv(key,U,v),uv(key,U,V),uv(key,u,V)]);
}
function random(seed) {
  let n=seed>>>0;
  return ()=>((n=(1664525*n+1013904223)>>>0)/4294967296);
}
function flat(a,b,c,d,h) {
  return [[a,h,d],[b,h,d],[b,h,c],[a,h,c]];
}
function wall(a,b,c,d,y,h) {
  return [[a,y,c],[b,y,d],[b,h,d],[a,h,c]];
}
function chips(m,x,z,y,w,d,h,q,id) {
  if(!m.near){
    const p=[x,y+h,z],b=flat(x-w*.39,x+w*.39,z-d*.39,z+d*.39,y-.22);
    for(let i=0;i<4;i++)m.tri(b[i],b[(i+1)%4],p,q);
    return;
  }
  const n=5+(id&1), r=random(823*id+41);
  const low=[],high=[],p=[x,y+h,z];
  for(let i=0;i<n;i++){
    const a=(i+.12*r())*TAU/n+id;
    const u=cos(a)*w*(.42+.13*r()),v=sin(a)*d*(.42+.12*r());
    low.push([x+u,y-h*.62,z+v]);
    high.push([x+u*(.61+.28*r()),y+h*(.42+.44*r()),z+v*(.58+.22*r())]);
  }
  for(let i=0;i<n;i++){
    const j=(i+1)%n;
    m.face(low[i],low[j],high[j],high[i],tint(q,.72+.26*r()));
    m.tri(high[i],high[j],p,tint(q,.91+.19*r()));
  }
}

// Spikes of dry grass and the fresh growth are separate for winter.
function grass(m,x,z,y,h,k) {
  if(!m.near)return;
  const tuft=(a,c,n)=>{
    for(let i=0;i<n;i++){
      const t=k+i*2.41+(n===5?.96:0),s=.33+.087*sin(i+k);
      const u=x+a*s*cos(t),v=z+a*s*sin(t);
      m.tri([u-.036,y-.045,v],[u+.038,y-.04,v+.054],
        [u+.41*a*cos(t),y+a*(.79+.23*cos(k+t)),v+.31*a*sin(t)],tint(c,.94+.12*sin(t)));
    }
  };
  tuft(h,0xb69e57,3);
  m.foliage(()=>tuft(h*1.2,0x758537,5));
}

// Canopies are pitched outward from the branch tips. The evergreen ridge
// keeps its broken silhouette when the street trees shed their leaves.
function leaves(m,x,z,y,r,h,c,angle) {
  const n=m.near?7:5,a=[],b=[x,y-h*.41,z],d=[x+r*.16,y+h*.73,z-r*.08];
  for(let i=0;i<n;i++){
    const t=angle+i*TAU/n,u=r*(.88+.22*cos(3*t+angle));
    a.push([x+u*cos(t),y+.16*h*sin(t*4),z+u*sin(t)]);
  }
  for(let i=0;i<n;i++){
    m.tri(a[i],a[(i+1)%n],d,tint(c,.95+.09*cos(i+angle)));
    if(m.near)m.tri(a[i],a[(i+1)%n],b,tint(c,.62));
  }
}
function tree(m,x,z,y,h,k,street=false) {
  const r=h*.024,pine=!street;
  const elbow=[x+.032*h*cos(k),y+.37*h,z+.024*h*sin(k)];
  const top=[x+.077*h*cos(k),y+.86*h,z-.032*h*sin(2*k)];
  if(!m.near){
    m.beam([x,y-.42,z],top,r*1.7,bark,3);
    const canopy=()=>{
      leaves(m,top[0],top[2],top[1],h*.21,h*.32,street?0x688045:0x435b39,k);
      leaves(m,x,z,y+.61*h,h*.32,h*.37,street?0x506733:0x394e34,k*2);
    };
    return street?m.foliage(canopy):canopy();
  }
  m.rect(x,z,r*2,r*2,y+h*.44);
  const u=[x,y-.48,z];
  if(street){
    const waist=mix(u,elbow,1.61/(elbow[1]-u[1]));
    m.beam(u,waist,r*2.08,0xd5cfb8,6);
    m.beam(waist,elbow,r*1.83,bark,6);
  } else {
    m.beam(u,elbow,r*2,0x60402c,6);
    for(let i=0;i<4;i++){
      const a=k+1.58*i;
      m.beam([x,y+.45,z],[x+.72*cos(a),y-.16,z+.72*sin(a)],r*.83,bark);
    }
  }
  m.beam(elbow,top,r*1.23,bark,5);
  for(let i=0;i<8;i++){
    const a=i*2.394+k,t=i*.094;
    const origin=mix(elbow,top,t);
    const arm=h*(.115+.084*(1-t)+.04*cos(i+k));
    const branch=[origin[0]+arm*cos(a),origin[1]+h*(pine?.087:.165),origin[2]+arm*sin(a)];
    const tip=[branch[0]+.065*h*cos(a+.27),branch[1]+h*(pine?.058:.137),branch[2]+.066*h*sin(a+.27)];
    m.beam(origin,branch,r*.64,bark,4);
    m.beam(branch,tip,r*.37,0x594536,3);
    if(street)m.beam(branch,[tip[0]-.11*h*sin(a),tip[1]-.14,tip[2]+.11*h*cos(a)],r*.31,bark,3);
    if(street&&i%2===0){
      const fork=mix(branch,tip,.41);
      m.beam(fork,[tip[0]+.068*h*sin(a),tip[1]+.37,tip[2]-.098*h*cos(a)],r*.227,bark,3);
    }
    const fan=()=>{
      const col=tint(street?0x678342:0x476439,.81+.035*i);
      leaves(m,tip[0],tip[2],tip[1],h*(pine?.188:.205),h*(pine?.134:.26),col,a);
      if(pine)leaves(m,branch[0],branch[2],branch[1],h*.141,h*.09,tint(col,.76),a+.86);
      else if(i%2===0)leaves(m,branch[0],branch[2],branch[1]+.18,h*.175,h*.192,tint(col,.79),a+.97);
    };
    if(street)m.foliage(fan);else fan();
  }
  const crown=()=>leaves(m,top[0],top[2],top[1]+h*.07,h*.155,h*(pine?.172:.266),street?0x718940:0x506b3e,k+.73);
  if(street)m.foliage(crown);else crown();
}

// The low pointed marker is visible in the Palocham overview. Both worn
// labels are plain modern site names. Original lettering is unconfirmed.
function marker(m,x,z,y,a,key) {
  if(!m.near)return;
  m.frame(x,z,a,()=>{
    m.box(0,0,.58,.47,y-.27,y+.13,flint);
    m.box(0,0,.46,.39,y+.1,y+.25,0xafae9f);
    m.box(0,0,.33,.29,y+.22,y+1.35,0xd1cdbd);
    const q=flat(-.18,.18,-.16,.16,y+1.33);
    for(let i=0;i<4;i++)m.tri(q[i],q[(i+1)%4],[0,y+1.52,0],i===1?0xada998:0xe3dfcf);
    skin(m,wall(-.144,.144,.168,.168,y+.32,y+1.28),key);
    m.rect(0,0,.44,.4,y+1.52);
  });
}

// The stonework is authored in elevation. Shared wandering bed joints keep
// the small packing stones between their neighbours even on battered faces.
const flecks=[0xb6b3a3,0xaaa899,0xcebf9d,0xc8c8b4,0xa49878,0x949680,0xb6b9b0,0xa39f8e,0xb6aea4];
const sawn=[0xb6b6ae,0xc1c0b8,0xa9aea8,0xadaea8,0xa7a493,0xbebbac,0xa5a69e];
function masonry(m,a,b,top,n,h,project,id,rough=false,close=true,gain=null) {
  const r=random(6043*id+712);
  const pool=rough?flecks:sawn;
  const wave=(j,x)=>j===0?0:(rough?.064:.017)*sin(x*2.46+j*5+id)+
    (rough?.027:.009)*cos(5*x-7*j);
  const width=rough?.77:1.24;
  for(let j=0;j<n;j++){
    const y=top-j*h;
    let x=a,l=x;
    while(x<b-.001){
      const len=width*(.54+r()*.98);
      const e=x+len+width*.41>b?b:x+len;
      const t=e===b?e:e+(rough?.18:.028)*(r()-.5);
      const row=(x,l,e,t,k=0,count=1)=>{
        const off=(u,s)=>(y-h+wave(j+1,u))*(1-s)+(y+wave(j,u))*s;
        const u=k/count,v=(k+1)/count;
        const J=(v0,v1,f)=>v0+(v1-v0)*f;
        const p=[[J(x,l,u),off(x,u)],[J(e,t,u),off(e,u)],[J(e,t,v),off(t,v)],[J(x,l,v),off(l,v)]];
        const hue=pool[Math.floor(r()*pool.length)],shade=tint(hue,gain?gain(x):.99-.125*j/n);
        const face=rough?'flake':'granite';
        if(!(gain?close(x):close)){
          const visible=p.map(([X,Y],i)=>project(X+(i===0||i===3?.012:-.012),Y+(i<2?.013:-.013),.045));
          skin(m,visible,face,tint(shade,1.13),r()*.16,0,1-r()*.18,1);
          return;
        }
        const outline=[];
        for(let i=0;i<4;i++){
          if(rough&&count===1&&(i===(j+id)%4||r()<.15)){
            outline.push(mix(p[i],p[(i+3)%4],.14+r()*.16),mix(p[i],p[(i+1)%4],.09+r()*.15));
          }else outline.push(p[i]);
        }
        const cx=(x+e+l+t)*.25,cy=y-h*(1-(u+v)*.5);
        const protrusion=(rough?.069:.043)+r()*(rough?.066:.032);
        const back=[],rim=[],tex=[];
        for(const [X,Y] of outline){
          const w=rough?.064:.029,d=rough?.121:.086;
          const A=J(X,cx,w),B=Y+Math.sign(cy-Y)*max(.024,abs(cy-Y)*d);
          back.push(project(X,Y,0));
          rim.push(project(A,B,protrusion+r()*(rough?.04:.011)));
          tex.push(uv(face,max(0,min(1,(X-x)/(e-x))),max(0,min(1,(Y-y+h)/h))));
        }
        for(let i=0;i<rim.length;i++){
          const t=(i+1)%rim.length;
          const slope=outline[i][0]-outline[t][0];
          const color=tint(shade,slope>.1?1.08:slope<-.1?.62:.78);
          m.face(back[i],back[t],rim[t],rim[i],color);
          if(i>0&&t>0)m.tri(rim[0],rim[i],rim[t],tint(shade,1.119),TEX.screen,[tex[0],tex[i],tex[t]]);
        }
      };
      if(rough&&e-x<.65&&r()<.21){
        row(x,l,e,t,0,2);
        row(x,l,e,t,1,2);
      }else row(x,l,e,t);
      x=e;l=t;
    }
  }
}

function creeper(m,x,z,y,h,k) {
  if(!m.near)return;
  const r=random(k+9071);
  for(let i=0;i<3;i++){
    let p=[x+.17*i,y,z],t=x+.17*i;
    for(let j=1;j<=5;j++){
      t+=.17*(r()-.38);
      const a=[t,y-h*(j+.16*i)*.17,z+.078*sin(i+j)];
      m.tri(p,a,[p[0]+.046,p[1],p[2]+.021],0x674d35);
      m.foliage(()=>{
        for(const s of side){
          const b=[a[0]+s*.147,a[1]-.048,a[2]+.078];
          const c=[a[0]+s*(.18+r()*.13),a[1]-.248,a[2]+.14];
          const d=[a[0]+s*.071,a[1]-.184,a[2]+.044];
          m.face(a,b,c,d,tint(0x637735,.79+r()*.34));
        }
      });
      p=a;
    }
  }
}

// Between the cut stone and natural soil the two exposed ends taper into
// grass. The back of the whole ridge meets one 10 m ground grid line.
const ridge=3.48, heel=-4.04;
const sections=[
  [-46,-1.82],[-41,-.91],[-37,.24],[-34.6,-1.06,true],
  [-32,1.32],[-27,1.84],[-22,2.3],[-15,2.62],[-8,2.86],[0,3.1],
  [7,2.86],[14,2.62],[21,2.36],[26,1.97],[29.4,-1.06,true],
  [32,1.43],[36,.54],[39,-.46],[43,-1.63],[46,heel]
];
function ridgeFace(m,a,b,z,index) {
  const cut=a< -36||a>=36;
  const join=(edge)=>{
    const [x,f,stairs]=sections[edge];
    return stairs||edge>=sections.length-1||cut||x< -36||x>=36?z:(z+f)*.5;
  };
  const l=index===0?z:join(index-1),u=join(index+1);
  const align=x=>l+(u-l)*(x-a)/(b-a);
  const h=cut?.44:.373,terrain=1.97-.348*max(l,u);
  const y=ridge-(cut?.24:.092),n=max(2,Math.ceil((y-terrain+.1)/h));
  const low=y-n*h;
  const pt=(x,v,o)=>[x,v,align(x)+(y-v)*(cut?.018:.059)+o];
  const face=[pt(a,low,0),pt(b,low,0),pt(b,y,0),pt(a,y,0)];
  const band=[pt(a,y,0),pt(b,y,0),[b,ridge,z],[a,ridge,z]];
  if(!m.near){
    skin(m,face,'bond',tint(0xffffff,.963),0,0,1,n/8);
    m.face(...band,turf);
    return;
  }
  m.face(...face,joints);
  masonry(m,a,b,y,n,h,pt,index,!cut);
  skin(m,band,'sod',0xd1b58c);
  const r=random(index*451);
  for(let x=a+.24;x<b-.2;x+=.44+.58*r()){
    const h0=.07+r()**2*.27;
    chips(m,x,z-.054,ridge-.067,.39+.56*r(),.28+.17*r(),h0,r()>.6?flint:stone,round(x*17));
    if(r()>.33)grass(m,x+.09,z-.24,ridge,.19+r()*.35,index+x);
  }
  if(!cut&&b-a>3.2){
    for(let x=a+.58;x<b-.5;x+=.86+r()*1.2){
      const q=align(x)+.42+r()*.4,g=1.97-.348*q;
      grass(m,x,q,g,.22+r()*.34,x*5);
      if(r()>.42)chips(m,x+.19,q,g,.38,.31,.23,flint,round(x*9));
    }
    if(index%3!==1)creeper(m,(a+b)*.5,z+.169,ridge,.63+r()*1.08,index);
  }
}
function ascent(m,a,b,i) {
  // The turf entrance is level with the summit. The last lower stone is
  // within a single step of the compacted dirt path.
  for(let k=0;k<22;k++){
    const z=7.74-.4*k,y=.04+.16*k;
    const face=wall(a,b,z,z,y-.16,y);
    if(!m.near)continue;
    m.tread((a+b)/2,z-.2,b-a,.4,y);
    skin(m,face,'flake',tint(0xd2cabc,.872+.08*sin(i+k)));
    const x=a+.57+(k*29%17)*.077;
    skin(m,flat(a,x,z-.4,z,y),'granite',tint(0xd4cbb6,.91+.08*cos(k)));
    skin(m,flat(x,b,z-.4,z,y),'granite',tint(0xd6cfb8,.94-.07*sin(k)));
    if(k%3===i%3)grass(m,a+.06,z-.12,y,.19,k);
    if(k%4===2)grass(m,b-.07,z-.34,y,.14,k-3);
    for(const p of [a,b]){
      const v=max(z-.4,sections[p===a?i-1:i+1][1]);
      const X=p===a?p-.036:p+.036;
      if(v<z-.01)m.face(...wall(X,X,v,z,-.15,y),tint(flint,.96+.11*cos(k)));
    }
  }
  if(m.near){
    for(const x of [a-.42,b+.42]){
      m.tread(x,7.25,.84,1.52,.04);
      m.box(x,7.25,.84,1.52,-.23,.04,flint,0,1,1,0xbab4a8);
    }
  }else{
    m.face([a,-.06,7.74],[b,-.06,7.74],[b,ridge,-1.06],[a,ridge,-1.06],stone);
  }
}

function crest(m) {
  if(m.near)for(const s of side){
    const x=s*46.68;
    m.tread(x,-3.07,1.36,1.26,3.32);
    skin(m,flat(x-.68,x+.68,-3.70,-2.44,3.32),'sod');
    m.face(...wall(x-.68,x+.68,-2.44,-2.44,2.84,3.32),turf);
  }
  let prev=heel;
  for(let i=0;i<sections.length;i++){
    const [a,z,stairs]=sections[i];
    const abrupt=a<=-34.6||a>=36||stairs||sections[i-1]?.[2];
    if(abs(z-prev)>.015&&abrupt){
      const lo=min(z,prev),hi=max(z,prev);
      const X=a+(z>prev?.036:-.036);
      const face=wall(X,X,lo,hi,-.17,ridge);
      if(m.near){
        const h=.39,n=Math.ceil((ridge-(1.97-.348*hi)+.09)/h);
        m.face(...face,joints);
        const s=z>prev?-1:1;
        masonry(m,lo,hi,ridge,n,h,(p,y,v)=>[a+s*v,y,p],i+16,false,false);
      }else m.face(...face,flint);
    }
    if(!abrupt&&abs(z-prev)>.015){
      m.face(...wall(a,a,z,prev,ridge-.105,ridge),0x8c824a);
    }
    prev=z;
    if(i===sections.length-1)break;
    const b=sections[i+1][0];
    const p=flat(a,b,heel,z,ridge);
    m.face(...wall(a,b,heel,heel,ridge-.24,ridge),ochre);
    m.tread((a+b)/2,(heel+z)/2,b-a,z-heel,ridge);
    if(m.near){
      const edge=min(.35+.29*cos(i*.85),z-.38);
      skin(m,flat(a,b,heel,-2.6,ridge),'sod');
      skin(m,flat(a,b,-2.6,edge,ridge),'path',tint(0xe2d1b7,.985+.038*sin(i)));
      skin(m,flat(a,b,edge,z,ridge),'sod');
    }else m.face(...p,turf);
    if(stairs)ascent(m,a,b,i);
    else ridgeFace(m,a,b,z,i);
  }
}

// A grass shoulder over the stone crest and bare soil where small blocks
// have fallen away. Keep a clear band down the middle for footsteps.
function shoulder(m) {
  if(!m.near)return;
  const r=random(125);
  for(let i=0;i<sections.length-1;i++){
    const [a,z,stairs]=sections[i],b=sections[i+1][0];
    if(stairs||z<.7)continue;
    const k=Math.ceil((b-a)*1.65);
    const strip=(x,i)=>{
      const h=ridge+.06+.33*r()+.068*sin(x*1.23);
      return [[x,ridge-.04,z-.76-.22*r()],[x,h,z-.36-.22*r()],[x,ridge-.13,z+.09],
        [x,2.04-.348*z,z+.18],[x,1.965-.348*(z+i),z+i]];
    };
    let left=strip(a,.68);
    for(let j=1;j<=k;j++){
      const u=.55+.71*r(),x=a+(b-a)*j/k,right=strip(x,u);
      for(const n of [0,1]){
        const color=tint(n===0?0x908647:0x776943,.88+.19*r());
        m.face(left[n],right[n],right[n+1],left[n+1],color);
      }
      m.face(left[3],right[3],right[4],left[4],tint(0x928559,.91+r()*.11));
      if(r()<.61)grass(m,x,right[1][2],right[1][1],.14+r()*.25,x);
      if(j<k&&r()<.29)chips(m,x,z-.24,ridge+.116,.56+r()*.23,.45,.27,flint,round(x*35));
      left=right;
    }
  }
  for(const [x,z] of [[-27,1.84],[-15,2.62],[0,3.1],[14,2.86],[26,2.36]]){
    creeper(m,x-.14,z+.26,ridge+.18,.73+1.24*r(),round(x+50));
  }
}

function path(m) {
  // The footpath follows the low side of the wall, clear of both entrances.
  if(!m.near)return;
  const r=random(1630);
  let a=6.1,b=10;
  for(let x=-48;x<48;x+=3){
    const c=6.06+.43*r(),d=9.86+.37*r();
    skin(m,[[x,-.044,b],[x+3,-.044,d],[x+3,-.044,c],[x,-.044,a]],
      'path',tint(0xe8dcc7,.953+.061*r()));
    for(let j=0;j<4;j++){
      const X=x+.77*j;
      if(abs(X+33.3)>2&&abs(X-30.7)>2)grass(m,X,5.91,-.1,.14+.28*r(),X);
      if(r()>.53)grass(m,X+.14,10.33,-.1,.19+.37*r(),X+.33);
    }
    a=c;b=d;
  }
}

export function palocham(m) {
  crest(m);
  path(m);
  shoulder(m);
  marker(m,-38.16,2.02,1.26,.34,'east');
  for(const [x,z,h,i] of [[-45,-8,6.8,14],[-29,-11,8.2,3],[-12,-12,6.2,5],[-4,-9,7.7,6],
    [13,-10,8.2,4],[18,-13,5.7,18],[38,-8,7.4,7],[42,-12,5.3,11]])
    tree(m,x,z,3.38,h,i);
  for(const [x,z,h,i] of [[-40,14.2,5.4,22],[-7,13.7,6.7,1],[15,13.4,6,4],[34,14,5.3,2]])
    tree(m,x,z,-.11,h,i);
  const r=random(9407);
  // Fallen blocks break up the junction between the apron and stony verge.
  for(const [x,z,s] of [[-45,4.1,1.05],[-27,4.8,.7],[-10,4.15,.55],[6,4.7,.62],
    [22,4.52,.91],[38,4.61,1.23],[44,3.8,.94],[-11,12.33,.9],[26,12.45,1.09]]){
    const y=max(-.12,1.97-.348*z);
    chips(m,x,z,y,1.85*s,1.4*s,s,tint(flint,1.07+.16*r()),round(x*3));
    m.rect(x,z,1.47*s,1.13*s,y+s);
    if(m.near)for(let i=0;i<4;i++){
      const a=x+s*(.45+r()*.89)*side[i%2],b=z-.54+r(),t=max(-.12,1.97-.348*b);
      chips(m,a,b,t,.51+r()*.42,.65,(.27+r()*.16)*s,stone,16+i);
      grass(m,a+.25,b,t,.33+.26*r(),a);
    }
  }
  if(!m.near)return;
  for(let i=0;i<85;i++){
    const x=r()*94-47;
    grass(m,x,-4.32-r()*.62,3.39,.19+r()*.28,i*1.7);
    grass(m,x,10.76+r()*1.32,-.11,.28+r()*.34,i);
  }
}

// Southwest inner wall. Long straight courses laid on both faces. Broken
// parapet stones survive in short runs. The elevation is a reconstruction,
// so the taper at either end doubles as an accessible route onto the wall.
const half=1.84;
const profile=[
  [-73,2.28],[-57,4.38],[-47,4.38],[-32,3.68],[-24,3.68],[-10,3.12],
  [-3,3.12],[11,2.56],[19,2.56],[30,2.14],[43,1.72],[52,1.72],
  [60,1.16],[73,-1.5]
];

function elevation(x) {
  // Samples along the 146 m spine of the existing 10 m terrain.
  const samples=[[-73,2.14],[-54,1.43],[-26,.67],[-12,.39],[0,-.02],
    [22,-.69],[30,-.87],[50,-1.18],[60,-1.39],[73,-1.56]];
  for(let i=1;i<samples.length;i++){
    const [v,t]=samples[i],[u,h]=samples[i-1];
    if(x<=v)return h+(t-h)*(x-u)/(v-u);
  }
  return -1.56;
}

function spine(m,a,b,h,i) {
  const g=min(elevation(a),elevation(b));
  const n=max(1,Math.ceil((h-g+.116)/.335)),y=h-.056,lo=y-n*.335;
  const length=b-a;
  m.tread((a+b)/2,0,length,half*2,h);
  for(const s of side){
    const z=s*half;
    m.face(...wall(a,b,z,z,lo,y),joints);
    m.face(...wall(a,b,z,z,y,h),flint);
    skin(m,flat(a,b,min(z,z-s*.8),max(z,z-s*.8),h),'sod',tint(0xe1dbbd,.97+.026*sin(i)));
  }
  const t=half-.8;
  skin(m,flat(a,b,-t,t,h),'path',tint(0xf3ebd1,.961+.037*sin(i*.61)));
}

// The first tread and last landing match both the sloping street and a
// plateau in the crest. The free edge is laid in alternating stone lengths.
function stair(m,a,w,h,rise,n,dir) {
  const v=dir*half,u=v+dir*2.32,landing=2.54;
  const q=dir>0?16:4,end=a+n*w,low=min(elevation(a-landing),elevation(end))-.19;
  function step(x,d,y,j) {
    m.tread(x+d/2,(u+v)/2,d,abs(u-v),y);
    const split=.5+.14*sin(3*j);
    skin(m,flat(x,x+d,v,v+(u-v)*split,y),'granite',0xdcd9c9);
    skin(m,flat(x,x+d,v+(u-v)*split,u,y),'granite',0xc8cabe);
    m.face(...wall(x,x+d,u,u,low,y),tint(flint,.93+.07*cos(j)));
    m.face(...wall(x+d,x+d,u,v,y-rise,y),tint(stone,.86+.06*sin(q+3*j)));
    if(j%4===1)grass(m,x+.04,u-.06*dir,y,.12+.08*cos(j),j*4);
  }
  step(a-landing,landing,h,0);
  const point=(t,y,v0)=>[a-landing-v0,y,dir*t];
  const bottom=elevation(a-landing)-.19;
  m.face(...wall(a-landing,a-landing,u,v,bottom,h),joints);
  masonry(m,abs(v),abs(u),h,Math.ceil((h-bottom)/.32),.32,point,q);
  for(let i=0;i<n;i++)step(a+i*w,w,h-(i+1)*rise,i+1);
  for(let j=0;j<11;j++){
    const edge=min(end,a+(j+1)*w*2)-.036;
    const y=h-(j+1)*.32;
    if(y<low+.11)break;
    masonry(m,a-landing,edge,y+.296,1,.30,(t,k,v0)=>[t,k,u+dir*(v0+.005)],j+q,false,false);
  }
}

// Carry each bed joint through several changes in the height of the walk.
// Short courses close the half block at the broken edge below some treads.
function streetFace(m,steps) {
  for(const s of side){
    const z=s*half;
    for(let j=0;j<23;j++){
      const base=4.04-.28*j;
      let band=null;
      function lay() {
        if(!band)return;
        const {a,b,h}=band;
        const point=(x,y,t)=>[x,y,z+s*t];
        const gain=x=>min(1,.71+max(0,base-elevation(x))*.14);
        const close=x=>s===1?(x< -17||x>11&&x<33):(x>36||x< -51);
        masonry(m,a,b,base+h,1,h,point,89+123*s+j*196,false,close,gain);
      }
      for(const [a,b,h]of steps){
        const stop=min(h-.06,base+.28);
        if(min(elevation(a),elevation(b))-.145>=stop||stop<base+.1){
          lay();band=null;continue;
        }
        if(band&&abs(band.h-(stop-base))<.005)band.b=b;
        else {
          lay();
          band={a,b,h:stop-base};
        }
      }
      lay();
    }
  }
}

function rampart(m) {
  if(!m.near){
    for(let i=1;i<profile.length;i++){
      const [a,y]=profile[i-1],[b,t]=profile[i];
      const n=Math.ceil((b-a)/6);
      for(let j=0;j<n;j++){
        const l=a+(b-a)*j/n,r=a+(b-a)*(j+1)/n;
        const p=y+(t-y)*j/n,q=y+(t-y)*(j+1)/n;
        for(const s of side){
          const z=half*s;
          skin(m,[[l,elevation(l)-.22,z],[r,elevation(r)-.22,z],[r,q,z],[l,p,z]],'bond',0xf9f5ee);
        }
      }
      m.face([a,y,half],[b,t,half],[b,t,-half],[a,y,-half],0x988e5d);
    }
    for(const [x,v,h,q] of [[14.12,25.86,2.56,4.16],[-57.54,-48.34,4.38,-4.16]]){
      const g=elevation(v),z=q<0?-half:half;
      m.face([x,h,z],[v,g,z],[v,g,q],[x,h,q],stone);
      m.tri([x,h,q],[v,g,q],[x,g,q],flint);
    }
    return;
  }
  let last=profile[0][1];
  const steps=[];
  for(let i=1;i<profile.length;i++){
    const [u,y]=profile[i-1],[v,h]=profile[i];
    const n=max(1,round(abs(h-y)/.14));
    const count=n+(i===1||i===profile.length-1?1:0);
    for(let j=0;j<count;j++){
      const a=u+(v-u)*j/count,b=u+(v-u)*(j+1)/count;
      const t=y+(h-y)*min(j,n)/n;
      if(abs(t-last)>.01)m.face(...wall(a,a,-half,half,min(t,last),max(t,last)),stone);
      spine(m,a,b,t,steps.length);
      steps.push([a,b,t]);
      last=t;
    }
  }
  for(const [x,h] of [profile[0],profile[profile.length-1]])m.face(...wall(x,x,-half,half,h-.36,h),flint);
  streetFace(m,steps);
  stair(m,16.66,.46,2.56,.16,20,1);
  stair(m,-55,.37,4.38,.16,18,-1);
}

// Low surviving lips, riffled grass and a second row of fractured coping.
// Interrupt the lip at both flights, so every landing opens to the walk.
function coping(m) {
  const r=random(3845);
  for(const [a,b,y,s] of [[-55.4,-47.4,4.38,1],[-31.8,-24.4,3.68,-1],
    [-30.7,-25.8,3.68,1],[-9.8,-4.3,3.12,1],[11.1,18.4,2.56,-1],
    [43.4,51.9,1.72,1],[43.2,50.8,1.72,-1]]){
    const z=s*(half-.22),u=z-s*.19,v=z+s*.19;
    if(!m.near){
      m.face(...wall(a,b,v,v,y,y+.26),stone);
      m.face(...flat(a,b,u,v,y+.26),stone);
      continue;
    }
    let x=a;
    while(x<b-.05){
      const t=min(b,x+.74+r()*.79);
      if(r()>.16){
        const h=y+.13+r()*.16;
        const broken=(x-a>.7&&b-t>.28&&cos(x*1.47)>-.21);
        m.box((x+t)/2,z,t-x-.024,.36,y-.06,h,tint(stone,.83+r()*.25));
        if(broken){
          const H=h+.21+.078*cos(x*2.17),start=x+.074,end=t-.062;
          m.box((start+end)/2,z,end-start,.318,h-.032,H,tint(stone,.81+.12*sin(x*1.67)));
          m.rect((x+t)/2,z,t-x,.39,H);
          if(t-x>.99)grass(m,x+.29,z-.07*s,H,.22,x*2.66);
        }else if(r()<.36)chips(m,x+.26,z,h,.51,.29,.196,tint(stone,.81+r()*.32),round(x*9));
      }else grass(m,x,z,y,.35,x+36);
      x=t;
    }
    if(b-a>4.2){
      const x=(a+b)*.5;
      creeper(m,x,s*(half+.16),y+.046,1.1+.76*r(),round(a*2));
      creeper(m,x+.36,s*(half+.19),y,.86+.48*r(),round(b*3));
    }
  }
  if(!m.near)return;
  for(const s of side){
    for(let x=-63;x<59;x+=.79+r()*.83){
      if(s===1&&x>13.45&&x<27||s===-1&&x> -58.3&&x< -46)continue;
      const z=s*(half+.38+.42*r()),y=elevation(x)-z*max(0,.017-x*.00044);
      grass(m,x,z,y,.15+.18*r(),x);
      if(r()<.37)chips(m,x,z+.12*s,y,.52+.25*r(),.31+.32*r(),.16+.19*r(),flint,round(x*7));
    }
  }
}

// The bordering lanes take their plaster panels over a stone footing and
// low pierced balustrades from nearby public streets photographed in 2014.
function enclosure(m,a,z,n,open) {
  const d=2.48,w=d*n;
  const ground=x=>elevation(x)-z*max(.005,.017-.00042*x);
  const back=z>0?1:-1;
  if(!m.near){
    const u=ground(a),v=ground(a+w),h=open?1.16:1.85;
    m.face([a,u-.36,z],[a+w,v-.36,z],[a+w,v+h,z],[a,u+h,z],open?0xbdbbb2:0xcfc1a4);
    return;
  }
  for(let i=0;i<=n;i++){
    const x=a+i*d,y=ground(x),h=y+(open?1.48:2.16);
    m.box(x,z,.32,.416,y-.34,h,0xc4c1ae);
    m.box(x,z,.4,.48,h-.063,h+.042,0x939183);
    m.rect(x,z,.34,.38,h+.04);
    if(i===n)break;
    const u=x+d/2;
    m.box(u,z,d-.26,.27,y-.44,y+.56,0x817e72,TEX.stone,1.02,.28);
    m.box(u,z,d-.18,.324,y+.52,y+.652,0xd2cbb7);
    if(open){
      for(let j=1;j<8;j++){
        const X=x+.15+j*(d-.3)/8;
        m.face(...wall(X-.064,X+.064,z-.07,z-.07,y+.64,y+1.16),0xc3c0b4);
        m.face(...wall(X-.044,X+.044,z+.064,z+.064,y+.64,y+1.16),0xc3c0b4);
        m.face(...wall(X-.064,X-.044,z-.07,z+.064,y+.64,y+1.16),0x8b887e);
      }
    }else{
      m.box(u,z,d-.29,.206,y+.62,y+1.77,0xe2dec8);
      for(const s of side){
        const q=z+s*.13;
        m.face(...wall(x+.29,x+d-.29,q,q,y+.802,y+1.66),0xbea679);
      }
    }
    const top=y+(open?1.25:1.9);
    m.box(u,z,d-.24,.32,top-.18,top,open?0xd1d0be:0x929281);
    m.rect(u,z,d-.24,.31,top);
    if(i%2===0)grass(m,x+.35,z-back*.29,y,.22,x+z);
  }
}

// Surveyed street buildings constrain this path. The paired edge heights
// are sampled on the unchanged terrain and leave a gap to the closest wing.
function alley(m) {
  if(!m.near)return;
  const edge=[
    [-75,6.72,2.14,2.08],[-68,6.49,1.82,1.76],[-63,6.62,1.62,1.54],[-57,6.47,1.38,1.31],
    [-51,6.94,1.16,1.09],[-45,7.1,1,.94],[-37,6.75,.81,.75],[-30,6.21,.68,.63],
    [-23,5.92,.55,.5],[-18,5.46,.47,.41],[-12,4.99,.34,.27],[-6,4.28,.21,.14],
    [-1,4.35,.02,-.02],[6,5.42,-.26,-.3],[12,5.98,-.43,-.47],[17,6.12,-.55,-.57],
    [23,6.52,-.68,-.7],[29,5.94,-.8,-.81],[35,6.12,-.92,-.94],[41,6.43,-1.02,-1.04],
    [50,6.72,-1.14,-1.15],[56,6.47,-1.28,-1.28],[63,5.96,-1.38,-1.38],
    [69,5.49,-1.46,-1.46],[75,5.37,-1.54,-1.55]
  ];
  const r=random(991);
  const pair=([x,z,u,v])=>[[x,u,z-1.1],[x,v,z+1.1]];
  for(let i=1;i<edge.length;i++){
    const [a,b]=pair(edge[i-1]),[c,d]=pair(edge[i]);
    skin(m,[b,d,c,a],'path',tint(0xe4d7c3,.967+r()*.062));
    for(const [p,q,s]of [[a,c,-1],[b,d,1]]){
      for(let j=0;j<8;j++){
        const u=mix(p,q,j/8),v=mix(p,q,(j+1)/8),h=mix(u,v,.48);
        const w=h[2]+s*(.42*r()+.14);
        m.tri(u,v,[h[0],h[1]-.085,w],tint(0xa58e63,.94+r()*.13));
        if(j%2===1&&r()<.65)grass(m,h[0],w,h[1]-.071,.14+r()*.16,i+j);
      }
    }
  }
  // Loose chips at the ends of surviving parapet runs.
  for(const [x,z,n]of [[-57.2,2.34,6],[-31,2.86,9],[-7,2.44,7],[5.36,2.48,8],
    [35.88,2.35,6],[51.8,2.87,9],[-33.1,-2.84,7],[18,-2.48,6],[41.5,-2.46,7]]){
    for(let j=0;j<n;j++){
      const u=x+2.4*r()-1.2,v=z+.55*r()-.2;
      const y=elevation(u)-v*max(.004,.017-u*.00044);
      chips(m,u,v,y,.39+r()*.56,.35+r()*.33,.12+r()*.23,tint(stone,.74+.26*r()),j+round(x*6));
    }
  }
}

export function banwol(m) {
  rampart(m);
  coping(m);
  alley(m);
  marker(m,34.62,3.13,-.91,-.28,'inner');
  enclosure(m,-66,13.82,6,false);
  enclosure(m,26,13.61,8,true);
  enclosure(m,-32,-9.42,6,false);
  enclosure(m,50,-12.6,6,true);
  for(const [x,z,y,h,angle] of [[-60,10,1.32,8,7],[-37,11.4,.51,7.6,4],
    [-17,8.5,.32,6.2,3],[7,8.9,-.45,8.5,1],[25,11.1,-.86,6.2,9],
    [42,11.3,-1.21,8.9,12],[60,8.9,-1.46,6.8,0],
    [-64,-9.6,2.09,7.5,20],[-33,-7.5,1.08,6.4,19],[-16,-7.8,.67,7.8,15],
    [2,-6.16,-.05,7.3,7],[26,-9.2,-.78,7.1,6],[52,-9.3,-1.23,9.2,23]])
    tree(m,x,z,y,h,angle,true);
}
