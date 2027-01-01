// Songhak-ri. A single draw keeps all the courtyard silhouettes visible.
// Reserve a few reusable slots for the deep lattice, joinery and plants
// within walking distance. Collision always follows the whole street.
import { footprint, plotHeight } from './north-display-kit.js';
import { trim } from './north-songhak.js';

const {abs,cos,sin,PI,min,max,round,floor,hypot}=Math;
const farFaces=18,nearFaces=289,slots=15;

// First corner and successive offsets in the packed map's Float32 steps
// (1/64 m east, 1/16 m south here). Negative flags leave a cross street
// clear. Tests compare each vertex with the streamed tile.
// Source: © OpenStreetMap contributors, ODbL. See NORTH_PHOTOS.md.
const rows=[
  [
    [152,2835,-3573,960,136,346,-133,-954,-136],[152,2208,-3315,954,136,352,-133,-954,-136],
    [140,1542,-3045,954,136,352,-133,-954,-136],[152,-32,-2451,954,136,345,-133,-953,-136],
    [152,-672,-2176,954,136,352,-131,-960,-138],[-152,-1338,-1923,954,136,352,-133,-960,-136],
    [152,-2221,-1571,954,136,345,-131,-953,-136],[140,-2899,-1310,953,136,352,-133,-953,-136],
    [152,-3526,-1056,953,136,352,-133,-960,-136],[152,-4179,-784,953,138,352,-133,-953,-136],
    [140,-4998,-472,953,136,352,-133,-953,-136],[140,-5645,-203,954,136,352,-133,-954,-134],
    [-152,-6317,46,954,136,352,-132,-954,-136],[152,-7130,370,954,136,352,-133,-960,-136],
    [140,-7821,632,960,136,346,-131,-954,-138],[140,-8442,894,954,138,352,-133,-960,-136],
    [152,-9286,1202,953,136,352,-133,-953,-136],[152,-9958,1474,953,136,352,-133,-953,-136],
    [152,-10662,1730,953,137,352,-133,-960,-136],[140,-11443,2045,953,136,352,-133,-953,-136],
    [152,-12128,2290,960,136,346,-133,-954,-136],[152,-12787,2566,953,136,352,-132,-953,-136],
    [152,-13542,2864,953,136,352,-131,-953,-136],[152,-14214,3138,953,136,352,-133,-953,-136],
  ],
  [
    [152,3654,-3115,954,136,352,-133,-954,-136],[152,2912,-2850,954,136,352,-132,-954,-136],
    [156,2080,-2522,954,136,345,-132,-953,-136],[140,1408,-2248,954,136,352,-131,-954,-136],
    [152,749,-1986,953,136,352,-132,-953,-136],[-156,96,-1744,954,136,352,-133,-954,-136],
    [152,-819,-1389,953,136,352,-131,-953,-136],[152,-1466,-1117,954,136,352,-131,-960,-138],
    [152,-2093,-856,954,138,352,-133,-954,-136],[152,-2758,-598,953,136,352,-133,-960,-136],
    [152,-3597,-270,954,136,345,-133,-953,-136],[140,-4224,-16,954,136,345,-133,-953,-136],
    [-152,-4883,250,953,136,352,-133,-953,-136],[152,-5651,565,953,136,352,-133,-953,-136],
    [152,-6368,822,954,136,352,-132,-954,-136],[152,-7034,1083,954,136,352,-133,-960,-136],
    [152,-7846,1390,953,136,352,-132,-960,-136],[152,-8518,1669,953,136,352,-133,-953,-136],
    [-152,-9210,1925,954,136,352,-133,-954,-136],[152,-10003,2246,953,136,352,-132,-953,-136],
    [152,-10630,2483,953,136,352,-133,-953,-136],[152,-11315,2754,953,136,346,-133,-947,-136],
    [152,-12122,3072,954,136,352,-131,-954,-138],[152,-12819,3328,953,136,352,-133,-953,-136],
  ],
  [
    [88,5254,-2896,954,136,352,-133,-954,-136],[88,4608,-2630,960,136,346,-133,-954,-136],
    [88,3034,-2026,953,136,352,-131,-960,-137],[88,2394,-1766,953,136,352,-133,-953,-136],
    [-88,1754,-1507,953,136,352,-133,-953,-136],[152,851,-1155,954,136,352,-131,-954,-138],
    [152,186,-893,953,136,346,-131,-954,-136],[152,-480,-635,954,136,345,-133,-953,-136],
    [152,-1139,-371,953,136,346,-133,-954,-136],[152,-1965,-56,954,136,345,-133,-953,-136],
    [152,-2598,206,953,138,352,-133,-960,-136],[-152,-3232,474,954,136,352,-132,-954,-137],
    [152,-4070,792,953,136,352,-131,-953,-136],[152,-4704,1054,954,136,352,-132,-954,-136],
    [152,-5382,1304,953,136,352,-131,-960,-138],[152,-6214,1618,953,136,352,-133,-953,-136],
    [152,-6906,1902,954,136,352,-131,-954,-137],[-152,-7565,2136,947,136,352,-133,-953,-136],
    [152,-8365,2456,960,136,346,-133,-954,-136],[152,-9024,2704,954,136,352,-133,-954,-136],
    [152,-9696,2976,954,136,352,-131,-954,-136],[140,-10470,3306,953,136,346,-133,-954,-136],
    [152,-11162,3558,954,136,346,-131,-954,-136],
  ],
  [
    [12,6758,-2688,954,136,352,-131,-954,-136],[88,6099,-2424,960,136,346,-133,-954,-136],
    [12,4467,-1821,960,136,346,-133,-954,-136],[88,3814,-1565,954,136,352,-131,-954,-136],
    [-152,3200,-1307,960,137,346,-132,-954,-136],[152,2266,-960,953,136,352,-133,-953,-136],
    [152,1626,-690,953,136,352,-132,-953,-136],[152,966,-440,954,136,352,-133,-954,-136],
    [152,301,-165,953,136,352,-133,-953,-136],[152,-499,158,953,136,346,-132,-954,-136],
    [152,-1120,413,954,136,352,-133,-954,-136],[-152,-1792,672,954,136,352,-131,-954,-136],
    [152,-2611,965,953,137,346,-132,-954,-136],[152,-3309,1246,954,136,345,-131,-953,-137],
    [152,-3968,1506,954,136,352,-132,-954,-137],[152,-4774,1819,953,136,352,-133,-953,-136],
    [152,-5466,2083,954,136,352,-131,-954,-136],[152,-6080,2341,954,136,345,-133,-947,-136],
    [152,-6912,2656,954,136,345,-131,-953,-136],[152,-7590,2917,953,136,352,-133,-953,-136],
    [152,-8256,3197,954,137,352,-132,-954,-136],[152,-9018,3502,954,136,352,-131,-960,-137],
  ],
];

