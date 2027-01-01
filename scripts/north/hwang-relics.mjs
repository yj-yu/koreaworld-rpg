// Four surviving outdoor sites. Source notes and estimated extents are in the
// landmark records. The upper works of the gates and lost halls are omitted.
import { TEX, PI, TAU, sin, cos, min, max, abs, mix, tint } from './model-kit.mjs';

const signs=[-1,1], stone=0xaba698, ash=0x8e887b, worn=0x757163, dark=0x514b42;
const wood=0x65513f, fern=0x6b793f, ochre=0xada169, moss=0x747650;
const earth=0x88765e, turf=0x8a9355, trail=0xaf9875, pale=0xccc7ba;
const paintings = {
  recess:[4,4,96,53], lotus:[104,4,145,53], stele:[153,4,197,112], bark:[205,4,252,112],
  granite:[4,61,71,112], schist:[78,61,145,112], sand:[4,120,81,179],
  green:[88,120,166,179], clay:[173,120,252,179], gray:[4,186,125,252], umber:[131,186,252,252]
};

function art(m,a,b,c,d,key,color=0xffffff) {
  const [l,t,r,bottom]=paintings[key];
  const uv=(x,y)=>[(x/256-.009)/.982,1-(y/256-.009)/.982];
  m.face(a,b,c,d,color,TEX.arch,[uv(l,bottom),uv(r,bottom),uv(r,t),uv(l,t)]);
}

function flat(m,x,z,w,d,y,key,base,repeat=3.2) {
  const u=m.near?Math.ceil(w/repeat):1,v=m.near?Math.ceil(d/repeat):1;
  const p=(i,j)=>[x+w*(i/u-.5),y,z+d*(j/v-.5)];
  for(let i=0;i<u;i++)for(let j=0;j<v;j++){
    const q=[p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1)];
    if(m.near)art(m,...q,key,tint(0xfffdf5,.974+.025*cos(2.71*i+j*4.9)));
    else m.face(...q,base);
  }
}

// Every terrace and individual step uses the same edges for walking and rendering.
function platform(m,x,z,w,d,b,y,key='green',wall='clay') {
  flat(m,x,z,w,d,y,key,key==='green'?turf:key==='sand'?trail:ash);
  const corners=[[-1,-1],[1,-1],[1,1],[-1,1]];
  for(let j=0;j<4;j++){
    const [a,c]=corners[j],[u,v]=corners[(j+1)%4];
    const n=m.near?Math.ceil((j%2?d:w)/3.1):1;
    const p=(i,h)=>[x+w*.5*(a+(u-a)*i/n),h,z+d*.5*(c+(v-c)*i/n)];
    for(let i=0;i<n;i++){
      const q=[p(i,b),p(i+1,b),p(i+1,y),p(i,y)];
      if(m.near)art(m,...q,wall,tint(0xeee8d8,.942+.058*sin(3*j+i)));
      else m.face(...q,wall==='clay'?earth:worn);
    }
  }
  m.tread(x,z,w,d,y);
}

// The near edge of the upper landing is at z. The last step meets a lower
// path along +Z. Narrow broken nosings and dirt joints sit below shoe level.
function steps(m,x,z,w,depth,y,base,n,weathered=false) {
  if(!m.near){
    const a=z+depth,h=base+.12;
    m.face([x-w/2,y,z],[x+w/2,y,z],[x+w/2,h,a],[x-w/2,h,a],ash);
    for(const s of signs)m.tri([x+s*w/2,y,z],[x+s*w/2,base,z],[x+s*w/2,h,a],worn);
    return;
  }
  for(let i=0;i<n;i++){
    const d=depth/n,v=z+(i+.5)*d,h=y+(base-y)*i/n;
    const nSlabs=weathered?3:2;
    m.box(x,v,w,d,base-.12,h-.04,worn);
    const part=j=>x-w/2+j*w/nSlabs+(j&&j<nSlabs?.16*sin(17*i+j):0);
    for(let j=0;j<nSlabs;j++) {
      const a=part(j)+.012,b=part(j+1)-.012;
      const color=tint(weathered?ash:stone,.965+.077*sin(2*i+5*j));
      m.box((a+b)/2,v,b-a,d-.024,h-.142,h,color);
      if(weathered)m.face([a,h-.12,v+d/2],[b,h-.12,v+d/2],[b-.046,h-.044,v+d/2],[a+.082,h-.044,v+d/2],tint(color,.76));
    }
    m.tread(x,v,w,d,h);
  }
}

function oval(m,x,z,w,d,y,t,n,angle=0) {
  m.block(Array.from({length:n},(_,i)=>{
    const a=angle+TAU*i/n;
    return [x+w*cos(a),z+d*sin(a)];
  }),t,y);
}

function shard(m,x,z,y,w,d,h,color=ash,yaw=0,solid=false) {
  const n=m.near?6:5;
  const rim=(i,r,t,u=0,v=0,a=0)=>{
    const q=yaw+TAU*i/n+a;
    return [x+w*(u+.5*r*cos(q)),y+h*t,z+d*(v+.5*r*sin(q))];
  };
  for(let i=0;i<n;i++){
    const a=rim(i,1,-.36),b=rim(i+1,1,-.36),c=rim(i+1,.91,.57,.02,0,.13),e=rim(i,.91,.57,.02,0,.13);
    const shade=tint(color,.914+.116*cos(i*4.23+yaw));
    if(!m.near){
      m.tri(a,b,rim(0,0,1,.084,-.028),shade);
      continue;
    }
    const t=j=>rim(j,.64,.89+.097*sin(TAU*j/n+yaw),.072,-.078,.38);
    m.face(a,b,c,e,tint(shade,.78));
    m.face(e,c,t(i+1),t(i),shade);
    m.tri(t(i),t(i+1),rim(0,0,1,.072,-.078),tint(color,1.12));
  }
  if(solid)oval(m,x,z,.464*w,.464*d,null,y+h,n,yaw);
}

function tufts(m,x,z,y,w,h,color=fern) {
  if(!m.near)return;
  for(let j=0;j<6;j++){
    const a=2.4*j+x-.73*z,u=w*cos(a),v=w*sin(a),b=.46+.25*cos(j*3.9);
    const p=(r,t,k)=>[x+r*u+k*v,y+t*h,z+r*v-k*u];
    const l=p(.29,.36,-.106),r=p(.29,.36,.106);
    m.tri(p(.096,-.167,0),l,r,tint(color,.72));
    m.tri(l,p(b,.734+.155*sin(j*4.17),.078),r,tint(color,1+.19*cos(a)));
  }
}

function weeds(m,x,z,y,rx,rz,n,color=fern) {
  if(!m.near)return;
  for(let i=0;i<n;i++){
    const a=2.4*i+x,r=.34+.62*abs(sin(3.1+i*12.04));
    const u=x+rx*r*cos(a),v=z+rz*r*sin(a),h=.24+.22*(1+sin(2*i+x));
    tufts(m,u,v,y,.27+h*.63,h,tint(color,1+.142*cos(a*3)));
    if(i%4===1) {
      const p=[u,y-.04,v],q=[u+.09,y+h*1.4,v+.03],t=[u+.15,y+h*1.62,v+.061];
      m.beam(p,q,.034,moss);
      m.beam(q,t,.054,ochre);
    }
  }
}

