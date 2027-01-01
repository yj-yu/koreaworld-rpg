// UNESCO 1091-003, 010 and 011. The aerial photographs in the National
// Research Institute of Cultural Heritage records establish the hedges,
// fields and shared approach to the two eastern Tokhwa-ri mounds.
// Keep the excavated chambers sealed. The larger Anak mound is scaled
// against its enclosure, since the printed 95 m side would cross the road.
import { TAU, PI, DEG, sin, cos, abs, min, max, hypot, mix, TEX, tint } from './model-kit.mjs';

const sprig=0x657b38, dry=0xc2b471, moss=0x889948, dust=0xbca37a;
const leaf=0x4c6b37, stem=0x69523b, granite=0xc2c0b2, bronze=0x72634a;
const two=[-1,1];
const series=(n,f)=>Array.from({length:n},(_,i)=>f(i));
const random=(x,z)=>{
  const t=sin(x*78.399+z*5.217)*69431.71;
  return t-Math.floor(t);
};
const ground=([x,,z])=>[x,z];
const raised=([x,y,z],dy)=>[x,y+dy,z];
const offset=([x,y,z],a,w,h=0)=>[x+w*cos(a),y+h,z+w*sin(a)];
const swatches=[[4,4,120,120],[131,4,57,120],[195,4,57,120],[4,132,54,120],
  [98,130,154,38],[98,172,154,38],[98,214,154,38],[66,132,26,120]];
function patch(m,pts,col,k=0){
  if(!m.near)return m.face(...pts,col);
  const [x,y,w,d]=swatches[k];
  const uv=(u,v)=>[((x+w*u)/256-.009)/.982,1-((y+d*v)/256-.009)/.982];
  m.face(...pts,col,TEX.station,[uv(0,1),uv(1,1),uv(1,0),uv(0,0)]);
}

function sedge(m,p,h,col,seed=false){
  if(!m.near)return;
  const s=TAU*random(p[0],p[2]);
  for(let i=0;i<5;i++){
    const a=s+2.4*i,b=.072+h*.25,u=offset(p,a,.031,-.067);
    const t=offset(p,a+.18,b*1.92,h*(.654+random(i,s)*.57));
    m.tri(offset(u,a+PI/2,.043),offset(u,a-PI/2,.043),t,tint(col,.85+.064*i));
    if(seed&&i===3){
      const v=raised(t,-.032);
      m.tri(offset(v,a,.046),offset(v,a,-.036),offset(t,a+.5,.053,.108),0xe4cf95);
    }
  }
}

// The slopes follow the local terrain, gradually levelling towards the
// crown. A superellipse leaves soft corners on the square forms.
function mound(m,base,width,depth,height,exponent,yaw,slope,profile,colors,cross=0){
  const [x,y,z]=base,seed=random(x,z)*TAU,n=m.near?40:16;
  function ring([r,h]){
    return series(n,i=>{
      const a=TAU*i/n,b=cos(a),c=sin(a);
      const d=(abs(b)**exponent+abs(c)**exponent)**(-1/exponent);
      const w=.024*sin(3*a+seed)+.021*sin(5*a+seed*.7);
      const scale=r*d*(1+w+.01*sin(8*a+3*r+seed));
      const u=.5*width*scale*b,v=.5*depth*scale*c;
      const sx=u*cos(yaw)-v*sin(yaw)+.31*(1-r)*sin(seed);
      const sz=u*sin(yaw)+v*cos(yaw)-.46*(1-r);
      const wear=.108*sin(5*a-r*3+seed)+.099*sin(3*a+3*r)+.056*cos(9*a-seed);
      const t=y+height*h+(slope*sz+cross*sx)*(1-h)+wear*sin(PI*r);
      return [x+sx,t,z+sz];
    });
  }
  // The first band is buried under the turf. Stop just before the real rise.
  const foot=ring(profile[1]);
  m.block(foot.filter((_,i)=>!(i%2)).map(ground),y+height);
  let lower=ring(profile[0]);
  for(let j=1;j<profile.length;j++){
    if(!m.near&&j%2===0&&j<profile.length-1)continue;
    const upper=j===1?foot:ring(profile[j]);
    for(let i=0;i<n;i++){
      const l=(i+1)%n,a=TAU*i/n;
      const pts=[lower[l],lower[i],upper[i],upper[l]];
      const tone=.974+.042*sin(4*a+seed+j*.48)+.045*random(a+j,seed);
      const wear=.5+.5*sin(5*a+seed+1.31*cos(3*a+j*.62));
      const k=wear>.85?min(j,colors.length-1):wear<.196?max(0,j-2):j-1;
      patch(m,pts,tint(colors[k],tone));
      if(m.near&&random(i+seed,j)>(j<3?.435:.716)){
        const u=mix(pts[1],pts[3],.29+.44*random(i,j));
        sedge(m,u,.083+.138*random(seed,i+j),j%2?dry:sprig,j===2);
      }
    }
    lower=upper;
  }
  const top=[x+.31*sin(seed),y+height,z-.46];
  for(let i=0;i<n;i++)m.tri(lower[(i+1)%n],lower[i],top,colors.at(-1));
}

