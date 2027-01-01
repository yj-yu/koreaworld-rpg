// Sariwon. Georeferenced exteriors, with roof sections, finish colours
// and unseen elevations estimated from ground and hilltop photographs.
import { PI, TAU, sin, cos, mix, tint, TEX } from './model-kit.mjs';

const both=[-1,1],iron=0x38463d,clay=0x904236,walnut=0x683828;
const pine=0x325b50,linen=0xeae1cb,chalk=0xede8d8,granite=0xc4bba7;
const plinth=0x999887,slate=0x555d60,russet=0x8a4e39;
const variation=n=>{const a=sin(n*34.54+7.86)*487.45;return a-Math.floor(a);};
const rise=([x,y,z],d)=>[x,y+d,z];
function crop(x,y,w,h){
  const p=(a,b)=>[(a/256-.009)/.982,1-(b/256-.009)/.982];
  return [p(x,y+h),p(x+w,y+h),p(x+w,y),p(x,y)];
}
const title=crop(4,4,98,37),cliffText=crop(108,4,40,78),crest=crop(156,4,96,88);
const flora=crop(4,49,98,28),bays=crop(4,86,144,29),ends=crop(4,122,144,23);
const boards=crop(4,151,144,39),pierced=crop(4,196,144,20),tiles=crop(4,222,144,30);
const wayfinding=crop(156,99,96,62),leaf=crop(156,168,96,41),beamEnd=crop(156,216,96,36);

const lattice=crop(190.5,176.5,61,23),inscription=crop(208.5,202.5,43,47);
const signs=[crop(4.5,176.5,68,23),crop(75.5,176.5,54,23),crop(132.5,176.5,55,23)];
const scenes=[4,55,106,157].map(x=>crop(x+.6,202.6,47.8,46.8));
function picture(m,x,z,w,y,t,uv,c=0xffffff){
  m.face([x-w/2,y,z],[x+w/2,y,z],[x+w/2,t,z],[x-w/2,t,z],c,TEX.rim,uv);
}

function panel(m,x,z,w,y,t,uv,c=0xffffff){
  m.face([x-w/2,y,z],[x+w/2,y,z],[x+w/2,t,z],[x-w/2,t,z],c,TEX.dorm,uv);
}

function deck(m,x,z,w,d,b,y,c,mat=TEX.paving){
  m.box(x,z,w,d,b,m.near && mat?y-.022:y,c,m.near && mat!==boards?TEX.stone:0,.96,.41);
  m.tread(x,z,w,d,y);
  if(!m.near||!mat)return;
  const p=(a,h)=>[x+(a-.5)*w,y,z+(.5-h)*d];
  if(mat!==boards)m.wall(p(0,0),p(1,0),p(0,1),p(1,1),c,mat,w/1.293,d/.966);
  else {
    const nx=Math.ceil(w/3.64),nz=Math.ceil(d/1.53);
    for(let i=0;i<nx;i++)for(let j=0;j<nz;j++)
      m.face(p(i/nx,j/nz),p((i+1)/nx,j/nz),p((i+1)/nx,(j+1)/nz),p(i/nx,(j+1)/nz),0xfff1e2,TEX.dorm,boards);
  }
}

// Descend along +z. The contact planes follow each visible tread.
function flight(m,x,z,w,t,b,n,d,curb=false){
  const each=(t-b)/n,run=d/n;
  if(m.near)for(let i=0;i<n;i++){
    const h=t-i*each;
    m.box(x,z+(i+.5)*run,w,run,b-.184,h,tint(granite,i%2?.99:.949));
    m.tread(x,z+(i+.5)*run,w,run,h);
    m.box(x,z+(i+1)*run,w,.052,h-.073,h,linen);
  }else{
    const p=(s,r)=>[x+s*w/2,t+(b-t)*r,z+d*r];
    m.face(p(-1,0),p(-1,1),p(1,1),p(1,0),granite);
    for(const s of both)m.tri(p(s,0),[x+s*w/2,b,z],p(s,1),plinth);
  }
  if(curb)for(const s of both){
    const u=x+s*(w/2+.103);
    m.beam([u,t+.078,z],[u,b+.078,z+d],.218,linen);
    m.rect(u,z+d/2,.218,d+.058,t+.183,b-.186);
    m.tri([u,t,z],[u,b-.15,z],[u,b,z+d],plinth);
  }
}

function bush(m,x,z,y,r,k){
  const c=tint(0x627338,.71+.53*variation(k));
  m.ring(x,z,.56*r,.42*r,y,r,.79*r,y+.436*r,c,7,null);
  m.ring(x,z,r,.79*r,y+.436*r,.47*r,.42*r,y+1.08*r,tint(c,1.08),7);
  if(m.near)for(let i=0;i<4;i++){
    const a=i*PI/2+.472;
    m.ring(x+.51*r*cos(a),z+.39*r*sin(a),.5*r,.45*r,y+.56*r,.25*r,.23*r,y+(.93+.31*variation(i+k))*r,tint(c,1.2),6);
  }
  if(r>.54)m.rect(x,z,1.88*r,1.65*r,y+r*1.12);
}

// Irregular pine and deciduous crowns cover the two sides of the
// stairway. Roots extend below the local slopes at the DEM joins.
function grove(m,x,z,b,h,seed,pineTree=false){
  const canopy=fn=>pineTree?fn():m.foliage(fn);
  const trunk=0x654734;
  if(!m.near){
    m.box(x,z,.27,.27,b-1.28,b+h*.75,trunk);
    canopy(()=>m.ring(x,z,.335*h,.305*h,b+h*.542,.216*h,.204*h,b+h*1.028,pineTree?0x455f42:0x697b43,6));
    return;
  }
  m.disc(x,z,.168,b-1.32,b+h*.77,trunk,6);
  m.rect(x,z,.346,.346,b+h*.7);
  const n=m.near?5:2;
  for(let i=0;i<n;i++){
    const a=seed+i*2.407,span=i?h*.241:0;
    const u=x+span*cos(a),v=z+span*sin(a),y=b+h*(i?.61+.16*variation(seed-i):.852);
    const r=h*(i?.238:.292),c=tint(pineTree?0x476547:0x728349,.74+.51*variation(seed+i));
    if(m.near&&i)m.beam([x,b+h*.431,z],[u,y,v],.126,trunk);
    canopy(()=>{
      m.ring(u,v,r*.538,r*.491,y-.45*r,r,.883*r,y,c,7,null,a);
      m.ring(u,v,r,.883*r,y,r*.479,r*.457,y+(pineTree?.562:.842)*r,tint(c,1.17),7,tint(c,1.26),a);
    });
  }
}

function post(m,x,z,b,h,r,c){
  if(m.near) {
    m.ring(x,z,r,r,b,r*1.055,r*1.055,b+.53,tint(c,.91),10,null);
    m.ring(x,z,r*1.055,r*1.055,b+.53,r*.882,r*.882,h-.224,c,10,null);
  }else m.disc(x,z,r,b,h-.209,c,6);
  m.rect(x,z,r*2.11,r*2.11,h,b);
  m.box(x,z,.456,.46,h-.28,h-.056,pine);
  if(!m.near)return;
  m.disc(x,z,r+.043,h-.414,h-.277,0xba8153,9);
  for(const a of [0,PI/2])m.frame(x,z,a,()=>{
    m.box(0,0,.962,.251,h-.11,h+.071,clay);
    m.box(0,0,1.265,.213,h+.049,h+.191,pine);
    for(const s of both){
      m.box(s*.435,0,.183,.346,h-.183,h+.028,russet);
      m.box(s*.59,0,.171,.29,h+.003,h+.157,0xc98a5e);
    }
  });
}

function tie(m,x,z,w,y,h,paint=flora){
  m.box(x,z,w,.305,y,y+h,pine);
  if(!m.near)return;
  for(const s of both)m.frame(x,z,s>0?0:PI,()=>panel(m,0,.176,w,y+.022,y+h-.022,paint));
}

function handrail(m,x,z,w,y,stone=false,skip=0){
  const c=stone?linen:clay,top=stone?granite:walnut;
  m.box(x,z,w,.128,y+.065,y+.204,c);
  m.box(x,z,w,.156,y+.757,y+.874,top);
  m.rect(x,z,w,.139,y+(stone?.959:.88),y);
  const n=m.near?Math.ceil(w/(stone?.47:.632)):Math.ceil(w/2);
  for(let i=0;i<=n;i++){
    const u=x+w*(i/n-.5);
    const wide=stone?.124:.077;
    const corner=skip<0&&i===0 || skip>0&&i===n;
    if(!corner)m.box(u,z,wide,wide*1.085,y+.186,y+.762,c);
    if(!stone && m.near){
      if(!corner)m.box(u,z,.107,.111,y+.737,y+.929,0x886047);
      if(i>0)for(const a of [0,PI])
        m.frame(u-w/(2*n),z,a,()=>panel(m,0,.081,w/n-.05,y+.23,y+.457,pierced));
    }
  }
  if(!stone && m.near)m.box(x,z,w,.117,y+.443,y+.509,pine);
}

// Exposed timber brackets, projecting blocks and small floral faces
// under the main purlins. The end frames have a darker depth behind them.
function brackets(m,x,z,y,red=false) {
  if(!m.near)return;
  m.frame(x,z,0,()=>{
    const c=red?0x8f6648:0x853e2e;
    m.box(0,.154,.341,.464,y-.492,y-.312,c);
    m.box(0,.314,.384,.512,y-.327,y-.116,0x2f6755);
    m.box(0,.506,.436,.493,y-.136,y+.08,0xa45637);
    panel(m,0,.603,.357,y-.297,y-.139,beamEnd);
    panel(m,0,.778,.421,y-.109,y+.05,flora);
    for(const s of both){
      const a=[s*.163,y-.392,.329],b=[s*.612,y-.11,.481],q=[s*.836,y+.049,.412];
      m.beam(a,b,.137,0xd69b62);
      m.beam(b,q,.108,0x497a62);
      m.box(s*.673,.362,.141,.276,y-.147,y+.014,pine);
    }
  });
}

function gableMask(m,z,e,h,w,c) {
  const to=(a,b)=>[a*w,e+h*b,z];
  m.tri(to(-.91,.03),to(.91,.03),to(0,.964),pine);
  panel(m,0,z+.041,w*1.02,e+.058*h,e+.341*h,flora);
  for(const s of both){
    m.beam(to(0,.937),to(.854*s,.037),.116,0xb78255);
    m.beam(to(.122*s,.719),to(.122*s,.284),.118,c);
    m.beam(to(.114*s,.312),to(.385*s,.537),.084,0x548571);
  }
}

// Hip-and-gable silhouette. A common corner curve joins the end slopes
// to the two long sides, with a recessed triangular gable above each hip.
function roof(m,w,d,y,h,red=false,c=red?russet:slate,ornate=false) {
  const W=w/2,D=d/2,hip=D*.654,k=.47;
  const grid=m.near?[0,.238,k,.736,1]:[0,k,1];
  const e=t=>y+h*t*(.31+.69*t),sweep=t=>h*.242*(1-.5*t);
  const p=(a,t,s)=>[a*(W-hip*Math.min(1,t/k)),e(t)+sweep(t)*a**4,s*D*(1-t)];
  const end=(a,t)=>[a*D*(1-t),e(t)+sweep(t)*(a**4+(1-a**4)*t/k),W-hip*t/k];
  const ridge=(a,b,r)=>{
    m.beam(rise(a,.078),rise(b,.078),r,red?linen:0x939890);
    if(m.near)m.beam(rise(a,.081+r*.59),rise(b,.081+r*.59),r*.47,c);
  };
  function face(fn,n,N) {
    for(let i=0;i<n;i++){
      const a=i*2/n-1,b=(i+1)*2/n-1;
      for(let j=0;j<N;j++){
        const u=fn(a,grid[j]),v=fn(b,grid[j]),s=fn(a,grid[j+1]),t=fn(b,grid[j+1]);
        m.face(u,v,t,s,tint(c,.953+.065*j),TEX.tile);
        if(m.near)m.face(rise(u,-.236),rise(v,-.236),rise(t,-.236),rise(s,-.236),0xe7c6a5,TEX.dorm,bays);
      }
      const u=fn(a,0),v=fn(b,0);
      m.face(rise(u,-.287),rise(v,-.287),v,u,0xfff6e1,TEX.dorm,ends);
      if(m.near)m.beam(rise(u,-.273),rise(v,-.273),.068,pine);
    }
  }
  const n=m.near?Math.ceil(w/1.75):4;
  for(const s of both) {
    face((a,t)=>p(a,t,s),n,grid.length-1);
    if(ornate&&m.near){
      // Raised cover tiles run up the roof with a shallow rolled lip.
      const rows=Math.round(w/.359);
      for(let i=1;i<rows;i++){
        const a=2*i/rows-1,b=.112/w;
        const cap=(x,j)=>rise(p(x,grid[j],s),.066);
        for(let j=1;j<grid.length;j++)
          m.face(cap(a-b,j-1),cap(a+b,j-1),cap(a+b,j),cap(a-b,j),red?0xc07b58:0xa4a294);
        const u=p(a,0,s),v=p(a,.368,s);
        if(i%2===1)m.beam(rise(u,-.232),rise(v,-.297),.138,red?0xcc9959:0xe1d7c7);
      }
    }
    for(const v of both)for(let i=1;i<grid.length;i++)ridge(p(v,grid[i-1],s),p(v,grid[i],s),.211);
    m.frame(0,0,s*PI/2,()=>{
      const mid=grid.indexOf(k),z=W-hip;
      face(end,m.near?Math.ceil(d/1.88):4,mid);
      for(const q of both)for(let j=mid;j<grid.length-1;j++){
        const point=t=>[q*D*(1-t),e(t)+sweep(t)-.199,z-.18];
        const a=point(grid[j]),b=point(grid[j+1]);
        m.tri([0,e(k),z-.18],a,b,walnut);
        if(m.near)m.beam(a,b,.167,linen);
      }
      m.box(0,z-.19,d*(1-k),.25,e(k)-.17,e(k)+.157,pine);
      if(ornate){
        const peak=e(1)+sweep(1);
        if(m.near)gableMask(m,z-.119,e(k)+.139,peak-e(k)-.328,D*(1-k),c);
        const edge=red?0xa35d37:0x747267;
        m.beam([0,peak+.146,z-.372],[0,peak+.447,z+.131],.293,edge);
        m.beam([0,peak+.409,z+.119],[0,peak+.571,z-.113],.206,edge);
        if(m.near)for(const a of both){
          const u=[a*.129,peak+.122,z-.347],v=[a*.181,peak+.467,z+.172];
          m.tri(u,v,[a*.136,peak+.531,z-.236],edge);
        }
      }
      m.beam([0,e(1)+sweep(1)+.107,z-.23],[0,e(1)+sweep(1)+.519,z+.12],.202,c);
    });
  }
  for(let i=0;i<n;i++)ridge(p(i*2/n-1,1,1),p((i+1)*2/n-1,1,1),.309);
}


