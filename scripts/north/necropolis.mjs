// Nae-ri and the two mural tombs at Hwasang-ri. This is the outside of
// the buried architecture. Excavation cuts and open passages are omitted.
import { PI, TAU, TEX, tint, mix, turn } from './model-kit.mjs';

const { sin,cos,abs,floor,ceil,hypot,min,max,pow,exp }=Math;
const row=(n,f)=>Array.from({length:n},(_,i)=>f(i));
function sample(k,i=0) {
  const n=sin(42.351*k+i*68.272+.31)*23357.286;
  return n-floor(n);
}
const clamp=t=>max(0,min(t,1));
const blend=(a,b,u)=>{
  const t=clamp(u);
  const c=j=>Math.round(((a>>j)&255)*(1-t)+((b>>j)&255)*t);
  return c(16)<<16|c(8)<<8|c(0);
};

const turf=[4,4,146,146], track=[161,4,89,100], rock=[4,161,89,89];
const bark=[200,161,50,89], leaves=[103,161,88,89], buds=[161,114,89,36];
const uv=([x,y,w,h],u,v)=>[(x+w*u-2.304)/251.392,1-(y+h*v-2.304)/251.392];
const quad=tile=>[uv(tile,0,1),uv(tile,1,1),uv(tile,1,0),uv(tile,0,0)];

const plane=tile=>[uv(tile,0,1),uv(tile,1,1),uv(tile,.5,.06)];
const shadedQuad=(site,points,cs,tex)=>{
  for(const index of [0,1,3,1,2,3])site.m.vertex(points[index],cs[index],site.cell,tex[index]);
};

function surface(degrees,x0,z0,heights) {
  const a=degrees*PI/180;
  return (x,z)=>{
    const [u,v]=turn(x,z,a);
    const i=floor((x0+u)*.1),j=floor((z0+v)*.1);
    const s=(x0+u)*.1-i,t=(z0+v)*.1-j;
    const p=heights[j],q=heights[j+1];
    return .1*(s+t<1
      ? p[i]*(1-s-t)+p[i+1]*s+q[i]*t
      : q[i+1]*(s+t-1)+p[i+1]*(1-t)+q[i]*(1-s));
  };
}

// Signed decimetres from the game terrain. Neither the height field nor
// the farm roads are flattened. Use the same 10 m triangle diagonals.
const naeriLand=surface(-29, 58.96306, 54.82125, [
  [220,200,180,160,136,113,90,67,52,37,22,7,-2],
  [190,172,155,137,116,95,73,52,38,25,11,-3,-11],
  [160,145,130,115,95,76,56,37,25,12,0,-13,-20],
  [130,117,105,92,75,57,40,22,11,0,-12,-23,-29],
  [105,93,82,71,55,39,23,7,-3,-12,-22,-32,-36],
  [80,70,60,50,35,21,6,-8,-16,-24,-32,-40,-44],
  [55,46,37,28,15,3,-10,-23,-30,-36,-43,-49,-51],
  [30,22,15,7,-4,-15,-27,-38,-43,-48,-53,-58,-58],
  [15,8,0,-7,-16,-26,-36,-45,-50,-54,-58,-62,-61],
  [0,-7,-14,-20,-29,-37,-45,-53,-56,-59,-62,-65,-64],
  [-15,-21,-28,-34,-41,-47,-54,-60,-63,-65,-67,-69,-66],
  [-29,-35,-42,-48,-53,-58,-63,-68,-69,-70,-72,-73,-69],
]);

const kamsinLand=surface(18.6, 52.30467, 97.40044, [
  [-45,-22,-10,2,13,25,17,8,0,-8,-25],
  [-38,-16,-5,7,18,29,19,9,-1,-11,-30],
  [-34,-12,-1,10,21,32,21,11,1,-10,-29],
  [-29,-8,2,13,23,34,23,13,2,-8,-28],
  [-24,-5,6,16,26,37,26,15,4,-7,-28],
  [-20,-1,9,19,29,39,28,17,5,-6,-27],
  [-22,-5,5,14,23,33,22,12,1,-10,-30],
  [-23,-8,0,9,18,27,17,7,-3,-13,-33],
  [-25,-12,-4,4,12,20,11,2,-8,-17,-37],
  [-27,-16,-8,-1,7,14,5,-3,-12,-21,-40],
  [-42,-32,-25,-17,-10,-2,-9,-16,-23,-30,-47],
  [-57,-48,-41,-33,-26,-18,-23,-28,-33,-38,-55],
  [-72,-65,-57,-50,-42,-35,-38,-41,-44,-47,-62],
  [-87,-81,-73,-66,-58,-51,-52,-53,-55,-56,-70],
  [-103,-97,-89,-82,-74,-66,-66,-65,-65,-65,-77],
  [-119,-113,-105,-97,-89,-81,-79,-77,-75,-73,-83],
]);

const songchongLand=surface(18.6, 64.29502, 42.91366, [
  [-8,9,16,23,31,38,28,19,10,0,-17,-34],
  [-13,4,11,18,25,32,24,17,9,2,-15,-32],
  [-18,-1,6,12,19,25,20,14,8,3,-14,-30],
  [-23,-6,0,7,13,19,15,12,8,4,-12,-28],
  [-21,-5,-1,3,7,10,5,0,-5,-10,-24,-38],
  [-19,-3,-2,-1,0,2,-5,-11,-17,-23,-36,-48],
  [-17,-2,-3,-5,-6,-7,-15,-22,-30,-37,-48,-58],
  [-15,-1,-5,-8,-12,-16,-25,-33,-42,-51,-60,-68],
  [-10,3,-3,-8,-13,-18,-30,-41,-52,-63,-72,-80],
  [-6,7,0,-7,-14,-21,-35,-48,-62,-76,-83,-91],
  [-2,10,2,-7,-15,-23,-40,-56,-72,-88,-95,-102],
  [3,14,4,-6,-16,-26,-45,-63,-82,-101,-107,-113],
  [6,17,6,-4,-14,-25,-44,-63,-83,-102,-110,-118],
  [8,19,8,-2,-13,-23,-43,-63,-83,-103,-113,-123],
]);

const naeriLines={
  road:[[-8.1,34.2],[-6.46,30.2],[-6.07,26.8],[-6.57,23.2],[-5.8,17]],
  left:[[-5.8,17],[-10.4,15.03],[-13.4,13.29],[-15.2,10.8],[-17.1,6.43],[-17.65,1.38],
    [-17.46,-4.05],[-15.25,-8.85],[-11,-12]],
  right:[[-5.8,17],[-1.03,15.44],[4.87,14.32],[9.67,13.85],[13.84,11.6],[16.36,8.12],
    [17.8,2.4],[17.5,-2.7],[16.2,-6.76],[14.65,-10.87],[9.7,-11.8]],
  back:[[-11,-12],[-5.65,-13.27],[0.4,-13.8],[5.25,-13.1],[9.7,-11.8]],
};