function leaves(m,p,a,r,c){
  for(let i=0;i<5;i++){
    const t=a+(i-2)*.39,v=random(p[0],i+a);
    const tip=offset(p,t,r*(.42+.51*v),r*(.289+.63*random(i,p[2])));
    const u=offset(p,t,-.26*r,-r*.28);
    const b=mix(u,tip,.548);
    m.tri(u,offset(b,t+PI/2,.235*r),tip,tint(c,1.02+.27*v));
    m.tri(u,tip,offset(b,t-PI/2,.238*r,.167*r),tint(c,.926+.173*v));
  }
}

// A dark root layer, tapered leafy sides and the irregular upper cut.
// Heights along the two larger fields follow their actual terrain breaks.
function hedge(m,points,h,w,color){
  const strip=[];
  for(let i=1;i<points.length;i++){
    const p=points[i-1],q=points[i];
    const n=Math.ceil(hypot(q[0]-p[0],q[2]-p[2])/(m.near?1.61:5.6));
    for(let k=0;k<n;k++)strip.push(mix(p,q,k/n));
  }
  strip.push(points.at(-1));
  const section=strip.map((p,i)=>{
    const a=strip[max(i-1,0)],b=strip[min(i+1,strip.length-1)];
    const t=Math.atan2(b[2]-a[2],b[0]-a[0])+PI/2;
    const r=random(p[0],p[2]),d=w*(.444+.119*r);
    const y=h*(.894+.119*sin(.61*p[2]+p[0]*.24)+.169*r);
    const u=(s,k)=>offset(p,t,s*d,k);
    if(m.near){
      if(r>.31)sedge(m,u(i%2?1.13:-1.13,-.04),.14+.26*r,i%3?sprig:dry);
      if(w>.757&&(i===0||i===strip.length-1||r<.236)){
        const sign=r<.12?-1:1;
        leaves(m,u(sign*.831,y*.7),t+(sign<0?PI:0),.264+.267*r,tint(color,1.125));
      }
      for(const s of two)if(random(i,s)>.44){
        const v=u(s*.61,y-.082),l=.12+.04*r;
        m.tri(offset(v,t+PI/2,l),offset(v,t-PI/2,l),u(s*.72,y+.048+r*.131),tint(color,1.25));
      }
    }
    return [u(-.81,-.219),u(-1,y*.61),u(-.63,y),u(.63,y),u(1,y*.61),u(.81,-.219)];
  });
  const edges=m.near?[0,1,2,3,4,5]:[0,2,3,5];
  for(let i=1;i<section.length;i++){
    const p=section[i-1],q=section[i],s=.92+.129*random(strip[i][0],i);
    for(let j=1;j<edges.length;j++){
      const a=edges[j-1],b=edges[j],tone=a===2?1.31:((b===1||a===4)?.91:1.13);
      patch(m,[p[a],q[a],q[b],p[b]],tint(color,s*tone),1);
    }
  }
  for(const k of [0,section.length-1]){
    const [a,b,c,d,e,f]=section[k];
    if(m.near){
      patch(m,[a,f,e,b],color,1);
      patch(m,[b,e,d,c],tint(color,1.17),1);
    }else m.face(a,f,d,c,color);
  }
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],t=Math.atan2(b[2]-a[2],b[0]-a[0])+PI/2;
    const edge=(p,k)=>ground(offset(p,t,k*w*.46));
    m.block([edge(a,-1),edge(b,-1),edge(b,1),edge(a,1)],max(a[1],b[1])+h);
  }
}
// Keep the weave at a few metres per patch even on a long, thin plot.
// Bisecting a shared edge makes the same cut from either adjacent face.
function turf(m,a,b,c,col){
  if(!m.near)return m.tri(a,b,c,tint(col,.926));
  const length=(p,q)=>hypot(p[0]-q[0],p[2]-q[2]);
  const d=length(a,b),e=length(b,c),f=length(c,a),long=max(d,e,f);
  if(long>7.2){
    const [u,v,w]=long===d?[a,b,c]:long===e?[b,c,a]:[c,a,b];
    const k=mix(u,v,.5);
    turf(m,u,k,w,col);
    turf(m,k,v,w,col);
    return;
  }
  const x=(a[0]+b[0]+c[0])/3,z=(a[2]+b[2]+c[2])/3,r=random(x,z);
  const uv=([u,,v])=>[(62+12*(u-x))/251.392,1-(62+12*(v-z))/251.392];
  m.tri(a,b,c,tint(col,.957+.052*r),TEX.station,[uv(a),uv(b),uv(c)]);
  if(r>.43&&long>3.2){
    const p=raised(mix(mix(a,b,.31),c,.386),-.026);
    sedge(m,p,.062+.072*r,r>.803?dry:moss);
  }
}