// The mapped flights wind around the foot of the rock and return to
// the overlook. Each bend has its own horizontal landing.
const ascent=[
  [-2.6,59.5,2.16],[-4.7,39.9,7.24],[10.6,36.4,8.72],[8.1,26.9,11.15],
  [15.4,23.6,12.12],[15.43,11.5,16.08],[15.46,.3,19.72],[15.47,-12.3,23.68],
  [15.5,-26.8,28.04],[7.3,-27.2,28.04],[-1.1,-15.2,28.86],[-3.51,-4,29.72],
];
function climb(m){
  for(let k=0;k<ascent.length;k++){
    const [x,z,y]=ascent[k];
    if(k!==0 && k!==ascent.length-1)deck(m,x,z,3.16,3.16,y-6.3,y,granite);
    if(!k)continue;
    const [u,v,b]=ascent[k-1],L=Math.hypot(x-u,z-v),d=L-2.76;
    m.frame(x,z,Math.atan2(x-u,v-z),()=>{
      if(y===b)deck(m,0,L/2,2.286,d,y-6.72,y,0xbab39e);
      else {
        flight(m,0,1.38,2.28,y,b,Math.ceil((y-b)/.175),d);
        m.box(0,L/2,2.251,d,b-7.5,b-.147,plinth,m.near?TEX.stone:0,1.27,.586);
      }
      for(const s of both){
        const p=t=>[s*1.118,y+(b-y)*t+.902,1.38+t*d];
        m.beam(p(0),p(1),.116,linen);
        m.rect(s*1.118,L/2,.153,d+.112,y+.963);
        if(!m.near)continue;
        m.beam(rise(p(0),-.38),rise(p(1),-.38),.085,plinth);
        const n=Math.ceil(d/2.21);
        for(let j=0;j<=n;j++) {
          const [a,h,c]=p(j/n);
          m.box(a,c,.146,.148,h-1.041,h+.055,granite);
        }
      }
    });
  }
  for(const [x,z,dx,dz] of [[7.3,-27.2,2.285,-7.603],[15.5,-26.8,-1.959,-9.435]]){
    const L=Math.hypot(dx,dz);
    m.frame(x,z,Math.atan2(dx,-dz),()=>deck(m,0,-(L+1.2)/2,2.242,L-1.2,22.31,28.04,granite));
  }
}

function rock(m,x,z,rx,rz,b,t,seed) {
  const cliff=t-b>5,N=m.near?13:8,detail=m.near&&cliff;
  const levels=detail?[0,.118,.309,.364,.559,.72,.805,.933,1]:[0,.41,.79,1];
  const widths=detail?[1,.923,.877,.797,.813,.714,.617,.556,.46]:[1,.86,.694,.46];
  const last=levels.length-1;
  const point=(i,j)=>{
    const a=TAU*(i%N)/N,r=widths[j]*(.807+.294*variation(i%N+seed+j*27));
    const tilt=detail?.023*sin(seed+a*2)+.034*variation(i%N-seed+j):.067*variation(i%N-seed+j);
    return [x+rx*r*cos(a),b+(t-b)*(levels[j]-(j?tilt:0)),z+rz*r*sin(a)];
  };
  for(let i=0;i<N;i++) {
    for(let j=1;j<=last;j++){
      const u=point(i,j-1),v=point(i+1,j-1),p=point(i+1,j),q=point(i,j);
      const cap=detail&&(j===3||j===6||j===last);
      const c=tint(cap?0x7a705c:0x66594e,.724+.529*variation(seed+j*7+i));
      m.tri(u,v,q,c);
      m.tri(v,p,q,tint(c,.87+.243*variation(seed+23*j+i)));
      if(!detail||variation(i*6+j+seed)<.571)continue;
      const a=.094+.61*variation(i+seed-j*13),b1=.145+.56*variation(i+seed);
      const edge=(h,s)=>[.028*cos(TAU*i/N)+h[0],h[1]+s,.028*sin(TAU*i/N)+h[2]];
      const l=edge(mix(u,q,a),.019),m1=edge(mix(u,q,a+.147),.027);
      const L=edge(mix(mix(u,v,b1),q,.222),.04);
      m.tri(l,m1,L,tint(c,cap?1.291:.613));
    }
    m.tri([x,t,z],point(i,last),point(i+1,last),cliff?0x6a7042:0x817861);
  }
}

// Eight-sided gallery projecting beyond the exposed face of the cliff.
function lookout(m){
  const base=29.72,r=2.723;
  // Leave room for the irregular crest under the octagonal flooring.
  rock(m,0,.6,8.5,8.9,12,base-.493,72);
  rock(m,-6.52,.41,4.84,5.17,11,33.9,34);
  rock(m,-4.91,7.58,5.33,5.16,9.2,26.98,12);
  rock(m,4.58,6.03,5.74,5.34,9.33,27.56,67);
  rock(m,1.5,10.72,4.76,5.02,9.3,22.6,41);
  m.rect(-6.56,1.84,3.38,5.64,33.45);
  m.rect(-5.84,.324,4.688,4.458,33.59);
  m.rect(-4.91,7.58,6.71,6.14,26.81);
  m.rect(4.58,6.03,5.43,5.41,27.53);
  m.rect(1.5,10.72,5.1,4.88,22.47);
  m.box(-6.44,3.043,1.424,2.114,27.481,30.866,0x696055);
  panel(m,-6.44,4.124,1.34,27.593,30.764,cliffText,0xd4bba1);
  deck(m,-3.51,-4,3.16,3.16,22.36,base,linen,0);
  m.frame(-2.31,-2.893,-PI/4,()=>deck(m,0,0,2.146,2.653,28.44,base,linen,0));
  m.ring(0,0,3.415,3.415,base-.872,3.992,3.992,base,granite,8,linen,PI/8);
  m.tread(0,0,5.1,5.1,base);
  m.tread(0,0,3.04,7.23,base);
  m.tread(0,0,7.23,3.04,base);
  const profile=(a,v)=>[a,base+3.46+2.534*v*(.44+.56*v),4.08*(1-v)];
  for(let i=0;i<8;i++)m.frame(0,0,i*PI/4,()=>{
    if(i!==3)handrail(m,0,3.484,2.871,base,true);
    const u=r*Math.tan(PI/8);
    post(m,u,r,base,base+2.726,.157,clay);
    tie(m,0,r,u*2,base+2.72,m.near?.368:1.111,beamEnd);
    if(m.near){
      const h=base+3.085;
      m.box(0,r,u*2,.254,h,h+.761,0x476056);
      m.box(0,r,u*2+.035,.327,h+.189,h+.303,0xa75b43);
      for(const a of [0,PI])m.frame(0,r,a,()=>{
        panel(m,0,.154,u*2-.098,h+.351,h+.619,flora);
        for(const s of both)m.box(s*(u-.148),.138,.192,.133,h-.048,h+.623,pine);
      });
      m.frame(u,r,PI/8,()=>brackets(m,0,0,h+.417));
    }
    const point=(s,v)=>rise(profile(s*1.69*(1-v),v),.627*(1-v)*s**4);
    const n=m.near?4:2,grid=m.near?[0,.34,.67,.927]:[0,.927];
    for(let j=0;j<n;j++){
      const a=2*j/n-1,b=2*(j+1)/n-1;
      for(let l=0;l<grid.length-1;l++){
        const h=grid[l],k=grid[l+1],p=point(a,h),q=point(b,h),v=point(b,k),w=point(a,k);
        m.face(p,q,v,w,slate,TEX.tile);
        if(m.near)m.face(rise(p,-.22),rise(q,-.22),rise(v,-.22),rise(w,-.22),0xe7c4aa,TEX.dorm,bays);
        if(j===0)m.beam(rise(p,.102),rise(w,.102),.199,linen);
      }
      const p=point(a,0),q=point(b,0);
      m.face(rise(p,-.264),rise(q,-.264),q,p,0xf0ead4,TEX.dorm,ends);
    }
  });
  m.ring(0,0,.386,.386,base+5.411,.207,.207,base+6.151,slate,8);
  m.disc(0,0,.114,base+6.104,base+6.691,0x634c35,8);
}

function stonePagoda(m,x,z,y){
  m.box(x,z,1.47,1.47,y,y+.283,granite);
  m.box(x,z,1.18,1.18,y+.277,y+.694,0xd6d3be);
  m.rect(x,z,1.47,1.47,y+3.152);
  for(let j=0;j<5;j++){
    const r=.952-j*.104,t=y+.684+j*.444;
    m.box(x,z,r*.79,r*.79,t,t+.292,0xd7d4c6);
    m.box(x,z,1.352*r,1.352*r,t+.274,t+.372,plinth);
    m.ring(x,z,r,r,t+.362,.54*r,.54*r,t+.465,linen,4,linen,PI/4);
  }
  m.disc(x,z,.11,y+2.921,y+3.245,linen,7);
}

// The original hall is a three-by-two bay rectangle, distinct from the
// octagonal overlook. A ten-column granite and timber frame surrounds it.
function hall(m){
  const x=[-4.18,-8.36/6,8.36/6,4.18],z=[-2.47,0,2.47],y=3.66,h=y+2.48;
  m.box(0,0,10.53,6.175,y-.27,y-.106,walnut);
  deck(m,0,0,10.78,6.358,y-.17,y,0x9d5236,boards);
  for(const u of x)for(const v of z) {
    if(!v && Math.abs(u)<4)continue;
    m.box(u,v,.419,.427,2.136,y,granite);
    post(m,u,v,y,h,.187,clay);
  }
  for(const v of z)for(let j=1;j<x.length;j++)
    tie(m,(x[j-1]+x[j])/2,v,x[j]-x[j-1],h,.341);
  for(const u of x)m.frame(u,0,PI/2,()=>{
    for(const s of both)tie(m,s*1.235,0,2.47,h+.154,.32);
    m.box(0,0,5.81,.306,h+.537,h+.764,walnut);
    if(m.near)for(const s of both) {
      m.box(s*1.12,0,.225,.3,h+.746,h+1.52,pine);
      m.beam([s*2.36,h+.687,0],[s*.894,h+1.588,0],.17,walnut);
    }
  });
  m.box(0,0,8.17,.257,8.758,9.066,pine);
  for(const s of both) {
    m.frame(0,0,s>0?0:PI,()=>handrail(m,0,3.075,10.56,y));
    m.frame(0,0,s*PI/2,()=>{
      // Enter beside the middle granite pier on each short side.
      handrail(m,-s*2.621,5.286,.914,y,false,-s);
      handrail(m,s*1.386,5.286,3.388,y,false,s);
      flight(m,-s*1.235,5.39,1.85,y,2.16,9,2.914,true);
    });
    if(m.near) {
      for(let i=0;i<6;i++)m.box(s*3.293,-2.27+i*.899,2.69,.073,6.714,6.826,0x8e5031);
      for(let i=0;i<4;i++)m.box(s*(1.98+i*.884),0,.07,4.627,6.72,6.875,pine);
    }
  }
  m.box(0,2.79,1.314,.159,5.956,6.513,walnut);
  panel(m,0,2.89,1.213,6.006,6.465,title);
  for(const s of both)m.frame(0,0,s>0?0:PI,()=>{
    for(const u of x)brackets(m,u,2.469,h);
    if(m.near){
      for(const u of x){
        m.box(u,2.482,.521,.526,2.152,2.342,plinth);
        m.box(u,2.482,.579,.568,3.217,3.438,granite);
      }
      m.box(0,3.339,9.627,.158,6.512,6.723,0x497353);
      for(let i=-12;i<=12;i++){
        const u=i*.364;
        m.beam([u,6.63,3.355],[u,8.688,.136],.126,i%2?0x426d55:0xdfd7c7);
      }
    }
  });
  roof(m,13.14,8.85,7.14,2.236,false,slate,true);
}