function bark(m,joints,w) {
  const p=(i,j)=>{
    const [x,y,z]=joints[i],r=.536*w*(1-.686*i/(joints.length-1)),a=TAU*j/6+.115*i;
    return [x+r*cos(a),y,z+r*sin(a)];
  };
  for(let i=1;i<joints.length;i++)for(let j=0;j<6;j++){
    art(m,p(i-1,j),p(i-1,j+1),p(i,j+1),p(i,j),'bark',tint(0xfffbe9,.921+.079*sin(j*2.11+i)));
  }
}

function groveTree(m,x,z,y,h,yaw,green,broad=false) {
  const trunk=h*.047;
  m.frame(x,z,yaw,()=>{
    const p=(u,v,w)=>[u*h,y+v*h,w*h];
    const stem=[p(0,-.15,0),p(-.018,.37,.034),p(.069,.59,.02),p(.036,.89,.071)];
    if(m.near) {
      bark(m,stem,trunk);
      for(let i=0;i<5;i++)m.beam(p(0,.078,0),p(.091*cos(1.26*i),-.018,.09*sin(1.26*i)),trunk*.52,wood,4);
      for(let i=0;i<6;i++){
        const a=i*2.4,r=.248-.017*i,t=.53+.073*i;
        const q=p(r*cos(a)+.036,t,r*sin(a)+.042);
        const bend=mix(stem[i<3?1:2],q,.63);
        bend[1]-=h*.063;
        m.beam(stem[i<3?1:2],bend,trunk*.454,wood,4);
        m.beam(bend,q,trunk*.27,wood,4);
      }
    } else m.beam(stem[0],stem[3],trunk,wood);
    const crown=()=>{
      if(!m.near){
        m.ring(0,0,h*.294,h*.302,y+h*.46,h*.116,h*.102,y+h*.99,green,6,green);
        return;
      }
      for(let i=0;i<7;i++){
        const a=2.4*i,r=i===6?0:.248-.017*i,t=.536+i*.073;
        const [u,v,w]=p(.036+r*cos(a),t,.042+r*sin(a));
        const R=h*(.202-i*.0085),H=R*(broad?.92:.55);
        const point=(j,l,s,f)=>[u+l*R*cos(a+TAU*j/6+f),v+H*s,w+.83*l*R*sin(a+TAU*j/6+f)];
        const col=tint(green,.88+.034*i);
        for(let j=0;j<6;j++) {
          const top=point(j,0,1.03,0),bottom=point(j,0,-.73,0);
          const b=point(j,1,0,0),c=point(j+1,1,0,0),d=point(j+1,.75,.61,.23),e=point(j,.75,.61,.23);
          m.tri(b,c,bottom,tint(col,.68));m.face(b,c,d,e,tint(col,1+.092*sin(j)));
          m.tri(top,d,e,tint(col,1.22));
        }
      }
    };
    if(broad)m.foliage(crown);else crown();
    oval(m,0,0,trunk*.62,trunk*.62,null,y+h*.59,6);
  });
}

// Joints, shallow bevels and headers are geometry at street level. Each
// continuous backing face remains in place when the stone courses recede.
function facing(m,x,z,a,w,b,t,rows,base,kind='granite',batter=0) {
  if(!m.near)return;
  m.frame(x,z,a,()=>{
    for(let j=0;j<rows;j++){
      const y=b+(t-b)*j/rows,h=(t-b)/rows;
      const n=max(1,Math.round(w/base)+(j%2&&w>base*2?1:0));
      const cut=i=>w*(i/n-.5)+(i>0&&i<n?w/n*(.12*sin(3.06*i+j*4.71)+.121*sin(j*.6+x+z)):0);
      const p=batter*max(0,3-j);
      for(let i=0;i<n;i++) {
        const u=cut(i)+.016,v=cut(i+1)-.016,k=.04+.053*(1+cos(i*3.67+j*2.65+x));
        const c=tint(kind==='granite'?0xfffcf1:0xf2ede2,.919+.092*sin(1.14*i-j*4.02+z));
        const f=[[u+.057,y+.025,p+k],[v-.044,y+.025,p+k],[v-.056,y+h-.038,p+k],[u+.043,y+h-.038,p+k]];
        const e=[[u,y,-.024],[v,y,-.024],[v,y+h,-.024],[u,y+h,-.024]];
        art(m,...f,kind,c);
        if(t-b>1.35&&j===rows-1&&i%3!==1){
          const u=(f[2][0]+f[3][0])*.5,z=p+k+.021;
          const tip=y+h*(.32+.14*sin(i+u));
          m.tri([u-.181,y+h-.038,z],[u+.148,y+h-.038,z],[u+.07,tip,z],tint(moss,.972+.121*sin(i*4.54)));
        }
        const shade=tint(kind==='granite'?stone:worn,.86+.103*sin(i+2*j));
        for(let k=0;k<4;k++){
          const s=(k+1)%4;
          m.face(e[k],e[s],f[s],f[k],tint(shade,[.56,.83,1.2,.89][k]));
        }
      }
    }
  });
}

function wornPath(m,points,w,y,base=trail) {
  const edge=(i,s)=>{
    const [x,z]=points[i],[u,v]=points[max(0,i-1)],[a,b]=points[min(i+1,points.length-1)];
    const r=(.49+.038*sin(i*1.38+s))*s*w/Math.hypot(a-u,b-v);
    return [x+(b-v)*r,y+.023,z+(u-a)*r];
  };
  for(let i=0;i<points.length-1;i++){
    const q=[edge(i,-1),edge(i,1),edge(i+1,1),edge(i+1,-1)];
    if(m.near)art(m,...q,'sand',tint(0xf3f0dd,.961+.039*cos(2*i)));
    else m.face(...q,base);
    if(!m.near)continue;
    for(let j=0;j<2;j++)for(const t of [.15,.41,.84]){
      const a=mix(q[j],q[3-j],t),b=mix(q[j],q[3-j],t+.1);
      const c=mix(a,mix(q[1-j],q[2+j],t+.04),-.115-.054*sin(i+j));
      m.tri(a,b,c,tint(base,.935+.042*cos(i*t)));
    }
  }
}

// Low tongues of grass soften the edge where the 10 m terrain resumes.
function fringe(m,x,z,w,d) {
  if(!m.near)return;
  for(const s of signs)for(const k of [0,1]){
    const len=k?d:w,a=k?-s*PI/2:s===1?0:PI;
    m.frame(x+(k?s*w/2:0),z+(k?0:s*d/2),a,()=>{
      const n=Math.ceil(len/1.409);
      const p=(i,t)=>{
        const u=2.17*i+.57*len+z;
        return [len*(i/n-.5),t===0?.018:t===1?-.046:.02-.22*t,t===0?-.191-.138*(1+sin(u)):t===1?.27+.185*sin(u):1.81+.72*sin(u+4)];
      };
      for(let i=0;i<n;i++){
        const c=tint(0x919558,.975+.073*sin(10*i+a));
        m.face(p(i,0),p(i+1,0),p(i+1,1),p(i,1),c);
        m.face(p(i,1),p(i+1,1),p(i+1,2),p(i,2),tint(c,.903));
      }
    });
  }
}