export function homesteads(){
  const lots=[];
  for(const row of rows)for(const [id,...path] of row){
    const pts=[];
    let x=223431,z=-534972;
    for(let i=0;i<8;i+=2)pts.push(x+=path[i]/64,z+=path[i+1]/16);
    x=(pts[0]+pts[2])/2;
    z=(pts[1]+pts[3])/2;
    const angle=Math.atan2(pts[3]-pts[1],pts[2]-pts[0]);
    const m=cos(angle),n=sin(angle),seed=(round(x*11)^round(z*23))>>>0;
    lots.push({
      x,z,pts,flags:abs(id),yard:id>0,seed,angle:angle*180/PI,
      gate:1.32,half:8.1,depth:4.88+.19*(seed%4),
      at:(i,j)=>[x+m*i-n*j,z+n*i+m*j]
    });
  }
  return lots;
}
export function courtyards(){
  return homesteads().filter(p=>p.yard);
}

const H=176,solid=[444,64,0,0],lattice=[4,4,480,48];
const apron=[4,60,200,36],pier=[492,4,16,71],cap=[212,60,154,13],crown=[374,60,42,13];
const distant=[212,81,295,22],soil=[4,109,179,63],leaf=[191,111,86,61];
const cabbage=[285,111,67,61],path=[360,111,74,61],patch=[442,111,66,61];
const white=0xffffff,ivory=0xf4f2ea,stone=0xc9c6bc;