export function kyongam(m){
  // Stop at the last level DEM row before the slope to the folk exhibits.
  deck(m,-16.1,70.26,40.52,20.16,-1.62,.152,0xb9b2a1);
  deck(m,-15.6,53.03,29.89,14.74,-.68,2.16,granite);
  for(const x of [-26.86,-8.15])flight(m,x,60.4,2.96,2.16,.152,12,5.576,true);
  handrail(m,-17.41,59.911,15.496,2.16,true);
  m.frame(-17.43,52.26,0,()=>hall(m));
  stonePagoda(m,-24.636,57.628,2.16);
  climb(m);
  lookout(m);
  // Retain a gap under the roof line from the square. Tall trees frame
  // the bare crag and low pines break up its smaller shelves.
  for(const [x,z,y,h] of [[-12.63,13.87,16.11,7.63],[-13.55,5.17,19.67,8.83],
    [-11,21.51,13.55,7.81],[-2.66,17.1,13.4,5.03],[9.026,4.451,17.48,6.51],
    [-3.315,26.054,9.6,6.61],[-21.99,28.074,12.02,9.27],[-30.633,33.16,8.94,8.127],
    [-29,40.6,.84,9.173],[-13.722,41.61,.77,9.236],[-37,50.1,1.06,7.114],
    [3.061,41.23,2.03,8.169],[21,28,9.51,8.97],[18.621,36,7.31,9.22],
    [19.18,-1.23,18.07,7.387],[-34.19,63.46,.21,8.494]])
    grove(m,x,z,y,h,x-z*7,z<26);
  for(const [x,z,y,r] of [[-32.3,66,.153,1.17],[1.77,64,.153,1.21],[-25,47,2.16,.784],
    [-10,47,2.16,.953],[-29.24,59,2.16,.66],[-6.179,56.3,2.16,.875]])bush(m,x,z,y,r,x*z);
  for(const [x,z,y,h] of [[-33.27,47.24,.83,7],[-35.72,55.87,.51,6.01],[-16.92,39.12,1.629,8.24],[-20,40,1.5,10.73],
    [-18,32,9.27,7.16],[-9,32,7.8,8.5],[1,34,6,6.3],[3.134,21.5,10.278,5.7],[-2,20,11.51,8.2],
    [-9,15,15.39,9.46],[9,10,15.76,5.01],[20,17,12.33,9.522],[21,5,16.08,6.42],
    [8,-8,19.66,8.43],[6.94,-14.9,22.91,7.68],[24,-18,20.29,10.93],[3,66,0,8.68],[-31,63,0,6.32]])
    grove(m,x,z,y,h,x+z*23,z<25);
}


// The street goes through a broad segmental arch. Smaller vaulted
// openings carry the two sidewalks at their own paving level.
function portal(m,x,r,spring,riseY){
  const N=m.near?(r>2?22:12):8,D=3.33,H=5.324;
  const p=(i,z,w=0)=>[x+(r+w)*cos(i*PI/N),spring+(riseY+w)*sin(i*PI/N),z];
  for(let i=0;i<N;i++) {
    m.wall(p(i,D),p(i+1,D),p(i,-D),p(i+1,-D),0x9b9687,m.near?TEX.stone:0,1,7);
    for(const s of both){
      const a=p(i,D*s),b=p(i+1,D*s);
      m.face(a,b,[b[0],H,b[2]],[a[0],H,a[2]],tint(0xd6ceb6,i%2?.966:.988));
      if(!m.near)continue;
      const q=(k,w)=>p(k,(D+.061)*s,w),u=i+.016,v=i+.984;
      m.face(q(u,0),q(v,0),q(v,.32),q(u,.32),tint(0xc6bda8,.931+.135*variation(i)));
    }
  }
  m.rect(x,0,2*r,D*2,H,spring);
}

function stoneGate(m){
  for(const s of both){
    for(const [a,b] of [[4.197,6.055],[8.071,9.208]]) {
      const x=s*(a+b)/2,d=b-a;
      m.box(x,0,d,6.66,-.14,5.32,0xcec5ae,TEX.stone,.822,.405);
      m.rect(x,0,d,6.66,5.32);
    }
    // Battered outer courses on the two end abutments.
    const edge=(u,r)=>[s*(9.184+.813*(1-r)),r*5.201,3.328*u];
    m.wall(edge(-1,0),edge(1,0),edge(-1,1),edge(1,1),granite,TEX.stone,6,11);
    for(const u of both)m.tri(edge(u,0),edge(u,1),[s*9.181,0,u*3.329],plinth);
    m.rect(s*9.566,0,.716,6.56,2.521);
    portal(m,s*7.063,1.008,2.966,.382);
  }
  portal(m,0,4.197,2.71,1.652);
  m.box(0,0,18.496,6.803,5.118,5.527,0xdcd3bb);
  m.box(0,0,18.817,7.114,5.446,5.699,linen);
  m.loft(0,0,18.817,7.114,5.699,5.118);
  for(const s of both){
    m.box(0,3.446*s,18.788,.163,5.646,5.956,0xc1b7a3);
    m.box(0,3.446*s,18.828,.128,6.227,6.366,linen);
    m.rect(0,3.44*s,18.78,.17,6.37,5.631);
    for(let i=-4;i<=4;i++) {
      m.box(i*2.240,3.446*s,.319,.325,5.902,6.405,0xeeeade);
      if(m.near)m.box(i*2.240,3.656*s,.109,.133,5.98,6.372,0xc2bba9);
    }
  }
  const cols=[-5.68,-2.335,2.335,5.68];
  for(const x of cols){
    for(const z of [-2.21,2.21])post(m,x,z,5.691,8.03,.227,0x99694c);
    m.frame(x,0,PI/2,()=>tie(m,0,0,5.44,8.124,.384,beamEnd));
  }
  for(const z of [-2.21,2.21])for(let i=0;i<3;i++)
    tie(m,(cols[i]+cols[i+1])/2,z,cols[i+1]-cols[i],8.02,.425,beamEnd);
  m.box(0,0,10.12,.321,10.625,10.958,pine);
  if(m.near)for(const s of both){
    m.box(0,2.816*s,12.18,.301,8.564,8.771,0xa0a377);
    m.box(0,2.624*s,1.832,.127,7.895,8.509,0xb4ac82);
    m.frame(0,2.624*s,s>0?0:PI,()=>panel(m,0,.084,1.74,7.967,8.431,flora));
    for(const x of cols)m.beam([x,8.415,2.249*s],[x,10.79,0],.259,walnut);
  }
  for(const s of both)m.frame(0,0,s>0?0:PI,()=>{
    for(const x of cols)brackets(m,x,2.212,8.036,true);
    if(!m.near)return;
    m.box(0,3.368,18.487,.088,4.956,5.077,granite);
    for(const x of [-8.33,-5.143,5.143,8.33]){
      const w=Math.abs(x)>7?1.122:1.828;
      for(let j=0;j<6;j++)m.box(x,3.345,w,.056,.622+j*.69,.672+j*.69,0x968c78);
    }
    if(s>0)for(let i=-6;i<=6;i++)m.box(i*1.298,.013,.055,6.254,5.689,5.721,0xcdc1aa);
  });
  roof(m,16.79,9.66,8.899,2.783,true,0x894733,true);

  // The west stairs return to the open gallery. Only the last landing
  // touches the upper surface, leaving both lower pedestrian arches clear.
  deck(m,-14.61,0,2.48,2.486,-.263,3.324,granite);
  m.frame(-14.61,0,PI,()=>flight(m,0,1.243,2.383,3.324,.28,18,6.48,true));
  m.frame(0,0,PI/2,()=>flight(m,0,9.324,2.36,5.699,3.324,15,4.08));
  deck(m,-8.989,0,.68,2.433,5.252,5.699,granite,0);
  // A small contact margin at the crest keeps the camera in front of
  // the nosing while descending these unusually steep flights.
  m.rect(-9.075,0,.148,2.354,6.073,5.58);
  m.rect(-14.61,-1.412,2.358,.139,3.485,3.232);
  for(const s of both){
    const start=[-9.3,6.285,s*1.11],stop=[-13.394,3.937,s*1.11];
    const front=t=>mix(start,stop,t);
    m.face(rise(start,-.79),rise(stop,-.79),stop,start,granite);
    m.beam(start,stop,.196,linen);
    if(m.near)for(let i=0;i<5;i++) {
      const p=front(i/4);
      m.beam(p,rise(p,.267),.156,linen);
    }
    m.beam(rise(start,.267),rise(stop,.267),.099,linen);
    m.rect(-11.347,s*1.12,4.083,.142,6.49,2.95);
    m.beam([-14.61+s*1.15,4.068,-1.21],[-14.61+s*1.15,1.112,-7.766],.146,granite);
    m.rect(-14.61+s*1.15,-4.48,.127,6.474,4.1);
    m.frame(-14.61,0,0,()=>{
      if(s>0)handrail(m,0,1.14,2.368,3.324,true);
      else m.frame(-1.14,0,PI/2,()=>handrail(m,0,0,2.287,3.324,true));
    });
  }
  m.frame(9.238,0,PI/2,()=>handrail(m,0,0,6.828,5.699,true));
  for(const s of both)m.frame(-9.239,2.264*s,PI/2,()=>handrail(m,0,0,2.26,5.699,true));
}

function lantern(m,x,z){
  m.box(x,z,.703,.7,.277,.958,granite);
  if(!m.near){
    m.box(x,z,.116,.117,.958,2.968,iron);
    m.box(x,z,.353,.354,2.968,3.41,0xe2bc72);
    return;
  }
  m.ring(x,z,.54,.54,.956,.484,.484,1.197,linen,10);
  m.disc(x,z,.135,1.17,1.439,iron,7);
  m.disc(x,z,.057,1.43,2.967,0x306054,7);
  m.ring(x,z,.098,.098,2.946,.214,.214,3.376,0xe9b962,6);
  m.ring(x,z,.282,.282,3.363,.071,.071,3.528,iron,6);
  if(m.near){
    for(let i=0;i<6;i++){
      const a=i*PI/3;
      m.beam([x+.101*cos(a),2.94,z+.101*sin(a)],[x+.216*cos(a),3.38,z+.216*sin(a)],.033,iron);
    }
    m.disc(x,z,.045,3.485,3.672,iron,6);
  }
  m.rect(x,z,.79,.79,3.55);
}

function guide(m,x,z) {
  m.frame(x,z,PI/2,()=>{
    m.box(0,0,4.147,.492,.084,.642,granite,TEX.stone,.657,.3);
    m.box(0,0,3.945,.288,.64,2.77,0x82452f);
    m.rect(0,0,4.147,.49,2.89);
    panel(m,0,.162,3.621,.783,2.635,wayfinding);
    for(const s of both) {
      m.box(1.919*s,0,.242,.526,.64,2.995,linen);
      const p=(x,z)=>[x,3.303-.436*Math.abs(z),z];
      m.face(p(-2.43,0),p(2.43,0),p(2.43,.646*s),p(-2.43,.646*s),russet,TEX.tile);
      m.beam(p(-2.43,.646*s),p(2.43,.646*s),.13,plinth);
    }
    m.beam([-2.459,3.331,0],[2.459,3.331,0],.172,linen);
  });
}

// The tiled white end wall to the east is visible through the trees
// in the approach photo. Its depth and back wall are estimates.
function sideCourt(m) {
  m.frame(16.63,-36.331,PI/2,()=>{
    deck(m,0,.949,12.76,8.876,-.182,.384,0xb5ad96);
    m.box(0,0,10.99,5.266,.384,3.597,chalk);
    m.rect(0,0,10.99,5.746,3.597);
    m.box(0,0,11.118,5.436,.394,.889,plinth,TEX.stone,1.1,.42);
    for(const s of both){
      m.frame(0,0,s<0?PI:0,()=>{
        for(const x of [-4.912,-1.146,1.146,4.912])m.box(x,2.682,.169,.154,.428,3.68,limestone);
        m.box(0,2.721,2.093,.191,.405,2.89,walnut);
        m.box(0,2.814,.112,.109,.412,2.878,iron);
        for(const a of both){
          m.box(a*3.121,2.702,2.279,.168,1.434,2.846,0x4b4640);
          if(m.near){
            for(let j=-5;j<=5;j++)m.box(a*3.121+j*.206,2.812,.054,.072,1.44,2.849,0xb49271);
            m.box(a*3.121,2.826,2.294,.074,2.129,2.221,0xa08266);
          }
        }
        m.box(0,2.733,11.242,.27,3.418,3.697,0xd6c9ac);
      });
      const peak=[s*5.48,5.451,0];
      m.tri([s*5.48,3.588,-2.634],[s*5.48,3.588,2.634],peak,linen);
      if(m.near)for(let i=-4;i<=4;i++){
        const z=i*.297;
        m.box(s*5.497,z,.061,.115,3.682,4.829-.659*Math.abs(z),plinth);
      }
      for(const k of both){
        const p=(a,t)=>[a*6.201,3.84+1.648*t+.19*a**4,s*3.269*(1-t)];
        for(let j=0;j<3;j++){
          const a=k*j/3,b=k*(j+1)/3;
          m.face(p(a,0),p(b,0),p(b,1),p(a,1),0x8a4c3e,TEX.tile);
          m.beam(p(a,0),p(b,0),.154,linen);
          if(m.near)m.face(rise(p(a,0),-.15),rise(p(b,0),-.15),rise(p(b,1),-.15),rise(p(a,1),-.15),0xdac19a,TEX.dorm,bays);
        }
        m.beam(p(k,0),p(k,1),.224,linen);
      }
    }
    m.beam([-6.29,5.669,0],[6.29,5.669,0],.267,linen);
  });
  m.box(10.935,-36.331,1.584,2.482,.145,.326,granite);
  m.tread(10.935,-36.331,1.584,2.482,.326);
  for(const z of [-32.66,-40.21])bush(m,12.417,z,.38,.804,z);
}