function bank(m,x,z,a,w,h,material=fern) {
  m.frame(x,z,a,()=>{
    const n=m.near?Math.ceil(w/1.38):3;
    const p=(i,side)=>{
      const u=x+1.71*i+z*.93,k=i===0||i===n?.15:1;
      const y=side===1?h*(.441+.24*sin(u))*k:side===0?h*(.492+.33*cos(u*1.51))*k:-.23;
      return [-w/2+w*i/n,y,h*(side===0?-.92:side*.81)+h*.27*cos(u)];
    };
    for(let i=0;i<n;i++){
      const c=tint(material,.97+.087*sin(3.27*i));
      const a=p(i,0),b=p(i+1,0);
      m.face([a[0],-.182,a[2]-.255],[b[0],-.182,b[2]-.255],b,a,tint(c,.74));
      m.face(a,b,p(i+1,1),p(i,1),c);
      m.face(p(i,1),p(i+1,1),p(i+1,2),p(i,2),tint(c,.83));
      if(m.near&&i%2===0){
        const [u,v,r]=p(i,1);
        tufts(m,u,r,v-.14,.48,.52);
      }
    }
  });
}

// Hakrimsa. The archive images show a tall finial. The published description
// records its loss, so only the upper roof and a short broken socket remain.
function pagoda(m,y) {
  const block=(r,b,t,c)=>m.box(0,0,r*2,r*2,y+b,y+t,c);
  const die=(r,b,t,k,lotus=false,invert=false)=>{
    block(r,b,t,lotus?ash:stone);
    if(!m.near)return;
    for(let j=0;j<4;j++)m.frame(0,0,j*PI/2,()=>{
      const pad=lotus?.018:.076,width=(2*r-2*pad)/k;
      for(let i=0;i<k;i++){
        const x=-r+pad+i*width,v=x+width;
        if(!lotus){
          art(m,[x,y+b+.012,r+.022],[v,y+b+.012,r+.022],[v,y+t-.012,r+.022],[x,y+t-.012,r+.022],'recess');
          continue;
        }
        const p=(s,h,d)=>[x+width*s,y+(invert?t-(t-b)*h:b+(t-b)*h),r+d];
        const a=p(0,.05,.021),v1=p(1,.05,.021),c=p(1,.95,.022),d=p(0,.95,.022);
        art(m,a,v1,c,d,'lotus');
        const u=p(.5,.88,.044),l=p(.19,.35,.045),q=p(.5,.18,.047),e=p(.81,.35,.045),f=p(.5,.43,.083);
        m.tri(q,l,f,stone);m.tri(q,e,f,pale);m.tri(l,u,f,0xb3ae9a);m.tri(e,u,f,0xd3c9b4);
      }
    });
  };
  block(.97,-.06,.14,worn);
  block(.9,.14,.22,stone);
  die(.792,.22,.636,2);
  block(.878,.636,.71,pale);
  die(.814,.71,.92,6,true,true);
  block(.67,.92,.99,worn);
  die(.604,.99,1.52,1);
  block(.654,1.52,1.59,ash);
  die(.73,1.59,1.78,6,true);
  block(.745,1.78,1.85,pale);
  block(.49,1.85,1.91,worn);
  const roof=(r,b,h)=>{
    if(m.near) {
      for(let j=0;j<4;j++){
        const k=r*(.532+j*.079);
        block(k,b+h*j*.089,b+h*(j+1)*.089,tint(stone,.84+j*.049));
      }
    }else block(r*.69,b,b+h*.356,ash);
    const n=m.near?6:2;
    for(let k=0;k<4;k++)m.frame(0,0,k*PI/2,()=>{
      const p=(i,d,t,lift)=>{
        const f=i*2/n-1;
        return [f*r*d,y+b+h*(t+lift*abs(f)**3.6),r*d];
      };
      for(let i=0;i<n;i++){
        const band=(d,t,l,e,u,v,c)=>m.face(p(i,d,t,l),p(i+1,d,t,l),p(i+1,e,u,v),p(i,e,u,v),c);
        band(.74,.347,0,1,.395,.162,worn);
        band(1,.395,.162,.996,.595,.157,stone);
        if(m.near){
          band(.996,.595,.157,.784,.796,.056,pale);
          band(.784,.796,.056,.45,.953,0,tint(stone,1.08));
        }else band(.996,.595,.157,.45,.953,0,stone);
      }
    });
    block(r*.451,b+h*.948,b+h,ash);
  };
  let b=1.91;
  for(const [r,h,w,rise] of [[.39,.506,.756,.378],[.329,.251,.683,.34],[.288,.218,.614,.318],[.248,.181,.537,.29],[.216,.158,.469,.262]]) {
    block(r,b,b+h,stone);
    if(m.near)for(const s of signs)for(const a of signs) {
      const q=r-.034;
      m.box(s*q,a*q,.116,.116,y+b-.011,y+b+h+.024,pale);
    }
    roof(w,b+h,rise);
    b+=h+rise;
  }
  block(.211,b,b+.061,stone);
  shard(m,0,0,y+b+.05,.29,.264,.116,worn,.33);
  m.rect(0,0,1.92,1.92,y+b);
}

function templeRecord(m) {
  m.box(0,0,1.57,1.06,-.068,.134,ash);
  m.box(0,0,1.33,.819,.134,.252,stone);
  m.box(0,0,1.12,.664,.252,.335,worn);
  m.box(0,0,.972,.352,.335,2.657,stone);
  m.box(0,0,1.27,.64,2.657,2.758,ash);
  m.rect(0,0,1.39,.844,3.28);
  if(!m.near){
    m.box(0,0,1.655,1.032,2.758,2.915,worn);
    m.box(0,0,.79,.48,2.915,3.19,ash);
    return;
  }
  for(const s of signs){
    art(m,[-s*.426,.403,s*.198],[s*.426,.403,s*.198],[s*.426,2.602,s*.198],[-s*.426,2.602,s*.198],'stele');
    for(let j=0;j<6;j++){
      const a=j/3-1,b=a+1/3;
      const p=(i,l,q,v)=>[i*l,v+.108*i**4,s*q];
      m.face(p(a,.596,.291,2.694),p(b,.596,.291,2.694),p(b,.842,.545,2.827),p(a,.842,.545,2.827),dark);
      m.face(p(a,.842,.545,2.827),p(b,.842,.545,2.827),p(b,.842,.545,2.929),p(a,.842,.545,2.929),ash);
      m.face(p(a,.842,.545,2.929),p(b,.842,.545,2.929),p(b,.383,0,3.163),p(a,.383,0,3.163),worn);
      m.beam(p(a,.84,.527,2.944),p(a,.382,0,3.18),.038,stone,4);
    }
    const u=[s*.842,3.037,-.545],v=[s*.842,3.037,.545],r=[s*.383,3.271,0];
    m.tri(u,v,r,worn);
    m.face(u,v,[s*.842,2.935,.545],[s*.842,2.935,-.545],ash);
    m.face([s*.842,2.935,.545],[s*.842,2.935,-.545],[s*.605,2.743,-.297],[s*.605,2.743,.297],dark);
    m.beam(u,r,.076,stone);m.beam(v,r,.076,stone);
    m.beam([0,3.188,0],[s*.399,3.27,0],.094,ash,6);
    m.beam([s*.399,3.25,0],[s*.439,3.36,0],.073,ash,5);
  }
}