function lawn(m,center,border,col){
  for(let i=0;i<border.length;i++){
    const a=raised(border[i],.033),b=raised(border[(i+1)%border.length],.033);
    turf(m,a,b,raised(center,.034),col);
    m.face(b,a,raised(a,-.187),raised(b,-.187),tint(col,.84));
  }
}

// The outer corners of the second field fall away from its central grade.
// Residual centimetres on that plot's 10 m terrain grid. Follow the same
// diagonals as the terrain triangles, then clip to the five survey corners.
function ridge(m){
  const levels=[
    [-283,-186,-54,-43,-22,-88,-182,-287,-383],[-278,-134,-4,0,-1,-12,-43,-108,-212],
    [-248,-81,0,0,0,0,0,0,-30],[-207,-40,0,0,0,0,0,0,-60],[-154,-13,0,0,0,0,0,0,-91],
    [-101,-2,0,0,0,0,0,-1,-106],[-81,2,0,0,0,0,0,-15,-164],[-161,-70,-22,3,8,0,0,-48,-222],
    [-218,-185,-148,-100,-52,-55,-43,-117,-268]
  ];
  const plot=[[-26.694,36.746],[-21.64,38.311],[38.965,7.247],[-4.917,-31.332],[-41.392,-16.464]];
  const a=-14.7*DEG;
  function node(i,j){
    const u=i*10-42.864,v=j*10-39.534;
    const x=u*cos(a)-v*sin(a),z=v*cos(a)+u*sin(a);
    return [x,.037+levels[j][i]*.01-.031*z,z];
  }
  function cut(poly){
    for(let k=0;k<plot.length&&poly.length;k++){
      const [x,z]=plot[k],[u,v]=plot[(k+1)%plot.length];
      const side=([px,,pz])=>(px-x)*(v-z)-(pz-z)*(u-x);
      const next=[];
      for(let i=0;i<poly.length;i++){
        const p=poly[i],q=poly[(i+1)%poly.length],t=side(p),s=side(q);
        if(t>=0)next.push(p);
        if(t*s<0)next.push(mix(p,q,t/(t-s)));
      }
      poly=next;
    }
    for(let i=2;i<poly.length;i++)turf(m,poly[0],poly[i-1],poly[i],0x9daa62);
  }
  for(let i=0;i<8;i++)for(let j=0;j<8;j++){
    const p=node(i,j),q=node(i+1,j),r=node(i,j+1),s=node(i+1,j+1);
    cut([p,r,q]);
    cut([q,r,s]);
  }
}

