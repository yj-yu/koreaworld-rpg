// Three present-day exteriors in Hwanghae and Nampho. Dimensions follow
// the AKS and NAHF surveys. The Susan-ri approach is based on the plans
// and conservation notes in UNESCO nomination 1091, figures 11 and 12.
// Surface wear, vegetation, heights and unmeasured details are estimates.
// Local +Z points along each approach, out of the gate at Jongbangru.
import { PI, TAU, sin, cos, abs, max, min, mix, tint, TEX } from './model-kit.mjs';

const sides=[-1,1],list=(n,f)=>Array.from({length:n},(_,i)=>f(i));

// One cell holds eight original drawings. The inset in Model.vertex
// is undone here so each patch keeps its own margin at every edge.
const granite=[4,4,116,76],quarry=[128,4,124,76],sod=[4,88,116,72],tiles=[128,88,124,72];
const timber=[4,168,116,36],brick=[128,168,124,36],plaque=[4,212,116,40],paint=[128,212,124,40];
const white=0xffffff,tea=0x56402b,umber=0x403022;
const pine=0x31573b,oak=0x527745,reed=0x879449,dry=0xb7a56f,slate=0x666765;
const sand=0xa09171,stone=0x969387,lichen=0x777b53;
function noise(a,b) {
  const v=sin(43.82*a+23.617*b)*39851.8379;
  return v-Math.floor(v);
}
const flat=(x,z,w,d,y)=>[[x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2],[x-w/2,y,z-d/2]];
const front=(x,z,w,y,t)=>[[x-w/2,y,z],[x+w/2,y,z],[x+w/2,t,z],[x-w/2,t,z]];
const drop=([x,y,z],d)=>[x,y-d,z];
const polar=(x,y,z,r,a)=>[x+r*cos(a),y,z+r*sin(a)];
function uv([x,y,w,h],u,v) {
  return [(x+w*u-2.304)/251.392,1-(y+h*(1-v)-2.304)/251.392];
}
function skin(m,p,texture,c=white,far=c,u=0,v=0,a=1,b=1) {
  // Carry the broad materials through the distance change. Tiny surfaces
  // use their average colours to avoid colour bleed between atlas patches.
  if(!texture||(!m.near&&texture!==tiles&&texture!==sod&&texture!==quarry&&texture!==granite))
    return m.face(...p,far);
  m.face(...p,c,TEX.screen,[uv(texture,u,v),uv(texture,a,v),uv(texture,a,b),uv(texture,u,b)]);
}
function shard(m,p,texture,c,far,us) {
  if(!m.near)return m.tri(...p,far);
  m.tri(...p,c,TEX.screen,us.map(([x,y])=>uv(texture,x,y)));
}
function close(m,p,q,c) {
  for(let j=0;j<p.length;j++){
    const k=(j+1)%p.length;
    m.face(p[j],p[k],q[k],q[j],c);
  }
}
function floorBand(m,a,b,z,d,h,color) {
  const w=b-a;
  m.tread((a+b)/2,z+d/2,w,d,h);
  const nx=Math.ceil(w/(m.near ? 3.19 : 10.7)),nz=Math.ceil(d/(m.near ? 2.29 : 9.32));
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
    const x=a+w*(i+.5)/nx,u=z+d*(j+.5)/nz,k=noise(x,u);
    const g=.935+.109*k+.039*sin(.534*x+.329*u);
    skin(m,flat(x,u,w/nx,d/nz,h),sod,tint(color,g),0x7b8a48);
  }
}
function clearing(m,sections,color) {
  const left=[],right=[];
  for(const [a,b,z,d] of sections){
    floorBand(m,a,b,z,d,0,color);
    left.push([a,z],[a,z+d]);right.push([b,z],[b,z+d]);
  }
  // A continuous grass skirt closes each change in width. Offset the
  // corners along both edge normals so the bevel never leaves a hole.
  const loop=left.concat(right.reverse()),count=loop.length;
  const step=(i,j)=>loop[(i+count+j)%count];
  const offset=(i,d)=>{
    const [x,z]=step(i,0),[u,v]=step(i,-1),[w,t]=step(i,1);
    return [x+d*Math.sign(v-t),z+d*Math.sign(w-u)];
  };
  for(let i=0;i<count;i++){
    const j=(i+1)%count,[x,z]=loop[i],[u,v]=loop[j];
    const n=m.near ? Math.ceil(Math.hypot(u-x,v-z)/.857) : 1;
    const point=(k,t,h)=>{
      const d=.405+(.291*noise(i,k)+.115*sin(i+1.37*k))*sin(PI*k/n);
      const [a,b]=mix(offset(i,d*t),offset(j,d*t),k/n);
      return [a,h,b];
    };
    for(let k=0;k<n;k++){
      const a=point(k,0,0),b=point(k+1,0,0),c=point(k+1,1,-.214),e=point(k,1,-.214);
      if(!m.near){m.face(a,b,c,e,0x78884c);continue;}
      const p=point(k,.416,-.078),q=point(k+1,.416,-.078);
      skin(m,[a,b,q,p],sod,color,reed,.043,.04,.39,.15);
      m.face(p,q,c,e,tint(0x7d8d48,.925+.145*noise(i,k)));
      if(noise(k,i)>.323)tuft(m,...mix(p,q,.47),.233+.128*noise(k,i),reed,i);
    }
  }
}
function trail(m,points,color,h=.031) {
  const edge=(i,t)=>{
    const [x,z,w]=points[i],[a,b]=points[max(0,i-1)],[u,v]=points[min(i+1,points.length-1)];
    const f=t*w*.5/Math.hypot(u-a,v-b);
    return [x+f*(b-v),h,z+f*(u-a)];
  };
  for(let i=1;i<points.length;i++){
    const p=[edge(i-1,-1),edge(i-1,1),edge(i,1),edge(i,-1)];
    skin(m,p,quarry,color,sand);
    if(!m.near)continue;
    for(let k=0;k<2;k++){
      const a=p[k],b=p[3-k],s=k===0 ? -1 : 1;
      for(let j=0;j<9;j++){
        const u=mix(a,b,j/9),v=mix(a,b,(j+1)/9),w=mix(u,v,.51);
        const n=(.088+.183*noise(j,i))/Math.hypot(a[2]-b[2],b[0]-a[0]);
        w[0]+=s*(a[2]-b[2])*n;w[2]+=s*(b[0]-a[0])*n;
        w[1]+=.021;
        m.tri(u,v,w,tint(sand,.849+.13*noise(j,w[0])));
      }
    }
  }
}
function tuft(m,x,y,z,h,c=reed,seed=0) {
  if(!m.near)return;
  for(let i=0;i<4;i++){
    const a=seed+i*1.493+noise(y,z),k=noise(x,i),b=polar(x,y,z,h*.18,a);
    const p=polar(...b,h*(.36+.49*k),a),w=max(.042,h*.205);
    p[1]+=min(.38,h*(.78+noise(z,i)*.67));
    m.tri(b,polar(...b,w,a+1.57),p,tint(c,.813+.41*k));
  }
}
function grit(m,x,y,z,r,h,seed,color=stone) {
  const n=m.near ? 6 : 4,point=(i,s,b)=>{
    const a=TAU*i/n+seed;
    const v=polar(x+.051*s,y+b,z,r*s*(.86+.234*noise(i,seed)),a);
    v[2]=z+(v[2]-z)*.758;
    return v;
  };
  const foot=list(n,i=>point(i,1,-.034)),mid=list(n,i=>point(i,.888,h*.352));
  const top=list(n,i=>point(i,.638,h*(.797+.192*noise(seed,i))));
  close(m,foot,mid,tint(color,.72));
  for(let i=0;i<n;i++){
    const j=(i+1)%n;
    m.face(mid[i],mid[j],top[j],top[i],tint(color,.832+.261*noise(seed,i)));
    m.tri(top[i],top[j],[x,y+h,z],tint(color,1.086));
  }
}
function canopy(m,x,y,z,r,h,c,seed,n=6) {
  const point=(i,t,g)=>polar(x,y+h*g,z,r*t*(.813+.345*noise(seed,i)),seed+i*TAU/n);
  const mid=list(n,i=>point(i,1,-.151+.27*noise(i,seed)));
  const top=[x-.12*r,y+h*.76,z+.17*r],foot=[x,y-h*.63,z];
  for(let i=0;i<n;i++){
    const j=(i+1)%n;
    m.tri(mid[i],mid[j],top,tint(c,.91+.238*noise(i,seed)));
    m.tri(mid[i],mid[j],foot,tint(c,.623+.22*noise(seed,i)));
  }
}
function shrub(m,x,y,z,h,c) {
  canopy(m,x,y+.43*h,z,h*(m.near ? .824 : 1.081),h*.823,c,x+z);
  if(m.near)for(let i=0;i<5;i++){
    const a=x+i*2.294;
    const p=polar(x,y+h*(.34+.212*noise(a,z)),z,h*.507,a);
    canopy(m,...p,.543*h,.577*h,tint(c,.917+.199*noise(a,z)),a,5);
  }
}
function tree(m,x,y,z,h,w,c,conifer=false) {
  const k=x*.417+z*.224,v=tint(c,.858+noise(x,z)*.274),r=h*.018;
  const heel=[x,y-.527,z],tip=[x+.27*sin(k),y+h*.712,z+.16*cos(k)];
  m.beam(heel,tip,r*1.784,tea,m.near ? 7 : 4);
  m.rect(x,z,2*r,2*r,y+h*.685);
  if(conifer){
    const rows=m.near ? 6 : 3,n=m.near ? 9 : 7;
    for(let i=0;i<rows;i++){
      const t=i/rows,d=w*(1-t*.895),a=y+h*(.229+t*.671);
      const tx=mix(heel,tip,min(1,t+.447));
      const edge=list(n,j=>polar(tx[0],a+.092*sin(2.793*j+i),tx[2],
        d*(m.near ? .954+.115*noise(i,j) : 1.131+.073*noise(i,j)),i*.97+j*TAU/n));
      const top=[tx[0],min(y+h,a+h*(.29+.15*(1-t))),tx[2]];
      for(let j=0;j<n;j++){
        const p=edge[j],q=edge[(j+1)%n];
        m.tri(p,q,top,tint(v,.752+.312*t+.08*noise(x,j)));
        m.tri(p,q,[tx[0],a-.097,tx[2]],tint(v,.619+.187*t));
      }
      if(m.near)for(let j=0;j<4;j++){
        const p=polar(tx[0],a+.17,tx[2],d*.743,k+j*1.61+i*.959);
        canopy(m,...p,d*.413,h*.108,tint(v,.824+.224*noise(i,j)),k+j,5);
      }
    }
    return;
  }
  canopy(m,tip[0],y+h*.727,tip[2],w*(m.near ? .856 : 1.038),h*.432,v,k,8);
  for(let i=0;i<7;i++){
    if(!m.near&&i%2)continue;
    const a=k+2.4*i,t=noise(x,i);
    const branch=mix(heel,tip,.414+.338*t);
    const p=polar(x,y+h*(.535+t*.253),z,w*(.49+.21*noise(i,z)),a);
    if(m.near)m.beam(branch,p,max(.069,r*.832),tea);
    canopy(m,...p,w*((m.near ? .379 : .441)+.236*t),h*(.273+t*.105),tint(v,.851+.214*noise(z,i)),a,m.near ? 6 : 4);
  }
}