const kamsinLines={
  bank:[[-19.78,32.2],[-13.7,28.36],[-8.62,23.9],[-5.53,20.64],[-4.55,17.4]],
  left:[[-4.55,17.4],[-8.54,13.42],[-10.82,10.18],[-12.6,5.1],[-13.1,0.3],[-12.22,-5.52],
    [-9.9,-9.63],[-8.3,-11.4],[-5.6,-13.66]],
  right:[[-4.55,17.4],[1.03,15.63],[6.3,13.45],[10.3,9.71],[13,3.2],[12.9,-2.73],
    [10.39,-7.85],[7.71,-10.44],[5,-12],[-0.07,-13.82],[-5.6,-13.66]],
  ridge:[[-5.6,-13.66],[-10.4,-17.43],[-12.31,-21.17],[-16.47,-26.59],[-17.26,-32.35],[-17.55,-41.7],
    [-19.2,-48.96],[-21.7,-54.8],[-23.32,-61.26],[-22.81,-68],[-23.44,-74.62],[-25.12,-79.07],
    [-26,-84]],
};

const songchongLines={
  ridge:[[-26,79],[-27.23,72.9],[-28.1,66.3],[-27.62,59.3],[-25.59,53.11],[-24.34,45.77],
    [-23.43,37.18],[-21.74,31.79],[-18.18,26.99],[-14.42,22.7],[-11.41,17.99],[-9.4,13.78]],
  cross:[[-28.5,17.87],[-22.68,16.73],[-16.3,15.11],[-9.4,13.78],[-3.9,12.38],[1.72,11.42],
    [7.22,11.41],[12.27,12.65],[17.31,14.73],[22.83,18.55],[27.36,22.26]],
  left:[[-3.9,12.38],[-7.42,8.13],[-8.8,2.1],[-9.17,-2.66],[-8.7,-6.7],[-4.31,-8.83],
    [0.2,-8.86]],
  right:[[7.22,11.41],[7.81,6.86],[9.1,1.58],[8.04,-3.49],[5.43,-6.88],[0.2,-8.86]],
};

// The square shoulders at Nae-ri, rounder Kamsin profile and short crest
// of the Star Tomb are kept at both distances. Outer courses meet the
// sloping ground. The crown does not inherit its full tilt.
const sections=[
  [[1.068,-.17],[1.012,.009],[.941,.061],[.857,.162],[.776,.274],
   [.694,.389],[.612,.521],[.521,.654],[.424,.793],[.318,.895],
   [.213,.962],[.136,.99],[.064,.997]],
  [[1.095,-.16],[1.029,.007],[.953,.057],[.85,.134],[.769,.228],
   [.672,.362],[.569,.504],[.466,.643],[.373,.769],[.28,.866],
   [.186,.941],[.114,.98],[.061,.994]],
  [[1.104,-.17],[1.034,.011],[.956,.064],[.872,.143],[.756,.275],
   [.651,.421],[.549,.558],[.46,.688],[.367,.806],[.269,.894],
   [.18,.952],[.128,.981],[.071,.994]],
];
const cosineRadius=(a,n)=>pow(pow(abs(cos(a)),n)+pow(abs(sin(a)),n),-1/n);

function bank(site,rx,rz,h,n,dx,dz,foot,side,crown) {
  const {m,land,id,cell}=site,base=land(0,0);
  const size=m.near?[48,44,40][id]:[20,18,16][id];
  const ring=(i,s,ratio)=>{
    const a=TAU*i/size;
    const breakUp=1+.012*cos(5*a+id)+.008*sin(7*a+3*id)-.014*sin(3*a-id);
    const q=s*cosineRadius(a,n)*breakUp;
    const x=rx*cos(a)*q+dx*(1-s),z=rz*sin(a)*q+dz*(1-s);
    const y=land(x,z);
    let rise=ratio<0?ratio:(base+h-y)*ratio;
    rise+=sin(min(1,s)*PI)*(.072*sin(a*4+id)+.054*cos(8*a-2*s)+.029*sin(13*a+2*id));
    // The upper bank is uneven in the 1936 account. Keep the scar shallow
    // and covered. It does not expose a roof or an excavation shaft.
    if(!id)rise-=.274*exp(-.46*(x-1.17)**2-.83*(z+1.31)**2);
    return [x,y+rise,z];
  };
  const rings=sections[id].filter((_,j)=>m.near||[0,1,3,5,7,9,11].includes(j))
    .map(([s,r])=>row(size,i=>ring(i,s,r)));
  const peak=[dx,base+h,dz];
  const hue=([x,y,z])=>{
    const f=clamp((y-land(x,z))/h);
    const sunny=.5+.25*sin(.9*x+.27*z)+.15*cos(.68*z-.58*x)+.1*sin(2.2*x-z+id);
    const c=f<.25?blend(foot,side,f*4):blend(side,crown,(f-.25)/.75);
    return tint(c,.862+.193*sunny+.029*sin(x*3+z*1.65));
  };
  const grid=[],tex=quad(turf);
  m.turf(()=>{
    for(let i=0;i<size;i++){
      const j=(i+1)%size;
      for(let t=1;t<rings.length;t++){
        const a=rings[t-1],b=rings[t];
        const p=[a[j],a[i],b[i],b[j]];
        shadedQuad(site,p,p.map(hue),t%2?tex:[tex[2],tex[3],tex[0],tex[1]]);
        grid.push([p[0],p[1],p[3]],[p[1],p[2],p[3]]);
      }
      const a=rings.at(-1),p=[peak,a[j],a[i]];
      grid.push(p);
      for(const v of p){
        const u=.5+(v[0]-dx)/(.34*rx),w=.5+(v[2]-dz)/(.34*rz);
        m.vertex(v,hue(v),cell,uv(turf,u,w));
      }
    }
  });
  m.block(row(20,i=>{
    const a=i*TAU/20,r=.998*cosineRadius(a,n);
    return [rx*cos(a)*r,rz*sin(a)*r];
  }),base+h);
  // Shrubs and grass on the crest sample the actual triangles. Their feet
  // stay planted as the number of sections changes.
  function above(x,z) {
    const floor=land(x,z);
    if(abs(x)>rx*1.12||abs(z)>rz*1.12)return floor;
    for(const [a,b,c]of grid){
      const u=x-a[0],v=z-a[2],p=b[0]-a[0],q=b[2]-a[2],r=c[0]-a[0],s=c[2]-a[2];
      const t=p*s-q*r,beta=(u*s-v*r)/t,gamma=(v*p-u*q)/t;
      if(beta>=-.00001&&gamma>=-.00001&&beta+gamma<1.00001)
        return max(floor,a[1]+beta*(b[1]-a[1])+gamma*(c[1]-a[1]));
    }
    return floor;
  }
  return {...site,rx,rz,above};
}