// Keep the pierced grid, pale render, rough soil and leaves in one
// small sheet. Dark recesses around each aperture give the blocks
// depth when looking through them along the street.
function wallMap(T){
  const pixels=new Uint8Array(512*H*4).fill(255);
  function paint([x,y,w,h],pixel){
    for(let j=-3;j<h+3;j++)for(let i=-3;i<w+3;i++){
      const u=min(w-.5,max(.5,i+.5))/w,v=min(h-.5,max(.5,j+.5))/h;
      const dust=((i*79+j*67+19+abs(13*i*j)%173)%31)-15;
      const [r,g,b,a=255]=pixel(u,v,dust);
      const k=((H-1-y-j)*512+x+i)*4;
      pixels[k]=min(255,r);pixels[k+1]=min(255,g);pixels[k+2]=min(255,b);pixels[k+3]=a;
    }
  }
  const edge=t=>t-floor(t)-.5;
  function perforated(u,v,d){
    const x=edge(u*24),y=edge(v*3),m=max(abs(x)/.318,abs(y)/.286);
    const rim=m<1.27;
    const bevel=rim?(y>.2?27:x<-.27?-39:-84):m<1.38?(y>0?-14:18):0;
    const t=bevel+d*.53-25*max(0,1-v*16)-8*cos(12.3*u);
    return [231+t,182+t,152+t,m<1?0:255];
  }
  paint(lattice,perforated);
  paint(distant,(u,v,d)=>{
    if(abs(edge(u))<.022||v<.15)return [249,245,234];
    if(v>.62)return [177+d,172+d,166+d];
    return perforated(u,(v-.15)/.47,d);
  });
  paint(apron,(u,v,d)=>{
    const x=edge(u*16),y=min(1,v*1.56),m=.5-abs(x);
    const t=184+d*.65+5*cos(u*73)+6*sin(u*182+v*.8)-28*y*y
      -(v<.044?33:0)+(m<.023?-43:m<.05&&x>0?21:0);
    return [t+2,t+1,t-5];
  });
  paint(pier,(u,v,d)=>{
    const m=min(u,1-u),t=248+d*.39-max(0,v-.73)*230
      -(m<.04?19:m<.09?3:m<.13?15:0)-(v<.025?38:v<.06?13:0);
    return [t+1,t+1,t-4];
  });
  paint(crown,(u,v,d)=>{
    const t=249+d*.4-(v>.79?47:v>.6?12:v<.094?9:0);
    return [t,t,t-7];
  });
  paint(cap,(u,v,d)=>{
    const t=246+d*.47+6*cos(u*77)-(v>.83?39:v>.73?13:v<.106?8:0);
    return [t+1,t,t-6];
  });
  paint(path,(u,v,d)=>{
    const x=u*2+.014*cos(26*v),y=v*7+.016*sin(u*53);
    const r=min(.5-abs(edge(x)),.5-abs(edge(y)));
    const t=d*.7+(r<.027?-66:r<.064?11:0)+6*sin(floor(x)*3+floor(y)*5)+6*cos(x*6+y*4);
    return [186+t,174+t,151+t];
  });
  paint(soil,(u,v,d)=>{
    const m=sin(v*3*PI+u*.9+.034*d),ridge=10*m-11*cos(v*14*PI+u*4);
    const t=d*1.28+ridge+6*sin(u*48+m)+5*sin(94*u+v*173);
    return [113+t,78+t*.86,54+t*.74];
  });
  // Five cupped leaves around the heart, the outer ones turned over.
  // Work up from the foot with a curved rib and a paler serrated edge.
  const stalks=[[-.36,.42,.54,.17],[.337,.378,.62,.21],[-.218,.258,.83,.19],
    [.173,.266,.78,.2],[.018,.22,.964,.227]];
  paint(leaf,(u,v,d)=>{
    const x=u-.5,y=1-v;
    let colour=[103,138,53,0];
    for(let i=0;i<stalks.length;i++){
      const [a,b,t,w]=stalks[i];
      if(y>t)continue;
      const s=y/t;
      const rib=a*(1-(1-s)**1.69)+.012*sin(s*9+i);
      const r=x-rib;
      const width=w*(.18+.82*sin(PI*s**1.57)**.46)*(.93+.061*cos(39*s+i)+.033*sin(s*68));
      const m=abs(r)/width;
      if(m>1)continue;
      const vein=abs(edge(6*s-1.25*m));
      const light=18*sin(5*m+4*s+i)+d*.95+13*s+58*(abs(r)<.018-.012*s)+11*(vein<.093)+24*(m>.907);
      const q=light+14*i;
      colour=[55+q,97+q*.97,31+q*.61,255];
    }
    return colour;
  });
  paint(cabbage,(u,v,d)=>{
    const x=u*2-1,y=v*2-1,r=hypot(x,y),a=Math.atan2(y,x);
    const q=r<.29?2:r<.55+.077*sin(a*5)?1:0;
    const theta=(a+q*.58+.23*r)*(q+4);
    const fold=cos(theta),rim=.83+.104*fold+.045*cos(26*a-5*r);
    const vein=abs(edge(.5+theta/(PI*2)));
    const t=d*.87+21*fold+13*sin(r*19+fold)-36*r+(vein<.022?34:0)+q*37;
    return [112+t,154+t*.95,49+t*.7,r<rim?255:0];
  });
  paint(patch,(u,v,d)=>{
    const x=u*6,y=v*2,m=hypot(edge(x),edge(y)*1.18);
    const a=m+.062*cos(x*9+y*23);
    const t=36*cos(x*11+y*3.2)+d+10*sin(y*38)-52*m;
    return [121+t,163+t,60+t,a<.429?255:0];
  });
  const map=new T.DataTexture(pixels,512,H);
  map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=true;
  map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;
  map.needsUpdate=true;
  return map;
}

