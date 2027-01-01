// Inner Kumgang. The origin is the mapped junction of Wontong brook and
// the East Kumgang River. Heights are estimates relative to 690 m.
import { sin, cos, TAU, DEG, min, max, abs, hypot, mix, TEX, tint } from './model-kit.mjs';

const stone=TEX.tower, cuts=TEX.station;
const sides=[-1,1], table=(n,f)=>Array.from({length:n},(_,i)=>f(i));
const noise=t=>sin(t*72.14+3.8304*sin(t*1.31));
const shift=([x,y,z],a,b,c)=>[x+a,y+b,z+c];
const up=([x,y,z],d)=>[x,y+d,z];
const interp=(a,b,t)=>a+t*(b-a);
const birch=0xabba64, oak=0x829451, conifer=0x456745, juniper=0x789455;
const quartz=0xe6dece, feldspar=0xd1b5a2, grit=0xb7aca1, wet=0x877769;
function uv(x,y,w,h) {
  const at=(u,v)=>[(u/256-.009)/.982,1-(v/256-.009)/.982];
  return [at(x,y+h),at(x+w,y+h),at(x+w,y),at(x,y)];
}
const jet=[stone,213,5,39,157];
const white=uv(...jet.slice(1)),grain=uv(4,4,142,159),smooth=uv(154,4,52,159);
const moss=uv(4,172,107,79),leaf=uv(119,172,63,79),planks=uv(189,172,63,78);
const calligraphy=uv(5,5,245,116),manphok=uv(4,126,153,56),baduk=uv(165,165,85,85);
const marks=uv(126,190,30,58),smallCuts=uv(163,126,84,34),marker=uv(4,191,114,60);

// A natural joint seen in section. All points stay on their source face.
function seam(m,start,end,w,c,offset=[0,0,.02]){
  const a=shift(start,...offset),b=shift(end,...offset);
  m.face(a,b,up(b,w*.6),up(a,w),c);
}

// Asymmetric chipped blocks with a dipping cap. Small stream cobbles use
// the same profile with fewer corners and no marked bedding planes.
function talus(m,x,z,rx,rz,y,height,seed,c=grit,hard=false) {
  const n=hard&&m.near?7:5,t=seed*31.2;
  const major=hard&&m.near;
  const points=table(n,i=>{
    const a=t+(i+.16*noise(i+t))*TAU/n;
    const v=.97+.095*noise(t-i*3);
    return [cos(a)*v*rx,y,sin(a)*v*rz];
  });
  const top=[x+.22*rx*sin(seed),y+height,z+.24*rz*cos(seed)];
  const toe=points.map(p=>shift(p,x,0,z));
  const joint=points.map(([a,,b],i)=>[x+a*(1.02+.11*noise(t+i)),y+height*(.47+.12*noise(i+2*t)),z+b]);
  const lip=points.map(([a,,b],i)=>shift(top,a*(.68+.15*noise(i+t)),height*(-.145+.092*sin(t+i)),b*(.71+.18*noise(t-i))));
  for(let i=0;i<n;i++){
    const j=(i+1)%n,p=lip[i],q=lip[j];
    const k=tint(c,1+.075*noise(t+i));
    if(major)m.face(toe[j],toe[i],joint[i],joint[j],tint(k,.78),stone,grain);
    m.face(major?joint[j]:toe[j],major?joint[i]:toe[i],p,q,k,stone,grain);
    m.tri(q,p,top,tint(c,1.13),stone,i===1&&major?moss:grain);
  }
}

// Angular pine boughs and single-season deciduous crowns have independent
// ranges. A low fan of flattened pads above each branch gives the pines
// their wind-swept outline even when the surrounding oaks have shed leaves.
function canopy(m,p,r,h,c,t,small) {
  const n=m.near?(small?5:7):4,top=shift(p,.21*r,h*.86,-.13*r),bottom=up(p,-h*.53);
  const rim=table(n,i=>{
    const a=t+i*TAU/n,v=r*(.93+.19*noise(t+i));
    return shift(p,v*cos(a),h*(.02+.27*noise(2*t+i)),v*sin(a));
  });
  for(let i=0;i<n;i++){
    const a=rim[i],b=rim[(i+1)%n];
    m.tri(b,a,top,tint(c,1.18+.124*noise(i+t)),stone,leaf);
    m.tri(a,b,bottom,tint(c,.82+.11*noise(i+t)),stone,leaf);
  }
}
function tree(m,x,z,y,h,t,c=conifer,detail=false) {
  const pine=c===conifer||c===juniper;
  const trunk=0x66503e;
  const sway=.2*h*sin(4.8*t),span=h*(pine?.39:.35);
  const a=[x,y-.14,z],b=[x+.28*sway,y+.43*h,z+.052*h*cos(t)];
  const p=[x+sway,y+h*(pine?.94:.76),z+.11*h*sin(t)];
  const crown=fn=>pine?fn():m.foliage(fn);
  if(!m.near){
    m.beam(a,p,h*.059,trunk,3);
    crown(()=>canopy(m,up(p,pine?-h*.19:0),span,h*(pine?.33:.4),c,t,true));
    return;
  }
  m.beam(a,b,h*.073,trunk,4);
  m.beam(b,p,h*.044,0x48382c,4);
  const n=detail?(pine?9:7):4;
  for(let i=0;i<n;i++){
    const j=i/(n-1),a=t+i*2.42;
    const q=mix(b,p,j*.74);
    const r=span*(.7+.25*sin(t*2+i))*(pine?1-.6*j:1-.33*j);
    const elbow=shift(q,r*cos(a)*.56,(pine?-.028:.047)*h,r*sin(a)*.56);
    const tip=shift(q,r*cos(a),h*(pine?.105+.035*sin(t+i):.168),r*sin(a));
    if(detail){
      m.beam(q,elbow,h*.031,trunk,3);m.beam(elbow,tip,h*.022,trunk,3);
    }else m.beam(q,tip,h*.031,trunk,3);
    crown(()=>{
      const k=tint(c,.90+j*.26+.084*noise(t+i));
      canopy(m,tip,span*(pine?.59:.74),h*(pine?.125:.227),k,t+i,!detail);
      if(detail&&i%2===0){
        const v=shift(tip,-.31*span*sin(a),-.053*h,.31*span*cos(a));
        canopy(m,v,span*.44,h*(pine?.094:.156),tint(k,.94),t+12-i,true);
      }
    });
  }
  crown(()=>canopy(m,p,.57*span,h*(pine?.1:.31),tint(c,1.18),t,false));
}

// Granite chips and opposite leaflets under the broadleaf canopy. The
// leaves share the season range while the small woody stems remain.
function ferns(m,x,z,y,size,k) {
  const root=[x,y,z];
  const stalk=shift(root,.13*size,.63*size,.05*size);
  m.beam(root,stalk,.048,0x584935,3);
  m.foliage(()=>{
    for(let j=0;j<8;j++) {
      const a=k+j*2.41,r=(.46+.32*noise(j*.45+k))*size;
      const u=cos(a),v=sin(a),w=.13*size;
      const neck=mix(root,stalk,.26+.093*j);
      const mid=shift(neck,u*r*.64,.27*size,v*r*.64);
      const tip=shift(mid,u*r*.53,.117*size*noise(k+j),v*r*.53);
      const left=shift(mid,v*w,0,-u*w),right=shift(mid,-v*w,0,u*w);
      m.tri(left,right,neck,tint(oak,1+.15*noise(j+k)),stone,leaf);
      m.tri(right,left,tip,tint(birch,.94+.17*noise(j+k)),stone,leaf);
    }
  });
}