function trail(m,line,slope=0,col=dust){
  const edges=line.map(([x,y,z,w,drift],i)=>{
    const p=line[max(0,i-1)],q=line[min(i+1,line.length-1)];
    const t=Math.atan2(q[2]-p[2],q[0]-p[0])+PI/2;
    return two.map(s=>offset([x,y,z],t,s*w/2,s*w*(drift??(sin(t)*slope))/2));
  });
  for(let i=1;i<edges.length;i++){
    const [a,b]=edges[i-1],[c,d]=edges[i];
    patch(m,[a,b,d,c],tint(col,.965+.056*random(a[0],c[2])),2);
    for(const [u,v,s,t] of [[a,c,b,d],[b,d,a,c]]){
      const sink=(p,q)=>raised(mix(p,q,-.159),-.104);
      patch(m,[u,v,sink(v,t),sink(u,s)],tint(col,.892),2);
      if(!m.near)continue;
      const n=Math.ceil(hypot(v[0]-u[0],v[2]-u[2])/.674);
      for(let j=0;j<n;j++){
        const r=random(i+j,v[2]);
        const p=mix(u,v,(j+.24+r*.51)/n);
        sedge(m,raised(p,-.05),.091+.082*r,j%4?moss:dry,j%3===0);
      }
    }
  }
}

// Shared details of the small identification boards and registration
// stones described in the nomination, pp. 138 and 139 of the PDF.
function notice(m,p,yaw,k){
  const [x,y,z]=p;
  m.frame(x,z,yaw,()=>{
    const stone=(u,v,w,d,b,t,col)=>{
      const f=[[u-w/2,b,v+d/2],[u+w/2,b,v+d/2],[u+w/2,b,v-d/2],[u-w/2,b,v-d/2]];
      const q=f.map(p=>raised(p,t-b));
      for(let i=0;i<4;i++){
        const j=(i+1)%4;
        patch(m,[f[i],f[j],q[j],q[i]],col,3);
      }
      patch(m,q,tint(col,1.09),3);
    };
    for(const s of two){
      stone(.743*s,0,.144,.16,y-.193,y+.77,granite);
      if(m.near)stone(.743*s,0,.32,.346,y-.183,y+.175,0xa8a294);
    }
    const u=.986,b=y+.71,t=y+1.67;
    m.box(0,0,2,.114,b,t,0xa49d88);
    patch(m,[[-u,b+.022,.076],[u,b+.022,.076],[u,t-.022,.076],[-u,t-.022,.076]],0xffffff,k+4);
    m.rect(0,.016,2.05,.26,t+.06);
    if(m.near){
      m.box(0,0,2.128,.226,t-.016,t+.048,bronze);
      m.box(0,0,2.06,.186,b-.047,b+.01,bronze);
      for(const s of two)for(const h of [b+.101,t-.1]){
        m.beam([s*.931,h,.063],[s*.931,h,.093],.05,bronze,5);
      }
    }
    const a=-1.558;
    stone(a,.07,.631,.511,y-.217,y+.151,0x938c78);
    stone(a,.07,.438,.231,y+.132,y+.844,granite);
    m.rect(a,.07,.613,.465,y+.87);
    if(m.near){
      stone(a,.07,.491,.292,y+.817,y+.885,0xb7b1a0);
      const plaque=(u,v)=>[a+u,y+v,.203];
      patch(m,[plaque(-.141,.18),plaque(.141,.18),plaque(.141,.795),plaque(-.141,.795)],0xebe6da,7);
    }
  });
}