export function hangnim(m) {
  platform(m,0,.8,26,24,-.27,0);
  fringe(m,0,.8,26,24);
  platform(m,0,-.68,11.8,10.16,-.12,.8,'sand','umber');
  for(const s of signs) {
    facing(m,3.665*s,4.4,0,4.47,.008,.8,3,.844,'schist');
    facing(m,5.9*s,-.68,-s*PI/2,10.16,.008,.8,3,1.01,'schist');
    m.frame(3.31*s,-5.76,PI,()=>steps(m,0,0,2.19,2.5,.8,0,5,true));
  }
  facing(m,0,-5.76,PI,11.8,.008,.8,3,.947,'schist');
  steps(m,0,4.4,2.86,2.5,.8,0,5,true);
  pagoda(m,.8);
  m.frame(8.78,2,-.162,()=>templeRecord(m));
  wornPath(m,[[.41,12.481],[.172,9.79],[0,6.84]],2.17,0);
  wornPath(m,[[.91,8.47],[3.45,8.372],[6.82,7.05],[8.19,5.18],[8.674,2.57]],1.391,0);
  for(const [x,z,a,h]of [[-9.87,-8.37,1.65,7.8],[-11.36,-3.51,2.03,6.63],[11.72,-6.47,2.93,7.26],[12.14,7.94,3.985,8.29],[-9.92,6.41,3.69,5.84],[4.06,-10.24,.17,5.49]]){
    groveTree(m,x,z,0,h,a,a<2.1?0x698043:0x486640,a<2.1||a>3.81);
    if(z<-10)weeds(m,x+.433,z,0,.483,.452,9);
    else weeds(m,x,z,0,1.45,1.31,9);
  }
  for(const s of signs) {
    bank(m,s*12.5,.64,-s*PI/2,21.3,.37);
    bank(m,7.86*s,11.925,0,9.29,.491);
    weeds(m,5.337*s,-1.08,.8,.41,2.61,11,0x868447);
    weeds(m,3.75*s,3.95,.8,1.55,.316,7);
    weeds(m,5.025*s,-4.917,.8,.436,.462,6);
    weeds(m,8.78+s*.943,1.91,0,.51,.766,13,ochre);
    weeds(m,2.9*s,5.743,0,1.286,.781,15,0x7d8e46);
    weeds(m,8.83*s,9.64,0,1.7,.86,11,0x788248);
    weeds(m,-9.541,s*2.11,0,.927,1.43,16,0x7b8748);
    for(let i=0;i<4;i++){
      const x=s*(2.23+.9*i),z=i%2===1?4.94:5.39;
      shard(m,x,z,0,.62,.449,.206+i*.039,ash,i);
    }
  }
  for(const s of signs)bank(m,8.334*s,-10.56,PI,6.858,.67,moss);
  bank(m,0,-10.56,PI,3.404,.36,moss);
  if(m.near)for(let i=0;i<23;i++){
    const a=2.399*i,r=3.1+.95*sin(4.39*i),x=r*cos(a),z=r*sin(a)-.72;
    if(x*x+z*z>3.6&&abs(x)>.96)tufts(m,x,z,.8,.218,.174+.044*sin(a),moss);
  }
  for(const [x,z,h]of [[-10.364,-4.71,.793],[-6.9,-9.78,.563],[10.21,-3.68,.884],[1.6,-10.64,.576]]) {
    shard(m,x,z,0,1.39,1.12,h,ash,x,true);
    weeds(m,x,z,0,.734,.456,7);
  }
}

// The nomination report describes the shared lower gateway of Pukso on
// PDF page 60 and identifies the surviving arch on page 191. Its exact
// curvature and masonry joints are inferred. No timber upper hall is shown.
function songdoArch(m) {
  const n=m.near?15:9,r=2.154,t=2.692,h=1.804,d=3.771;
  const p=(i,R,z)=>[R*cos(i*PI/n),h+R*sin(i*PI/n),z];
  const crown=i=>t+(i===0||i===n?0:.061+.034*sin(i*4.18));
  for(let i=0;i<n;i++){
    const count=m.near?7:1;
    for(let j=0;j<count;j++){
      const a=d*(1-2*j/count),b=d*(1-2*(j+1)/count);
      const pts=[p(i,r,a),p(i+1,r,a),p(i+1,r,b),p(i,r,b)];
      const shade=.592+.231*abs((a+b)/(2*d))+.057*cos(i*3.62+j*5.74);
      if(m.near)art(m,...pts,'granite',tint(0xfffbec,shade));
      else m.face(...pts,worn);
    }
    const o=(j,s)=>{
      const [x,y,z]=p(j,crown(j),s*d),u=cos(j*PI/n);
      return [x+.706*u**3,y+.072+.037*sin(1.179*j),z];
    };
    const outer=[o(i,1),o(i+1,1),o(i+1,-1),o(i,-1)];
    if(m.near) {
      const key=i<4||i>10?'umber':i<6||i>8?'clay':'green';
      for(let j=0;j<3;j++){
        const p=t=>mix(outer[0],outer[3],t/3),q=t=>mix(outer[1],outer[2],t/3);
        art(m,p(j),p(j+1),q(j+1),q(j),key,tint(0xeee9cf,.908+.074*sin(i+3*j)));
      }
    }else m.face(...outer,moss);
    for(const s of signs) {
      const a=p(i,r,s*d),b=p(i+1,r,s*d),c=o(i+1,s),e=o(i,s);
      if(m.near)art(m,a,b,c,e,'schist',0x887d6e);
      else m.face(a,b,c,e,worn);
      if(!m.near) {
        m.face(p(i,r,s*3.948),p(i+1,r,s*3.948),p(i+1,t,s*3.948),p(i,t,s*3.948),stone);
        m.face(a,b,p(i+1,r,s*3.948),p(i,r,s*3.948),ash);
        m.face(e,c,p(i+1,t,s*3.948),p(i,t,s*3.948),worn);
        continue;
      }
      const key=i===(n-1)/2,offset=.027;
      const z=s*(3.944+.043*sin(i*4.27+s)+(key?.114:0));
      const u=r-.016-(key?.052:0),v=t+.029+.037*cos(i*2.77+s)+(key?.096:0);
      const rim=[p(i+offset,u,z),p(i+1-offset,u,z),p(i+1-offset,v,z),p(i+offset,v,z)];
      const root=[a,b,c,e];
      art(m,...rim,'granite',tint(key?0xfff9ed:0xf9f4e4,.957+.067*cos(i*1.66+s)));
      for(let j=0;j<4;j++){
        const k=(j+1)%4;
        m.face(root[j],root[k],rim[k],rim[j],j===2?ash:j===0?worn:dark);
      }
    }
    if(m.near&&i>3&&i<11){
      const [x,y]=mix(o(i,1),o(i+1,-1),.5);
      for(const s of signs)tufts(m,x,s*(2.31+.91*sin(i+s)),y-.07,.365,.404,moss);
    }
  }
  // Recessed masonry between the dressed entrance blocks. The overhead
  // collision volume leaves the ground-level tread uninterrupted.
  for(const s of signs){
    m.box(s*2.385,0,.458,7.54,-.069,h,worn);
    m.rect(s*2.385,0,.458,7.547,h);
    if(m.near)for(let k=0;k<5;k++)for(let j=0;j<4;j++){
      const z=(j-2)*1.118,a=h*k/5,b=h*(k+1)/5;
      const p=(t,y)=>[s*2.13,y,t];
      art(m,p(z+.012,a+.014),p(z+1.106,a+.014),p(z+1.106,b-.014),p(z+.012,b-.014),'granite',tint(0xded8c8,.786+.084*cos(j+3.14*k)));
    }
  }
  m.rect(0,0,4.861,7.982,4.673,2.036);
}