// A concave, weather-darkened soffit over the west side. Its upper half
// projects towards the approach while daylight remains visible under it.
function gateRock(m) {
  const y=-53;
  const sections=[
    [-2.28,-2.85,-3.32,-3.76],
    [-4.39,-4.81,-5.13,-5.31],
    [-4.86,-5.34,-5.75,-5.28],
    [-4.48,-5.17,-5.51,-5.06],
    [-3.69,-4.47,-4.84,-4.52],
    [-2.15,-2.59,-2.91,-2.8]
  ];
  const cuts=[-7.12,-5.76,-4,-2.84,-1.17,-.28];
  const rings=sections.map(([a,b,c,d],i)=>{
    const z=cuts[i],q=noise(i*14.77);
    const r=max(1.03,2.39+.31*z);
    return [[-2.08,y+r,z],[a,y+r+.17+.12*q,z],[b,y+2.65+.19*q,z+.08],
      [c,y+3.14+.11*q,z+.17],[d,y+4.75+.31*q,z-.13],
      [-3.11+.33*q,y+5.7+.44*q,z-.37],[-1.67,y+5.51+.42*q,z-.33]];
  });
  for(let i=1;i<rings.length;i++) {
    const a=rings[i-1],b=rings[i];
    for(let j=1;j<a.length;j++){
      const p=[a[j-1],b[j-1],b[j],a[j]],co=[0,0x74513c,0x95745d,0xb29277,0xb59f8a,0xc5b8a6,0xbbaf9a][j];
      m.face(...p,tint(co,1+.074*noise(i+j)),stone,i===1&&j>4?moss:grain);
      if(j===4&&m.near)seam(m,a[3],b[3],.06,0x674633,[-.038,0,0]);
    }
  }
  for(const ring of [rings[0],rings.at(-1)])for(let j=2;j<ring.length;j++){
    m.tri(ring[0],ring[j-1],ring[j],0xa58d74,stone,grain);
  }
  m.rect(-3.1,-3.46,2.73,5.64,y+5.29,y+1.54);
  m.rect(-2.86,-1.12,1.42,1.85,y+4.64,y+2.28);
  if(!m.near)return;
  // A thin, irregular stepping surface sits just above the woodland path.
  const cutsX=[-6.56,-5.69,-4.37,-3.28,-2.42,-1.14,-.13,1.24,2.52,3.23,4.12];
  for(let j=1;j<cutsX.length;j++){
    const x=cutsX[j-1],u=cutsX[j],v=y+.11+.037*noise(j),w=1.004+.14*sin(j);
    const a=[x,v,-w],b=[x,v,w],c=[u,v,w],d=[u,v,-w];
    const co=tint(0xaf9883,.95+.13*noise(j*5));
    m.face(a,b,c,d,co,stone,grain);
    for(const s of sides) {
      const mid=shift(mix(a,d,.54),0,.047,w*(1+s+.28*s));
      m.tri([x,v,w*s],[u,v,w*s],mid,tint(co,.94),stone,grain);
      talus(m,x+.27,w*1.24*s,.38,.23,y-.36,.67+.12*noise(j*7+s),j+s,wet);
    }
    m.tread((x+u)/2,0,u-x,2*w-.094,v);
    for(const e of [[a,b],[b,c],[c,d],[d,a]])m.face(e[0],e[1],up(e[1],-.39),up(e[0],-.39),wet,stone,grain);
  }
  for(const s of sides){
    for(const [x,z,r,d,t] of [[-7.62,3.9,1.61,1.1,.71],[-5.57,3.18,1.22,.86,.94],
      [-3.15,3.13,1.16,.69,.53],[1.18,2.42,.81,.84,.82],[4.79,3.84,2.75,1.53,1.72],[5.6,5.2,2.43,1.24,2.6]]){
      talus(m,x,z*s,r,d,y-.97,.99+t,x*3.08+z,0x97826c,true);
    }
    // Twigs trace the canopy across the opening. The far end of the arch
    // remains in daylight when its leaves vanish.
    const branch=[[-6.7,y-.36,6.49*s],[-5.61,y+3.28,4.65*s],[-5.39,y+4.53,2.54*s],[-4.19,y+5.25,.57*s]];
    for(let j=1;j<branch.length;j++){
      const a=branch[j-1],b=branch[j];
      m.beam(a,b,.48-.12*j,0x554737,5);
      for(let k=0;k<4;k++){
        const key=s*(j*10+k+3);
        const t=mix(a,b,.12+.21*k);
        const d=shift(t,1.75*noise(key),1.18+.81*cos(key),1.25*sin(key+22));
        m.beam(t,d,.075,0x4d4235,4);
        m.foliage(()=>canopy(m,d,1.45+.45*sin(key),.74+.17*sin(key+4),k%2?oak:birch,key,true));
      }
    }
    for(let i=0;i<24;i++){
      const x=-8.1+i*.59,z=s*(2.8+.85*noise(4.73*i+s));
      if(x< -2.2&&x> -4.4&&s===-1)continue;
      const r=.73+.29*sin(i*12.4);
      ferns(m,x,z,y-.24,r,i+s);
    }
  }
}

// The gate lies about 100 m along the path from the temple. The published
// opening is roughly 5 m across, 2.5 m high and 4 m deep.
// Its two leaning rocks leave the native trail and the view through it open.
function stoneGate(m) {
  m.frame(-308.24,193.02,-24*DEG,()=>{
    const base=-53;
    gateRock(m);
    for(const s of sides) {
      const left=s<0;
      const rock=left?0xbfae9c:0xaca08d;
      const ring=(x,i)=>{
        const a=.08*noise(i*73+s*1.8),z=left?-.04:.04,y=base+.045*noise(i+s);
        const toe=s*(2.38-x*.081);
        return [
          [x,base-.7,toe+s*.68],[x,base+.02,toe],
          [x,y+1.12,toe*.6],[x,y+2.02,toe*.245],
          [x,y+2.55,z],[x-.17,y+3.05,-z*2],
          [x-.26,y+(left?5.36:4.14)+a*3,s*.54],
          [x-.19,y+(left?6.23:5.23)+a*5,s*3.35],
          [x+.17,y+(left?5.78:4.3)+a*4,s*6.39],
          [x+.36,y+3.23+a*2,s*8.47],[x+.05,base-2,s*8.22],
        ];
      };
      const slices=(m.near?[-2,-1.41,.29,1.53,2]:[-2,2]).map(ring);
      for(let i=1;i<slices.length;i++) {
        const a=slices[i-1],b=slices[i];
        for(let j=0;j<a.length-1;j++){
          const k=j<4?tint(0x987052,.87+.08*j):tint(rock,.98+.095*noise(i+j));
          m.face(a[j],b[j],b[j+1],a[j+1],k,stone,j===8?moss:grain);
        }
      }
      for(const face of sides) {
        const a=face<0?slices[0]:slices.at(-1);
        const apex=[face*(left?4.16:4.52),base+(left?3.19:2.98),s*(left?4.23:5.86)];
        const rim=a.map(([x,y,z],j)=>[x+face*(.17+abs(z)*.14+.07*noise(7*j+s)),y-.095,z+s*.09]);
        for(let j=0;j<a.length;j++){
          const k=(j+1)%a.length;
          m.face(a[j],a[k],rim[k],rim[j],tint(rock,j<4?.84:.96),stone,grain);
          m.tri(rim[j],rim[k],apex,tint(rock,.97+.09*sin(j+s)),stone,j===7?moss:grain);
        }
        if(m.near){
          for(const j of [2,6,8]){
            const b=mix(rim[(j+1)%a.length],apex,.54);
            const q=[.033*face,0,0];
            seam(m,rim[j],b,.066,0x574337,q);
            seam(m,b,mix(apex,rim[j+2],.17),.045,0x846e54,q);
          }
        }
      }
      m.rect(0,s*5.11,6.12,6.06,base+(left?6.2:5.15));
      m.rect(0,s*1.39,5.09,1.43,base+3.82,base+.88);
      m.rect(0,s*.49,4.56,.45,base+3.22,base+2.01);
      for(const x of [-3.28,3.19]){
        talus(m,x,s*4.26,2.14,1.52,base-1.2,2.91,x+s,0xb99e7d,true);
        m.rect(x,s*4.28,2.21,2.39,base+1.6);
      }
    }
    m.rect(0,0,4.74,.56,base+4.42,base+2.39);
    if(m.near) {
      for(const s of sides){
        for(const [x,z] of [[-.6,5.6],[-4.69,6.1],[-8.3,5.23],[8.32,5.44]]){
          const h=x>1?.08:-.11;
          ferns(m,x,z*s,base+h,1.66+.41*sin(x+s),x);
        }
      }
      // The marker is a separate stone at the left toe in the site view.
      const x=-3.28,z=-2.03;
      m.box(x,z,.88,1.35,base-.15,base+.23,wet);
      m.box(x,z,.54,1.03,base+.23,base+.99,0xbcb5a1);
      m.face([x-.31,base+.252,z-.505],[x-.31,base+.252,z+.505],
        [x-.31,base+.99,z+.505],[x-.31,base+.99,z-.505],0xf7faff,cuts,marker);
      m.rect(x,z,.93,1.43,base+1.04);
      talus(m,-3.45,-2.82,.72,.58,base-.5,1.29,14,grit,true);
      talus(m,-4.41,-1.68,.47,.52,base-.44,.82,13,wet,true);
      talus(m,-3.38,1.97,.62,.73,base-.62,1.46,2,grit,true);
      talus(m,1.84,2.1,.75,.89,base-.54,1.61,7,wet,true);
      for(let i=0;i<36;i++){
        const a=-7+.43*i,b=(i%2?1:-1)*(1.3+abs(1.04*noise(i)));
        talus(m,a,b,.14+.18*abs(sin(i)),.19,base-.21,.39+.14*noise(i+.4),i,grit);
      }
    }
    for(const [x,z,d,h,c] of [[1,-7,.22,9,birch],[-2,9,.03,12,oak],[6,4,.19,10,birch],
        [-8,-6,.06,13,oak],[8,-7,.08,12,conifer],[-6,6,.12,9,oak],[1,-4,5.43,3,juniper]]){
      tree(m,x,z,base+d-.8,h,x*.58+z,c,true);
    }
  });
}