// A branch ends in an open cluster of leaves. Smaller shadows break the
// outline at the edge of the field and under the junipers by the stairs.
function crown(m,p,w,h,col){
  const seed=TAU*random(p[0],p[2]),n=m.near?7:5;
  const layer=(r,y,da)=>series(n,i=>{
    const t=TAU*i/n+seed+da;
    return offset(p,t,r*w*(.824+.34*random(t,y)),h*(y+.08*sin(seed+2*t)));
  });
  const lo=layer(1,.335,0),hi=layer(.753,.732,.271);
  const top=offset(p,seed,.143*w,h);
  for(let i=0;i<n;i++){
    const j=(i+1)%n;
    m.tri(p,lo[i],lo[j],tint(col,.771));
    if(m.near){
      patch(m,[lo[j],lo[i],hi[i],hi[j]],tint(col,1.059+.168*random(i,seed)),1);
      m.tri(top,hi[j],hi[i],tint(col,.91+.214*random(seed,i)));
    }else m.tri(top,lo[j],lo[i],col);
  }
}
function tree(m,p,h,evergreen=false){
  const [x,y,z]=p,r=random(x,z)*TAU,col=evergreen?0x40643d:leaf;
  const fork=offset(p,r,.045*h,h*.377);
  m.beam(raised(p,-.21),fork,.157,stem,m.near?7:4);
  m.rect(x,z,.249,.245,y+h*.62);
  for(let j=0;j<4;j++){
    const k=j/3,t=r+j*2.4,scale=evergreen?1-.53*k:1.1-k*.81;
    const v=offset(fork,t,h*(evergreen?.073:.238)*scale,h*(.244*k-.164));
    const w=evergreen?.225*h*scale:h*.24;
    const size=h*(.474+.128*k);
    if(m.near){
      const a=offset(v,t,.432*w,.24*size);
      m.beam(fork,a,.094,stem,5);
      leaves(m,offset(v,t,w*.81,size*.51),t,w*.59,tint(col,1.189));
      leaves(m,offset(v,t+2.47,w*.79,size*.46),t+2.47,w*.496,tint(col,1.114));
      crown(m,offset(v,t+.82,.641*w,.115*size),.55*w,size*.63,tint(col,1.13));
    }
    crown(m,v,w,size,tint(col,.894+.172*k));
  }
}
function hillside(m,x,z,y,r){
  const p=[x,y,z],a=TAU*random(x,z);
  crown(m,raised(p,-.096*r),r,.853*r,tint(sprig,.895+.142*sin(a)));
  if(!m.near)return;
  leaves(m,offset(p,a,r*.471,r*.362),a,r*.63,tint(sprig,1.012));
  for(let i=0;i<5;i++){
    const t=a+i*2.4,q=offset(p,t,.84*r,-.164);
    if(i<2){
      const rock=raised(q,-.091);
      m.ring(rock[0],rock[2],r*.357,r*.284,rock[1],r*.232,r*.189,
        y+.17*r,0x968c70,5,0xc5b18c,t);
    }else sedge(m,raised(q,.064),.139+.294*r,i===3?dry:moss,true);
  }
}
// Narrow planted ridges beside the village plot.
function fieldRows(m){
  for(let i=0;i<6;i++){
    const x=-25.83+i*.839,z=-12.58+i*2.086;
    const p=(u,v,h)=>[x+u+(v-z)*.085,-v*.036+h,v];
    const a=p(0,z,.136),b=p(0,18.42,.125);
    for(const s of two)patch(m,[p(s*.418,z,-.042),p(s*.418,18.42,-.042),b,a],s>0?0xb18b5d:0x91724e,2);
    m.tri(p(-.418,z,-.042),a,p(.418,z,-.042),0x9a7950);
    m.tri(p(-.418,18.42,-.042),p(.418,18.42,-.042),b,0x8e734b);
    if(!m.near)continue;
    for(let j=0;j<34;j++){
      const q=mix(a,b,(j+.3)/34),r=random(i,j);
      const t=offset(q,TAU*r,.038,.143+r*.132);
      for(let k=0;k<3;k++){
        const dir=k*2.1+r;
        m.tri(raised(q,-.047),offset(t,dir,.174),offset(q,dir+.721,.109,.126),
          tint(sprig,.78+.433*random(j,k)));
      }
    }
  }
}

export function anak1(m){
  const slope=-.036,at=(x,z)=>[x,z*slope,z];
  const plot=[[19.58,8.17],[15.68,-19.14],[-20.94,-20.19],[-16.35,22.92],
    [20.6,15.53],[20.21,12.82]].map(([x,z])=>at(x,z));
  plot[3][1]+=.027;
  lawn(m,at(0,0),plot,0xa2b465);
  hedge(m,plot,.757,.938,0x50683a);
  // The worn ochre crown stands above a much greener four-sided skirt.
  mound(m,at(-.94,-.91),17,13,3.5,3.18,0,slope,
    [[1.017,-.026],[.927,.046],[.812,.142],[.66,.316],[.541,.496],[.417,.717],[.281,.897],[.15,.975]],
    [0x92a35a,0x97ae58,0xa9b664,0xb0ba6a,0xb6b763,0xbdb263,0xc5ae6c]);
  trail(m,[[24.24,-.405,10.51,2.27],[23.17,-.315,10.51,2.16],[19.61,-.296,10.52,1.943],
    [16.12,-.289,10.31,1.713],[13.1,-.318,11.09,1.42],[10.03,-.342,11.75,1.31],
    [7.5,-.336,11.58,1.15],[5.17,-.315,11.04,.931],[3.24,-.292,10.32,.684],
    [1.313,-.312,9.56,.196]],slope,0xc3ac81);
  notice(m,at(14.53,7.34),-61*DEG,0);
  fieldRows(m);
  for(const [x,z,h] of [[-19.46,-18.77,1.89],[13.12,-17.82,2.23],[15.12,-17.23,1.74],
    [18.7,14.29,2.21],[15.63,15.39,1.62],[-15.83,21.31,1.54]])tree(m,at(x,z),h,true);
  for(const [x,z,r] of [[15.41,5.17,.43],[17.3,5.52,.5],[-15.04,-18.58,.706],
    [8.86,-17.89,.84],[-14.73,20.85,.61],[11.93,15.39,.714]])hillside(m,x,z,z*slope,r);
}