function gateJamb(m,s,h) {
  const x=2.46*s;
  facing(m,x,0,s*PI/2,7.44,0,h,Math.round(h/.41),1.33);
  for(const a of signs) {
    const z=a*3.142;
    m.box(2.749*s,z,.912,1.22,-.1,h+.14,worn);
    if(m.near){
      const n=Math.round(h/.4);
      for(let j=0;j<n;j++) {
        const y=h*j/n,w=j%2?.986:1.141,d=j%2?1.53:1.28;
        const l=2.181*s,v=a*3.833;
        const u=[l,y+.012,v],q=[l,y+.012,v-a*d],g=[l+s*w,y+.012,v];
        const lift=p=>[p[0],y+h/n-.014,p[2]];
        const c=tint(0xfff9e6,.96+.051*sin(j+5*a+3*s));
        art(m,q,u,lift(u),lift(q),'granite',c);
        art(m,u,g,lift(g),lift(u),'granite',c);
        m.face(g,lift(g),lift([l+s*w,y,v-a*.354]),[l+s*w,y+.012,v-a*.354],ash);
        m.face(q,lift(q),lift([l+s*.429,y,q[2]]),[l+s*.429,y+.012,q[2]],worn);
      }
    }
    const cap=tint(stone,1+.066*s*a);
    m.box(2.772*s,z,1.34,1.551,h-.02,h+.266,cap);
    m.box(2.781*s,z,1.1,1.277,h+.266,h+.56,ash);
    m.rect(2.799*s,z,1.27,1.543,h+.56);
  }
  for(const [u,w,b] of [[1.984,.66,.411],[1.19,.924,.658],[.282,.828,.423],[-.692,1.076,.267],[-1.719,.941,.182]]) {
    m.box(2.851*s,u,.81,w,h-.056,h+b,tint(stone,.94+.048*sin(s*u)));
    if(m.near&&b>.35)shard(m,2.842*s,u,h+b,.637,w*.79,.128,worn,u);
  }
  m.rect(2.851*s,.122,.809,4.402,h+.682);
  if(m.near)for(const a of signs){
    // Deep set joints and worn hinge recesses, without a conjectural door.
    m.box(2.117*s,2.989*a,.222,.377,.027,.412,ash);
    m.disc(2.11*s,2.986*a,.085,.405,.433,dark,8);
    m.box(2.229*s,2.989*a,.138,.383,h*.62,h*.72,worn);
  }
}

function gateBase(m,s) {
  const h=s===1?2.56:2.24,n=s===1?16:14,x=s*8.53;
  platform(m,x,0,12.14,7.44,-.129,h,'green','gray');
  gateJamb(m,s,h);
  steps(m,x,3.72,3.08,n*.424,h,0,n,true);
  facing(m,x,-3.72,PI,12.14,0,h,n===16?7:6,1.174,'granite',.053);
  for(const a of signs)facing(m,x+3.805*a,3.72,0,4.53,0,h,n===16?7:6,1.317,'granite',.046);
  if(m.near) {
    wornPath(m,[[4.012*s,.363],[7.577*s,.114],[10.48*s,-.266],[13.726*s,-.174]],1.604,h);
    for(const a of signs){
      for(let j=0;j<n;j+=2) {
        const v=3.72+.424*(j+1),y=h-j*.16;
        m.box(x+a*1.665,v,.275,.837,max(-.01,y-.457),y+.114,tint(ash,1+.098*sin(j+a)));
      }
      weeds(m,x+a*2.83,5.16,0,.771,.93,9,moss);
      weeds(m,x+a*3,-2.38,h,1.78,.59,7);
    }
    weeds(m,x,-4.84,0,3.2,.637,14);
    for(let j=0;j<16;j++){
      const k=(j*7)%16,u=s*(3.57+k*.662);
      if(j%3!==0)tufts(m,u,-3.662,h,.266,.285,moss);
    }
    for(let j=0;j<8;j++) {
      const q=.911+.082*cos(j*.731);
      const u=4.681+.861*j,v=-2.144-.317*cos(7*j);
      shard(m,s*u,v,h,.443*q,.391,.112,ash,j*2.37);
    }
  }
  // Discontinuous edging on the exposed side. Only a few coping slabs remain.
  for(let j=0;j<9;j++){
    const v=s*(4.36+1.09*j),w=.91+.073*sin(j+s);
    if((j+s)%4===0){tufts(m,v,-3.16,h,.58,.55);continue;}
    m.box(v,-3.27,w,.721,h-.055,h+.184+.082*sin(j+s),j%2===0?worn:ash);
    if(j%3===0&&m.near)shard(m,v,-3.23,h+.17,.83,.57,.14,moss,j*.73);
  }
  // A broken, grass-covered end descends into the ridge.
  const x0=s*14.56,ext=s*(s===1?3.75:5.28);
  const p=(u,v,t)=>[x0+ext*u,t,3.702*v];
  const a=p(0,-1,h),b=p(0,1,h),c=p(1,.891,.27),d=p(.93,-.83,.4);
  m.face(a,b,c,d,moss);
  m.face(a,d,p(.93,-.83,-.28),p(0,-1,-.28),worn);
  m.face(b,c,p(1,.891,-.28),p(0,1,-.28),earth);
  m.face(c,d,p(.93,-.83,-.28),p(1,.891,-.28),worn);
  m.block([[a[0],a[2]],[b[0],b[2]],[c[0],c[2]],[d[0],d[2]]],h);
  for(let j=0;j<6;j++) {
    const u=.154+.148*j,z=2.878*cos(j*4.98);
    shard(m,x0+u*ext,z,h*(1-u)+u*.24,1.58,1.098,.63,tint(ash,.911+.13*sin(j*1.4)),j*.77);
  }
  for(let j=0;j<7;j++){
    const x=s*(12.33+j*.96),z=-4.017-.163*cos(j*4.14),h=.34+.082*j;
    shard(m,x,z,0,1.32,1.28,h,ash,j*.64,h>.44);
    tufts(m,x+.31,z-.61,0,.58,.47,moss);
  }
}

function spur(m) {
  // The historic wall plan shows a branch turning into the city near this gate.
  m.frame(14.122,3.127,.828,()=>{
    const stonework=[[.14,1.48],[2.82,1.33],[4.87,.81],[6.09,.49],[8.12,.31],[10.911,.096]];
    for(let j=1;j<stonework.length;j++){
      const [a,y]=stonework[j-1],[b,h]=stonework[j];
      const v=(x,t,s)=>[x,t,s*(.836-.031*x)];
      for(const s of signs){
        const q=[v(a,-.24,s),v(b,-.24,s),v(b,h,s),v(a,y,s)];
        if(m.near)art(m,...q,'gray',0xe3e1cb);else m.face(...q,worn);
      }
      m.face(v(a,y,1),v(b,h,1),v(b,h,-1),v(a,y,-1),moss);
      m.rect((a+b)*.5,0,b-a,1.52-.031*(a+b),max(.57,y));
      for(let i=0;i<3;i++){
        const r=(i+.5)/3;
        shard(m,a+(b-a)*r,.355*cos(i*1.3),y+(h-y)*r,.79,.688,.196,i===1?worn:ash,j*4.26+i);
      }
    }
    weeds(m,4.67,1.384,0,3.6,.69,12);
  });
}