// Smaller gable roofs on the waterside walk and the walls have short,
// exposed end boards. Their eaves rise at the outer ends of each span.
function verge(m,w,d,y,h,c=russet,lip=linen) {
  const W=w/2,D=d/2;
  const p=(u,v)=>[u*W,y+h*(1-Math.abs(v))**1.31+.19*h*u**4,v*D];
  const n=m.near?Math.max(4,2*Math.ceil(w/5)):2;
  const line=(a,b,r,col)=>m.beam(a,b,r,col);
  for(let i=0;i<n;i++){
    const a=2*i/n-1,b=2*(i+1)/n-1;
    line(rise(p(a,0),.088),rise(p(b,0),.088),.153,lip);
    for(const j of both){
      const u=p(a,j),v=p(b,j),s=p(a,0),t=p(b,0),M=p(a,j*.56),N=p(b,j*.56);
      if(m.near){
        m.face(u,v,N,M,tint(c,.909),TEX.tile);
        m.face(M,N,t,s,c,TEX.tile);
        m.face(rise(u,-.14),rise(v,-.14),rise(t,-.14),rise(s,-.14),0xdcb083,TEX.dorm,bays);
      }else m.face(u,v,t,s,c,TEX.tile);
      m.face(rise(u,-.156),rise(v,-.156),v,u,0xe6d3b2,TEX.dorm,ends);
    }
  }
  for(const s of both){
    const tip=p(s,0);
    m.tri(rise(p(s,-1),-.15),rise(p(s,1),-.15),rise(tip,-.082),walnut);
    if(m.near){
      for(const a of both)line(p(s,a),tip,.135,lip);
      line(tip,rise(p(s*1.033,0),.26*h+.122),.149,c);
    }
  }
}

// The unpainted timber and the hanging deciduous leaves occupy separate
// ranges. Even in winter the leaning trunk is visible on the embankment.
function willow(m,x,z,y,h,seed) {
  const trunk=0x65503a,k=.105*h;
  const q=[x+k*.32,y+h*.545,z-k*.14];
  m.beam([x,y-.68,z],q,.35,trunk);
  m.rect(x,z,.48,.48,y+.52*h);
  if(!m.near){
    m.foliage(()=>m.ring(x,z,.289*h,.295*h,y+h*.357,.222*h,.196*h,y+.946*h,0x708943,7));
    return;
  }
  for(let i=0;i<6;i++){
    const a=seed+2.399*i,r=(i?.194:.062)*h;
    const t=y+(.75+variation(i-seed)*.16)*h,u=x+cos(a)*r,v=z+sin(a)*r;
    const c=tint(0x6c843f,.76+variation(i+seed)*.42);
    m.beam(rise(q,-k),[u,t-.44*k,v],.128,trunk);
    m.foliage(()=>{
      m.ring(u,v,1.8*k,1.6*k,t-.69*k,1.21*k,1.16*k,t+k*.8,c,6,tint(c,1.15),a);
      if(!m.near)return;
      for(let j=-2;j<=2;j++){
        const b=a+j*.648,U=u+k*1.69*cos(b),V=v+k*1.58*sin(b);
        const Y=t-(2.134+variation(i*7+j+seed)*2.41)*k;
        const A=[U-.693*k*sin(b),t-.42*k,V+.693*k*cos(b)];
        const B=[U+.693*k*sin(b),t-.42*k,V-.693*k*cos(b)];
        const C=[U+.197*k*cos(b),Y,V+.197*k*sin(b)];
        m.tri(A,B,C,tint(c,j%2?.91:1.08));
        m.tri(C,A,[U-.51*k*cos(b),t-.56*k,V-.51*k*sin(b)],tint(c,.84));
      }
    });
  }
}

// Kyongam Lake. The two shore bends project 101.68 m and 124.33 m
// along the local quay from the north end of the wooden footbridge.
const quay=-.54;
function parapet(m,x,z,w,y=quay,paint=linen){
  m.box(x,z,w,.164,y+.731,y+.857,paint);
  if(!m.near)return;
  m.box(x,z,w,.143,y+.138,y+.272,paint);
  m.rect(x,z,w,.164,y+.87,y-.07);
  const n=Math.ceil(w/1.1);
  for(let i=0;i<n;i++)m.box(x+w*((i+.5)/n-.5),z,.152,.194,y-.046,y+.758,paint);
}

function lakeGallery(m) {
  // Red roof sections over a level landing, two flights and the raised
  // central span. The white rail follows both slopes without closing them.
  const lower=quay+.024,upper=lower+.96;
  const land=(start,end,y)=>{
    deck(m,0,(start+end)/2,3.686,end-start,y-.316,y,0xa69980,boards);
    if(y<.316)m.face([-1.845,y-.318,start],[1.845,y-.318,start],[1.845,y-.318,end],[-1.845,y-.318,end],0x656151);
  };
  land(1.85,6.26,lower);
  land(8.96,14.26,upper);
  land(16.96,19.66,lower);
  for(const s of both){
    const a=s<0?8.96:14.26;
    m.frame(0,a,s<0?PI:0,()=>flight(m,0,0,3.648,upper,lower,6,2.7));
  }
  for(const [i,a,b,low,high] of [
    [0,1.89,6.26,lower,lower],[1,6.26,8.96,lower,upper],
    [2,8.96,14.26,upper,upper],[3,14.26,16.96,upper,lower],[4,16.96,19.66,lower,lower]
  ]){
    const y=Math.max(low,high)+3.315-(i%2?.433:0);
    m.rect(0,(a+b)/2,4.817,b-a+.63,y+1.312,y-.208);
    m.frame(0,(a+b)/2,PI/2,()=>verge(m,b-a+.625,4.81,y,i%2?.73:1.046,0x90493a,0xb57253));
    for(const s of both){
      const p=t=>[s*1.707,low+(high-low)*t,a+(b-a)*t];
      for(const h of [.174,.874])m.beam(rise(p(0),h),rise(p(1),h),.145,linen);
      m.rect(1.705*s,(a+b)/2,.18,b-a,Math.max(low,high)+.89,lower-.131);
      if(m.near){
        const n=Math.ceil((b-a)/.81);
        for(let j=1;j<n;j++)m.beam(rise(p(j/n),.15),rise(p(j/n),.878),.131,granite);
        m.beam(rise(p(0),.521),rise(p(1),.521),.079,plinth);
      }
      m.box(s*1.456,(a+b)/2,.17,b-a,y-.332,y-.147,pine);
      if(i===4)continue;
      const z=a+.14;
      for(const u of (i===2?[z,(a+b)/2,b-.14]:[z])){
        const h=low+(u-a)*(high-low)/(b-a);
        m.box(1.468*s,u,.202,.205,h-.112,y-.188,clay);
        m.rect(1.468*s,u,.212,.212,y-.18,h-.125);
        if(m.near){
          m.box(s*1.468,u,.286,.287,h-.083,h+.253,granite);
          m.box(s*1.468,u,.52,.366,y-.536,y-.342,0x46725c);
        }
      }
    }
  }
  // Lateral bents span pairs of concrete feet set below the lake bed.
  for(const [z,h] of [[3.65,lower],[6.16,lower],[9.11,upper],[14.11,upper],[17.1,lower]]){
    m.box(0,z,3.653,.477,h-.643,h-.288,plinth);
    for(const s of both)m.box(1.24*s,z,.361,.391,-4.517,h-.631,granite);
  }
  m.frame(0,23.295,0,()=>{
    deck(m,0,0,7.324,7.27,lower-.437,lower,0xa29276,boards);
    deck(m,0,4.14,3.584,1.01,lower-.34,lower,0xa29276,boards);
    m.face([-3.66,lower-.44,-3.63],[3.66,lower-.44,-3.63],[3.66,lower-.44,3.63],[-3.66,lower-.44,3.63],0x686355);
    for(let j=0;j<4;j++)m.frame(0,0,j*PI/2,()=>{
      if(j%2)parapet(m,0,3.501,7.061,lower,0x548470);
      else for(const s of both)parapet(m,s*2.624,3.501,1.734,lower,0x548470);
      for(const x of [-2.887,0]){
        m.box(x,2.856,.497,.492,-4.63,lower-.436,granite);
        if(j%2===0&&!x)continue;
        m.disc(x,2.856,.133,lower,2.659,clay,m.near?8:5);
        m.rect(x,2.856,.297,.297,2.651,lower-.064);
        if(m.near)m.box(x,2.856,.531,.443,2.231,2.543,walnut);
      }
      tie(m,0,2.856,6.223,2.497,.294,beamEnd);
      m.rect(0,2.856,6.246,.343,2.796,2.487);
    });
    roof(m,9.48,8.91,3.1,1.972,true);
    // A taller cross gable projects over the two short approaches.
    m.frame(0,0,PI/2,()=>verge(m,9.61,4.84,3.307,1.984,0x924434,0xb77956));
  });
}

// Approximate the visible oval landing inside the mapped inner ring of
// R9566355. Walking strips stop just inside the curving coping stones.
function islet(m) {
  m.frame(-161.19,149.08,0,()=>{
    const rx=13.48,rz=10.286,n=m.near?36:20;
    const p=(j,h)=>[rx*cos(TAU*j/n),h,rz*sin(TAU*j/n)];
    m.ring(0,0,rx,rz,-4.24,rx,rz,quay-.112,plinth,n,null);
    m.ring(0,0,rx+.08,rz+.08,quay-.139,rx+.08,rz+.08,quay,granite,n,0xd2c3a7);
    if(!m.near)return;
    for(let i=0;i<n;i++){
      const a=p(i,quay),b=p(i+1,quay),u=(a[0]+b[0])/2,v=(a[2]+b[2])/2;
      if(v<-6.29 && u>1.42 && u<8.49)continue;
      m.frame(u,v,Math.atan2(b[2]-a[2],b[0]-a[0]),()=>{
        const w=Math.hypot(b[2]-a[2],b[0]-a[0]);
        m.box(0,0,w,.268,quay-.069,quay+.196,linen);
        m.rect(0,0,w,.453,quay+.221);
      });
    }
    for(let i=-8;i<=8;i++){
      const t=(Math.abs(i)+.5)/8.7;
      m.tread(0,1.167*i,2*rx*Math.sqrt(1-t*t),1.167,quay);
    }
  });
}

function waterfront(m) {
  m.frame(-164.37,115.04,-.45384,()=>{
    deck(m,51.54,-2.111,109.74,8.66,-3.692,quay,0xbab29f);
    deck(m,115.886,-4.365,18.952,3.284,-2.67,quay,0xbab29f);
    parapet(m,115.595,-2.846,18.517);
    deck(m,101.727,3.674,9.362,2.91,-3.947,quay,0xbfb6a2);
    deck(m,8.237,3.854,11.92,3.27,-3.843,quay,0xbfb6a2);
    m.frame(106.253,1.063,PI/2,()=>parapet(m,0,0,7.831));
    m.frame(-3.229,-2.076,PI/2,()=>parapet(m,0,0,8.427));
    for(const [a,b] of [[-3.3,-2.02],[2.302,4.35],[9.13,14.15],[97.11,106.24]]) {
      const z=b>90?5.027:b>3?5.412:2.101;
      parapet(m,(a+b)/2,z,b-a);
    }
    m.frame(0,.883,0,()=>boatLanding(m));
    // A low seat and alternating stone posts distinguish this waterfront
    // from the high guard rails on the actual bridge.
    for(let j=0;j<10;j++){
      const x=18.32+8.296*j;
      m.box(x,1.965,8.284,.328,quay-.044,quay+.153,granite);
      m.box(x,1.671,3.376,.448,quay+.405,quay+.537,linen);
      m.rect(x,1.941,8.306,.344,quay+.328);
      m.rect(x,1.671,3.376,.448,quay+.54);
      if(m.near)for(const s of both)m.box(x+s*1.217,1.671,.301,.403,quay,quay+.404,plinth);
      if(j%2===0)willow(m,x+2.71,-3.824,quay,6.39+1.79*variation(j),j);
    }
  });
  m.frame(-164.37,115.04,-.319585,()=>lakeGallery(m));
  islet(m);
}