// Coordinates on the same two triangles as Model.face. A small normal
// offset keeps the fine veins and weathering attached across the diagonal.
function skin(a,b,c,d,s,t) {
  return s+t<=1
    ? a.map((v,i)=>v+s*(b[i]-v)+t*(d[i]-v))
    : c.map((v,i)=>v+(1-s)*(d[i]-v)+(1-t)*(b[i]-v));
}
function fissure(m,panel,k,c) {
  const [a,b,c1]=panel;
  const dx=b[0]-a[0],dz=b[2]-a[2],h=hypot(dx,dz);
  const n=[-dz/h*.042,0,dx/h*.042];
  const at=(s,t)=>shift(skin(...panel,s,t),...n);
  const rx=min(.047,.089/h);
  for(let j=0;j<3;j++){
    const start=.25+j*.26+noise(k-13*j)*.13;
    const s=i=>start+.043*noise(k+j*3+i)+.074*sin(i*.57+j);
    const phase=j===1?.26:0,n=4+j;
    for(let i=0;i<n;i++){
      const a=s(i),b=s(i+1),r=rx*(1+.43*noise(k+i)),u=phase+i*.65/n,v=phase+(i+1)*.65/n;
      m.face(at(a,u),at(a+r,u),at(b+r,v),at(b,v),tint(c,j===1?.54:.75));
    }
  }
  if(c1[1]-a[1]>3.4&&noise(k)<-.62){
    const s=.24+.11*sin(k),t=.32+.16*cos(k);
    m.face(at(s-.08,t-.1),at(s+.032,t-.13),at(s+.048,t+.23),at(s-.014,t+.18),
      tint(c,1.04),stone,moss);
  }
}

// Local cross-section after each fracture. The sharp offsets at the
// horizontal joints leave the shaded lips visible from the valley floor.
function spur(m,x,z,rx,rz,seed,c,profile,hero=false) {
  const full=m.near&&hero;
  const contour=full
    ? [[-.77,1.01],[-.23,1.035],[.53,1],[.9,.81],[1,.14],[.9,-.78],[.61,-1],[-.73,-.89],[-.98,-.31],[-.93,.62]]
    : [[-.74,1.01],[.56,1],[.99,.52],[.89,-.69],[-.6,-1],[-.95,-.06]];
  const levels=m.near?profile:profile.filter((p,i)=>!i||i===profile.length-1||
    (profile.length>5&&i===Math.floor(profile.length*.57)));
  const ring=levels.map(([y,w,u=0,v=0,s=.06],j)=>contour.map(([a,b],i)=>{
    const t=i+seed*13;
    return [
      x+u+a*rx*w*(1+.037*noise(t+j)),
      y+s*a*rx+min(.17,.013*rx)*noise(t+5*j)+min(.37,rz*.033)*b,
      z+v+b*rz*w*(1+.065*noise(t-j))
    ];
  }));
  const n=contour.length;
  for(let j=1;j<ring.length;j++){
    const b=ring[j-1],a=ring[j],lip=levels[j][0]-levels[j-1][0]<1.09;
    for(let i=0;i<n;i++){
      const k=(i+1)%n,p=[b[i],b[k],a[k],a[i]];
      const co=tint(c,(lip?.718:1)+.068*noise(i*13+j+seed));
      m.face(...p,co,stone,grain);
      if(full&&!lip&&(i<4||i===n-1)&&hypot(...a[i].map((v,j)=>v-b[i][j]))>4.1)
        fissure(m,p,seed+i+7*j,co);
    }
  }
  const last=levels.at(-1),top=ring.at(-1);
  const peak=[x+(last[2]||0),last[0]+min(1.3,rx*.16),z+(last[3]||0)];
  for(let i=0;i<n;i++)m.tri(top[i],top[(i+1)%n],peak,tint(c,1.12),stone,grain);
}

function cliff(m) {
  m.frame(2,-75,25*DEG,()=>{
    // The paler second crest to the west and the mostly wooded spine.
    spur(m,-11,-31,35,25,1,0xd5ccc0,[[-7,1.04],[19,.97,-2,-1],[34,.65,1,-2],[45,.4,3,-4],[50,.27,4,-6]]);
    spur(m,11,-22,23,22,2,0x958978,[[-6,1],[16,1.09],[27,.79,-4,-1],[39,.57,-6,-6]]);
    spur(m,0,-2,27,18,4,0x887564,[[-7,1.15],[13,1],[30,.87],[40,.61,-2,-1]]);
    // Main split screen of granite. The central block swells forward above
    // a narrow neck, followed by a slanted, broken cornice and a dark pinnacle.
    spur(m,-.8,11.1,7.7,9.3,7,0xc1ae99,[
      [-4,1.18],[7.3,1.02,0,1],[11,.86,.6,.3],[12.2,.72,.6,1,-.036],
      [16,.78,1.34,.75,-.098],[16.5,.89,1.49,1.4,-.102],[17.4,1,1.35,1.6,-.112],
      [26.98,1.03,.36,.26,-.068],[28.63,.93,.1,-.1,-.11],[29.2,.83,-.5,-.16,-.14],
      [32.76,.91,-1,-.4,-.19],[33.31,.86,-1.14,-.53,-.186],
      [39.6,.72,-1.6,-1,-.24],[44.2,.56,-2.56,-1,-.18],[45.3,.4,-3.45,-1.7,-.26]
    ],true);
    spur(m,11.3,7.12,8.7,11.4,11,0xbfa997,[
      [-5,1.1],[10.6,.88,.23,-.83],[13.22,1.04,.84,-.07,-.012],
      [24.33,.97,.11,-.51,-.154],[24.9,.9,-.15,-.64,-.138],[29.66,.86,-.72,-.77,-.238],
      [30.32,.98,-1.4,-1.22,-.23],[35.03,.84,-2.64,-1.22,-.26],[39.65,.71,-3.87,-2,-.3],
      [42.41,.51,-5.22,-2.27,-.16]
    ],true);
    spur(m,-12.48,5.49,7.61,10.22,13,0x89745e,[
      [-4,1.19],[11.51,.94,-.1,0,.29],[23.11,.83,.3,.3,.34],[29.83,.7,1.4,.8,.32],
      [30.55,.89,1.43,1.3,.34],[36.8,.68,2.72,1.54,.23],[42.6,.43,3.14,.8,.27]
    ],true);
    spur(m,21.46,2.77,8.68,10.88,16,0x988878,[
      [-7,.93],[8.2,1.08,-.82,-2],[16.74,.9,-2,-1],[26,.77,-3.1,-2.2,-.22],[32.87,.48,-5.2,-3.12,-.26]
    ],true);
    spur(m,-3.93,20.02,9.42,5.51,19,0xac9b89,[
      [-4,1.11],[4,1.04,1,.14,-.08],[4.61,1.08,.72,-.06,-.11],[9.62,.95,.63,-.6,-.08],[10.01,.84,.67,-.87,-.12]
    ],true);
    spur(m,14.05,14.98,8.8,3.66,23,0xb7a897,[[-5,1],[5.62,1,.64,.24],[9.12,.69,.4,-.79,-.27]],true);
    if(m.near) {
      for(const [x,z,rx,rz,y,h] of [[-13,15,4.8,4.3,8,5],[-10,15.8,2.8,2.6,11,5],
        [4,19.7,1.8,2.1,7,6],[5.5,18.6,2.7,2.5,10.4,5.6],[1.4,20.5,3.3,1.4,11.7,3.4],
        [-7.3,16.8,2.4,2,17.4,3.1],[8.46,14.99,2.1,1.6,13.2,11.7],
        [15.4,15.29,1.1,1.9,8.75,7.1],[-7.8,11.7,2.17,3.69,34,6.52],[-6.34,10,2.1,3.4,39,7.4],
        [-.5,7,4.6,5.91,39.3,6.74],[8.79,4,4.3,4.7,38.4,5.18]]){
        talus(m,x,z,rx,rz,y,h,1.28*x+z,0xa89781,true);
      }
    }
    for(const [x,z,w,d,h] of [[-1,-5,48,34,33],[-4,14,22,17,22],[-3,22,16,6.2,9.2],
      [12,11,16.8,11.4,19.2],[23,1,10,14.4,16],[-16,9,9.8,10.44,18],[-9,-33,53,27,42]]){
      m.rect(x,z,w,d,h);
    }
    // Roots cling to horizontal cracks, especially under the upper cap.
    for(const [x,z,y,h,c] of [
      [-6.1,9,45.6,5.7],[-.3,11.5,44.2,4.8,oak],[10,2,40.1,5.9],
      [17,7,34.9,5.1,birch],[22,10.6,17.2,7.17],[-9.7,17.2,12.7,6.8,juniper],
      [-9,21.4,9.9,9.8,oak],[4.82,22.6,7.82,13.12],[20,16.99,5.96,6.63,birch],
      [-13.8,20,4.27,10.4,oak],[-19,6.1,28.5,8.8],[-7,-32.6,49.1,6.25],
      [7,-25.5,40.33,8.31,oak],[17.6,-28,38.27,8.24]
    ])tree(m,x,z,y,h,13*x+z,c||conifer,true);
    // A broken chain of rooted hanging shrubs on the diagonal joints.
    if(m.near)for(const [x,z,y,w,n] of [
      [-9.7,18.7,10,3.3,7],[1.2,15.7,38.66,4.1,6],[6.9,17,16.3,1.8,4],
      [-10.08,11.62,31.59,3.28,5],[20,9.81,18.24,6,8],[-7.1,-31.6,48.81,6,8],
      [-13.9,18.81,6.19,6,11],[11.17,17,7.13,4,7],[-7.74,20.01,18.34,2.2,7],
      [5.15,20.56,10.4,4.87,9],[12.63,11.3,35.6,2.91,8],[-11,13.76,33.8,4,7]
    ]){
      const heart=[x,y+.21,z-.97];
      m.beam([x*.76,y-2.5,z-5.1],heart,.22,0x5e4735,3);
      for(let i=0;i<n;i++){
        const k=i+x*31,u=x+w*noise(k);
        const p=[u,y+1.33+1.51*noise(7+k),z+1.3*noise(k+2)];
        m.beam(heart,p,.104,0x554a37,3);
        canopy(m,p,1.69+.58*sin(k),1.13+.4*cos(k),i%2?juniper:conifer,k,true);
      }
    }
  });
}