function along(site,x,z) {
  let d=Infinity;
  for(const line of Object.values(site.lines))for(let j=1;j<line.length;j++){
    const [a,b]=line[j-1],u=line[j][0]-a,v=line[j][1]-b;
    const t=clamp(((x-a)*u+(z-b)*v)/(u*u+v*v));
    d=min(d,hypot(x-a-u*t,z-b-v*t));
  }
  return d;
}

// A trampled edge through the field. Each short section follows the 10 m
// terrain triangles, with fragments of turf breaking through at the sides.
function trace(site,line,width,seed,spine=false) {
  const {m,land}=site;
  const gap=m.near?(spine?1.32:.84):2.71;
  const spineColor=spine?0x92985d:site.id===2?0xaa9667:0xb1a67a;
  const path=[];
  for(let i=1;i<line.length;i++){
    const a=line[i-1],b=line[i],u=b[0]-a[0],v=b[1]-a[1],L=hypot(u,v);
    const n=ceil(L/gap);
    for(let j=0;j<n;j++){
      const [x,z]=mix(a,b,j/n),drift=sin(j*PI/n)*(.086*sin(seed+j+i*2)+.032*sin(4*i+j));
      path.push([x-v*drift/L,z+u*drift/L]);
    }
  }
  path.push(line.at(-1));
  const tex=quad(track);
  const patches=path.map(([x,z],i)=>{
    const [a,b]=path[max(0,i-1)],[c,d]=path[min(i+1,path.length-1)];
    const r=hypot(c-a,d-b),nx=(b-d)/r,nz=(c-a)/r;
    const end=i===0||i===path.length-1;
    const w=width*(.342+.198*sample(seed,i))*(end?.62:1);
    if(m.near){
      for(const side of [-1,1]){
        const q=seed+i*3+side,k=side*(w+.21+.77*sample(q,3));
        const u=x+k*nx,v=z+k*nz;
        if(sample(q)>.18)tuft(site,u,v,.062+sample(q,6)*.055,q,side>0);
        if(sample(q,2)>.81)chip(site,u+.05,v-.1,.111+.108*sample(q,4),.102,.076,q);
      }
    }
    const point=(u,t)=>[x+nx*u,land(x+nx*u,z+nz*u)+t,z+nz*u];
    const tone=.88+.166*sample(seed,i+3);
    const level=(end?-.014:m.near?.068:.077)+.014*sin(i*2+seed);
    const row=[point(-w*(1.29+.51*sample(seed,i+2)),-.035),point(-w*.74,level-.008),
      point(w*.71,level),point(w*(1.28+.61*sample(seed,i+1)),-.036)];
    const mid=tint(blend(spineColor,0x879657,.214+.23*sin(i*.781+seed)),tone);
    return [row,[0x949465,mid,tint(mid,.965),0x989b69]];
  });
  m.turf(()=>{
    for(let i=1;i<patches.length;i++){
      const [a,c]=patches[i-1],[b,d]=patches[i];
      for(const j of m.near?[0,1,2]:[1]){
        const p=[a[j],a[j+1],b[j+1],b[j]];
        shadedQuad(site,p,[c[j],c[j+1],d[j+1],d[j]],tex);
      }
    }
  });
}

// Exposed fragments vary from crop-row clods to the weathered stones
// among the uneven grasses. No continuous retaining wall is presumed.
function chip(site,x,z,w,d,h,k) {
  const {m,cell,above}=site,a=k*2.087,n=m.near&&w>.28?7:5;
  const y=above(x,z);
  const ring=(f,e)=>row(n,j=>{
    const t=TAU*j/n,scale=f*(.83+.24*sample(k,j+4));
    const [u,v]=turn(w*scale*cos(t)*.5,d*scale*sin(t)*.5,a);
    return [x+u,y+h*e+.134*h*(sample(k,j)-.5),z+v];
  });
  const base=ring(1.17,-.56),top=ring(.87,.756);
  const ct=blend(0x8b8272,0xc0b29d,sample(k)),tex=quad(rock);
  const p=[x+w*.055,y+h,z-d*.069];
  for(let i=0;i<n;i++){
    const j=(i+1)%n;
    m.face(base[j],base[i],top[i],top[j],tint(ct,.79+.135*sample(k,i)),cell,tex);
    m.tri(top[j],top[i],p,tint(ct,.971+.082*sample(k,2*i)),cell,plane(rock));
  }
}

function tuft(site,x,z,h,k,dry=false) {
  const {m,cell,above}=site,base=above(x,z);
  const n=h>.3?5:3;
  const raw=dry?0xd3bc79:site.id===0?0x94a964:site.id===1?0x9ab154:0xa6ae51;
  const c=tint(raw,.836+.225*sample(k+4));
  const tex=plane(dry&&site.id!==1?buds:leaves);
  m.foliage(()=>{
    for(let i=0;i<n;i++){
      const a=k*.714+i*2.474,u=cos(a),v=sin(a),r=max(.027,h*(.097+.061*sample(k,i)));
      const w=h*(.53+.26*sample(k,i+1));
      const X=x+u*w*.35,Z=z+v*w*.35;
      const A=[X-r*v,base-.034,Z+r*u],B=[X+r*v,base-.034,Z-r*u];
      const Y=base+h*(.74+.33*sample(k,8+i));
      const C=[x+u*w+h*.145,Y,z+v*w];
      m.tri(A,B,C,tint(c,1-.054*i),cell,tex);
      if(h>.24&&i%2===0){
        const bend=[X+u*w*.44,Y-h*.27,Z+v*w*.44];
        const tip=[C[0]+u*h*.44,Y-.077*h,C[2]+v*h*.43];
        m.tri([bend[0]-v*r*.7,bend[1],bend[2]+u*r*.7],
          [bend[0]+v*r*.7,bend[1],bend[2]-u*r*.7],tip,tint(c,1.09),cell,tex);
      }
    }
  });
}

function roughGrass(site,count,seed) {
  const {m,rx,rz,id,above}=site;
  if(!m.near)return;
  const tex=quad(turf),height=[.483,.291,.37][id];
  for(let j=0;j<count;j++){
    const k=seed+j,a=j*2.397+seed;
    const r=pow(sample(k,3),.385)*1.259;
    const x=rx*r*cos(a),z=rz*r*sin(a);
    if(r>.87&&along(site,x,z)<1.36)continue;
    const h=height*(.58+.63*sample(k,5));
    const dry=sample(k,6)>(id===2?.44:.69);
    tuft(site,x,z,h,k,dry);
    if(j%3===0&&r>.64)tuft(site,x+.278,z+.091,h*.78,k*2+3,!dry);
    if(j%4===1&&r>.73){
      // Slightly raised sod with broken edges lets the soil colour show
      // between grass stems, even after the leaves drop.
      const u=.22+sample(k,2)*.414,v=u*(.46+.38*sample(k+1));
      const hue=dry?0x9d905c:0x829349;
      const corners=[[-u,.62*v],[u,v],[u*.873,-.68*v],[-.75*u,-v]];
      const p=corners.map(([a,b],i)=>{
        const [A,B]=turn(a,b,k*.95);
        return [x+A,above(x+A,z+B)+(i===0||i===2?.029:-.023),z+B];
      });
      m.turf(()=>m.face(...p,hue,site.cell,tex));
    }
  }
}

