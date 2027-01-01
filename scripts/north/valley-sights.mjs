// Sangwon valley, Mt Myohyang. Both falls follow waterway 590967362.
// The Academy records drops of 67 m and 19 m at Chonsin. The lower
// slide at Kumgang is 32 m long. Its vertical drop is an estimate.
// Field photos constrain the visible rock and the bridge. Trail layouts
// and the details of the pavilion are interpretations.
import { TEX, TAU, PI, sin, cos, min, max, abs, hypot, mix, tint } from './model-kit.mjs';

const cell=TEX.clock, sides=[-1,1];
const list=(n,f)=>Array.from({length:n},(_,i)=>f(i));
const clamp=x=>min(1,max(0,x));
const lerp=(a,b,t)=>a+(b-a)*t;
const noise=k=>sin(413.1*sin(k*14.127+2.11)+k*7.3);
const up=([x,y,z],d)=>[x,y+d,z];
const shift=([x,y,z],u,h,v)=>[x+u,y+h,z+v];
const uv=(x,y)=>[(x/256-.009)/.982,1-(y/256-.009)/.982];
const patch=(x,y,w,h)=>[uv(x,y+h),uv(x+w,y+h),uv(x+w,y),uv(x,y)];
const granite=patch(138,4,114,111), wet=patch(197,190,54,61);
const gravel=patch(4,216,124,35), pond=patch(197,123,54,60);
const graniteMoss=patch(4,4,125,74), leaves=patch(4,86,62,51);
const wood=patch(74,86,55,51), lotus=patch(4,145,124,26);
const rosette=patch(4,178,32,30), tile=patch(44,178,84,30);
const jet=[cell,139,123,50,129];
const face=(m,a,b,c,d,tone,p=granite)=>m.face(a,b,c,d,tone,cell,p);
const tri=(m,a,b,c,tone,p=granite)=>m.tri(a,b,c,tone,cell,p);

// Each row describes the centre, half width and surface. Rapids and pools
// use static patches. Only a full triangle in the falls samples the jet.
const high=[
  [4.4,98.42,-139,2.41,0],[4.76,97.42,-131.26,2.22,0],[4.28,96.88,-120.65,1.97,0],
  [3.57,96.33,-111,1.71,0],[3.68,96.2,-107.249,1.646,1],[3.88,95.72,-104.735,1.576,1],
  [3.808,94.2,-102.12,1.685,1],[3.568,91.15,-100.38,1.903,1],[3.224,85.4,-98.902,2.369,1],
  [2.896,79.4,-97.383,2.558,1],[2.504,74.26,-95.362,2.191,1],[2.224,70.31,-91.872,2.141,1],
  [2.128,69.2,-88.795,2.072,1],[1.992,68.92,-85.939,1.854,1],[1.344,67.04,-82.771,1.497,1],
  [0.264,62.83,-79.603,1.388,1],[-0.389,55.26,-76.274,2.27,1],[-1.501,49.17,-72.633,2.697,1],
  [-3.008,46.01,-67.877,2.449,1],[-4.569,43.59,-62.526,2.032,1],[-5.561,42.76,-57.086,1.834,1],
  [-6.385,41.08,-53.123,1.497,1],[-7.189,38.08,-49.814,1.447,1],[-7.839,32.27,-46.103,2.062,1],
  [-8.442,29.2,-42.835,2.865,2],[-5.427,29.2,-40.404,2.072,2],[-3.484,29.2,-37.974,1.894,2],
  [-0.871,29.2,-35.544,1.309,2],[1.28,29.2,-33.113,1.17,2],[4.264,29.2,-30.72,1.804,1],
  [4.136,28.97,-26.8,2.389,1],[3.616,28.28,-23.308,2.647,1],[3.008,26.42,-21.203,1.953,1],
  [2.656,23.23,-19.965,1.467,1],[2.36,18.53,-19.471,1.616,1],[2.136,15.14,-18.745,1.814,1],
  [1.688,13.65,-17.46,2.181,1],[1.008,13.1,-16.007,2.508,1],[0.488,11.82,-12.627,2.032,1],
  [0.168,10.2,-9.88,2.399,1],[-0.81,10.16,-7.21,3.46,2],[-1.48,10.14,-4.22,4.38,2],
  [-1.99,10.13,-1.09,4.98,2],[-2.36,10.1,2.48,4.62,2],[-2.91,10.08,5.47,3.92,2],
  [-3.02,10.06,7.46,3.63,2],[-3.45,9.77,9.31,2.96,0],[-3.65,9.58,11.36,2.73,0],
  [-4.36,9.17,13.74,2.27,0],[-5.14,8.83,16.02,2.19,0],[-5.73,8.22,18.67,2.79,0],
  [-6.52,7.91,23.38,3.17,0],[-6.69,7.84,26.72,3.62,0],[-6.53,7.74,29.97,3.31,0],
  [-5.28,7.38,31.85,2.76,0],[-4.26,6.53,33.44,2.13,0],[-2.94,5.48,36.35,2.28,0],
  [-1.38,4.92,39.63,2.57,0],[0.29,4.36,43.47,2.53,0],[2.84,3.82,49.83,2.14,0],
  [4.62,2.48,53.91,1.91,0],[5.42,1.49,57.24,2.66,0],[8.17,0.978,60.62,2.34,0],
  [11.82,0.817,65.83,2.23,0],[18.07,0.637,71.76,1.94,0],[23.98,0.546,78.02,2.17,0],
  [29.06,0.487,83.25,1.94,0],[32.77,0.411,88.73,1.56,0],[35.28,0.368,93.58,1.17,0],
  [35.58,0.311,96.44,0.87,0]
];
const highDistant=[0,2,4,6,10,13,17,20,23,24,27,29,31,33,36,39,42,44,48,52,55,59,61,65,69];

const low=[
  [-6.17,20.77,-40.27,2.14,0],[-2.93,19.51,-34.15,1.71,0],[0.61,18.17,-28.48,1.68,0],
  [2.79,17.99,-24.02,1.69,0],[2.8,17.95,-21.85,1.49,0],[2.25,17.89,-18.679,1.82,0],
  [2.22,17.82,-17.722,1.99,0],[1.95,17.6,-16.738,1.625,1],[1.49,17.52,-15.522,1.354,1],
  [1.06,17.26,-14.769,1.139,1],[0.512,16.64,-14.162,0.9,1],[0.014,15.49,-13.39,0.886,1],
  [-0.28,13.79,-12.386,1.065,1],[-0.85,12.31,-11.045,1.37,1],[-1.322,11.66,-10.003,1.46,1],
  [-1.701,10.28,-8.923,1.38,1],[-1.947,9.18,-7.553,1.58,1],[-1.85,8.59,-6.134,1.96,2],
  [-1.26,8.57,-5.189,1.84,2],[-0.58,8.56,-4.523,1.58,2],[0.21,8.48,-3.819,1.12,1],
  [1.067,8.13,-3.317,0.677,1],[1.284,7.38,-2.69,0.674,1],[1.298,6.01,-1.851,0.7,1],
  [1.183,4.56,-0.587,0.85,1],[0.891,3.41,0.996,1.13,1],[0.53,2.62,2.665,1.45,1],
  [0.39,1.63,3.543,1.36,1],[0.22,0.51,4.353,1.65,1],[0.13,0.0,5.762,2.14,1],
  [-0.17,-0.01,7.692,3.27,2],[-0.19,-0.015,10.094,4.27,2],[-0.42,-0.02,12.967,5.08,2],
  [-0.72,-0.028,16.45,5.32,2],[-0.61,-0.035,19.072,5.15,2],[-0.72,-0.047,21.865,4.44,2],
  [-0.57,-0.053,24.877,3.78,2],[-0.39,-0.14,26.97,2.94,0],[0.03,-0.348,28.34,2.14,0],
  [0.79,-0.619,30.81,2.65,0],[1.05,-0.807,32.61,2.27,0],[1.21,-1.36,35.01,1.9,0],
  [0.73,-1.469,37.77,1.73,0],[0.28,-1.62,41.15,2.48,0],[0.45,-2.34,44.75,2.38,0],
  [0.82,-3.13,49.64,2.17,0],[0.58,-4.87,54.71,1.87,0],[-2.95,-6.45,60.45,2.32,0]
];
const lowDistant=[0,3,5,7,10,14,17,19,22,25,29,32,34,37,40,44,47];

// Fractures in the granite have a sloping crown, a shoulder and a darker
// face below. Large pieces retain the bevels at the water's edge.
function ledge(m,p,rx,rz,h,k,c=0xb5ab96,fixed=false) {
  if(!m.near&&rx<1.39)return;
  const n=m.near?(rx>3.5?9:7):5;
  const ring=list(n,i=>{
    const a=TAU*(i+.12*noise(k+i))/n+.31*k;
    const r=.932+.119*noise(i+4*k)+.074*sin(2*a+k);
    return [cos(a)*r,sin(a)*r];
  });
  const at=(i,u,v)=>{
    const [a,b]=ring[i];
    const rough=.061*noise(k+5*i+13*u);
    const x=(u+rough)*a+.156*v*noise(k);
    const z=(u+rough)*b+.177*v*noise(k+2);
    const t=v+(.082+.217*noise(5*k))*a+(.078+.278*noise(2*k))*b+.091*noise(7*i+3*k);
    return shift(p,rx*x,h*t,rz*z);
  };
  const top=shift(p,.14*rx,h,.18*rz),cap=.608+.156*noise(k);
  for(let i=0;i<n;i++){
    const j=(i+1)%n;
    const a=at(i,cap,.86),b=at(j,cap,.86),d=at(i,1.09,-.96),e=at(j,1.09,-.96);
    const color=tint(c,.853+.123*noise(k*8+i));
    tri(m,b,a,top,tint(c,1.025+.034*noise(i)),k%3?granite:graniteMoss);
    if(!m.near){face(m,d,e,b,a,color);continue;}
    const u=at(i,.948,.238),v=at(j,.948,.238);
    face(m,d,e,v,u,tint(color,.882),k%4===1?wet:granite);
    face(m,u,v,b,a,color,k%6===5?graniteMoss:granite);
  }
  if(fixed)m.rect(p[0],p[2],1.72*rx,1.69*rz,p[1]+h);
}

