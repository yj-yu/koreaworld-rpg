// Civilian ground-level remains in the upper Taedong and Chongchon valleys.
// The two cave locations are interpretations of the published slopes and
// visitor paths. Neither opening continues into an underground level.
import { TEX, PI, TAU, cos, sin, max, min, abs, round, tint, mix } from './model-kit.mjs';

const sides=[-1,1], seq=n=>Array.from({length:n},(_,i)=>i);
const noise=i=>sin(26.931*i+cos(14.274*i+.405)*10.191);
const uv=(x,y)=>[(x/256-.009)/.982,1-(y/256-.009)/.982];
const patch=(x,y,w,h)=>[uv(x,y+h),uv(x+w,y+h),uv(x+w,y),uv(x,y)];
const stone=patch(4,4,116,78),turf=patch(130,4,121,78),silt=patch(4,90,78,48);
const lime=patch(88,90,79,48),courses=patch(174,90,77,48),tiles=patch(4,146,73,58);
const paint=patch(84,146,82,24),peony=patch(84,178,82,25),paper=patch(174,146,30,58);
const pigment=patch(211,146,40,60),letters=patch(4,211,114,39);
const tombName=patch(126,210,125,14),templeName=patch(126,231,125,20);
const cell=TEX.dorm;
const ledge=0xbeb5a5,rock=0xcac5ba,soil=0x9c8463;
const bark=0x675039,vermilion=0xa54c31,umber=0x783c2c,plaster=0xe8d7ad;
const at=(p,h)=>[p[0],h,p[2]];
const quad=(m,a,b,c,d,col,skin=lime)=>m.face(a,b,c,d,col,cell,skin);
const front=(m,x,z,w,y,h,col,skin=lime)=>quad(m,[x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+h,z],[x-w/2,y+h,z],col,skin);

function slab(m,x,z,w,d,y,h,col,skin=lime,top=col,cap=skin) {
  const a=x-w/2,b=x+w/2,c=z-d/2,e=z+d/2;
  const p=[[a,y,e],[b,y,e],[b,y,c],[a,y,c]],q=p.map(v=>at(v,h));
  for(let i=0;i<4;i++){
    const j=(i+1)%4;
    quad(m,p[i],p[j],q[j],q[i],i%2?tint(col,.91):col,skin);
  }
  quad(m,...q,top,cap);
}

function terrace(m,x,z,w,d,y,h,c,base=c,surface=lime) {
  m.tread(x,z,w,d,h);
  slab(m,x,z,w,d,y,h,base,lime,c,surface);
}

// All landings include the full usable width. Only the high side of a
// riser is visible, so the top and the two cheeks have no coplanar seams.
function stairs(m,x,z,w,d,high,low,n,col,trim=true) {
  const width=d/n,rise=(high-low)/n,l=x-w/2,r=x+w/2;
  for(let i=0;i<n;i++){
    const a=z+i*width,b=z+(i+1)*width,h=high-(i+1)*rise;
    m.tread(x,(a+b)/2,w,width,h);
    const c=tint(col,1+.04*noise(i+2));
    quad(m,[l,h,b],[r,h,b],[r,h,a],[l,h,a],c);
    if(i)front(m,x,a,w,h,rise,tint(c,.76));
    for(const u of [l,r])quad(m,[u,low-.41,a],[u,low-.41,b],[u,h,b],[u,h,a],tint(c,.82));
    if(trim&&m.near){
      // A narrow, slightly projecting bullnose and a joint between blocks.
      const dx=(i%2-.5)*.435;
      m.box(x,b+.016,w+.04,.063,h-.064,h+.014,tint(col,1.049));
      quad(m,[x+dx,h+.018,b-.041],[x+dx+.033,h+.018,b-.041],
        [x+dx+.033,h+.018,a+.05],[x+dx,h+.018,a+.05],tint(c,.71));
    }
  }
}

function footstone(m,x,z,w,d,y,h,i,col=rock,solid=true) {
  const n=m.near?7:5,theta=.413*i;
  const point=(t,u,k)=>[x+w*u*cos(t),y+k,z+d*u*sin(t)];
  const a=[],b=[],c=[];
  for(let j=0;j<n;j++){
    const t=theta+TAU*j/n,seed=17*i+j;
    a.push(point(t,.5+.074*noise(seed),-max(.21,.94*h)));
    b.push(point(t+.04,.47+.067*noise(seed+.64),h*(.49+.26*noise(seed+.38))));
    c.push(point(t+.12,.277+.095*noise(seed+.51),h*(.92+.078*noise(seed+.48))));
  }
  const peak=[x+.031*w,y+h,z-.062*d];
  for(let j=0;j<n;j++){
    const k=(j+1)%n,color=tint(col,.942+.091*noise(i+j*13));
    if(m.near){
      quad(m,a[j],a[k],b[k],b[j],tint(color,.82),stone);
      quad(m,b[j],b[k],c[k],c[j],color,stone);
    }else quad(m,a[j],a[k],c[k],c[j],color,stone);
    m.tri(c[j],c[k],peak,tint(color,1.05),cell,stone);
  }
  if(solid&&h>.33)m.block(b.map(([u,_,v])=>[u,v]),y+h);
}

function stones(m,path,i,c) {
  for(const [j,[x,z,w,d,y,h]]of path.entries())footstone(m,x,z,w,d,y,h,i+j,c);
}

// Irregular woody masses with separate pale leaves near the top. Distant
// versions use the same silhouette without twigs or small understory plants.
function foliage(m,x,z,y,r,d,h,i,color) {
  const n=m.near?7:5,a=[],b=[],p=[x,y-h*.71,z],q=[x+r*.18,y+h,z-d*.14];
  for(let j=0;j<n;j++){
    const t=TAU*j/n+i*.39,u=1+.181*noise(i*8+j);
    a.push([x+r*u*cos(t),y+h*.24*noise(j+i*12.23),z+d*u*sin(t)]);
    b.push([x+r*.738*u*cos(t+.074),y+h*(.509+.181*noise(j+i*16.1)),z+d*.744*u*sin(t+.074)]);
  }
  for(let j=0;j<n;j++){
    const k=(j+1)%n,c=tint(color,.946+.102*noise(i+j*.71));
    m.tri(p,a[j],a[k],tint(c,.69));
    if(m.near)quad(m,a[j],a[k],b[k],b[j],c,turf);
    m.tri(...(m.near?[b[j],b[k]]:[a[j],a[k]]),q,tint(c,1.13));
  }
}

function bush(m,x,z,y,r,h,id,c=0x64753b) {
  if(!m.near)return;
  foliage(m,x,z,y+h*.371,r,.764*r,h*.64,id,c);
  for(let i=0;i<4;i++){
    const t=TAU*i/4+id;
    foliage(m,x+r*.493*cos(t),z+r*.485*sin(t),y+h*.46,r*.493,r*.446,h*(.412+.15*noise(i+id)),id+i+5,tint(c,1.07+.114*noise(i-id)));
  }
}

function tree(m,x,z,y,h,i,pine=false) {
  const k=.023*h,v=h*.063*noise(i+21);
  const P=(a,b,t)=>[x+a,y+t*h,z+b];
  const a=P(0,0,-.27),b=P(v*.52,-k,.27),c=P(v*1.08,k*.8,.59),d=P(v-.4*k,k,.921);
  if(!m.near){
    m.beam(a,c,k*1.51,bark);
    foliage(m,x+v,z,y+h*.492,h*.277,h*.243,h*.263,i,pine?0x435933:0x5b783f);
    foliage(m,x+v,z,y+h*.751,h*.21,h*.21,h*.271,i+7,pine?0x41613a:0x6e8544);
    return;
  }
  m.rect(x,z,k*1.89,k*1.89,y+h*.72);
  m.beam(a,b,k*1.836,bark,6);m.beam(b,c,k*1.428,tint(bark,.9),6);m.beam(c,d,k*.846,bark,5);
  const count=pine?7:8;
  for(let j=0;j<count;j++){
    const t=i*1.679+j*2.399,u=j/(count-1),f=1-u*.7;
    const reach=h*f*(pine ? .213 : .223),lift=.425+.44*u;
    const e=P(v+cos(t)*reach,sin(t)*reach,lift);
    const o=mix(b,c,min(.965,.213+u*.916));
    const r=h*(pine ? .173 : .166)*(1-.22*u);
    const tip=mix(o,e,.605);tip[1]-=.024*h;
    m.beam(o,tip,k*.727,bark);m.beam(tip,e,k*.48,bark);
    const color=pine?0x45613e:[0x5d7133,0x4a6335,0x6e8043,0x717d32][i%4];
    foliage(m,e[0],e[2],e[1],r,r*.914,r*(pine ? .56 : .927),i+2*j,tint(color,.873+u*.253));
    if(j%2===0)foliage(m,e[0]+r*.521*sin(t),e[2]-r*.526*cos(t),e[1]+r*.244,
      r*.746,r*.65,r*(pine ? .47 : .68),i+j*3,tint(color,1.108));
  }
  foliage(m,d[0],d[2],d[1],h*.114,h*.111,h*.111,i,tint(pine?0x4a6232:0x657b3a,1.12));
}