// The small elephant faces the landing with its trunk turned upwards.
// The photograph shows its profile against the roofed walk.
function elephant(m){
  const stone=0xb8aa8f,shade=0x988e78;
  const n=m.near?10:6;
  m.box(0,0,1.746,3.137,quay-.023,quay+.196,granite);
  m.rect(0,.176,1.762,3.471,2.257);
  for(const x of [-.387,.387])for(const z of [-.85,.594]){
    m.ring(x,z,.218,.23,quay+.196,.142,.163,.165,shade,n,null);
    m.ring(x,z,.142,.163,.165,.264,.291,.848,stone,n,null);
  }
  m.ring(0,-.214,.314,.771,.261,.702,1.213,.954,shade,n,null);
  m.ring(0,-.214,.702,1.213,.954,.453,.897,1.526,stone,n,0xc4bca6);
  m.ring(0,.828,.384,.317,.717,.539,.489,1.354,stone,n,null);
  m.ring(0,.828,.539,.489,1.354,.282,.289,1.751,0xcabca1,n);
  for(const s of both){
    const p=[s*.634,1.119,.898];
    const rim=[[.342,.736,.781],[.934,1.325,.521],[.887,1.554,.615],[.658,1.649,.823],[.286,1.472,.936]];
    for(let i=0;i<rim.length;i++){
      const edge=j=>[s*rim[j][0],rim[j][1],rim[j][2]];
      m.tri(p,edge(i),edge((i+1)%rim.length),tint(stone,1.12-i*.047));
    }
    if(!m.near)continue;
    m.box(.294*s,1.201,.065,.061,1.342,1.403,0x544c3d);
    m.beam([.209*s,.92,1.171],[.32*s,.887,1.51],.11,linen,6);
    m.beam([.32*s,.887,1.51],[.373*s,1.058,1.806],.077,linen,6);
  }
  const curl=[[.961,.953,.292],[1.297,1.076,.227],[1.627,1.281,.173],[1.787,1.711,.121],[1.741,2.141,.087],[1.882,2.262,.134]];
  const point=(i,j)=>{
    const [z,h,r]=curl[i],a=j*TAU/n;
    const [u,v]=curl[Math.max(0,i-1)],[w,t]=curl[Math.min(curl.length-1,i+1)],b=Math.atan2(t-v,w-u);
    return [r*cos(a),h+r*sin(a)*cos(b),z-r*sin(a)*sin(b)];
  };
  for(let i=1;i<curl.length;i++)for(let j=0;j<n;j++){
    m.face(point(i-1,j),point(i-1,j+1),point(i,j+1),point(i,j),tint(stone,.899+.038*i));
    if(i===curl.length-1)m.tri(point(i,j),point(i,j+1),[0,2.261,1.876],shade);
  }
  if(m.near)m.beam([0,1.121,-1.326],[.08,.098,-1.548],.073,shade);
}

function boatLanding(m){
  m.frame(99.137,2.649,-1.161,()=>elephant(m));
  m.box(7.284,3.333,3.824,1.741,quay,1.786,0x58948a);
  m.rect(7.284,3.175,3.824,2.081,1.831);
  m.box(7.284,2.441,3.233,.161,.338,1.473,0x405b5e);
  m.box(7.284,2.339,3.388,.497,.332,.467,linen);
  m.box(7.284,3.333,4.62,2.307,1.74,1.862,plinth);
  for(const s of both){
    m.box(7.284+1.825*s,.966,.094,.087,quay,1.771,iron);
    m.rect(7.284+1.825*s,.966,.094,.087,1.818);
  }
  m.face([5.027,2.021,2.38],[9.541,2.021,2.38],[9.541,1.656,.42],[5.027,1.656,.42],0x4766af);
  m.box(7.284,.425,4.514,.055,1.485,1.656,0x4160ab);
  if(!m.near)return;
  for(let i=0;i<4;i++)m.frame(4.198+i*2.333,6.431+variation(i)*.424,.049-i*.069,()=>{
    const c=[0xaf3932,0x973b36,0x2d7178,0x4483a6][i],y=-2.08+i*.014;
    m.ring(0,0,.443,1.043,y-.257,.696,1.443,y+.359,c,10,null);
    m.ring(0,0,.696,1.443,y+.359,.552,1.25,y+.33,0xd8b895,10,c);
    for(const s of both)m.box(0,s*.451,1.193,.255,y+.32,y+.377,linen);
    m.beam([0,y+.344,-1.413],[0,quay+.112,-2.236],.036,0x745f4b);
    m.rect(0,0,1.124,2.622,y+.409);
  });
}

// The boat is an exhibit. Two stepped square sails, a studded rounded
// shell, low projecting oars and a forked stern identify it from shore.
function turtleShip(m){
  m.frame(-22.886,16.178,.189,()=>{
    const hull=0x946435,gilt=0xd2a15d;
    const stations=[[-3.54,.536,-.618],[-2.9,.969,-.842],[-1.14,1.154,-.902],
      [1.262,1.106,-.922],[2.823,.91,-.88],[3.425,.51,-.707]];
    const skin=(i,s,t)=>{
      const [x,r,h]=stations[i];
      return [x*(.886+.114*t),-2.346+(2.346+h)*t,s*r*(.64+.36*t)];
    };
    const shell=(i,k)=>{
      const [x,r,h]=stations[i],a=PI*k/8;
      return [x,h+r*.753*sin(a),r*cos(a)];
    };
    m.block(stations.map(([x,r])=>[x,r]).concat(stations.map(([x,r])=>[x,-r]).reverse()),.039);
    for(let i=0;i<stations.length-1;i++){
      for(const s of both){
        const a=skin(i,s,0),b=skin(i+1,s,0),c=skin(i+1,s,1),d=skin(i,s,1);
        m.face(a,b,c,d,tint(hull,.84+variation(i)*.21));
        m.beam(d,c,.142,gilt);
        if(m.near){
          for(const f of [.421,.718])m.beam(mix(a,d,f),mix(b,c,f),.057,0x613d29);
          const n=i===0||i===4?1:3;
          for(let j=0;j<n;j++){
            const p=mix(mix(a,d,.44),mix(b,c,.44),(j+.5)/n);
            const q=[p[0]+.587,p[1]-.771,p[2]+.724*s];
            m.beam(p,q,.131,0xc29253);
            m.beam(mix(p,q,.581),q,.189,0xe0b778);
          }
        }
      }
      const step=m.near?1:2;
      for(let j=0;j<8;j+=step){
        const a=shell(i,j),b=shell(i+1,j),c=shell(i+1,j+step),d=shell(i,j+step);
        m.face(a,b,c,d,tint(0x853735,.89+variation(i+j)*.31));
        if(!m.near)continue;
        if(j%2===0)m.beam(a,b,.043,0x562f20);
        if(i!==0 && i!==4)for(let k=0;k<3;k++){
          const t=(k+.47)/3;
          const u=mix(a,b,t),v=mix(d,c,t);
          const p=mix(u,v,.51),q=rise(p,.152);
          m.tri(mix(u,v,.19),mix(u,v,.79),q,iron);
          m.tri([p[0]-.063,p[1],p[2]],[p[0]+.063,p[1],p[2]],q,0xb7a177);
        }
      }
    }
    for(const i of [0,5]){
      m.face(skin(i,-1,0),skin(i,1,0),skin(i,1,1),skin(i,-1,1),walnut);
      for(let j=0;j<8;j++)m.tri(mix(skin(i,-1,1),skin(i,1,1),.5),shell(i,j),shell(i,j+1),clay);
    }
    for(const s of both){
      m.beam([2.849,-1.521,s*.712],[3.933,-.936,s*.608],.196,gilt);
      m.beam([3.933,-.936,s*.608],[4.523,-.231,s*.576],.143,gilt);
    }
    m.beam([-3.224,-1.078,0],[-3.759,.278,0],.326,hull,8);
    m.box(-3.912,0,.823,.503,.088,.495,0xb08243);
    m.box(-4.286,0,.514,.446,.057,.246,walnut);
    for(const s of both){
      m.box(-4.08,s*.245,.103,.097,.292,.407,iron);
      m.beam([-3.884,.395,s*.186],[-3.459,.818,s*.233],.096,gilt);
    }
    for(const x of [-1.321,.998]){
      m.disc(x,0,.071,-.221,4.772,walnut,7);
      const wire=(a,b)=>m.beam(a,b,.034,0x80613d);
      for(const s of both)wire([x,4.393,0],[s<0?-3.192:3.112,-.456,s*.631]);
      for(let i=0;i<4;i++){
        const w=2.293-i*.197,t=.503+i*.945;
        m.box(x,0,w+.184,.076,t+.903,t+.984,0x86502e);
        const cloth=(u,h)=>[x+u*(w-h*.124)/2,t+.925*h,.058+.292*sin(PI*h)-.062*u*u];
        const n=m.near?4:2;
        for(let j=0;j<n;j++)m.face(cloth(-1,j/n),cloth(1,j/n),cloth(1,(j+1)/n),cloth(-1,(j+1)/n),tint(0xfff7db,.87+.116*sin(PI*(j+1)/n)));
        if(m.near)for(const u of [-.85,0,.85])for(let j=0;j<n;j++)
          wire(cloth(u,j/n),cloth(u,(j+1)/n));
      }
    }
    for(const x of [-2.69,2.68])m.box(x,0,.16,.383,-3.27,-2.312,iron);
  });
}

// The court contains small teaching models. Their proportions belong to
// the display in Sariwon and do not describe the original monuments.
function observatory(m){
  const n=m.near?18:4,cap=3.844;
  const r=t=>.579+.472*(1-t)**1.93;
  m.box(0,0,2.27,2.26,.489,.663,granite);
  m.rect(0,0,1.863,1.918,cap+.167);
  for(let i=0;i<n;i++){
    const t=i/n,u=(i+1)/n,b=.66+3.018*t;
    m.ring(0,0,r(t),r(t),b,r(u),r(u),.66+3.018*u,
      tint(linen,.926+.084*variation(i)),m.near?12:7,null,0,m.near?TEX.stone:0);
  }
  m.box(0,.702,.339,.067,2.01,2.537,0x373731);
  if(m.near){
    for(const s of both)m.box(.194*s,.689,.069,.127,2.006,2.574,linen);
    m.box(0,.715,.532,.183,1.977,2.084,granite);
    m.box(0,.656,.517,.171,2.486,2.578,linen);
  }
  for(const s of both) {
    m.box(.468*s,0,.183,1.349,3.628,3.824,linen);
    m.box(0,.46*s,1.36,.181,3.813,3.991,0xf2edde);
  }
}

function relicStones(m) {
  m.frame(14.182,55.402,-.118,()=>{
    deck(m,0,0,13.714,3.61,.126,.438,0xbcb29c,0);
    m.box(0,0,13.33,3.254,.422,.516,0x76824c);
    m.frame(4.033,0,0,()=>observatory(m));
    m.frame(.429,.023,.1,()=>{
      m.box(0,0,1.879,1.693,.511,.705,linen);
      const h=[.665,3.948,4.541,4.776],w=[.777,.727,.682,.536];
      const p=(i,j)=>{
        const a=TAU*(j%12)/12+.117;
        const unit=t=>Math.sign(t)*Math.abs(t)**.563;
        return [unit(cos(a))*w[i]+i*.037,h[i]-.132*variation(i*47+j%12),unit(sin(a))*w[i]*.74];
      };
      for(let j=0;j<12;j++){
        for(let i=0;i<3;i++)m.face(p(i,j),p(i,j+1),p(i+1,j+1),p(i+1,j),tint(0x767166,.788+.316*variation(i+13*j)));
        m.tri(p(3,j),p(3,j+1),[.026,4.749,0],0x898379);
      }
      m.rect(0,0,1.848,1.661,4.722);
      if(m.near){
        picture(m,.033,.601,.976,.976,3.12,inscription,0xa49d93);
        picture(m,.172,.574,.806,3.341,4.405,inscription,0x948e83);
        const rim=[[-.618,4.243,.536],[-.442,3.531,.553],[-.53,3.118,.578],[.013,3.049,.61],[.643,3.461,.519]];
        for(let i=1;i<rim.length;i++)m.beam(rim[i-1],rim[i],.087,0x8b8372);
      }
    });
    m.frame(-3.063,.166,.148,()=>{
      for(const s of both)m.ring(s*.837,0,.446,.713,.499,.296,.552,1.46,0x7c7764,6);
      rock(m,0,0,1.746,1.119,1.383,1.982,23);
      m.rect(0,0,3.452,2.317,1.984);
    });
    if(m.near)for(const x of [-3.06,.42,4.02]){
      m.box(x,1.411,.493,.164,.509,.668,linen);
      picture(m,x,1.512,.389,.533,.648,inscription,0xffe3ba);
    }
  });
}