const pineBark=0x725443;
const boughs=[0x63804d,0x567852,0x5a814f,0x778e51,0x51795e];
const maple=[0x648345,0x597a39,0x657b48,0x8a9345,0x647b3e,0x4a6e39,0x67814e,0x878745];
// Mountain pines carry clusters of flattened sprays. Leave gaps between
// the fans, split their tips and turn the undersides toward the valley.
function pinePad(m,p,w,h,c,k,rich) {
  const n=rich?13:8,phase=.77*k;
  const rim=list(n,i=>{
    const a=phase+TAU*(i+.186*noise(i+k*6))/n;
    const r=w*((i%2?.869:1.116)+.161*noise(i*3+k));
    return shift(p,cos(a)*r,h*(.289*noise(i+k)-.07),sin(a)*r);
  });
  const top=shift(p,w*.16*noise(k+4),h*.62,w*.16*noise(k));
  const base=shift(p,-w*.243,-h*.511,w*.128);
  for(let i=0;i<n;i++){
    const a=rim[i],b=rim[(i+1)%n],t=tint(c,1+.113*noise(k*2+i));
    tri(m,a,b,top,t,leaves);
    tri(m,b,a,base,tint(t,.89),leaves);
    if(!rich&&i%4||rich&&i%2)continue;
    const along=(f,r,y)=>up(mix(p,mix(a,b,f),r),h*y);
    const e=along(.366,1.436,.086+.083*noise(k*3+i)),v=along(.815,1.264,-.08);
    const q=mix(a,top,.488),u=mix(b,top,.33);
    const light=tint(t,1.14);
    tri(m,q,e,u,light,leaves);
    tri(m,e,v,u,t,leaves);
    tri(m,b,v,e,tint(t,.934),leaves);
    if(rich){
      const end=along(.23,1.19,-.45);
      tri(m,a,end,v,t,leaves);
      tri(m,v,end,mix(base,b,.62),light,leaves);
    }
  }
}

// Short branches break up the skyline of deciduous trees even after the
// last leaves have fallen. The slopes here are too steep for level roots.
function bareCrown(m,base,top,h,k){
  for(let i=0;i<5;i++){
    const a=2.43*i+k,w=h*(.118+.046*noise(i+k));
    const x=w*cos(a),z=w*sin(a);
    const p=mix(base,top,.561+.099*i),q=shift(p,x,.13*h,z);
    const t=shift(q,x*.786,.111*h,z*.876);
    m.beam(p,q,.0134*h,0x685241,3);
    m.beam(q,t,.0072*h,0x806c56,3);
    m.beam(q,shift(q,x*.47+z*.62,.134*h,z*.47-x*.62),.006*h,0x755c4c,3);
  }
}

function frond(m,p,w,h,c,k,n) {
  const ring=list(n,i=>{
    const a=TAU*i/n+.48*k+.241*noise(k+3*i);
    const r=w*(1+.226*noise(k+i*2));
    return shift(p,r*cos(a),h*(.326*noise(i+k)-.17),r*sin(a));
  });
  const top=shift(p,w*.147*noise(k),h*(m.near?.689:.92),w*.261*noise(k+2));
  const base=shift(p,-w*.161,-h*.583,w*.109);
  for(let i=0;i<n;i++){
    const a=ring[i],b=ring[(i+1)%n];
    const rim=tint(c,1+.171*noise(k*3+i));
    tri(m,a,b,top,rim,leaves);
    if(!m.near)continue;
    tri(m,b,a,base,tint(rim,.714),leaves);
    if(n===7&&i%2===0){
      const d=mix(a,mix(p,b,.873),.379);
      const q=mix(top,a,.452),r=mix(top,b,.532);
      const tip=shift(mix(p,d,1.44),.05*w,h*(.23+.332*noise(k+8*i)),.08*w);
      tri(m,q,r,tip,tint(rim,1.197),leaves);
      tri(m,r,tip,mix(a,b,.642),tint(c,.941),leaves);
    }
  }
}

// Leaning conifers, with a distinct bare trunk below the first branch.
// Only deciduous canopies go into the winter visibility range.
function tree(m,p,h,k,pine=true,lean=0,rich=false,solid=false) {
  const [x,y,z]=p;
  const bark=pine?pineBark:0x534335;
  const color=pine?boughs[k%boughs.length]:maple[k%maple.length];
  const trunk=t=>shift(p,lean*t+.043*h*sin(t*4+k)*t,h*t,h*.06*sin(t*3+k*.3)*t);
  if(!m.near){
    const leaves=()=>frond(m,trunk(.604),h*(pine?.24:.35),h*.405,color,k,5);
    m.beam(up(trunk(-.14),-6.38),trunk(.72),h*.049,bark,3);
    if(pine)leaves();else m.foliage(leaves);
    return;
  }
  const n=rich?4:2;
  let a=up(p,-h*.19);
  for(let i=1;i<=n;i++){
    const b=trunk(.91*i/n);
    m.beam(a,b,h*(.049-.034*i/n),tint(bark,1+.05*i),rich?5:3);
    a=b;
  }
  if(!pine)bareCrown(m,trunk(.097),trunk(.862),h,k);
  if(solid)m.rect(x,z,.062*h,.062*h,y+h*.56);
  const rays=rich?(pine?8:7):(pine?4:3);
  for(let i=0;i<rays;i++){
    const t=.354+.524*i/rays;
    const j=Math.floor(t*n/.91),from=j?trunk(.91*j/n):up([x,y,z],-h*.19);
    const p=mix(from,trunk(.91*(j+1)/n),t*n/.91-j),a=k*1.761+2.46*i;
    const r=h*(.249+.044*noise(i+k*4))*(1.18-.67*t);
    const end=shift(p,cos(a)*r,h*(pine?.104:.18),sin(a)*r);
    const crook=up(mix(p,end,.644),h*(pine?-.067:-.033));
    if(rich){
      m.beam(p,crook,.014*h,bark,3);m.beam(crook,end,.009*h,bark,3);
      if(i%2===0)m.beam(crook,shift(crook,.57*cos(a+1),.05*h,.61*sin(a+1)),.008*h,bark,3);
    }else m.beam(p,end,h*.016,bark,3);
    const leaf=()=>{
      if(pine){
        pinePad(m,end,h*(rich?.152:.191),h*.093,color,k+i,rich);
        if(rich&&i%2===0)pinePad(m,up(mix(crook,end,.43),.075*h),h*.143,h*.087,tint(color,1.107),k+2*i,false);
      }else{
        frond(m,end,h*.192*(rich?.87:1.23),h*.182,color,k+i,rich?7:5);
        if(rich&&i%2===0)frond(m,up(mix(crook,end,.43),.034*h),h*.106,h*.098,tint(color,.917),k+2*i,5);
      }
    };
    if(pine)leaf();else m.foliage(leaf);
  }
  if(pine){
    pinePad(m,trunk(.864),h*.146,h*.107,tint(color,1.1),k,rich);
    pinePad(m,trunk(.932),h*.093,h*.069,tint(color,1.174),k+9,false);
  }
  else m.foliage(()=>frond(m,trunk(.887),h*.219,h*.191,tint(color,1.04),k,6));
}

function fern(m,p,h,k) {
  if(!m.near)return;
  m.foliage(()=>{
    for(let i=0;i<7;i++){
      const a=k+i*TAU/7,dx=cos(a)*h,dz=sin(a)*h;
      const end=shift(p,dx*.8,h*(.58+.34*noise(k+i)),dz*.8);
      const mid=up(mix(p,end,.527),h*.22);
      const c=i%3===0?0x7a944f:0x657f39;
      tri(m,p,shift(mid,dz*.171,.012,-dx*.171),end,c,leaves);
      tri(m,p,shift(mid,-dz*.15,-.03,dx*.15),end,tint(c,.76),leaves);
    }
  });
}

function ramp(z,rows) {
  let i=1;
  while(i<rows.length-1&&rows[i][0]<z)i++;
  const [a,y]=rows[i-1],[b,v]=rows[i];
  return lerp(y,v,clamp((z-a)/(b-a)));
}
const highWidths=[[-140,19],[-110,25],[-84,30],[-55,26],[-32,20],[-16,18],[4,13],[17,7.4],[32,5.6],[60,4.1],[88,2.76],[97,1.6]];
const lowWidths=[[-41,12],[-25,10.5],[-20,7.47],[-8,10.4],[3,11.8],[9,8.1],[14,4.2],[22,2.78],[31,4.72],[61,4.1]];
const highRidge=[[-140,4],[-116,5.4],[-103,4.6],[-91,11],[-80,10.3],[-69,8.15],[-51,6.1],[-41,11.91],[-30,6.1],[-20,4.5],[-15,6],[0,2.6],[10,2.1],[29,1.9],[55,1.61],[77,.67],[97,.05]];
const lowRidge=[[-42,1.4],[-21,1.21],[-15,.72],[-12,.95],[-7,4.1],[-1,7.6],[5,6.7],[11,2.51],[17,1.1],[28,.6],[50,1.31]];
const bands=[0,.024,.084,.177,.313,.493,.685,.824,1];
const distantBands=[0,.177,.493,1];