function orchard(m,nodes,start) {
  for(const [i,[x,z,y,h,pine]]of nodes.entries())tree(m,x,z,y,h,start+i,pine);
}

function grass(m,x,z,y,r,h,i,n=7) {
  if(!m.near)return;
  for(let j=0;j<n;j++){
    const seed=j+9*i,t=seed*2.4,l=h*(.73+.33*noise(seed)),s=r*(.76+.29*noise(seed*.405));
    const u=x+.51*s*cos(t),v=z+.51*s*sin(t),dx=s*.168*sin(t),dz=-s*.168*cos(t);
    const o=[u+cos(t)*.099*s,y+l*.599,v+sin(t)*.099*s],q=[u+cos(t)*.53*s,y+l,v+sin(t)*.53*s];
    const a=[u-dx,y-.068,v-dz],b=[u+dx,y-.068,v+dz],e=[o[0]-dx,o[1],o[2]-dz],f=[o[0]+dx,o[1],o[2]+dz];
    const c=[0x778340,0x8c9446,0x667138,0xa0a460][(i+j)%4];
    m.face(a,b,f,e,tint(c,.86));m.tri(e,f,q,c);
  }
}

function dressedWall(m,x,z,w,d,y,t) {
  const count=max(1,round(w/3.75));
  m.box(x,z,w,d,y,t,0x8b8071);
  for(let i=0;i<count;i++)front(m,x-w/2+(i+.5)*w/count,z+d*.5+.023,w/count,y,t-y,0xe1dcd1,courses);
  slab(m,x,z,w+.104,d+.11,t,t+.163,ledge);
}

// The mouth has a broad, low right shoulder and a steeper empty pocket
// on the left. The last dark shell stops behind the weathered lip.
function karst(m) {
  const lip=[
    [-3.184,7,.335],[-3.5,8.136,.127],[-3.413,9.576,.327],[-3.128,10.76,.542],
    [-2.724,11.422,.786],[-2.086,12.211,.69],[-1.519,13.345,.94],[-.813,13.843,.771],
    [-.217,14.249,.721],[.584,14.5,.936],[1.219,14.075,.926],[1.7,13.241,.652],
    [2.165,12.642,.543],[2.899,11.306,.423],[3.29,10.348,.784],[3.5,8.818,.356],
    [3.325,7.218,.065],[2.226,7.013,.073],[1.125,7.08,.313],[-.917,7.109,.299],
    [-2.235,7,.385]
  ];
  const outer=[
    [-9.911,3.215,1.779],[-12.713,5.874,2.928],[-14.973,9.371,2.519],[-14.363,12.536,1.877],
    [-12.646,14.466,.977],[-10.621,15.018,-.76],[-7.685,16.862,-.585],[-4.212,17.421,-1.634],
    [-1.884,18.619,-1.417],[1.172,18.735,-2.625],[3.881,17.878,-1.17],[5.986,17.41,-1.664],
    [8.296,16.5,-.588],[10.488,14.711,-.158],[13.72,13.21,1.313],[14.913,10.603,3.441],
    [13.17,5.464,4.555],[9.026,3.594,3.496],[4.312,4.387,2.925],[-3.435,4.878,2.48],
    [-6.05,3.601,3.847]
  ];
  const count=lip.length;
  const n=m.near?6:2;
  const shells=[lip];
  for(let j=1;j<n;j++){
    shells.push(lip.map((p,i)=>{
      const q=mix(p,outer[i],j/n),s=(i+37)*(j+12);
      q[2]+=(i>16 ? .24 : .812)*noise(s+.1);
      q[1]+=.221*noise(s+.37);
      q[0]+=.214*noise(s+.43);
      return q;
    }));
  }
  shells.push(outer);
  function connect(a,b,mul,inside=false){
    for(let j=0;j<count;j++){
      const k=(j+1)%count;
      const color=inside?0xb5a689:j>=16?0xa4814d:0xe0dcd1;
      const col=tint(color,mul*(.95+.105*noise(j+mul*16)));
      quad(m,a[j],a[k],b[k],b[j],col,stone);
    }
  }
  for(let j=0;j<n;j++)connect(shells[j],shells[j+1],j?1:.816);
  const hollow=(scale,z)=>lip.map(([x,y],i)=>[x*scale,7+(y-7)*scale,z+.327*noise(i+scale)]);
  const hollow1=hollow(.927,-1.289),hollow2=hollow(.816,-3.357);
  connect(lip,hollow1,.295,true);connect(hollow1,hollow2,.117,true);
  for(let j=0;j<count;j++)m.tri(hollow2[j],hollow2[(j+1)%count],[.29,10.657,-4.113],0x120f0b);
  // Behind the face, taper into the growing height of the actual hillside.
  const back=outer.map(([x,y,z],j)=>[x*1.082,min(y+.394,15.571+.749*noise(j)),z-7.497]);
  const root=back.map(([x,y,z])=>[x*.952,min(y,8.122),z-6.119]);
  connect(outer,back,.823);connect(back,root,.691);
  m.rect(0,-5.991,24.497,11.81,18.74);
  for(const s of sides)m.rect(s*7.311,1.431,6.524,4.340,13.81);
  if(!m.near)return;
  // Broken veins with a chamfer along each exposed face.
  for(let j=1;j<16;j++){
    const cc=j%3===0?0xb2a693:j%2===0?0xe6e1d7:0x968979;
    let last=null;
    for(let i=1;i<=n;i++){
      const q=mix(shells[i][j],shells[i][j+1],.139+.12*noise(j*23+i));
      q[2]+=.026;
      const a=[q[0]-.064,q[1]-.029,q[2]],b=[q[0]+.131,q[1]+.061,q[2]+.116];
      if(last)quad(m,...last,b,a,tint(cc,.85+.119*noise(i*12+j)),stone);
      last=[a,b];
    }
  }
  for(const [j,[x,y,z,r]]of [[-2.71,11.86,.743,.31],[-1.47,13.556,1.04,.47],[.566,14.613,1.112,.34],
    [2.591,12.606,.79,.279],[3.391,10.205,.887,.34],[-3.518,9.487,.429,.42]].entries()){
    const a=[x-r,y+r,z-.25],b=[x+r,y+r*.384,z-.218],c=[x+.074,y-.85*r,z+.156];
    m.tri(a,b,c,tint(0xb7afa2,1+.113*noise(j)),cell,stone);
    m.tri(b,[x,y-r*.44,z-.412],c,0x78694e,cell,stone);
  }
}

function timberRail(m,a,b,n,top=.87) {
  const ap=at(a,a[1]+top),bp=at(b,b[1]+top);
  m.beam(ap,bp,.104,0x8c673e,5);
  m.beam(at(ap,ap[1]-.386),at(bp,bp[1]-.386),.067,0x614b32);
  for(let j=0;j<=n;j++){
    const [x,y,z]=mix(a,b,j/n);
    m.disc(x,z,.073,y-.137,y+top+.067,0x674931,6);
    m.disc(x,z,.085,y+top-.117,y+top-.053,0x41403a,6);
  }
  const dx=b[0]-a[0],dz=b[2]-a[2];
  m.frame((a[0]+b[0])/2,(a[2]+b[2])/2,Math.atan2(dz,dx),
    ()=>m.rect(0,0,Math.hypot(dx,dz)+.11,.178,max(a[1],b[1])+top));
}

