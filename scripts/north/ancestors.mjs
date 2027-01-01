// Samsok on the north bank of the Taedong. Only surviving mapped footprints
// are modelled. Excavation trenches, passage openings and grave goods are absent.
import { TEX, PI, TAU, tint, turn, mix } from './model-kit.mjs';

const { abs, cos, sin, sqrt, floor, hypot, min, max, exp }=Math;
const series=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
function noise(k,i=0) {
  const n=sin(k*35.807+i*111.22+.551)*37291.982;
  return n-floor(n);
}
const oak=0x6b5039;
const turf=[5,5,148,148],clay=[161,5,89,105],slate=[5,161,97,89];
const leaf=[111,161,80,89],bark=[201,161,49,89],straw=[161,119,89,33];
function uv([x,y,w,h],u,v) {
  return [(x+w*u-2.304)/251.392,1-(y+h*v-2.304)/251.392];
}
const patch=r=>[uv(r,0,1),uv(r,1,1),uv(r,1,0),uv(r,0,0)];

function blend(a,b,t) {
  const c=j=>Math.round(((a>>j)&255)*(1-t)+((b>>j)&255)*t);
  return (c(16)<<16)|(c(8)<<8)|c(0);
}
function gradient(m,cell,pts,colors,tr) {
  for(const i of [0,1,3,1,2,3])m.vertex(pts[i],colors[i],cell,tr[i]);
}

// Samples are decimetres relative to each landmark datum, from the game's
// 10 m cropland raster. Follow its triangle split to keep the earthworks
// on the original relief, including the shoulder of the through road.
function groundAt(degrees,east,south,rows) {
  const r=degrees*PI/180;
  return (x,z)=>{
    const [u,v]=turn(x,z,r),a=(east+u)/10,b=(south+v)/10,i=floor(a),j=floor(b);
    const p=a-i,q=b-j,top=rows[j],bottom=rows[j+1];
    const A=top[i],B=top[i+1],C=bottom[i],D=bottom[i+1];
    return (p+q<=1 ? A+(B-A)*p+(C-A)*q : D+(B-D)*(1-q)+(C-D)*(1-p))*.1;
  };
}
const riseWest=groundAt(10.896, 78.053, 84.4628, [
  [11,16,21,26,28,31,33,36,28,20,11,3,-2,-7,-12,-17],
  [3,10,16,22,25,27,30,32,23,15,6,-3,-8,-13,-18,-23],
  [0,7,14,21,23,26,28,31,21,12,3,-7,-12,-17,-23,-28],
  [-3,5,12,20,22,25,27,30,20,10,0,-10,-16,-22,-27,-33],
  [-6,2,10,18,21,23,26,28,18,7,-4,-14,-20,-26,-32,-38],
  [-9,0,8,17,20,22,25,27,16,5,-7,-18,-24,-30,-37,-43],
  [-14,-6,2,10,12,15,18,21,11,1,-9,-19,-25,-32,-38,-44],
  [-19,-12,-5,2,5,8,11,15,6,-3,-12,-20,-27,-33,-39,-45],
  [-23,-17,-11,-5,-2,1,5,8,1,-7,-14,-22,-28,-34,-40,-47],
  [-28,-23,-18,-13,-9,-5,-2,2,-4,-10,-17,-23,-29,-35,-42,-48],
  [-33,-29,-25,-22,-18,-15,-11,-8,-13,-17,-22,-27,-33,-39,-45,-50],
  [-38,-35,-33,-30,-27,-24,-21,-18,-21,-24,-27,-30,-36,-42,-47,-53],
  [-43,-42,-40,-39,-36,-34,-31,-28,-30,-31,-33,-34,-40,-45,-50,-55],
  [-48,-48,-48,-48,-45,-43,-40,-38,-38,-38,-38,-38,-43,-48,-53,-58],
  [-54,-54,-55,-55,-53,-50,-48,-45,-45,-45,-45,-44,-48,-52,-56,-60],
  [-59,-60,-62,-63,-60,-58,-55,-53,-52,-52,-51,-50,-54,-57,-60,-63]
]);