// The two shelves are attached directly to the irregular edges of the
// channel. A continuous skirt takes the outside edge back into the DEM.
function shore(upper,row,s,i,t) {
  const [x,y,z,w]=row;
  const bare=upper?z<-16:z<9;
  const r=ramp(z,upper?highWidths:lowWidths);
  const closing=upper?clamp((z-64)/27):clamp((z-31)/19);
  const width=r*(upper?(s<0?1.142:1):s<0?1.03:1.071);
  const height=ramp(z,upper?highRidge:lowRidge);
  const q=s===1?.67:1.21;
  const rough=(.101*sin(t*16+z*.162)+.108*noise(3*t+i*26))*(bare?.719:1.23);
  const lip=t===0?-.143:.076;
  const shoulder=height*(q+rough)*Math.pow(t,.647);
  const flank=(upper?max(0,y-60)*.448:3.228)+height*.715;
  const rise=lip+shoulder-flank*t**3.4;
  const d=t*width*(.99+.038*noise(i+t*10)+.105*sin(z*.212+1.3*s)+.109*sin(z*.348-3*s));
  const u=x+s*(w+d);
  const bank=sin(.346*z+5*t+3*s)*.67+.584*sin(.132*z+3*s)+noise(i+7*s)*.28;
  const rock=y+rise+bank*height*t*(1.047-t)*.86-(t>.687?closing*(.99+t):0);
  if(!upper&&z<-16&&z>-24&&abs(u)<9.386)return [u,min(18.516,rock),z];
  if(!upper&&s>0&&z<-4){
    const crest=13.67+.478*max(0,-z-10);
    return [u,lerp(rock,min(rock,crest),clamp((u-4.73)/3.51)),z];
  }
  return [u,rock,z];
}
function banks(m,ids,upper) {
  const rows=upper?high:low;
  const cuts=m.near?bands:distantBands;
  const tone=upper?0xe1d9cb:0xe0cbbb;
  for(const s of sides){
    let previous;
    for(const i of ids){
      const strip=cuts.map(t=>shore(upper,rows[i],s,i,t));
      const z=rows[i][2];
      const limit=upper?7:4;
      const b=strip.at(-1);
      const dark=upper?z>-17:z>8;
      if(previous){
        for(let j=1;j<strip.length;j++){
          const q=noise(23*i+j*7);
          const t=cuts[j];
          const damp=t<.13||dark&&t<.26;
          const base=damp?0xa8a297:dark&&t>.49?0x8b8958:t>.693?0x99946f:tone;
          const mat=damp?wet:t>.6||dark&&t>.318?graniteMoss:granite;
          const p=previous[j-1],u=previous[j],v=strip[j],w=strip[j-1];
          face(m,p,u,v,w,tint(base,1+q*.096),mat);
          if(m.near&&j<7&&j>2&&!dark&&i%3===0){
            const start=up(mix(p,u,.228),.041),mid=up(mix(u,w,.774),.052);
            tri(m,start,mid,up(mix(u,w,.801),.058),0x726858,wet);
          }
          if(m.near&&j>1&&j<limit&&(i+j)%4===1){
            const c=mix(w,p,.22+.176*q),e=mix(w,u,.271+.161*q),d=mix(w,u,.686+.127*q);
            tri(m,up(c,.031),up(e,.043),up(d,.038),damp?0x504b40:0x887767,wet);
          }
        }
        const c=previous.at(-1);
        face(m,b,c,up(c,-35),up(b,-35),dark?0x827964:0xa89c88,graniteMoss);
      }
      if(i===ids[0]||i===ids.at(-1))for(let j=1;j<strip.length;j++){
        const p=strip[j-1],q=strip[j];
        face(m,p,q,up(q,-24),up(p,-24),0x7d7664);
      }
      previous=strip;
    }
  }
}

const clearWater=[0x7faaa3,0x548f8c,0x478382,0x397579,0x316768,0x2e6865,0x386e6d,0x427972,0x558785,0x74a296];
const air=[0xa5c4ca,0xb5d5df,0xe3eff6,0xd4e6eb,0xf8fcfa,0xf1ffff,0xe7f7f3,0xc6dee8,0xb3d3db,0xa9c1c6];
function water(m,ids,upper) {
  const rows=upper?high:low;
  const steps=m.near?10:2;
  m.jet=jet;
  const point=(i,t)=>{
    const [x,y,z,w]=rows[i];
    return [x+t*w,y+(1-abs(t))*.032*noise(i+t*5),z];
  };
  for(const i of [ids[0],ids.at(-1)]){
    const a=point(i,-1),b=point(i,1);
    face(m,a,b,up(b,-17.33),up(a,-17.33),0x756b57,graniteMoss);
  }
  for(let a=1;a<ids.length;a++){
    const i=ids[a],j=ids[a-1];
    const [x,y,z,w]=rows[i],[u,h,v,r]=rows[j];
    const active=upper?(i>4&&i<=24||i>29&&i<=39):(i>7&&i<=17||i>20&&i<=29);
    const rapid=!active&&h-y>.163;
    const t=active?jet.slice(1):[197,123,54,60];
    for(let k=0;k<steps;k++){
      const l=2*k/steps-1,q=2*(k+1)/steps-1;
      const tile=patch(t[0]+t[2]*k/steps,t[1],t[2]/steps,t[3]);
      const band=m.near?k:3;
      const c=active?air[band]:rapid?0x8fafa8:clearWater[band];
      face(m,point(i,l),point(i,q),point(j,q),point(j,l),tint(c,1+.053*noise(i+31*k)),tile);
    }
    if(!m.near)continue;
    // Beneath a crossing, a narrow bank never becomes a walkable roof.
    const margin=upper?(z>12?.15:1.48):(z<-15?.12:z<9?1.36:.14);
    m.block([[u-r-margin,v],[u+r+margin,v],[x+w+margin,z],[x-w-margin,z]],max(y,h)+.41);
    for(const s of sides){
      const p=point(i,s),q=point(j,s);
      face(m,p,up(p,-.231),up(q,-.231),q,active?0x8ca8a9:0x507a76,wet);
    }
    if(active){
      // Arcing ribbons lift clear of the bed, splitting at the shoulders.
      const n=h-y>.716?6:2;
      for(let k=0;k<n;k++){
        const a=(k+.54+.219*noise(k+i))/n;
        const w=.032+.013*noise(7*k+i);
        const t=a*2-1,l=t-w,q=t+w;
        const p=point(j,l),b=point(j,q),c=point(i,q),d=point(i,l);
        const arch=min(.318,(h-y)*.125)*(.68+.22*noise(5*k+i));
        const e=shift(mix(p,d,.502),.031,arch+.062,arch*.641);
        const f=shift(mix(b,c,.502),.031,arch+.062,arch*.641);
        const hue=k%3?0xf8fffc:0xc3dfec;
        const xx=140+44*a;
        face(m,e,f,up(b,.042),up(p,.042),hue,patch(xx,125,2,58));
        face(m,up(d,.029),up(c,.029),f,e,hue,patch(xx,183,2,65));
      }
    }else{
      const count=rapid?7:11;
      for(let k=0;k<count;k++){
        const t=.486+.399*noise(i*13+k),l=.767*noise(i+8*k);
        const mid=mix(point(j,l),point(i,l),t);
        const d=.066+.029*noise(8*k+i);
        const p=up(mid,.064),q=up(mix(point(j,l+d),point(i,l+d),t-.048),.036);
        const e=up(mix(point(j,l-.21),point(i,l-.21),min(.97,t+.055)),.052);
        tri(m,p,q,e,rapid?0xddecec:k%2===0?0x85a298:0x477b75,pond);
      }
    }
  }
}

function breakers(m,p,w,k,high=false) {
  if(!m.near)return;
  for(let i=0;i<24;i++){
    const a=(i+.5)*TAU/24;
    const at=(a,t)=>shift(p,w*t*cos(a),.122+.116*(1-t),w*t*.61*(1.09+sin(a)));
    const t=.87+.119*noise(i+k*3);
    tri(m,at(a,t),at(a+.37,.781),at(a+.126,.268),i%3?0xe8eff0:0xc2dedd,pond);
  }
  for(let i=0;i<48;i++){
    const j=i+k*61,t=.523+.484*noise(j);
    const r=.062+.028*noise(j*9);
    const q=shift(p,w*noise(5*j)*.86,(high?1.71:.84)*t+.114,w*(.14+.281*noise(j*3)+.22*t));
    tri(m,q,shift(q,.91*r,-1.571*r,r*.71),shift(q,1.34*r,.133*r,-.531*r),
      i%4===1?0xc6e6ea:0xf5fbf7,pond);
  }
}

function valley(m,upper) {
  const rows=upper?high:low;
  const ids=m.near?list(rows.length,i=>i):(upper?highDistant:lowDistant);
  banks(m,ids,upper);
  water(m,ids,upper);
  if(upper){
    breakers(m,[2.16,69.2,-88.796],2.04,2,true);
    breakers(m,[-8.45,29.2,-42.61],2.94,6,true);
    breakers(m,[1.68,13.59,-17.33],2.15,11,true);
    breakers(m,[.16,10.2,-9.871],2.41,17);
  }else{
    breakers(m,[-1.86,8.59,-6.131],1.65,46);
    breakers(m,[.13,0,5.739],2.074,52,true);
  }
}