// Keep a fixed GPU allocation. Replace only the vertex blocks that
// change when crossing between homes. A compact list of indices hides
// distant stand-ins for those homes, and omits plants in winter.
function batch(T,origin,count){
  const faces=count*farFaces+slots*nearFaces,n=faces*4;
  const geometry=new T.BufferGeometry(),indices=new Uint16Array(faces*6);
  const vertex=new Float32Array(n*3),normal=new Int8Array(n*3);
  const rgb=new Uint16Array(n*3),uv=new Uint16Array(n*2);
  const attr=(a,k,norm=false)=>new T.BufferAttribute(a,k,norm).setUsage(T.DynamicDrawUsage);
  geometry.setAttribute('position',attr(vertex,3));
  geometry.setAttribute('normal',attr(normal,3,true));
  geometry.setAttribute('color',attr(rgb,3,true));
  geometry.setAttribute('uv',attr(uv,2,true));
  geometry.setIndex(attr(indices,1));geometry.setDrawRange(0,0);
  const attrs=Object.values(geometry.attributes);
  const colours=new Map(),ab=new T.Vector3(),ac=new T.Vector3();
  let start=0,f=0,keep=0,limit=0;
  function begin(i,capacity){
    start=f=i;limit=f+capacity;keep=0;
  }
  function face(a,b,c,d,col,art=solid,tone=1){
    if(f>=limit)throw Error('Songhak-ri plot overflow');
    ab.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
    ac.set(c[0]-a[0],c[1]-a[1],c[2]-a[2]);
    ab.cross(ac).normalize();
    if(typeof col==='number'){
      if(!colours.has(col))colours.set(col,new T.Color(col).toArray());
      col=colours.get(col);
    }
    const [x,y,w,h]=art;
    for(let j=0;j<4;j++){
      const p=j===0?a:j===1?b:j===2?c:d;
      const k=f*4+j,i=k*3;
      vertex[i]=p[0]-origin.x;vertex[i+1]=p[1];vertex[i+2]=p[2]-origin.z;
      normal[i]=round(127*ab.x);normal[i+1]=round(127*ab.y);normal[i+2]=round(127*ab.z);
      const s=(j<2?tone:1)*65535;
      rgb[i]=round(s*col[0]);rgb[i+1]=round(s*col[1]);rgb[i+2]=round(s*col[2]);
      uv[k*2]=round(65535*(x+(j===1||j===2?w:0))/512);
      uv[k*2+1]=round(65535*(1-(y+(j<2?h:0))/H));
    }
    f++;
  }
  function finish(){
    for(const a of attrs){
      a.addUpdateRange(start*4*a.itemSize,(f-start)*4*a.itemSize);
      a.needsUpdate=true;
    }
    return {start,solid:keep||f,end:f};
  }
  function show(lots,growing){
    let i=0;
    for(const lot of lots){
      const part=lot.close||lot.far;
      if(!part)continue;
      const stop=growing?part.end:part.solid;
      for(let j=part.start;j<stop;j++){
        const v=j*4;
        indices[i++]=v;indices[i++]=v+1;indices[i++]=v+2;
        indices[i++]=v;indices[i++]=v+2;indices[i++]=v+3;
      }
    }
    geometry.setDrawRange(0,i);
    geometry.index.needsUpdate=true;
  }
  return {geometry,begin,face,plants(){keep=f;},finish,show};
}