function miniature(m) {
  const y=.639;
  m.box(0,0,5.327,2.98,.22,y,granite);
  m.box(0,0,5.142,2.759,y-.043,y+.06,0x77844e);
  m.box(0,.314,3.417,2.05,y+.04,y+.078,0xc1b79f);
  m.rect(0,0,5.334,2.988,y+1.16);
  const model=(x,z,w,d,h)=>{
    const b=y+.122;
    m.box(x,z,w+.149,d+.139,y+.078,b,linen);
    m.box(x,z,w,d,b,b+h,0xc7835c);
    if(m.near)for(const s of both){
      for(let j=-1;j<=1;j++)m.box(x+j*.323*w,z+s*d*.481,.212*w,.067,b+.048,b+h-.042,linen);
    }
    m.ring(x,z,w*.969,d*.979,b+h,w*.501,d*.274,b+h+.181,0x685557,4,0x705552,PI/4);
    m.box(x,z,w*.766,.067,b+h+.154,b+h+.24,plinth);
  };
  model(-1.49,.275,1.058,.736,.341);
  model(.663,-.44,1.21,.768,.37);
  model(0,1.136,.654,.324,.191);
  if(m.near)for(const s of both) {
    for(let j=0;j<4;j++)m.box(s*2.112,.916-j*.607,.084,.086,y+.053,y+.262,linen);
    m.ring(.558*s,-.988,.306,.223,y+.042,.163,.15,y+.217,0x687344,7);
  }
}

// The surveyed 2016 wall runs obliquely between the exhibits and the
// street. Its final spans step up the lower flank of the hill.
function courtWall(m){
  const marks=[.31,.31,.31,.31,.31,.31,.31,.31,.642,1.178,1.744,2.356,2.959,3.419,3.373];
  m.frame(-.82,56.38,2.22352,()=>{
    const run=50.301/14;
    for(let i=0;i<14;i++){
      const x=run*(i+.5),y=(marks[i]+marks[i+1])*.5;
      const top=y+1.456;
      m.box(x,0,run,.346,y-.693,top,0xe1d6bd);
      if(m.near)m.box(x,0,run,.406,y-.714,y+.481,plinth,TEX.stone,.62,.337);
      m.rect(x,0,run,.39,top+.148);
      for(const s of both){
        const p=t=>[x+t*run*.505,top,s*.359];
        m.face(p(-1),p(1),[x+run*.506,top+.159,0],[x-run*.506,top+.159,0],russet,TEX.tile);
      }
      if(m.near){
        m.box(x,0,run,.527,top-.121,top,granite);
        m.box(x-run*.495,0,.173,.52,y-.278,top+.091,linen);
      }
    }
    if(!m.near)return;
    m.frame(5.883,-2.072,PI,()=>miniature(m));
    // The guide mentions the rain gauge. Its place among the smaller
    // stone reproductions and the instrument details are estimates.
    for(const [i,x] of [10.671,13.32,16.46,19.657,22.159].entries())m.frame(x,-1.446,PI,()=>{
      const y=.381;
      m.box(0,0,1.441,1.441,.139,y,granite);
      m.box(0,0,.673,.628,y,1.054,linen);
      m.rect(0,0,1.156,1.106,i>2?2.54:1.68);
      if(i===0){
        m.disc(0,0,.191,1.046,1.718,0x696044,10);
        m.disc(0,0,.217,1.662,1.735,iron,10);
      }else if(i===1){
        m.ring(0,0,.106,.106,1.038,.436,.436,1.332,0x936e43,11,iron);
        m.tri([-.095,1.317,0],[.278,1.337,.048],[.244,1.716,0],0xd7b772);
      }else{
        const h=i===2?1.428:2.218;
        m.disc(0,0,.146,.933,h,granite,8);
        m.box(0,0,.492,.497,h-.113,h+.04,linen);
        if(i!==2)m.ring(0,0,.318,.317,h+.024,.106,.104,h+.264,plinth,4,linen,PI/4);
      }
      if(m.near){
        m.box(0,.864,.412,.127,.331,.604,linen);
        picture(m,0,.944,.329,.399,.559,inscription);
      }
    });
  });
}

// White piers and the overhanging tiled cap shelter a continuous
// illustrated history wall beside the eastern courtyard.
function historyGallery(m){
  m.frame(22,52,1.34872,()=>{
    const pitch=2.648;
    const images=[1,2,0,3,1,3,0,2,1,0,3,1];
    for(const [i,n,y] of [[0,4,.323],[4,4,.323],[8,2,.452],[10,2,.984]]){
      const x=(i+n/2)*pitch,d=n*pitch;
      m.box(x,0,d,.37,y-.654,y+2.634,linen);
      m.box(x,.039,d,.632,y-.636,y+.493,0xd5c19d,TEX.stone,1.099,.537);
      m.rect(x,.06,d,.649,y+2.781);
      m.rect(x,.084,d+.123,1.852,y+3.669,y+2.498);
      for(let j=0;j<n;j++){
        const u=x+(j+.5-n*.5)*pitch;
        picture(m,u,.217,pitch-.122,y+.567,y+2.449,scenes[images[i+j]],0xf9f0d9);
        if(m.near){
          m.box(u,.221,pitch,.125,y+.461,y+.559,granite);
          m.box(u,.26,pitch,.138,y+2.453,y+2.602,walnut);
        }
        m.box(u-pitch/2,.553,.169,.181,y-.366,y+2.731,chalk);
        m.rect(u-pitch/2,.553,.201,.21,y+2.72);
      }
      m.frame(x,.084,0,()=>verge(m,d+.113,1.821,y+2.69,.618,0x964736,0xc77959));
    }
    m.box(12*pitch,.553,.169,.181,.313,3.695,chalk);
    m.rect(12*pitch,.553,.201,.21,3.696);
  });
}

// The existing footway climbs the last metres to the hall. Clip the
// paving to the same 10 m terrain triangles under the two neighbouring
// sites. These are local levels for the documented pads in heritage.json.
function climbingCourt(m){
  const heights=[
    [-.5,-.1,.3,.3,.3,.3,.3],
    [0,.2,.3,.3,.3,.3,.3],
    [3,2.9,2.7,1.9,.8,.3,.3],
    [5,5,5,5,5,3.2,1.3],
    [5,5,5,5,5,5,4.8]
  ];
  const a=16.16*PI/180,c=cos(a),s=sin(a);
  const vertex=(i,j)=>{
    const u=10*i-54.9692,v=10*j+59.58515;
    return [u*c+v*s,heights[j][i],v*c-u*s];
  };
  const layers=[
    [[[-.798,62.443],[-.798,70.34],[-7.09,70.34]],0],
    [[[21.071,56.971],[22.398,56.971],[25.361,70.34],[21.071,70.34]],0],
    [[[-7.09,70.34],[25.361,70.34],[27.93,82.74],[16.34,88.807],[-20.012,99.27],[-23.9,95.814]],0],
    [[[1.232,70.34],[3.812,70.34],[4.329,92.244],[1.746,93.018]],1],
    [[[17.14,70.34],[18.717,70.34],[19.075,86.982],[17.48,87.812]],1],
    [[[-14.669,80.269],[27.37,80.269],[27.64,81.558],[-15.66,81.558]],2]
  ];
  const trim=(points,[x,z],[u,v])=>{
    const inside=p=>(u-x)*(p[2]-z)-(v-z)*(p[0]-x),poly=[];
    for(let i=0;i<points.length;i++){
      const A=points[i],B=points[(i+1)%points.length],h=inside(A),k=inside(B);
      if(h>=0)poly.push(A);
      if(h*k<0)poly.push(mix(A,B,h/(h-k)));
    }
    return poly;
  };
  for(let i=0;i<6;i++)for(let j=0;j<4;j++){
    const A=vertex(i,j),B=vertex(i+1,j),C=vertex(i,j+1),D=vertex(i+1,j+1);
    const uv=([x,,z])=>[(x*c-z*s+54.9692)*.1-i,(x*s+z*c-59.58515)*.1-j];
    for(const t of [[A,B,C],[B,D,C]])for(const [polygon,k] of layers){
      let q=t;
      for(let n=0;n<polygon.length;n++)q=trim(q,polygon[n],polygon[(n+1)%polygon.length]);
      for(let n=2;n<q.length;n++){
        const r=[q[0],q[n-1],q[n]];
        m.tri(...r.map(p=>rise(p,.041+.027*k)),k?0xd5c6ab:0xa69e8e,m.near?TEX.paving:0,r.map(uv));
      }
    }
  }
}

function exhibits(m){
  climbingCourt(m);
  deck(m,10.135,63.669,21.85,13.372,.132,.409,0xa69e8e);
  if(m.near){
    for(const x of [2.368,17.931])m.box(x,63.662,x<3?2.54:1.57,13.326,.403,.434,0xd9c8a8);
    m.box(10.132,65.317,21.761,1.283,.406,.446,0xd9c8aa);
  }
  // The public footway passes between the red posts at x=2.13.
  m.frame(2.165,56.339,0,()=>{
    for(const s of both){
      m.box(2.373*s,0,.379,.403,.219,3.254,clay);
      m.box(2.373*s,0,.494,.527,.208,.829,granite);
      m.rect(2.373*s,0,.49,.517,3.278);
      m.box(2.373*s,.643,.188,1.324,.534,2.962,0x833229);
      m.rect(2.373*s,.643,.201,1.318,2.986);
    }
    tie(m,0,0,5.489,3.088,.312,beamEnd);
    verge(m,6.139,2.814,3.406,.854);
    m.box(4.913,0,4.65,.28,.176,2.191,linen);
    m.rect(4.913,0,4.65,.299,2.286);
    m.box(3.966,0,2.668,.34,.397,2.106,clay);
    m.box(4.913,0,4.712,.49,2.147,2.269,russet);
  });
  courtWall(m);
  relicStones(m);
  historyGallery(m);
}

// Food is recorded by type along the street. The shop signs, onggi and
// serving tables are an interpretation of life under the green-tiled eaves.
function shop(m,j){
  const w=j===0?2.037:1.694;
  m.box(0,3.46,2.36,.17,.846,3.671,walnut);
  m.rect(0,3.526,2.267,.267,3.623);
  m.box(0,3.727,w+.158,.279,3.441,4.259,0x562f20);
  picture(m,0,3.89,w,3.486,4.203,signs[j]);
  for(const s of both){
    m.box(s*2.624,3.46,2.273,.211,1.434,3.363,0x704533);
    picture(m,s*2.624,3.592,2.13,1.524,3.255,lattice,0xfff4d3);
    picture(m,s*.553,3.581,1.011,1.522,3.205,lattice,0xe9dcb3);
    if(!m.near)continue;
    m.box(s*2.624,3.635,2.375,.198,1.386,1.524,walnut);
    for(const u of [.078,1.075,2.639,3.953])
      m.box(s*u,3.62,.093,.108,u<2?.896:1.48,3.406,0x854f37);
    m.box(s*.153,3.666,.07,.122,1.717,2.076,0xb3945b);
    m.box(s*.567,3.597,.822,.068,1.021,1.41,0x90583c);
    m.box(s*1.224,3.578,.156,.167,.875,4.53,clay);
  }
  if(!m.near)return;
  m.box(0,3.624,2.501,.273,.871,.97,0xa79c84);
  const jar=(x,z,k,c)=>{
    const b=.873;
    m.ring(x,z,k*.681,k*.681,b,k,k,b+k*1.232,c,9,null);
    m.ring(x,z,k,k,b+k*1.232,.606*k,.606*k,b+k*1.856,tint(c,1.146),9,null);
    m.ring(x,z,.802*k,.802*k,b+k*1.816,.551*k,.551*k,b+k*2.073,tint(c,.76),9);
    m.disc(x,z,k*.234,b+k*2.06,b+k*2.201,c,7);
    m.rect(x,z,k*1.881,k*1.879,b+k*2.18);
  };
  if(!j){
    jar(-3.261,4.159,.449,0x604031);
    jar(-2.386,4.072,.392,0x6c4434);
    jar(-1.623,4.041,.304,0x523529);
    return;
  }
  const wood=0x95613e;
  m.box(-2.589,4.013,2.161,.742,1.44,1.573,wood);
  for(const s of both)m.box(-2.589+.866*s,4.013,.147,.595,.862,1.484,walnut);
  m.rect(-2.589,4.013,2.153,.74,1.602);
  if(j===1){
    // Shallow iron griddle, handle and earthen bowls.
    m.disc(-2.986,4.016,.324,1.568,1.667,iron,12);
    m.beam([-2.762,1.637,4.015],[-2.293,1.71,4.145],.071,walnut);
    for(const s of both)m.ring(-1.981,s*.171+4.014,.079,.079,1.57,.144,.144,1.734,linen,9,0x926539);
  }else {
    m.box(-2.869,4.011,1.13,.481,1.56,1.627,0xd3ab68);
    for(let i=0;i<4;i++)for(const s of both)
      m.box(-3.245+.242*i,4.017+s*.11,.205,.171,1.628,1.743,i%3?linen:0xada974);
    m.ring(-2.019,4.014,.184,.184,1.567,.235,.235,1.911,0xbd8b54,10,0xd3be90);
    m.box(-2.019,4.014,.221,.079,1.902,2.006,walnut);
  }
}

function sideWing(m){
  m.box(0,0,10.728,7.634,.078,4.476,0xdeceb4);
  m.box(0,0,10.791,7.777,.063,1.426,plinth,TEX.stone,.781,.391);
  m.rect(0,0,10.78,7.74,4.476);
  for(const s of both)m.frame(0,0,s>0?0:PI,()=>{
    if(m.near)for(const x of [-3.38,0,3.38]){
      m.box(x,3.855,1.911,.094,1.823,3.377,0x924e37);
      picture(m,x,3.914,1.742,1.922,3.289,lattice,0xafa487);
    }
    m.box(0,3.817,10.787,.162,3.972,4.478,0x7e4935);
  });
  roof(m,13.782,10.051,4.698,2.621,false,0x636958);
}