// Heights in these routines refer to the walking surface. The narrow
// joints never divide the collision surface or leave a hole below a step.
const grey=0x9b9589, iron=0x486560, post=0x425853;
function flag(m,a,b,u,v,y,c,k) {
  const p=(x,z)=>[x,y,z];
  const xf=(a+b)/2+.15*(b-a)*noise(k),z=(u+v)/2+.16*(v-u)*noise(k+5);
  if(!m.near){face(m,p(a,u),p(b,u),p(b,v),p(a,v),c,gravel);return;}
  face(m,p(a,u),p(xf,u),p(xf,v),p(a,v),tint(c,1+.087*noise(k+2)),gravel);
  face(m,p(xf,u),p(b,u),p(b,v),p(xf,v),tint(c,1+.074*noise(k+4)),gravel);
  const seam=[p(xf,u),p(xf,v)];
  face(m,up(seam[0],.018),up(seam[1],.018),shift(seam[1],.023,.018,0),shift(seam[0],.023,.018,0),0x746d59,gravel);
  face(m,up(p(a,u),.017),up(p(b,u),.017),[b,y+.017,u+.025],[a,y+.017,u+.025],0x877b69,gravel);
  if(noise(k+.42)>.391){
    const chip=[xf,y+.035,z+.146];
    tri(m,p(xf-.087,z),p(xf+.107,z),chip,0x817864,gravel);
  }
}
function terrace(m,a,b,u,v,y,bottom,c=0xc1b8a6) {
  m.tread((a+b)/2,(u+v)/2,b-a,v-u,y);
  const nx=m.near?Math.ceil((b-a)/2.38):1,nz=m.near?Math.ceil((v-u)/1.11):1;
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
    const x=t=>lerp(a,b,t/nx),z=t=>lerp(u,v,t/nz);
    flag(m,x(i),x(i+1),z(j),z(j+1),y,c,i*9+j+a);
  }
  const rim=[[a,y,u],[b,y,u],[b,y,v],[a,y,v]];
  for(let i=0;i<4;i++){
    const p=rim[i],q=rim[(i+1)%4];
    const l=up(p,-.26),r=up(q,-.26);
    const f=up(p,bottom-y-.02*i),e=up(q,bottom-y-.02*i);
    if(!m.near){face(m,f,e,q,p,grey);continue;}
    face(m,l,r,q,p,grey);
    const n=Math.ceil(hypot(p[0]-q[0],p[2]-q[2])/2.11);
    for(let j=0;j<n;j++){
      const v=t=>mix(f,e,t/n),w=t=>mix(l,r,t/n);
      face(m,v(j),v(j+1),w(j+1),w(j),tint(0x999587,.906+.037*noise(j+i)),graniteMoss);
    }
  }
}

function barrier(m,a,b,c=iron,posts=0) {
  const dx=b[0]-a[0],dz=b[2]-a[2],width=hypot(dx,dz);
  const n=posts||Math.ceil(width/1.91);
  m.frame(a[0],a[2],Math.atan2(dz,dx),()=>{
    const at=i=>lerp(a[1],b[1],i/n);
    for(let i=1;i<=n;i++)m.rect((i-.5)*width/n,0,width/n,.118,max(at(i),at(i-1))+.926);
  });
  if(!m.near){
    if(width>3.41)m.face(up(a,.811),up(b,.811),up(b,.927),up(a,.927),c);
    return;
  }
  m.beam(up(a,.896),up(b,.896),.078,c);
  m.beam(up(a,.447),up(b,.447),.051,c);
  for(let i=0;i<=n;i++){
    const p=mix(a,b,i/n);
    m.beam(up(p,-.178),up(p,.929),.086,post);
    m.box(p[0],p[2],.177,.177,p[1]-.084,p[1]+.072,grey);
  }
}
function rails(m,segments,y) {
  for(const [x,z,u,v] of segments)barrier(m,[x,y,z],[u,y,v]);
}
function stairs(m,x,z,angle,y,count) {
  const run=.38,rise=.18,w=1.3,d=count*run,last=y+rise*count;
  m.frame(x,z,angle*PI/180,()=>{
    if(!m.near){
      face(m,[-w,y,0],[w,y,0],[w,last,-d],[-w,last,-d],0xb1ab99,gravel);
    }else for(let i=0;i<count;i++){
      const h=y+rise*(i+1),v=-i*run;
      m.tread(0,v-run/2,w*2,run,h);
      face(m,[-w,h-rise,v],[w,h-rise,v],[w,h,v],[-w,h,v],tint(grey,.954+.135*noise(i)));
      const a=.57*noise(i+z),p=x=>[x,h,v],q=x=>[x,h,v-run];
      face(m,p(-w),p(a),q(a),q(-w),tint(0xbeb8aa,1+.065*noise(i+z)));
      face(m,p(a),p(w),q(w),q(a),tint(0xbeb8aa,1+.057*noise(i+x)));
      for(const s of sides){
        const u=s*w;
        tri(m,[u,h-rise,v],p(u),q(u),grey);
      }
    }
    for(const s of sides){
      const x=s*w,f=t=>[x,lerp(y,last,t),-d*t];
      const n=m.near?Math.ceil(count/5):1;
      for(let j=0;j<n;j++){
        const a=f(j/n),b=f((j+1)/n);
        face(m,a,b,up(b,-16.61),up(a,-16.61),0x918776,graniteMoss);
      }
      barrier(m,[-1.21*s,y+.12,-.078],[-1.21*s,last+.064,-d+.05]);
    }
  });
  return last;
}

// Steps follow the higher eastern bank. The old path to Sangwon remains
// at its own level. The last paving stones meet it on the shoulder.
function chonsinPath(m) {
  terrace(m,33.8,44.2,42.2,44.8,.06,-1.281);
  const h=stairs(m,33.8,43.5,-90,.06,35);
  terrace(m,17.9,20.5,42.2,44.8,h,-1.751);
  rails(m,[[18.011,42.381,18.011,44.686],[18.052,44.713,20.438,44.713]],h);
  const y=stairs(m,19.2,42.2,0,h,32);
  terrace(m,8.56,20.5,26,30.04,y,-1.781);
  terrace(m,.5,8.56,14.6,31.04,y,-1.359,0xb6af9f);
  rails(m,[[.601,14.718,.601,30.924],[.678,14.708,8.391,14.708],[.672,30.957,8.443,30.957],
    [8.424,14.751,8.424,25.941],[8.521,26.127,20.356,26.127],
    [20.381,26.19,20.381,30.051],[8.481,29.907,17.813,29.907]],y);
  if(!m.near)return;
  // Unequal slabs between the steps and the existing row of pines.
  const points=[[44.201,43.5],[49.68,42.82],[54.92,39.3],[58.8,36.94],[64.03,36.66],[68.41,39.42],[72.54,43.73]];
  let k=0;
  for(let i=1;i<points.length;i++){
    const [x,z]=points[i-1],[u,v]=points[i];
    const d=hypot(u-x,v-z),n=Math.ceil(d/1.02);
    m.frame(x,z,Math.atan2(v-z,u-x),()=>{
      for(let j=0;j<n;j++){
        const a=(j+.038)*d/n,b=(j+.947)*d/n,w=.841+.11*noise(k++);
        const y=.046+.015*noise(k+88);
        face(m,[a,y,-w],[b,y,-w*.943],[b,y,w],[a,y,w*.917],tint(0xbeb39d,1+.067*noise(k)),gravel);
      }
    });
  }
}

// Six short flights turn twice on the far bank. The flattened places at
// each turn are wide enough for two walkers to pass.
function kumgangPath(m) {
  let y=.152;
  terrace(m,5.69,12,17.8,30.2,y,-1.481);
  terrace(m,12,25.73,27.36,29.88,y,-2.319);
  rails(m,[[12.081,27.478,22.391,27.478],[12.072,29.749,21.633,29.749],
    [5.944,30.088,11.892,30.088]],y);
  rails(m,[[5.812,30.063,5.812,17.916],[5.884,17.914,9.313,17.914],
    [11.863,17.986,11.863,26.158]],y);
  y=stairs(m,10.7,17.8,0,y,18);
  terrace(m,9.4,12,8.36,10.96,y,-1.357);
  rails(m,[[9.52,10.826,9.52,8.475],[9.58,8.496,11.93,8.496]],y);
  y=stairs(m,12,9.66,90,y,15);
  terrace(m,17.7,20.3,8.36,10.96,y,-1.489);
  rails(m,[[17.764,10.84,20.163,10.84],[20.194,10.772,20.194,8.453]],y);
  y=stairs(m,19,8.36,0,y,19);
  terrace(m,17.7,20.3,-.66,1.14,y,-1.877);
  for(const s of sides)rails(m,[[19+s*1.21,-.547,19+s*1.21,1.028]],y);
  y=stairs(m,19,-.66,0,y,19);
  terrace(m,17.7,20.3,-10.48,-7.88,y,-1.378);
  rails(m,[[20.194,-8.042,20.194,-10.38],[20.11,-10.34,17.798,-10.34]],y);
  y=stairs(m,17.7,-9.18,-90,y,16);
  terrace(m,9.02,11.62,-10.48,-7.88,y,-1.831);
  rails(m,[[11.556,-7.977,9.192,-7.977],[9.16,-8.036,9.16,-10.386]],y);
  y=stairs(m,10.32,-10.48,0,y,21);
  terrace(m,9.02,11.62,-21.06,-18.46,y,4.173);
  rails(m,[[11.498,-18.543,11.498,-20.965],[11.416,-20.93,9.115,-20.93]],y);
  return y;
}