function cliffStair(m) {
  const n=42,w=2.612,z=5.496,d=15.372,end=z+d,low=.092;
  terrace(m,0,2.424,7.92,6.144,4.36,7,0xd6b386,0xad905e,silt);
  terrace(m,0,24.626,16.426,7.516,-.946,low,0xdbc6a1,0xa19b87,silt);
  if(!m.near){
    quad(m,[-w*.5,7,z],[w*.5,7,z],[w*.5,low,end],[-w*.5,low,end],0xccb397,lime);
    for(const s of sides)m.tri([s*w*.5,7,z],[s*w*.5,low,end],[s*w*.5,low,z],0x9c8064);
    return;
  }
  stairs(m,0,z,w,d,7,low,n,0xbda589,true);
  for(const s of sides){
    const x=s*(w*.5-.064);
    timberRail(m,[x,6.957,z+.05],[x,.111,end-.058],7);
    timberRail(m,[s*3.823,7,.439],[s*3.823,7,5.302],3);
    timberRail(m,[s*1.437,7,5.351],[s*3.734,7,5.351],1);
    const left=s*(w*.5+.316);
    m.rect(left,z+d*.5,.637,d+.074,7.083);
    for(let i=0;i<14;i++){
      const f=i/14,h=7+(low-7)*f,depth=d/14;
      slab(m,left,z+(i+.5)*depth,.622,depth,h-3.446,h+.078,tint(0xa7906e,1+.041*noise(i+8)),courses,0xcbbb9a,lime);
    }
    for(let i=0;i<9;i++){
      const x=s*(.61+i*.278),h=.126+abs(noise(i+s))*.109;
      footstone(m,x,.461+.297*noise(i+3),.36,.32,6.994,h,109+i,0xa78346,false);
    }
  }
}

export function tokchonSeungri(m) {
  karst(m);
  cliffStair(m);
  stones(m,[
    [-12.52,4.23,7.41,8.64,3.97,6.08],[-8.326,5.721,6.142,6.989,4.329,4.483],
    [-6.237,8.143,5.743,5.211,3.27,3.51],[-4.93,11.281,4.536,5.423,2.014,2.913],
    [-4.891,15.571,4.381,4.89,1.307,1.614],[-7.372,16.25,3.37,3.241,.474,1.385],
    [12.914,4.783,8.553,6.839,4.275,5.96],[9.812,6.279,6.774,6.466,4.15,3.527],
    [6.714,6.223,5.025,4.142,3.781,4.537],[5.106,9.459,4.912,4.703,3.229,2.34],
    [5.83,12.838,5.683,4.668,1.946,2.028],[4.588,16.314,3.414,4.65,.481,1.832],
    [8.515,16.29,4.994,5.941,.342,1.116]
  ],73,0xc5bba3);
  orchard(m,[
    [-14.341,-4.18,7,8.417],[-10.481,-8.15,9.4,12.126,1],[-6.161,-11.9,11.942,11.834],
    [6.151,-11.225,11.07,11.468],[12.31,-6.26,9.871,11.282,1],[15.415,-3.13,6.92,7.663],
    [-11.37,11.64,2.433,6.294],[11.841,11.952,2.185,7.346,1],[-11.242,19.294,.009,7.112],
    [11.573,22.47,-.361,6.213],[10.37,6.773,5.483,9.36],[-8.61,7.232,5.779,9.012,1]
  ],41);
  if(!m.near)return;
  for(const s of sides){
    for(let i=0;i<12;i++){
      const z=5.652+i*1.207+.488*noise(i*s+61),x=s*(2.89+.526*noise(i*s+13)),
        y=max(.114,6.78-.421*(z-5.061));
      footstone(m,x,z,1.713,2.043,y-.401,.697+.254*noise(i+9),i+97,0xb3a48b);
      if(i%3===0||i*s===5)bush(m,x,z,y+.047,.697+.122*noise(i+17),.917,i+24,i%4===0?0x9b8937:0x6d763e);
      grass(m,s*2.321,z,y-.076,.521,.563,i+57);
    }
    for(let i=0;i<15;i++){
      const x=s*(2.563+.41*i),z=19.413+.521*noise(i+17);
      grass(m,x,z,.11+abs(noise(i+34))*.152,.65,.897+noise(i+4)*.25,i+21,8);
    }
    for(let i=0;i<7;i++){
      const x=s*(9.576+.263*noise(i+6)),z=19.874+i*1.238;
      footstone(m,x,z,.965,.938,-.064,.365+.237*noise(i+5),i+9,0xc4b18d);
      if(i%3===0)bush(m,x,z,-.108,1.046,1.462,i+36);
    }
    for(let j=0;j<9;j++){
      const x=s*(5.685+j*1.134),z=4.016+1.011*noise(s*j+1);
      if(j%4!==3)bush(m,x,z,6.91+.413*j+.872*noise(j+s),
        1.286+.298*noise(j+4),1.65+.44*noise(j+13),j+1,j%3?0x637035:0x8b8031);
      if(j%3!==1)bush(m,x,11.778+.729*j,2.09-.286*j,1.483,2.23,j+22);
      if(j>2)foliage(m,x,8.42+.764*noise(j+3),3.792+.448*noise(j*s),1.824,2.26,2.16,j+12,0x677a3e);
    }
  }
}

// The surveyed outline rounds into the ridge. The excavation photograph
// does not establish an open passage today, so the mound remains closed.
const mound=[
  [-10.53,15.4],[2,14.63],[10.94,13.72],[13.08,12.52],[14.27,10.57],[15.4,-.32],
  [15.63,-11.25],[14.4,-13.01],[12.46,-14.54],[1.93,-15.05],[-10.29,-14.53],
  [-12.23,-13.6],[-13.08,-12.17],[-13.61,-9.45],[-14.11,3.8],[-13.53,12.03],[-12.46,14.54]
];

function tumulus(m) {
  const outline=[];
  for(let j=0;j<mound.length;j++){
    const a=mound[j],b=mound[(j+1)%mound.length],d=Math.hypot(a[0]-b[0],a[1]-b[1]);
    const count=m.near?Math.ceil(d/1.99):1;
    for(let i=0;i<count;i++)outline.push(mix(a,b,i/count));
  }
  const levels=m.near?[
    [1.015,-.367,0],[.983,.164,.16],[.926,.711,.206],[.824,1.578,.294],
    [.683,2.929,.324],[.533,4.146,.37],[.394,5.043,.398],[.243,5.496,.445],[.113,5.66,.467]
  ]:[[1.016,-.38,0],[.907,.79,.21],[.609,3.55,.344],[.324,5.274,.443]];
  const shape=levels.map(([scale,h,t],j)=>outline.map(([x,z],i)=>{
    const f=14.807/Math.hypot(x-.52,z);
    const u=scale*(1+t*(f-1))+.009*noise(i*6+j*7);
    return [(x-.52)*u+.52,h+min(.129,scale*.473)*noise(i+4*j)+u*x*.011,z*u];
  }));
  const n=outline.length;
  for(let i=0;i<n;i++){
    const k=(i+1)%n;
    for(let j=0;j<levels.length-1;j++){
      const a=shape[j][i],b=shape[j][k],c=shape[j+1][k],d=shape[j+1][i];
      const col=tint(j<1?0xb2a073:0xd5deb9,.887+.061*noise(i*.65)+.041*noise(i+j*.41)+.014*j);
      quad(m,a,b,c,d,col,turf);
      if(m.near && j<6 && (i+j)%2===0){
        const t=.476+.231*noise(j*17+i+6),p=mix(mix(a,b,t),mix(d,c,t),.586);
        const h=.143+.141*abs(noise(i-j+3));
        grass(m,p[0],p[2],p[1],.284,h,i+n*j,4);
      }
    }
    m.tri(shape.at(-1)[i],shape.at(-1)[k],[.513,5.676,.131],0xd4d5aa,cell,turf);
  }
  m.block([...mound].reverse(),5.676);
}