// Roam-ri. The long side slabs lean inward. The cap remains roughly
// 7.7 by 6 metres, with a shallower overhang above the south threshold.
const capPlan=[
  [-2.918,1.477],[-2.797,2.34],[-2.293,3.19],[-1.588,3.472],[-.875,3.819],
  [-.374,3.737],[.124,3.9],[.736,3.531],[.865,3.193],[1.142,3.267],
  [1.627,3.028],[1.844,2.802],[2.382,2.502],[2.956,1.813],[3.047,1.167],
  [2.887,.331],[2.902,-.574],[2.598,-1.637],[2.69,-2.269],[2.029,-2.984],
  [1.153,-3.602],[.762,-3.8],[-.471,-3.648],[-1.436,-3.443],[-2.299,-3.124],
  [-2.628,-2.559],[-2.764,-1.937],[-2.66,-.696],[-2.984,.114]
];
function capstone(m) {
  const n=capPlan.length;
  const base=(x,z)=>2.341+.071*x+.021*sin(z*1.663);
  function loop(r,y,jitter) {
    return capPlan.map(([x,z],i)=>{
      const s=r+(noise(i,y)-.56)*jitter;
      return [x*s,base(x,z)+y+jitter*(noise(y,i)-.441),z*s];
    });
  }
  const soffit=loop(.846,-.018,.035),low=loop(.977,.061,.071),lip=loop(.985,.479,.098);
  const top=loop(.925,.596,.082),centre=loop(.454,.643,.067);
  const uvCap=p=>[.5+p[0]/6.7,.5-p[2]/8.456];
  function slice(a,b,c,y,far) {
    shard(m,[a,b,c],granite,y,far,[a,b,c].map(uvCap));
  }
  for(let i=0;i<n;i++){
    const j=(i+1)%n,a=noise(i,3.4);
    const shade=tint(0xbabbb7,.865+.226*a);
    slice([0,2.343,0],soffit[i],soffit[j],0x84837c,0x5e5d56);
    if(m.near){
      const a1=mix(low[i],lip[i],.16+.29*a),b1=mix(low[j],lip[j],.36+.23*noise(j,9));
      const chip=mix(a1,b1,.32+.3*noise(i,4));
      chip[0]*=.979+.048*noise(i,7);chip[2]*=.966+.057*a;
      skin(m,[soffit[i],soffit[j],low[j],low[i]],granite,tint(shade,.749));
      skin(m,[lip[i],lip[j],top[j],top[i]],granite,tint(shade,1.102));
      const p=[low[i],low[j],lip[j],lip[i]],uvs=[[.04,.04],[.96,.04],[.96,.96],[.04,.96]];
      for(let q=0;q<4;q++){
        const t=(q+1)%4;
        const warmth=q===0&&(i===9||i===12) ? 0xb3a493 : shade;
        shard(m,[p[q],p[t],chip],granite,tint(warmth,.814+.271*noise(i,q)),stone,[uvs[q],uvs[t],[.51,.45]]);
      }
      slice(centre[i],top[i],top[j],tint(shade,1.143),stone);
      slice(top[j],centre[j],centre[i],tint(shade,1.121),stone);
      slice([0,3.029,0],centre[i],centre[j],tint(shade,1.117),stone);
      if(a>.472){
        const u=mix(top[i],centre[i],.232),v=mix(u,top[i],.521),w=mix(u,mix(top[i],top[j],.49),.5);
        const raise=p=>[p[0],p[1]+.032,p[2]];
        m.tri(raise(u),raise(v),raise(w),tint(lichen,.943+.374*a));
      }
    }else{
      m.face(soffit[i],soffit[j],low[j],low[i],0x6c6d66);
      m.face(low[i],low[j],lip[j],lip[i],tint(stone,.872+.196*a));
      m.face(lip[i],lip[j],top[j],top[i],tint(stone,1.032+.126*a));
      m.tri(top[i],top[j],[0,3.029,0],0xb7b7b0);
    }
  }
  // An elevated collider leaves the passage between the uprights clear.
  m.block(capPlan,3.231,2.124);
}
function upright(m,s) {
  const east=s>0,d=east ? .51 : .46,b=east ? 2.442 : 2.251;
  const length=east ? 5 : 5.36;
  const levels=m.near ? [0,.085,.33,.56,.819,.934,1] : [0,.59,1];
  const spans=m.near ? [0,.083,.246,.415,.623,.851,.927,1] : [0,.268,.819,1];
  function point(i,j,side) {
    const h=levels[i],v=spans[j],t=noise(i+2*s,j);
    const shift=h*.167+.17*h*h;
    const extent=length/2-shift;
    const z=(2*v-1)*extent+(t-.516)*.151+(east ? .117 : -.149);
    const xx=1.247-.163*h+.043*sin(z*2.11+h*1.87);
    const x=s*xx+side*(d*(1-h*.274)*.5+.077*(t-.498));
    const y=b*h+(h===0 ? -.109 : h===1 ? .069 : .072*(noise(i,j)-.43));
    return [x,y,z];
  }
  const dot=(i,j,t)=>[point(i,j,t),point(i,j+1,t),point(i+1,j+1,t),point(i+1,j,t)];
  for(let i=0;i<levels.length-1;i++){
    for(const side of sides){
      for(let j=0;j<spans.length-1;j++){
        const p=dot(i,j,side);
        const tone=side===s ? 0xeee8df : 0x8d8e85;
        const c=tint(tone,(i ? .933 : .752)+.079*noise(i,j));
        const sweep=u=>u<.415 ? .058+2.118*u : .937-1.513*(u-.415);
        skin(m,p,granite,c,side===s ? 0xb9b7ac : 0x726f67,
          sweep(spans[j]),.018+.961*levels[i],sweep(spans[j+1]),.018+.961*levels[i+1]);
        if(!m.near||side!==s)continue;
        if(i===1||i===3&&noise(j,s)>.523){
          const flake=(u,v)=>{
            const a=mix(mix(p[0],p[1],u),mix(p[3],p[2],u),v);
            return [a[0]+s*.038,a[1],a[2]];
          };
          const u=.17+.452*noise(i,j+s),v=.17+.434*noise(s,j);
          m.face(flake(u,v),flake(u+.112,v+.062),flake(u+.152,v+.144),flake(u-.071,v+.201),
            tint(i===1 ? 0x7e825d : 0x9b9a8b,.91+.204*noise(s*j,i)));
        }
        if(!east||j!==3)continue;
        // A fine fracture in the eastern support splits toward its foot.
        const q=p[0],r=p[3];
        const crack=[q,r].map(([x,y,z])=>[x+s*.038,y,z]);
        const width=i<2 ? .068 : .038;
        m.face(...crack,[r[0]+s*.036,r[1],r[2]+width],[q[0]+s*.036,q[1],q[2]+width],0x665f56);
        if(i===1||i===3){
          const a=mix(crack[0],crack[1],.778);
          const p=mix(q,point(i,j+1,side),.376);
          m.tri(a,[a[0],a[1]-.064,a[2]],[p[0]+s*.056,p[1],p[2]],0x706960);
        }
      }
      const k=side<0 ? 0 : spans.length-1;
      skin(m,[point(i,k,-1),point(i,k,1),point(i+1,k,1),point(i+1,k,-1)],granite,
        tint(0xb3b1aa,.913+.12*noise(k,i)),0x898780);
    }
  }
  for(let j=0;j<spans.length-1;j++){
    const i=levels.length-1;
    m.face(point(i,j,-1),point(i,j,1),point(i,j+1,1),point(i,j+1,-1),0x9d9b94);
  }
  m.rect(s*1.181,east ? .117 : -.149,.741,length+.074,b+.144);
}
function doorwaySlab(m) {
  // The survey records a low embedded fragment and a fallen slab beyond it.
  const rim=[[-.801,2.354],[-.168,2.197],[.678,2.242],[.831,2.538],[.756,3.11],[.378,3.328],[-.57,3.173],[-.848,2.917]];
  const a=rim.map(([x,z])=>[x,-.059,z]);
  const b=rim.map(([x,z],i)=>[x*.944,.12+.032*noise(i,3),z+.032]);
  close(m,a,b,0x878371);
  const pin=p=>[.5+p[0]/1.82,(p[2]-2.13)/1.26];
  for(let i=0;i<rim.length;i++){
    const j=(i+1)%a.length,p=[b[i],b[j],[0,.142,2.731]];
    shard(m,p,granite,0xd2c9b8,stone,p.map(pin));
  }
  m.tread(0,2.751,1.588,1.039,.141);
  if(m.near){
    grit(m,-.583,.038,2.106,.262,.164,1.658,stone);
    grit(m,-.296,.041,2.117,.154,.094,2.713,stone);
  }
}
export function roamdol(m) {
  clearing(m,[[-6.13,6.21,-11.23,2.416],[-8.316,8.398,-8.814,4.025],
    [-9.614,9.287,-4.789,9.971],[-8.037,8.216,5.182,3.653],[-5.813,5.748,8.835,2.517]],0xb4b98d);
  trail(m,[[-5.118,11.331,1.431],[-3.19,9.022,1.396],[-1.432,6.51,1.56],
    [-.284,4.832,2.175],[.083,3.189,2.826],[.024,1.773,2.216],[0,.019,2.178],
    [-.033,-2.131,2.271],[.01,-3.637,1.991],[.441,-5.795,.478]],0xe3caa2);
  for(const s of sides)upright(m,s);
  capstone(m);
  doorwaySlab(m);
  for(const s of sides){
    for(let i=0;i<6;i++){
      const z=-7.372+i*2.142+.86*noise(s,i)+(i===3&&s>0 ? 1.687 : 0),x=s*(5.114+noise(i,s)*2.27);
      shrub(m,x,0,z,.484+noise(z,x)*.279,tint(oak,.9+.214*noise(s,i)));
    }
    for(let i=0;i<6;i++){
      const z=-2.576+i*.957+.444*noise(s,i),x=s*(1.679+.551*noise(i,s));
      if(noise(s,z)>.486)grit(m,x,.009,z,.143+.138*noise(s,i),.074+.111*noise(i,x),x+z,0x7e7969);
      tuft(m,x+.203*s,.032,z,.261,lichen);
    }
    for(let j=0;j<(s>0 ? 2 : 4);j++){
      const x=s*(5.061+3.441*noise(j+2,s)),z=-7.312+j*1.597;
      tree(m,x,0,z,1.811+1.773*noise(j,s),.458+.35*noise(s,j),pine,true);
    }
  }
  if(!m.near)return;
  for(let i=0;i<296;i++){
    const x=-7.723+15.6*noise(i,1.88),z=-8.598+17.068*noise(4.431,i);
    if((abs(x)<1.58&&abs(z)<4.4)||(z>4.1&&abs(x+.76*(z-4.1))<1.112))continue;
    const a=noise(x,z);
    tuft(m,x,-.027,z,.116+.157*a,a>.68 ? dry : reed,i);
  }
}