// A narrow steel crossing appears just upstream of the upper slide.
// The photograph gives the pitch of the posts relative to the walkers.
function bridge(m,y) {
  const z=-19.76,r=9.02,w=1.11;
  const steel=0x6d7c84,grey=0x919a9d;
  m.tread(0,z,2*r,2*w,y);
  m.box(0,z,2*r,2*w,y-.217,y-.047,0x617078);
  if(m.near){
    for(let i=0;i<52;i++){
      const u=r*(i/26-1),v=r*((i+1)/26-1);
      face(m,[u,y,z-w],[v,y,z-w],[v,y,z+w],[u,y,z+w],
        tint(0x9a907f,1+.092*noise(i)),wood);
    }
    for(let i=0;i<12;i++)m.box(1.55*(i-5.5),z,.092,w*2+.16,y-.334,y-.196,0x455363);
  }
  for(const s of sides){
    const b=z+s*(w-.056);
    const pt=(x,h)=>[x,y+h,b];
    m.rect(0,b,r*2,.119,y+1.032);
    m.beam(pt(-r,.982),pt(r,.982),.067,grey);
    if(!m.near){
      for(const x of [-r,0,r])m.beam(pt(x,-.081),pt(x,.99),.075,steel);
      continue;
    }
    m.box(0,b,2*r,.127,y-.17,y+.082,grey);
    m.beam(pt(-r,.812),pt(r,.812),.048,steel);
    m.beam(pt(-r,.164),pt(r,.164),.058,steel);
    const x=i=>r*(i/6-1),cable=t=>pt(x(t),1.068+.922*(t/6-1)**2);
    const anchor=i=>shift(cable(i),0,.136,0);
    for(let i=0;i<=12;i++){
      const end=i===0||i===12;
      const p=pt(x(i),-.258),q=end?anchor(i):pt(x(i),1.084);
      m.beam(p,q,end?.113:.067,steel);
      m.box(q[0],b,end?.161:.097,end?.161:.097,q[1]-.044,q[1]+.041,grey);
      if(!end&&abs(i-6)>1)m.beam(pt(x(i),.901),cable(i),.041,grey);
      if(i===12)continue;
      m.beam(cable(i),cable(i+1),.041,steel);
      for(let k=1;k<=7;k++)m.beam(pt(x(i+k/8),.144),pt(x(i+k/8),.821),.034,grey);
    }
  }
}

const beamRed=0x8f3423,cedar=0x863927,teal=0x306054,leafGreen=0x439076;
function lintel(m,x,z,y,l,w,h) {
  m.box(x,z,l,w,y,y+h,teal);
  if(!m.near)return;
  const n=Math.ceil(l/2.55);
  for(const s of sides){
    const p=(i,t)=>[x+l*(i/n-.5),y+t,z+s*(w/2+.023)];
    for(let i=0;i<n;i++)face(m,p(i,0),p(i+1,0),p(i+1,h),p(i,h),0xfdfbf6,lotus);
  }
}
function pavilionPost(m,x,z,y) {
  const cap=y+2.59;
  m.rect(x,z,.337,.337,cap+.831);
  if(!m.near){m.beam([x,y,z],[x,cap+.782,z],.304,beamRed);return;}
  m.box(x,z,.523,.523,y-.012,y+.121,0xbab5a2);
  m.ring(x,z,.248,.248,y+.104,.207,.207,y+.298,0xa6a198,10);
  m.ring(x,z,.168,.168,y+.276,.139,.139,cap+.042,beamRed,9);
  m.ring(x,z,.184,.184,cap-.177,.176,.176,cap+.036,teal,8);
  for(let i=0;i<3;i++){
    const t=cap+i*.208;
    const l=.443+i*.25;
    m.box(x,z,l,.229,t,t+.164,i%2?leafGreen:teal);
    m.box(x,z,.215,l,t+.067,t+.21,i%2?teal:leafGreen);
    for(const s of sides){
      const a=l*.5+.017;
      m.box(x+s*.324*l,z,.158,.247,t+.121,t+.258,cedar);
      m.box(x,z+s*.334*l,.224,.16,t+.174,t+.237,0xc48240);
      face(m,[x-a*s,t+.021,z-.103],[x-a*s,t+.021,z+.103],
        [x-a*s,t+.163,z+.103],[x-a*s,t+.163,z-.103],0xffffff,rosette);
      face(m,[x-.097,t+.072,z+a*s],[x+.097,t+.072,z+a*s],
        [x+.097,t+.221,z+a*s],[x-.097,t+.221,z+a*s],0xffffff,rosette);
    }
  }
}

function balustrade(m,x,z,l,angle,y) {
  m.frame(x,z,angle,()=>{
    m.rect(0,0,l,.116,y+.922);
    m.box(0,0,l,.166,y+.779,y+.882,teal);
    if(!m.near)return;
    m.box(0,0,l,.115,y+.144,y+.211,beamRed);
    m.box(0,0,l,.122,y+.579,y+.651,teal);
    for(let i=-4;i<=4;i++){
      const u=l*i/10;
      m.box(u,0,.081,.078,y+.12,y+.813,cedar);
      m.box(u,0,.109,.099,y+.435,y+.514,leafGreen);
      if(i%2===0)m.box(u,0,.116,.111,y+.299,y+.351,leafGreen);
    }
  });
}

// A half-hip ends at a triangular gable above the middle of each side.
// The four roof fields share the hip curves and their carved ridge ends.
function pavilionRoof(m,y) {
  const step=.406;
  const w=t=>3.658+2.012*clamp((t-step)/(1-step));
  const height=(t,u)=>y+3.549+2.649*(1-t)**1.958+.139*t**8+
    (.273+.356*t)*abs(u)**3.56;
  const roof=(s,t,u)=>[w(t)*u,height(t,u),s*4.607*t];
  const hip=(s,t,u)=>[w(t)*s,height(t,1)-(.187+.441*t)*(1-u*u),4.607*t*u];
  const slopes=m.near?[0,.144,.292,step,.557,.713,.868,1]:[0,step,.739,1];
  const gray=0x59626d,dark=0x39404a;
  function sheet(edge,rows,count) {
    const pt=(i,t)=>edge(t,i*2/count-1);
    for(let i=0;i<count;i++){
      for(let j=1;j<rows.length;j++){
        const a=pt(i,rows[j]),b=pt(i+1,rows[j]),d=pt(i,rows[j-1]),c=pt(i+1,rows[j-1]);
        face(m,a,b,c,d,tint(gray,1+.058*cos(i*6.3+j*4)),tile);
        if(!m.near)continue;
        face(m,up(a,-.147),up(b,-.147),up(c,-.147),up(d,-.147),teal,wood);
      }
      const a=pt(i,1),b=pt(i+1,1);
      face(m,up(a,-.175),up(b,-.175),b,a,dark,wood);
      if(!m.near)continue;
      m.beam(up(a,-.174),up(b,-.174),.061,0x6d3025);
      for(const t of [.05,.55]){
        const p=mix(a,b,t),q=up(pt(i+t,.58),-.211);
        const d=up(p,-.233);
        m.beam(q,d,.112,leafGreen,5);
        const r=mix(a,b,t+.18);
        face(m,up(p,-.308),up(r,-.308),up(r,-.158),up(p,-.158),0xf8efd9,rosette);
      }
    }
  }
  for(const s of sides){
    sheet((t,u)=>roof(s,t,u),slopes,m.near?18:6);
    sheet((t,u)=>hip(s,t,u),slopes.filter(t=>t>=step),m.near?15:4);
    const mid=hip(s,step,0);
    const ridge=roof(s,0,s);
    const tip=shift(ridge,.28*s,.246,0);
    if(m.near){
      m.beam(shift(ridge,-.32*s,.071,0),tip,.213,gray);
      m.box(tip[0],tip[2],.187,.232,tip[1]-.114,tip[1]+.162,dark);
    }
    for(const sign of sides){
      const edge=t=>roof(sign,t,s);
      for(let i=1;i<slopes.length;i++){
        const p=edge(slopes[i-1]),q=edge(slopes[i]);
        if(slopes[i]<=step)tri(m,mid,p,q,0xddcfae);
        if(m.near){
          m.beam(up(p,.069),up(q,.069),.156,0x737579);
          m.beam(up(p,-.171),up(q,-.171),.127,beamRed);
        }
      }
      if(!m.near)continue;
      m.beam(up(mid,-.198),up(edge(step),-.198),.164,beamRed);
      m.beam(shift(edge(.882),0,.059,0),shift(edge(1),s*.11,.187,sign*.116),.161,dark);
      m.beam(shift(mid,.024*s,0,0),shift(edge(.189),.024*s,-.179,0),.093,teal);
    }
    if(m.near)m.beam(shift(mid,.066*s,-.044,0),shift(ridge,.066*s,-.051,0),.136,beamRed);
  }
  for(let i=0;i<8;i++){
    const at=k=>up(roof(1,0,k/4-1),.088);
    m.beam(at(i),at(i+1),.223,gray);
  }
}