function fieldRows(site,lines,seed) {
  const {m,land,cell}=site;
  const tile=quad(track);
  for(const [index,[x,z,angle,n,L,step]]of lines.entries()){
    const at=(u,v,h)=>{
      const [a,b]=turn(u,v,angle);
      return [x+a,land(x+a,z+b)+h,z+b];
    };
    for(let j=0;j<n;j++){
      const k=index*500+j*19+seed,lo=sample(k,5)*1.67,hi=L-sample(k)*2.34;
      const nstep=ceil((hi-lo)/(m.near?.83:1.95));
      let prior=null;
      for(let i=0;i<=nstep;i++){
        const f=i/nstep,u=lo+f*(hi-lo),v=step*j+.149*sin(u*.72+index)+.23*sin(u*.29)+.089*sin(u*1.2+k);
        const edge=clamp(min(f,1-f)*nstep*.7);
        const w=(.21+sample(i+k,3)*.193)*(.41+.59*edge);
        const ridge=at(u,v,-.014+edge*(.092+.063*sample(i+k,4)));
        const current=[at(u,v-w,-.029),ridge,at(u,v+w,-.036)];
        if(m.near&&i%2===0&&along(site,ridge[0],ridge[2])>1.63){
          tuft(site,ridge[0],ridge[2],.185+.137*sample(k+2,i),i+k,true);
        }
        if(prior){
          const col=site.id===0?0xa19069:site.id===2?0x906749:0xa08966;
          const c=tint(col,.91+.136*sample(k+1,i));
          m.turf(()=>{
            for(let b=0;b<2;b++)
              m.face(prior[b],prior[b+1],current[b+1],current[b],b?tint(c,.87):c,cell,tile);
          });
        }
        prior=current;
      }
    }
  }
}

// A lower band of cut grass, grit and scattered weeds. The faint soil
// patches fade into the farm plots instead of adding a paved perimeter.
function fallow(site,ox,oz,rx,rz,seed) {
  const {m,land,id}=site;
  const rate=m.near?1.361:.603;
  const col=ceil(rx*rate),rows=ceil(rz*rate);
  const plant=[0x7f9652,0x83924c,0x8a894c][id];
  const earth=[0xab915c,0x9d8457,0x9d744b][id];
  const tex=quad(turf);
  const make=(i,j)=>{
    const k=seed+i+103*j;
    const x=ox+rx*(2*(i+.42*(sample(k)-.5))/col-1);
    const z=oz+rz*(2*(j+.42*(sample(k,4)-.5))/rows-1);
    const dist=hypot((x-ox)/rx,(z-oz)/rz);
    const fade=clamp((.976-dist)*4.69+.35*(sample(k,6)-.55));
    const level=-.057+fade*(.094+.017*sample(k,7));
    const close=along(site,x,z);
    const y=land(x,z)+level;
    const bare=.432+.195*sin(.253*x+.577*z)+.219*cos(1.64*x-z)+.261*(sample(k,3)-.53);
    const c=blend(plant,earth,bare);
    const tinting=blend(tint(c,.906+.231*sample(k,8)),0xa3b478,1-fade);
    if(m.near&&fade>.29&&close>1.65&&sample(k,11)>.316){
      const h=(.173+sample(k,5)*.211)*(id===1?.75:1);
      const dry=sample(k,9)<.375;
      tuft(site,x,z,h,k,dry);
      if(sample(k+2)>.58)tuft(site,x+.27,z+.18,h*.725,k*3,!dry);
    }
    return [[x,y,z],tinting,fade];
  };
  let prior;
  for(let j=0;j<=rows;j++){
    const next=row(col+1,i=>make(i,j));
    if(j)for(let i=0;i<col;i++){
      const patch=[prior[i],next[i],next[i+1],prior[i+1]];
      if(patch.every(q=>!q[2]))continue;
      m.turf(()=>shadedQuad(site,patch.map(p=>p[0]),patch.map(p=>p[1]),tex));
    }
    prior=next;
  }
}

// Trunks and lower branches are tapered solids. A coarse rig keeps their
// silhouette in winter, including the low spreading forks of the orchard.
function limb(site,p,q,r,t,col,sides=4,cap=false) {
  const {m,cell}=site;
  const a=q[0]-p[0],b=q[1]-p[1],c=q[2]-p[2],L=hypot(a,b,c),d=hypot(a,c);
  const u=d>1e-4?c/d:1,v=d>1e-4?-a/d:0;
  const section=(point,R)=>row(sides,j=>{
    const k=(j+.17)*TAU/sides,s=sin(k)*R,h=cos(k)*R;
    return [point[0]+u*h+b*v*s/L,point[1]+(c*u-a*v)*s/L,point[2]+v*h-b*u*s/L];
  });
  const low=section(p,r),high=section(q,t),tex=quad(bark);
  for(let i=0;i<sides;i++){
    const j=(i+1)%sides;
    m.face(low[i],low[j],high[j],high[i],tint(col,.81+.185*sin(.87+i*1.81)),cell,tex);
  }
  if(cap)for(let j=1;j<sides-1;j++)
    m.tri(high[0],high[j],high[j+1],0xb59a7c,cell,plane(rock));
}

function trunkFoot(site,x,z,y,r,h) {
  const {m}=site;
  m.block(row(7,i=>[x+r*cos(i*TAU/7),z+r*sin(i*TAU/7)]),y+h);
}