const riseEast=groundAt(-14.2, 76.6784, 107.3488, [
  [-6,-5,-2,0,3,5,6,8,9,10,10,10,10,10,9,8],
  [-7,-6,-3,-1,2,5,6,6,7,8,7,7,7,6,5,4],
  [-8,-7,-4,-1,2,5,5,5,5,5,4,4,3,3,1,0],
  [-9,-9,-5,-2,2,5,4,4,3,3,2,1,0,-1,-2,-4],
  [-10,-10,-6,-2,1,5,4,3,1,0,-1,-2,-4,-5,-6,-7],
  [-11,-11,-8,-4,-1,3,2,1,1,0,-2,-4,-6,-7,-9,-10],
  [-12,-12,-9,-6,-3,0,0,0,0,0,-2,-5,-7,-10,-11,-12],
  [-14,-14,-11,-8,-5,-2,-2,-1,-1,0,-3,-6,-9,-12,-14,-15],
  [-15,-15,-12,-10,-7,-5,-4,-2,-1,0,-4,-7,-11,-15,-16,-17],
  [-15,-15,-13,-11,-8,-6,-4,-2,-1,1,-3,-8,-13,-17,-18,-19],
  [-16,-15,-13,-11,-9,-7,-5,-2,0,3,-3,-9,-14,-20,-21,-21],
  [-16,-15,-13,-12,-10,-9,-6,-2,1,4,-3,-9,-16,-22,-23,-23],
  [-16,-15,-14,-12,-11,-10,-6,-2,1,5,-2,-10,-17,-25,-25,-25],
  [-17,-16,-15,-14,-12,-11,-8,-5,-2,1,-5,-11,-17,-24,-24,-25],
  [-19,-17,-16,-15,-14,-12,-10,-7,-5,-2,-7,-12,-17,-22,-24,-25],
  [-20,-19,-17,-16,-15,-14,-12,-10,-8,-6,-10,-14,-17,-21,-23,-25],
  [-21,-20,-19,-17,-16,-15,-14,-12,-11,-10,-12,-15,-17,-20,-22,-25],
  [-22,-21,-20,-19,-17,-16,-15,-14,-13,-12,-15,-17,-19,-21,-23,-26],
  [-23,-22,-21,-20,-19,-17,-17,-16,-16,-15,-17,-19,-21,-22,-24,-26],
  [-24,-24,-22,-21,-20,-19,-18,-18,-18,-17,-19,-21,-22,-24,-25,-27]
]);
// Superelliptic sections give the great square mound rounded, weathered
// corners. The other mounds have individual shoulders and crown offsets.
const squareSections=[
  [1.08,-.2],[1.025,.012],[.98,.039],[.91,.113],[.816,.236],[.692,.382],
  [.573,.527],[.462,.674],[.355,.804],[.262,.905],[.163,.973],[.084,.996],
];
const plainSections=[
  [1.09,-.16],[1.02,.01],[.95,.058],[.842,.171],[.699,.35],[.558,.552],
  [.415,.745],[.296,.883],[.171,.963],[.082,.993],
];
function mound(site,shape) {
  const {m,cell,ground}=site;
  const [x,z,rx,rz,h,power,seed,dx,dz]=shape;
  const great=seed===10;
  const sections=power>3?squareSections:plainSections;
  const count=m.near?(great?48:rx>9?36:28):(great?20:rx>9?16:12);
  const datum=ground(x,z);
  const profile=(s,f,i)=>{
    const a=TAU*i/count,cs=cos(a),sn=sin(a);
    const n=power-(power-2)*max(0,.93-s);
    const r=(abs(cs)**n+abs(sn)**n)**(-1/n);
    const ripple=.014*sin(5*a+seed)+.017*cos(3*a+seed)+.012*cos(8*a-seed);
    const t=r*s*(1+ripple*(1+.5*(1-s)));
    const u=rx*t*cs+dx*(1-s),v=rz*t*sn+dz*(1-s);
    const y=ground(x+u,z+v);
    const roll=(.092*sin(a*4+seed)+.051*cos(9*a-seed*.32))*sin(PI*s);
    let top=f<0?y+f:y*(1-f)+(datum+h)*f+roll;
    if (great) {
      // A break in the north slope and a dimple off the summit are visible
      // in fig. 29 of the 1916 survey. No exposed pit is assumed today.
      top-=.47*exp(-((u+1.5)**2*.47+(v+8.8)**2*.16));
      top-=.24*exp(-((u+1.7)**2*.41+(v-1.4)**2*.38));
    }
    return [x+u,top,z+v];
  };
  const rings=[];
  for (let j=0;j<sections.length;j++) {
    if (!m.near && ![0,1,3,5,7,9,11].includes(j)) continue;
    const [radius,f]=sections[j];
    rings.push(series(count,i=>profile(radius,f,i)));
  }
  const peak=[x+dx,datum+h,z+dz];
  // The dry turf follows the mound profile. A second, shorter
  // contour of fresh blades disappears with the deciduous shrubs in winter.
  const open=cell===TEX.dorm;
  const lawn=(fresh)=>{
    const surface=fresh?rings.map((row,j)=>row.map(([u,v,w],i)=>{
      const a=TAU*i/count;
      if(j===0) {
        const edge=seed===31 && sin(a)>.24;
        const reach=edge?1:1.126+.043*sin(4*a+seed)+.038*cos(7*a-seed);
        const east=x+(u-x)*reach,south=z+(w-z)*reach;
        return [east,ground(east,south)-.026,south];
      }
      const rise=.078+.027*sin(a*6+seed)+.015*cos(a*8+j);
      return [u,v+rise,w];
    })):rings;
    const apex=fresh?[peak[0],peak[1]+.071,peak[2]]:peak;
    const hue=fresh?(open?0xc4f0d1:0xe7ffe1):(open?0xd1bcdc:0xe6caea);
    const edge=fresh?(open?0xc7cdca:0xeed9c8):(open?0x807690:0xa297b1);
    const color=([u,y,v])=>{
      const grade=min(1,max(0,(y-ground(u,v))/min(1.17,h*.36)));
      const k=.981+.047*sin(u*.85+v*.4+seed)+.042*cos(v-u*.32)-.018*cos(2.7*u+v);
      return tint(blend(edge,hue,grade),k);
    };
    const tr=patch(turf),flip=tr.slice().reverse();
    for(let i=0;i<count;i++){
      const j=(i+1)%count;
      for(let t=1;t<surface.length;t++){
        const a=surface[t-1],b=surface[t];
        const pts=[a[j],a[i],b[i],b[j]];
        gradient(m,cell,pts,pts.map(color),t%2===1?tr:flip);
      }
      const q=surface.at(-1);
      for(const p of [apex,q[j],q[i]]){
        const u=.5+(p[0]-peak[0])/(.23*rx),v=.5+(p[2]-peak[2])/(.23*rz);
        m.vertex(p,color(p),cell,uv(turf,u,v));
      }
    }
  };
  lawn(false);
  m.foliage(()=>lawn(true));
  // Smooth collision loops do not inherit the little ripples of the sod.
  const steps=rx>9?24:16;
  m.block(series(steps,i=>{
    const a=i*TAU/steps,cs=cos(a),sn=sin(a),r=(abs(cs)**power+abs(sn)**power)**(-1/power);
    return [x+rx*cs*r*1.006,z+rz*sn*r*1.006];
  }),datum+h+.42);

  // Locate each tree and clump on the actual triangulated surface of its LOD.
  const at=(u,v)=>{
    const sample=(a,b,c)=>{
      const dx=b[0]-a[0],dz=b[2]-a[2],ex=c[0]-a[0],ez=c[2]-a[2];
      const det=dx*ez-dz*ex;
      if(abs(det)<1e-8)return;
      const p=((u-a[0])*ez-(v-a[2])*ex)/det, q=((v-a[2])*dx-(u-a[0])*dz)/det;
      if(p>=-1e-6&&q>=-1e-6&&p+q<=1.000001)return a[1]+p*(b[1]-a[1])+q*(c[1]-a[1]);
    };
    for(let i=0;i<count;i++){
      const j=(i+1)%count;
      for(let t=1;t<rings.length;t++){
        const a=rings[t-1],b=rings[t];
        const y=sample(a[j],a[i],b[j])??sample(a[i],b[i],b[j]);
        if(y!=null)return max(y,ground(u,v));
      }
      const y=sample(peak,rings.at(-1)[j],rings.at(-1)[i]);
      if(y!=null)return y;
    }
    return ground(u,v);
  };
  return {...site,x,z,rx,rz,seed,at};
}
// Angular rock with a broken arris. The buried foot intersects the soil
// instead of sitting on a second, flat plinth.
function stone(site,x,z,w,d,h,angle,seed) {
  const {m,cell,ground}=site;
  const y=ground(x,z);
  if(m.near&&h>.23)m.frame(x,z,angle,()=>m.rect(0,0,w*.94,d*.91,y+h));
  const n=m.near&&w>.38?8:5;
  const top=tint(0xf7f2e7,.87+.19*noise(seed,7));
  function row(f,scale){
    return series(n,i=>{
      const a=(i+.43)*TAU/n,cs=cos(a),sn=sin(a);
      const k=(abs(cs)**4+abs(sn)**4)**(-.25)*(.41+.166*noise(seed,i))*scale;
      const [u,v]=turn(w*(k*cs+.02*f),d*(k*sn-.017*f),angle);
      const t=f<0?-.14-.24*h:h*(f+.311*(noise(seed+17,i)-.5));
      return [x+u,y+t,z+v];
    });
  }
  const foot=row(-1,1.04),shelf=row(.72,1),cap=row(1,.811);
  const t=[x,y+1.023*h,z];
  for(let i=0;i<n;i++){
    const j=(i+1)%n;
    const light=.7+.2*noise(seed+71,i);
    if(n===8){
      m.face(foot[j],foot[i],shelf[i],shelf[j],tint(top,light),cell,patch(slate));
      m.face(shelf[j],shelf[i],cap[i],cap[j],top,cell,patch(slate));
    } else m.face(foot[j],foot[i],cap[i],cap[j],tint(top,light),cell,patch(slate));
    const pts=[t,cap[j],cap[i]];
    m.tri(...pts,top,cell,pts.map(([u,_,v])=>{
      const [a,b]=turn(u-x,v-z,-angle);
      return uv(slate,.5+a/(1.1*w),.5+b/(1.1*d));
    }));
  }
}