// Smooth water and short rapids alternate down both reaches. The control
// points run upstream, each with X, Z, relative level and half width.
const river=[
  [-102,122,-12.92,5],[-95,111,-11.37,5],[-77,89,-7.15,6],[-54,63,-4.65,6],
  [-36,40,-3.55,7],[-25,24,-2.42,5.4],[-18,12,-1.98,7.2],[-13,5,-1.88,6.1],
  [-10,1,-0.36,6.4],[-4,-5,0.12,7.2],[6,-10.5,0.34,6.5],[17,-15.5,0.48,8.0],
  [27,-18,0.68,8.7],[36,-21,0.76,7.9],[49,-26,0.94,6.2],[55,-31,1.24,5.8],
  [62,-38,1.34,5.9],[67,-45,1.5,5.1],[73,-54,1.66,5.2],[81,-63,1.93,6.8],
  [93,-76,2.2,6.7],[104,-88,2.62,5.6],[117,-102,2.94,4.3],[123,-110,3.6,6.1],
  [137,-123,3.84,6],[151,-136,4.06,5.3],[163,-147,4.76,5.6],[177,-155,4.94,6.1],
  [190,-160,5.27,4.9],[202,-162,5.46,5.5],[214,-162,5.9,7.8],[229,-162,6.02,8.5],
  [240,-164,6.23,7.3],[253,-166,6.66,5.5],[262,-167,6.78,4.5],[270,-169,7.18,5],
  [280,-172,7.51,6],[294,-177,8.5,4.1],[307,-184,9.55,4.8],
];
const brook=[
  [-6,-5,-0.06,5.4],[-14,-8,0.12,4.8],[-21,-13,0.26,4.4],[-28,-18,0.45,5.6],
  [-34,-26,0.57,4.2],[-39,-34,0.74,4.6],[-44,-41,1.18,3.8],[-48,-48,2.1,4],
  [-54,-58,2.54,4.1],[-58,-70,4.32,3.5],[-62,-83,7.81,4.4],[-61,-98,12.03,3.6],
  [-57,-114,15.14,3.3],[-55,-130,17.22,4.3],
];

function transects(channel) {
  return channel.map(([x,z,y,w],i)=>{
    const [a,b]=channel[max(i-1,0)],[d,e]=channel[min(i+1,channel.length-1)];
    const l=hypot(d-a,e-b),nx=(b-e)/l,nz=(d-a)/l;
    return (s,h=0,extra=0)=>{
      const distance=w*s+extra;
      return [x+distance*nx,y+h,z+distance*nz];
    };
  });
}
function watercourse(m,channel) {
  const side=channel===brook;
  const cut=transects(channel);
  for(let k=1;k<cut.length;k++){
    const a=cut[k-1],b=cut[k],rise=b(0)[1]-a(0)[1];
    const distance=hypot(b(0)[0]-a(0)[0],b(0)[2]-a(0)[2]);
    const slope=rise/distance,rapid=slope>.044;
    const n=m.near?max(1,min(Math.ceil(distance/4),Math.floor(rise/.044))):1;
    for(let i=0;i<n;i++){
      const f=(s,t,h=0,w=0)=>mix(a(s,h,w),b(s,h,w),(i+t)/n);
      const deep=side?.97:.19+.58*(sin(k*1.71)+1)*.5;
      const band=rapid?0xaadedd:tint(0x4a9488,.8+.4*deep);
      const t=m.near?[-1,-.8,-.45,.17,.67,.89,1]:[-1,1];
      for(let j=1;j<t.length;j++){
        const s=t[j-1],u=t[j],l=(s+u)*.5;
        const rim=abs(l)>.8,foam=rapid||(!rim&&abs(l)>.5&&slope>.022);
        const c=foam?(rim?0xd4efde:band):rim?0x779982:tint(band,.94+.081*noise(i*1.17+j+12*k));
        m.face(f(s,0),f(u,0),f(u,1),f(s,1),c,stone,foam?white:smooth);
      }
      if(!m.near)continue;
      // Broken menisci along the bank and pale transverse ripples in pools.
      for(const s of sides){
        const g=.956+.03*noise(i+k);
        m.face(f(s*(g-.047),.04,.041),f(s*g,.04,.041),f(s*.967,.69,.041),f(s*.913,.96,.041),
          rapid?0xd7fffb:0x97bba6,stone,smooth);
      }
      for(let j=0;j<(rapid?5:2);j++){
        const seed=17*k+i*2.42+j*1.69;
        const u=.19+.53*abs(noise(seed)),s=.74*noise(seed+3);
        const w=rapid?.024:.125,r=rapid?.21:.016;
        m.face(f(s-w,u-r,.043),f(s+w,u-r,.043),f(s+w*.51,u+r,.043),f(s-w*.68,u+r,.043),
          rapid?0xf1ffff:0xa9daca,stone,smooth);
      }
    }
    for(const s of sides){
      // The submerged edge turns up into a pale ledge. Each joint shares
      // its high and low endpoints with the neighbouring strip.
      const shelf=(section,j)=>{
        const a=noise(j+s*4);
        return [
          section(s,-.098),section(s,.12+.09*a,.24*s),section(s,.37+.15*a,(1.78+.56*a)*s),
          section(s,.6+.28*a,(4.61+1.15*a)*s),section(s,m.near?-1.03+.37*a:3.22+1.41*a,(9.2+1.25*a)*s),section(s,-7,(m.near?10.98:15.1)*s)
        ];
      };
      const p=shelf(a,k-1),q=shelf(b,k);
      const bank=m.near?[0,1,2,3,4,5]:[0,3,4,5];
      // Down the middle of Wontong's mouth the inner shoals disappear.
      if((side&&k===1)||(!side&&s<0&&k>=8&&k<=10))continue;
      for(let j=1;j<bank.length;j++){
        const i=bank[j-1],n=bank[j],c=[0x82745e,0xb5a389,quartz,0xbfb09e,0x887766][i];
        m.face(p[i],p[n],q[n],q[i],tint(c,.986+.056*noise(k+7*j)),stone,grain);
      }
    }
  }
}