function crown(site,p,w,d,h,a,key,c,evergreen=false) {
  const {m,cell}=site;
  const n=m.near?(evergreen?7:6):5;
  const pos=(u,y,v)=>{
    const [x,z]=turn(u,v,a);
    return [p[0]+x,p[1]+y,p[2]+z];
  };
  const nodes=row(n,i=>{
    const t=TAU*i/n,r=.875+.226*sample(i,key);
    return pos(w*cos(t)*r,h*(sample(key,i)*.31-.18),d*sin(t)*r);
  });
  const tip=pos(w*.11,h*.485,-d*.145),low=pos(-w*.218,-h*.417,d*.04);
  const tex=plane(leaves);
  const draw=()=>{
    for(let i=0;i<n;i++){
      const j=(i+1)%n,color=tint(c,.91+.225*sample(key+7,i));
      m.tri(nodes[j],nodes[i],tip,color,cell,tex);
      m.tri(nodes[i],nodes[j],low,tint(color,.669),cell,tex);
      if(!m.near)continue;
      const t=i*TAU/n,reach=1.21+.173*sample(key+4,i);
      const end=pos(reach*w*cos(t),h*(sample(key+10,i)*.73-.31),reach*d*sin(t));
      m.tri(mix(nodes[i],tip,.56),mix(nodes[i],nodes[j],.56),end,
        tint(color,.81+.25*sample(key+2,i)),cell,tex);
      if(evergreen&&i%2===0){
        const b=pos(w*cos(t)*.95,h*.49,d*sin(t)*.95);
        m.tri(mix(nodes[i],tip,.25),mix(nodes[j],tip,.41),b,tint(color,1.13),cell,tex);
      }
    }
  };
  if(evergreen)draw();else m.foliage(draw);
}

function redPine(site,x,z,h,a,key) {
  const {m,above}=site;
  const y=above(x,z),r=.023*h,wood=0x976548;
  const trunk=f=>{
    const w=h*f*(.115+.046*sin(f*PI*1.6));
    return [x+w*cos(a),y+f*h,z+w*sin(a)+.021*h*sin(f*6.28)];
  };
  const base=[x,y-.37,z],lower=trunk(.34),upper=trunk(.68),tip=trunk(.923);
  trunkFoot(site,x+.132*cos(a),z+.132*sin(a),y,r+.164,h*.85);
  if(m.near){
    limb(site,base,lower,r*1.26,r*.77,0x77503d,7);
    limb(site,lower,upper,r*.84,r*.575,wood,6);
    limb(site,upper,tip,r*.611,r*.282,0xae7754,5);
    for(let j=0;j<4;j++){
      const t=key*1.65+j*1.51,u=x+cos(t)*r*3.92,v=z+sin(t)*r*3.92;
      limb(site,[x,y+.16,z],[u,above(u,v)-.065,v],r*.683,.041,0x795642,4);
    }
  }else{
    limb(site,base,upper,r*1.08,r*.62,wood,4);
    limb(site,upper,tip,r*.63,r*.3,wood,3);
  }
  // Wide lower branches, broken stubs and short leaders beyond the last
  // whorl keep the view through the grove open below shoulder level.
  for(let j=0;j<9;j++){
    if(!m.near&&j%2)continue;
    const f=.406+j*.058,t=key*1.37+j*2.376;
    const p=j<5
      ?m.near?mix(lower,upper,(f-.34)/.34):mix(base,upper,f/.68)
      :mix(upper,tip,(f-.68)/.243);
    const span=h*(.246-.012*j)*(.78+.39*sample(key,4*j));
    const u=cos(t)*span,v=sin(t)*span;
    const q=[p[0]+u*.583,p[1]+h*(j%3===2?.038:-.021),p[2]+v*.583];
    const e=[p[0]+u,p[1]+h*(.046+.047*sample(key,j)),p[2]+v];
    if(m.near){
      limb(site,p,q,r*.441,.04,wood,4);
      limb(site,q,e,.044,.03,0x80543b,3);
      const branch=[q[0]+u*.28-v*.294,q[1]+.356,q[2]+v*.24+u*.305];
      limb(site,mix(q,p,.12),branch,.045,.031,wood,3);
      crown(site,branch,span*.4,span*.331,h*.092,t-.63,key+j,0x446336,true);
      if(j%3===0)limb(site,[p[0],p[1]-.24,p[2]],
        [p[0]-u*.2,p[1]-.49,p[2]-v*.2],.051,.032,wood,4,true);
    }else limb(site,p,e,.064,.035,wood,3);
    const w=m.near?.109:.165;
    crown(site,e,h*w,h*w*.78,h*w*.672,t,key+j*3,j%2?0x385c34:0x426d3e,true);
  }
  crown(site,tip,h*.143,h*.117,h*.139,a,key+65,0x547340,true);
}

function brush(site,x,z,h,key,fall=false) {
  const {m,above}=site,y=above(x,z);
  const col=fall?0xb2a457:site.id===0?0x668438:0x719345;
  if(!m.near){crown(site,[x,y+h*.391,z],h*.54,h*.45,h*.995,key,key,col);return;}
  for(let i=0;i<4;i++){
    const a=key*1.044+i*2.33,u=h*.35*cos(a),v=h*.35*sin(a);
    const head=[x+u,y+h*(.45+.282*sample(key,i)),z+v];
    limb(site,[x+u*.166,y-.095,z+v*.166],head,.043,.029,0x80603a,3);
    crown(site,head,h*.326,h*.25,h*.54,a,key+i,tint(col,.947+.12*sample(key,i)));
  }
}

// Each open blossom has five cupped petals. Low detail keeps the bright
// terminal bud on each of the three main forks.
function flowers(site,p,a,k) {
  const {m,cell}=site;
  const size=.094+.041*sample(k,8);
  const t=a+.74*sin(k),s=sin(t),c=cos(t);
  const b=.145+.991*sample(k,3),h=sin(b),r=cos(b);
  const pos=(u,v,w)=>[
    p[0]+size*(-u*s-v*h*c+w*r*c),
    p[1]+size*(v*r+w*h),
    p[2]+size*(u*c-v*h*s+w*r*s),
  ];
  const tex=plane(buds);
  m.foliage(()=>{
    const close=m.near&&p[2]>14;
    const n=m.near?5:3;
    const dot=[];
    for(let j=0;j<n;j++){
      const phase=j*TAU/n+k,u=cos(phase),v=sin(phase),g=sample(k,j);
      const w=.446+.076*g;
      const edge=(x,y,z)=>pos(u*x-v*y,v*x+u*y,z);
      const A=edge(.631,-w,.189),B=edge(.621,w,.217);
      const tip=edge(1.213+.137*g,0,.638+.209*g);
      const colour=j%2===1?0xffbacf:0xffe1ee;
      if(!m.near){
        m.tri(p,edge(1.21,-.89,.286),edge(.81,.86,.531),colour,cell,tex);
      }else if(close){
        const left=edge(.86,-.469,.361),right=edge(.877,.439,.43);
        m.tri(p,A,B,0xef8db7,cell,tex);
        m.tri(A,left,B,colour,cell,tex);
        m.tri(left,right,B,tint(colour,.993),cell,tex);
        m.tri(left,tip,right,0xffcedf,cell,tex);
        dot.push(edge(.312,0,.13));
      }else{
        m.tri(p,A,B,0xe68bb0,cell,tex);
        m.tri(A,tip,B,colour,cell,tex);
      }
    }
    if(close){
      const centre=pos(0,0,.498);
      for(let j=0;j<n;j++)m.tri(dot[j],dot[(j+1)%n],centre,0xffda86,cell,plane(rock));
    }
  });
}