// Susan-ri. The survey map places the tomb just north of the railway.
// The mound follows the irregular footprint at the foot of the hill and
// draws in to the truncated square profile in the nomination file.
const baseLine=[
  [-11.29,-3.41],[-10.407,-8.752],[-6.573,-12.978],[-2.947,-14.286],
  [1.421,-15.248],[6.173,-14.043],[8.787,-12.693],[10.856,-6.474],
  [11.242,-.435],[11.176,3.722],[9.703,6.395],[7.349,9.558],
  [4.491,10.497],[.91,11.266],[-2.774,11.788],[-6.118,11.014],
  [-8.013,7.011],[-9.526,1.721]
];
function tumulus(m) {
  const tiers=m.near ? [[1.03,-.139],[1,.164],[.948,.593],[.866,1.421],[.783,2.43],
    [.709,3.357],[.625,4.24],[.553,5.099],[.473,5.777],[.378,6.301],[.279,6.573],[.164,6.69]]
    : [[1.03,-.139],[.948,.593],[.709,3.357],[.473,5.777],[.279,6.573]];
  const count=baseLine.length,parts=m.near ? 4 : 1,n=count*parts;
  const contours=tiers.map(([r,y],j)=>list(n,i=>{
    const a=Math.floor(i/parts),u=(i%parts)/parts;
    const [x,z]=mix(baseLine[a],baseLine[(a+1)%count],u);
    const t=i*TAU/n,rough=r*(1-r)*.879;
    const shift=rough*(noise(i,j)-.36);
    const margin=.122*sin(3*t+y*.412)+.078*sin(8*t-y*.792);
    return [.139+r*(x-.139)+shift*sin(t)+r*margin,
      y+shift*.498+.056*r*sin(3.115*i+y),
      -1.437+r*(z+1.437)+shift*cos(t)+r*margin*.638];
  }));
  for(let j=1;j<contours.length;j++){
    const lower=contours[j-1],upper=contours[j];
    for(let i=0;i<n;i++){
      const a=lower[i],b=lower[(i+1)%n],c=upper[(i+1)%n],d=upper[i];
      const f=noise(i,j),q=.949+.065*sin(.121*i+j*.51)+.112*f;
      const weather=c[2]>0 ? 0xbac185 : 0xb6c18e;
      skin(m,[a,b,c,d],sod,tint(weather,q),tint(0x778643,q),
        .025,.03,.612+.378*f,.663+.312*noise(j,i));
      if(!m.near)continue;
      const p=mix(mix(a,b,.417),mix(c,d,.292),.364);
      if(f>.34)tuft(m,p[0],p[1]-.013,p[2],.167+.196*noise(i,5),f>.846 ? dry : reed,i);
      if(f>.893&&j<9){
        const r=mix(a,b,.342);
        canopy(m,r[0],r[1]+.086,r[2],.227+noise(i,j)*.193,.28,tint(reed,.747+.165*noise(i,1)),i,5);
      }
    }
  }
  const rim=contours.at(-1);
  for(let i=0;i<n;i++){
    const p=[rim[i],rim[(i+1)%n],[.173,6.736,-1.431]];
    shard(m,p,sod,0xc9c584,0x829148,p.map(([x,,z])=>[.5+x/8.31,.5-(z+1.42)/9.4]));
  }
  m.block(baseLine,6.731);
}
function retainingCheek(m,s) {
  const edge=(i,h)=>{
    const x=2.086+2.447*i,z=13.964-2.881*i;
    return [s*(x-(1-i)*.156*h),.035+(2.464-1.953*i)*h,z-.448*h];
  };
  const p=edge(0,0),q=edge(1,0),r=edge(1,1),t=edge(0,1);
  const back=v=>[v[0],v[1]-.154,v[2]-1.018];
  m.face(p,q,r,t,0x8c8c80);
  m.face(p,t,back(t),back(p),stone);
  m.face(q,r,back(r),back(q),stone);
  m.face(back(p),back(t),back(r),back(q),0x78786f);
  m.face(t,r,back(r),back(t),0x8c9559);
  m.block([p,q,back(q),back(p)].map(([x,,z])=>[x,z]),2.51);
  if(!m.near)return;
  // Mortared facing blocks and low coping above the sloping returns.
  const push=([x,y,z],k)=>[x+s*k,y,z+.047+k];
  for(let i=0;i<6;i++){
    const u=i/6,v=(i+1)/6;
    for(let j=0;j<5;j++){
      const y=j/5,b=(j+1)/5,k=.026+.024*noise(i,j+s);
      const a=push(edge(u,y),k),c=push(edge(v,b),k);
      skin(m,[a,push(edge(v-.007,y),k),c,push(edge(u,b-.011),k)],granite,tint(white,.839+.128*noise(j+s,i)));
    }
    const a=push(edge(u,1),.134),b=push(edge(v,1),.134);
    const high=([x,y,z])=>[x,y+.146,z];
    const rear=([x,y,z])=>[x-.619*s,y,z-.588];
    skin(m,[a,b,high(b),high(a)],granite);
    skin(m,[high(a),high(b),rear(high(b)),rear(high(a))],granite,0xf2edd9);
    m.face(a,high(a),rear(high(a)),rear(a),stone);
    if(i===5)m.face(b,high(b),rear(high(b)),rear(b),stone);
    const c=rear(high(a));
    shrub(m,c[0],c[1]-.171,c[2],.417+.133*noise(i,s),reed);
  }
}
function protectedEntrance(m) {
  // UNESCO 1091 pages 62 to 65 describe a protected south entrance
  // and airtight passages. Stop at the outer door. The faces of the
  // vestibule are estimates, without extending the murals outdoors.
  const z=13.881,y=.146;
  m.box(0,13.601,4.229,2.753,-.127,y,0xbab9ac);
  m.tread(0,13.601,4.229,2.753,y);
  for(const s of sides){
    const x=1.453*s;
    m.box(x,10.832,1.186,6.075,-.116,2.457,0xc4bfb0);
    m.rect(x,10.832,1.186,6.075,2.466);
    retainingCheek(m,s);
    if(!m.near)continue;
    for(let j=0;j<6;j++){
      const b=y+j*.377;
      skin(m,front(x,z+.065,1.172,b+.009,min(b+.366,2.284)),granite,tint(0xf9f6ed,.94+.059*noise(s,j)));
    }
    m.box(s*1.452,z+.06,1.188,.183,.169,.329,0x979992);
    m.box(s*.849,13.626,.143,.713,.217,2.322,0x808481);
  }
  m.box(0,10.83,4.193,6.168,2.286,2.671,0xb0b0a9);
  m.box(0,10.806,4.427,6.591,2.599,2.758,0xd4d0c3);
  m.rect(0,10.809,4.426,6.593,2.784,2.264);
  m.box(0,13.131,1.743,.178,y,2.342,0x252928);
  m.rect(0,13.239,1.744,.397,2.335);
  if(!m.near){
    m.face(...front(0,13.313,1.642,y,2.263),0x465a58);
    skin(m,flat(0,10.805,4.097,5.483,2.868),sod,0xaeae87);
    return;
  }
  const shutter=0x405754,edging=0x7b8278;
  for(const s of sides){
    const x=s*.41;
    m.box(x,13.252,.799,.091,.169,2.266,shutter);
    m.box(x,13.316,.656,.063,.268,2.16,0x506462);
    for(const k of [0,1,2]){
      const h=.317+k*.696;
      m.box(s*.781,13.371,.079,.087,h-.036,h+.143,edging);
      m.box(x,13.36,.652,.041,h,h+.049,0x6b7771);
    }
    for(const h of [.638,1.011,1.627])
      m.box(s*.107,13.389,.052,.062,h+.023,h+.098,0xb0a591);
    m.box(s*.043,13.34,.044,.067,.195,2.24,edging);
    m.box(s*.147,13.408,.049,.081,.941,1.202,0x9b9786);
    m.box(s*.802,13.603,.164,.892,2.184,2.238,0xaaa899);
  }
  for(let j=0;j<3;j++)for(let i=0;i<5;i++)
    skin(m,flat((i-2)*.829,13.469+j*.588,.803,.559,.178),granite,tint(0xe9e5db,.853+.147*noise(i,j)));
  // Shallow sod cap over the protected passage.
  const spot=(a,b)=>[a*2.018,2.865+(.431*b+.045*sin(4*a))*(1-.63*a*a),13.517-5.544*b];
  for(let i=0;i<8;i++){
    const u=i*.25-1,v=u+.25;
    const a=spot(u,0),b=spot(v,0);
    skin(m,[a,b,spot(v,1),spot(u,1)],sod,0xaeb684);
    m.face(a,b,[b[0],2.697,b[2]],[a[0],2.697,a[2]],0x868b57);
    if(i===0||i===7){
      const x=i===0 ? u : v,p=spot(x,0),q=spot(x,1);
      m.face(p,q,[q[0],2.741,q[2]],[p[0],2.741,p[2]],0x79804c);
    }
    tuft(m,...spot(u,.124),.254,reed,i);
  }
}
function card(m) {
  // Figure 12 shows the explanatory board southwest of the mound.
  const chalk=0xe1ddce;
  for(const s of sides){
    const x=s*.685;
    m.box(x,0,.116,.126,-.064,1.248,0x6a6b65);
    m.box(x,0,.273,.35,-.081,.131,stone);
  }
  m.box(0,0,2.07,.162,.681,1.561,chalk);
  m.rect(0,0,2.096,.25,1.581);
  if(!m.near)return;
  m.box(0,0,2.157,.224,1.528,1.601,0x818276);
  skin(m,front(0,.112,1.929,.812,1.479),plaque);
  for(const s of sides)for(const h of [.781,1.457])
    m.disc(.973*s,.109,.028,h,h+.049,0x737464,5);
}
function perimeter(m,x,z,w) {
  const n=Math.ceil(w/2.614);
  const c=0x85887d;
  m.rect(x,z,w,.16,1.024);
  for(let i=0;i<=n;i++){
    const u=x+w*(i/n-.5);
    m.box(u,z,.118,.117,-.06,1.106,0xb8b8ac);
    if(i===n||!m.near)continue;
    m.box(u,z,.152,.145,.989,1.146,c);
    for(let j=1;j<8;j++){
      m.face(...front(u+j*w/(8*n),z,.041,.138,.93),0x575e50);
    }
  }
  for(const h of [.142,.894])m.box(x,z,w,.047,h,h+.055,c);
}
export function susan(m) {
  clearing(m,[[-14.3,14.7,-25.41,3.711],[-19.642,20.27,-21.699,5.171],
    [-22.235,22.291,-16.528,33.616],[-23.422,20.771,17.088,5.738],[-20.627,15.378,22.826,4.65]],0xc8c588);
  trail(m,[[-8.718,27.441,3.549],[-7.41,25.202,3.151],[-3.662,22.971,2.51],
    [-1.676,20.76,2.354],[-1.622,17.524,2.52],[-1.633,14.792,3.652]],0xe3cba9);
  trail(m,[[-7.179,25.689,1.182],[-11.13,23.622,1.018],[-15.75,21.599,1.433],
    [-18.026,20.684,2.023],[-18.317,19.721,2.2]],0xc8b99a,.059);
  tumulus(m);
  m.frame(-1.627,0,0,()=>protectedEntrance(m));
  m.frame(-17.877,18.83,.047,()=>card(m));
  for(const s of sides){
    m.frame(s*21.729,.273,PI/2,()=>perimeter(m,0,0,29.351));
    for(let j=0;j<8;j++){
      const x=s*(20.278+.649*noise(j,s)),z=-13.735+3.977*j;
      tree(m,x,0,z,5.151+noise(s,j)*2.81,1.52+.566*noise(x,z),j%2 ? oak : pine,j%3===0);
    }
    for(let j=0;j<4;j++){
      const x=s*(5.836+3.78*j+(j===3 ? 1.415 : 0)),z=j<3 ? -23.732 : -21.926;
      tree(m,x,0,z,6.893+noise(j,s)*1.737,1.874,pine,j%2===1);
    }
    for(let j=0;j<7;j++){
      const x=s*(13.094+1.472*noise(s,j)),z=-12.44+3.767*j+1.025*noise(j,s);
      shrub(m,x,0,z,.469+noise(s,z)*.687,j%3 ? pine : oak);
    }
    for(let j=0;j<5;j++){
      const x=s*(6.495+1.72*j),z=11.632+noise(x,s)*2.037;
      grit(m,x,-.032,z,.441+.373*noise(j,x),.331+.226*noise(x,j),z,0x9b967f);
      shrub(m,x-.339,.007,z+.107,.54+.34*noise(j,s),reed);
    }
  }
  if(!m.near)return;
  for(let i=0;i<607;i++){
    const x=-19.01+38.4*noise(i,.149),z=-20.574+39.84*noise(7.492,i);
    if(abs(x)<9.681&&z<13.52&&z>-11.843||abs(x+1.633)<2.61&&z>12.033)continue;
    tuft(m,x,.019,z,.133+.254*noise(z,x),noise(i,1)<.212 ? dry : reed,i);
  }
}