// Mapped abutments on w589959630 and w589959628. Photographs show narrow
// green boards, wire hangers, low hand cables and no overhead cross bar.
const first=[[-55.93,-14.72,3.44],[-10.48,-34.25,3.44]];
const second=[[225.71,-146.76,8.94],[227.84,-173.96,8.94]];
function along(m,a,b,fn) {
  const x=b[0]-a[0],z=b[1]-a[1];
  m.frame(a[0],a[1],Math.atan2(z,x),()=>fn(hypot(x,z)));
}
function crossing(m,ends,sag) {
  const [a,b]=ends;
  along(m,a,b,L=>{
    const rise=a[2],n=m.near?(L>35?20:14):4;
    const w=L>35?1.23:1.12;
    const cable=0x4b5051,rope=0xb3bab2,green=0x649176;
    const h=x=>rise-4*sag*(x/L)*(1-x/L);
    for(let j=0;j<n;j++) {
      const x=L*j/n,u=(j+1)*L/n,l=h(x),r=h(u);
      const p=[x,l,-w],q=[x,l,w],s=[u,r,w],t=[u,r,-w];
      m.face(p,q,s,t,0xecf9e3,stone,planks);
      if(m.near){
        m.face(up(q,-.18),up(p,-.18),up(t,-.18),up(s,-.18),0x58584a);
        m.tread((x+u)/2,0,u-x+.018,w*2,(l+r)*.5);
        if(j>0)m.face([x-.037,l+.026,-w],[x-.037,l+.026,w],[x+.037,l+.026,w],[x+.037,l+.026,-w],0x9a9172);
      }
      for(const side of sides){
        const z=w*side;
        const a=[x,l,z],b=[u,r,z];
        m.face(up(a,-.18),up(b,-.18),b,a,j%3?0x8f886c:0x677566);
        if(!m.near)continue;
        m.rect((x+u)/2,z,u-x+.036,.15,max(l,r)+1.22);
        for(const off of [-.14,.42,.74,1.13]){
          m.beam(up(a,off),up(b,off),off===1.13?.078:.048,off===1.13?cable:off<0?green:rope,4);
        }
        const A=up(a,1.16+.22*(2*x/L-1)**2),B=up(b,1.16+.22*(2*u/L-1)**2);
        m.beam(A,B,.056,0x424247,4);
        m.beam(up(a,-.13),A,.059,cable,4);
        const mid=mix(a,b,.5);
        m.beam(up(mid,-.1),up(mid,1.15),.043,0x8a8f85,3);
        m.beam(up(a,-.11),shift(a,0,-.242,-.26*side),.065,0x5a6259,3);
      }
    }
    for(const e of [0,L]){
      const s=e?1:-1;
      for(const side of sides){
        const z=side*w;
        m.box(e,z,.34,.32,rise-.48,rise+1.72,0x6e776e);
        if(!m.near)continue;
        m.box(e,z,.45,.4,rise+1.72,rise+1.82,rope);
        for(const t of [.39,.78,1.08,1.41])m.box(e,z,.372,.36,rise+t,rise+t+.077,0xc7c8b0);
        const end=[e+1.77*s,rise+.15,z+side*.84];
        m.beam([e,rise+1.48,z],end,.094,cable,5);
        m.beam([e,rise+1.39,z],up(end,-.13),.06,rope,4);
        m.box(end[0],end[2],.6,.51,rise-.51,rise+.23,grit);
        m.rect(e,z,.4,.4,rise+1.82);
      }
      m.box(e+.33*s,0,.89,w*2+.9,rise-5.3,rise-.105,grit,TEX.stone,5,5);
    }
  });
}

function nameFace(m,x,z,w,h,y,art,colour) {
  m.face([x-w/2,y,z+h/2],[x+w/2,y,z+h/2],[x+w/2,y,z-h/2],[x-w/2,y,z-h/2],colour,cuts,art);
}
function apron(m) {
  m.frame(-10.48,-34.25,-15*DEG,()=>{
    const y=3.38;
    m.face([-.16,y,14.46],[56,y,14.46],[56,y,-6.2],[-.16,y,-6.2],quartz,stone,grain);
    m.tread(27.94,4.12,56.05,20.55,y);
    for(const s of sides){
      const z=s<0?-6.2:14.46;
      const station=i=>i===0?-.16:i*7;
      const edge=i=>[station(i),y,z];
      const ledge=i=>[station(i)-.18*noise(i+6),y-.28-.14*noise(i+4),z+s*(1.49+.51*sin(i))];
      const toe=i=>[station(i)*.986,-1.2,z+s*(6.95+.84*noise(i))];
      const foot=i=>shift(toe(i),0,-5,s*1.27);
      for(let j=0;j<8;j++) {
        const start=s>0&&j===1?1.54:j;
        m.face(edge(start),edge(j+1),ledge(j+1),ledge(start),tint(grit,1.24+.04*noise(j)),stone,grain);
        m.face(ledge(start),ledge(j+1),toe(j+1),toe(start),tint(grit,1.11+.063*noise(j)),stone,grain);
        m.face(toe(start),toe(j+1),foot(j+1),foot(start),wet,stone,grain);
      }
      // Continue the wave-worn ledge around the end of the apron, where
      // the two streams meet. Both ends share vertices with the sidewall.
      for(const c of sides){
        const i=c<0?0:8,x=station(i);
        const a=[x+c*3,-3.82,s>0?17.23:-9.5];
        const b=[x+c*2.18,y-1.07,z+s*2.46];
        const d=[x+c*2.86,-2.1,z+s*5.18];
        m.tri(edge(i),ledge(i),b,quartz,stone,grain);
        m.tri(edge(i),b,a,grit,stone,grain);
        m.face(ledge(i),toe(i),d,b,0xb7a493,stone,grain);
        m.tri(a,b,d,0x93816a,stone,grain);
        m.face(toe(i),foot(i),up(d,-4),d,wet,stone,grain);
      }
    }
    for(const x of [-.16,56]){
      const s=x<0?-1:1;
      m.face([x,y,-6.2],[x,y,14.46],[x+s*3,-3.82,17.23],[x+s*3,-3.82,-9.5],grit,stone,grain);
    }
    for(const [x,z,r,h] of [[-2.36,16.5,3.38,5.83],[.64,18.6,2.27,5.24],
      [13.52,17.12,2.14,5.74],[22.81,17.71,2.64,5.2],[25.17,18.4,1.66,5.31],
      [41.76,17.33,3.52,5.65],[53.4,16.71,2.02,5.47],[57.41,14.19,3.71,6.27]]){
      talus(m,x,z,r,r*.73,-3.61,h,x+9,grit,true);
    }
    if(!m.near)return;
    nameFace(m,24,7.81,9.24,4.44,y+.037,calligraphy,0xf8ede3);
    nameFace(m,34,9.87,5.1,1.87,y+.037,manphok,0xf0ecdf);
    nameFace(m,12.46,4.54,1.58,1.58,y+.037,baduk,0xf9f0e5);
    // A scattering of far smaller, eroded incisions. No dedications or
    // personal names are supplied where the historical views are indistinct.
    for(const [x,z,n] of [[11,3,4],[13.7,4.8,4],[28.87,6.18,8],[29.11,8.12,3],
      [19,5.77,2],[20.2,10.58,7],[24.41,11.06,8],[36,11.98,9],[41,4.8,5],[5.39,10.74,9]]){
      for(let i=0;i<n;i++){
        const d=.105*noise(x+3*i);
        nameFace(m,x+i*.443,z+d,.365,.86+d,y+.038,i%4?marks:smallCuts,tint(0xeae5da,1+.04*noise(i)));
      }
    }
    // Pegmatite bands along the apron. Broken sections avoid the inscriptions.
    for(let j=0;j<20;j++){
      const x=.37+j*2.7,z=j%3===0?5:11;
      let p=[x,y+.026,z];
      for(let i=0;i<7;i++){
        const u=x+.47*(i+1),v=z+.427*(i+1)+noise(i+j)*.25;
        const q=[u,y+.026,v];
        if((z>10||x<8||x>37)&&u<55){
          const w=.068+.046*noise(i-j);
          m.face(p,q,shift(q,0,0,w),shift(p,0,0,w),tint(0xc1b39e,1+.084*noise(j+i)));
        }
        p=q;
      }
    }
    // A lower wave-polished platform looks back across both branches.
    for(let i=0;i<6;i++){
      const top=y-(i+1)*.154,z=14.41+.56*(i+.5);
      m.box(8.85,z,3.72,.57,-.6,top,grit,TEX.stone,5,5,tint(quartz,1-.014*i));
      m.tread(8.85,z,3.68,.57,top);
    }
    m.face([4.67,2.35,20.46],[12.83,2.35,20.46],[12.83,2.35,17.68],[4.67,2.35,17.68],quartz,stone,grain);
    for(const s of sides){
      const x=s<0?4.67:12.83;
      m.face([x,2.35,17.68],[x,2.35,20.46],[x+1.6*s,-1.25,22.17],[x+1.98*s,-1.25,17.42],grit,stone,grain);
    }
    for(let j=0;j<5;j++){
      const edge=i=>[4.67+1.632*i,2.35,20.46];
      const ledge=i=>[4.67+1.632*i,2.1+.16*noise(i),20.81+.33*cos(i)];
      const toe=i=>[3.07+2.272*i,-1.25,22.17];
      m.face(edge(j),edge(j+1),ledge(j+1),ledge(j),0xcbbca5,stone,grain);
      m.face(ledge(j),ledge(j+1),toe(j+1),toe(j),grit,stone,grain);
    }
    m.tread(8.75,19.07,8.1,2.72,2.35);
  });
}