function orchardTree(site,x,z,h,a,key) {
  const {m,above}=site;
  const y=above(x,z),c=0x664d40,r=h*.0497;
  const pos=(u,v,b)=>[x+h*(u*cos(a)-b*sin(a)),y+h*v,z+h*(u*sin(a)+b*cos(a))];
  const root=pos(0,-.08,0),fork=pos(.089,.255,-.016),neck=pos(.039,.506,.041);
  trunkFoot(site,x+.09*cos(a),z+.09*sin(a),y,r+.086,h*.75);
  limb(site,root,fork,r*1.29,r*.893,c,m.near?7:4);
  limb(site,fork,neck,r*.971,r*.576,0x77624e,m.near?5:3,true);
  for(let j=0;j<(m.near?4:3);j++){
    const theta=j*1.78+key*.488+.31*sample(key,j);
    const u=cos(theta),v=sin(theta);
    const g=sample(key,j+4);
    const q=pos(.079+u*(.29+.11*g),.343+j*.088+.092*g,v*(.44-.11*g));
    const p=j<2?fork:mix(fork,neck,.66);
    const knee=pos(.079+u*.183+v*.054,.341+j*.061+.036*g,v*.181-u*.044);
    if(m.near){
      limb(site,p,knee,r*.74,r*.545,c,4);
      limb(site,knee,q,r*.56,r*.423,c,4);
    }else limb(site,p,q,r*.668,r*.423,c,3);
    const brow=pos(.064+u*.543-v*.106,.57+j*.066+.099*g,v*.533+u*.117);
    limb(site,q,brow,r*.459,.033,0x725444,3,true);
    if(!m.near){
      crown(site,brow,h*.204,h*.193,h*.213,theta+j,key+j,j===1?0x9ead6e:0xcf9b9c);
      flowers(site,brow,a+j,key+j);
      continue;
    }
    const twin=pos(.095+u*.516+v*.205,.675+j*.039,v*.467-u*.216);
    const spur=mix(knee,q,.517);
    limb(site,spur,twin,r*.448,.031,0x846243,3,true);
    if(j%2===0)limb(site,q,pos(.078+u*.423,.557+j*.082,v*.383),.041,.034,0x6f523d,4,true);
    for(let l=0;l<2;l++){
      const b=l?twin:brow;
      const e=[b[0]+h*.131*cos(theta+a+l),b[1]+h*(.081+.076*sample(key+j,l)),b[2]+h*.114*sin(theta+a+l)];
      limb(site,b,e,.034,.029,0x91634d,3);
      const t=theta+a+l*1.9;
      crown(site,mix(b,e,.316),h*.094,h*.073,h*.093,t,key+j+l,l?0x91ac51:0x7e963e);
      flowers(site,e,t,key+6*j+l);
      if(j%2===0||l){
        const bud=[b[0]+h*.074*sin(t),b[1]+h*.08,b[2]-h*.086*cos(t)];
        limb(site,mix(b,l?spur:q,.235),bud,.038,.028,c,3);
        flowers(site,bud,t+.73,key+9*j+4);
      }
    }
  }
}

function sapling(site,x,z,h,k,bare=false) {
  const {m,above}=site,y=above(x,z);
  const a=k*2.112;
  const base=[x,y-.14,z],mid=[x+.104*cos(a),y+.44*h,z+.14*sin(a)];
  const high=[x+.18*cos(a+1.58),y+h*.92,z+.195*sin(a+1.54)];
  const wood=bare?0x694a40:0x88704e;
  if(bare||h>1.79)trunkFoot(site,x,z,y,.144,h);
  limb(site,base,mid,bare?.099:.063,.045,wood,m.near?5:3);
  limb(site,mid,high,.048,.031,wood,3,true);
  for(let j=0;j<(m.near?4:2);j++){
    const q=a+j*2.36,u=cos(q),v=sin(q);
    const reach=h*(bare?.348:.178)*(1-.073*j);
    const branch=[mid[0]+reach*u,y+(.501+.09*j)*h,mid[2]+reach*v];
    const end=[branch[0]+.28*reach*(u-v),branch[1]+h*.133,branch[2]+.28*reach*(u+v)];
    const p=mix(mid,high,.137*j);
    if(m.near||bare){
      limb(site,p,branch,.042,.033,wood,3);
      limb(site,branch,end,.037,.029,wood,3,true);
      if(bare)limb(site,mix(p,branch,.75),[branch[0]+reach*v*.4,branch[1]+h*.147,branch[2]-reach*u*.4],.038,.029,wood,3);
    }
    if(!bare)crown(site,end,h*.191,h*.126,h*.376,q,k+j,j%2?0x778e49:0x658042);
  }
  if(!bare)crown(site,high,h*.138,h*.122,h*.308,a,k,0x83994d);
}

// A narrow, slightly leaning pale stone in the colour photograph. Its
// surface has no legible lettering in the source.
function standingStone(site) {
  const {m,land,cell}=site;
  const x=3.24,z=7.19,y=land(x,z);
  const ring=(h,b,d)=>row(8,i=>{
    const [u,v]=turn([b,.78*b,-.72*b,-b,-b,-.76*b,.76*b,b][i],
      [.74*d,d,d,.71*d,-.73*d,-d,-d,-.73*d][i],.29);
    return [x+u+.098*h,y+h,z+v-.054*h];
  });
  const A=ring(-.17,.123,.099),B=ring(1.042,.119,.094);
  const C=ring(1.086,.093,.071);
  for(let j=0;j<8;j++){
    const t=(j+1)%8;
    m.face(A[t],A[j],B[j],B[t],tint(0xf4e7d2,.976+.041*sin(j)),cell,quad(rock));
    m.face(B[t],B[j],C[j],C[t],0xe5ddd0,cell,quad(rock));
    m.tri(C[t],C[j],[x+.106,y+1.094,z-.059],0xf7f1e4,cell,plane(rock));
  }
  m.rect(x+.061,z-.031,.346,.287,y+1.09);
  if(m.near)for(const [i,[a,b,w,d,h]]of [
    [-.26,.099,.271,.174,.144],[.165,.148,.247,.166,.117],[.14,-.146,.174,.181,.101],
  ].entries())chip(site,x+a,z+b,w,d,h,90+i);
}