// Jongbangru, the south gate at Sariwon. The tunnel follows the axis
// of the open arch. Visitors can approach the upper platform from the
// two hillsides. The upper deck is separate from ground treads.
const spring=2.076,opening=1.812,rim=2.307,portal=4.743,court=8.876;
const lime=0xd4d1c3,rock=0x8e816f,mortar=0x706b61,tileGrey=0x666767;
const wallDepth=x=>portal-.121*min(19.83,max(0,x-8.713))-.035*max(0,x-28.543);
function road(m) {
  // The carriageway rises from the fields on the south. The moving
  // surface is sampled along the same grade as the visible concrete.
  const grade=[
    [-25.98,.201,2.296],[-21.68,.089,2.243],[-16.081,-.061,2.326],
    [-11.91,.018,2.29],[-8.691,.018,2.193],[-5.179,.018,1.839],[5.179,.018,1.839],
    [9.383,.018,2.154],[11.997,.018,2.275],[14.676,-.095,2.364],[16.068,-.192,2.41],
    [18.229,-.627,2.453],[20.016,-.968,2.485],[22.052,-1.243,2.56],
    [24.015,-1.494,2.655],[24.874,-1.628,2.692],[26.645,-2.212,2.74],[27.59,-2.675,2.682]
  ];
  for(let i=1;i<grade.length;i++){
    const [z,y,w]=grade[i-1],[b,t,a]=grade[i];
    const point=(s,r)=>[s*(w+(a-w)*r),y+(t-y)*r,z+(b-z)*r];
    const length=b-z,n=max(1,Math.ceil(abs(t-y)/.079));
    for(let j=0;j<n;j++){
      const v=(j+.5)/n;
      m.tread(0,z+v*length,(w+(a-w)*v)*2,length/n,y+v*(t-y));
    }
    for(const s of sides){
      const p=point(s,0),q=point(s,1);
      const shoulder=s>0&&z>=14&&z<20 ? .136 : s<0&&z>=22 ? .202 : 0;
      if(shoulder){
        // Two short gravel shoulders soften the sloping verge on the
        // low side of each bend. Keep the road centre unobstructed.
        const shift=([x,y,z])=>[x+s*.618,y-shoulder,z];
        const u=shift(p),v=shift(q);
        skin(m,[p,q,v,u],quarry,0xbcb99f,rock);
        m.face(u,v,drop(v,.419),drop(u,.419),rock);
        for(let j=0;j<n;j++){
          const [x,h,l]=point(s,(j+.5)/n);
          m.tread(x+s*.277,l,.718,length/n,h-.58*shoulder);
        }
      }else m.face(p,q,drop(q,.612),drop(p,.612),0x8a8981);
    }
    const courses=m.near ? Math.ceil(length/2.62) : 1;
    for(let j=0;j<courses;j++){
      const a=j/courses,b=(j+1)/courses,k=noise(i,j);
      const c=abs(z)<5.48&&length>8 ? 0xa6a298 : 0xcccfcf;
      skin(m,[point(-1,b),point(1,b),point(1,a),point(-1,a)],granite,tint(c,.973+.046*k),0xadaba4);
      if(!m.near)continue;
      const arc=t=>point(t,a);
      const up=([x,y,z],d)=>[x,y+.021,z+d];
      const s=arc(-1),u=arc(1);
      m.face(up(s,0),up(u,0),up(u,.042),up(s,.042),0x75716a);
    }
    if(!m.near||abs(z)<5.38)continue;
    for(const s of sides)for(let j=0;j<length*3.625;j++){
      const p=point(s,noise(j,s*z));
      p[0]+=s*(.034+.124*noise(s,j));
      tuft(m,p[0],p[1]-.176,p[2],.184+.072*noise(j,i),reed,j*1.32);
    }
  }
  for(const [idx,s] of [[0,-1],[grade.length-1,1]]){
    const [z,y,w]=grade[idx];
    m.face(...front(0,z,2*w,y-.582,y),tint(stone,s<0 ? .94 : .87));
  }
}
function gateVault(m) {
  const steps=m.near ? 28 : 14,n=m.near ? 5 : 1;
  const point=(i,j)=>{
    const a=PI*i/steps;
    return [opening*cos(a),spring+opening*sin(a),portal*(2*j/n-1)];
  };
  // Baked brick vault. Repeated courses follow the curvature of the
  // underside rather than a flat panel behind the arch.
  for(let j=0;j<n;j++){
    for(let i=0;i<steps;i++){
      const b=(i%7)/7,c=tint(white,.74+.234*abs((j+.5)*2/n-1));
      skin(m,[point(i,j),point(i,j+1),point(i+1,j+1),point(i+1,j)],brick,c,0x5b5650,0,b,1,b+1/7);
    }
  }
  for(const s of sides){
    const x=s*opening;
    m.face([x,-.143,-portal],[x,-.143,portal],[x,spring,portal],[x,spring,-portal],0x565047);
    m.rect(s*(opening+2.188)/2,0,2.188-opening,2*portal+.32,court+.168);
    if(!m.near)continue;
    for(let j=0;j<5;j++){
      const a=spring*j/5,b=spring*(j+1)/5;
      const z=i=>i===0 ? -portal : i===9 ? portal : portal*(2*i/9-1)+.218*sin(j*3.18+i);
      for(let i=0;i<9;i++){
        const u=z(i)+.009,v=z(i+1)-.013;
        const f=noise(i,j*s),w=x-s*(.032+.044*f);
        const c=tint(0xc2bdb0,.692+.389*abs((u+v)/9.5)+.146*f);
        skin(m,[[w,a,u],[w,a,v],[w,b-.029,v],[w,b-.029,u]],quarry,c);
        m.face([x,b,u],[x,b,v],[w,b-.029,v],[w,b-.029,u],tint(mortar,.793));
      }
    }
    m.box(s*(opening-.016),0,.159,2*portal-.223,spring-.064,spring+.041,0x948e80);
  }
  bridgeFloor(m);
}
function archFace(m) {
  const z=portal,outer=rim+.019;
  const point=(r,t,d)=>[r*cos(t*PI),spring+r*sin(t*PI),d];
  const n=13;
  // A continuous stone bed behind the individual voussoirs.
  for(let i=0;i<n;i++){
    const a=i/n,b=(i+1)/n;
    const p=point(opening,a,z),q=point(opening,b,z);
    m.face(p,q,[q[0],court,z],[p[0],court,z],mortar);
  }
  for(const s of sides){
    m.face(...front(s*(opening+8.713)/2,z,8.713-opening,-.374,court),mortar);
    const foot=[s*opening,.018,z+.168],heel=[s*(outer+.106),-.047,z+.125];
    const head=[s*(outer-.038),spring,z+.176],neck=[s*opening,spring,z+.172];
    skin(m,[foot,heel,head,neck],granite,0xddd6c8,0xb2aea2);
    const back=([x,y])=>[x,y,z-.012];
    m.face(foot,neck,back(neck),back(foot),0x8f887b);
    m.face(heel,head,back(head),back(heel),stone);
    if(m.near){
      const p=mix(heel,head,.841),q=mix(foot,neck,.841);
      m.face([q[0],q[1],z+.215],[p[0],p[1],z+.212],head,neck,0xbab6a8);
      const a=foot[0]+s*.054,b=neck[0]+s*.057;
      m.face(foot,[a,foot[1],z+.205],[b,neck[1],z+.205],neck,0xc4c1b3);
    }
  }
  for(let i=0;i<n;i++){
    const r=outer+(i===6 ? .088 : .064*noise(i,4));
    const a=(i+.022)/n,b=(i+.978)/n,t=z+.157+.044*noise(i,3);
    const p=point(opening,a,t),q=point(opening,b,t),u=point(r,b,t-.016),v=point(r,a,t-.023);
    const c=tint(white,.906+.093*noise(1,i));
    skin(m,[p,q,u,v],granite,c,tint(lime,.942+.054*noise(i,2)));
    m.face(p,q,point(opening,b,z),point(opening,a,z),0xaba698);
    if(!m.near)continue;
    m.face(v,u,point(r,b,z-.01),point(r,a,z-.01),0xaba699);
    m.face(p,v,point(r,a,z-.012),point(opening,a,z-.012),0x847e72);
    m.face(q,u,point(r,b,z-.012),point(opening,b,z-.012),0x85806e);
  }
}
function roughStone(m,points,seed,c,near) {
  const [a,b,t,h]=points;
  const raised=(p,d)=>[p[0],p[1],p[2]+d];
  const depth=.042+.091*noise(seed,2.73),k=noise(seed,3.73);
  const tone=tint(c,.863+.244*k);
  if(!near){
    skin(m,points,quarry,tone);
    return;
  }
  // A hand-broken front edge leaves the deep joints in shadow.
  const p=raised(mix(a,b,.025+.184*k),depth),
    q=raised(mix(a,b,.758+.211*noise(seed,7.117)),.73*depth),
    u=raised(mix(b,t,.247+.22*k),depth*.987),
    v=raised(mix(h,t,.751+.19*k),.59*depth),
    w=raised(mix(h,t,.017+.185*noise(seed,1.2)),.822*depth),
    r=raised(mix(a,h,.333+.247*noise(seed,1.423)),.734*depth);
  const chip=(a,b,c,coords)=>shard(m,[a,b,c],quarry,tone,rock,coords);
  skin(m,[p,q,v,w],quarry,tone,stone,.053,.036,.91,.843);
  chip(p,r,w,[[.053,.036],[.006,.418],[.053,.843]]);
  chip(q,u,v,[[.91,.036],[.989,.382],[.91,.843]]);
  m.tri(a,p,r,tint(rock,.814));
  m.tri(b,q,u,tint(rock,.917));
  m.tri(t,v,u,tint(stone,1.07));
  m.tri(h,w,r,tint(stone,.97));
  if(k>.782){
    const p1=raised(mix(w,v,.371),.031),q1=raised(mix(w,p,.391),.036),r1=raised(mix(w,v,.093),.039);
    m.tri(p1,q1,r1,tint(lichen,.951+.122*k));
  }
}
function curtain(m,rear) {
  // The large rough blocks of the lower wall alternate with levelling
  // courses. A conspicuous patch of narrow stones sits above the arch.
  const levels=[-.326,.429,1.283,2.096,2.816,3.483,4.098,4.491,4.97,5.393,
    5.874,6.317,6.651,7.03,7.468,7.838,8.131,8.426,8.639,court];
  const edge=y=>y<=spring ? 2.351 : y>=4.476 ? .012 :
    Math.sqrt(max(0,2.397**2-(y-spring)**2))+.033;
  const segments=[8.713,17.76,23.98,28.543,36.415,43.803];
  for(const s of sides){
    const at=(x,y,t=0)=>[s*x,y,wallDepth(x)+t];
    for(let i=1;i<segments.length;i++){
      const a=segments[i-1],b=segments[i];
      if(m.near)m.face(at(a,-.497),at(b,-.497),at(b,court),at(a,court),mortar);
      else skin(m,[at(a,-.497),at(b,-.497),at(b,court),at(a,court)],quarry,0xbababa);
    }
    if(!m.near){
      for(let j=0;j<7;j++){
        const h=4.53+j*.618;
        const shade=tint(0xcbcacc,.954+.119*noise(s,j));
        skin(m,[at(.017,h,.038),at(8.707,h,.038),at(8.707,h+.573,.038),at(.017,h+.573,.038)],
          quarry,shade);
      }
      m.face(at(.01,4.546,.087),at(1.951,4.546,.087),at(2.737,7.836,.087),at(.01,7.836,.087),0x786e64);
      continue;
    }
    for(let j=1;j<levels.length;j++){
      const y=levels[j-1],t=levels[j],hh=t-y;
      const f=.733+.28*(t/court);
      const patch=y>=4.45&&t<=7.87;
      const width=r=>patch ? 1.647+.192*(r-4.4)+.693*noise(1.67*r,s) : 0;
      const a=max(edge(y),width(y)),b=max(edge(t),width(t));
      if(patch){
        const c=tint(white,.91+.092*noise(s,j));
        skin(m,[at(.009,y,.074),at(a,y,.074),at(b,t,.074),at(.009,t,.074)],brick,c,stone,0,0,1,.635);
        for(let k=0;k<7;k++){
          const f=noise(j*s,k+.531),l=noise(s*k,j),w=.164+.316*f;
          const x=.097+max(.114,min(a,b)-w-.186)*l;
          const h=y+.045+.156*(k%2)+.076*noise(x,j),depth=.112+.063*f;
          const p=at(x,h,depth),q=at(x+w,h+.013,depth-.02),
            r=at(x+.915*w,h+.116,depth-.028),u=at(x+.036,h+.094,depth);
          m.face(p,q,r,u,tint(0x8f8574,.786+.253*l));
          m.face(p,q,at(x+w,h,.064),at(x,h,.064),tint(mortar,.854));
        }
      }
      const n=max(5,Math.round((8.713-.5*(a+b))/(1.442-.069*y)));
      const point=(k,top,d)=>{
        const u=k/n,w=top ? b : a,jitter=k===0||k===n ? 0 : .27*(noise(k*s,top ? j : j-1)-.5);
        const high=top ? t-.018 : y+.012;
        const rough=(noise(k,top ? j : j-1)-.5)*hh*.132;
        return at(w+(8.713-w)*u+jitter+d,high+rough,.048);
      };
      for(let k=0;k<n;k++){
        const p=[point(k,0,.012),point(k+1,0,-.013),point(k+1,1,-.016),point(k,1,.012)];
        const c=sin(k*8.22+s*j)>-.394 ? 0xf8f8ea : 0xdddce0;
        roughStone(m,p,k+17.34*j+1.721*s,tint(c,f),hh>.273);
        if(j<14&&noise(k*s,j)>.889)tuft(m,p[0][0],p[0][1],p[0][2]+.075,.137,lichen,j);
      }
    }
    // Patches of trailing leaves below the inner parapet.
    if(rear)for(let j=0;j<11;j++){
      const x=.563+.556*j,y=8.775-.799*noise(j,s);
      const n=3+Math.floor(8*noise(j,s+.554));
      for(let k=0;k<n;k++){
        const p=at(x+.334*sin(2.187*k+j),y-.193*k,.228);
        canopy(m,...p,.213+.248*noise(k,j),.377,tint(oak,.794+.195*noise(s,k)),j+k,4);
      }
    }
    // Beyond the piers the wall tapers and vanishes into the rising ground.
    for(let k=1;k<segments.length;k++){
      const a=segments[k-1],b=segments[k];
      const start=[0,0,2.131,4.498,6.351,8.334][k];
      const n=Math.ceil((court-start)/.713);
      for(let j=0;j<n;j++){
        const base=start+(court-start)*(j/n),t=start+(court-start)*((j+1)/n);
        const stoneCount=Math.ceil((b-a)/(1.678-.053*base));
        const x=(i,l)=>a+(b-a)*(i/stoneCount)+(i===0||i===stoneCount ? 0 : .497*(noise(l,i*s)-.5));
        for(let i=0;i<stoneCount;i++){
          const d=.047+.037*noise(i,j);
          const p=[at(x(i,j)+.013,base,d),at(x(i+1,j)-.018,base,d),
            at(x(i+1,j+1)-.016,t-.034,d),at(x(i,j+1)+.017,t-.034,d)];
          roughStone(m,p,i+j*23.737+s*k,tint(white,.803+.134*noise(i+j,k+s)),k<=2&&j<8);
        }
      }
    }
  }
}
function crest(m) {
  const cuts=[0,2.186,8.713,12.58,16.582,20.71,24.59,28.543,33.628,38.701,43.803];
  // Only the strips clear of the tunnel register ground treads.
  const parts=m.near ? 4 : 1;
  for(let j=0;j<parts;j++){
    const z=portal*(2*(j+.5)/parts-1);
    skin(m,flat(0,z,4.372,2*portal/parts,court),quarry,0xd8c6aa,sand);
  }
  for(const s of sides){
    for(let i=2;i<cuts.length;i++){
      const a=cuts[i-1],b=cuts[i],u=wallDepth(a),v=wallDepth(b),x=(a+b)*.5*s;
      const n=m.near ? 4 : 1;
      for(let j=0;j<n;j++){
        const f=j*2/n-1,g=f+2/n;
        const p=[[a*s,court,u*f],[b*s,court,v*f],[b*s,court,v*g],[a*s,court,u*g]];
        const lawn=i>=3&&(j===0||j===n-1);
        skin(m,p,lawn ? sod : quarry,lawn ? 0xadb372 : 0xd9c8ac,lawn ? 0x6c7648 : sand);
      }
      m.tread(x,0,b-a,2*v-.136,court);
      for(const side of sides){
        const p=(h,r,w)=>[h*s,court+r,(wallDepth(h)+w)*side];
        const y=.127+.093*noise(s*i,side),u=p(a,0,.07),v=p(b,0,.07),q=p(a,y,.08),r=p(b,y,.08);
        m.face(u,q,r,v,stone);
        m.face(q,r,p(b,y,-.269),p(a,y,-.269),0xaba797);
        m.face(p(a,y,-.269),p(b,y,-.269),p(b,0,-.274),p(a,0,-.274),rock);
        if(m.near){
          const n=Math.ceil((b-a)/.781);
          for(let j=0;j<n;j++){
            const x=a+(b-a)*j/n,t=a+(b-a)*(j+1)/n-.029;
            const h=y+.031+.052*noise(x,side);
            m.face(p(x,h,.093),p(t,h,.093),p(t,h,-.221),p(x,h,-.221),tint(stone,1+.163*noise(side,j)));
            m.face(p(x,h,.093),p(t,h,.093),p(t,y-.041,.093),p(x,y-.041,.093),0x888272);
            if(i>2&&j%2===1){
              const pt=p(x,0,-.479);
              tuft(m,...pt,.252,reed,x);
            }
          }
        }
      }
      // Stand on the solid parts of the wall rather than climbing its reveal.
      for(const d of sides){
        m.block([[a*s,d*(u-.123)],[b*s,d*(v-.123)],[b*s,d*(v+.122)],[a*s,d*(u+.122)]],court+.732);
      }
    }
    const x=cuts.at(-1)*s,d=wallDepth(x);
    m.face([x,-.138,-d],[x,court,-d],[x,court,d],[x,-.138,d],stone);
    m.box(0,s*(portal-.092),4.381,.331,court-.05,court+.169,stone);
  }
}
function gateLandscape(m) {
  // Cypresses below the left cheek and broad crowns on the right leave
  // an unobstructed approach to the arch as in the south elevation.
  for(const [x,z,y,h,r] of [
    [-4.371,10.84,-.245,5.347,1.224],[-6.438,9.221,-.203,5.92,1.139],
    [-3.667,15.193,-.314,3.91,.863],[8.918,11.154,-.114,7.363,1.353],
    [-5.213,-8.694,-.209,8.923,1.574],[5.461,-9.496,-.177,10.635,1.833],
    [7.595,-7.136,-.079,8.741,1.332],
    [3.913,-25.327,.019,9.382,1.717],[-3.814,-23.027,-.143,10.286,1.693],
    [-.937,-33.28,1.229,9.418,2.352]
  ])tree(m,x,y,z,h,r,pine,true);
  for(const [x,z,y,h,w] of [
    [6.389,7.87,-.18,7.703,3.01],[-10.641,7.751,-.019,10.436,4.374],
    [12.247,11.641,.214,12.449,5.388],[-13.713,12.478,.179,11.441,5.513],
    [-10.027,-8.921,.031,11.166,4.139],[11.714,-10.073,.202,10.281,3.99],
    [-11.518,20.69,-1.027,10.657,3.32],[13.95,21.349,-.618,11.024,4.33],
    [-15.064,-13.497,1.449,12.473,4.583],[15.127,7.637,.734,9.1,3.723],
    [-7.396,-24.655,.021,10.246,4.799],[7.089,-26.94,.167,8.772,4.327],
    [-1.487,-38.53,1.674,11.894,5.748],
    [2.845,-34.21,1.019,12.256,5.621],[-5.621,-31.63,1.184,9.128,4.195]
  ])tree(m,x,y,z,h,w,oak);
  for(const [x,z,y,h] of [[-.914,-32.433,1.026,1.583],[1.363,-34.41,1.118,2.146],
    [-3.563,-31.985,1.208,1.416],[4.189,-30.246,.551,1.18],[-3.526,-28.826,.491,.813]]){
    shrub(m,x,y,z,h,x>0 ? pine : oak);
  }
  for(const s of sides){
    for(const k of sides){
      for(let i=0;i<7;i++){
        const x=s*(19.711+4.37*i+.723*noise(s*i,k)+(i===6 ? 2.14 : 0)),z=k*(6.423+5.32*noise(i,k));
        const u=min(1,max(0,(abs(x)-10)/24)),y=8.85*u*u*(3-2*u)-.678;
        tree(m,x,y,z,6.074+3.7*noise(x,z),1.913+1.13*noise(i,s),k*s===1 ? oak : pine,i%3===0);
      }
      for(let j=0;j<7;j++){
        const x=s*(3.126+1.196*j),z=k*(6.125+noise(j,s)*.932);
        const y=-.173;
        shrub(m,x,y,z,.589+.45*noise(k,j),k*s===1 ? pine : oak);
        if(m.near)grit(m,x+s*.38,y,z+.49*k,.233+.21*noise(s,j),.252+.167*noise(j,k),x,stone);
      }
      for(let i=0;i<5;i++){
        const x=s*(8.313+.661*noise(i,k)),z=k*(2.171+.42*i+.37*noise(s,i));
        shrub(m,x,court,z,.411+.36*noise(i,s),i%2 ? oak : 0x67824c);
      }
    }
  }
}
function fortification(m) {
  gateVault(m);
  road(m);
  for(const a of [0,PI]){
    m.frame(0,0,a,()=>{
      archFace(m);
      curtain(m,a===PI);
    });
  }
  crest(m);
  gateLandscape(m);
}