function lakeHouse(m){
  deck(m,0,.436,21.32,7.461,-.21,.491,granite);
  m.box(0,0,20.819,6.27,.47,3.811,0xeae0cb);
  m.box(0,0,20.924,6.389,.426,1.154,0x994e3d);
  m.rect(0,0,20.934,6.614,3.811);
  for(const s of both)m.frame(0,0,s>0?0:PI,()=>{
    for(const x of [-8.381,-5.38,-2.379,.622,3.623,8.758]){
      m.box(x,3.17,1.175,.114,1.915,2.906,0x4e4842);
      if(m.near){
        m.box(x,3.252,.062,.071,1.902,2.922,0xb99d7c);
        m.box(x,3.261,1.291,.156,1.847,1.935,linen);
      }
    }
    m.box(0,3.117,21.205,.344,3.582,3.898,0x934d3f);
    if(m.near)panel(m,0,3.322,20.981,3.609,3.841,ends);
  });
  roof(m,23.238,8.154,4.064,1.836,true);
  m.frame(6.159,0,0,()=>{
    deck(m,0,4.941,4.324,1.592,.12,.491,granite);
    m.box(0,3.248,2.04,.245,.466,3.148,walnut);
    m.rect(0,3.279,2.11,.272,3.184);
    for(const s of both){
      m.box(1.674*s,4.887,.278,.274,.471,3.481,linen);
      m.rect(1.674*s,4.887,.321,.317,3.518);
      if(m.near)picture(m,.481*s,3.401,.844,1.495,2.824,lattice,0x946f52);
    }
    tie(m,0,4.891,4.047,3.121,.311,beamEnd);
    m.frame(0,3.923,PI/2,()=>verge(m,4.576,4.831,3.596,1.091));
  });
}

function eateries(m){
  m.frame(25.6,23.35,-.20246,()=>lakeHouse(m));
  for(const [x,z,h] of [[13.39,21.36,7.38],[41.449,19.612,9.06]])willow(m,x,z,.195,h,x);
  m.frame(43.28,57.85,PI-.193,()=>{
    deck(m,0,.461,26.997,12.18,-.023,.879,0xbeb09a);
    deck(m,0,6.857,26.997,.614,.302,.69,granite);
    m.box(0,-.875,24.866,8.489,.824,4.787,0xe0cfb4);
    m.box(0,-.875,24.999,8.612,.756,1.402,0x9f9984,TEX.stone,.681,.399);
    m.rect(0,-.743,24.987,8.977,4.846);
    for(let i=0;i<3;i++)m.frame((i-1)*8.011,0,0,()=>shop(m,i));
    for(const s of both){
      for(const x of [2.024,5.967,10.011,12.226]){
        const u=s*x;
        m.box(u,5.997,.374,.37,.849,1.216,granite);
        m.disc(u,5.997,.138,1.188,4.872,clay,m.near?8:5);
        m.rect(u,5.997,.362,.37,4.85);
        if(m.near){
          m.box(u,5.997,.433,.431,4.304,4.556,pine);
          m.box(u,5.997,.824,.408,4.543,4.749,russet);
          m.box(u,5.132,.193,2.746,4.798,5.036,walnut);
        }
      }
      m.frame(12.409*s,-.749,-s*PI/2,()=>{
        for(const x of [-2.386,0,2.386]){
          m.box(x,.034,1.786,.139,1.785,3.647,walnut);
          if(m.near)picture(m,x,.139,1.66,1.856,3.51,lattice,0xb7ad8c);
        }
      });
      m.frame(8.136*s,-10.534,s*PI/2,()=>sideWing(m));
    }
    for(const x of [-8,0,8])tie(m,x,5.998,8,4.625,.363);
    m.box(0,-5.021,25.287,.418,4.271,4.873,0x904936);
    for(const x of [-3.168,0,3.168])m.box(x,-5.139,1.711,.144,1.963,3.421,walnut);
    roof(m,28.648,14.417,5.236,3.028,false,0x697262);
  });
}

// The second, open crossing of the eastern pond follows w1060482347.
// Rails meet at the bisector of each bend. Side-by-side piers support the
// spans without a solid wall through the water or across the approaches.
function eastCauseway(m){
  const path=[[36.93,-32.11],[54.01,-24.59],[62.59,-37.5],[77.25,-47.32],
    [81.89,-59.34],[78.58,-60.56],[83.39,-75.21]];
  const high=[.219,.219,.329,.463,.579,.731];
  const span=path.slice(1).map(([x,z],i)=>{
    const [u,v]=path[i],L=Math.hypot(x-u,z-v);
    return [(x-u)/L,(z-v)/L,L];
  });
  function end(i,s){
    const [x,z]=path[i];
    const [u,v]=span[Math.max(0,i-1)],[a,b]=span[Math.min(i,span.length-1)];
    const k=1.323*s/(1+u*a+v*b);
    return [x-(v+b)*k,z+(u+a)*k];
  }
  for(let i=0;i<span.length;i++){
    const [x,z]=path[i],[u,v,L]=span[i],h=high[i];
    m.frame(x,z,Math.atan2(v,u),()=>{
      if(i!==4){
        if(i===5){
          deck(m,4.14,0,8.28,2.934,h-.288,h,granite);
          deck(m,(8.28+L)/2,0,L-8.28,2.934,h-.161,h+.139,granite);
        }else deck(m,L/2,0,L,2.934,h-.288,h,granite);
      }
      if(i<4)for(let j=1;j<=3;j++){
        const a=j*L/4;
        m.box(a,0,.396,2.781,h-.481,h-.272,plinth);
        for(const s of both)m.box(a,.993*s,.312,.306,-2.078,h-.472,plinth);
      }
      if(i>0&&i<4){
        const d=i===1?3.867:3.437;
        deck(m,0,0,d,d,h-.364,h+.032,linen);
        m.box(0,0,1.186,1.18,-2.166,h-.359,plinth);
      }
      if(i===4)deck(m,L/2,0,L+3.51,3.853,h-.473,h+.028,linen);
    });
    for(const s of both){
      const [a,b]=end(i,s),[c,d]=end(i+1,s),w=Math.hypot(c-a,d-b);
      m.frame((a+c)/2,(b+d)/2,Math.atan2(d-b,c-a),()=>{
        const y=i===5?h+.089:h;
        m.box(0,0,w,.126,y+.717,y+.839,linen);
        m.rect(0,0,w,.156,y+.858,h-.177);
        if(!m.near)return;
        m.box(0,0,w,.124,y+.267,y+.372,granite);
        const n=Math.ceil(w/1.59);
        for(let j=0;j<=n;j++){
          if(j===n&&i!==5)continue;
          const X=w*(j/n-.5);
          m.box(X,0,.147,.169,h-.135,y+.901,linen);
        }
      });
    }
  }
  // Low summer foliage in the sheltered corner behind the first two spans.
  m.foliage(()=>{
    for(const [x,z,r] of [[47,-38.5,3],[48.23,-45.4,4.4],[53.81,-42.56,3.75],[56.28,-51.42,4.2]]){
      const n=m.near?13:1;
      for(let i=0;i<n;i++){
        const a=2.48*i,s=r*Math.sqrt(i/n),d=.87+.51*variation(x+i);
        const u=x+s*cos(a),v=z+s*sin(a),y=-.441+.067*variation(z-i);
        m.ring(u,v,d,.72*d,-.518,.834*d,.712*d,y,tint(0x598456,.86+.34*variation(x-i)),5);
      }
    }
  });
}

function northBank(m) {
  eastCauseway(m);
  // Retaining wall and a small red door along the diagonal bank beside
  // the surviving footway. The entrance of the crossing stays open.
  m.frame(15.985,-18.306,-.5437,()=>{
    const L=21.86;
    m.box(L/2,0,L,.469,-1.867,.825,0xc9bda4,TEX.stone,1.038,.517);
    m.box(L/2,0,L,.48,.789,1.494,0xe7ddc7);
    m.box(L/2,0,L,.56,1.451,1.576,slate);
    m.rect(L/2,0,L,.571,1.566);
    m.frame(5.674,0,0,()=>{
      m.box(0,0,2.022,.764,.146,2.454,0x773e32);
      m.rect(0,0,2.135,.842,2.493);
      for(const s of both)m.box(.982*s,0,.237,.824,.132,2.514,linen);
      verge(m,2.667,1.811,2.593,.469);
    });
  });
  m.frame(-26.376,-32.27,-.1521,()=>{
    deck(m,0,0,16.743,9.437,.418,1.071,granite);
    m.box(0,-.682,15.071,6.841,1.048,4.267,0xc9855e);
    m.rect(0,-.682,15.133,7.199,4.334);
    m.box(0,-.682,15.131,6.917,1.056,1.688,0x974e3b);
    for(const s of both){
      m.box(s*4.714,2.839,4.038,.197,1.822,3.602,walnut);
      if(m.near)picture(m,s*4.714,2.951,3.886,1.945,3.512,lattice,0xe1bb8c);
      m.box(s*1.904,3.88,.26,.266,1.036,4.198,clay);
      m.rect(s*1.904,3.88,.284,.283,4.186);
    }
    m.box(0,2.786,2.561,.188,1.062,3.707,0x624031);
    tie(m,0,3.868,4.426,3.744,.359);
    m.frame(0,3.52,PI/2,()=>verge(m,4.81,4.994,4.091,1.217));
    m.frame(0,-.688,0,()=>roof(m,17.964,9.087,4.674,2.069,true));
    deck(m,0,5.186,5.228,.943,.418,.926,granite);
  });
  for(const [x,z,h,b] of [[-49,-12,8.6,-.28],[-55,-2,9.7,-.9],[-54,10,8.367,-1.6],
    [-56.61,24,9.7,-1.55],[-12,-41,10.949,.58],[-39.31,-30,9.69,.75],
    [-37.97,-43.27,10.414,1.13],[45.426,18.15,8.14,.25],[56.569,14.911,9.722,.342]])
    grove(m,x,z,b,h,x+z);
  willow(m,-43.14,-15.944,-.463,8.351,51);
  for(const [x,z] of [[15.087,30.569],[19.1,30.283],[23.014,29.717],[27.027,28.644]])
    bush(m,x,z,.276,.59,x);
}

export function folkstreet(m) {
  sideCourt(m);
  northBank(m);
  waterfront(m);
  turtleShip(m);
  exhibits(m);
  eateries(m);

  // The road centreline is 1.6 m east of the mapped bridge centroid.
  m.frame(1.6,0,0,()=>{
    deck(m,0,4.61,8.398,54.38,-2.843,.176,0x9a9992,0);
    for(const s of both){
      deck(m,s*7.115,4.61,5.832,54.38,-2.843,.28,0xd4c8b5);
      for(const z of [6.942,12.631,18.32,24.009,29.698])lantern(m,s*4.645,z);
      for(const z of [-8.439,s>0?-18.92:-16.131])lantern(m,s*4.645,z);
      const rails=s>0?[[-22.417,-20.722],[-15.366,-11.42]]:[[-22.417,-11.42]];
      for(const [start,end] of [[3.454,31.64],...rails]) {
        m.box(s*9.889,(start+end)/2,.211,end-start,.759,.893,0xe3d8c4);
        const n=Math.ceil((end-start)/(m.near?1.917:4));
        for(let j=0;j<=n;j++)
          m.box(s*9.889,start+(end-start)*j/n,.23,.27,.242,.857,granite);
        m.rect(s*9.889,(start+end)/2,.224,end-start,.91);
      }
    }
    deck(m,-13.217,-4.573,6.397,11.889,-3.324,.28,granite);
    deck(m,12.202,-17.121,4.352,10.678,-1.301,.28,granite);
    // Narrow perimeter steps meet the diagonal lane beside the guide.
    deck(m,15.078,-21.464,1.4,4.038,-.41,.143,granite);
    deck(m,12.271,-22.972,4.214,1.026,-.41,.143,granite);
    for(const s of both){
      deck(m,s*7.115,-23.011,5.832,.862,-.412,.143,granite);
      deck(m,s*7.115,32.191,5.832,.782,-.412,s>0?.193:.147,granite);
    }
    guide(m,13.352,-17.023);
    stoneGate(m);
    for(const [x,z] of [[10.835,-21.78],[11.36,-13.35],[-15.714,-9.933]])bush(m,x,z,.27,.712,x-z);
  });
}


// Provincial Art Theatre. The 2019 oblique view and OSM parts separate
// the stage house, auditorium, foyer, gallery link and rehearsal wing.
const limestone=0xe4deca,band=0xb6b4aa,glass=0x414c57,aluminium=0xa2a49f;