function bough(site,x,y,z,w,d,h,angle,seed,col,pine,small=false){
  const {m,cell}=site;
  const n=!m.near?5:small?5:7;
  const crest=[x+w*.243*cos(seed),y+h*(.43+.365*noise(seed+7)),z+d*.26*sin(seed)];
  const core=[x-w*.06,y-h*.45,z+d*.11];
  const rim=series(n,i=>{
    const a=TAU*i/n, t=.756+.42*noise(seed,i);
    const [a1,a2]=turn(w*t*cos(a),d*t*sin(a),angle);
    return [x+a1,y+h*(.43*noise(seed+15,i)-.185),z+a2];
  });
  const draw=()=>{
    const tr=[uv(leaf,.47,.14),uv(leaf,.08,.93),uv(leaf,.92,.86)];
    for(let i=0;i<n;i++) {
      const j=(i+1)%n;
      const base=tint(col,.927+.153*noise(seed+26,i));
      m.tri(crest,rim[j],rim[i],base,cell,tr);
      m.tri(core,rim[i],rim[j],tint(col,.677+.144*noise(seed+32,i)),cell,tr);
      if(m.near&&!small&&i%2===1){
        const p=mix(crest,rim[i],.43),a=mix(rim[i],rim[j],.57);
        const q=[x+(a[0]-x)*1.38,y-h*.15,z+(a[2]-z)*1.38];
        m.tri(p,a,q,base,cell,tr);
        m.tri(p,q,rim[i],tint(col,.884),cell,tr);
      }
    }
  };
  if(pine)draw();else m.foliage(draw);
}

function pine(site,x,z,h,lean,seed) {
  const {m,cell,at}=site;
  const y=at(x,z),dx=h*.155*cos(lean),dz=h*.155*sin(lean);
  const p=t=>[x+dx*t+dz*.195*sin(8*t),y+h*t,z+dz*t-dx*.247*sin(5*t)];
  const start=[x,y-.38,z];
  if(m.near){
    const stages=[-.05,.062,.31,.53,.695,.9],n=7;
    let last;
    for(const t of stages){
      const [u,v,w]=p(t);
      const r=h*(t<.07?.027:.021)*(.96-.71*t)+.023;
      const row=series(n,i=>{
        const a=i*TAU/n+seed;
        return [u+r*cos(a),v,w+r*sin(a)];
      });
      if(last)for(let i=0;i<n;i++){
        const j=(i+1)%n;
        m.face(last[j],last[i],row[i],row[j],t<.53?0xdecdb9:0xffe2bd,cell,patch(bark));
      }
      last=row;
    }
  } else m.beam(start,p(.87),h*.037,oak);
  const layers=m.near?7:5;
  for(let j=0;j<layers;j++){
    const t=j/(layers-1),a=seed+j*2.445;
    const r=h*(.165-.146*t)*(.84+.32*noise(seed,j));
    const attach=p(.326+.48*t), fork=p(.433+.431*t);
    const tip=[fork[0]+r*cos(a),fork[1]+h*(.051+.017*t),fork[2]+r*sin(a)];
    const col=[0x7c9278,0x89a287,0x809d86,0x89a580,0x85a677][(j+seed)%5];
    if(m.near) {
      const arm=mix(attach,tip,.66);
      arm[1]-=h*.054;
      m.beam(attach,arm,.052+h*.009,oak,4);
      m.beam(arm,tip,.057,0x785031,3);
      if(j<6){
        const q=[arm[0]-.095*h*sin(a),arm[1]+h*.060,arm[2]+.095*h*cos(a)];
        m.beam(arm,q,.055,0x724c31,3);
        bough(site,...q,h*.088,h*.107,h*.071,a+1,seed+31+j,col,true,true);
      }
    }else if(j<2)m.beam(attach,tip,h*.019,oak,3);
    const w=(.178-.052*t)*h;
    bough(site,...tip,w,w*(.76+.1*t),w*(.548+.36*t),a+1.15,seed+j,col,true);
    if(m.near)for(const s of [-1,1]){
      const b=a+s*.971;
      const q=[tip[0]+w*.714*cos(b),tip[1]-.083*w,tip[2]+w*.714*sin(b)];
      bough(site,...q,w*.549,w*.486,.532*w,b+.91,seed+j+53+s,col,true,true);
    }
  }
  if(m.near){
    for(const s of [-1,1]){
      const a=p(.208+s*.056);
      m.beam(a,[a[0]-h*.109*s,a[1]+h*.028,a[2]+h*.073*s],.061,0x6f5039,4);
    }
  }
}