export function pukso(m) {
  platform(m,0,1.1,44,31,-.263,0);
  fringe(m,0,1.1,44,31);
  wornPath(m,[[-.18,-14.214],[-.44,-9.027],[.079,-4.046],[0,.332],[-.06,4.053],[.094,8.728],[-.11,12.87],[-1.066,16.44]],3.17,0);
  for(const s of signs) {
    gateBase(m,s);
    wornPath(m,[[s*1.42,12.936],[s*4.91,12.607],[s*8.537,11.957],[s*8.53,s===1?10.462:9.641]],2.022,0);
    weeds(m,s*2.73,-5.5,0,.661,1.46,8);
    weeds(m,s*4.81,7.16,0,1.572,1.72,15,0x718144);
    bank(m,11.57*s,-13.67,PI,19.68,.634,moss);
    bank(m,21.71*s,1.06,-s*PI/2,25.54,.56);
    for(const [u,v,h,a] of [[14.84,-11.87,6.993,.736],[19.47,-8.57,7.62,2.119],[16.68,13.44,6.98,2.772],[11.26,15.62,5.38,3.814]]){
      groveTree(m,u*s,v,0,h+s*.528,a*s,a<2.4?0x455c35:0x506e4b,a>2.71);
      weeds(m,u*s,v,0,.912,.872,6);
    }
  }
  if(m.near) {
    for(let j=0;j<9;j++){
      const z=(j-4)*.834,w=j%2===0?4:5;
      for(let i=0;i<w;i++){
        if((7*i+9*j)%11===0)continue;
        const x=(i-(w-1)*.5)*3.87/w;
        const y=.039+.005*sin(j*4.32+i);
        m.box(x,z,3.87/w-.032,.771,-.064,y,tint(ash,.917+.079*cos(j*2.33+i)));
      }
    }
  }
  spur(m);
  songdoArch(m);
}

// Yurung. The screen, terraces and tile debris follow the measured account.
// No conjectural statues, altar, pavilion or continuous balustrade.
function burialMound(m,y) {
  const p=(r,t,a)=>[r*cos(a),y+t,r*sin(a)];
  const stoneRing=(r,h,R,H,key,color,bevel=false)=>{
    for(let j=0;j<12;j++){
      const u=j*PI/6,v=(j+1)*PI/6;
      const a=p(r,h,u),b=p(r,h,v),c=p(R,H,v),d=p(R,H,u);
      if(!m.near||!key){m.face(a,b,c,d,color);continue;}
      const width=bevel?.006:.009;
      const left=mix(a,b,width),right=mix(b,a,width),top=mix(c,d,width),end=mix(d,c,width);
      const q=stem=>[stem[0]*.993,stem[1],stem[2]*.993];
      art(m,left,right,top,end,key,tint(0xfffcf8,.954+.043*sin(j*2.31+h*3)));
      m.face(q(a),left,end,q(d),worn);m.face(right,q(b),q(c),top,worn);
      if(bevel) {
        const u=mix(left,right,.52),v=mix(end,top,.52);
        const raised=q=>[q[0]*1.006,q[1],q[2]*1.006];
        m.face(...[mix(u,left,.018),mix(u,right,.018),mix(v,top,.018),mix(v,end,.018)].map(raised),ash);
      }
    }
  };
  stoneRing(4.2,0,4.2,.5,'granite',stone);
  stoneRing(4.2,.5,4.274,.548,null,worn);
  stoneRing(4.274,.548,4.274,.762,'granite',stone,true);
  stoneRing(4.274,.762,4.19,.8,null,pale);
  stoneRing(4.19,.8,3.69,.8,null,stone);
  oval(m,0,0,4.227,4.227,null,y+2.5,12);
  const n=m.near?24:12;
  const outline=m.near?[[3.945,.796],[3.746,1.178],[3.331,1.641],[2.664,2.053],[1.863,2.31],[1.044,2.447]]:[[3.935,.79],[2.953,1.906],[1.44,2.385]];
  const point=(j,i)=>{
    const [r,h]=outline[i],a=TAU*j/n;
    const f=.014*sin(5*a+i*.39)+.012*sin(3*a+.5);
    return p(r+f,h+(i?f:0),a);
  };
  for(let j=0;j<n;j++){
    for(let i=1;i<outline.length;i++){
      const q=[point(j,i-1),point(j+1,i-1),point(j+1,i),point(j,i)];
      const v=.926+.019*sin(j*3.82+i)+.009*i;
      if(m.near)art(m,...q,'green',tint(0xe4fbcb,v));
      else m.face(...q,tint(0x759047,v));
    }
    const i=outline.length-1;
    m.tri(point(j,i),point(j+1,i),[0,y+2.5,0],tint(0x728943,1+.058*sin(5*j)));
    if(m.near&&j%4===0){
      const [x,b,z]=point(j,0);
      tufts(m,x,z,b,.232,.187,fern);
    }
  }
  for(const [j,h]of [[.47,.764],[2.19,.383],[5.03,.834],[7.28,.442],[10.91,.674]]) {
    const a=j*PI/6,x=4.674*cos(a),z=4.674*sin(a);
    m.frame(x,z,a,()=>{
      m.box(0,0,.419,.421,y-.02,y+.136,worn);
      m.box(0,0,.313,.313,y+.136,y+h,stone);
      if(m.near){
        shard(m,0,0,y+h,.344,.339,.121,ash,.447);
        tufts(m,.285,.182,y,.434,.341);
      }
      m.rect(0,0,.378,.378,y+max(.57,h));
    });
  }
}

function tileScatter(m) {
  if(!m.near)return;
  for(const s of signs)for(let i=0;i<18;i++){
    const x=s*(.82+2.964*abs(sin(i*4.681+s))),z=22.81+1.42*cos(1.638*i+.52*s);
    m.frame(x,z,i*2.47+s,()=>{
      const d=.219+.097*cos(i*4.113+.735);
      const col=i%6===2?0x9f6f4c:i%4===1?0x645850:0x5d605a;
      const p=(j,t)=>{
        const a=j*PI/4;
        return [.102*cos(a),.012+.071*sin(a),d*(t-.5)+(t===1?.046*sin(4*j):0)];
      };
      const n=2+i%3;
      for(let j=0;j<n;j++){
        m.face(p(j,0),p(j+1,0),p(j+1,1),p(j,1),tint(col,1+.053*j));
        const q=(u,v)=>[.096*cos(u*PI/4),-.016+.051*sin(u*PI/4),p(u,v)[2]];
        m.face(p(j,1),p(j+1,1),q(j+1,1),q(j,1),ash);
      }
      if(i%5===1)tufts(m,-.232,.14,0,.211,.181,ochre);
    });
  }
}