const tones=[0xffffff,0xfff8ef,0xf5faf9,0xffede7];

function boundary(lot,ground,face,bounds){
  const {at,angle,seed,gate,half,depth}=lot;
  const colour=tones[(seed>>>4)%4],near=!bounds;
  const point=(u,v,h)=>{
    const [x,z]=at(u,v);
    return [x,h,z];
  };
  function post(u,v,k){
    const y=ground(...at(u,v));
    const p=(a,b,h)=>point(u+a,v+b,y+h*k);
    if(!near){
      face(p(-.15,0,-.2),p(.15,0,-.2),p(.15,0,1.24),p(-.15,0,1.24),white,pier);
      face(p(0,-.15,-.2),p(0,.15,-.2),p(0,.15,1.24),p(0,-.15,1.24),white,pier);
      return;
    }
    for(const [a,b] of [[-1,1],[1,1],[1,-1],[-1,-1]]){
      const L=(r,h)=>p(a*r,b*r,h),R=(r,h)=>p(b*r,-a*r,h);
      face(L(.15,-.224),R(.15,-.224),R(.15,1.136),L(.15,1.136),k<1?ivory:white,pier,.94);
      face(L(.15,1.136),R(.15,1.136),R(.186,1.244),L(.186,1.244),white,crown,.83);
    }
    const r=.186,h=1.244;
    face(p(-r,r,h),p(r,r,h),p(r,-r,h),p(-r,-r,h),ivory);
  }
  function span(u,v,i,j){
    const a=ground(...at(u,v)),b=ground(...at(i,j)),side=i===u;
    const A=(d,h)=>point(u-(side?d:0),v+(side?0:d),a+h);
    const B=(d,h)=>point(i-(side?d:0),j+(side?0:d),b+h);
    if(!near){
      const [x,z]=at((u+i)/2,(v+j)/2);
      const site={x,z,y:min(a,b),angle:angle+(side?90:0)};
      bounds.push(footprint(site,(i-u+j-v)/2+.15,-.15,.15,1.244+abs(b-a)));
      face(A(0,-.22),B(0,-.22),B(0,1.099),A(0,1.099),colour,distant);
    }else{
      for(const d of [-1,1]){
        const l=d<0?B:A,r=d<0?A:B;
        const section=(h,x,t,z,c,art,tone)=>face(l(x*d,h),r(x*d,h),r(z*d,t),l(z*d,t),c,art,tone);
        section(-.22,.118,.262,.118,white,apron,.75);
        section(.262,.118,.31,.026,ivory);
        section(.31,.026,.974,.026,colour,lattice);
        section(.974,.026,.996,.117,stone);
        section(.996,.117,1.099,.117,white,cap);
      }
    }
    face(A(.117,1.099),B(.117,1.099),B(-.117,1.099),A(-.117,1.099),ivory);
  }
  for(const d of [-1,1]){
    if(near){
      post(d*half,.162,1);
      post(d*half,depth,1);
      post(d*(half+gate)*.5,depth,.94);
    }
    post(d*gate,depth,1.13);
    span(d*half,.162,d*half,depth);
    span(d<0?-half:gate,depth,d<0?-gate:half,depth);
  }
}