// Low seasonal scrub. Keep the bare branch forks in the winter stream.
function shrub(site,x,z,h,seed) {
  const {m,at}=site;
  const y=at(x,z);
  const n=m.near?5:2,a=seed*.92;
  const tone=[0xe8e6b3,0xd1deae,0xc9d89f,0xb5c28a,0xebd899][seed%5];
  const knuckle=[x+.053*h*cos(a),y+.219*h,z+.063*h*sin(a)];
  if(m.near)m.beam([x,y-h*.38-.09,z],knuckle,.086,oak);
  for(let i=0;i<n;i++) {
    const angle=a+TAU*i/n+.185*sin(i+seed);
    const r=(.34+.189*noise(seed,i))*h;
    const u=x+r*cos(angle),v=z+r*sin(angle);
    const tip=[u,at(u,v)+h*(.133+.323*noise(seed+7,i)),v];
    if(m.near){
      m.beam(knuckle,tip,.061,0x755c40,3);
      const p=mix(knuckle,tip,.59);
      const b=angle+(i%2?.71:-.91);
      const q=[p[0]+.32*h*cos(b),max(tip[1],p[1])+.218*h,p[2]+.32*h*sin(b)];
      const t=mix(p,q,.459);
      const edge=[t[0]-.047,t[1],t[2]-.029];
      m.tri(p,edge,q,0x73553e);
      m.tri(p,q,[t[0]+.031,t[1],t[2]-.041],oak);
      const twig=[t[0]+.238*h*cos(b-1.4),q[1]+.083*h,t[2]+.238*h*sin(b-1.4)];
      m.tri(t,edge,twig,0x815d42);
    }
    bough(site,...tip,h*.591,h*.512,h*.941,angle,seed+i,tone,false,true);
  }
  bough(site,x,y+.523*h,z,h*.751,h*.701,h*.914,a,seed+12,tone,false,!m.near);
}
// Seed heads, bent blades and late-summer stubble. Off the mounds the
// narrow walking trace stays bare except for short leaves at its edges.
function grass(site,x,z,h,seed,ripe=false) {
  const {m,at,cell}=site;
  if(!m.near)return;
  const y=at(x,z),low=h<.2;
  const tufts=low?3:ripe?5:4;
  const tr=[uv(straw,.05,.94),uv(straw,.92,.91),uv(straw,.62,.05)];
  const colors=ripe?[0xffecbd,0xf9dba5,0xe9d79e]:[0xc5dca5,0xcfe3aa,0xfff0be,0xbccd94];
  m.foliage(()=>{
    for(let i=0;i<tufts;i++){
      const a=seed+i*2.397;
      const r=(.43+.613*noise(seed,i))*h;
      const w=max(.032,h*(.058+.053*noise(seed+21,i)));
      const u=x+r*.43*cos(a),v=z+r*.43*sin(a),b=y-h*.25;
      const top=y+h*(.63+.434*noise(seed+27,i));
      const p=[u+w*sin(a),b,v-w*cos(a)],q=[u-w*sin(a),b,v+w*cos(a)];
      const tip=[u+r*.89*cos(a),top,v+r*.89*sin(a)];
      const col=colors[(i+seed)%colors.length];
      if(i%2&&!low){
        const t=[u+r*.1*cos(a),y+.49*h,v+r*.1*sin(a)];
        const c=[t[0]+w*sin(a),t[1],t[2]-w*cos(a)],d=[t[0]-w*sin(a),t[1],t[2]+w*cos(a)];
        m.face(p,q,d,c,tint(col,.84),cell,patch(straw));
        m.tri(c,d,tip,col,cell,tr);
      }else m.tri(p,q,tip,col,cell,tr);
    }
  });
  if(!ripe && (!low||seed%5===1)) {
    // Thin, bent blades remain after the growing tips have died back.
    for(let i=0;i<(seed%3===1?2:1);i++){
      const a=seed*.811+i*1.84,c=cos(a),s=sin(a),w=.042+.027*noise(seed+3,i);
      const p=[x+w*c,y-.092,z+w*s],q=[x-w*c,y-.088,z-w*s];
      m.tri(p,q,[x-s*.455*h,y+.662*h,z+c*.417*h],seed%2?0x988256:0xa58b54);
    }
  }
  if(ripe) {
    const a=seed*2.751,t=.15*h;
    const top=[x+t*cos(a),y+h*1.056,z+t*sin(a)];
    const q=[x+.027,y-.086,z-.023],p=[x-.028,y-.083,z+.023];
    m.tri(p,q,top,0xb39956);
    const tip=[top[0]+.088,y+h*1.263,top[2]+.061];
    m.tri(mix(q,top,.86),[top[0]-.041,y+.97*h,top[2]+.044],tip,0xd5b968);
  }
}