export function anak2(m){
  const slope=-.031,at=(x,z)=>[x,z*slope,z];
  const field=[[-4.93,.74,-31.33],[-12.21,.85,-28.36],[-23.16,.729,-23.89],
    [-30.45,.511,-20.92],[-37.74,-.528,-17.95],[-41.39,-1.165,-16.46],[-35.51,-.789,4.82],
    [-31.1,-.874,20.79],[-28.16,-1.372,31.43],[-26.69,-1.928,36.75],[-21.64,-1.91,38.31],
    [-15.58,-1.355,35.2],[-9.52,-1.08,32.1],[-3.46,-.876,28.99],[14.73,-.609,19.67],
    [26.85,-.489,13.46],[32.91,-.658,10.36],[38.97,-1.466,7.25],[34.58,-.713,3.39],
    [30.19,-.193,-.47],[25.8,.133,-4.32],at(23.43,-6.397)];
  hedge(m,[at(19.34,-10.02),at(8.25,-19.76),[3.86,.632,-23.61],...field],.719,.974,0x557139);
  ridge(m);
  mound(m,at(-1.71,-.64),27,27,5,3.72,0,slope,
    [[1.016,-.021],[.925,.049],[.794,.236],[.682,.45],[.572,.647],[.461,.782],[.312,.905],[.153,.977]],
    [0x8c9b4e,0x91a253,0x8d9a4f,0x929d4d,0x98a054,0xa4a85c,0xaab365]);
  trail(m,[[29.34,.187,-13.55,2.142],[27.91,.284,-12.91,2.02],[26.47,.365,-12.35,1.936],
    [24.56,.45,-11.68,1.832],[23.69,.418,-10.88,1.742],[22.09,.371,-9.36,1.669],
    [20.98,.348,-8.56,1.65],[19.01,.296,-6.91,1.46],[17.36,.221,-4.48,1.292],
    [16.24,.113,-.94,1.094],[16.69,.007,2.51,.947],[16.22,-.075,5.1,.727],
    [15.13,-.16,7.76,.483],[14.364,-.244,9.25,.191]],slope,0xc8b687);
  notice(m,at(13.72,-10.74),-124*DEG,1);
  // A second, shorter green line and the orchard beyond the field lane.
  hedge(m,[[-34.47,-.204,-12.57],[-33.83,-.267,-6.66],[-31.45,-.339,5.14],[-27.75,-.703,22.62]],.546,.69,sprig);
  const row=[[-44.68,-1.863,-10.88],[-42.88,-1.709,-5.38],[-41.83,-1.728,.56],
    [-40.41,-1.613,6.26],[-39.03,-1.56,12.31],[-37.22,-1.383,18.26],[-35.94,-1.486,24.06],
    [-34.21,-1.605,30.39],[-32.69,-2.247,36.07]];
  row.forEach((p,i)=>tree(m,p,2.69+.59*random(i,2)));
  for(const [x,z,r] of [[-.14,-22.68,.675],[16.93,-10.27,.268],[22.438,-5.09,.73],
    [19.83,15.96,.591],[-21,21,.631],[-19.6,21.68,.54],[-18.21,22.45,.301]])hillside(m,x,z,z*slope,r);
}
// Broad, low treads aligned with the break visible between the hedges.
// The run and number of slabs are estimates fitted to the graded hillside.
function stairs(m){
  const width=2.66;
  let z=18.35;
  for(let i=0;i<16;i++){
    const d=(i===7||i===8)?1.426:1;
    const y=Math.round(50*(.065-.126*z))/50;
    const p=(x,b=0,h=0)=>[x,y+h,z+b*d];
    const top=(x,u,color)=>{
      patch(m,[p(x,1),p(u,1),p(u),p(x)],color,3);
      patch(m,[p(x,1,-.312),p(u,1,-.312),p(u,1),p(x,1)],tint(color,.768),3);
    };
    if(m.near){
      const cut=i%2?.387:-.305;
      top(-width/2,cut-.019,tint(granite,i%3?.959:1.027));
      top(cut+.019,width/2,tint(granite,i%3?1.028:.963));
      top(cut-.019,cut+.019,0x827c72);
    }else top(-width/2,width/2,granite);
    for(const s of two){
      const x=s*width/2,u=x+s*.236;
      top(x,u,0x948e80);
      m.face(p(u,1,-.382),p(u,0,-.382),p(u),p(u,1),0x8f876c);
    }
    m.tread(0,z+d/2,width+.472,d,y);
    z+=d;
  }
  trail(m,[[0,-4.346,35.12,2.31],[0,-4.648,38.12,2.031],[.35,-4.957,41.2,1.933],
    [.39,-5.224,43.83,1.91],[.19,-5.318,44.66,1.962,.048],[-.14,-5.582,45.89,2.11,.038],
    [-.35,-6.079,48.19,2.068],[-.41,-6.383,49.6,2.167]],0);
  trail(m,[[-1.27,-4.575,37.33,1.584],[-1.83,-4.594,37.55,1.477],[-4.81,-4.644,37.98,1.34],
    [-8.54,-4.663,38.12,1.299],[-16.97,-4.641,37.68,1.254],[-21.98,-4.627,37.44,1.12],
    [-26,-4.601,37.11,1.067],[-30.77,-4.579,36.89,.797],[-33.87,-4.569,36.51,.626],
    [-35.4,-4.413,35.1,.127]],-.111,0xb8a67b);
}