// The small interpretive panel is an addition for orientation. The simple
// plan gives the published two rooms and narrow passage without an interior.
function panel(m,x,z,y,theta,atTemple) {
  m.frame(x,z,theta,()=>{
    const w=atTemple?1.61:2.38,d=atTemple ? .854 : 1.248,b=y+.887;
    m.rect(0,0,w+.137,.297,b+d+.142);
    for(const s of sides){
      const a=s*(w*.5-.091);
      slab(m,a,0,.273,.283,y-.33,y+.137,ledge);
      m.box(a,0,.106,.112,y+.127,b+d+.043,0x42564c);
    }
    m.box(0,0,w,.115,b,b+d,0x58746c);
    m.box(0,0,w+.111,.222,b+d,b+d+.061,0x394842);
    m.box(0,0,w+.047,.181,b-.051,b+.024,0x41564f);
    if(!m.near)return;
    if(atTemple){
      m.box(0,.056,w-.112,.048,b+.073,b+d-.067,0xd8dcd2);
      front(m,0,.109,w-.154,b+.354,.276,0xffffff,templeName);
      for(let i=0;i<2;i++){
        const c=0x6f7968,a=.679-i*.152;
        m.box(0,.107,a*2,.034,b+.173+.067*i,b+.191+.067*i,c);
      }
    }else{
      front(m,0,.085,w-.132,b+.938,.246,0xffffff,tombName);
      m.box(0,.071,w-.139,.061,b+.063,b+.893,0xe1d6b8);
      front(m,-.788,.126,.512,b+.095,.762,0xe9e7db,pigment);
      const rule=(u,v,w,h,c)=>m.box(u,.131,w,.037,b+v-h/2,b+v+h/2,c);
      const line=0x685843;
      for(const s of sides){
        rule(-.064,.482+s*.26,.516,.042,line);
        rule(.301,.482+s*.096,.224,.042,line);
        rule(.501,.482+s*.26,.269,.042,line);
        rule(.839,.482+s*.083,.448,.042,line);
        for(const t of [.17,.393,.623])rule(t,.482+s*.178,.043,.194,line);
      }
      rule(-.303,.482,.043,.546,line);
      for(const [u,v,w]of [[-.029,.122,.295],[.512,.122,.161],[.845,.157,.272]]){
        rule(u,v,w,.023,0x856e52);
      }
    }
  });
}

function fieldTrail(m,points) {
  for(let i=0;i+1<points.length;i++){
    const [x,z,w,y]=points[i],[u,v,d,h]=points[i+1];
    const a=Math.atan2(v-z,u-x),s=sin(a),c=cos(a);
    const L=[x-.235*c,y,z-.235*s],R=[u+.235*c,h,v+.235*s];
    const p=([x,y,z],width,t)=>[x-t*s*width,y-.041*t*t,z+t*c*width];
    const left=seq(3).map(j=>p(L,w*.531,j-1)),right=seq(3).map(j=>p(R,d*.531,j-1));
    for(let j=0;j<2;j++)quad(m,left[j],right[j],right[j+1],left[j+1],tint(0xddcda7,.959+.029*j),silt);
    for(const h of [0,2]){
      const l=left[h],r=right[h];
      const a=[l[0]-.411*s*(h-1),l[1]-.248,l[2]+.411*c*(h-1)];
      const b=[r[0]-.411*s*(h-1),r[1]-.248,r[2]+.411*c*(h-1)];
      quad(m,l,r,b,a,0xb7a581,silt);
    }
  }
}

// Dongam's sloping track turns across the diagonal of several 10 m cells.
// Local centre and side vector, then the actual surface at each edge
// of the walking strip (78% of the side vector) and its middle, in cm.
// The shoulders sink into the slope. Neighbouring panels share an edge.
function ridgePath(m) {
  const sections=[
    [-190,1906,-115,-8,-10,-10,-10],[-195,1977,-116,-8,-10,-10,-10],[-200,2048,-116,-8,-10,-10,-10],
    [-205,2120,-117,-8,-10,-10,-10],[-209,2191,-117,-8,-10,-10,-10],[-214,2262,-118,-8,-10,-10,-10],
    [-219,2334,-118,-8,-10,-10,-10],[-223,2405,-119,-8,-10,-10,-13],[-228,2476,-116,-30,-11,-14,-16],
    [-257,2537,-109,-52,-16,-18,-19],[-287,2597,-109,-53,-20,-22,-23],[-316,2658,-110,-53,-24,-26,-27],
    [-345,2718,-110,-55,-28,-30,-31],[-379,2784,-110,-57,-33,-34,-35],[-413,2849,-110,-57,-37,-38,-39],
    [-447,2915,-111,-57,-44,-43,-44],[-481,2980,-105,-68,-51,-47,-47],[-519,3027,-95,-78,-55,-51,-50],
    [-557,3074,-94,-77,-58,-54,-54],[-596,3120,-92,-76,-61,-58,-58],[-634,3167,-91,-74,-64,-61,-60],
    [-674,3216,-86,-70,-67,-65,-60],[-714,3265,-81,-66,-70,-66,-61],[-754,3314,-74,-63,-84,-78,-73],
    [-797,3363,-59,-52,-101,-96,-92],[-840,3412,-44,-39,-118,-115,-111],[-883,3461,-30,-26,-135,-133,-130]
  ];
  let last;
  for(const [i,[x,z,u,v,a,b,c]] of sections.entries()){
    const row=[-1,-.78,0,.78,1].map(t=>{
      const soil=t<0?a:t>0?c:b;
      const offset=i===sections.length-1?-7:abs(t)===1?-8:t===0?6:5;
      return [(x+u*t)/100,(soil+offset)/100,(z+v*t)/100];
    });
    if(last)for(let j=0;j<4;j++)
      quad(m,last[j],row[j],row[j+1],last[j+1],j===0||j===3?0xb7a581:0xd6c5a0,silt);
    last=row;
  }
}

export function sunchonDongam(m) {
  tumulus(m);
  // A line of chipped stones, partially buried along the western side.
  m.frame(-4.967,13.516,-.126,()=>{
    const broken=[
      [-2.207,-.397,1.617,1.543,.067,.765],[-.781,.294,1.563,1.473,.168,.572],
      [1.029,.278,2.313,1.282,.142,.683],[2.716,-.157,1.608,1.251,.036,.761],
      [-.971,-1.27,2.766,1.638,.657,.657],[1.172,-1.497,2.203,1.439,.711,.544]
    ];
    stones(m,broken,42,0xc7c0aa);
    footstone(m,.264,-1.597,3.511,1.976,1.229,.441,57,0xb6af9d);
  });
  orchard(m,[
    [-20.816,-11.603,-.197,8.618],[-21.18,-5.148,-.241,6.628,1],
    [20.951,-13.91,-.088,8.141],[12.847,-21.467,.03,7.813,1],
    [6.667,-21.638,-.107,8.16],[-14.594,-22.25,-.567,6.734,1],
    [15.432,22.316,-.142,6.381],[-15.616,22.168,-.158,5.449]
  ],15);
  panel(m,8.356,16.847,-.114,-.18,false);
  if(!m.near)return;
  fieldTrail(m,[[-18.37,-18.825,1.96,-.058],[-18.714,-7.677,2.15,-.092],
    [-18.181,6.11,1.955,-.061],[-18.451,15.05,2.082,-.088],[-16.967,18.635,1.958,-.061],
    [-9.735,19.101,2.193,-.093],[-1.821,19.144,2.455,-.059],[10.005,18.931,1.961,-.092],
    [17.489,18.564,2.124,-.064],[19.086,14.13,1.932,-.087],[18.671,-3.581,2.231,-.058],
    [19.009,-13.85,1.967,-.092],[17.31,-18.538,2.151,-.059],[10.061,-19.01,1.971,-.083],
    [-6.848,-18.566,1.961,-.063],[-18.58,-18.946,2.012,-.094]]);
  ridgePath(m);
  // Low patches of tufts and crushed straw leave walking room outside.
  for(let i=0;i<mound.length;i++){
    const a=mound[i],b=mound[(i+1)%mound.length];
    const n=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/.754);
    for(let j=0;j<n;j++){
      const seed=i*31+j,[u,v]=mix(a,b,(j+.27)/n);
      const t=1.049+.037*noise(seed),x=u*t,z=v*t;
      const h=.349+.199*abs(noise(seed+.13));
      if(seed%8===1)bush(m,x,z,-.183,.556,h+.121,seed,0x818242);
      grass(m,x,z,-.153,.581,h,seed,6);
    }
  }
  for(const s of sides){
    for(let j=0;j<11;j++){
      const x=s*(1.653+1.741*j),z=-21.36+.396*noise(j*s);
      grass(m,x,z,-.192,1.016,.892,j+87,12);
      if(j%4===0)bush(m,x,z,-.31,1.379,1.32,j+47);
    }
    for(let j=0;j<14;j++){
      const seed=j+29,x=s*(21.764+.446*noise(seed)),z=-16.542+j*2.718;
      if(z>18||abs(z+9)<1.5)continue;
      grass(m,x,z,-.157,.821,.753,seed,8);
      if(j%3===2)bush(m,x,z,-.207,.923,1.07,j+53);
    }
    for(let j=0;j<12;j++){
      const x=s*(8.923+j*.871),z=22.454+.658*noise(j+85);
      grass(m,x,z,-.209,.915,.843,j+28);
    }
    // Narrow cultivated ridges outside the circuit.
    for(let j=0;j<6;j++){
      const x=s*(9.443+1.041*j);
      quad(m,[x-.442,-.916,27.905],[x+.412,-.836,27.905],[x+.357,-.047,23.532],[x-.385,-.036,23.532],0xc0a378,silt);
      for(let k=0;k<4;k++)grass(m,x,23.358+k*.56,-.169-.051*k,.514,.485,k+19+j*7,5);
    }
  }
}