function cover(site,count,h) {
  const {m,x,z,rx,rz,seed,cell,ground}=site;
  if(m.near)for(let i=0;i<count;i++){
    const j=seed*113+i;
    const f=.96*sqrt(noise(j,5)),a=i*2.399+seed;
    grass(site,x+rx*f*cos(a),z+rz*f*sin(a),h*(.63+.57*noise(j,8)),j,i%7===1);
  }

  // Irregular skirts of rough grass, surviving between the ploughed
  // headlands and the toes of the earthworks.
  const n=m.near?48:22;
  const k=seed===10||seed===91?3.71:seed===43?3:2.26;
  const edge=series(n,i=>{
    const a=i*TAU/n,cs=cos(a),sn=sin(a);
    const f=(abs(cs)**k+abs(sn)**k)**(-1/k);
    const ext=.047+.04*sin(4*a+seed)+.034*cos(7*a-seed)+.026*noise(seed,i);
    const p=(r,y)=>{
      const X=x+rx*f*cs*r,Z=z+rz*f*sn*r;
      return [X,ground(X,Z)+y,Z];
    };
    // Pinch the grass edging on the south of No. 2. Only the verge of
    // the through road is available here, even below grade.
    const margin=seed===31&&sn>.4?.12:1;
    return [p(.952,.047),p(1.007+(.013+ext*.28)*margin,.027),p(1.04+(.045+ext)*margin,-.091)];
  });
  const tr=patch(turf),open=cell===TEX.dorm;
  for(let i=0;i<n;i++){
    const [a,b,c]=edge[i],[d,e,f]=edge[(i+1)%n];
    const toe=open?0x968ca7:0xb19da7;
    const dry=tint(open?0x87839a:0xa893a0,.904+.16*noise(seed,i));
    const end=open?0x686683:0x83788f;
    if(m.near) {
      gradient(m,cell,[a,d,e,b],[toe,toe,dry,dry],tr);
      gradient(m,cell,[b,e,f,c],[dry,dry,end,end],tr);
      const low={...site,at:ground};
      if(i%3!==1)grass(low,b[0],b[2],.162,seed*100+i);
    }else gradient(m,cell,[a,d,f,c],[toe,toe,end,end],tr);
  }
}

// Interpolate through the bends of a worn route, avoiding hard corners.
function between(path,j,f) {
  const a=path[max(0,j-2)],b=path[j-1],c=path[j],d=path[min(path.length-1,j+1)];
  const point=(a,b,c,d)=>b+.5*f*(c-a+f*(2*a-5*b+4*c-d+f*(3*(b-c)+d-a)));
  return [point(a[0],b[0],c[0],d[0]),point(a[1],b[1],c[1],d[1])];
}

function verge(site,path,w,seed,furrow=false,plants=true) {
  const {m,cell,ground}=site,open=cell===TEX.dorm;
  const center=furrow?(open?0x988b78:0xaa9977):(open?0xafa48c:0xc9b687);
  const rim=furrow?0x735f4c:0x5a684e;
  const tr=patch(clay),flip=tr.slice().reverse();
  let prev,ink,index=0;
  for(let j=1;j<path.length;j++){
    const [u,v]=path[j-1],[x,z]=path[j];
    const l=hypot(x-u,z-v),step=m.near?(furrow?1.94:1.034):(furrow?4.72:2.79);
    const n=Math.ceil(l/step);
    for(let i=prev?1:0;i<=n;i++,index++){
      const k=seed+index;
      const [a,b]=between(path,j,i/n);
      const [x0,z0]=between(path,j,i/n-.001),[x1,z1]=between(path,j,i/n+.001);
      const t=hypot(x1-x0,z1-z0),dx=(x1-x0)/t,dz=(z1-z0)/t;
      const fade=min(1,j===1?i*l/n*.872:1,j===path.length-1?(n-i)*l/n*.645:1);
      const f=w*(.884+.187*noise(k,5)+.103*sin(seed+.753*a-.899*b))*(.64+.36*fade);
      const shift=w*(.063*sin(1.343*a+b)+.073*(noise(k,1)-.5));
      const p=(r,y)=>{
        const X=a-(f*r+shift)*dz,Z=b+(f*r+shift)*dx;
        return [X,ground(X,Z)+y,Z];
      };
      const height=fade*((furrow?.071:.076)+.018*sin(index*1.42)+.014*noise(25,k))-.046;
      const L=.143+.108*noise(k,7),R=.147+.096*noise(k+5,13);
      const row=m.near?
        [p(-.736,-.02),p(-L,height),p(R,height+.005),p(.731,-.023)]:
        [p(-.743,-.021),p(0,height),p(.731,-.025)];
      const light=.784+.127*fade+.091*cos(index*.739+seed)+.053*noise(k,3);
      const colors=[rim,tint(center,light),tint(center,light+.057*noise(seed,index)),rim];
      if(prev){
        if(m.near)for(let h=0;h<3;h++){
          const pts=[prev[h],prev[h+1],row[h+1],row[h]];
          gradient(m,cell,pts,[ink[h],ink[h+1],colors[h+1],colors[h]],index%2?tr:flip);
        }else{
          for(let h=0;h<2;h++)
            m.face(prev[h],prev[h+1],row[h+1],row[h],tint(center,.777),cell,tr);
        }
      }
      if(m.near&&plants){
        const s=index%2?1:-1;
        if(furrow||noise(k,9)>.32){
          const [U,,V]=p(s*(furrow?.327:.569),0);
          grass(site,U,V,(furrow?.28:.113)+noise(k,8)*(furrow?.15:.063),k+900,furrow&&i%3===1);
        }else if(i%3===2){
          const [U,,V]=p(s*.414,0);
          stone(site,U,V,.218,.146,.094,k,k+199);
        }
      }
      prev=row;
      ink=colors;
    }
  }
}
// Scrub partly conceals the western face on the early exterior photograph.
// Follow the slopes with an uneven lower layer, retaining the forked wood.
function thicket(site) {
  const {m,at}=site;
  const clumps=[
    [-42,-36,1.9],[-44.7,-32,1.65],[-47.1,-28,1.76],[-46.2,-26,1.83],
    [-44,-26,2.8],[-44,-23,2.41],[-42.1,-22.8,2.14],[-42.4,-20.8,1.48],
    [-40.5,-26,2.55],[-42.25,-29.4,1.84],[-39.8,-32,2.34],[-40.2,-29.1,2.32],
    [-37.6,-27.1,2.55],[-35.45,-27,2.27],[-36.65,-31,1.85],[-33.1,-29.1,2.44],
    [-40.8,-21,1.42],[-37.6,-20.97,1.76],[-39.1,-23.17,1.92],[-33.4,-21.3,1.34],
    [-29.4,-25.72,1.66],[-28.4,-27.76,1.51],[-44.6,-20.19,.91],
    [-42.36,-18.76,.86],[-40.39,-19.31,1.09],[-38.71,-18.67,1.13],[-47.1,-24.88,1.19],
  ];
  for(const [i,[x,z,r]]of clumps.entries()){
    const a=i*1.75,y=at(x,z),tone=tint(i%4?0xb7c298:0xc1cd8e,.928+.14*noise(i,17));
    const n=m.near?3:1;
    for(let j=0;j<n;j++){
      const f=a+j*2.18;
      const u=x+r*.48*cos(f),w=z+r*.48*sin(f);
      const v=at(u,w)+r*(.096+.223*noise(i,j));
      const k=m.near?.947:1.36;
      bough(site,u,v,w,r*.686*k,r*.733*k,r*(.67+.27*noise(i+83,j)),f,i*3+j,tone,false,true);
      if(!m.near)continue;
      const q=[u,v+r*.251,w];
      const p=[x,y-.19,z];
      const t=mix(p,q,.538);
      const s=[t[0]-.083,t[1]+.028,t[2]+.024];
      m.tri(p,s,q,oak);
      m.tri(p,q,[t[0]+.049,t[1],t[2]+.061],0x78563d);
      m.tri(t,s,[u-.25*sin(f),q[1]+r*.25,w+.25*cos(f)],0x845f43);
    }
  }
}