function fieldEdge(site,patches,seed) {
  const {m,above}=site;
  if(!m.near)return;
  for(const [index,[x,z,w,d,h,amount]]of patches.entries()){
    for(let j=0;j<amount;j++){
      const k=seed+index*127+j;
      const a=x+w*(sample(k,2)-.5),b=z+d*(sample(k,4)-.5);
      if(along(site,a,b)<1.68)continue;
      const t=h*(.61+.62*sample(k,8));
      tuft(site,a,b,t,k,j%3===0);
      if(j%6===1)chip(site,a+.13,b+.029,.131+.23*sample(k+2),.161,.117,k);
      if(j%3===1){
        const v=above(a,b),angle=k*1.16;
        // A broken seed stem with two stiff side leaves.
        const root=[a,v-.043,b],tip=[a+.24*t,v+t*1.17,b-.3*t];
        m.foliage(()=>{
          m.tri(root,[a+.062,v-.04,b+.023],tip,0xb6ab68,site.cell,plane(leaves));
          for(const side of [-1,1]){
            const u=angle+side*.516;
            const start=mix(root,tip,.36),q=mix(root,tip,.66);
            const end=[q[0]+side*t*.51*cos(u),q[1]+t*.19,q[2]+side*t*.51*sin(u)];
            m.tri(start,q,end,side===1?0x9eaa50:0x869752,site.cell,plane(leaves));
          }
        });
      }
    }
  }
}

// Sparse bundles among the harvested rows, below the pine bank at Nae-ri.
// Seasonal vertices remove the entire cut crop in bare-ground weather.
function sheaf(site,x,z,h,a) {
  const {m,cell,land}=site;
  const n=m.near?9:5,y=land(x,z),q=quad(buds);
  const section=(r,t)=>row(n,i=>{
    const b=i*TAU/n+a,u=x+h*r*cos(b),v=z+h*r*sin(b);
    return [u+.093*t,land(u,v)*(1-t)+y*t+h*t-.064,v-.071*t];
  });
  const p=section(.544,0),neck=section(.151,.75),tuft=section(.213,1);
  m.foliage(()=>{
    for(let j=0;j<n;j++){
      const k=(j+1)%n;
      m.face(p[k],p[j],neck[j],neck[k],j%2?0xd1ae6c:0xb79654,cell,q);
      m.face(neck[k],neck[j],tuft[j],tuft[k],0xd5be7d,cell,q);
      m.tri(tuft[k],tuft[j],[x+.093,y+h,z-.071],0xb5a36b,cell,plane(buds));
    }
  });
}

function trails(site,spans,seed) {
  for(const [i,[name,line]]of Object.entries(site.lines).entries()) {
    trace(site,line,spans[i],seed+i*71,name==='ridge'||name==='back');
  }
}

function roughStone(site,points,seed) {
  for(const [j,[x,z,w,d,h]]of points.entries())
    if(site.m.near||w>.81)chip(site,x,z,w,d,h,j+seed);
}

// One mapped tumulus northwest of the Thopho-ri group. The dimensions
// and pine silhouettes draw on the survey of Nae-ri, without assigning
// an excavation number to the surviving footprint.
export function naeri(m) {
  const base={m,id:0,cell:TEX.screen,land:naeriLand,lines:naeriLines};
  const site=bank(base,12.04,10.18,4.46,3.82,-.87,-.54,0x858155,0x799049,0x839c59);
  fallow(site,-.65,16.5,22.7,13.9,5592);
  trails(site,[1.17,.92,.88,.61],33);
  roughGrass(site,292,384);
  for(const [j,[x,z,h,a]]of [
    [-10.76,5.68,7.86,-.36],[-8.87,-3.21,6.31,3.16],[-4.72,.41,4.73,1.67],
    [.66,-2.14,4.12,.84],[6.83,-3.82,5.48,1.02],[9.52,5.26,6.88,3.61],
    [13.29,.61,5.68,-1.84],[-23.62,-1.33,8.15,-.73],[20.69,-7.3,6.28,-.33],
  ].entries())redPine(site,x,z,h,a,161+j);
  for(const [j,[x,z,h]]of [
    [-7.2,8.46,.936],[-4.22,4.62,1.13],[-4.84,2.39,1.22],[-6.21,2.31,.924],
    [-3.1,.46,1.063],[-1.39,2.05,.96],[.39,1.29,.849],[1.87,2.98,1.085],
    [2.38,1.46,.81],[4.1,2.89,.877],[5.873,4.86,.846],[7.33,.12,.82],
    [-8.51,7.28,1.18],[-7.1,4.13,.77],[-6.29,5.76,1.04],[-8.73,4.64,.886],
    [-3.21,1.28,.74],[-2.8,3.37,.68],[.2,7.61,.956],[.8,6.73,.74],
    [2.77,4.68,1.12],[4.71,4.29,.96],[5.08,2.21,.97],[9.94,2.31,1.31],
    [9.28,7.01,1.19],[11.37,6.59,1.41],[13.23,3.35,.92],[12.64,-3.56,.94],
    [8.18,-7.5,1.268],[4.77,-6.37,1.04],[-4.5,-6.71,1.136],[-9.73,-5.81,.93],
    [-11.9,-2,1.27],[-13.7,3.16,1.04],[-20.26,.41,1.78],[23.2,-3.66,1.512],
  ].entries())brush(site,x,z,h,1000+j,j%5===1);
  roughStone(site,[
    [-11.48,7.39,.94,.514,.296],[-11.18,7.79,.431,.44,.217],
    [-10.39,8.21,.533,.321,.196],[11.73,4.71,.92,.58,.312],
    [12.16,4.09,.68,.36,.26],[10.67,7.98,.79,.54,.234],
    [3.38,-9.64,.52,.31,.172],[3.78,-9.68,.7,.47,.269],
    [-15.09,-1.3,.62,.36,.165],[-4.28,9.67,.521,.315,.154],
  ],490);
  fieldEdge(site,[
    [-11.48,9.4,5,3.4,.398,61],[9.61,9.52,5.33,2.46,.441,55],
    [14.36,1.4,3.1,12.2,.397,71],[-14.41,1.26,2.91,11.78,.485,72],
    [-3.94,-10.26,12.3,2.3,.33,46],[6.3,-9.59,8.06,3.93,.367,57],
    [2.12,10.57,11.63,2.77,.315,62],[-7.2,31.04,5.23,6.75,.37,36],
    [-6.98,13.24,9.08,3.31,.37,72],[-12.78,18.56,9.8,3.42,.341,68],
  ],2026);
  fieldRows(site,[
    [-31.64,20.17,-.089,6,19.885,1.04],[-28.71,29.11,-.186,4,16.85,1.117],
    [.83,21.32,-.095,5,24.47,1.05],[8.37,26.91,-.11,3,19.77,1.14],
  ],2119);
  for(const [x,z,h]of [[-17.68,20.65,.737],[-21.1,20.4,.57],[-26.85,24.24,.63],
    [6.11,23,.81],[13.814,20.966,.786],[22.83,26.78,.609]])
    sheaf(site,x,z,h,x*.37);
}