// Four raised, gilded syllables. Width changes along a stroke and the
// shaded side is visible from the two garden paths.
function gilding(m) {
  if(!m.near){
    front(m,0,.128,6.441,5.978,1.764,0xffffff,letters);
    return;
  }
  const oval=(x,y,w,h)=>seq(17).map(i=>[x+w*cos(TAU*i/16),y+h*sin(TAU*i/16),.92+.12*cos(TAU*i/16)]);
  const rim=[[.86,5.524,.37],[3.94,5.246,.99],[6.282,5.165,1.11],[9.55,5.053,.618]];
  const base=[[[5.137,3.36,.736],[5.092,5.218,1.11]],rim,oval(5.049,7.839,2.46,1.642)];
  const syllables=[
    [[[4.881,.361,.63],[4.338,1.364,1.12],[3.21,2.379,1.02],[.927,3.438,.29]],
      [[4.391,1.261,.79],[6.193,2.142,1.084],[8.74,3.117,.471]],...base],
    [oval(3.096,2.913,2.119,1.831),[[6.981,.312,.83],[7.37,2.16,1.08],[7.176,5.697,.847]],
      [[7.26,2.737,1.072],[9.739,2.509,.466]],[[2.65,6.437,.746],[7.286,6.215,1.05],
        [7.083,9.167,.957],[2.862,9.479,1.05],[2.65,6.295,.8]]],
    [[[8.046,.735,.591],[2.104,1.056,1.146],[2.438,3.237,.94],
      [5.43,3.087,.871],[8.167,2.588,.462]],...base],
    [[[1.639,.914,.485],[7.781,.768,1.12],[7.527,3.294,.66]],
      [[.722,4.135,.47],[4.681,3.869,1.178],[9.279,3.701,.56]],
      [[4.723,4.057,1],[4.559,5.929,.96]],[[1.877,6.123,.599],[7.438,5.831,1.024],[7.325,7.502,.947],
        [2.574,7.873,1.076],[2.769,9.368,.905],[7.958,9.073,.438]]]
  ];
  for(const [j,rows]of syllables.entries()){
    const point=([x,y],z)=>[(j-1.5)*1.593+.138*(x-5)+.018*(5-y),7.414-.119*y,z];
    for(const path of rows){
      const pairs=path.map((p,i)=>{
        const a=point(path[i?i-1:0],0),b=point(path[min(i+1,path.length-1)],0);
        const g=Math.atan2(b[1]-a[1],b[0]-a[0]),w=.067*p[2],[x,y]=point(p,0);
        return sides.map(s=>[x-s*w*sin(g),y+s*w*cos(g),.2]);
      });
      for(let i=1;i<pairs.length;i++){
        const [a,b]=pairs[i-1],[d,c]=pairs[i];
        m.face(a,b,c,d,tint(0xf6c652,1+.057*noise(i+5*j)));
        const rear=p=>[p[0]+.025,p[1]-.035,.116];
        for(const [p,q]of [[a,d],[b,c],...(i===1?[[a,b]]:[]),...(i===pairs.length-1?[[c,d]]:[])])
          m.face(p,q,rear(q),rear(p),0x906728);
      }
    }
  }
}

function door(m) {
  const h=1.023;
  m.box(0,-3.996,7.031,3.33,h,6.728,0x88897e);
  m.rect(0,-5.52,7.168,6.811,8.09);
  for(const s of sides){
    const x=s*1.954;
    m.box(s*2.603,-2.33,1.413,.133,h,5.758,0xbdbdb1);
    m.box(s*1.842,-2.27,.165,.224,h,4.155,0x54534f);
    m.box(.885*s,-2.287,1.741,.138,h,4.049,0x797972);
    if(!m.near)continue;
    for(let i=0;i<5;i++)front(m,.884*s,-2.206,1.658,h+.011+i*.597,.573,tint(0x9b9b92,1+.026*noise(i)),lime);
    m.box(s*.038,-2.179,.037,.08,h,4.03,0x525348);
    for(let j=0;j<3;j++)m.box(s*1.778,-2.143,.128,.101,h+.319+j*1.17,h+.564+j*1.17,0x68614d);
    for(let i=0;i<=12;i++){
      const a=PI*(.071+i*.858/12),b=PI*(.071+(i+1)*.858/12);
      const pt=t=>[s*.412*sin(t),2.161+.434*cos(t),-2.037];
      if(i<12)m.beam(pt(a),pt(b),.053,0xb0a070,6);
      if(!i||i===12)m.beam(pt(a),[s*.137,pt(a)[1],-2.207],.067,0x7c714e,5);
    }
    m.box(x,-2.162,.064,.142,h,4.361,0xd5d4bc);
  }
  m.box(0,-2.215,3.894,.19,4.052,4.246,0x5f5e55);
  m.box(0,-2.289,4.332,.343,4.223,4.447,0xb8b7a6);
  m.box(0,-1.395,6.195,1.964,5.507,5.762,0xb4b2a3);
  m.box(0,-1.359,6.384,1.579,5.411,5.572,0xa3a394);
  m.box(0,-1.323,6.293,1.141,5.402,5.517,0xd7d5bf);
}

function portal(m) {
  const h=1.023,c=0xdad7d2,w=2.563,top=7.968;
  for(const s of sides){
    const x=4.464*s;
    slab(m,x,-2.021,w,4.09,-1,top,c);
    m.rect(x,-2.007,w,4.144,top);
    slab(m,x,-.047,w+.065,.225,h,5.828,tint(c,1.051));
    m.box(s*3.141,-1.178,.18,2.102,h,5.621,0xb2b3a8);
    m.box(s*3.103,-1.203,.147,1.431,h,5.521,0x9a9e92);
    if(m.near){
      for(let j=0;j<5;j++){
        const a=.213+1.099*j;
        front(m,x,.093,w+.057,a,.024,0xc3bfb4);
      }
      m.box(s*3.237,.057,.141,.187,h,5.841,0xe2dfd9);
    }
  }
  slab(m,0,-1.967,6.365,3.959,5.664,top,c);
  slab(m,0,-.074,11.561,.354,5.783,top-.073,0xe8e2da);
  m.box(0,.06,6.676,.21,5.589,5.784,0xe6e4d9);
  m.box(0,.074,6.576,.237,5.556,5.62,0xc0bfb3);
  m.box(0,-.175,11.611,.71,7.913,8.062,0xd6d3c9);
  m.rect(0,-1.59,6.391,3.612,top,5.527);
  gilding(m);
  door(m);
  // A narrow, irregular outcrop edges the smooth concrete on the right.
  const edge=[
    [5.561,.222,.042],[5.605,2.638,.071],[5.572,4.239,.063],[5.552,5.561,.06],
    [5.461,6.189,.115],[5.114,6.672,.133],[4.514,6.839,.142],[4.18,7.309,.162],
    [4.358,7.704,.151],[4.858,8.341,.329],[5.186,8.553,.288],[6.084,8.404,.314],
    [6.841,7.792,.346],[7.662,6.395,.232],[7.318,5.015,.413],[7.611,3.524,.17],[8.304,-.11,.179]
  ];
  for(let i=1;i<edge.length;i++)m.tri(edge[i-1],edge[i],[5.961,6.964,.68],0xd6d2c8,cell,stone);
  for(let i=1;i<edge.length;i++){
    const a=edge[i-1],b=edge[i];
    quad(m,a,b,[b[0],b[1]-.431,-2.768],[a[0],a[1]-.431,-2.768],0xbab5ac,stone);
  }
  m.block([[5.511,-4.475],[8.427,-4.475],[8.119,.42],[5.511,.35]],8.542);
  orchard(m,[
    [-13.651,-7.541,1.05,9.85],[-10.778,-9.228,2.31,10.05,1],[-5.22,-10.259,1.687,10.437],
    [-2.477,-11.671,2.815,10.386],[2.171,-10.06,1.564,10.916],[7.416,-10.92,1.683,11.998],
    [11.627,-6.739,.762,9.723],[15.612,-3.82,.584,7.345,1]
  ],62);
  const stonesAround=[
    [-7.675,-2.963,6.019,4.687,-.14,7.596],[-11.346,-1.61,5.117,5.616,-.074,6.132],
    [-14.273,1.549,5.63,5.669,-.029,3.758],[8.048,-3.715,5.039,7.067,-.189,7.514],
    [11.757,-1.737,5.749,6.167,-.061,5.958],[14.381,1.004,6.164,6.452,.036,3.452],
    [-3.729,-5.897,6.532,5.427,.673,7.393],[1.41,-5.824,6.442,5.31,.828,7.619],[5.734,-6.833,5.3,6.142,.817,7.187]
  ];
  stones(m,stonesAround,92,0xbab5a2);
  if(!m.near)return;
  for(const s of sides){
    for(let i=0;i<8;i++){
      const x=s*(6.627+1.227*i);
      bush(m,x,1.13+.624*noise(i+56),.288+.374*noise(i+62),1.295,2.039,i+28);
      foliage(m,x,-1.341+.686*noise(i+3),5.426-.426*i,1.274,1.232,1.784,i,0x5d7b3c);
    }
  }
}