export function yurung(m) {
  platform(m,0,6.67,26,38.42,-.25,0);
  fringe(m,0,6.67,26,38.42);
  // The 70 cm rubble riser is 2.15 m from the 8.40 m mound. The next
  // riser is another 3.40 m downhill, built with long slabs 80 cm high.
  platform(m,0,-2.735,21.14,18.17,-.14,1.5,'green','umber');
  platform(m,0,8.05,21.14,3.4,-.065,.8,'green','gray');
  for(const s of signs){
    const a=s*6.413;
    steps(m,a,6.35,2.627,2.05,1.5,.8,5,true);
    steps(m,a,9.75,2.627,2.27,.8,0,5);
    facing(m,s*10.57,-2.735,-s*PI/2,18.17,.02,1.5,4,1.445,'schist');
    facing(m,s*10.57,8.05,-s*PI/2,3.4,.01,.8,2,1.627);
    wornPath(m,[[a,11.99],[a,.138+13.04],[a*.816,15.25],[a*.353,16.662],[s*.947,16.781]],1.563,0);
    weeds(m,a+2.388*s,11.129,0,.699,.72,10);
    weeds(m,s*9.372,4.738,1.5,.76,1.28,9);
    weeds(m,s*10.54,20.89,0,1.161,2.44,14);
    weeds(m,s*2.794,22.414,0,.663,.644,6,ochre);
    for(let j=0;j<9;j++){
      const x=s*(1.373+.421*j+.186*sin(j*4.17+s));
      tufts(m,x,10.114+.214*cos(j*7.6),0,.178,.182,0x848a45);
      tufts(m,x,6.746+.191*cos(j*7.6),.8,.213,.211,moss);
    }
    bank(m,12.433*s,6,-s*PI/2,35.611,.648,0x7c864c);
    for(let j=0;j<3;j++){
      const x=s*(9.1+1.436*cos(7.24*j+s)),z=14.16+j*3.872;
      shard(m,x,z,0,1.361,1.024,.286+.161*j,ash,1.274*j,j>0);
    }
    for(const [u,v,h,a]of [[11.689,17.23,6.53,.926],[11.741,-3.188,8.32,2.265],[8.909,-9.84,7.645,2.893],[5.47,-10.572,6.948,1.578]]) {
      const b=v<-9?1.5:0;
      groveTree(m,s*u,v,b,h+.315*s,s*a,a<2?0x536c46:0x485e3a,a>2);
      weeds(m,s*u,v,b,.989,.832,7);
    }
  }
  for(const [x,w]of [[0,10.187],[-9.147,2.821],[9.147,2.821]]) {
    facing(m,x,6.35,0,w,.801,1.5,3,.562,'schist');
    facing(m,x,9.75,0,w,.014,.8,2,1.943);
  }
  wornPath(m,[[-.057,16.122],[.073,18.918],[-.072,21.817],[.104,25.714]],1.863,0);
  burialMound(m,1.5);
  tileScatter(m);
}

// The surviving north ridge on Mt Kuwol. Expose the core where the dressed
// courses have fallen. Access follows broad breaks in the crest. The stair
// surfaces below approximate uneven earth, without a new formal stairway.
function brokenClimb(m,x,z,s,run,width,h,n) {
  m.frame(x,z,-s*PI/2,()=>{
    const end=h-.16*n;
    if(!m.near){
      m.face([-width/2,h,0],[width/2,h,0],[width/2,end,run],[-width/2,end,run],earth);
      for(const a of signs) {
        const x=width*a/2;
        m.face([x,-.11,0],[x,h,0],[x,end+.043,run],[x,-.11,run],worn);
      }
      return;
    }
    const cut=i=>i*run/n+((i===0||i===n)?0:.037*sin(i*4.53));
    for(let i=0;i<n;i++){
      const v=cut(i),d=cut(i+1)-v,y=h-.16*i;
      const w=width+.248*cos(i*1.71+x),u=.168*sin(i*1.41+z);
      m.tread(u,v+d/2,w,d,y);
      flat(m,u,v+d/2,w,d,y,i%3===1?'clay':'schist',worn,4.3);
      const a=[u-w/2,y,v],b=[u+w/2,y,v],c=[u+w/2,y,v+d],e=[u-w/2,y,v+d];
      const down=(p,t)=>[p[0],t,p[2]];
      const bottom=-.124;
      m.face(down(e,bottom),down(c,bottom),down(c,y-.139),down(e,y-.139),worn);
      m.face(down(e,y-.139),down(c,y-.139),c,e,ash);
      m.face(down(a,bottom),down(b,bottom),b,a,worn);
      for(const [left,right]of [[a,e],[c,b]]) {
        if(y-bottom>.518)art(m,down(left,bottom),down(right,bottom),right,left,'umber',0xe0dbbf);
        else m.face(down(left,bottom),down(right,bottom),right,left,worn);
      }
      // Split worn stone and dirt at changing joints instead of repeating
      // a single block across the width of the fallen wall.
      const count=i%3===1?3:4;
      const joint=j=>u-w/2+w*j/count+(j===0||j===count?0:.121*cos(i*2.44+j*11));
      for(let j=0;j<count;j++){
        if((j+2*i)%7===3)continue;
        const a=joint(j),b=joint(j+1),t=y+.023;
        const c=tint(i%3===2&&j%2===1?moss:j===1?earth:ash,.941+.098*sin(7*j+i*3.68));
        const q=[a+.074,t,v+.048],p=[b-.021,t,v+.036],r=[b-.087,t,v+d-.042],e=[a+.016,t,v+d-.067];
        m.face(q,p,r,e,c);
        m.tri(r,e,[b-.17,t+.015,v+d-.018],tint(c,1.08));
      }
      for(const a of signs){
        const x=u+a*(w/2+.124);
        shard(m,x,v+d/2,y-.14,.699,.758,.298+.142*sin(i*6.61+a),i%4?ash:moss,i*1.407);
        if((i+a)%3===0)tufts(m,x,v+d/2,y-.055,.471,.518,fern);
      }
    }
  });
}

// Exposed slabs split along slanting planes. Streaks meet across the shared
// edge so a quartz seam stays attached to the rock at a grazing angle.
function bluff(m,x,z,w,d,h,rake,base=0) {
  const count=m.near?7:4;
  const slices=[[0,-.326,1,.02],[.06,h*.31,1.04,-.044],[.19,h*.78,.78,.15],[.153,h,.462,.13]];
  const pt=(j,k)=>{
    const [u,y,r,angle]=slices[k],a=rake+angle+j*TAU/count;
    return [x+u*w*cos(rake)+r*w*.5*cos(a),base+y+sin(3*a)*h*.048,z+u*d*sin(rake)+r*d*.5*sin(a)];
  };
  for(let j=0;j<count;j++){
    for(let k=0;k<3;k++){
      const a=pt(j,k),b=pt(j+1,k),c=pt(j+1,k+1),e=pt(j,k+1);
      const shade=.757+.099*k+.066*cos(j*4+rake);
      if(m.near)art(m,a,b,c,e,'schist',tint(0xf2efee,shade));
      else m.face(a,b,c,e,tint(ash,shade));
      if(!m.near||k===0)continue;
      const u=rake+(j+.5)*TAU/count;
      const lift=p=>[p[0]+.031*cos(u),p[1],p[2]+.031*sin(u)];
      const v=.54+.26*sin(.95*j+k+x),t=.438+.084*sin(4*rake);
      const left=lift(mix(a,e,v)),p=lift(mix(b,e,t)),q=lift(mix(b,e,t+.067)),right=lift(mix(b,c,v+.037));
      m.tri(left,p,q,worn);
      m.tri(p,q,right,tint(ash,1.23));
    }
    m.tri(pt(j,3),pt(j+1,3),[x+w*.153*cos(rake),base+h*1.032,z+d*.153*sin(rake)],tint(moss,1+.084*sin(j)));
  }
}