// A few discontinuous traces over the saddle. There is no mapped paved
// passage between the lone western mound and the paired eastern enclosure.
function saddle(m){
  const c=0xb2ae6e;
  trail(m,[[17.61,-3.708,49,.32,.06],[15.12,-2.681,40,.934,.056],
    [13.91,-1.243,27.86,.68,.066],[10.78,-.556,20.91,.137,.178]],0,c);
  trail(m,[[7.5,-.846,17.62,.128,.246],[4.13,-1.145,14.66,.723,.228],[.61,-1.414,12.21,.912,.181],
    [-2.79,-1.51,10.63,.87,.179],[-5.58,-1.576,9.42,.86,.178],[-10.4,-1.802,8.07,.735,.167],
    [-15.64,-2.127,7.31,.46,.168],[-19.7,-2.257,5.92,.136,.176]],0,c);
  trail(m,[[-21.87,-2.225,4.52,.186,.177],[-26.77,-2.265,2.04,.812,.173],
    [-28.61,-2.142,.04,.779,.174],[-32.32,-1.771,-2.31,.661,.106],[-35,-1.309,-5.1,.125,.111]],0,c);
  trail(m,[[-55.14,2.563,-14.8,.128,.071],[-58.08,2.993,-16.48,.67,.047],
    [-60.33,3.253,-18.36,.821,.071],[-62.07,3.493,-20.61,.812,.061],[-63.84,3.741,-23.04,.924,.068],
    [-66.74,3.993,-25.84,1.011,.063],[-69.24,4.33,-29.59,.852,.048],[-71.126,4.562,-32.412,.664,.048]],0,c);
  for(const [x,z,y,r] of [[14.04,48,-3.76,.72],[19.61,49.72,-3.814,.61],[6,23,-1.97,.79],
    [-1,19,-2.66,.54],[3,9,-.58,.85],[1,17,-2.15,.48],[-7,15,-2.64,.9],[-12,4,-1.37,.44],
    [-19,10,-2.89,.93],[-25,-3,-1.42,.42],[-29,4,-2.81,.94],[-36,-10,-.63,.42],[-40,-5,-1.32,.93],
    [-47,-8,-.37,.44],[-43,-14,.76,.9],[-54,-22,3.22,.48],[-57,-12,1.87,.85],[-64,-16,2.95,.53],
    [-60,-26,3.94,.79],[-2,-1,.31,.6],[12,4,1.61,.72],[8,-4,2.14,.67]])hillside(m,x,z,y,r);
}