function borderTrees(m) {
  for(const s of sides){
    // The upper garden is kept off the central axis of the steps.
    const x=5.356*s,z=3.394;
    m.disc(x,z,.832,.889,1.106,0xa9a798,12);
    m.disc(x,z,.747,1.101,1.152,soil,12);
    m.disc(x,z,.123,1.135,4.418,0x665334,7);
    m.rect(x,z,2.916,2.126,4.845);
    for(let i=0;i<(m.near?5:3);i++){
      const y=2.357+i*.621,dx=.278*cos(3.67*i);
      if(m.near)m.beam([x,y-.369,z],[x+dx,y,z-.088],.119,bark,5);
      foliage(m,x+dx,z-.088,y,1.231-i*.078,.834,.751,60+i,0x517735);
    }
    tree(m,13.92*s,9.418,.114,7.429,32+(s+1)/2,true);
    if(!m.near)continue;
    for(let j=0;j<16;j++){
      const a=TAU*j/16;
      grass(m,x+.517*cos(a),z+.517*sin(a),1.124,.217,.273,j+46,4);
    }
    dressedWall(m,s*8.863,4.067,5.881,.479,-.47,.595);
    m.rect(s*8.863,4.067,5.871,.528,.775);
    m.rect(s*5.551,1.031,1.181,2.183,2.65);
    for(let j=0;j<6;j++)bush(m,s*(6.879+j*1.077),3.564,.38,.884,1.242,j+10);
    m.rect(s*5.348,6.121,1.411,1.152,1.776);
    for(let j=0;j<8;j++)grass(m,s*(6.624+.826*j),4.611,-.149,.625,.692,j+77);
  }
  orchard(m,[[-12.112,19.399,-.066,6.229],[-8.413,20.21,-.105,5.867,1],
    [9.281,22.843,-.226,6.038,1],[14.441,24.282,-.359,6.129]],28);
  if(!m.near)return;
  // Follow the two garden polygons on the approach. Only the edges closest
  // to the portal are modelled. The central path continues to the road.
  for(const [i,[x,z,w,r]]of [[-11.09,18.129,11.181,-.044],[11.349,21.773,12.106,.101]].entries()){
    m.frame(x,z,r,()=>{
      m.box(0,0,w,.223,-.693,.158,0xb2ad9e);
      m.rect(0,0,w,.25,.183);
      const n=round(w/.744);
      for(let j=0;j<n;j++){
        const t=(j+.5)*w/n-w*.5;
        foliage(m,t,.508,.266,.773,.55,.53,j+38,i?0x698036:0x527036);
        if(j%2)grass(m,t,.379,.347,.437,.541,j+28);
        if(j%3===0)foliage(m,t,.548,.827,.363,.276,.242,j+12,j%2?0xb68e39:0xac5231);
      }
    });
  }
}

export function kaechonSongam(m) {
  portal(m);
  const h=1.023;
  terrace(m,0,1.993,12.056,8.881,-1.28,h,0xc5bda8,0xb7afa1);
  terrace(m,0,12.194,24.771,6.891,-.735,.019,0xc3bba9,0xada99d);
  if(m.near){
    stairs(m,0,6.434,9.297,2.314,h,.019,6,0xd0cbbd);
    for(const s of sides){
      m.box(5.323*s,7.568,1.324,2.264,-.391,.417,0xb8ad96);
      m.rect(5.323*s,7.548,1.344,2.313,1.857);
      slab(m,s*5.315,6.961,1.32,1.069,.398,.973,0xc7bfa8);
      for(let i=0;i<3;i++)bush(m,s*5.343,6.048+.648*i,.765,.631,.654,17+i,0x688446);
      m.box(0,s*2.167+12.184,24.61,.029,.022,.038,0x847d6f);
    }
    for(let i=0;i<13;i++){
      const x=(i-6)*1.896;
      m.box(x,12.194,.027,6.837,.021,.041,0x8f877a);
    }
    fieldTrail(m,[[0,15.736,6.369,-.009],[.337,23.218,6.917,-.074],[.076,28.843,7.35,-.16],[1.14,32.131,7.418,-.808]]);
  }else quad(m,[-4.77,h,6.434],[4.77,h,6.434],[4.77,.019,8.748],[-4.77,.019,8.748],0xcac3b5);
  borderTrees(m);
}

// Wonmyong. The main eaves run over four unequal-looking timber bays
// and a separate pair of white wall bays to the right. The end hips turn
// into a small gable. The rafter tails follow the swept corners in 3D.
function templeRoof(m,w,d,y,rise,large) {
  const W=w*.5+(large?1.388:1.087),D=d*.5+(large?1.499:1.216);
  const lift=large ? .655 : .489,hip=.611,hipW=D*.557;
  const profile=m.near?[0,.145,.352,hip,.822,1]:[0,.324,hip,1];
  function tile(u,t,s) {
    const v=abs(u)**4;
    const end=1-min(1,t/hip);
    return [u*(W-hipW*(1-end**1.27)),y+rise*(.416*t+.584*t*t)+lift*v*(1-.628*t),
      s*(1-t)*(D+.169*v*(1-t))];
  }
  const corner=(v,t,s)=>{
    const [x,h,z]=tile(s,t,1);
    const a=(1-v*v)*(1-t/hip)**2;
    return [x-s*.155*a,h-lift*.728*a,v*z];
  };
  const span=(curve,t,n)=>seq(n+1).map(i=>curve(2*i/n-1,t));
  const count=m.near?(large?14:8):(large?6:4);
  const soffit=(q,s)=>[q[0]*.921,q[1]-.693-s*.118,q[2]*.713];

  function rows(curve,n,levels,frontSide) {
    let old=span(curve,0,n);
    const eave=old;
    for(let j=1;j<levels.length;j++){
      const row=span(curve,levels[j],n);
      for(let i=0;i<n;i++){
        const c=tint(0xe6e6e1,.97+.045*noise(i+3*j));
        quad(m,old[i],old[i+1],row[i+1],row[i],c,tiles);
      }
      old=row;
    }
    for(let i=0;i<n;i++){
      const a=eave[i],b=eave[i+1],c=at(a,a[1]-.137),d=at(b,b[1]-.137);
      m.face(a,b,d,c,0x323431);
      if(!m.near)continue;
      const u=at(c,c[1]-.196),v=at(d,d[1]-.196);
      quad(m,c,d,v,u,0xe6b897,paint);
      quad(m,u,v,soffit(b,.6),soffit(a,.6),0xbf926b,peony);
    }
    if(!m.near)return;
    const ribs=n*5;
    for(let i=0;i<ribs;i++){
      const u=(i+.48)*2/ribs-1;
      const a=curve(u,0),b=curve(u,.139);
      const dx=b[0]-a[0],dz=b[2]-a[2],inv=.059/Math.hypot(dx,dz);
      // Shadow down one side of the curved cover tile and a pale lip on
      // the other. A small bevel makes the edge legible at ground level.
      if(frontSide||i%2===0){
        let p=null;
        for(const t of levels){
          const q=curve(u,t),r=[q[0]+dz*inv,q[1]+.022,q[2]-dx*inv];
          const l=[q[0]-dz*inv,q[1]+.022,q[2]+dx*inv],tip=at(q,q[1]+.084);
          if(p){m.face(p[0],p[1],tip,l,0x5e6261);m.face(p[1],p[2],r,tip,0x3a3e42);}
          if(!p){
            const e=at(q,q[1]-.041);
            m.tri(l,tip,e,0x9b9b90);m.tri(tip,r,e,0x696865);
          }
          p=[l,tip,r];
        }
      }
      if(!frontSide&&i%2)continue;
      const head=at(a,a[1]-.26),foot=soffit(a,.66);
      m.beam(head,foot,.13,0x835133);
      const px=[head[0]-1.018*dz*inv,head[1]-.107,head[2]+1.018*dx*inv];
      const py=[head[0]+1.017*dz*inv,head[1]-.107,head[2]-1.017*dx*inv];
      const tail=at(foot,foot[1]-.106);
      quad(m,[tail[0]-dz*inv,tail[1],tail[2]+dx*inv],
        [tail[0]+dz*inv,tail[1],tail[2]-dx*inv],py,px,0xeab982,paint);
    }
  }

  for(const s of sides){
    rows((u,t)=>tile(u,t,s),count,profile,s===1);
    rows((v,t)=>corner(v,t,s),m.near?(large?7:5):3,profile.filter(t=>t<=hip),false);
    const u=tile(s,hip,1),v=tile(s,hip,-1),crest=tile(s,1,1);
    const outer=p=>[p[0]+s*.064,p[1],p[2]];
    const center=at(mix(u,v,.5),u[1]-.038);
    // The gable has no horizontal seam above the two spreading corner ridges.
    for(const end of sides){
      const e=tile(s,hip,end),f=tile(s,.822,end);
      m.tri(e,f,center,plaster);
      m.tri(f,crest,center,tint(plaster,.815));
      if(m.near){
        m.beam(outer(e),outer(f),.151,umber);
        m.beam(outer(f),outer(crest),.152,umber);
      }
    }
    if(m.near){
      m.beam(outer(u),outer(v),.18,umber);
      m.beam(outer(center),outer(crest),.14,vermilion);
    }
    for(const end of sides){
      let old;
      for(const t of profile.filter(q=>q<=hip)){
        const a=tile(s,t,end),p=at(a,a[1]+.132);
        if(old)m.beam(old,p,m.near ? .192 : .146,0x73746d,m.near?6:4);
        old=p;
      }
      if(m.near){
        const p=tile(s,0,end),a=at(p,p[1]+.125);
        m.beam(a,[a[0]+.119*s,a[1]+.158,a[2]+.127*end],.178,0x8c8871,6);
      }
    }
  }
  const n=m.near?16:6;
  for(let i=0;i<n;i++){
    const top=j=>{const a=tile(2*j/n-1,1,1);return at(a,a[1]+.122);};
    m.beam(top(i),top(i+1),m.near ? .212 : .147,0x777971,m.near?6:4);
    if(m.near&&(i===0||i===n-1)){
      const p=top(i===0?i:i+1),s=i===0?-1:1;
      m.beam(p,[p[0]+s*.127,p[1]+.219,0],.201,0x6b6d63,6);
    }
  }

  // Keep a dark enclosed soffit even when the underside is viewed from
  // behind the side hall or from right next to the columns.
  m.box(0,0,w+.176,d+.227,y-.869,y+.264,0x633d2b);
}