function brokenEdge(m,x,z,w,h,front) {
  const n=Math.ceil(w/1.132);
  for(let j=0;j<n;j++){
    const u=x+w*((.5+j)/n-.5),a=sin(x+j*1.419),b=cos(x+z+j*5.391);
    const d=.521+.17*b,t=h+.258+.139*a;
    if(j%5===1){
      tufts(m,u,z,h,.551,.577);
      continue;
    }
    const v=z+b*.078;
    if(j%5===3)shard(m,u,v,h,.941,d,.309,worn,1.51*j);
    else {
      m.box(u,v,w/n-.069,d,h-.117,t,tint(ash,.93+.082*b));
      if(front&&a>-.16) {
        shard(m,u+.081,v,t,.869,d*.94,.215+.092*a,worn,a);
        m.rect(u,v,w/n-.091,d,max(h+.53,t+.215));
      }
    }
    if(m.near&&j%3!==0)tufts(m,u-.27,v+.163,t-.164,.311,.378,moss);
  }
}

function windPine(m,x,z,y,h,a) {
  m.frame(x,z,a,()=>{
    const p=(x,t,z)=>[x*h,y+t*h,z*h];
    const joints=[p(0,-.067,0),p(.115,.258,.012),p(.091,.514,-.067),p(.311,.722,.036),p(.264,.87,.05)];
    if(m.near)bark(m,joints,h*.057);
    else for(let j=0;j<4;j++)m.beam(joints[j],joints[j+1],h*(.057-.009*j),wood);
    for(let j=0;j<6;j++) {
      if(!m.near&&j%2===0)continue;
      const x=cos(j*2.4)*.233,u=sin(j*2.4)*.243;
      const q=p(.249+x,.467+.085*j,u),r=mix(joints[1+Math.floor(j/2)],q,.69);
      r[1]-=h*.071;
      m.beam(joints[1+Math.floor(j/2)],r,h*.028,wood);
      m.beam(r,q,h*.019,wood);
      const c=tint(0x395540,.932+.037*j),k=m.near?7:5;
      const node=(i,l,f)=>[q[0]+l*h*.243*cos(i*TAU/k),q[1]+f*h+.071*h*l*cos(i*TAU/k),q[2]+l*h*.176*sin(i*TAU/k)];
      for(let i=0;i<k;i++){
        const u=node(i,1,0),v=node(i+1,1,0);
        m.tri(u,v,node(0,0,-.061),tint(c,.67));
        if(!m.near)m.tri(u,v,node(0,0,.144),c);
        else {
          const a=node(i,.671,.077),b=node(i+1,.671,.077);
          m.face(u,v,b,a,c);m.tri(a,b,node(0,0,.141),tint(c,1.204));
        }
      }
    }
    oval(m,0,0,.047*h,.047*h,null,y+h*.467,6);
  });
}

export function kuwall(m) {
  platform(m,0,.14,57.34,24.32,-.34,0);
  fringe(m,0,.14,57.34,24.32);
  const h=3.52;
  platform(m,-.485,-1.39,13.19,4.26,-.112,h,'green','umber');
  platform(m,-11.65,-.95,3.58,4.34,-.121,2.4,'green','umber');
  facing(m,-.485,-3.52,PI,13.19,0,h,10,1.032,'schist',.155);
  facing(m,-.485,.74,0,13.19,0,h,9,1.18,'schist',.107);
  facing(m,-11.65,-3.12,PI,3.58,0,2.4,7,.817,'schist',.134);
  facing(m,-11.65,1.22,0,3.58,0,2.4,6,.914,'schist',.082);
  brokenClimb(m,-7.08,-1.181,-1,2.78,3.333,h,7);
  brokenClimb(m,-13.44,-.747,-1,8.85,3.229,2.4,15);
  brokenClimb(m,6.11,-1.674,1,10.58,3.433,h,22);
  brokenEdge(m,-.49,-3.119,12.91,h,true);
  brokenEdge(m,-.49,.327,12.71,h,false);
  brokenEdge(m,-11.652,-2.711,3.534,2.4,true);
  brokenEdge(m,-11.652,.817,3.396,2.4,false);
  wornPath(m,[[-13.321,-.84],[-11.773,-1.025],[-9.914,-1.117]],1.514,2.4);
  wornPath(m,[[-6.883,-1.199],[-3.341,-1.31],[.04,-1.519],[3.28,-1.47],[5.911,-1.685]],1.528,h);
  wornPath(m,[[-22.218,-.663],[-24.429,-1.504],[-24.472,-4.774],[-21.819,-7.344],[-16.531,-8.181],[-10.621,-7.67],[-3.331,-7.227],[3.397,-7.816],[8.12,-7.434],[14.524,-7.824],[18.441,-5.974],[19.422,-3.378],[16.6,-1.658]],1.674,0);
  // Only short, irregular fragments are shown where the wall has decayed.
  for(const [x,z,w,d,h,a]of [[-10.48,2.081,4.273,2.36,1.996,-1.214],[-7.47,2.222,4.19,2.891,2.22,.51],[-4.37,2.289,4.72,3.642,2.81,-.42],[-1.97,1.639,3.43,3.105,2.147,.614],[1.68,1.754,4.22,2.738,1.778,.417],[5.68,1.552,4.84,2.89,1.92,-.413],[8.68,1.21,4.744,2.37,1.67,.228],[12.72,1.064,4.393,2.42,1.13,.116]]){
    bluff(m,x,z,w,d,h,a);
    weeds(m,x,z+d*.43,0,w*.38,.554,7,moss);
  }
  m.block([[-12.77,.462],[14.892,-.312],[15.162,2.148],[7.421,2.933],[-4.431,4.092],[-12.81,3.163]],2.54);
  for(const [x,z,w,d,h,a]of [[-25.72,6.141,3.231,4.13,2.64,.341],[-20.32,9.818,4.76,3.64,2.18,1.192],[22.076,.247,4.111,4.373,2.816,-1.534],[25.86,-3.51,3.714,3.101,1.904,1.425],[26.111,-6.623,4.154,3.12,1.52,.321],[21.34,4.172,4.113,4.63,1.86,.923]]){
    bluff(m,x,z,w,d,h,a);
    oval(m,x,z,w*.508,d*.492,null,h,7,a);
  }
  for(let i=0;i<19;i++){
    const x=-14.57+i*1.514,z=-4.317-.265*cos(i*2.66);
    shard(m,x,z,0,1.21,.912,.214+.156*sin(i*4.311),i%2?worn:ash,i*2.823);
    if(i%2===0)weeds(m,x,z,0,1.174,.617,7,0x777539);
  }
  for(const s of signs) {
    bank(m,10.64*s,-11.727,PI,20.33,.38,moss);
    bank(m,13.721*s,11.96,0,19.482,.611);
    for(let i=0;i<8;i++){
      const x=s*(.584+i*2.114),z=8.72+.842*sin(i*2.12);
      shard(m,x,z,0,1.723,1.328,.22+.136*sin(7*i),worn,i);
      tufts(m,x-.581,z+.529,0,.641,.634);
    }
    if(m.near)for(let i=0;i<12;i++){
      const z=-10.762+cos(3.77*i+s)*.724,x=s*(1.115+i*1.67);
      const d=.637+.319*sin(i+3*s);
      shard(m,x,z,0,1.107,d,.224+.153*cos(i),i%2?worn:moss,1.738*i);
      tufts(m,x+.391,z-.241,0,.472,.55,ochre);
      if(i%4===1)weeds(m,x,z+.231,0,.84,.612,6,moss);
    }
    windPine(m,s*18.841,-11.435,0,4.24+s*.38,2.107+s*.46);
    windPine(m,s*13.532,9.962,0,5.289-s*.443,3.042+s*.43);
    windPine(m,s*8.61,10.936,0,4.447+s*.561,4.64+s*.817);
  }
}