// Sparse stubble in the first few metres beside a trodden trace.
// Both kernels and stems are small enough to walk over.
function stubble(site,rows,seed) {
  const {m,ground}=site;
  if(!m.near)return;
  for(const [i,[x,z,w,d]]of rows.entries()){
    for(let j=0;j<14;j++){
      const id=seed+i*37+j,angle=2.399*j+seed;
      const t=sqrt(noise(id,2));
      const u=x+w*t*cos(angle),v=z+d*t*sin(angle);
      const y=ground(u,v),h=.107+.089*noise(id,39);
      for(let l=0;l<(j%2?1:2);l++){
        const a=angle+l*1.6,dx=.028*cos(a),dz=.028*sin(a);
        const b=u+.067*l,c=v-.092*l;
        const tip=[b+.078*sin(a),y+h,c-.115*cos(a)];
        const p=[b+dx,y-.049,c+dz],q=[b-dx,y-.048,c-dz];
        m.tri(p,q,tip,j%4===1?0x9d814a:0x86734e);
        if(j%4===0){
          const t=mix(tip,p,.49);
          m.tri(t,[t[0]-.053,t[1]+.029,t[2]+.047],[tip[0]+.093,tip[1]-.027,tip[2]+.051],0xa58c61);
        }
      }
    }
  }
}