function pillar(m,x,z,base,h,frontRow,large) {
  const r=large ? .181 : .141,cap=base+h;
  if(!m.near){
    m.box(x,z,r*1.66,r*1.64,base,cap+.323,vermilion);return;
  }
  m.ring(x,z,r*1.46,r*1.46,base,r*1.34,r*1.34,base+.154,0xaaa18d,8);
  m.ring(x,z,r,r,base+.146,r*.877,r*.877,cap,0xac502d,9);
  m.box(x,z,.434,.414,cap-.137,cap+.078,0x783a25);
  m.box(x,z,.592,.48,cap+.011,cap+.147,0x8c5535);
  if(!frontRow)return;
  for(const s of sides){
    const a=[x+s*.171,cap-.094,z+.214],b=[x+s*.411,cap+.017,z+.257],
      d=[x+s*.556,cap+.196,z+.303];
    m.beam(a,b,.124,0x81553d);
    m.beam(b,d,.138,0x9e7250);
  }
  for(let i=0;i<3;i++){
    const d=.491+.172*i,y=cap+.064+.123*i;
    const a=[x-.094,y,z+.085],b=[x-.094,y+.084,z+d],c=[x-.094,y+.166,z+d+.098],p=[x-.094,y+.132,z+.085];
    const shift=([x,y,z])=>[x+.188,y,z];
    for(const side of [false,true]){
      const shape=[a,b,c,p].map(q=>side?shift(q):q);
      quad(m,...shape,0xe7b878,peony);
    }
    m.face(a,b,shift(b),shift(a),0x7b452b);
    m.face(b,c,shift(c),shift(b),0xb37845);
    const u=z+d-.076;
    m.box(x,u,.565,.197,y+.141,y+.272,0x8b4934);
    front(m,x,u+.125,.587,y+.147,.127,0xedd7ab,paint);
  }
}

function shutters(m,x,z,y,w,h,blue) {
  const count=w>1.17?2:1;
  const panel=w/count;
  m.box(x,z,w,.087,y,y+h,0x854327);
  if(!m.near)return;
  for(let i=0;i<count;i++){
    const a=x-w/2+panel*(.5+i);
    front(m,a,z+.067,panel-.091,y+.111,h-.243,0xf7dda0,paper);
    for(const s of sides){
      const u=a+s*(panel*.5-.058);
      m.box(u,z+.077,.078,.062,y+.055,y+h-.066,0x915131);
      if(h>1.5)m.box(u,z+.066,.122,.057,y+.041,y+.241,0x643b20);
    }
    if(h>1.5&&blue){
      m.box(a,z+.082,panel-.12,.063,y+.157,y+.473,0x91aaa6);
      m.box(a,z+.094,panel-.116,.076,y+.474,y+.555,0x784028);
    }
    if(count>1){
      const u=a+(i?-.333:.333)*panel;
      m.box(u,z+.114,.072,.067,y+.931,y+1.051,0x584124);
    }
  }
}

function timberHall(m,large) {
  const w=large?14.8:7.72,d=large?5.82:4.45,base=large?1.186:.627;
  const h=large?2.669:2.452,y=base+h;
  const eave=y+(large ? .942 : .815);
  const grid=large?[-7.4,-4.66,-1.92,.82,3.56,5.48,7.4]:[-3.86,-1.284,1.284,3.86];
  const z=d/2;
  m.box(0,-.034,w-.099,d-.179,base-.116,y+.284,large?0xe7d7b6:0xdfca9d);
  m.rect(0,-.043,w+.317,d+.273,eave+.587);
  templeRoof(m,w,d,eave,large?2.071:1.644,large);
  for(const s of sides){
    const u=s*z;
    m.box(0,u,w+.261,.224,y-.231,y+.198,umber);
    if(m.near){
      m.box(0,u,w+.297,.231,base+.109,base+.237,0x854225);
      m.box(0,u,w+.287,.249,y-.445,y-.327,0x744b31);
      m.box(s*w/2,-.067,.189,d+.219,y-.302,y+.147,umber);
      m.box(s*w/2,-.062,.169,d+.187,base+.146,base+.253,0x955237);
      for(let i=1;i<3;i++)m.box(s*w/2,d*(i/3-.5),.155,.155,base,y,0x80452e);
      m.box(s*w/2,-.063,.126,d+.139,base+1.112,base+1.231,0x995531);
    }
    for(let i=0;i<grid.length;i++){
      const x=grid[i];
      if((!large||i<=4)&&s===1)pillar(m,x,u,base,h,true,large);
      else m.box(x,u,.146,.171,base,y+.166,0x8f452d);
      if(i===0)continue;
      const left=grid[i-1],width=x-left,center=(x+left)*.5;
      if(m.near&&s===1){
        front(m,center,z+.136,width-.233,y-.311,.369,0xedd7b7,paint);
        front(m,center,z+.131,width-.117,y+.11,.181,0xb39972,peony);
      }
      if(s!==1)continue;
      if(m.near){
        front(m,center,u-.111,width-.157,y-.443,.187,0xbea885);
        m.box(center,u-.035,width-.167,.109,y-.504,y-.446,0x8a4e36);
      }
      if(large&&i>=5){
        m.box(center,u-.053,width,.188,base+1.118,base+1.242,0x81442e);
      }else if(large&&i===1){
        shutters(m,center,u-.118,base+.389,1.041,1.4,false);
      }else{
        const adapt=large&&i!==3;
        if(m.near&&adapt){
          for(const f of sides)m.box(center+.85*f,u-.125,.327,.131,base+.161,y-.372,0x9faeaa);
        }
        shutters(m,center,u-.081,base+.131,large?1.431:1.631,h-.471,adapt);
      }
    }
  }
}