// The raised beds stop short of a line of separate entrance slabs.
// Alternate waxy leaves and low heads. The last faces form a crop
// layer so winter only needs a shorter index list.
function garden(lot,ground,kit,close){
  const {at,depth,seed}=lot,{face}=kit;
  const p=(u,v,h)=>{
    const [x,z]=at(u,v);
    return [x,ground(x,z)+h,z];
  };
  const plot=(l,r,b,t,y,c,art)=>face(p(l,t,y),p(r,t,y),p(r,b,y),p(l,b,y),c,art);
  plot(-.77,.77,.36,depth+.468,.044,ivory,path);
  const beds=[];
  for(const d of [-1,1]){
    const a=d<0?-7.36:1.724,b=d<0?-1.63:7.26;
    const l=a+.054*((seed>>>3)%4),r=b-.064*(seed%3);
    const t=depth-.641,h=.144+.01*((seed>>>2)%5);
    const s=1.06+.113*((seed>>>7)%3);
    beds.push([l,r,s,t,h,d]);
    if(!close){
      plot(l,r,s,t,h,white,soil);
      continue;
    }
    const len=(t-s)*.5;
    for(const v of [s,s+len]){
      const front=v+len;
      const row=(a,b,y,z,c)=>face(p(l,b,z),p(r,b,z),p(r,a,y),p(l,a,y),c,soil,.86);
      row(v,v+.298*len,h,h+.093,0xd8c6b5);
      row(v+.298*len,front-.31*len,h+.093,h+.093,white);
      row(front-.31*len,front,h+.093,h,0xfdf2df);
      for(const u of [l,r]){
        face(p(u,v,h),p(u,front,h),p(u,front-.31*len,h+.093),p(u,v+.298*len,h+.093),0xd6c2ad,soil);
      }
    }
    const wall=(a,b,c,d,e,f,i,j)=>face(p(a,b,-.05),p(c,d,-.05),p(e,f,h),p(i,j,h),0xe9ddd1,soil,.54);
    const v=.236;
    wall(l-v,t+v,r+v,t+v,r,t,l,t);
    wall(r+v,t+v,r+v,s-v,r,s,r,t);
    wall(r+v,s-v,l-v,s-v,l,s,r,s);
    wall(l-v,s-v,l-v,t+v,l,t,l,s);
  }
  kit.plants();
  for(const [l,r,s,t,h,d] of beds){
    if(((seed>>>5)+d+1)%9===0)continue;
    const green=(seed>>>4)&1?0xe7fad1:0xfaffef;
    if(!close){
      plot(l,r,s,t,h+.24,green,patch);
      continue;
    }
    const w=(r-l)/6,len=(t-s)/2;
    for(let i=0;i<6;i++)for(let j=0;j<2;j++){
      const k=(seed+29*i+13*j+79*d)>>>0;
      if(k%19===0)continue;
      const x=l+(i+.5)*w+.046*sin(k),z=s+(j+.5)*len+.05*cos(k);
      const a=.324+.0103*(k%12),y=h+.07+a*.53;
      const c=k%4?green:0xb0d786;
      const b=(k%32)*.319;
      const spot=(m,n,v)=>p(x+cos(b)*m-sin(b)*n,z+sin(b)*m+cos(b)*n,v);
      // Overlap the leaves at soil level. Give the head a slight tilt.
      face(spot(-a,a,y),spot(a,a,y-.086),spot(a,-a,y+.056),spot(-a,-a,y+.111),c,cabbage,.71);
      face(spot(-a,0,h+.026),spot(a,0,h+.026),
        spot(a,.119,y+.181),spot(-a,.119,y+.208),c,leaf,.65);
      face(spot(0,-a,h+.026),spot(0,a,h+.026),
        spot(-.117,a,y+.134),spot(-.117,-a,y+.231),green,leaf,.54);
    }
  }
}