// A three-bay resting pavilion occupies the rock on the left of the
// cascade. No inscriptions or lighting were inferred for the site.
function pavilion(m,y) {
  terrace(m,-21.45,-9.02,-23.47,-16.07,y,3.733);
  terrace(m,-17.22,-14.02,-16.07,-14.31,y,3.079);
  rails(m,[[-21.342,-23.361,-9.147,-23.361],[-21.315,-23.241,-21.315,-16.19],
    [-9.124,-23.258,-9.124,-20.981],[-9.124,-18.542,-9.124,-16.198],
    [-9.195,-16.168,-13.951,-16.168],[-17.28,-16.168,-21.205,-16.168]],y);
  const top=y+.18;
  m.frame(-15.62,-10.55,0,()=>{
    terrace(m,-4.53,4.53,-3.76,3.76,top,1.621,0xcac1ab);
    const xs=[-3.75,-1.25,1.25,3.75];
    for(const x of xs)for(const z of [-2.82,0,2.82])
      if(abs(x)===3.75||z)pavilionPost(m,x,z,top);
    for(const s of sides){
      lintel(m,0,s*2.82,top+3.16,8.28,.273,.256);
      lintel(m,0,s*3.279,top+3.391,9.412,.209,.184);
      for(let i=-1;i<=1;i++)if(s===1||i)
        balustrade(m,2.5*i,s*2.82,2.38,0,top);
      for(const sign of sides)balustrade(m,s*3.75,sign*1.41,2.733,PI/2,top);
      m.frame(s*3.75,0,PI/2,()=>{
        lintel(m,0,0,top+3.144,6.4,.244,.233);
        lintel(m,0,-s*.457,top+3.379,7.603,.204,.212);
      });
    }
    if(m.near){
      for(const x of xs){
        m.box(x,0,.211,6.32,top+3.179,top+3.431,beamRed);
        for(const s of sides){
          m.box(x,s*1.433,.163,.161,top+3.408,top+4.571,leafGreen);
          m.beam([x,top+3.57,s*2.744],[x,top+5.797,0],.217,teal);
        }
      }
      m.box(0,0,7.14,.264,top+5.564,top+5.817,cedar);
      for(const s of sides)lintel(m,0,s*1.431,top+4.193,7.62,.211,.191);
      for(const s of sides)for(let j=0;j<=24;j++){
        const x=(j-12)*.291;
        m.beam([x,top+5.894,.046*s],[x,top+3.484,3.179*s],.093,leafGreen,5);
      }
    }
    pavilionRoof(m,top);
  });
}

// Outer profiles tie the step-shaped retaining walls and the exposed
// lips of granite into the sampled slopes on both banks.
const westHigh=[[-139,104],[-111,82],[-87,65],[-48,39],[-19,29],[7,28],[41,25],[66,19]];
const eastHigh=[[-139,97],[-108,73],[-91,58],[-77,50],[-46,28],[-21,19],[-2,12],[14,1],[43,-2]];
const westLow=[[-42,21],[-24,15],[-11,14],[1,5],[18,10],[31,8],[59,3]];
const eastLow=[[-42,17],[-25,12],[-9,8],[5,.44],[14,1.45],[25,.84],[34,.38],[59,-2]];
function talus(upper,s,row,i,t) {
  const z=row[2];
  const a=shore(upper,row,s,i,1);
  if(t===0)return a;
  const outer=upper?(s<0?westHigh:eastHigh):(s<0?westLow:eastLow);
  const w=(upper?43.6:32.75)+1.26*sin(.167*z+s);
  const x=lerp(a[0],s*max(abs(a[0])+6,w),t);
  const y=ramp(z,outer)-4.26;
  const rib=(1+.117*sin(.079*z+4*s)+.073*sin(.289*z+4*t)+.066*noise(i+7*t))*
    Math.sin(PI*t)*(upper?11.4:8.3);
  let h=lerp(a[1],y,t)+rib;
  if(upper&&s>0&&z>1)h=min(h,10.87-(z-10)*.152);
  if(!upper&&s<0&&z<-6)h=min(h,18.715);
  if(!upper&&s>0){
    // Keep the switchbacks free, including the outside of the landings.
    const cap=ramp(z,[[-42,21.21],[-24,19.41],[-18,18.13],[-12,15.76],[-9,10.44],[-3,8.09],
      [4,5.01],[8,2.388],[10,2.051],[13,.77],[16,-.91],[19,-.96],[33,-1.56],[55,-5.74]]);
    h=min(h,cap);
  }
  return [x,h,z];
}
function slopes(m,upper) {
  const rows=upper?high:low;
  const ids=m.near?list(rows.length,i=>i):(upper?highDistant:lowDistant);
  for(const s of sides){
    let last;
    for(const i of ids){
      const row=rows[i],z=row[2];
      if(upper&&(z>58||s>0&&z>35))continue;
      const bank=(m.near?[0,.134,.29,.51,.73,1]:[0,.37,1]).map(t=>talus(upper,s,row,i,t));
      if(last)for(let j=1;j<bank.length;j++){
        const a=last[j-1],b=last[j],c=bank[j],d=bank[j-1];
        face(m,a,b,c,d,tint(j===1?0x999478:0x788054,.926+.172*noise(j+5*i)),graniteMoss);
      }
      if(!last||i===ids.at(-1)||upper&&rows[i+1][2]>(s>0?35:58)){
        for(let j=1;j<bank.length;j++){
          const a=bank[j-1],b=bank[j];
          face(m,a,b,up(b,-26.476),up(a,-26.476),0x6b644d,graniteMoss);
        }
      }
      last=bank;
    }
  }
}

// Split bands of iron-stained granite on either side of the polished
// ramps. Boulder positions on the bed are tied to the same cross sections.
function joints(m,upper) {
  const rows=upper?high:low;
  if(!m.near)return;
  for(const s of sides)for(let i=2;i<rows.length-1;i++){
    const row=rows[i],z=row[2];
    if(upper&&z>72)continue;
    const active=row[4]===1,k=i+(s+1)*71;
    const reach=ramp(z,upper?highWidths:lowWidths);
    if(i%3!==0&&(!active||upper&&i%5===0)){
      const w=active?.24+.08*noise(k):.35+.19*noise(k);
      const t=.103+.047*noise(k*3);
      const p=shore(upper,row,s,i,t);
      const h=.261+abs(noise(k*79))*(active?.616:.553);
      ledge(m,up(p,-h*.299),w,w*(1.26+.112*noise(k)),h,k,active?0x8d8275:0x978d7c);
      if(!active&&i%2===0)fern(m,shift(p,w*s,-.13,.23),.61+.251*noise(k),k);
    }
    const t=.54+.256*noise(k);
    const p=shore(upper,row,s,i,t);
    const w=reach*(.094+.032*noise(k+7)),h=reach*(.108+.062*noise(63*k));
    if(!upper&&s>0&&p[0]>5.7&&z>-19.1&&z<31.6)continue;
    if(upper&&s>0&&z>8)continue;
    if(active&&(i%4===1||!upper))continue;
    ledge(m,up(p,-h*.228),w,w*1.475,h,k*17,
      active?(i%2?0xd7c9b7:0xcdc2b3):i%3?0x998c77:0x90866c);
    if(t>.53&&!active){
      fern(m,up(p,-.15),.84,k+21);
      fern(m,shift(p,-.314,-.521,.642),.714,k+7);
    }
  }
}

function chonsinRocks(m) {
  // The stream above the lower veil disappears behind an oblique slab.
  // A narrow cleft opens on the near side of the obstruction.
  const caps=[
    [-6.07,91.68,-108.72,7.9,7.37,7.6],[16.34,91.32,-109.27,9.78,8.41,6.72],
    [-7.43,70.13,-93.52,7.39,6.71,4.81],[12.3,70.82,-94.78,6.87,5.35,6.31],
    [-15.24,57.6,-85.94,8.66,6.87,8.67],[9.36,59.33,-86.32,7.08,5.08,7.46],
    [-21.81,45.57,-68.32,8.14,9.24,8.78],[5.56,43.55,-70.14,7.51,8.43,6.47],
    [-18.49,30.47,-46.29,7.21,8.43,9.8],[-8.87,28.01,-35.42,7.68,6.72,5.9],
    [-1.95,30.61,-47.33,4.7,4.27,5.71],[11.08,29.68,-37.04,7.331,5.27,6.779],
    [-4.79,27.61,-25.66,7.137,5.744,4.883],[12.71,27.15,-25.11,6.93,4.311,4.923],
    [-2.718,20.54,-20.35,4.03,2.53,6.83],[8.82,19.04,-21.23,4.516,4.387,7.841],
    [-5.87,12.41,-13.84,5.182,4.164,3.622],[9.31,11.51,-12.14,5.554,3.118,4.617],
    [-10.244,10.858,-5.27,5.254,3.67,3.896],[9.631,10.557,-4.31,5.852,6.774,3.914],
    [-11.141,9.83,3.69,4.478,4.18,3.42],[5.599,9.271,5.211,4.15,3.53,3.39],
    [-8.91,9.92,11.35,3.411,3.151,2.498],[4.59,9.806,10.79,3.693,3.75,2.095],
    [-12.414,7.97,17.724,4.651,4.441,2.197],[-.422,9.496,16.667,2.086,3.071,2.303],
    [-11.48,7.106,22.314,2.648,3.217,2.24],[-.31,7.54,23.925,2.824,4.498,3.582]
  ];
  caps.forEach(([x,y,z,a,b,h],i)=>{
    if(!m.near&&i%2&&i<10)return;
    const tinting=i<18?(i%3?0xd6ccbf:0xc5baae):i%2?0xb8aa98:0xa69784;
    ledge(m,[x,y,z],a,b,h,i+212,tinting);
  });
  // Steeper drops in the upper wall fracture along curved horizontal seams.
  if(m.near)for(const s of sides)for(let k=0;k<5;k++){
    const p=shore(true,high[8],s,8,.128+.152*k);
    const a=shift(p,.154,-1.72,.37),b=shift(p,.618,-.311,.819);
    const d=shift(p,1.463*s,-1.512,.176),e=shift(p,1.702*s,-.427,.497);
    face(m,a,b,e,d,0x938577,wet);
  }
}
function kumgangRocks(m) {
  // Supporting rock to the left of the falls and the tilted bed on
  // the right. The bridge abutments remain below the walking surface.
  const caps=[
    [-15.959,10.94,-13.93,9.508,8.47,8.36],[-14.028,10.471,-9.36,8.124,6.374,6.646],
    [-14.773,8.14,-3.917,9.132,7.754,6.665],[-10.958,5.29,2.42,6.411,6.087,7.91],
    [-7.168,8.684,-7.636,4.379,3.397,4.827],[-8.216,7.418,-2.751,3.989,4.314,4.347],
    [-6.581,4.291,5.817,4.427,3.962,3.427],[-11.189,2.674,9.21,6.777,4.606,4.351],
    [-8.783,.042,14.441,3.98,4.731,3.863],[-9.66,.167,19.461,4.065,3.849,2.655],
    [-7.23,-.172,24.836,3.091,3.155,1.847],[-6.138,-.59,29.741,3.18,3.617,2.12],
    [12.571,11.426,-18.446,6.522,5.316,6.338],[6.883,11.66,-14.412,3.881,4.913,3.416],
    [10.69,8.53,-9.491,3.837,4.472,4.337],[13.863,4.887,1.185,6.882,5.466,5.484],
    [8.297,2.997,1.016,4.047,5.117,3.415],[7.021,.916,5.774,3.18,3.86,3.357],
    [6.714,.063,10.018,2.191,2.93,1.961],[7.082,-.386,14.963,2.578,2.141,1.034]
  ];
  caps.forEach(([x,y,z,a,b,h],i)=>{
    ledge(m,[x,y,z],a,b,h,i+72,i<12?0xa49180:i<18?0xd1bdab:0xb6a78e);
  });
  if(!m.near)return;
  for(let i=0;i<15;i++){
    const x=5.014+.469*noise(i+6),z=19.291+.752*i;
    const h=.72+.146*noise(i*26);
    ledge(m,[x,-.416,z],.488,.679,h,i*27,0x958875);
    if(i%2===0)fern(m,[x,.049,z],.624,i);
  }
}