// The unmapped short crossing between the two mapped spans is represented
// by the stepping stones described on the old walk. The original line
// changes banks here and no additional suspension bridge is assumed.
const ascent=[
  [-165.75,104.77,-.87],[-149.65,77.8,.32],[-127.41,33.63,1.27],
  [-102.79,15.97,2.1],[-72.96,4.8,2.79],first[0]
];
const upper=[
  [40.16,-48.2,3.38],[47.26,-61.68,3.73],[53.42,-58.89,3.62],
  [76.13,-50.98,3.08],[81.81,-47.26,3.49],[116.37,-83.53,4.68],
  [139.56,-100.27,5.45],[174.59,-131.42,6.88],[197.78,-143.97,7.8],
  [224.53,-143.97,8.94],second[0]
];
const returnPath=[second[1],[228.31,-178.84,9.03],[263.58,-203.02,9.11]];
function path(m,plan) {
  for(let i=1;i<plan.length;i++){
    const a=plan[i-1],b=plan[i],rise=b[2]-a[2];
    const exposed=plan===upper&&i===3;
    const forest=plan===ascent;
    const wide=exposed?1.12:forest?1.72:1.49;
    const n=exposed?13:max(2,Math.ceil(abs(rise)/.157));
    const shoulder=forest?4.6:3.37;
    along(m,a,b,L=>{
      if(!m.near){
        m.face([0,a[2],-wide],[0,a[2],wide],[L,b[2],wide],[L,b[2],-wide],forest?0xba9e77:quartz);
        if(!exposed)for(const s of sides){
          const edge=s*(wide+shoulder);
          m.face([0,a[2],wide*s],[L,b[2],wide*s],[L,b[2]-1,edge],[0,a[2]-1,edge],grit);
          m.face([0,a[2]-1,edge],[L,b[2]-1,edge],[L,b[2]-5,edge],[0,a[2]-5,edge],wet);
        }
        return;
      }
      for(let j=0;j<n;j++){
        const k=j+i*37;
        const left=j===0;
        const right=j===n-1;
        const x=L*j/n-(left?(i===1?.24:1.02):.036);
        const u=L*(j+1)/n+(right?(i===plan.length-1?.23:1.05):.02);
        const h=a[2]+rise*(j+.5)/n;
        const width=wide+.076*noise(k);
        const plank=[x,h,width],e=[x,h,-width],f=[u,h,-width],g=[u,h,width];
        const co=tint(exposed?0xb7ab99:forest?0xc1b5a4:0xd0c6b3,1+.061*noise(1.54*k));
        m.face(plank,g,f,e,co,stone,grain);
        m.tread((x+u)/2,0,u-x-.024,2*width-.107,h);
        if(exposed) {
          // Overhanging tops sit on narrow rocks with open water between.
          const r=(x+u)/2;
          for(const s of sides){
            m.face([x,h,width*s],[u,h,width*s],[u-.13,h-.28,(width-.08)*s],[x+.18,h-.3,(width-.08)*s],wet,stone,grain);
            const v=s<0?x:u;
            m.face([v,h,width],[v,h,-width],[v-.14*s,h-.29,.08-width],[v-.14*s,h-.29,width-.08],wet,stone,grain);
          }
          m.face([x+.18,h-.3,width-.08],[x+.18,h-.3,.08-width],[u-.13,h-.28,.08-width],[u-.13,h-.28,width-.08],wet);
          talus(m,r,0,(u-x)*.35,1.54,-.66,h+.59,k,grit,true);
        } else {
          for(const s of sides) {
            const v=s*width,middle=v+s*(shoulder+.91*noise(k));
            const y=h-(.94+.39*noise(k+1));
            m.face([x,h,v],[u,h,v],[u,y,middle],[x,y,middle],tint(co,.82),stone,grain);
            m.face([x,y,middle],[u,y,middle],[u,h-8,middle],[x,h-8,middle],wet,stone,grain);
          }
          for(const v of [x,u]){
            const r=width+shoulder+.91*noise(k);
            const y=h-(.94+.39*noise(k+1));
            m.face([v,h,width],[v,h,-width],[v,h-4.4,-width],[v,h-4.4,width],wet,stone,grain);
            for(const s of sides)m.face([v,h,s*width],[v,y,s*r],[v,h-4.4,s*r],[v,h-4.4,s*width],
              tint(co,.62),stone,grain);
          }
        }
      }
    });
  }
}

// Keep an open route between the boulders. Hard turns reserve a short
// extension in the old heading for a following camera.
const sightLines=[ascent,first,[first[1],[11.28,-42.62],upper[0]],upper,second,returnPath];
function clearance(x,z) {
  let d=Infinity;
  for(const line of sightLines)for(let i=1;i<line.length;i++){
    const [u,v]=line[i-1],a=line[i][0]-u,b=line[i][1]-v,l=hypot(a,b);
    const t=max(-5.2/l,min(1+5.2/l,((x-u)*a+(z-v)*b)/(l*l)));
    d=min(d,hypot(x-u-t*a,z-v-t*b));
  }
  const q=(x+10.48)*cos(15*DEG)-(z+34.25)*sin(15*DEG);
  const r=(x+10.48)*sin(15*DEG)+(z+34.25)*cos(15*DEG);
  const edge=q<13?20.6:14.6;
  return min(d,hypot(max(0,-q,q-56),max(0,-6.2-r,r-edge))+1.2);
}
function riverEdge(m,channel) {
  const cuts=transects(channel),side=channel===brook;
  for(let i=1;i<cuts.length;i++){
    if(side&&i<3)continue;
    const a=cuts[i-1],b=cuts[i];
    const l=hypot(b(0)[0]-a(0)[0],b(0)[2]-a(0)[2]);
    const n=max(1,Math.ceil(l/9.24));
    for(const s of sides)for(let j=0;j<n;j++){
      if(!side&&s<0&&i>=7&&i<=10)continue;
      const k=(side?618:17)+.78*i+s*3.48+j*15.4;
      const at=(distance,t)=>mix(a(s,0,distance*s),b(s,0,distance*s),t);
      const t=(j+.45+.36*noise(k))/n;
      // White, wave-worn foreground and a more angular, dark upper bank.
      const [x,y,z]=at(2.7+1.89*noise(k+.4),t);
      const r=2.51+1.08*noise(k+13);
      const high=.7+1.13*abs(noise(k+4));
      if(m.near&&clearance(x,z)>r+1.3){
        talus(m,x,z,r,r*.91,y-1.91,2+high,k+1,tint(quartz,.87+.11*noise(k+24)));
      }
      const [u,v,w]=at(8.9+3.43*noise(k+7),t);
      const wide=4.59+2.03*noise(k+9);
      const elev=2.13+4.1*abs(noise(k+3));
      if(m.near&&clearance(u,w)>wide+1.5) {
        talus(m,u,w,wide,wide*.93,v-5.13,5.4+elev,k,noise(k-1)>.64?feldspar:grit,elev>4.11);
        m.rect(u,w,1.39*wide,wide*1.25,v+elev*.8);
      }
      if(!m.near)continue;
      // A small erratic at the outer edge of a pool, with a split wake.
      const [p,h,q]=at(.23+.73*noise(k+19),t);
      const width=.86+.54*noise(k+37);
      if(clearance(p,q)>width+1.6&&(!side||i>3)&&noise(k)<.59){
        talus(m,p,q,width*.93,width,h-1.52,1.9+.84*abs(noise(k+1)),k+18,wet);
        const stonePoint=at(-.89,t);
        for(const shift of [-.47,-.23]){
          const c=at(-.94+shift,max(0,t-.15));
          m.tri(up(stonePoint,.089),up(c,.083),up(at(-1.28,max(0,t-.23)),.072),0xf3fff8,stone,smooth);
        }
      }
      if(i%3===1&&j===0)for(let b=0;b<3;b++){
        const [x,y,z]=at(.43*(b-1)+noise(k+b)*.25,min(.99,t+.28*noise(k-6+b)));
        if(clearance(x,z)<2.3)continue;
        const r=.27+.13*sin(k+9*b);
        talus(m,x,z,r,.84*r,y-.95,1.11+.32*abs(noise(k+b)),k+4*b,grit);
      }
    }
  }
}

function erratics(m) {
  // The large, right-bank blocks beneath the headwall and the solitary
  // boulder behind the second span are prominent in different views.
  for(const [x,z,w,d,y,h,t] of [
    [17.93,-2.12,5.17,4.54,-2.7,6.63,2],[26.4,-6.22,5.52,4.67,-2.21,7.1,3],
    [41.28,-9.87,8.46,7.72,-3.22,13.48,5],[48.61,-12.42,6.83,5.11,-3.28,11.04,2],
    [61.11,-23.11,6.42,4.88,-2,7.81,7],[210.8,-175.34,9.17,8.22,2.6,16.67,1],
    [205.27,-181.49,6.62,7.74,1.1,11.28,5],[247.29,-153.41,7.83,7.64,.49,12.69,4],
    [-32.11,-43.39,4.13,5.78,-3.1,9.22,8],[-27.88,-54.5,9.03,6.72,-5.11,14.28,3],
    [9.7,-59.38,5.22,6.12,-4,11.74,4],[18.4,-60.14,7.42,8.16,-5,14.62,7],
    [31.69,-62.3,6.93,7.52,-3.7,13.27,5],[33.47,-72.5,11.17,10.21,-5.9,21.38,8],
    [-54,-134,10.67,7.72,5.1,21.88,13],[313.57,-190.71,11.83,8.43,3.1,18.36,11],
    [-111.73,128.9,11.76,8.14,-24.6,17.21,27]
  ]){
    talus(m,x,z,w,d,y,h,t,t%2?grit:feldspar,true);
    m.rect(x,z,1.43*w,1.38*d,y+h*.78);
  }
}