function wonmyongCourt(m) {
  const open=.036;
  terrace(m,0,2.143,32.331,18.414,-1.342,open,0xe4d7bc,0x9c8863,silt);
  const raised=(x,z,large)=>{
    const w=large?15.912:8.717,d=large?8.619:6.457;
    const top=large?1.186:.627,cz=z+(large ? .459 : .246);
    const end=cz+d/2,a=large?3.72:x;
    terrace(m,x,cz,w,d,.023,top,0xcac1ac,0xcebe9e);
    if(m.near){
      const span=large?2.593:2.028;
      stairs(m,a,end,span,large?2.45:1.451,top,open,large?7:4,0xc5bca6);
      for(const s of sides){
        const c=large ? .238 : .133;
        const h=top-.163;
        slab(m,x+s*(w*.5-.05),cz,.189,d+.15,top-.197,top+.028,ledge);
        const p=s===1?x+w*.5:x-w*.5,q=a+s*span*.5;
        m.box((p+q)*.5,end,abs(p-q),.123,h,top+.023,0xd4c5a5);
        const run=large?2.299:1.212;
        const shoulder=q+s*.124;
        m.rect(shoulder,end+run*.5,.183,run,top);
        const v=large?4:3;
        for(let j=0;j<v;j++){
          slab(m,shoulder,end+run*(j+.5)/v,.187,run/v,.03,
            top-(j+.4)*(top-open)/v,0xb7ac95);
        }
        if(large) {
          const start=q+s*.027;
          slab(m,start+s*c,end-.023,c*2,.348,.021,h,tint(ledge,.84));
          slab(m,start+s*c,end-.045,c*2+.036,.391,h,top+.043,ledge);
        }
      }
      for(let i=0;i<(large?13:6);i++){
        const u=x+(i+.5-(large?6.5:3))*1.145;
        if(abs(u-a)<1.712)continue;
        const v=(large ? .77 : .29)*(.55+.37*noise(i+12));
        front(m,u,end+.019,.856+.24*noise(i),open,v,tint(0xbdad88,1+.094*noise(13*i)),lime);
      }
    }
    m.frame(x,z,0,()=>timberHall(m,large));
  };
  raised(4.27,-.931,true);
  raised(-10.139,-2.589,false);
  // Two banks of fieldstone on either side of the stair from the fields.
  for(const [s,x,w]of [[-1,-10.461,11.162],[1,7.113,17.956]]){
    m.box(x,11.39,w,.541,-1.536,.081,0x7e745e);
    if(!m.near)continue;
    const count=round(w/.812);
    for(let i=0;i<count;i++){
      const u=x+(i+.5-count*.5)*w/count,h=.21+.073*noise(i+17);
      footstone(m,u,11.559,w/count*1.279,.776,-.281,h+.195,i+28,0xb5ab93,false);
      front(m,u,11.712,w/count,-1.453,.994,0xb6a58e,courses);
      if(i%2===0)grass(m,u,11.697,-.172,.568,.336,i+48);
    }
    if(s===1)panel(m,14.141,7.416,open,-.297,true);
  }
  if(!m.near)return;
  stairs(m,-3.43,11.35,2.593,4.738,open,-.696,5,0xb0a080);
  front(m,-3.43,16.088,2.593,-.834,.138,0x938167);
  terrace(m,-3.43,16.842,3.233,1.508,-1.334,-.834,0xc7b68f,0xb5a883,silt);
  for(const s of sides){
    m.rect(-3.43+s*1.575,13.527,.424,4.295,.336);
    m.frame(-3.43+s*1.521,13.745,PI*.5,()=>{
      for(let j=0;j<6;j++){
        const u=-2.034+.811*j;
        footstone(m,u,0,.876,.519,-.187-j*.135,.316,14+j,0xb0a789,false);
      }
    });
  }
  dressedWall(m,-10.232,-7.451,10.627,.866,-.792,1.295);
  m.rect(-10.232,-7.451,10.627,.902,1.459);
  dressedWall(m,5.688,-7.365,17.558,.818,-.848,1.338);
  m.rect(5.688,-7.365,17.563,.912,1.501);
}

// Seen below the front court are two small, terraced fields with corn
// and irregular patches of dried vegetation rather than formal parterres.
function fields(m) {
  if(!m.near)return;
  for(const s of sides){
    const start=s===1 ? .082 : -6.338;
    const edge=s===1?14.72:-14.497;
    const N=s===1?12:7;
    for(let j=0;j<N;j++){
      const x=start+(edge-start)*(j+.5)/N;
      for(let i=0;i<2;i++){
        const z=14.407+6.721*i,t=-.196-.792*i;
        const u=(edge-start)/(N*2)*.938;
        const a=[x-u,t-.729,z+4.383],b=[x+u,t-.725,z+4.383];
        const c=[x+u,t-.13,z-.666],d=[x-u,t-.115,z-.666];
        quad(m,a,b,c,d,tint(soil,1+.159*noise(j+i)),silt);
        for(let k=0;k<4;k++){
          const p=z+.452+k*1.208;
          const h=t-.311-.135*k;
          const id=i*119+j*7+k;
          if(i===1&&s===-1&&j===0)continue;
          if(k%2===0||i===1)grass(m,x+.174*noise(id),p,h-.038,.567,.721+.197*noise(id+.419),id,4);
          if(j%3!==1||k%2!==1)continue;
          const tip=[x+.079*noise(id),h+1.13+.093*noise(j+8),p+.095*noise(i)];
          m.beam([x,h-.114,p],tip,.041,0x958141);
          for(let t=0;t<4;t++){
            const a=t*PI*.716+j,sx=.315*cos(a),sz=.315*sin(a);
            const q=[x,h+.29+t*.193,p];
            m.tri([q[0]-sz*.148,q[1],q[2]+sx*.148],[q[0]+sz*.148,q[1]+.099,q[2]-sx*.148],
              [q[0]+sx,q[1]+.4,q[2]+sz],t%2===0?0xab9b55:0x8a8b41);
          }
        }
      }
    }
    const x=(start+edge)*.5,w=abs(edge-start);
    dressedWall(m,x,20.27,w,.448,-2.181,-1.102);
    m.rect(x,20.27,w,.49,-.937);
  }
}

export function huichonWonmyong(m) {
  wonmyongCourt(m);
  orchard(m,[
    [-16.951,-3.136,-.159,8.12],[-15.968,-8.274,.25,9.243,1],
    [-11.93,-11.274,.982,8.158],[-7.856,-11.751,1.149,9.533],
    [-4.611,-8.91,.41,8.776,1],[.48,-11.816,1.366,9.277],
    [4.837,-10.366,.741,7.889,1],[7.651,-11.994,.885,10.292],
    [11.533,-9.533,.497,8.322],[15.431,-8.312,.166,10.234],
    [17.437,-2.838,-.19,8.521,1],[-17.87,8.164,-.327,8.277],
    [17.986,5.713,-.116,8.326],[15.386,18.309,-1.534,8.547],
    [-13.916,24.031,-1.852,7.736]
  ],56);
  if(!m.near)return;
  for(const [j,[x,z,r,h]]of [
    [-1.345,4.257,.747,.917],[1.315,4.002,.412,.493],[10.462,4.036,.926,.863],
    [12.963,1.847,1.001,1.131],[-13.337,1.912,.669,.612],
    [-8.029,1.665,.688,.672],[-4.926,-4.061,.606,1.35],
    [-15.118,4.487,.951,1.295],[14.224,1.215,1.377,1.484]
  ].entries()){
    bush(m,x,z,.047,r,h,16+j);
    m.rect(x,z,1.951*r,1.754*r,.091+max(h,.553));
  }
  for(const s of sides){
    for(let j=0;j<11;j++){
      const x=s*(14.031+noise(j+s)*1.272),z=9.26-1.638*j;
      grass(m,x,z,.033,.456,.179+noise(j)*.043,48+j);
    }
    for(let j=0;j<7;j++){
      const x=s*(6.522+1.323*j);
      grass(m,x,11.014,.023,.508,.175+noise(j+13)*.046,51+j);
    }
  }
  fields(m);
  fieldTrail(m,[[-3.43,17.78,2.227,-.957],[-3.354,20.11,2.624,-1.199],
    [-3.188,23.44,2.706,-1.601],[-4.151,26.428,2.497,-1.852],[-4.663,29.11,2.447,-2.355]]);
}