function foundation(site) {
  const {m,x,z}=site;
  // Partly exposed stone line on the west side, then interrupted runs
  // at the two southern corners, after the survey contour plate.
  const stones=[
    [-14.11,-10.98,1.03,.61,.39,1.27],[-14.49,-9.49,1.14,.67,.376,1.43],
    [-14.67,-7.33,.947,.63,.334,1.66],[-14.71,-5.81,1.3,.76,.421,1.43],
    [-14.89,-4.4,1.17,.8,.55,1.58],[-14.98,-3.17,1.001,.84,.431,1.61],
    [-14.96,-1.214,1.08,.848,.5,1.71],[-15.04,.11,1.32,.64,.425,1.68],
    [-14.95,1.33,.864,.538,.35,1.53],[-14.81,2.45,1.09,.607,.441,1.38],
    [-14.82,4.22,.904,.836,.39,1.67],[-14.73,5.64,1.44,.699,.57,1.46],
    [-14.52,7.038,1.08,.661,.62,1.4],[-14.63,8.51,1.42,.929,.621,1.42],
    [-14.34,10.04,1.064,.913,.491,1.31],[-13.69,11.67,1.42,.836,.661,.884],
    [-12.64,12.97,1.35,.934,.69,.689],[-11.31,13.91,1.695,1.128,.74,.31],
    [-9.84,14.24,1.024,.728,.451,.09],[-8.04,14.74,1.38,.783,.411,.15],
    [5.96,14.83,1.36,.736,.394,-.058],[7.89,14.53,1.31,.843,.468,-.27],
    [9.18,14.24,1.16,.87,.43,-.29],[10.81,13.66,1.486,.932,.604,-.47],
    [12.162,12.946,1.124,.823,.535,-.514],[13.63,11.38,1.32,.855,.593,-.986],
    [14.06,9.79,1.151,.867,.53,-1.41],[14.43,8.29,1.187,.67,.38,-1.32],
    [14.67,-1.29,.84,.73,.292,1.64],[14.39,-10.16,1.09,.871,.51,1.971],
    [-14.17,15.35,1.38,.82,.382,.456],[-11.639,15.932,.963,.713,.392,.29],
    [-7.474,16.67,.954,.619,.371,-.271],[14.81,14.18,1.18,.806,.518,.89],
  ];
  for(const [i,[u,v,w,d,h,a]]of stones.entries()){
    if(!m.near&&(i<13||i>27||i%2))continue;
    stone(site,x+u,z+v,w,d,h,a,i+109);
    if(m.near&&i%3!==0) {
      const r=hypot(u,v);
      const a=x+u*(1+.76/r),b=z+v*(1+.76/r);
      stone(site,a,b,.29+noise(i)*.21,.29,.16,i*.449,i+211);
      grass(site,a+.21,b+.13,.254,i+404);
    }
  }
}
// Thopho-ri, NAHF.ku.d_0003_0030_0030_0010 figs. 29 and 31, and
// NAHF.ku.d_0003_0040_0030_0010. The stone exposures and vegetation
// follow the survey photographs. Current plant heights and paths are estimates.
// The 1936 distribution plan and the four surviving outlines describe only
// the northern Thophori group. The 1916 Great Tomb and the 1936 No. 1 are
// different sites. No. 1 and the lost southern rows are not recreated here.
export function thophori(m) {
  const site={m,cell:TEX.arch,ground:riseWest,at:riseWest};
  const great=mound(site,[-34.18,-30.76,14.85,14.85,7.9,4.32,10,-.127,.15]);
  const east=mound(site,[-.82,-24.31,10.54,10.86,3.84,2.81,20,-.44,.13]);
  const wood=mound(site,[.65,-.27,11.92,10.31,3.5,2.72,31,.38,-.27]);
  const lone=mound(site,[35.67,26.73,9.46,10.39,3.12,3.23,43,.12,-.55]);

  foundation(great);
  thicket(great);
  stubble(site,[
    [-60.02,-15.37,1.31,.77],[-57.87,-14.83,1.56,1.11],[-57.02,-17.54,.87,1.54],
    [-58.87,-17.27,1.29,.73],[-55.81,-19.63,1.15,1.24],[-57.23,-13.1,.92,.51],
    [-56.1,-13.9,2.4,.75],[-53.6,-15,2.01,.41],[-53,-16.94,1.69,.47],
    [-49.25,-15.91,1.18,1.15],[-52.39,-18.17,.59,2.15],[-50.92,-20.1,.69,1.75],
    [-48.4,-20.05,.88,1.31],[-48.8,-22.47,1.51,1.14],[-47.24,-18.96,1.31,.72],
    [-45.18,-16.71,1.57,.43],[-37.6,-16.21,2.37,.81],[-33.9,-16.06,1.73,.77],
    [-47.72,-13.59,2.82,.95],[-51.41,-13.48,.83,.32],[-54.05,-18.71,.73,1.27],
  ],1425);
  // The pre-excavation west elevation shows broadleaf scrub up to the crown.
  const bushes=[
    [-44,-39,1.2],[-41,-34,1.96],[-42,-31.8,1.55],[-46.1,-30,1.24],
    [-47.66,-26,1.32],[-45.16,-24.11,1.81],[-43,-22.3,1.59],[-41.73,-21.06,1.34],
    [-39.52,-21.74,1.68],[-38.2,-28.77,2.14],[-37.91,-31.2,2.33],[-34.33,-28.2,1.61],
    [-34.1,-32.5,1.77],[-35.93,-33.51,2.04],[-31.6,-30.01,1.91],[-29.95,-34.21,1.64],
    [-31.42,-39,1.13],[-26.1,-38.2,1.44],[-23.1,-31.9,1.26],[-24.15,-27.75,1.36],
    [-28.4,-25.16,1.63],[-29.95,-24.1,1.49],[-32.1,-21.03,1.28],[-39.55,-17.26,.91],
    [-42.53,-41.7,.971],[-36.21,-41.6,.97],[-23.9,-22.2,.881],[-33.86,-18.46,.814],
  ];
  for(const [i,[x,z,h]]of bushes.entries())if(m.near||h>1.23)shrub(great,x,z,h,i+129);
  // No. 2 was photographed in a pine wood with saplings on the mound.
  for(const [i,[x,z,h,a]]of [
    [-8.71,-2.29,6.216,2.74],[-6.14,4.186,5.398,2.2],[-3.44,-5.6,6.81,2.14],
    [-.37,1.02,4.172,.573],[3.51,3.992,5.391,.65],[6.51,-2.14,5.887,-1.1],
    [8.999,.775,5.946,.33],[1.68,-7.31,6.41,2.14],[-4.72,.19,5.93,1.71],
  ].entries())pine(wood,x,z,h,a,290+i);
  for(const [i,[x,z,h]]of [[-6.3,-23.1,1.22],[6.17,-29.83,1.246],[3.59,-30.71,1.42],
    [-4.39,-27.86,1.38],[-3.54,-17.72,.947],[-2.2,-16.68,.926],[1.9,-23.1,.697]].entries())
    shrub(east,x,z,h,365+i);
  for(const [i,[x,z,h]]of [[-8,2.8,1.06],[-2.78,5.41,.831],[6.9,5,1.06],[4,-3.64,1.176],
    [5.28,-4.77,.958]].entries())shrub(wood,x,z,h,422+i);
  for(const [i,[x,z,h]]of [[32,20,1.16],[34.2,20.5,1.26],[39,29,1.37],[39.8,31,1.05],
    [41.93,27.49,.99]].entries())shrub(lone,x,z,h,525+i);
  cover(great,128,.486);
  cover(wood,91,.362);
  cover(east,105,.392);
  cover(lone,83,.375);

  // Dirt clearings stop short of both edges of OSM w309756637.
  verge(site,[[-26,4.2],[-26,-3],[-19,-6],[-16,-16],[-15.7,-31],[-17,-46],[-21,-52]],1.26,16);
  verge(site,[[-19,-6],[-33,-8],[-46,-10],[-53,-16],[-56,-28],[-55,-42],[-48,-52]],.912,109);
  verge(site,[[21,4.8],[19,-13],[20,-28],[17,-40],[8,-46],[-8,-49],[-21,-52]],.835,211);
  verge(site,[[21,17.1],[19,23],[20,32],[26,40],[33,42],[47,40]],.812,541);
  for(let i=0;i<6;i++){
    const s=i*1.61;
    verge(site,[[-59.8-s*.721,-40],[-59.5-s*.721,-34],[-59.2-s*.721,-20]],.471,623+i,true,i%2===0);
    verge(site,[[24+s,-34],[24.72+s,-19],[24.2+s,-3]],.568,789+i,true,i%2===1);
  }
  for(let i=0;i<4;i++)verge(site,[[10+i*1.73,29],[12+i*1.73,39],[13+i*1.73,49]],.582,947+i,true);
}