export function createScenery({T,scene,terrain,collider,sites:[origin]}){
  const tx=floor(origin.x/1000),tz=floor(origin.z/1000);
  const lots=homesteads(),bounds=[],active=Array(slots).fill(null);
  const base=lots.filter(p=>p.yard).length;
  let kit,mesh,ground,stopped=false,job,turn;
  let season,lastDay,growing=true,focus=origin,lastX=Infinity,lastZ=Infinity;
  function update(){
    const pick=[];
    lastX=focus.x;lastZ=focus.z;
    for(const p of lots){
      const r=(p.x-lastX)**2+(p.z-lastZ)**2;
      if(r>81**2)continue;
      // A little hysteresis keeps both sides stable on the centre line.
      p.rank=r-(p.close?192:0);
      pick.push(p);
    }
    pick.sort((a,b)=>a.rank-b.rank);
    return pick.slice(0,slots);
  }
  function* fit(){
    const nearest=update();
    const free=[];
    for(let i=0;i<slots;i++)if(!nearest.includes(active[i]))free.push(i);
    let dirty=false;
    for(const p of nearest){
      if(p.close)continue;
      const i=free.pop();
      if(active[i])active[i].close=null;
      const first=base*farFaces+i*nearFaces;
      kit.begin(first,nearFaces);
      trim(p,ground,(_,corners,x,y,z,c)=>kit.face(...corners,c));
      if(p.yard){
        boundary(p,ground,kit.face);
        garden(p,ground,kit,true);
      }
      p.close=kit.finish();
      active[i]=p;
      // Never leave a displaced house using the new vertex block.
      if(mesh)kit.show(lots,growing);
      yield;
    }
    for(const i of free){
      if(!active[i])continue;
      active[i].close=null;
      active[i]=null;
      dirty=true;
    }
    if(dirty&&mesh)kit.show(lots,growing);
  }
  function watch(pos,read){
    if(stopped)return;
    if(pos)focus=pos;
    if(read){
      const now=Date.now(),day=floor((now+32400000)/86400000);
      if(season!==read||day!==lastDay){
        season=read;lastDay=day;
        const k=read(now,origin.lat,origin.y).k;
        const green=k==='summer'||k==='autumn';
        if(green!==growing){
          growing=green;
          if(mesh)kit.show(lots,growing);
        }
      }
    }
    if(!mesh||turn||(lastX-focus.x)**2+(lastZ-focus.z)**2<16)return;
    turn=fit();
    if(globalThis.__koopWork){
      return globalThis.__koopWork.run(turn).catch(error=>{
        if(!stopped)console.warn('KP Songhak detail',error);
      }).finally(()=>{turn=null;});
    }else{
      while(!turn.next().done){ /* source preview */ }
      turn=null;
    }
  }
  function* build(north,south){
    ground=(x,z)=>(z<tz*1000?north:south)(x,z);
    kit=batch(T,origin,base);
    let i=0;
    for(const p of lots){
      if(!p.yard)continue;
      kit.begin(i++*farFaces,farFaces);
      boundary(p,ground,kit.face,bounds);
      garden(p,ground,kit,false);
      p.far=kit.finish();
      yield;
    }
    yield* fit();
    kit.show(lots,growing);
    const g=kit.geometry;
    g.boundingSphere=new T.Sphere(new T.Vector3(-65,302,0),325);
    const mat=new T.MeshLambertMaterial({map:wallMap(T),side:T.DoubleSide,vertexColors:true,alphaTest:.42});
    mesh=new T.Mesh(g,mat);
    mesh.name='KP Songhak courtyards';
    mesh.position.set(origin.x,0,origin.z);
    mesh.receiveShadow=true;mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    scene.add(mesh);collider?.addExtra(bounds);
  }
  const ready=Promise.all([terrain(tx,tz-1),terrain(tx,tz)]).then(([a,b])=>{
    if(stopped)return;
    job=build(plotHeight(tx,tz-1,a),plotHeight(tx,tz,b));
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* source preview */ }
  });
  return {ready,watch,dispose(){
    if(stopped)return;
    stopped=true;
    job?.return();turn?.return();
    if(mesh){
      collider?.removeExtra(bounds);
      scene.remove(mesh);
      mesh.material.map.dispose();mesh.material.dispose();
    }
    if(kit){
      globalThis.__koopRest?.discard?.(kit.geometry);
      kit.geometry.dispose();
    }
    mesh=kit=job=turn=null;
  }};
}