function annex(m,x,z,w,d,h,levels){
  m.box(x,z,w,d,.062,h,limestone);
  m.box(x,z,w+.109,d+.117,.055,2.106,plinth,m.near?TEX.stone:0,1.08,.462);
  m.box(x,z,w+.35,d+.35,h-.263,h+.052,band);
  m.rect(x,z,w,d,h+.05);
  for(const a of [0,PI/2,PI,3*PI/2])m.frame(x,z,a,()=>{
    const length=a%PI?d:w,face=a%PI?w/2:d/2;
    if(length<5.29)return;
    const n=Math.floor((length-2.03)/3.78);
    for(let i=0;i<n;i++)for(let j=0;j<levels;j++){
      const u=(i-(n-1)/2)*3.78,y=2.815+(h-3.03)*j/levels;
      const p=(s,t)=>[u+s*1.13,t,face+.032];
      m.wall(p(-1,y),p(1,y),p(-1,y+2.23),p(1,y+2.23),glass,TEX.glass,2,1);
      if(m.near){
        m.box(u,face+.093,2.556,.198,y-.151,y+.027,band);
        m.box(u,face+.071,.096,.127,y,y+2.224,aluminium);
      }
    }
  });
}

function doors(m,x,z){
  m.box(x,z,3.337,.168,2.351,6.446,glass,TEX.glass,1.113,2.09);
  m.box(x,z+.104,3.518,.156,5.263,5.589,limestone);
  if(!m.near)return;
  for(let j=-2;j<=2;j++)m.box(x+j*.81,z+.119,.103,.113,2.345,6.47,aluminium);
  for(const s of both) {
    const u=x+.275*s;
    m.box(u,z+.263,.05,.065,3.245,3.919,0xb39551);
    for(const h of [3.257,3.866])m.box(u,z+.19,.055,.161,h,h+.052,0xc4a567);
  }
}

function urn(m,x,z){
  m.box(x,z,1.644,1.64,2.328,3.359,granite);
  m.box(x,z,1.766,1.756,3.291,3.527,linen);
  m.ring(x,z,.422,.422,3.527,.55,.55,3.909,plinth,12,null);
  m.ring(x,z,.548,.548,3.906,.978,.978,4.25,granite,14,null);
  m.ring(x,z,.978,.978,4.25,1.04,1.04,4.61,granite,14,null);
  m.ring(x,z,1.04,1.04,4.61,.926,.926,4.69,linen,14,0x6d634c);
  if(m.near){
    m.box(x,z,1.827,1.812,2.348,2.513,0xbbbaa9);
    m.ring(x,z,.933,.933,4.196,1.016,1.016,4.316,0xe0d8c4,14,null);
    for(let j=0;j<13;j++){
      const a=TAU*j/13;
      m.beam([x+.567*cos(a),3.893,z+.567*sin(a)],[x+.96*cos(a),4.236,z+.96*sin(a)],.061,linen);
    }
  }
  m.rect(x,z,1.75,1.73,4.666);
}

function foyer(m) {
  m.box(0,31.072,54.488,18.759,.1,17.632,limestone);
  m.rect(0,31.269,54.488,19.133,17.63);
  for(let i=-2;i<=2;i++)doors(m,i*4.854,40.541);
  for(let i=0;i<6;i++){
    const x=(i-2.5)*4.855;
    m.box(x,41.093,.897,1.441,2.279,6.791,limestone);
    m.rect(x,41.093,.871,1.433,6.791);
  }
  for(const s of both) {
    // The radial ribs follow the lower drum of the enclosed stair.
    const x=21.08*s;
    m.disc(x,36.355,4.792,2.334,18.858,0xd8d5c9,m.near?26:14);
    m.disc(x,36.355,4.829,18.786,19.018,band,m.near?26:14);
    m.disc(17.626*s,39.883,2.635,2.319,6.689,0xd2ccbb,18);
    m.rect(17.626*s,41.022,4.89,2.461,6.648);
    if(m.near)for(let i=1;i<=12;i++){
      const y=2.32+.326*i;
      m.ring(17.626*s,39.883,2.647,2.647,y,2.647,2.647,y+.041,0xb5af9c,16,null);
    }
    m.box(s*24.47,41.762,5.91,4.179,2.301,17.771,limestone);
    m.rect(s*24.47,41.762,5.91,4.179,17.771);
    m.box(s*24.47,43.942,5.923,.206,16.9,17.836,0xe8e2ce);
    m.box(s*27.101,32.9,1.492,20.676,1.64,17.753,limestone);
    m.rect(s*27.101,32.9,1.492,20.676,17.753);
    m.frame(s*27.875,33.41,-s*PI/2,()=>{
      m.box(0,0,10.597,.183,2.371,15.581,0xd2d0c3);
      m.box(-2.343,.117,1.293,.142,2.468,11.38,glass,TEX.glass,1.5,1.822);
      m.box(.426,.125,4.133,.146,9.798,11.381,glass,TEX.glass,1.324,1.879);
    });
  }
  m.box(0,42.356,43.776,3.892,6.6,8.106,limestone);
  m.rect(0,42.357,43.776,3.892,17.69,6.6);
  m.box(0,42.318,43.781,3.848,14.961,17.654,limestone);
  m.box(0,41.16,43.49,1.428,8.061,14.972,0x293237,TEX.glass,2.784,1.734);
  m.box(0,42.295,32.464,1.064,9.06,14.096,limestone);
  panel(m,0,42.875,4.816,9.27,13.7,crest);
  for(const s of both) {
    // Both oblique and head-on views show five fins across six dark gaps.
    for(let i=0;i<5;i++){
      const y=9.119+i*1.13,u=s*(10.375+.348*Math.abs(i-2));
      const a=[u,y,42.891],b=[21.638*s,y,44.31],c=[21.638*s,y,41.88];
      m.tri(a,b,c,granite);
      m.tri(rise(c,.222),rise(b,.222),rise(a,.222),linen);
      m.face(a,b,rise(b,.222),rise(a,.222),chalk);
      m.face(a,c,rise(c,.222),rise(a,.222),plinth);
      if(m.near)m.beam(rise(a,.21),rise(b,.21),.094,0xede5cc);
    }
  }
  if(m.near){
    m.box(0,44.247,43.197,.163,7.983,8.159,0xd0ccc0);
    m.box(0,44.182,42.527,.137,14.881,15.107,0xd4d1c6);
    for(const s of both){
      m.box(s*21.579,43.794,.431,.842,7.886,15.062,limestone);
      for(let i=0;i<4;i++){
        const x=s*(14.02+i*1.812);
        m.box(x,41.911,.114,.18,8.203,14.939,0x736e63);
      }
    }
    for(let i=-2;i<=2;i++){
      const x=i*4.854;
      for(let j=-1;j<=1;j++)
        m.box(x+j*.857,40.827,.642,.082,5.574,6.247,0x34424a);
      m.box(x,40.795,3.822,.185,6.274,6.463,0xd5d0bd);
      m.box(x,40.757,3.714,.272,2.347,2.403,0x9d9c8a);
    }
  }
  m.box(0,40.937,.902,.293,5.759,6.434,0x90342a);
}

function stageHouse(m) {
  m.box(1.299,-26.538,35.758,28.82,.083,28.26,limestone);
  m.box(1.299,-37.363,29.124,9.59,.18,28.39,limestone);
  m.rect(1.299,-26.538,35.758,28.82,28.38);
  m.rect(1.299,-37.363,29.124,9.59,28.39);
  m.box(1.299,-26.493,36.048,29.105,28.128,28.639,0xb6b6ac);
  for(const s of both)m.frame(1.299,-26.52,s>0?0:PI,()=>{
    m.box(0,14.409,30.32,.346,21.684,26.308,plinth);
    for(let i=-4;i<=4;i++) {
      m.box(i*3.214,14.67,3.074,.317,21.756,26.212,0xd6d2c2);
      m.box(i*3.214,14.885,3.019,.155,23.366,23.741,glass);
    }
  });
  m.box(0,31.147,.098,.108,17.622,19.819,band);
  m.box(-.672,31.147,1.344,.073,18.636,19.441,0xb13e36);
}

// The distant plaza photograph shows two kinds of lights. Flat white
// petals top the taller standards and small warm globes fan out below.
function theatreSquare(m){
  const slope=z=>.04*(84-z);
  const post=(x,z,petals)=>{
    const b=slope(z),cap=b+(petals?5.892:4.725);
    m.disc(x,z,.141,b-.332,cap,slate,7);
    m.rect(x,z,.454,.45,cap);
    if(!m.near){
      m.ring(x,z,.228,.228,cap-.42,.993,.963,cap+.67,petals?linen:0xc6a361,7);
      return;
    }
    m.disc(x,z,.311,b-.11,b+.585,plinth,9);
    m.disc(x,z,.227,b+.538,b+.987,iron,8);
    for(const j of (petals?[0,1]:[0])){
      const y=cap-j*1.09,n=petals?6:8;
      for(let i=0;i<n;i++){
        const a=TAU*i/n+j*.43,u=cos(a),v=sin(a);
        const d=petals?(j?.846:1.023):.975;
        const p=[x+d*u,y+.523,z+d*v],c=petals?0xfffce7:0xe6b563;
        m.beam([x,y-.273,z],p,.065,petals?0x497652:0x996948);
        const [X,H,Z]=p;
        m.ring(X,Z,.116,.116,H-.077,.214,.214,H+.155,c,6,null);
        m.ring(X,Z,.214,.214,H+.155,.116,.116,H+.341,c,6);
      }
    }
  };
  post(24.15,148.6,true);
  post(29.63,125.83,false);
  post(31.52,109.31,false);
  const x=-10.867,z=152.764,b=slope(z);
  for(let i=0;i<3;i++){
    const y=b-.197+.353*i;
    m.ring(x,z,2.113,1.527,y,2.138,1.55,y+.352,i%2?0x579caa:0xc2c1aa,m.near?12:8,i===2?0x625038:null);
  }
  m.rect(x,z,3.876,2.86,b+.983);
  if(m.near)for(let i=0;i<5;i++){
    const a=TAU*i/5;
    m.ring(x+1.027*cos(a),z+.611*sin(a),.88,.756,b+.787,.527,.453,b+1.149+.207*variation(i),0x607339,7);
  }
  // On this part of the square the 10 m DEM already supplies the walking
  // plane. A shallow finish follows its 4 percent grade to the main road.
  const corner=(x,z)=>[x,slope(z)+.052,z];
  m.wall(corner(-31.38,156.2),corner(27.5,156.2),corner(-31.38,92),corner(27.5,92),0xb4b0a4,m.near?TEX.paving:0,26,33);
}

export function hwangbuk(m){
  // Retain the public road on the western edge. The open plaza is on
  // the opposite side of the stage house, facing south-west.
  deck(m,-.48,62.3,78.062,43.38,-.619,.129,0xb8b4a6);
  deck(m,-.48,84.65,77.406,1.3,-.619,.013,0xb6aea0);
  theatreSquare(m);
  deck(m,-1.044,43.696,37.06,9.026,.046,2.346,0xd1cbb7);
  m.frame(-1.044,0,0,()=>{
    foyer(m);
    for(let i=0;i<13;i++){
      const t=2.346-i*(2.346-.129)/13,z=48.209+.464*i;
      m.box(0,z+.232,37.06+i*.751,.464,-.12,t,tint(granite,.964+.035*(i%2)));
      m.tread(0,z+.232,37.06+i*.751,.464,t);
      if(m.near)m.box(0,z+.464,37.06+i*.751,.057,t-.077,t,linen);
      // The same treads return around both corners towards the wings.
      if(i>0)for(const s of both){
        const x=s*(18.53+(i-.5)*.3755),d=z-46.841;
        m.box(x,z-d/2,.3755,d,-.12,t,granite);
        m.tread(x,z-d/2,.3755,d,t);
      }
    }
    for(const s of both) {
      deck(m,22.95*s,43.012,8.84,7.658,.053,2.346,0xd1cbb7);
      urn(m,s*17.618,46.822);
      m.box(s*23.149,46.535,8.384,.523,2.329,3.053,limestone);
      m.box(s*23.149,46.557,8.434,.572,3.177,3.339,linen);
      m.rect(s*23.149,46.535,8.384,.534,3.324);
      if(m.near)for(let j=0;j<=10;j++)m.box(s*(19.133+j*.805),46.541,.303,.467,3.023,3.193,granite);
    }
  });
  stageHouse(m);
  m.box(.866,3.262,54.065,36.938,.086,14.889,limestone);
  m.box(.866,3.262,54.552,37.468,14.758,15.44,band);
  m.rect(.866,3.262,54.065,36.938,15.44);
  for(const s of both) {
    m.frame(.866+s*27.06,3.447,-s*PI/2,()=>{
      m.box(0,0,36.956,.279,.097,2.016,plinth,TEX.stone,1.144,.433);
      for(let j=-5;j<=5;j++){
        const x=j*3.182;
        m.box(x,.17,1.411,.232,3.268,5.426,glass,TEX.glass,1.126,1.546);
        m.box(x,.17,1.411,.232,8.61,10.873,glass,TEX.glass,1.126,1.546);
        if(m.near)m.box(x+1.574,.178,.349,.476,2.006,13.175,limestone);
      }
      m.box(0,.173,35.419,.319,12.254,12.847,band);
    });
  }
  annex(m,-22.447,-24.263,12.041,19.214,13.182,2);
  annex(m,-.054,-37.052,49.56,6.282,12.915,2);
  annex(m,2.33,-43.967,47.103,7.287,12.425,2);
  annex(m,23.818,-28.494,9.111,24.056,13.561,2);
  annex(m,38.52,-30.478,20.412,20.129,8.633,1);
  annex(m,58.472,-31.413,19.63,30.615,12.793,2);
  annex(m,29.412,27.586,3.234,11.861,15.938,2);
}