// Dark pine crowns above the exposed rock give way to deciduous shrubs
// along the banks. A few distinct trunks lean out over the ravine.
function brush(m,p,h,k) {
  if(!m.near)return;
  const hue=k%17===2?0xab6932:maple[(3*k+2)%maple.length];
  m.foliage(()=>{
    frond(m,up(p,h*.368),h*.873,h*.723,hue,k,h>1.93?6:7);
    if(k%3===1)frond(m,shift(p,.741*h,h*.282,-.216*h),h*.464,h*.617,tint(hue,.823),k*3,5);
  });
}
// Trees beyond the inner shelf need a broken silhouette but few branches.
function forestEdge(m,p,h,k,pine) {
  // Coarse bank triangles can pass up to six metres below a near root.
  const top=shift(p,.062*h*noise(k),.782*h,.086*h*noise(k+4));
  const color=pine?boughs[k%boughs.length]:maple[k%maple.length];
  m.beam(up(p,-.17*h-(m.near?0:6.38)),top,.04*h,pineBark,3);
  const crown=()=>{
    frond(m,top,h*(pine?.23:.31),h*.328,color,k,5);
    if(m.near){
      const q=mix(p,top,.73);
      frond(m,shift(q,-h*.07,0,-h*.05),h*(pine?.26:.31),h*.197,tint(color,.873),k+8,6);
    }
  };
  if(!m.near){
    if(pine)crown();else m.foliage(crown);
  }else if(pine){
    pinePad(m,up(top,.092*h),h*.161,h*.164,tint(color,1.114),k+1,false);
    pinePad(m,up(top,-h*.055),h*.227,h*.171,color,k+6,false);
    pinePad(m,shift(mix(p,top,.733),-.043*h,0,.026*h),h*.251,h*.149,tint(color,.93),k+7,false);
  }else{
    bareCrown(m,p,top,h,k);
    m.foliage(crown);
  }
}
function stand(m,upper) {
  const rows=upper?high:low;
  for(const s of sides)for(let i=1;i<rows.length-2;i++){
    const row=rows[i],z=row[2];
    const k=4*i+s+32;
    if(upper?z>44||s>0&&z>9:z>20&&s>0)continue;
    const n=upper?1.13:1;
    const pine=i%3!==1;
    const h=n*(8.66+2.72*noise(k+60));
    const a=talus(upper,s,row,i,.29),b=talus(upper,s,row,i,.51);
    const c=talus(upper,s,row,i,.73);
    const open=!upper&&z>-22&&z<13;
    if(!open||s<0&&z>-7||s>0&&z>3){
      if(m.near&&i%3!==1&&(upper||s<0||z<12))brush(m,a,2.67+.97*noise(k),k);
      if(i%2===0&&(upper||s<0||z>12||z<-21))forestEdge(m,b,1.16*h,k,pine);
    }
    if(i%3===0||m.near&&i%2){
      if(!upper&&s>0&&z>-1.11&&z<6.64)continue;
      if(!upper&&s>0&&z>19)continue;
      if(!upper&&s<0&&z>-24&&z<-6&&c[0]>-24)continue;
      forestEdge(m,c,h*1.271,3*k,!pine);
    }
    if(open)continue;
    if(!upper&&s>0&&z>8)continue;
    const p=shore(upper,row,s,i,.685);
    if(m.near&&i%4!==1)brush(m,p,n*(1.74+.57*noise(k+15)),k*5);
    const q=shore(upper,row,s,i,.824);
    if(i%3===2||m.near&&i%2===0){
      if(z<-35)forestEdge(m,q,h,k+6,pine);
      else tree(m,q,h,k+6,pine,.16*h*noise(k*3));
    }
  }
}

function thicket(m,stands,seed) {
  stands.forEach(([x,y,z,h,type,lean],i)=>{
    if(!m.near&&h<6)return;
    const rich=z>-24&&h>6.1&&z<39;
    tree(m,[x,y,z],h,i+seed,type===1,lean,rich,true);
    if(!m.near)return;
    for(let j=0;j<(rich?2:1);j++){
      const p=[x+1.26*cos(j*2+i),y-.347,z+1.26*sin(j*2+i)];
      brush(m,p,.907+.291*noise(i+j),seed+i*3+j);
    }
  });
}

function chonsinWoods(m) {
  // Evergreen fringe at the skyline above the exposed pale slab.
  for(let i=0;i<16;i++){
    const x=i*3.338-21.19,z=-117.62+3.31*noise(7*i),h=9.37+3.24*noise(i);
    const y=abs(x)<11?95.16:abs(x)>17?83.618:91.29;
    if(abs(x-4.23)<3.9)continue;
    forestEdge(m,[x,y,z],h,418+i,i%3!==0);
  }
  thicket(m,[
    [-15.13,73.36,-94.37,12.11,1,2.87],[15.77,63.14,-81.21,14.02,1,-3.78],
    [-12.47,47.19,-64.71,14.34,1,1.85],[3.84,48.15,-71.24,12.41,0,1.81],
    [7.13,42.37,-65.39,13.97,1,-1.16],[-14.18,35.63,-43.78,14.22,0,1.57],
    [-4.83,32.31,-32.76,10.87,1,-1.78],[7.29,31.74,-39.34,11.86,0,2.71],
    [12.28,31.03,-25.54,9.77,1,-3.42],[-8.77,28.82,-24.481,12.21,0,3.49],
    [-4.61,23.93,-20.73,7.64,0,-1.59],[8.47,22.06,-21.74,8.36,0,-1.78],
    [-9.38,16.74,-16.73,10.57,1,3.71],[12.41,16.8,-18.75,12.45,1,-2.84],
    [-10.09,13.72,-6.26,10.24,0,2.11],[10.79,12.74,-4.61,11.11,0,-2.51],
    [-12.27,10.76,4.29,12.38,1,3.87],[6.52,12.11,4.82,10.41,1,-.32],
    [-8.96,11.63,10.67,9.17,0,2.33],[4.79,10.56,9.84,6.44,0,1.74],
    [9.87,9.88,12.47,10.79,1,-3.43],[-13.56,9.32,16.34,9.53,1,3.4],
    [-10.83,8.85,21.36,8.78,0,2.74],[13.39,8.19,18.44,11.67,0,-1.83],
    [16.38,8.21,21.44,8.93,1,2.42],[23.36,7.37,24.36,10.27,0,-2.48],
    [25.68,8.232,30.61,8.74,1,-1.39],[13.97,5.02,35.93,8.51,1,-1.56],
    [16.32,2.52,38.64,6.78,0,-1.36],[9.98,6.12,32.87,7.41,0,1.32],
    [3.27,5.77,36.44,9.17,1,-1.42],[29.58,.348,39.39,8.97,0,-.73],
    [36.86,.13,37.71,9.8,1,1.51],[46.23,.04,37.62,9.76,0,-1.82],
    [28.24,.128,47.93,8.52,1,-2.15],[37.69,.023,49.68,10.04,0,-1.04]
  ],421);
  if(!m.near)return;
  for(let i=0;i<28;i++){
    const a=.5+.107*noise(i),x=i%2?-.451:9.138,z=13.65+1.151*(i>>1);
    if(x>5&&z>24.34)continue;
    const p=[x,10.694+.269*noise(i*3),z];
    ledge(m,p,1.29,1.21,1.33,i+315);
    fern(m,up(p,1.108),a,i+17);
    if(i%3!==1)brush(m,up(p,1.141),1.143,i+237);
  }
  ledge(m,[19.82,.889,47.98],4.84,3.02,3.514,818);
  ledge(m,[24.81,.186,47.98],4.62,3.02,2.843,846);
  for(let i=0;i<17;i++){
    const p=[17.14+.996*i,3.46-.216*i,47.14+.443*noise(i)];
    ledge(m,p,2.29,1.96,2.112,i+614);
    brush(m,up(p,1.894),1.414+.512*noise(i+66),i+473);
  }
  for(let i=0;i<21;i++){
    const p=[31.07+i*1.143,.024,39.25+.953*noise(i)-max(0,i-13)*.581];
    fern(m,p,.75+.176*noise(i+5),i*3);
    if(i%2===0)brush(m,p,1.737,i*23);
  }
}