// The views of the southern Hwasang-ri mound show a low, branching orchard
// with pale pink flowers. The spoil heap and flag in the old excavation
// photograph are deliberately absent from the present exterior.
export function kamsin(m) {
  const base={m,id:1,cell:TEX.ryomyong,land:kamsinLand,lines:kamsinLines};
  const site=bank(base,8.64,9.28,3.9,2.64,-.31,.22,0x8a7948,0x799143,0x99a658);
  fallow(site,-1.76,15.5,21.82,16.84,7731);
  trails(site,[.916,.847,.804,.757],173);
  roughGrass(site,242,593);
  for(const [j,[x,z,h,a]]of [
    [-13.43,16.64,2.57,-.42],[-10.13,19.13,2.002,2.72],[-.72,20.28,2.032,.21],
    [4.96,19.31,2.201,-.72],[10.48,17.02,2.01,-2.26],[15.22,14.36,2.347,.13],
    [-7.54,9.07,2.07,.77],[3.71,10.86,1.833,-.62],[7.66,8.43,1.898,.24],
    [9.12,3.56,1.973,.92],[-14.7,-7.46,2.068,1.4],[16.35,1.62,2.24,.41],
    [-19.18,5.31,2.09,.99],[-20.81,12.42,2.26,1.9],[.86,27.94,2.32,1.2],
  ].entries())orchardTree(site,x,z,h,a,380+j);
  for(const [j,[x,z,h]]of [
    [-8.46,-3.72,.886],[7.2,4.29,.68],[8.62,1.48,.94],[-10.36,3.29,.827],
    [-9.71,4.18,.71],[2.68,-10.26,.74],[7.6,-6.2,.629],[-2.3,9.47,.48],
    [-13.12,-16.99,1.313],[-18.92,-28.01,.94],[-14.47,-32.86,.88],[-20.12,-40.4,.73],
    [-18.73,-52.56,1.07],[-26.02,-62.8,.89],[-20.61,-66.04,.728],
  ].entries())brush(site,x,z,h,812+j,j%3===1);
  roughStone(site,[
    [-8.74,-1.94,.681,.37,.209],[-8.89,-2.24,.411,.357,.171],[6.58,6.659,.48,.43,.196],
    [-16.31,16.72,.47,.33,.199],[.76,9.52,.494,.231,.14],[-18.2,-26.83,.43,.22,.225],
    [-14.8,-32.15,.653,.466,.186],[-21.12,-48.27,.73,.53,.284],[-20.86,-48.8,.521,.36,.219],
    [-26.41,-60.224,.521,.33,.174],[-26.7,-60.681,.419,.26,.213],
  ],1688);
  fieldEdge(site,[
    [-1.16,10.19,10,2.93,.34,56],[-9.49,.43,3.17,13.91,.41,56],[8.1,2.33,3.84,10,.417,49],
    [2,-9.08,9.8,2.2,.419,31],[-12.25,19.75,7,3.4,.286,39],[6.2,18.9,11.6,3.48,.269,55],
    [12.62,12.4,3.48,3.9,.24,19],[-16,-29.34,8.2,11.13,.329,41],
    [-7.82,18.12,6.96,4.16,.289,61],[-.22,18.62,7.86,3.53,.244,54],
    [-20.47,-48.45,6.06,12.67,.302,38],[-22.21,-70.21,7.1,17.31,.289,42],
  ],2751);
  fieldRows(site,[
    [-19.68,12.4,-.91,3,8.84,1.04],[2.34,22.41,-.314,4,17.73,.826],
    [15.88,11.52,.185,4,9.374,.947],[-25.22,17.86,-.47,3,8.763,1.063],
  ],4291);
}

// North of the pass. The horizontal trail follows the bend below the
// northern group in the measured plan. No detached wall paintings.
export function songchong(m) {
  const base={m,id:2,cell:TEX.rim,land:songchongLand,lines:songchongLines};
  const site=bank(base,5.712,6.34,2.9,2.245,.188,-.18,0x917c4d,0x9f9259,0xb4a56a);
  fallow(site,.13,11.5,21.46,14.13,4911);
  trails(site,[.821,1.286,.716,.682],413);
  roughGrass(site,164,916);
  standingStone(site);
  for(const [j,[x,z,h,dry]]of [
    [-6.1,4.89,1.98,true],[11.3,7.83,1.44],[13.54,8.73,1.32],
    [15.95,10.17,1.59],[18.63,11.67,1.79],[20.64,13.65,1.59],
    [-12.66,-1.17,1.18],[-17.63,-3.97,1.25],[-15.12,-2.69,1.24],
    [6.68,16.54,1.07],[8.75,17.83,.938],[-18.51,31.74,1.48],
  ].entries())sapling(site,x,z,h,291+j,dry);
  for(const [j,[x,z,h]]of [
    [-6.28,2.63,.695],[-4.53,6.28,.582],[-2.43,7.53,.54],[1.26,7.69,.68],
    [4.43,8.38,.51],[5.67,7.87,.67],[6.11,2.79,.763],[7.54,.88,.591],
    [-12.41,4.71,.83],[-11,4.27,.91],[8.82,-7.21,.73],[6.74,-8.8,.798],
    [-11.81,21.83,.832],[-26.72,43.17,1.18],[-21.91,46.12,.917],[-24.95,61.48,.79],
  ].entries())brush(site,x,z,h,512+j,j%4===3);
  roughStone(site,[
    [-10.81,5.27,1.036,.652,.683],[-10.286,5.786,.49,.427,.256],[-10.1,6.12,.31,.269,.161],
    [6.04,-1.93,.67,.418,.247],[5.87,-2.31,.47,.341,.155],[1.127,-6.51,.56,.399,.237],
    [1.74,-6.22,.33,.57,.246],[-3.76,6.39,.47,.233,.218],[-24.68,36.12,.43,.237,.173],
    [-25.2,59.12,.62,.44,.31],[-24.83,59.6,.49,.335,.194],
  ],3191);
  fieldEdge(site,[
    [-4.43,5.73,4.13,2.8,.36,48],[2.44,6.94,6.43,2.82,.377,41],[6.35,-.74,2.54,5.93,.324,37],
    [-4.3,-5.53,6.93,3.12,.339,38],[-10.39,5.67,3.21,3.48,.41,33],
    [13.71,8.36,9.48,2.17,.32,36],[-16.44,14.41,8.63,3.42,.468,54],
    [-4.42,15.53,7.23,2.67,.33,32],[2.77,15.39,9.15,2.38,.328,57],
    [-18.25,24.5,6.45,10.5,.38,36],[-26.147,42.49,7.83,10.8,.346,45],
    [-26.04,64.52,8.81,15.6,.38,41],
  ],270);
  fieldRows(site,[
    [-26.21,5.51,.34,4,13.57,.911],[10.92,3.84,.33,3,10.395,.828],
    [-5.74,16.97,.312,4,20.27,.873],[.74,23.35,.399,3,12.836,.833],
  ],6117);
}