// Honam-ri, NAHF.ku.d_0003_0040_0030_0030 and UNESCO nomination
// 1091, plan 5. Field margins and walking traces are estimates.
// South of Sasin, the excavators described a separate open plain group.
// Modern outlines give seven surviving positions. The old numbers cannot
// be assigned to every footprint, so these are presented as a group.
export function honamField(m) {
  const site={m,cell:TEX.dorm,ground:riseEast,at:riseEast};
  const group=[
    [-20.66,-60.41,10.03,10.11,4.0,2.26,61,-.24,.32],
    [12.14,-30.16,5.625,4.308,1.42,2.09,65,.48,.46],
    [21.28,-19.52,4.952,4.68,1.947,2.235,68,-.29,-.09],
    [-18.66,-18.63,6.621,7.204,2.36,2.167,72,-.41,-.15],
    [.29,-.22,7.156,6.923,2.87,2.261,76,.075,-.61],
    [18.88,4.05,5.494,5.799,2.08,2.146,81,-.33,.213],
    [-9.73,31.36,13.435,13.736,4.26,3.88,91,.61,.472],
  ].map(data=>mound(site,data));
  for(const [i,q] of group.entries())cover(q,[118,54,57,77,93,68,156][i],.37+(i%3)*.031);
  for(const [i,[j,x,z,h]]of [
    [0,-23.8,-65.9,1.01],[0,-25.6,-65.1,.9],[0,-15.1,-56.8,.78],
    [2,21.93,-22.6,.841],[2,20.63,-22.7,.733],[3,-22,-20.1,1.17],
    [3,-21.8,-18.4,.87],[4,1.98,-4.24,1.157],[4,3.46,-4.1,.86],
    [5,22.42,4.67,.986],[6,-18.7,29.1,1.21],[6,-17,28.47,1.23],
    [6,-14.5,37.8,.961],[6,-16,38,.77],[6,-4.05,21.14,.916],
    [6,-3.21,20.1,.812],[6,-1.29,22.1,.769],[6,-5.71,31.1,.73],
  ].entries())shrub(group[j],x,z,h,710+i);
  stubble(site,[
    [15.74,-4.64,1.43,.71],[13.15,-3.38,1.5,.67],[11.29,-7.4,.93,1.44],
    [9.72,-1.43,.71,.92],[8.53,-3.51,.57,1.31],[9.61,-5.99,.68,.51],
    [16.45,-1.25,1.35,.76],[12.19,-.86,1.31,.62],[19.81,-2.48,1.38,.63],
    [-12.7,-14.3,.65,2.17],[-11.85,-12.36,2.11,.64],[-9.65,-12.62,.97,2.32],
    [-9.31,-8.67,.71,1.64],[-7.31,-7,.43,1.32],[-5.41,-7.87,1.02,.92],
    [-4.36,-10.22,.68,.47],[-4.18,-5.68,.87,1.24],[-1.37,-7.21,1.37,1.25],
    [3.41,-7.55,1.24,.71],[6.56,-3.12,1.43,1.3],[7.15,1.45,.9,1.97],
    [12.46,2.33,1.56,2.84],[-9.56,1.93,.86,.51],[-13.49,-.23,1.09,1.06],
    [-17.61,-9.47,1.35,.75],[5.71,-26.81,.67,2.2],[16.1,-22.66,1.12,1.33],
    [17.11,-14.22,1.79,.82],[12.37,-25.33,1.68,1.92],[-11.74,15.98,2.96,1.45],
    [4.76,29.65,1.02,2.21],[-22.2,20.67,1.92,.91],[-29.43,-56.7,1.76,1.19],
  ],2879);
  // Loose fieldstones, without opening the slab chambers photographed in 1936.
  for(const [i,[x,z,w,d,h,a]]of [
    [9.76,-26.29,.77,.46,.223,.13],[10.52,-25.77,.603,.337,.15,1.3],
    [11.74,-25.86,.641,.39,.212,-.16],[15.86,-27.2,.434,.367,.147,-.3],
    [-22.81,-12.31,.862,.496,.176,.473],[-21.84,-11.94,.462,.413,.165,.67],
    [-19.93,-11.63,.65,.446,.158,-.38],[-4.47,5.34,.726,.461,.217,-.65],
    [-3.62,5.74,.433,.36,.18,.41],[-2.71,6.21,.538,.322,.192,.12],
    [2.74,20.26,.665,.461,.233,.72],[3.32,21.61,.86,.54,.242,1.31],
    [3.78,22.68,.572,.362,.189,.7],[-21.68,39.9,.755,.425,.236,-.731],
  ].entries())if(m.near)stone(site,x,z,w,d,h,a,520+i);

  verge(site,[[5,-86],[0,-59],[-7,-42],[-4,-32],[-5,-18],[-7,-9],[-12,2],[-23,4],[-29,12],[-32,27],[-31,42],[-21,53]],1.164,310);
  verge(site,[[-7,-9],[5,-10],[10,-3],[10,8],[15,19],[23,19],[31,24],[36,34],[42,48]],1.232,552);
  verge(site,[[-23,4],[-16,9],[-8,12],[2,12],[10,8]],.933,805);
  verge(site,[[-7,-42],[5,-45],[19,-42],[28,-33],[31,-20],[32,-1],[34,13],[31,24]],.817,853);
  verge(site,[[-7,-42],[-19,-39],[-31,-43],[-38,-55],[-35,-73],[-22,-81]],.809,931);
  for(let i=0;i<7;i++){
    const t=i*1.68;
    verge(site,[[13+t,-82],[12.2+t,-69],[12+t,-56]],.699,1011+i,true,i%2===0);
    verge(site,[[-42+t,-34],[-41.3+t,-16],[-41+t,-1]],.748,1111+i,true,i%2===0);
    verge(site,[[38+t,-13],[37.7+t,-3],[37+t,18]],.573,1223+i,true);
  }
  for(let j=0;j<6;j++){
    const t=j*1.53;
    verge(site,[[20+t,34],[19.72+t,41],[19+t,55]],.698,1350+j,true);
    verge(site,[[-43+t,17],[-43.5+t,29],[-44+t,39]],.707,1401+j,true,j%2===1);
  }
}