// The maru occupies the middle bay only. Over the vault the stone apron
// and the planks must be landable without raising a walker in the arch.
const maru=court+.228;
function bridgeFloor(m) {
  m.loft(0,0,4.426,3.42,maru,spring+opening+.127);
  for(const s of sides){
    const d=portal-1.696;
    m.loft(0,s*(portal-d/2),4.426,d,court,spring+opening+.096);
    m.rect(0,s*(portal-.087),4.422,.243,court+.821,court-.248);
  }
}
const bays=[-6.925,-2.893,2.893,6.925],postRows=[-3.6,-1.937,1.937,3.6];
const woodRed=0x643b34,woodBrown=0x502d24,darkJade=0x31443f;
function maruFloor(m) {
  const x=7.052,z=1.711;
  for(const s of sides){
    m.tread(s*(2.186+x)/2,0,x-2.186,z*2,maru);
  }
  m.box(0,0,2*x-.091,2*z-.078,court+.048,maru-.039,0x654231);
  if(!m.near)return;
  for(const s of sides){
    m.box(s*6.992,0,.128,2*z+.042,court+.073,maru,0x8c654b);
    m.box(0,s*(z-.068),13.812,.14,court+.086,maru,0x76503b);
    m.box(0,s*(z-.238),13.812,.115,court+.019,court+.149,umber);
  }
  const ranges=[-6.93,-5.43,-3.887,-2.752,-1.51,0,1.53,2.752,3.887,5.43,6.93];
  for(let i=0;i<ranges.length;i++){
    const x=ranges[i];
    if(i>0){
      const prev=ranges[i-1],w=x-prev-.137;
      for(let j=0;j<9;j++){
        const c=tint(0xe4eed3,.94+.169*noise(i,j));
        const x=(ranges[i]+prev)/2;
        skin(m,flat(x,(j-4)*.349,w,.339,maru),timber,c);
      }
    }
    if(i>0&&i<ranges.length-1)skin(m,flat(x,0,.121,3.128,maru),timber,0xbcc7a7);
  }
}
// Tapered posts, one projecting arm and short painted beam ends. The
// remainder of the structural timber is deliberately left unpatterned.
function column(m,x,z) {
  const y=court+.108,h=11.083,b=.191,r=.151;
  m.rect(x,z,.395,.395,h,court-.15);
  if(!m.near){
    m.ring(x,z,b,b,court,r,r,h,woodRed,6,null);
    return;
  }
  m.ring(x,z,.287,.281,court-.022,.258,.255,y,0xa1927b,10,0xb6ae96,PI/10);
  for(let i=0;i<14;i++){
    const u=i*TAU/14,v=(i+1)*TAU/14;
    const c=tint(0xd6c9e9,.863+.223*noise(i+x,z));
    const a=i%5*.199;
    skin(m,[polar(x,y,z,b,u),polar(x,h,z,r,u),polar(x,h,z,r,v),polar(x,y,z,b,v)],timber,c,woodRed,0,a,1,a+.197);
  }
  const corner=abs(z)>3&&abs(x)>6;
  m.ring(x,z,.154,.154,h-.227,.156,.156,h-.061,darkJade,12,null);
  m.disc(x,z,.183,h-.104,h-.041,0xad8452,12);
  m.box(x,z,.322,.323,h-.042,h+.093,woodBrown);
  m.box(x,z,.437,.421,h+.037,h+.176,0x844c39);
  m.box(x,z,.482,.469,h+.121,h+.198,darkJade);
  const arm=()=>{
    m.box(0,.219,.163,.866,h+.134,h+.268,woodBrown);
    m.box(0,.193,.213,.688,h+.24,h+.35,darkJade);
    m.box(0,.516,.274,.251,h+.258,h+.402,0x774638);
    m.box(0,.079,.814,.197,h+.308,h+.418,woodRed);
    m.box(0,.079,.648,.294,h+.193,h+.337,0x475247);
    for(const s of sides){
      const a=s*.114,b=s*.179;
      m.face([a,h+.15,.227],[a,h+.101,.536],[a,h+.226,.732],[a,h+.263,.608],0x80513d);
      skin(m,[[b,h+.119,.294],[b,h+.146,.622],[b,h+.248,.672],[b,h+.246,.28]],paint,
        0xbec9b7,woodRed,0,0,.5,1);
    }
    skin(m,front(0,.688,.164,h+.138,h+.269),paint,0xf6ead5,darkJade,0,0,.25,1);
    skin(m,front(0,.248,.798,h+.328,h+.423),paint,0xd8d2bd,darkJade);
  };
  if(abs(z)>3)m.frame(x,z,z>0 ? 0 : PI,arm);
  if(abs(x)>6){
    m.frame(x,z,x>0 ? -PI/2 : PI/2,()=>{
      if(!corner)arm();
      else{
        m.box(0,.461,.167,.527,h+.222,h+.397,woodRed);
        skin(m,front(0,.741,.154,h+.222,h+.387),paint,0xcabfaa,darkJade,0,0,.25,1);
      }
    });
  }
}
function framing(m) {
  maruFloor(m);
  for(const x of bays){
    for(const z of postRows)column(m,x,z);
    m.box(x,0,.297,7.826,11.184,11.322,woodBrown);
    if(!m.near)continue;
    // The timbers above the central bay remain visible from below.
    for(const s of sides){
      m.box(x,s*1.937,.221,.207,11.297,12.584,woodRed);
      m.box(x,s*1.937,.414,.394,12.467,12.601,darkJade);
      m.beam([x,11.381,s*3.721],[x,12.584,s*1.85],.127,woodRed);
      m.beam([x,12.543,s*1.941],[x,13.673,s*.062],.164,woodRed);
    }
    m.box(x,0,.216,4.553,12.574,12.792,woodBrown);
    m.box(x,0,.182,.183,12.768,13.951,woodRed);
  }
  for(const z of postRows){
    m.box(0,z,14.641,.232,11.351,11.546,woodRed);
    if(!m.near)continue;
    const s=Math.sign(z);
    m.box(0,z+.072*s,14.206,.258,11.438,11.473,0xb28760);
    for(let i=0;i<3;i++){
      const x=bays[i],a=bays[i+1];
      for(const u of [x+.708,a-.708]){
        skin(m,front(u,z+s*.145,1.13,11.366,11.528),paint,0xc7c9c1,darkJade);
      }
    }
  }
  if(!m.near)return;
  m.beam([-7.043,13.951,0],[7.043,13.951,0],.262,woodBrown,8);
  for(const s of sides){
    m.beam([-7.102,12.785,s*1.95],[7.102,12.785,s*1.95],.198,woodRed,7);
    m.beam([-7.22,11.571,s*3.951],[7.22,11.571,s*3.951],.222,woodBrown,8);
    // Small coffers leave the central rafters exposed.
    for(const u of sides){
      for(let i=0;i<5;i++){
        const x=(3.337+i*.793)*u;
        for(let j=0;j<2;j++){
          const z=s*(2.387+j*.761);
          m.face(...flat(x,z,.766,.739,11.598),0x614739);
          m.face(...flat(x,z,.648,.628,11.547),0x695142);
          m.face(...flat(x,z,.526,.508,11.516),0x824e36);
        }
        m.box(x+u*.307,s*2.773,.067,1.606,11.477,11.633,woodBrown);
      }
      m.box(u*4.855,s*2.77,3.918,.069,11.424,11.573,woodRed);
    }
  }
}
// Hapgak roof. The swept front and back sheets meet the shorter, lower
// end slopes at the hip lines. A boarded gable occupies the space above.
const hip=.574,run=5.231;
const roofSpan=v=>7.417+.085*(1-v)+1.514*max(0,(v-hip)/(1-hip));
const roofHeight=v=>11.763+2.581*(1-v)**1.485;
const wing=u=>.349*abs(u)**3.6+.227*abs(u)**12;
function slope(side,s,u,v) {
  if(side){
    const lift=.29*(1-v)/(1-hip);
    return [s*roofSpan(v),roofHeight(v)+lift+wing(u)*(1-lift/wing(1)),u*run*v];
  }
  return [u*roofSpan(v),roofHeight(v)+wing(u),s*run*v];
}
function along([x,y,z],side,s,a,b=0) {
  return side ? [x+s*a,y+b,z] : [x,y+b,z+s*a];
}
// Curved tile and rafter ends project in front of the timber bargeboards.
function tileEnd(m,p,side,s,rafter) {
  const e=along(p,side,s,rafter ? .087 : .095,rafter ? -.239 : .019);
  const n=8,r=rafter ? .073 : .089;
  const hoop=i=>{
    const a=TAU*i/n,b=r*cos(a),c=r*sin(a);
    return side ? [e[0],e[1]+c,e[2]+b] : [e[0]+b,e[1]+c,e[2]];
  };
  const edge=rafter ? 0xb1a48e : 0xb4ada7;
  m.face(hoop(0),hoop(1),hoop(2),hoop(3),edge);
  m.face(hoop(4),hoop(5),hoop(6),hoop(7),edge);
  m.face(hoop(0),hoop(3),hoop(4),hoop(7),edge);
  const q=i=>along(mix(e,hoop(i),rafter ? .691 : .768),side,s,.028);
  const shade=rafter ? woodBrown : 0x605850;
  m.face(q(0),q(1),q(3),q(4),shade);
  m.face(q(4),q(5),q(7),q(0),shade);
}
function rib(m,a,b,c) {
  // Low half-round ridge with a highlight on one shoulder.
  const side=abs(b[0]-a[0])<=abs(b[2]-a[2]);
  const edge=(p,d,y)=>along(p,side,1,d,y);
  for(const s of sides){
    m.face(edge(a,s*.082,-.008),edge(b,s*.082,-.008),edge(b,0,.071),edge(a,0,.071),
      s>0 ? tint(c,.798) : tint(c,1.311));
  }
}
function roofSheet(m,side,s) {
  const n=side ? (m.near ? 32 : 8) : (m.near ? 56 : 12);
  const rows=m.near ? [0,.119,.259,.417,hip,.728,.865,1] : [0,.237,hip,1];
  const vs=side ? rows.slice(rows.indexOf(hip)) : rows;
  const point=(i,j)=>slope(side,s,2*i/n-1,vs[j]);
  const high=vs.length-1;
  for(let i=0;i<n;i++){
    const c=tint(white,.957+.071*noise(s*i,side ? 1 : 7));
    for(let j=0;j<high;j++){
      const a=point(i,j),b=point(i+1,j),p=point(i,j+1),q=point(i+1,j+1);
      const u=m.near ? (i%8)/8 : .125;
      skin(m,[p,q,b,a],tiles,c,tileGrey,u,0,u+(m.near ? .125 : .625),1);
      if(!m.near)continue;
      m.face(drop(a,.164),drop(b,.164),drop(q,.164),drop(p,.164),tint(woodBrown,.878+.124*noise(i,j)));
      if(j>=high-3){
        const A=point(i+.5,j),B=point(i+.5,j+1);
        rib(m,A,j===high-1 ? along(B,side,s,.085) : B,tint(0x7c7b79,.976+.088*noise(i,s)));
      }
      if(j===high-1 || i%3===1){
        const u=i+.6/(2-.626*vs[j]),v=i+.6/(2-.626*vs[j+1]);
        const end=drop(point(v,j+1),.222);
        m.beam(drop(point(u,j),.222),j===high-1 ? along(end,side,s,.082,-.014) : end,.113,woodRed);
      }
    }
    const a=point(i,high),b=point(i+1,high);
    if(!m.near){
      m.face(a,b,drop(b,.184),drop(a,.184),slate);
      continue;
    }
    const p=point(i+.5,high),t=point(i+.437,high);
    m.face(a,b,drop(b,.053),drop(a,.053),slate);
    m.face(drop(a,.053),drop(b,.053),drop(b,.113),drop(a,.113),0x464040);
    m.face(drop(a,.113),drop(b,.113),drop(b,.249),drop(a,.249),0x57342a);
    tileEnd(m,p,side,s,false);
    tileEnd(m,t,side,s,true);
  }
}
function ridge(m,points,w,rise=.02) {
  const center=p=>drop(p,-rise);
  for(let i=1;i<points.length;i++){
    const a=center(points[i-1]),b=center(points[i]);
    m.beam(a,b,w,0x55575b,m.near ? 5 : 4);
    if(m.near){
      m.beam(drop(a,-.078),drop(b,-.078),w*.718,0x787776,5);
    }
  }
}
function gable(m,s) {
  const n=m.near ? 8 : 3;
  const bottom=i=>slope(true,s,(i-n)/n,hip);
  const crown=i=>slope(false,i<n ? -1 : 1,s,hip*abs(i-n)/n);
  // Horizontal eaves shelter the foot of the red gable. Each vertical
  // board is cropped separately by the raking beam.
  for(let j=0;j<2*n;j++){
    const q=(p,t)=>along(p,true,s,-.227,-t);
    const a=q(bottom(j),.1),b=q(bottom(j+1),.1),
      p=q(crown(j),.087),r=q(crown(j+1),.087);
    const c=tint(0xe1d4e5,.936+.111*noise(j,s));
    if(j===0)m.tri(a,b,r,woodRed);
    else if(j===2*n-1)m.tri(a,b,p,woodRed);
    else skin(m,[a,p,r,b],timber,c,woodRed);
    if(m.near){
      if(j>0)m.beam(along(a,true,s,.032),along(p,true,s,.032),.052,0x5d352d);
      const A=crown(j),B=crown(j+1);
      m.face(drop(A,.013),drop(B,.013),drop(B,.183),drop(A,.183),tileGrey);
      m.beam(drop(A,.206),drop(B,.206),.121,woodRed);
      m.beam(q(A,.147),q(B,.147),.168,woodBrown);
      m.face(q(A,.16),q(B,.16),drop(B,.16),drop(A,.16),0x54332e);
      m.face(q(bottom(j),.057),q(bottom(j+1),.057),bottom(j+1),bottom(j),0x724031);
    }
  }
  const trim=list(2*n+1,crown);
  ridge(m,trim,.171,.077);
  const foot=list(2*n+1,bottom);
  ridge(m,foot,.154,.082);
  for(const e of sides){
    const pts=list(n+1,i=>slope(false,e,s,hip+(1-hip)*i/n));
    const end=pts.at(-1);
    pts.push([end[0]+.146*s,end[1]+.143,end[2]+e*.117]);
    ridge(m,pts,.259,.087);
    if(!m.near)continue;
    for(let i=1;i<trim.length;i++){
      if(e<0&&i>n||e>0&&i<=n)continue;
      const p=mix(trim[i-1],trim[i],.5);
      m.beam(along(p,true,s,-.052),along(p,true,s,.088),.098,tileGrey);
      tileEnd(m,drop(p,.024),true,s,false);
    }
    m.beam(drop(pts[0],.331),drop(pts[n],.246),.178,woodBrown,5);
  }
}
function pavilion(m) {
  framing(m);
  for(const s of sides){
    roofSheet(m,false,s);
    roofSheet(m,true,s);
    gable(m,s);
  }
  const n=m.near ? 17 : 7;
  const crest=list(n,i=>slope(false,1,2*i/(n-1)-1,0));
  ridge(m,crest,.312,.144);
  for(const s of sides){
    const a=slope(false,1,s,0),b=along(a,true,s,.106,.34);
    m.beam(a,b,.215,0x4a4c50,6);
    m.disc(b[0],0,.141,b[1]-.043,b[1]+.052,slate,m.near ? 9 : 6);
  }
}
export function jongbang(m) {
  fortification(m);
  pavilion(m);
}