export function tokhwa(m){
  m.frame(54.8,21.72,3.5*DEG,()=>{
    const slope=-.126,at=(x,z)=>[x,slope*z,z];
    const plot=[[-2.24,18.49],[-27.82,18.54],[-30.37,-18.51],
      [27.21,-18.12],[30.14,18.41],[2.24,18.49]].map(([x,z])=>at(x,z));
    lawn(m,at(0,0),plot,0xa4b068);
    hedge(m,plot,.883,.989,0x4b6839);
    for(const s of two){
      hedge(m,[at(2.28*s,34.14),at(13.1*s,34.16),at(27.8*s,33.72)],.677,.874,0x445736);
      hedge(m,[at(2.11*s,21.57),at(2.17*s,26.95),at(2.085*s,32.66)],.551,.732,leaf);
    }
    mound(m,at(-14.48,-.019),22,25,4.2,2.57,10.4*DEG,slope,
      [[1.011,-.021],[.927,.049],[.81,.183],[.721,.358],[.605,.523],[.463,.727],[.318,.897],[.171,.979]],
      [0x939d52,0xa2ad5c,0xadb15e,0xb2b362,0xbeb66e,0xc2bc78,0xc6ba75]);
    mound(m,at(14.49,.071),23,26,4.1,4.21,.83*DEG,slope,
      [[1.01,-.022],[.942,.05],[.877,.159],[.763,.389],[.664,.617],[.526,.846],[.372,.939],[.17,.977]],
      [0x8d9d4c,0x91a250,0xa0aa5c,0xabb369,0xadb671,0xb7bc77,0xb6bb73]);
    stairs(m);
    notice(m,at(5.77,21.27),11*DEG,2);
    for(const [x,z,h] of [[-3.76,24.1,3.02],[4.81,26.71,2.93],[11.27,25.77,2.72]])tree(m,at(x,z),h,true);
    for(const [x,z,r] of [[8.1,23.6,.852],[10.1,26.12,.613],[-4.2,23.38,.592],[-16.91,30.92,.791],
      [-21.64,30.55,.621],[26.33,24.93,.598],[-28.32,-21.71,1.27],[-21.7,-23.3,1.19],[-15.6,-21.3,.812],
      [-13.4,-22.62,.807],[-12.48,-21.3,.963],[2.91,-22.8,.894],[13.96,-21.66,1.171],[26.35,-21.74,.811],
      [24.11,-24.03,1.16],[28.81,-22.49,.97],[30.5,-21.12,.923]])hillside(m,x,z,slope*z,r);
    for(const [x,z,h] of [[-24.03,-22.74,3.32],[-18.42,-21.5,2.61],[21.02,-23.5,3.064]])tree(m,at(x,z),h);
  });
  const a=-33.73*DEG;
  m.frame(-74.9,-38.07,a,()=>{
    const slope=-.086*cos(a),cross=-.086*sin(a),at=(x,z)=>[x,4.98+slope*z+cross*x,z];
    const plot=[[-1.54,8.71],[-8.72,8.71],[-8.72,-8.71],[8.72,-8.71],[8.72,8.71],[1.54,8.71]]
      .map(([x,z])=>at(x,z));
    lawn(m,at(0,0),plot,0x96a555);
    hedge(m,plot,.669,.724,0x45622e);
    mound(m,at(-.08,-.413),11.37,10.27,2.16,3.17,39.4*DEG,slope,
      [[1.013,-.041],[.916,.087],[.776,.27],[.638,.456],[.528,.711],[.407,.871],[.221,.957]],
      [0x84943f,0x839441,0x8b9b4c,0x9eac56,0xa6ac60,0xaca961],cross);
    for(const [x,z,r] of [[-10.9,-7,.698],[-9.4,-11,.79],[-7.7,-11,.653],
      [3,-11.4,.834],[13,6,.961],[-7,13,.866],[-6,11.8,.789]])hillside(m,x,z,at(x,z)[1],r);
  });
  saddle(m);
}