function kumgangWoods(m) {
  for(let i=0;i<15;i++){
    const x=i*2.701-16.14,z=-30.31+2.88*noise(8*i),h=13.17+3.73*noise(i);
    if(abs(x+1.93)<2.73)continue;
    forestEdge(m,[x,16.51,z],h,937+i,i%3===0);
  }
  thicket(m,[
    [-23.63,16.41,-16.93,13.84,1,-2.64],[-22.97,15.64,-9.67,11.46,0,-3.39],
    [-24.12,15.79,-3.72,11.73,1,-2.31],[-18.54,14.09,-2.184,9.38,0,-2.63],
    [-14.8,12.34,-2.637,3.19,1,-.82],[-6.26,12.468,-6.372,5.28,0,-1.48],
    [-8.452,10.29,-.419,5.218,1,-1.348],[-9.807,6.22,3.14,5.1,0,-.83],
    [-10.341,5.162,9.413,9.764,1,1.981],[-7.439,2.661,14.916,8.47,0,-1.21],
    [-9.847,1.741,18.376,8.177,1,1.723],[-7.669,.977,24.856,8.67,0,-1.714],
    [-6.81,16.96,-15.75,4.56,0,-1.76],[-7.454,17.32,-25.561,9.318,1,-1.48],
    [7.405,17.81,-24.366,8.411,0,2.328],[16.651,15.774,-24.84,11.2,1,2.44],
    [15.752,11.894,-13.092,8.73,0,1.641],[11.731,7.17,-4.923,7.117,0,1.68],
    [8.311,4.787,1.376,7.47,1,1.94],[10.381,2.672,4.553,7.45,0,1.56],
    [7.687,1.233,10.114,5.144,0,.236],
    [12.931,.351,14.961,9.72,0,3.022],[16.912,.196,19.331,10.81,1,-2.64],
    [14.72,-.213,24.191,8.87,0,-1.47],[18.64,-.236,31.867,8.91,1,1.48],
    [24.631,3.18,4.49,10.941,1,1.69],[23.344,8.61,-3.466,10.13,0,1.351]
  ],179);
  if(!m.near)return;
  for(let i=0;i<12;i++){
    const z=-17.264+i*2.064;
    const x=-8.11-.666*noise(i);
    const h=14.68-1.152*max(0,i-3);
    brush(m,[x,h,z],2.779+.791*noise(i+2),42+i);
  }
  for(let i=0;i<14;i++){
    const z=13.08+i*.993;
    const h=1.066-.334*max(0,i-1);
    const p=[14.93+.803*noise(i+2),max(-.56,h),z];
    ledge(m,p,1.49,1.477,1.215,i+119);
    fern(m,up(p,1.24),.96,i);
    if(i%2===0)brush(m,up(p,1.071),1.389,26+i);
  }
  for(let i=0;i<11;i++){
    const p=[23.232+.419*noise(i),11.87-i*.921,-10.81+1.975*i];
    ledge(m,p,2.688,1.973,1.319,i+672);
    brush(m,up(p,1.02),1.431+.413*noise(i+3),i+811);
  }
}

// The high faces are much steeper than the height field. These short
// convex sections keep the traveller out of the hidden rock interior.
// The bridge clears the upper lip by over a metre.
function faces(m,upper) {
  const outer=upper?[
    [-137,-12,20,99.41],[-104,-27,33,102.31],[-76,-30,30,83.55],
    [-42,-28,22,53.31],[-21,-19,20,36.61],[-2,-15,16,22.31],
    [8.22,-12,13,14.81],[13.96,-9.72,9.4,13.06],[14,-9.69,.01,13.06],
    [26,-10.89,-.12,10.06],[31,-10.21,-.16,10.06],[46,-2.16,5.19,8.59]
  ]:[
    [-39,-9,8,21.11],[-25,-8.31,8.29,19.14],[-16,-8.43,8.33,19.11],
    [-8,-9.41,8.3,18.03],[3.28,-14.11,11.77,11.69],[8.08,-12.24,8.89,9.48],
    [13.56,-11.97,8.93,6.49],[17.16,-10.49,5.25,1.92],[23.3,-9.29,4.38,1.63]
  ];
  for(let i=1;i<outer.length;i++){
    const [u,l,r,h]=outer[i-1],[v,a,b,y]=outer[i];
    m.block([[l,u],[r,u],[b,v],[a,v]],max(h,y));
  }
}

// A thinner run breaks away to the left of the main ribbon at Kumgang.
// It follows the polished shoulder above the pool, tapering at both ends.
function spill(m,upper) {
  if(!m.near)return;
  const rows=upper?high:low;
  const intervals=upper?[[1,7,10],[-1,15,18],[1,32,36]]:[[-1,10,16],[-1,22,29]];
  for(const [s,start,end] of intervals){
    let last;
    for(let i=start;i<=end;i++){
      const t=(i-start)/(end-start),f=sin(t*PI);
      const a=.006+f*(upper?.018:.053);
      const w=(.163+.273*f)/ramp(rows[i][2],upper?highWidths:lowWidths);
      const p=up(shore(upper,rows[i],s,i,a),.181);
      const q=up(shore(upper,rows[i],s,i,a+w),.157);
      q[1]=p[1];
      if(i===start||i===end){
        p[0]=rows[i][0]+s*(rows[i][3]-.286);
        p[1]=q[1]=rows[i][1]+.074;
      }
      if(last&&p[1]<last[0][1]){
        face(m,p,q,last[1],last[0],i%2?0xc8dce3:0xc3d2d6,patch(147,125,21,120));
      }
      last=[p,q];
    }
  }
}

// Disturbed water at the two mouths breaks up into ragged tongues before
// the still green pools. These small eddies are outside the moving patch.
function foam(m,upper) {
  if(!m.near)return;
  const p=upper?[.11,10.314,-9.72]:[.147,.088,5.842];
  const r=upper?2.353:2.072;
  // Short overlapping eddies get darker and flatter as the spray settles.
  for(let i=0;i<47;i++){
    const edge=i>30;
    const a=(i%15-7)/7+.12*noise(i+4);
    const u=(i/15|0)*.278+.129+.097*noise(i*3);
    const q=shift(p,r*(a*.782-u*.247),.086+.082*noise(i*5),r*u*(1.442-.506*a*a));
    const w=r*(edge?.106:.201)*(.89+.271*noise(i*7));
    const c=edge?0x9cc4c3:i%3===0?0xbcdcd9:0xe7f5f1;
    const rim=t=>shift(q,w*cos(t),-.095,w*(.81+.17*noise(i))*sin(t));
    for(let j=0;j<6;j++)tri(m,q,rim(TAU*j/6),rim(TAU*(j+1)/6),c,pond);
  }
  for(let j=0;j<6;j++){
    const h=.044+.009*j;
    const f=t=>shift(p,r*1.313*(t-.32),h,3.79+.643*j-1.3*t*t);
    for(let i=-9;i<9;i++){
      if((i+5*j)%4===1)continue;
      const a=f(i/10),b=f((i+1)/10);
      tri(m,a,b,shift(mix(a,b,.48),-.04,.014,.073+.032*noise(i+j)),
        j<3?0xacc9bd:0x87ada8,pond);
    }
  }
}

// A rocky shoulder meets the returns of the two stairways. Its top lies
// just below each tread and its toe is buried in the natural slope.
function shoulder(m,upper) {
  const sections=upper?
    [[21.38,6.69],[26.1,11.48],[30.04,11.39],[33.1,10.08],
      [36.14,8.44],[39.928,6.91],[42.19,5.74]]:
    [[-7.82,12.06],[-4.63,10.54],[-1.32,9.166],[1.42,8.28],[4.697,6.921],[8.12,5.321]];
  const xs=upper?[20.398,21.531,23.176,25.62,28.53,31.72]:
    [9.25,11.52,13.63,15.544,16.728,17.789];
  let prior;
  for(let i=0;i<sections.length;i++){
    const [z,y]=sections[i];
    const row=xs.map((x,j)=>{
      const drop=upper?[.08,.28,1.14,2.765,5.84,12.76][j]:
        [8.612,4.718,2.127,1.272,.46,.157][j];
      return [x,y-drop+.29*noise(i+11*j),z];
    });
    if(prior)for(let j=1;j<row.length;j++){
      face(m,row[j],row[j-1],prior[j-1],prior[j],
        tint(0xa69d83,.941+.082*noise(9*i-j)),graniteMoss);
    }
    if(!prior||i===sections.length-1)for(let j=1;j<row.length;j++){
      const a=row[j-1],b=row[j];
      face(m,a,b,up(b,-16.877),up(a,-16.877),0x857963,graniteMoss);
    }
    prior=row;
    if(!m.near||i===sections.length-1)continue;
    for(const j of [1,2,3,4]){
      const p=row[j],k=i*19+j;
      ledge(m,up(p,-.467),1.136,1.438,.941+.284*noise(3*k),k,0xaba08d);
      brush(m,up(p,.151),.924+.271*noise(k*71),k);
    }
  }
}

export function chonsinFalls(m) {
  valley(m,true);
  spill(m,true);
  foam(m,true);
  slopes(m,true);
  joints(m,true);
  chonsinRocks(m);
  shoulder(m,true);
  chonsinPath(m);
  stand(m,true);
  chonsinWoods(m);
  faces(m,true);
}

export function kumgangFalls(m) {
  valley(m,false);
  spill(m,false);
  foam(m,false);
  slopes(m,false);
  joints(m,false);
  kumgangRocks(m);
  shoulder(m,false);
  const y=kumgangPath(m);
  bridge(m,y);
  pavilion(m,y);
  stand(m,false);
  kumgangWoods(m);
  faces(m,false);
}