function slopes(m) {
  if(!m.near)return;
  for(const plan of [ascent,upper,returnPath]){
    for(let j=1;j<plan.length;j++){
      if(plan===upper&&j<=4)continue;
      const a=plan[j-1],b=plan[j],l=hypot(b[0]-a[0],b[1]-a[1]);
      const nx=(a[1]-b[1])/l,nz=(b[0]-a[0])/l;
      for(const s of sides)for(let i=0;i<l/7.4;i++){
        const k=j*2.7+i*29+s*14.14,t=(i+.32)/Math.ceil(l/7.4);
        const v=4.32+noise(k+.7),r=2.73+.82*sin(k);
        const [u,w,h]=mix(a,b,t),x=u+nx*v*s,z=w+nz*v*s;
        if(clearance(x,z)<r+1.06)continue;
        const high=.83+noise(k+.1)*.96;
        talus(m,x,z,r,r*.87,h-5.72,5.86+high,k,grit);
        if(high>1.13)m.rect(x,z,r*1.5,r*1.37,h+high*.81);
      }
    }
  }
}

// Trees on the outer slopes are grouped along the valley's contours. A
// darker middle crown stays visible under each lighter, asymmetric top.
function woods(m) {
  for(let i=0;i<ridgeTrees.length;i++){
    const [x,z,y,h,c]=ridgeTrees[i];
    const pine=c===conifer;
    const l=.078*h*noise(i+5),t=x*.38+z*.42;
    const trunk=[x,y,z],p=[x+l,y+h*.72,z+.084*h*cos(t)],e=up(p,-h*.25);
    const tinting=tint(c,.85+.18*sin(t));
    if(!m.near){
      const shade=()=>{
        // Three swept planes meet at a common high point. The foliage
        // narrows under the crown to keep the gaps between distant trunks.
        const rim=table(3,j=>{
          const a=t+j*TAU/3;
          return shift(p,h*.674*cos(a),.03*h*noise(t+j),h*.674*sin(a));
        });
        const top=up(p,(pine?.35:.41)*h),base=up(p,-.398*h);
        for(let j=0;j<3;j++){
          const a=rim[j],b=rim[(j+1)%3];
          m.tri(b,a,top,tint(tinting,1.15),stone,leaf);
          m.tri(a,b,base,tint(tinting,.82),stone,leaf);
        }
      };
      if(pine)shade();else m.foliage(shade);
      // A taper visible between the crowns in leafless weather.
      const d=.058*h;
      m.tri(shift(trunk,-d*cos(t),0,d*sin(t)),shift(trunk,d*cos(t),0,-d*sin(t)),p,0x695340);
      continue;
    }
    m.beam(trunk,p,h*.051,0x64503a,3);
    const r=h*.26;
    const b=shift(p,r*cos(t),-.13*h,r*sin(t));
    const a=shift(p,-r*sin(t),.006*h,-r*cos(t));
    m.beam(e,b,h*.032,0x523d2c,3);
    m.beam(e,a,h*.024,0x5b4c3a,3);
    const crowns=()=>{
      const width=h*(pine?.384:.403);
      canopy(m,b,width*.81,h*(pine?.17:.286),tint(tinting,.96),t,true);
      canopy(m,a,width*.72,h*(pine?.135:.32),tinting,t+2,true);
      canopy(m,up(p,h*.139),width*.96,h*(pine?.297:.35),tint(tinting,1.16),t+1,true);
    };
    if(pine)crowns();else m.foliage(crowns);
    if(clearance(x,z)<6.8)m.rect(x,z,h*.06,h*.06,y+h*.58);
  }
  for(const [x,z,y,h,c] of detailTrees){
    tree(m,x,z,y,h,x+z*.074,c);
    m.rect(x,z,h*.077,h*.077,y+h*.69);
  }
}

// The 10 m terrain grid and the stone surfaces set root elevations.
const ridgeTrees=[
  [-30.2,-74.6,14.4,8.7,conifer],[-22.7,-78.8,20.1,10.1,oak],[-24.8,-72.0,17.5,8.0,oak],[-15.2,-80.8,32.1,8.4,birch],
  [-14.5,-89.3,25.0,9.9,birch],[-6.2,-97.6,30.9,10.2,conifer],[-18.4,-99.9,25.4,7.7,oak],[-22.7,-95.4,23.9,9.2,conifer],
  [-3.8,-90.9,36.7,9.8,oak],[-1.5,-103.1,41.6,9.1,oak],[-6.7,-115.5,36.9,8.7,birch],[0.1,-113.4,44.4,8.0,birch],
  [-15.9,-107.6,28.8,8.6,conifer],[-37.1,-66.8,5.7,8.4,oak],[-36.4,-73.1,7.8,8.4,conifer],[22.3,-68.8,31.6,7.8,oak],
  [31.0,-78.0,27.2,8.2,oak],[36.3,-80.0,22.5,8.3,birch],[23.7,-83.6,36.7,7.4,birch],[13.1,-79.8,39.8,6.7,conifer],
  [25.3,-58.6,11.9,8.3,oak],[14.7,-66.8,39.7,6.2,conifer],[31.2,-87.9,33.1,7.9,oak],[14.3,-99.0,45.7,8.5,oak],
  [22.4,-99.7,42.0,6.9,birch],[29.6,-96.3,38.7,6.8,birch],[6.2,-67.5,41.6,8.1,conifer],[-34,-95,18.2,14.3,oak],
  [-21,-116,23.6,12.3,conifer],[-12,-124,25.2,14.1,oak],[7,-130,23.4,15.7,oak],[25,-138,12.9,15.2,birch],
  [43,-114,4.2,12.2,birch],[-41,-67,4.3,15.9,conifer],[-40,-73,4.7,12.9,oak],[-40,-83,7.9,12.7,conifer],
  [-43,-92,12.5,12.2,oak],[-44,-108,11.2,13.0,oak],[-49,-117,16.0,13.9,birch],[-79,-28,-4.9,17.2,conifer],
  [-68,-21,-5.3,17.9,oak],[-54,-32,1.4,16.9,conifer],[-63,-36,-4.9,16.4,oak],[-69,-30,-5.2,18.2,oak],
  [-62,-46,2.1,15.9,birch],[-71,-45,-1.2,15.3,birch],[-66,-62,1.2,13.4,conifer],[-73,-68,4.8,16.3,oak],
  [-74,-54,0.7,15.6,conifer],[-70,-95,12.7,17.9,oak],[-38,-115,18.2,14.4,birch],[-81,-54,16.3,15.6,birch],
  [-79,-73,8.3,14.7,conifer],[-92,-49,32.6,16.4,oak],[-86,-42,17.9,16.1,conifer],[-93,-37,8.5,14.3,oak],
  [-48,6,-5.2,12.6,oak],[-63,2,0.6,15.0,birch],[-57,3,-5.3,12.9,conifer],[-79,-12,-5.6,13.9,oak],
  [-88,-19,-5.7,11.9,conifer],[-86,-2,-5.9,13.6,oak],[-92,1,-6.0,13.7,oak],[-97,-9,-5.8,11.7,birch],
  [-107,-16,-4.7,14.7,birch],[-107,6,-4.7,12.3,conifer],[-114,14,-3.5,13.6,oak],[-91,22,-5.5,12.2,conifer],
  [-83,15,-6.0,13.8,oak],[-74,26,-5.9,12.8,oak],[-135,21,-1.1,11.6,birch],[-142,39,-3.3,15.1,conifer],
  [-126,54,-3.4,12.1,oak],[-121,48,-3.4,12.9,conifer],[-152,58,-3.5,12.1,oak],[-153,69,-3.4,12.3,oak],
  [-138,75,-3.5,14.0,birch],[-145,92,-3.1,15.0,birch],[-161,86,-1.5,14.9,conifer],[-76,46,-6.9,15.5,oak],
  [-84,51,-7.9,12.3,conifer],[-96,27,-5.0,13.1,oak],[-101,39,-3.8,16.6,oak],[-116,60,-4.1,16.6,birch],
  [-106,71,-11.7,13.0,birch],[-114,76,-11.1,15.3,conifer],[-115,91,-15.3,15.6,oak],[-101,96,-13.8,13.5,conifer],
  [-93,73,-11.7,14.1,oak],[-60,34,-6.6,14.7,oak],[-50,13,-5.5,16.4,birch],[-88,66,-10.9,13.9,birch],
  [-73,55,-1.8,13.3,conifer],[-126,94,-14.4,14.5,oak],[9,10,-4.7,17.3,conifer],[18,8,-3.8,14.6,oak],
  [17,17,-3.0,14.7,oak],[27,6,0.3,14.4,birch],[32,13,0.5,16.8,birch],[47,2,-2.8,15.8,conifer],
  [57,-2,-3.0,16.5,oak],[56,7,-2.5,18.8,conifer],[69,-3,-2.6,18.8,oak],[73,-14,-2.6,18.2,oak],
  [68,12,6.3,17.8,birch],[38,19,10.3,17.4,birch],[50,19,11.4,16.1,conifer],[65,18,11.4,18.3,oak],
  [29,26,14.2,18.4,conifer],[13,25,-2.3,17.1,oak],[-3,23,-6.0,19.0,oak],[0,42,-3.1,16.8,birch],
  [22,35,17.9,15.4,birch],[53,30,28.5,16.6,conifer],[74,26,35.4,17.4,oak],[82,14,28.6,16.4,conifer],
  [80,2,6.1,18.9,oak],[85,-9,0.5,16.3,oak],[91,-2,14.9,17.6,birch],[107,-8,28.0,19.1,birch],
  [115,-17,27.0,14.9,conifer],[96,20,44.4,17.5,oak],[121,10,51.3,16.5,conifer],[132,-3,48.3,15.8,oak],
  [101,9,39.0,15.4,oak],[88,33,49.8,15.7,birch],[62,43,44.9,20.8,birch],[44,35,32.5,16.3,conifer],
  [30,47,36.5,18.7,oak],[22,50,35.5,17.1,conifer],[52,48,45.2,15.6,oak],[3,47,7.0,18.4,oak],
  [114,13,49.3,19.2,birch],[95,-21,-0.5,19.7,birch],[127,-18,35.1,19.0,conifer],[139,-23,39.2,16.8,oak],
  [151,-27,44.3,16.7,conifer],[72,-28,2.1,18.1,oak],[83,-25,-2.3,16.1,oak],[89,-38,-2.3,14.2,birch],
  [96,-46,-2.1,17.1,birch],[109,-57,-1.3,14.8,conifer],[115,-49,-0.7,15.6,oak],[123,-69,-0.9,16.3,conifer],
  [130,-72,-0.7,17.9,oak],[137,-81,-0.4,17.9,oak],[147,-76,-0.3,17.1,birch],[158,-90,0.1,15.6,birch],
  [164,-101,0.5,14.5,conifer],[178,-111,1.0,13.6,oak],[183,-122,1.3,16.7,conifer],[192,-123,1.5,16.5,oak],
  [205,-130,1.9,15.6,oak],[194,-112,1.3,16.2,birch],[211,-116,2.8,16.5,birch],[220,-127,2.2,13.7,conifer],
  [229,-134,2.4,15.1,oak],[241,-138,2.7,15.8,conifer],[259,-144,3.0,14.4,oak],[278,-151,6.6,17.4,oak],
  [298,-151,11.0,18.3,birch],[49,-79,-2.4,15.9,birch],[56,-79,-2.3,13.2,conifer],[62,-84,-2.2,14.4,oak],
  [71,-87,-1.8,15.5,conifer],[79,-96,-1.2,14.1,oak],[82,-101,-1.1,13.1,oak],[98,-116,-0.6,14.6,birch],
  [109,-127,-0.3,15.4,birch],[101,-140,-0.7,15.2,conifer],[134,-148,2.2,13.2,oak],[149,-160,0.9,14.4,conifer],
  [162,-180,1.5,12.6,oak],[171,-181,1.5,13.9,oak],[184,-189,2.0,12.7,birch],[190,-175,1.8,16.6,birch],
  [195,-185,2.0,13.5,conifer],[201,-193,2.2,16.7,oak],[215,-195,2.9,15.8,conifer],[210,-205,4.8,15.0,oak],
  [224,-191,2.9,14.4,oak],[229,-207,4.4,14.8,birch],[241,-207,4.7,16.0,birch],[260,-186,3.7,13.5,oak],
  [270,-194,5.2,15.9,conifer],[282,-210,8.6,13.5,oak],[288,-207,8.5,12.8,oak],[295,-197,12.2,12.4,birch],
  [32,-81,26.5,17.3,birch],[42,-101,1.9,15.3,conifer],[51,-115,1.8,14.6,oak],[58,-96,-2.1,13.7,conifer],
  [54,-132,2.5,16.2,oak],[69,-118,-1.9,16.2,oak],[67,-104,-1.6,13.5,birch],[83,-128,-1.8,18.5,birch],
  [78,-145,0.6,15.6,conifer],[113,-162,1.4,14.3,oak],[128,-162,1.1,18.6,conifer],[139,-183,7.7,16.7,oak],
  [157,-202,20.4,18.2,oak],[183,-208,15.7,17.6,birch],[249,-225,11.5,14.8,birch],[277,-236,10.5,16.5,conifer],
  [171,-76,6.7,16.2,oak],[174,-96,0.5,18.4,conifer],[187,-97,1.5,16.8,oak],[201,-105,4.2,15.8,oak],
  [-324.183,189.172,-55.3,12.8,birch],[-312.801,204.903,-55.7,12.5,conifer],[-308.941,208.657,-56.5,13.1,oak],[-303.866,205.303,-55.5,11.6,conifer],
  [-296.357,197.581,-55.4,13.4,oak],[-292.096,192.4,-54.0,12.0,oak],[-304.492,179.31,-54.1,11.1,birch],[-310.38,180.837,-54.6,12.5,conifer],
  [-317.182,182.771,-53.7,10.6,oak],[109,-33,3.3,16.6,oak],[95,-14,1.8,17.2,conifer],[105,-22,8.8,20.4,oak],
  [121,-49,-0.6,16.8,oak],[109,-41,-0.7,16.9,birch],[128,-32,18.6,20.1,conifer],[117,-20,26.1,17.9,oak],
  [100,-34,-1.3,16.6,conifer],[132,-65,-0.8,16.5,oak],[144,-53,3.8,15.9,oak],[139,-65,-0.6,16.7,birch],
  [161,-66,7.7,17.3,birch],[180,-69,31.0,20.7,conifer],[157,-40,39.3,21.3,oak],[172,-83,1.7,16.5,conifer],
  [155,-58,10.9,16.3,oak],[146,-39,26.9,18.3,oak],[201,-104,4.9,19.2,birch],[184,-92,2.3,19.1,birch],
  [210,-98,23.3,16.5,conifer],[226,-107,28.9,17.3,oak],[247,-122,24.5,17.2,conifer],[269,-135,15.6,15.4,oak],
  [257,-131,14.3,18.8,oak],[240,-112,37.6,19.9,birch],[275,-157,9.6,16.5,birch],[171,-114,1.0,15.6,conifer],
  [127,-206,23.3,20.8,oak],[150,-216,30.9,19.9,conifer],[190,-211,13.7,19.4,oak],[233,-219,13.2,16.9,oak],
  [261,-220,7.4,17.0,birch],[285,-229,10.1,20.1,birch],[305,-208,8.1,16.2,conifer],[314,-169,12.0,20.4,oak],
];
const detailTrees=[
  [-55,-36,4.7,9.2,oak],[-78,-21,-5.2,10.4,birch],[-26,-36,2.6,9.9,birch],[-35,-61,3.4,10.1,conifer],
  [29,-58,7.2,7.9,conifer],[49,-71,-1.9,9.2,conifer],[62,-67,5.8,8.8,conifer],[76,-34,5.3,8.3,oak],
  [55,-15,-0.5,8.3,conifer],[228,-137,3.0,9.2,oak],[217,-138,3.1,7.6,conifer],[211,-149,3.5,10.2,birch],
  [214,-179,13.9,9.7,conifer],[240,-179,7.5,9.1,conifer],[203,-182,9.5,10.0,conifer],[182,-145,7.1,9.4,oak],
  [78,-69,0.6,9.2,birch],[51,-70,-2.0,9.6,conifer],
];

export function manphokGate(m) {
  m.jet=jet;
  if(m.near){
    for(const [x,z,y,s,k] of [[-61,-13,1.91,1.71,4],[-60,-12.11,1.61,2.32,6],
      [-64.08,-10.06,1.91,1.62,5],[-59.12,-8.15,1.25,2.23,3],[-57.42,-10.4,1.17,2.12,12],
      [-63.2,-16.4,1.15,2.6,5],[-65.16,-14.23,1.54,2.12,7]]){
      ferns(m,x,z,y-1.1,s,k);
    }
  }
  stoneGate(m);
  cliff(m);
  watercourse(m,river);
  watercourse(m,brook);
  path(m,ascent);
  crossing(m,first,.74);
  apron(m);
  path(m,upper);
  crossing(m,second,.57);
  path(m,returnPath);
  riverEdge(m,river);
  riverEdge(m,brook);
  erratics(m);
  slopes(m);
  woods(m);
}
