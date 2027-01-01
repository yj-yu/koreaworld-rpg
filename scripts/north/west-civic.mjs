// Three recreation sites on the west coast and the Amrok. Surveyed outlines
// are in the site records. Heights, rides and planting follow photographs.
import { PI, TAU, DEG, cos, sin, tint, mix, TEX } from './model-kit.mjs';
import {metal, yard, enclosure} from './amrok-metal.mjs';
import {wheel, outline} from './amrok-wheel.mjs';
import {swings, drums, roundabout, distant} from './amrok-round.mjs';

const sides=[-1,1], plaster=0xece8dd, stone=0xb8b4a9, iron=0x48534e;
const zinc=0x839497, concrete=0xc6c3b8, cream=0xeee6ce, red=0xa53c30;
const deep=0x26363f, blue=0x5997b3, pine=0x405838;
const rand=n=>{const a=sin(n*129.07+1.8)*17473.08;return a-Math.floor(a);};
const rise=([x,y,z],d)=>[x,y+d,z];
const around=(x,z,r,n,a=0)=>Array.from({length:n},(_,i)=>[x+r*cos(a+TAU*i/n),z+r*sin(a+TAU*i/n)]);
function crop(x,y,w,h){
  const p=(u,v)=>[(u/256-.009)/.982,1-(v/256-.009)/.982];
  return [p(x,y+h),p(x+w,y+h),p(x+w,y),p(x,y)];
}
const spaName=crop(4,4,152,50), pleats=crop(163,4,88,50), directory=crop(4,60,97,105);
const coachGlass=crop(107,60,70,45), screen=crop(185,60,66,46), roofing=crop(107,112,144,54);
const sand=crop(4,172,82,79), pool=crop(92,173,92,78), casement=crop(191,172,61,79);

function panel(m,x,z,w,y,t,uv,c=0xffffff){
  m.face([x-w/2,y,z],[x+w/2,y,z],[x+w/2,t,z],[x-w/2,t,z],c,TEX.dorm,uv);
}

function patch(m,x,z,w,d,y,c,uv,n=1,h=1){
  const a=x-w/2,b=z-d/2;
  for(let i=0;i<n;i++)for(let j=0;j<h;j++){
    const u=a+w*i/n,v=b+d*j/h;
    m.face([u,y,v+d/h],[u+w/n,y,v+d/h],[u+w/n,y,v],[u,y,v],c,uv?TEX.dorm:0,uv);
  }
}

function solid(m,x,z,w,d,y,t,c,mat=0){
  m.box(x,z,w,d,y,t,c,mat);
  m.rect(x,z,w,d,t);
}

// The tread and top face share a single height even across the ends of
// rotated flights and the acute junctions along the seafront.
function deck(m,x,z,w,d,y,t,c,mat=TEX.paving){
  const tex=m.near && mat;
  m.box(x,z,w,d,y,tex?t-.036:t,c,tex?TEX.stone:0,1.5,.55);
  m.tread(x,z,w,d,t);
  if(tex) {
    const a=x-w/2,b=x+w/2,e=z+d/2,f=z-d/2;
    m.wall([a,t,e],[b,t,e],[a,t,f],[b,t,f],c,mat,w/1.24,d/1.24);
  }
}

function steps(m,x,z,w,d,n,b,t,c=concrete){
  for(let i=0;i<n;i++){
    const y=b+(t-b)*(i+1)/n, q=z+(i+.5)*d;
    deck(m,x,q,w,d,b-.38,y,c,0);
    if(m.near)m.box(x,q+d/2-.045,w-.08,.09,y-.04,y+.02,tint(c,1.08));
  }
}

function post(m,x,z,r,y,t,c){
  if(m.near)m.disc(x,z,r,y,t,c,8);
  else m.beam([x,y,z],[x,t,z],r*1.8,c);
  m.rect(x,z,2*r,2*r,t);
}

function lengthwise(m,a,b,fn){
  const u=b[0]-a[0],v=b[1]-a[1];
  m.frame((a[0]+b[0])/2,(a[1]+b[1])/2,Math.atan2(v,u),()=>fn(Math.hypot(u,v)));
}

function rail(m,x,z,w,y,h,c=plaster,span=2.5){
  if(!m.near){
    for(const u of [x-w/2,x+w/2])m.beam([u,y,z],[u,y+h,z],.104,c);
    m.beam([x-w/2,y+h,z],[x+w/2,y+h,z],.104,c);
    return;
  }
  const n=Math.max(1,Math.round(w/span));
  for(let i=0;i<=n;i++){
    const u=x+w*(i/n-.5);
    m.box(u,z,.104,.104,y,y+h,c);
  }
  m.box(x,z,w+.08,.106,y+h-.08,y+h+.022,c);
  m.box(x,z,w,.068,y+h*.51,y+h*.51+.06,c);
  m.rect(x,z,w+.1,.13,y+h,y-.15);
}

function bench(m,x,z,y,theta=0,c=0xb28b58){
  m.frame(x,z,theta,()=>{
    if(!m.near){
      m.face([-1.19,y+.5,.31],[1.19,y+.5,.31],[1.19,y+.5,-.31],[-1.19,y+.5,-.31],c);
      m.face([-1.19,y+.5,-.31],[1.19,y+.5,-.31],[1.19,y+.97,-.31],[-1.19,y+.97,-.31],c);
      return;
    }
    for(const s of sides)m.box(s*.86,0,.18,.61,y-.19,y+.42,stone);
    m.box(0,0,2.38,.62,y+.4,y+.5,c);
    m.box(0,-.284,2.38,.096,y+.62,y+.97,c);
    for(const s of sides)m.box(s*.86,-.265,.084,.08,y+.41,y+.98,iron);
    m.face([-1.16,y+.78,-.217],[1.16,y+.78,-.217],[1.16,y+.82,-.217],[-1.16,y+.82,-.217],iron);
    for(const v of [-.112,.092])patch(m,0,v,2.32,.03,y+.52,iron);
    m.rect(0,0,2.36,.65,y+.98);
  });
}

// Pine boughs, folded willow crowns and single-trunk poplars, planted
// outside the walking surfaces. Trunk bases extend below uneven margins.
function foliage(m,x,z,y,r,h,c,n=7){
  m.ring(x,z,r*.66,r*.67,y,r,r*.89,y+h*.42,c,n,null,.3);
  m.ring(x,z,r,r*.89,y+h*.42,r*.33,r*.31,y+h,tint(c,1.11),n,tint(c,1.18),.3);
}

// A loose crown with individual downward folds. Offset the lower ring
// from the higher one so the small pendant branches do not form a cone.
function bough(m,x,z,y,r,h,c,phase){
  const n=5,lower=[],upper=[];
  for(let i=0;i<n;i++){
    const angle=phase+i*TAU/n,f=rand(x+z+9*i),a=angle+.19*f;
    const v=r*(.79+.23*f),w=r*(.7+.3*rand(phase+17*i));
    lower.push([x+v*cos(angle),y+h*(.269+f*.15),z+v*sin(angle)]);
    upper.push([x+w*cos(a),y+h*(.655+.19*rand(x+4*i)),z+w*sin(a)]);
  }
  for(let i=0;i<n;i++){
    const j=(i+1)%n,t=tint(c,.92+.15*rand(phase+i));
    m.face(lower[i],lower[j],upper[j],upper[i],t);
    m.tri(upper[i],upper[j],[x,y+h,z],tint(t,1.09));
    m.tri(lower[i],lower[j],[x+r*.18*cos(phase),y,z+r*.18*sin(phase)],tint(t,.74));
    if(i%2===0)m.tri(lower[i],lower[j],[lower[j][0],y+.084*h,lower[j][2]],tint(t,.92));
  }
}

function tree(m,x,z,y,h,type=0){
  const k=rand(x+z*h),c=tint([pine,0x5a723b,0x66783d][type],.82+.27*k);
  const r=h*(type===0?.214:type===1?.133:.325);
  const t=h*(type===0?.58:.41),u=.086+h*.011;
  post(m,x,z,u,y-1.16,y+t,0x644f38);
  if(!m.near){
    // A low skirt for the pines, a broader crown for the willows.
    const rim=around(x,z,r*(type===2?1.07:1),6,k);
    const a=type===0?.27:type===1?.55:.46;
    for(let i=0;i<6;i++){
      const b=j=>[rim[j%6][0],y+h*a,rim[j%6][1]];
      m.tri([x,y+h,z],b(i),b(i+1),c);
      m.tri([x,y+h*.12,z],b(i+1),b(i),tint(c,.79));
    }
    return;
  }
  if(type===0){
    const n=6;
    for(let j=0;j<n;j++){
      const f=j/n;
      const base=y+h*(.24+.621*f),w=r*(1-.661*f),high=h*(.76-.621*f);
      const rim=Array.from({length:11},(_,i)=>{
        const a=TAU*i/11+k+j*.683,b=w*(.68+.41*rand(i*15+j+x));
        return [x+b*cos(a),base+h*.063*rand(31*i+j+z),z+b*sin(a)];
      });
      for(let i=0;i<11;i++){
        const tip=[x,base+high*(.49+f*.42),z], a=rim[i],b=rim[(i+1)%11];
        const shade=tint(c,.76+.31*f+.17*rand(i+j));
        m.tri(tip,a,b,shade);
        m.tri([x,base-.032,z],b,a,tint(shade,.68));
      }
    }
  }else{
    bough(m,x,z,y+h*.245,r*.89,h*.752,c,k);
    if(type===2)for(let j=0;j<7;j++){
      const a=TAU*j/7+k,dx=r*.77*cos(a),dz=r*.77*sin(a);
      const low=Math.max(1.89,h*(.12+.22*rand(j+x)));
      const high=h*(.73+.15*rand(j+x+z)),w=r*(.38+.15*rand(31*j-z));
      m.beam([x,y+h*.29,z],[x+dx,y+h*.54,z+dz],.126,0x594b39);
      bough(m,x+dx,z+dz,y+low,w,high-low,tint(c,.91+.16*rand(j+z)),a);
    }
  }
}

function shrub(m,x,z,y,r,flower=false){
  if(!m.near && r<1.32)return;
  const c=tint(0x556e37,.8+.31*rand(x+z));
  if(!m.near){
    const p=i=>[x+r*cos(i*TAU/6),y,z+r*sin(i*TAU/6)];
    for(let i=0;i<6;i++)m.tri([x,y+r,z],p(i),p(i+1),c);
    return;
  }
  foliage(m,x,z,y-.2,r,r*1.14,c);
  if(flower)for(let i=0;i<7;i++) {
    const t=i*TAU/7,f=rand(i+x)*.53;
    const u=x+r*f*cos(t),v=z+r*f*sin(t),h=y+r*(.92-f*.26)-.14;
    const tip=[u,h+.16,v],p=j=>[u+.146*cos(j*PI/2),h+.031,v+.147*sin(j*PI/2)];
    for(let j=0;j<4;j++)m.tri(p(j),p(j+1),tip,i%3?0xc04776:0xf7ada5);
  }
}

function hip(m,x,z,w,d,y,a,b,t,c,ribs=false){
  const ring=(u,v,h)=>[[x-u/2,h,z+v/2],[x+u/2,h,z+v/2],[x+u/2,h,z-v/2],[x-u/2,h,z-v/2]];
  const p=ring(w,d,y),q=ring(a,b,t);
  for(let i=0;i<4;i++){
    const j=(i+1)%4;
    const color=tint(c,[1,.93,.85,.89][i]);
    if(m.near && w>3){
      // Project each run of corrugation directly down the slope. A
      // trapezoid with square UVs would bend the ribs across its diagonal.
      const span=i%2?d:w,crown=i%2?b:a,inset=(span-crown)*.5;
      const lo=mix(p[i],p[j],inset/span),hi=mix(p[j],p[i],inset/span);
      const n=Math.ceil(crown/10.8);
      const uv=(u,v)=>mix(roofing[v?3:0],roofing[v?2:1],u/10.8);
      m.tri(p[i],lo,q[i],color,TEX.dorm,[roofing[0],uv(inset,0),uv(inset,1)]);
      m.tri(hi,p[j],q[j],color,TEX.dorm,[roofing[0],uv(inset,0),roofing[3]]);
      for(let k=0;k<n;k++){
        const x=k/n,y=(k+1)/n;
        m.face(mix(lo,hi,x),mix(lo,hi,y),mix(q[i],q[j],y),mix(q[i],q[j],x),
          color,TEX.dorm,[roofing[0],uv(crown/n,0),uv(crown/n,1),roofing[3]]);
      }
    }else m.face(p[i],p[j],q[j],q[i],color);
    if(ribs)m.beam(rise(p[i],.091),rise(q[i],.091),.235,plaster);
  }
  m.face(...q,c);
}

function glazing(m,x,z,w,b,t,uv=casement,c=0xffffff){
  if(m.near) {
    m.box(x,z,w+.122,.12,b-.075,t+.083,0xd8d5c8);
    m.box(x,z+.1,w+.22,.153,b-.11,b-.02,stone);
  }
  panel(m,x,z+.085,w,b,t,uv,c);
}

function glassDoor(m,x,z,w,y,h,shade=deep){
  const a=x-w/2,b=x+w/2;
  m.box(x,z,w,.14,y,y+h,shade);
  if(!m.near)return;
  m.box(x,z+.06,w,.09,y+.24,y+h-.15,0x658084,TEX.glass,w*.52,h*.76);
  for(const p of [a,x,b])m.box(p,z+.13,.072,.084,y,y+h,0xc3cbc7);
  for(const p of [.22,h-.52,h-.05])m.box(x,z+.13,w,.09,y+p-.04,y+p+.04,0xc3cbc7);
  for(const s of sides)m.box(x+s*.134,z+.23,.055,.09,y+.82,y+1.24,0xc4b58a);
}

// Ryonggang. Two square wings flank the diagonal entrance to the
// service hall. Its drive-through canopy is a separate bent footprint.
function hallWall(m,a,b,style){
  lengthwise(m,a,b,w=>{
    m.box(0,.024,w,.13,-.3,.62,tint(stone,.81),TEX.stone,1.8,.49);
    m.box(0,.11,w,.15,4.35,4.63,0x817866);
    const n=Math.max(1,Math.round(w/4.5));
    if(style==='lobby'){
      glassDoor(m,0,.16,Math.min(3.3,w*.55),.26,3.65);
      for(const s of sides){
        glazing(m,s*(w/4+.86),.16,w/2-1.99,.68,3.83,pleats,0xcfcdce);
        m.box(s*(w/2-.16),.16,.26,.35,.27,4.47,plaster);
      }
    }else if(style==='band'){
      for(let k=0;k<n;k++){
        const x=(k+.5-n*.5)*w/n;
        if(k>0 && k<n-1)glazing(m,x,.13,w/n-.39,1.25,3.54,pleats,0xc4c5ba);
      }
    }else{
      for(let k=0;k<n;k++){
        const x=(k+.5-n*.5)*w/n;
        if(k===0 && style==='corner'){
          if(m.near)for(let j=0;j<6;j++)m.box(x,.092,w/n,.05,.73+j*.602,.765+j*.602,stone);
          continue;
        }
        glazing(m,x,.096,w/n-.48,.63,4.11,pleats,tint(0xffffff,.8+.2*rand(k+w)));
        if(m.near){
          m.box(x,.19,.083,.084,.56,4.24,0x705744);
          m.box(x,.185,w/n-.34,.084,3.24,3.31,0x6f5945);
          m.box(x-w/(2*n)+.18,.2,.32,.315,.23,4.47,plaster);
          m.box(x-w/(2*n)+.18,.2,.33,.33,.27,.64,stone);
        }
      }
    }
  });
}

function hotSpringHall(m){
  deck(m,-1,25.68,66,23.11,-.43,.14,0xb0aa9e,0);
  deck(m,.8,17.35,18,15.28,-.27,.257,0xd2cbbd);
  if(m.near) {
    for(let i=-4;i<5;i++)m.box(i*6.2,31.11,.036,11.64,.134,.155,0x928f84);
    for(let j=0;j<2;j++)m.box(-1,27.6+6*j,65,.034,.132,.154,0x969389);
  }
  m.frame(-1.32,-.12,43.12*DEG,()=>{
    for(const [x,z,w,d,t] of [[-14.55,15,33.82,32.5,4.74],[15.22,-14.35,33.26,32.42,4.72],[-2.48,-3.74,33.86,32.72,4.78]]){
      solid(m,x,z,w,d,-.74,t,plaster,0);
      m.box(x,z,w+.77,d+.77,t-.18,t+.035,0xd8d6c9);
    }
    const ring=[[-31.46,31.25],[2.36,31.25],[2.36,12.62],[14.45,12.62],[14.45,1.86],[31.85,1.86],[31.85,-30.56],[-1.41,-30.56],[-1.41,-20.10],[-19.41,-20.1],[-19.41,-1.25],[-31.46,-1.25]];
    const styles=['corner','windows','lobby','lobby','windows','corner','band','band','band','band','band','band'];
    ring.forEach((p,i)=>hallWall(m,p,ring[(i+1)%ring.length],styles[i]));
    for(const [x,z] of [[-14.55,15],[15.22,-14.35]]){
      hip(m,x,z,34.8,33.43,4.81,31.58,30.2,7.32,0x873731);
      m.box(x,z,31.72,30.32,7.31,7.47,0x9d493c);
    }
    const x=-2.48,z=-3.74;
    hip(m,x,z,34.58,33.55,4.72,23.68,22.73,8.21,red,true);
    m.box(x,z,23.34,22.39,8.18,8.91,0x514537);
    if(m.near)for(let i=0;i<4;i++)m.frame(x,z,i*PI/2,()=>{
      const d=i%2?11.71:11.24;
      for(let j=-5;j<=5;j++)m.box(j*2.13,d,.12,.13,8.15,8.94,cream);
    });
    hip(m,x,z,23.96,22.98,8.84,3.48,3.48,15.32,red,true);
    for(const s of sides){
      m.box(x+s*1.7,z,.16,3.49,16.13,16.38,cream);
      m.box(x,z+s*1.7,3.49,.16,16.13,16.38,cream);
      for(const j of sides){
        m.box(x+s*1.7,z+j*1.7,.31,.31,15.14,16.76,plaster);
        if(m.near)m.disc(x+s*1.7,z+j*1.7,.065,16.76,17.12,zinc,5);
      }
    }
    const outer=[[2.31,21.77],[13.29,21.77],[22.37,12.54],[22.37,1.8]];
    const inner=[[2.31,16.64],[13.29,16.64],[17.42,12.54],[17.42,1.8]];
    const xyz=([u,v],h)=>[u,h,v];
    for(let i=0;i<3;i++){
      const a=outer[i],b=outer[i+1],p=inner[i],q=inner[i+1];
      for(const y of [4.13,4.52])m.face(xyz(a,y),xyz(b,y),xyz(q,y),xyz(p,y),y===4.13?0x9d907c:0xbfc0bb);
      for(const [u,v] of [[a,b],[p,q]]){
        m.face(xyz(u,4.13),xyz(v,4.13),xyz(v,4.52),xyz(u,4.52),plaster);
        m.beam(xyz(u,4.57),xyz(v,4.57),.105,0x565750);
      }
      for(const j of [0,.5]){
        const [u,v]=mix(mix(a,b,j),mix(p,q,j),.136);
        if(u<2.8)continue;
        post(m,u,v,.243,.225,4.15,plaster);
        if(m.near)m.disc(u,v,.257,.145,.83,stone,8);
        if(m.near)m.disc(u,v,.267,3.9,4.18,0xc7bca6,8);
      }
      m.block([a,b,q,p],4.6,4.126);
      if(m.near)for(let j=0;j<3;j++){
        const [u,v]=mix(mix(a,b,(j+.5)/3),mix(p,q,(j+.5)/3),.53);
        m.disc(u,v,.22,4.049,4.13,0xf2e4bc,8);
      }
    }
  });
  // The entrance walk continues on the far side of the loop road.
  deck(m,6,46.18,13.14,8.8,-.29,.14,0xc0b9a7);
  for(const s of sides){
    const x=6+s*8.33;
    m.box(x,45.58,3.51,7.18,-.13,.14,0x739058);
    m.box(x-s*1.698,45.58,.127,7.39,.125,.213,stone);
    for(let j=0;j<4;j++)shrub(m,x+s*.77,43.12+j*1.52,.14,.63+.24*rand(j+x),true);
  }
  // Map stand looking toward the arrival court.
  m.frame(-10.2,29.3,-.28,()=>{
    m.box(0,0,1.98,.152,.78,2.94,0x405841);
    panel(m,0,.092,1.86,.85,2.88,directory);
    m.box(0,0,2.18,.4,2.94,3.047,0x597567);
    for(const s of sides)m.box(s*.8,0,.09,.09,.14,.78,zinc);
    m.rect(0,0,2,.19,3.04);
  });
  for(const s of sides){
    bench(m,s*14.95-2.7,28.3,.14,s*.47);
    const x=s*31,z=25.9;
    if(m.near)m.disc(x,z,4.15,-.43,.31,0xc8c5b6,16);
    if(m.near)m.disc(x,z,3.87,.31,.36,0x74804b,16);
    tree(m,x,z,.32,5.75);
    for(let j=0;j<6;j++)shrub(m,x+2.75*sin(j*1.04),z+2.75*cos(j*1.04),.36,.76+.35*rand(j),j%2===1);
  }
}

// An unbranded period motor coach in the lay-by. Match the segmented
// windows, lower luggage hatches and broad two-tone stripe in the photo.
function coach(m){
  const maroon=0x893530, glass=0x344d58;
  m.frame(-22.5,33.45,-.025,()=>{
    m.rect(0,0,11.65,2.54,3.48);
    m.box(0,0,11.57,2.49,.57,1.76,cream);
    m.box(0,0,11.64,2.52,1.27,1.73,maroon);
    m.box(0,0,11.5,2.45,1.73,3.16,glass);
    m.box(0,0,11.68,2.54,3.07,3.26,maroon);
    m.box(0,0,11.29,2.41,3.26,3.36,plaster);
    m.box(-1.2,0,3.4,1.91,3.36,3.59,stone);
    for(const s of sides){
      m.frame(0,0,s===1?0:PI,()=>{
        for(let i=0;i<9;i++){
          panel(m,(i-4)*1.26,1.241,1.22,1.79,3.06,coachGlass);
          if(m.near)m.box((i-4)*1.26-.61,1.247,.065,.053,1.74,3.07,0x262c31);
        }
        if(m.near){
          for(let j=-2;j<3;j++){
            m.box(j*1.08-.54,1.26,.026,.034,.62,1.245,stone);
            m.box(j*1.08,1.27,.216,.052,1.108,1.153,zinc);
          }
          m.box(0,1.267,11.53,.029,1.33,1.39,0xd4af68);
          panel(m,-s*4.99,1.275,1.41,.7,1.18,screen);
        }
      });
      for(const x of [-3.52,3.61]){
        const n=m.near?12:7;
        for(const [r,u,c] of [[.518,1.285,0x303133],[.307,1.301,zinc],[.136,1.328,0x4a4d4d]]) {
          if(!m.near && r<.18)continue;
          for(let j=0;j<n;j++){
            const v=i=>[x+r*cos(i*TAU/n),.665+r*sin(i*TAU/n),s*u];
            m.tri([x,.665,s*u],v(j),v(j+1),c);
            if(r>.5)m.face(v(j),v(j+1),[...v(j+1).slice(0,2),s*.94],[...v(j).slice(0,2),s*.94],0x303133);
          }
        }
      }
      m.box(s*5.81,0,.144,2.53,.55,.734,zinc);
      if(m.near)for(const j of sides)m.box(s*5.824,j*.901,.09,.41,.88,1.04,s===1?0xf2e1b9:red);
    }
    m.box(5.8,0,.126,2.39,1.18,3.03,glass);
    m.box(4.91,-1.279,1.06,.083,.63,3.05,deep);
    if(m.near){
      m.frame(5.917,0,-PI/2,()=>panel(m,0,0,2.318,1.23,2.98,crop(120,62,44,39),0xb8cbda));
      m.box(5.81,0,.109,1.1,.758,1.063,deep);
      for(let i=0;i<3;i++)m.box(5.87,0,.053,1.127,.791+i*.075,.824+i*.075,zinc);
      for(const s of sides){
        m.box(5.84,.923*s,.068,.611,.792,1.092,deep);
        m.box(5.883,.855*s,.063,.381,.833,1.047,0xf8e4b2);
        m.box(5.885,1.142*s,.067,.119,.838,1.05,0xe58d42);
        m.box(4.91+s*.237,-1.334,.4,.051,.89,2.88,0x657b7e);
        m.beam([5.974,1.24,.48*s],[5.974,1.82,.79*s],.043,iron);
        m.beam([5.988,1.56,.42*s],[5.988,1.99,1.037*s],.039,0x222e31);
        m.beam([5.59,2.88,1.19*s],[5.99,2.83,1.51*s],.052,iron);
        m.box(5.995,1.51*s,.11,.18,2.49,2.89,iron);
      }
      m.box(5.942,0,.053,.052,1.19,3.04,zinc);
    }
  });
}

// A small cross gable and deeper main roof on the seven lodges.
function gable(m,x,z,w,d,b,t,c,walls){
  for(const s of sides) {
    const u=x+w*s*.5, v=z+d*s*.5;
    m.tri([x-w/2,b,v],[x+w/2,b,v],[x,t,v],walls);
    const a=[u+.51*s,b-.09,z+d/2+.55],q=[x,t+.09,z+d/2+.55];
    m.face(a,[a[0],a[1],z-d/2-.55],[x,t+.09,z-d/2-.55],q,c,m.near?TEX.dorm:0,roofing);
    if(m.near)m.box(u+s*.49,z,.15,d+1.15,b-.26,b-.056,plaster);
    if(m.near)for(const j of sides)m.beam([u+s*.52,b-.15,z+(d/2+.53)*j],[x,t+.02,z+(d/2+.53)*j],.215,plaster);
    if(m.near)panel(m,x,v+.046*s,.64,t-.97,t-.44,screen,stone);
  }
}

function villa(m,index,row){
  const [base,x,z,w,d,dx,dz,u,v,a,roof,ext]=row;
  const wall=[0xaac2b8,0xc2c7a6,0xb3bba8,0xc6ccba,0xacbeb4,0xbac6ba,0xb4c4b7][index];
  const y=base-12.4,t=y+6.42;
  solid(m,x,z,w,d,y-.68,t,wall);
  m.box(x,z,w+.09,d+.09,y-.46,y+.45,0x8c8b7a,TEX.stone);
  if(ext){
    const [ux,vz,uw,vd]=ext;
    solid(m,ux,vz,uw,vd,y-.67,y+3.2,wall);
    hip(m,ux,vz,uw+.54,vd+.54,y+3.18,uw*.61,vd*.61,y+4.65,roof);
  }
  m.frame(x,z,PI/2,()=>gable(m,0,0,d,w,t,t+2.98,roof,wall));
  for(let j=0;j<4;j++)m.frame(x,z,j*PI/2,()=>{
    const long=j%2?d:w, deepSide=(j%2?w:d)/2, n=Math.floor(long/4);
    if(m.near) {
      m.box(long/2-.09,deepSide,.194,.146,y+.41,t+.023,plaster);
      m.box(0,deepSide,long,.143,y+3.43,y+3.56,plaster);
    }
    for(let k=0;k<n;k++){
      const off=long*((k+.5)/n-.5);
      const px=x+off*cos(j*PI/2)-deepSide*sin(j*PI/2);
      const pz=z+off*sin(j*PI/2)+deepSide*cos(j*PI/2);
      if(Math.abs(px-dx)<(a%2?v:u)/2+1 && Math.abs(pz-dz)<(a%2?u:v)/2+1)continue;
      glazing(m,off,deepSide+.056,1.68,y+4.02,y+5.96,casement);
      if(!ext || Math.abs(px-ext[0])>ext[2]/2+1 || Math.abs(pz-ext[1])>ext[3]/2+1)
        glazing(m,off,deepSide+.056,1.52,y+1.55,y+2.85,casement,0xc6c9b4);
    }
  });
  m.frame(dx,dz,a*PI/2,()=>{
    solid(m,0,0,u,v,y-.76,t-.34,tint(wall,.96));
    gable(m,0,0,u,v,t-.34,t+1.72,roof,wall);
    const f=v/2;
    for(const s of sides){
      m.box(s*(u/2-.11),f,.21,.173,y,t-.34,plaster);
      glazing(m,s*(u/2-1.54),f+.07,.93,y+1.14,y+2.68,casement);
      glazing(m,s*1.43,f+.07,1.76,y+4.12,y+5.77,casement);
      m.box(s*1.628,f+1.64,.245,.268,y+.325,y+3.296,plaster);
      if(m.near)shrub(m,s*(u/2-.79),f+1.08,y,.91,true);
    }
    glassDoor(m,0,f+.092,2.07,y+.332,2.5);
    m.box(0,f+.997,3.79,2.15,y+2.98,y+3.26,plaster);
    m.rect(0,f+1,3.79,2.15,y+3.26,y+2.98);
    deck(m,0,f+.996,3.79,2.01,y-.23,y+.335,stone);
    deck(m,0,f+2.361,3.91,.72,y-.2,y+.17,concrete);
    for(const s of sides){
      const ox=s*(u/2-.32),pz=f+(index===2?1.26:2.4);
      if(m.near){
        m.disc(ox,pz,1.75,y-.17,y+.048,stone,9);
        m.disc(ox,pz,1.676,y+.048,y+.09,0x788552,9);
        shrub(m,ox-.23,pz+.34,y+.07,.78,true);
      }
      if(s>0)tree(m,ox+.31,pz+.25,y+.03,3.92+rand(x)*1.72);
    }
  });
}

function bathhouse(m){
  // The public bath stands below the events hall on the north side of
  // the resort. Its name is set in bronze on a stone inset.
  const y=6.15-12.4, marble=0xe0ddd4, peach=0xc89474;
  m.frame(56,-199.6,.018,()=>{
    solid(m,0,-4.41,50.68,30.83,y-.49,y+7.8,peach,TEX.stone);
    solid(m,26.48,-8.24,4.61,7.42,y-.55,y+4.54,stone);
    m.box(0,-4.41,50.83,31.02,y+7.74,y+7.94,stone);
    m.frame(.8,-4.65,PI/2,()=>{
      gable(m,0,0,16.76,36.22,y+7.91,y+9.84,0x6e9ba6,plaster);
    });
    for(let i=0;i<4;i++)m.frame(0,-4.41,i*PI/2,()=>{
      const w=i%2?30.83:50.68,z=(i%2?50.68:30.83)/2;
      m.box(0,z,w+.29,.37,y+6.09,y+7.88,marble,TEX.panel,2.1,1.45);
      m.box(0,z+.064,w,.24,y+5.72,y+6.09,0x505455);
      m.box(0,z,w,.27,y-.25,y+.51,0x848584,TEX.stone);
      for(const s of sides){
        m.box(s*(w/2-1),z,2.02,.44,y+.4,y+7.87,plaster,TEX.panel,2.1,1.94);
        m.box(s*(w/2-.53),z+.31,.41,.53,y,y+8.28,marble);
        m.box(s*(w/2-.87),z+.17,.302,.27,y+.54,y+7.99,0x52535a);
      }
      if(i)for(let j=0;j<7;j++){
        const x=(j-3)*(w-8)/7;
        for(const b of [1.14,4.41]){
          if(i===2 || j%3===2)glazing(m,x,z+.1,1.54,y+b,y+b+1.03,coachGlass);
          else if(m.near){
            m.box(x,z+.189,1.07,.39,y+b,y+b+.71,0xd3d0c4);
            panel(m,x,z+.405,.91,y+b+.1,y+b+.623,screen,stone);
            m.box(x+.46,z+.28,.045,.11,y+b-.82,y+b+.08,zinc);
          }
        }
      }
    });
    for(const [x,z,w,d] of [[-14.06,15.41,13.34,9.21],[-5.3,13.83,4.32,6.04],[5.18,15.56,16.79,9.41],[17.04,14.04,6.99,6.36]]){
      solid(m,x,z,w,d,y-.58,y+4.77,peach,TEX.stone);
      m.box(x,z,w+.23,d+.29,y+3.96,y+5.21,plaster,TEX.panel,2,1.5);
      m.box(x,z,w+.16,d+.17,y+3.68,y+3.998,0x6b6660);
      m.box(x,z,w+.18,d+.16,y-.4,y+.55,0x888783,TEX.stone);
    }
    for(const x of [-20.45,-7.77,-2.99,13.13])m.box(x,20.06,.62,.54,y+.17,y+5.26,marble);
    panel(m,-14.1,20.169,11.7,y+.535,y+3.939,spaName);
    glassDoor(m,-5.257,16.92,4.117,y+.248,3.52);
    for(const x of [1,5.2,9.4])glazing(m,x,20.29,3.86,y+.59,y+3.68,coachGlass,0x98bbc5);
    m.box(-5.35,18.88,4.5,4.39,y+4.7,y+5.23,plaster);
    m.rect(-5.35,18.88,4.5,4.39,y+5.23,y+4.7);
    deck(m,-5.34,19.03,4.29,4.61,y-.21,y+.247,stone);
    deck(m,-1,21.567,47,5.981,y-.23,y+.114,concrete);
    for(const s of sides){
      shrub(m,23.8*s,17.31,y,1.29);
      tree(m,25.15*s,16.12,y,4.01);
    }
  });
}

export function ryonggang(m){
  hotSpringHall(m);
  coach(m);
  bathhouse(m);
  // Local court levels are absolute and rise with the wooded hillside.
  // Each villa has its own compound footprint and entrance direction.
  const lodges=[
    [16.93,87.91,199.09,17.8,13.7,77.8,204.86,11.82,8.61,1,0x598ca4,[97.69,200.17,4.14,9.07]],
    [22.93,10.28,250.82,14.49,17.81,1.25,253.24,8.05,9,1,0xac5440,[6.77,242.84,8.39,4.94]],
    [24.98,-51.79,259.13,18.07,18.14,-57.41,255.86,10.16,9.21,1,0xa54331,[-42.35,259.61,6.21,5.38]],
    [16.61,-1.65,173.05,13.98,16.14,9.9,174.32,8.72,9.81,-1,0x886354,[-9.14,176.66,5.92,8.89]],
    [20.95,-131.57,206.39,14.43,15.26,-129.04,214.04,14.09,10.88,0,0xab5546,[-138.45,211.19,4.51,9.07]],
    [16.05,-168.73,160.55,15.06,16.62,-159.81,163.35,11.09,7.95,-1,0xb55242,[-177.49,162.8,3.78,10.09]],
    [16.88,-80.1,173.21,14.73,14.44,-70.7,176.51,11.53,13.98,-1,0x9b4935,[-75.05,165.58,8.24,2.66]],
  ];
  lodges.forEach((row,i)=>villa(m,i,row));
  const copse=[[-45,16,7.41],[-42,19,6],[-39,25,5.48],[-38,-19,8.14],[-34,-26,7.73],
    [-24,-33,10.45],[-20,-32,11.84],[-16,-34,11.38],[-12,-33,11.43],[-8,-33,9.86],
    [28,27.1,4.42],[26.43,31.12,4.56],[37.55,17,6.46],[40.01,19.73,7.69]];
  copse.forEach(([x,z,h],j)=>tree(m,x,z,0,h,j>4 && j<10?1:0));
  for(const s of sides)for(let i=0;i<5;i++)shrub(m,s*(26.65+2.75*rand(i)),18.6+i*2,0,.91+rand(i)/2,true);
  for(const [x,z] of [[-16,50],[.05,50],[14.8,50],[-29.21,48.1]]){
    tree(m,x,z,.03,7+rand(x)*2);
    shrub(m,x+1.83,z,.02,1.1,true);
    shrub(m,x-1.72,z,.02,1.01);
  }
}

// Waudo. The pool lies between the beach and the diagonal flood bank.
// Its shore and pier are narrower than a terrain cell.
const tide=-1.48, beach=.148, deckY=.211, causeway=-.188;

function bathingPool(m){
  // A continuous apron lets the character walk in and out of the shade.
  m.box(-33.5,16.8,247,50.4,-2.56,beach-.074,0xccba95);
  m.tread(-33.5,16.8,247,50.4,beach);
  patch(m,-33.5,16.8,247,50.4,beach,0xfffbef,sand,m.near?21:4,m.near?5:1);
  // Continue the wading steps under the water line. The submerged toe
  // meets the graded bed, avoiding a large last drop off the beach.
  for(let j=0;j<(m.near?15:10);j++){
    const t=beach-(j+1)*.177;
    deck(m,-27,42.55+j*1.1,210,1.1,-3.02,t,tint(0xe5d3b1,1-j*.029),0);
  }
  const n=m.near?18:5,d=m.near?8:2;
  const surf=(i,j)=>{
    const x=-132.2+i*210.4/n,z=50.8+(135+x*causeway-50.8)*j/d;
    return [x,tide,z];
  };
  for(let j=0;j<d;j++)for(let i=0;i<n;i++){
    const tone=tint(0xdadfdc,(j===0?1.08:1)+.06*rand(i+j*n));
    m.face(surf(i,j+1),surf(i+1,j+1),surf(i+1,j),surf(i,j),tone,TEX.dorm,pool);
    if(j===0 && m.near){
      const a=surf(i,0),b=surf(i+1,0);
      m.face([a[0],tide+.024,52.81],[b[0],tide+.024,52.81],rise(b,.024),rise(a,.024),0xe2ecdb,TEX.dorm,pool);
    }
  }
  for(const [x,z,w,d] of [[-137.54,103.75,11.24,124.23],[84.09,80.81,12.25,79.96]]){
    deck(m,x,z,w,d,-3.52,deckY,0xc3bcae);
    const lane=x>0?85.86:x,width=x>0?4.93:w*.685;
    m.box(lane,z,width,d-.2,deckY,deckY+.029,0x696d6d);
    for(const side of sides)m.box(lane+side*(width*.48),z,.13,d-.2,deckY+.02,deckY+.055,plaster);
  }
  m.frame(-23,137-23*causeway,Math.atan(causeway),()=>{
    deck(m,0,0,240,11.47,-3.73,deckY+.06,0xcac4b5);
    m.box(0,1.05,239.8,6.25,deckY+.06,deckY+.088,0x626669);
    for(const s of sides)m.box(0,1.05+s*2.99,239.8,.136,deckY+.087,deckY+.115,plaster);
    m.box(0,4.76,239.89,.98,deckY+.06,deckY+.105,0x84974d);
    // The low coping faces the open river.
    m.box(0,5.47,240,.45,deckY+.06,deckY+.34,stone);
    if(m.near)for(let i=0;i<12;i++){
      const x=-108+19.5*i;
      bench(m,x,4.4,deckY+.11,PI);
      m.box(x+4.55,5.46,.78,.68,deckY+.2,deckY+.63,concrete);
    }
  });
  for(let i=0;i<5;i++){
    const z=54+13.6*i;
    if(i<4)bench(m,88.85,z,deckY,PI/2);
    bench(m,-141.94,z,deckY,-PI/2);
  }
}

function divingPier(m){
  // Position and scale solved approximately from two photographs and
  // the three buildings behind the platform. X is along the boards.
  m.frame(-89.7,86.12,-39.72*DEG,()=>{
    deck(m,0,0,16.96,20.24,-3.14,deckY,0xded9c9);
    m.box(0,0,17.09,20.37,deckY-.42,deckY-.082,stone);
    const length=63.18,z0=10.12;
    deck(m,-.52,z0+length/2,2.5,length+.05,-.33,deckY,0xd0af8c,0);
    for(const s of sides){
      const x=-.52+1.142*s;
      m.box(x-s*.26,z0+length/2,.115,length,deckY,deckY+.023,blue);
      m.box(x,z0+length/2,.11,length,deckY+.32,deckY+.422,plaster);
      if(m.near)m.box(x,z0+length/2,.085,length,deckY+.135,deckY+.214,plaster);
      for(let j=0;j<=22;j+=m.near?1:2){
        const v=z0+length*j/22;
        m.box(x,v,.254,.25,deckY,deckY+.523,plaster);
        if(m.near)hip(m,x,v,.302,.29,deckY+.516,.156,.144,deckY+.582,0xd9d6ca);
        if(j%3===0)m.box(-.52+s*.842,v,.39,.453,-3.2,-.288,stone);
      }
      m.rect(x,z0+length/2,.225,length,.772,.06);
      if(m.near && s<0) {
        for(let j=1;j<44;j++)patch(m,-.52,z0+j*length/44,1.99,.066,deckY+.027,0x886c55);
      }
    }
    // Fixed diving boards with open diagonal ladder frames. Only the
    // island and pier are treads. The boards do not create an overhead floor.
    const white=0xe1e1d9;
    const struts=[[1.12,deckY,5.26,8.81],[3.63,deckY,.65,5.17],[5.05,deckY,7.74,5.17]];
    // The white cheek walls are broad in side view but the openings
    // flanking the two ladder runs are narrow in end view.
    for(const [a,b,x,y] of struts)for(const s of sides){
      for(const [z,w,d] of [[1.98,.964,.338],[.26,.784,.294]]){
        const pts=u=>[[a-w/2,b,u],[a+w/2,b,u],[x+w/2,y,u],[x-w/2,y,u]];
        const p=pts(z*s-d/2),q=pts(z*s+d/2);
        m.face(...p,white);
        m.face(...q,white);
        for(let j=0;j<4;j++){
          const k=(j+1)%4;
          m.face(p[j],p[k],q[k],q[j],0xcbd0ce);
        }
      }
    }
    if(m.near)for(const [a,b,x,y] of struts){
      const n=Math.round((y-b)/.332);
      for(let i=1;i<n;i++){
        const [u,t]=mix([a,b],[x,y],i/n);
        if(t>2.26 && t<2.68 && u>1.94)continue;
        for(const s of sides)m.box(u,s*1.071,.294,1.84,t-.09,t+.038,0xc6cecf);
      }
    }
    for(const [a,x,y] of [[1.94,10.14,2.58],[-1.36,2.92,5.16],[6.83,12.99,5.16],[4.87,13.36,8.83]]){
      m.box((x+a)/2,0,x-a,4.61,y-.312,y-.036,white);
      m.box((x+a)/2,0,x-a+.12,4.79,y-.04,y+.062,0x75a2b0);
      m.rect((x+a)/2,0,x-a,4.61,y+.06,y-.312);
    }
    for(const z of [-2.14,-.392,.392,2.14]){
      const a=[5.14,7.52,z],b=[5.14,8.54,z],d=[11.85,8.54,z];
      const delta=p=>[p[0],p[1],z-.166*Math.sign(z)];
      m.tri(a,b,d,white);
      m.tri(delta(a),delta(b),delta(d),white);
      m.face(a,d,delta(d),delta(a),0xbac5c8);
    }
    m.rect(3.58,0,6.11,4.36,2.43);
    if(m.near)for(const s of sides){
      for(const j of sides){
        const z=j*.51;
        m.rect(8.15*s,z,.126,.123,.852);
        m.beam([s*8.15,.16,z],[s*8.15,.814,z],.056,zinc);
        m.beam([s*8.15,.814,z],[s*8.81,.814,z],.056,zinc);
        m.beam([s*8.81,.814,z],[s*8.81,-2.35,z],.056,zinc);
      }
      for(let k=0;k<7;k++)m.box(8.78*s,0,.16,1.08,-k*.31-.096,-k*.31,zinc);
    }
  });
}

function parasol(m,x,z,r,c){
  const canopy=[0xe6bb3a,0xb82e2c,0x3c9a74,0x468cbc,0xf7e5d1,0xd53b5a,0xffc440,0x5288ae];
  const y=beach+2.48;
  const poles=around(x,z,r,8,.25),inner=around(x,z,r*.49,8,.25);
  post(m,x,z,.042,beach,y+.09,0xb2b4a5);
  if(m.near)m.disc(x,z,.285,beach,beach+.124,stone,8);
  for(let i=0;i<8;i++){
    const j=(i+1)%8, q=k=>[poles[k][0],y-.56,poles[k][1]],p=k=>[inner[k][0],y-.155,inner[k][1]];
    const color=canopy[(i+c)%canopy.length];
    m.tri([x,y,z],p(i),p(j),color);
    m.face(p(i),q(i),q(j),p(j),tint(color,.96));
    if(m.near){
      m.face(q(i),q(j),rise(q(j),-.18),rise(q(i),-.18),tint(color,.87));
      m.beam([x,y-.036,z],q(i),.039,0xd3d0b9);
    }
  }
  if(m.near){
    m.disc(x,z,.45,beach+.7,beach+.759,plaster,9);
    m.rect(x,z,.87,.87,beach+.76);
    for(const s of sides){
      const u=x+.894*s;
      m.box(u,z,.46,.473,beach+.421,beach+.5,plaster);
      m.box(u+.207*s,z,.068,.475,beach+.45,beach+.885,plaster);
      for(const j of sides)m.box(u,z+j*.174,.308,.065,beach,beach+.46,plaster);
      m.rect(u,z,.47,.49,beach+.87);
    }
  }
}

function sunShelter(m,x,z,w,count){
  const timber=0xa38457;
  m.frame(x,z,0,()=>{
    const step=w/count;
    for(let i=0;i<count;i++){
      const u=-w/2+step*(i+.5),color=tint(0xe3c47c,.91+.073*rand(i+x));
      if(m.near)m.box(u,-1.74,step-.025,.098,beach,2.13,timber);
      else m.face([u-step/2,beach,-1.74],[u+step/2,beach,-1.74],[u+step/2,2.13,-1.74],[u-step/2,2.13,-1.74],timber);
      m.rect(u,-1.74,step,.13,2.13);
      for(const s of sides){
        const a=[u+s*step/2,2.41,-2.21],b=[u+s*step/2,2.41,2.21];
        m.face(a,b,[u,3.28,2.21],[u,3.28,-2.21],color,TEX.dorm,roofing);
        m.tri(b,[u,2.41,2.21],[u,3.28,2.21],0xc39d5e);
        if(m.near)m.beam(b,[u,3.28,2.21],.117,0x927045);
      }
      if(m.near) {
        bench(m,u,-1.16,beach,0,0x99794b);
        for(let j=-3;j<=3;j++)m.box(u+j*step/7,-1.667,.072,.083,beach,2.18,0xceac73);
      }
    }
    for(let i=0;i<=count;i++) {
      const u=-w/2+step*i;
      if(!m.near){
        m.beam([u,beach,1.691],[u,2.48,1.691],.144,timber);
        m.face([u,beach,-1.71],[u,beach,1.71],[u,1.92,1.71],[u,1.92,-1.71],0xc69f5f);
        continue;
      }
      for(const s of sides)m.box(u,s*1.691,.144,.144,beach,2.48,timber);
      m.box(u,0,.106,3.42,beach,1.92,0xc69f5f);
      m.rect(u,0,.172,3.52,2.51);
      for(let k=0;k<5;k++)m.box(u,-1.27+.62*k,.139,.05,beach,1.95,timber);
    }
  });
}

// A single path climbs the four sides of the stair frame. The upper
// landing turns inward beside the first riser so their treads never overlap.
function flight(m,a,b,n,y,t){
  const dx=b[0]-a[0],dz=b[1]-a[1],span=Math.hypot(dx,dz),run=span/n;
  m.frame(a[0],a[1],-Math.atan2(dx,dz),()=>{
    const w=2.09;
    if(!m.near) m.face([-w/2,y,0],[w/2,y,0],[w/2,t,span],[-w/2,t,span],0xc5d3d1);
    else for(let i=0;i<n;i++){
      const h=y+(t-y)*(i+1)/n;
      deck(m,0,run*(i+.5),w,run,h-.22,h,0xc5d3d1,0);
      m.box(0,run*(i+.13),w-.12,.085,h-.02,h+.022,0xe8e5c3);
    }
    for(const s of sides){
      const x=s*(w/2-.03);
      m.beam([x,y-.18,0],[x,t-.18,span],.225,0x7aadb9);
      m.beam([x,y+1.16,0],[x,t+1.16,span],.086,0xd6dedb);
      if(m.near)m.beam([x,y+.685,0],[x,t+.685,span],.059,0xadc5c8);
      const count=m.near?6:1;
      for(let i=0;i<=count;i++)m.box(x,span*i/count,.075,.072,y+(t-y)*i/count-.12,y+(t-y)*i/count+1.165,zinc);
      m.rect(x,span/2,.103,span,t+1.16,y-.2);
    }
  });
}

function slideFrame(m){
  const h=i=>beach+i*.174;
  const a=4.29,b=3.245;
  flight(m,[-a,b],[-a,-b],17,h(0),h(17));
  flight(m,[-b,-a],[b,-a],17,h(17),h(34));
  flight(m,[a,-b],[a,b],17,h(34),h(51));
  flight(m,[b,a],[-.48,a],13,h(51),h(64));
  for(const [x,z,j] of [[-a,-a,17],[a,-a,34],[a,a,51]]){
    const t=h(j);
    deck(m,x,z,2.105,2.105,t-.31,t,0xb7ced0,0);
    rail(m,x,z+Math.sign(z),2.1,t,1.1,zinc,1.1);
    m.frame(x+Math.sign(x),z,PI/2,()=>rail(m,0,0,2.1,t,1.1,zinc,1.1));
  }
  const t=h(64);
  deck(m,0,0,6.38,6.42,t-.36,t,0xa9ccd9,0);
  deck(m,-1.83,4.27,2.72,2.166,t-.36,t,0xa9ccd9,0);
  for(const s of sides)for(const j of sides){
    const height=s===-1 && j===1?t-.1:t+1.2;
    solid(m,5.346*s,5.346*j,.288,.288,beach,height,plaster);
    solid(m,3.19*s,3.19*j,.246,.246,beach,t+.92,plaster);
    if(m.near)for(let k=1;k<4;k++){
      const v=h(k*17);
      m.box(5.346*s,5.346*j,.331,.331,v-.39,v+.16,0x7ba7ba);
    }
  }
  // Painted structural bands clear the open runs between landings.
  for(let j=0;j<4;j++)m.frame(0,0,j*PI/2,()=>{
    const skip=[3,0,1,2][j];
    for(let k=1;k<=3;k++){
      if(k===skip || k===skip+1)continue;
      m.box(0,5.372,10.82,.165,h(k*17)-.32,h(k*17)+.046,0x94c1c7);
      if(m.near)m.box(0,5.437,10.82,.085,h(k*17)-.38,h(k*17)-.29,plaster);
    }
    if(j===1){
      // Leave the mouths clear. A dropped beam carries the launch beds.
      m.box(0,5.435,10.87,.238,t-.463,t-.195,0x85b5c6);
      for(const u of [-1.64,.433,2.146])
        m.box(u,5.435,.42,.23,t-.216,t-.075,zinc);
      return;
    }
    m.box(0,5.435,10.87,.24,t-.29,t+.094,0x85b5c6);
    m.box(0,5.427,10.86,.13,t+1.11,t+1.23,0xc5624e);
    if(m.near)for(let k=-2;k<=2;k++)m.box(k*1.83,5.42,.067,.083,t,t+1.19,iron);
  });
  rail(m,0,-3.11,6.25,t,1.13,plaster,1.1);
  rail(m,1.39,3.12,3.51,t,1.13,plaster,1.1);
  rail(m,-1.81,5.29,2.79,t,1.13,plaster,1.1);
  m.frame(3.11,0,PI/2,()=>rail(m,0,0,6.27,t,1.13,plaster,1.1));
  // A closed gate across each chute. Keep the lips on the outside of
  // the gates and the full walking width on the landing side.
  m.frame(-3.106,1.064,PI/2,()=>{
    rail(m,-3.875,0,.547,t,1.13,plaster);
    rail(m,-1.736,0,.484,t,1.13,plaster);
    rail(m,2.96,0,2.38,t,1.13,plaster);
    if(m.near)m.box(.145,0,.091,.094,t,t+1.134,plaster);
    if(m.near)for(const [u,c] of [[-2.783,0xc85c4e],[-.689,0xd3ad4f],[.976,0x5b9aa8]]){
      m.box(u,.212,1.558,.366,t-.196,t+.108,zinc);
      m.box(u,-.03,1.57,.092,t+.957,t+1.074,c);
      m.box(u,-.027,1.57,.082,t+.431,t+.49,zinc);
      for(const k of [-.49,0,.49])m.box(u+k,-.024,.053,.061,t+.482,t+.965,zinc);
    }
    m.rect(-.62,0,4.88,.16,t+1.1,t-.247);
  });
  if(m.near)for(let i=0;i<7;i++){
    m.box(-1.37,-2.56+i*.769,2.48,.28,t,t+.027,i%2?0x8ebcc7:0x77a0ad);
  }
}

function curve(pts,a,b,c,d,n){
  for(let i=pts.length?1:0;i<=n;i++){
    const t=i/n,u=1-t;
    pts.push(a.map((f,j)=>u*u*u*f+3*u*u*t*b[j]+3*u*t*t*c[j]+t*t*t*d[j]));
  }
}

// Cross-sections are open semicircles. The deeper profile remains level
// through bends, with a small rolled lip along each edge.
function flume(m,pts,r,c){
  const sections=m.near?8:4;
  let last;
  for(let i=0;i<pts.length;i++){
    const [x,y,z]=pts[i];
    const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)];
    const yaw=Math.atan2(b[2]-a[2],b[0]-a[0]);
    const v=Array.from({length:sections+1},(_,j)=>{
      const t=PI*j/sections,u=r*cos(t);
      return [x-u*sin(yaw),y+r*(1-sin(t)),z+u*cos(yaw)];
    });
    if(last) {
      for(let j=0;j<sections;j++)m.face(last[j],last[j+1],v[j+1],v[j],tint(c,.95+.13*sin(PI*j/sections)));
      if(m.near)for(const j of [0,sections])m.face(last[j],v[j],rise(v[j],-.126),rise(last[j],-.126),tint(c,.78));
      if(y<2.51 || pts[i-1][1]<2.51){
        const p=pts[i-1];
        // The movement probe is half a metre above the feet. Reserve the
        // remaining headroom beneath the underside of each descending run.
        lengthwise(m,[x,z],[p[0],p[2]],w=>m.rect(0,0,w+.08,r*2,Math.max(y,p[1])+r,Math.min(y,p[1])-1.28));
      }
    }
    last=v;
  }
  const [x,,z]=pts[pts.length-1];
  m.box(x,z+2.9,r*2.51,6.02,beach,beach+.255,0xdbe4d6);
  patch(m,x,z+2.9,r*2.24,5.95,beach+.278,0x93e2f7,pool);
  for(const s of sides)m.box(x+r*1.22*s,z+2.9,.14,6.08,beach+.25,beach+.52,plaster);
  m.rect(x,z+2.9,r*2.64,6.06,beach+.534);
}

function waterSlides(m){
  m.frame(54,4,0,()=>{
    slideFrame(m);
    const n=m.near?12:5,r=10.57;
    // Ease the red lane into a tangent on the north-west quadrant.
    // This keeps the bend clear of the two southbound flumes.
    const loop=[],start=.402,corner=[-r*cos(start),10.68,-r*sin(start)];
    curve(loop,[-3.25,11.44,-1.72],[-5.82,11.29,-1.72],
      [corner[0]-sin(start)*3.48,10.94,corner[2]+cos(start)*3.48],corner,n);
    const arc=3*PI-start;
    for(let j=1;j<=n*8;j++){
      const a=start+j*arc/(n*8),x=-r*cos(a),z=-r*sin(a),t=10.68-j*6.62/(n*8);
      loop.push([x,t,z]);
    }
    curve(loop,[r,4.06,0],[r,2.61,8],[12.24,.56,17.8],[12.24,.56,26.1],n*2);
    flume(m,loop,.684,0xce5646);
    // Slender columns outside the spiral support each turn independently.
    for(let j=0;j<13;j++){
      const a=TAU*j/13,t=10.68-((a<start?a+TAU:a)-start)*6.62/arc;
      const x=-(r+.91)*cos(a),z=-(r+.91)*sin(a);
      if(z>0 && x>7.5)continue;
      post(m,x,z,.126,beach,t-.09,0xb6bdb4);
      for(const k of a>=start && a<=PI?[0,1]:[0]) {
        const h=t-k*6.62*TAU/arc;
        m.beam([x,h-.107,z],[-(r-.52)*cos(a),h-.107,-(r-.52)*sin(a)],.144,plaster);
        if(m.near)m.beam([x,h-1.21,z],[-r*cos(a),h-.131,-r*sin(a)],.083,zinc);
      }
    }
    if(m.near)m.beam([-5.42,10.91,-1.64],[-9.89,10.78,-2.94],.144,zinc);
    for(const [x,z,y] of [[10.8,7.38,2.56],[11.46,13.9,1.47],[12.03,19.2,.73]])
      post(m,x,z,.136,beach,y,zinc);
    for(const [x,z,color] of [[-8.77,.375,0xe7b53c],[-6.91,2.04,0x5db3c6]]){
      const p=[];
      curve(p,[-3.25,11.43,z],[-6,11.36,z],[x,10.98,z],[x,10.86,5.95],n);
      curve(p,[x,10.86,5.95],[x,10.45,10.24],[x,5.37,10.15],[x,5.25,15.88],n);
      curve(p,[x,5.25,15.88],[x,5.16,21.36],[x,.6,21.86],[x,.6,27.45],n);
      flume(m,p,.704,color);
      for(const [v,h] of [[5.95,10.84],[15.88,5.26],[25.15,.93]])post(m,x,v,.133,beach,h,plaster);
    }
  });
}

// The projecting fin and ribbon of high windows identify the low
// shower house, also visible in photographs after the beach refit.
function showerHouse(m){
  m.frame(-64.33,1.96,9.88*DEG,()=>{
    solid(m,0,0,28.03,6.56,-.9,4.15,0xe9e1c4,TEX.stone);
    m.box(0,0,28.22,6.72,.12,.61,0x98513e);
    m.box(0,0,29.00,7.27,3.93,4.88,plaster);
    m.box(0,0,29.15,7.41,4.85,4.99,blue);
    for(const s of sides){
      m.frame(0,0,s>0?0:PI,()=>{
        for(const x of [-11.93,-5.55,-3.18,2.38,4.78,8.31,10.77])
          glazing(m,x,3.307,1.68,2.64,3.41,coachGlass,0xa8c0ba);
        glassDoor(m,-.42,3.36,1.8,.358,2.16);
        deck(m,-.41,3.86,2.87,1.18,.05,.347,stone);
      });
    }
    for(const x of [-9.82,-9.29]){
      const p=[x,.18,3.94],q=[x,6.51,3.94],r=[x,4.92,1.18],s=[x,.18,1.18];
      for(const d of [0,.25])m.face(...[p,q,r,s].map(([u,y,v])=>[u+d,y,v]),0x8bbbbf);
      m.face(p,[x+.25,.18,3.94],[x+.25,6.51,3.94],q,0xd5e7e3);
      m.face(q,[x+.25,6.51,3.94],[x+.25,4.92,1.18],r,0xc0d9d7);
    }
    m.rect(-9.44,3.49,1,.94,6.5);
    if(m.near) {
      for(let j=0;j<3;j++)for(let i=0;i<16;i++){
        const pt=a=>[8.66+a*.29,1.15+j*.323+.135*sin(a*.866-j),3.322];
        m.face(pt(i),pt(i+1),rise(pt(i+1),.095),rise(pt(i),.095),0x60989b);
      }
      for(const s of sides)bench(m,s*4.28,4.33,beach);
    }
  });
}

function poolHouse(m,x,z,a,w,d,b,c,roof){
  m.frame(x,z,a,()=>{
    const y=b+6.66;
    solid(m,0,0,w,d,b-1.52,y,c,TEX.stone);
    m.box(0,0,w+.2,d+.2,b,b+.46,0x8e8878);
    m.box(0,0,w+.25,d+.25,b+3.04,b+3.28,plaster);
    m.box(0,0,w+.71,d+.72,y-.32,y+.087,plaster);
    if(roof)hip(m,0,0,w+.77,d+.84,y+.06,w-3.2,d-3.76,y+.83,0xa44b3d);
    else m.box(0,0,w+.76,d+.77,y+.07,y+.28,0x5e95a0);
    for(const s of sides)m.frame(0,0,s>0?0:PI,()=>{
      const n=w>30?10:8,u=d/2;
      for(let i=0;i<n;i++) {
        const off=w*((i+.5)/n-.5);
        glazing(m,off,u+.063,1.63,b+4.09,b+5.76,casement);
        if(s>0 && i===n/2){
          glassDoor(m,off,u+.09,1.895,b+.285,2.37);
          m.box(off,u+.66,3.24,1.48,b+2.78,b+2.964,plaster);
          deck(m,off,u+.69,3.47,1.38,b-.17,b+.29,concrete);
        }else glazing(m,off,u+.063,1.21,b+1.36,b+2.52,coachGlass);
      }
    });
    for(const s of sides) {
      m.frame(0,0,s*PI/2,()=>{
        for(const j of sides)for(const t of [1.21,4.18])glazing(m,j*1.66,w/2+.06,1.44,b+t,b+t+1.27,casement);
      });
      if(m.near)m.box(s*(w/2-.51),d/2+.14,.139,.146,b+.18,y,0xabbaba);
    }
    if(m.near && !roof){
      for(let i=0;i<6;i++)m.box(w/2-2-i*1.067,0,.78,.76,y+.235,y+.706,concrete);
    }
  });
}

function volley(m){
  m.frame(20.5,13.67,.057,()=>{
    for(const s of sides){
      post(m,0,s*5.1,.062,beach,2.92,blue);
      m.box(0,s*4.53,18.15,.075,beach,beach+.023,plaster);
      m.box(s*9.038,0,.075,9.096,beach,beach+.023,plaster);
    }
    m.box(0,0,.06,10.11,2.522,2.616,plaster);
    m.box(0,0,.04,9.54,1.52,1.564,cream);
    if(m.near){
      for(let i=-22;i<=22;i++)m.box(0,i*.212,.026,.026,1.561,2.527,iron);
      for(let i=1;i<5;i++)m.box(0,0,.027,9.41,1.553+i*.196,1.583+i*.196,iron);
    }
    m.rect(0,0,.11,9.7,2.624);
  });
}

export function waudo(m){
  bathingPool(m);
  divingPier(m);
  showerHouse(m);
  poolHouse(m,-142.21,-13.17,.077,26.24,8.5,0,0xe6dbc8,true);
  poolHouse(m,77.86,39.7,1.534,34.16,7.35,.073,0xaccad3,false);
  // The east changing block stands at the back of a raised stone bank.
  deck(m,77.56,54.7,9.18,51.11,-2.21,.242,0xbcb8ac);
  for(const z of [62.4,73.13]){
    m.frame(72.99,z,-PI/2,()=>steps(m,0,-5.55,5.74,.37,15,-2.446,.242));
    tree(m,77.42,z-3.45,.21,6.38,2);
    bench(m,75.93,z+1.65,.242,PI/2);
  }
  waterSlides(m);
  sunShelter(m,-104.12,17.2,28.28,7);
  sunShelter(m,-75.63,17.39,12.16,3);
  sunShelter(m,-61.23,17.39,7.41,2);
  sunShelter(m,-42.1,17.23,21.97,5);
  sunShelter(m,-15.76,17.34,19.05,5);
  sunShelter(m,0,0,15.72,4);
  for(let j=0;j<14;j++){
    const x=-120.22+9.82*j;
    parasol(m,x,30.9+rand(x)*4.77,1.43+rand(j)*.21,j%7);
  }
  for(const [x,z,h] of [[-149.8,6.6,9],[-131.43,2.64,10.6],[-114.23,-5.14,10.3],
    [-83.73,-3.22,8.67],[-41,1.8,10.8],[-22.98,-2.14,8.28],[27.85,-3.6,9.75],
    [71.68,-4.1,10.42],[80.7,8.28,10.82]])tree(m,x,z,.04,h,2);
  for(const x of [-135,-118,-31,17,32])bench(m,x,2.99,beach);
  // Preserve the forest edge immediately behind the pale bath blocks.
  for(let i=0;i<29;i++){
    const x=-148+i*8.21+2*rand(i*15),z=-22.22+4.02*rand(i);
    const h=7.65+4.91*rand(i+26);
    tree(m,x,z,0,h,i%3===1?1:2);
    if(i%2===0)shrub(m,x+3.42,z+1.44,0,1.41+rand(i));
  }
  volley(m);
}

// The small building appears only from behind. The public-facing
// counter and its painted ticket sign are an interpretation.
function ticketSign(m,x,z){
  m.frame(x,z,0,()=>{
    m.box(0,0,1.97,.139,2.487,3.023,0x62503f);
    m.box(0,.066,1.92,.055,2.513,2.995,0xe1d7b9);
    const word=0x784638;
    const line=(a,b,c,d)=>m.beam([a,2.572+b,.112],[c,2.572+d,.112],.041,word);
    // 매
    for(const a of [-.79,-.596])line(a,.056,a,.34);
    for(const b of [.066,.33])line(-.796,b,-.591,b);
    for(const a of [-.501,-.374])line(a,.008,a,.369);
    line(-.501,.188,-.374,.188);
    // 표
    for(const b of [.031,.167,.338])line(-.196,b,.196,b);
    for(const a of [-.108,.108]){
      line(a*.88,.031,a*.88,.106);
      line(a,.166,a,.338);
    }
    // 소
    line(.394,.045,.797,.045);
    line(.595,.044,.595,.163);
    line(.411,.168,.598,.329);
    line(.588,.329,.784,.169);
  });
}

function ticketOffice(m){
  m.frame(-6.72,-6.162,.084,()=>{
    deck(m,0,1.15,7.9,7.7,-.37,.149,0xa8a693);
    solid(m,0,0,6.36,4.81,-.26,3.19,0xab9b7e,TEX.stone);
    m.box(0,0,6.46,4.93,.177,.593,0x817466);
    m.box(0,.24,6.91,5.91,3.17,3.42,0xc4bcb0);
    m.box(0,-.01,6.5,4.95,3.39,3.656,0x979182);
    for(const x of [-1.88,-.383]) {
      glazing(m,x,2.48,1.282,1.14,2.34,coachGlass,0xbfc0b3);
      m.box(x,2.78,1.36,.54,1.046,1.139,stone);
      if(m.near)for(let j=-2;j<=2;j++)m.box(x+j*.22,2.591,.04,.046,j===0?1.479:1.11,2.39,0x494d49);
    }
    if(m.near)ticketSign(m,-1.13,2.474);
    glassDoor(m,1.895,2.479,1.26,.179,2.17,0x4b5244);
    for(const s of sides)m.frame(0,0,s*PI/2,()=>glazing(m,.19,3.23,1.66,1.021,2.477,casement));
  });
}

function parkLight(m,x,z){
  post(m,x,z,.083,.036,4.47,0x466c61);
  if(!m.near){m.disc(x,z,.31,4.4,5.06,cream,5);return;}
  m.disc(x,z,.18,.037,.588,0x65716a,7);
  m.ring(x,z,.112,.112,4.42,.358,.358,4.72,cream,8,null);
  m.ring(x,z,.358,.358,4.72,.154,.154,5.053,plaster,8);
  m.disc(x,z,.134,5.03,5.134,zinc,7);
}

// Reference points are the centres of the four OSM attraction outlines,
// rotated into the heritage site's existing 132 degree frame.
function fairground(m){
  m.frame(14.3525,-13.9514,5.45*DEG,()=>{ // w573092160
    if(m.near){
      const k=metal(m,.831);
      yard(k);
      wheel(k);
    }else{
      m.box(0,0,21.92,9.03,-.351,.831,0xb1a894);
      outline(m,.831);
      for(const d of sides)rail(m,0,d*4.469,21.826,.831,1.049,blue);
    }
    m.rect(0,0,21.92,9.061,21.53);
    deck(m,0,5.206,6.42,1.432,-.21,.832,0xb3ab97);
    m.frame(0,7.802,PI,()=>steps(m,0,0,4.01,.47,4,.153,.832));
    for(const d of sides){
      m.frame(3.147*d,5.211,PI/2,()=>rail(m,0,0,1.445,.832,.984,blue));
      rail(m,2.549*d,5.871,1.178,.832,.988,blue);
      m.beam([2.03*d,1.233,7.77],[2.03*d,1.864,5.873],.068,blue);
      post(m,2.03*d,7.772,.051,.139,1.276,blue);
      post(m,2.03*d,5.867,.051,.712,1.893,blue);
    }
  });
  const plots=[
    [-26.008,-12.597,9.448,.319,9], // w573092147
    [-24.338,12.273,6.614,.742,12], // w573092150
    [12.716,11.878,4.949,.434,-23] // w573092153
  ];
  plots.forEach(([x,z,r,h,yaw],i)=>m.frame(x,z,yaw*DEG,()=>{
    m.block(around(0,0,r+.042,24),[6.522,7.237,3.339][i]);
    if(m.near){
      enclosure(metal(m,h),r,i!==0);
      [swings,drums,roundabout][i](metal(m,h,i===0?.843:1));
    }else{
      m.disc(0,0,r,-.313,h,i?0xbeb5a2:0x84a199,16);
      distant(m,i,h);
    }
  }));
}

// Deciduous crowns and low ground cover have separate seasonal ranges.
// The forked limbs, conifers and timber seats are permanent.
function twig(m,[x,y,z],tip,r){
  const p=j=>[x+r*cos(j*TAU/3),y,z+r*sin(j*TAU/3)];
  for(let j=0;j<3;j++)m.tri(p(j+1),p(j),tip,0x614c38);
}
function riversideTree(m,x,z,h,type){
  if(!type)return tree(m,x,z,.02,h,0);
  const k=rand(x+z*h),r=h*(type===1?.145:.324),stem=.094+h*.009;
  const c=tint(type===1?0x55804b:k<.46?0x687c38:0x4f692e,.808+.31*k);
  post(m,x,z,stem,-.965,h*.614,0x664d3a);
  if(!m.near){
    const rim=around(x,z,r,6,k);
    const b=i=>[rim[i%6][0],h*(type===1?.55:.46),rim[i%6][1]];
    m.foliage(()=>{
      for(let i=0;i<6;i++){
        m.tri([x,h,z],b(i),b(i+1),c);
        m.tri([x,h*.15,z],b(i+1),b(i),tint(c,.79));
      }
    });
    return;
  }
  m.foliage(()=>bough(m,x,z,h*.232,r*.898,h*.768,c,k));
  const n=type===1?4:7;
  for(let j=0;j<n;j++){
    const a=TAU*j/n+k,dr=r*(.698+.141*rand(j+z));
    const u=cos(a)*dr,v=sin(a)*dr;
    const low=Math.max(1.86,h*(.124+.22*rand(j+x)));
    const high=h*(.734+.16*rand(j+x+z)),w=r*(.378+.139*rand(31*j-z));
    const sign=j%2?1:-1;
    const fork=[x+u*.694-v*.146*sign,high*(.551+.172*rand(x+j)),z+v*.694+u*.146*sign];
    m.beam([x,h*(.293+.085*rand(j-z)),z],fork,.117,0x5b4836);
    const l=type===1?.473:.366;
    const elbow=[x+u*.817,high*.789,z+v*.817];
    m.beam(fork,elbow,.082,0x604c38,3);
    twig(m,elbow,[x+u-v*.128,high,z+v+u*.128],.052);
    twig(m,fork,[x+u*.91-v*l*sign,high*(.724+.198*rand(x+3*j)),z+v*.91+u*l*sign],.043);
    if(type===2){
      m.foliage(()=>bough(m,x+u,z+v,low,w,high-low,tint(c,.904+.155*rand(j+z)),a));
    }
  }
}

export function amrokpark(m){
  fairground(m);
  ticketOffice(m);
  deck(m,-6.521,22.68,71.04,4.521,-.357,.116,0xbfb28f);
  deck(m,-6.521,.634,71.04,4.286,-.317,.14,0xbfb697);
  deck(m,-39.934,-1.483,3.933,47.67,-.322,.122,0xae9f86);
  deck(m,-13.225,-1.482,3.447,47.67,-.324,.123,0xb1a287);
  deck(m,1.925,-1.211,3.882,47.13,-.328,.121,0xb2a68b);
  deck(m,21.693,8.97,3.56,26.919,-.316,.122,0xc2b595);
  deck(m,12.713,-4.663,21.5,4.123,-.27,.153,0xbdb79f);
  deck(m,12.521,27.39,5.341,9.53,-.294,.13,0xbdb18e);
  m.turf(()=>{
    for(const [x,z,w,d] of [[-20.62,27.76,41.156,5.531],[4.986,27.59,9.594,5.176],
      [22.31,28.267,13.748,6.352],[-26.659,11.52,22.771,17.083],
      [-4.696,11.52,10.881,17.153],[11.8,11.52,15.518,17.152],[-45.56,-6.06,7.16,40.34],
      [-26.624,-13.431,22.772,23.738],[-4.712,-13.422,10.594,23.738],
      [13.034,-16.433,17.713,19.42]]){
      m.box(x,z,w,d,-.317,.034,tint(0x818652,.94+.13*rand(x+z)));
    }
  });
  if(m.near){
    for(const d of sides){
      m.box(12.521+d*2.638,28.936,.099,6.331,.042,.158,0x95866f);
      const x=12.521+5.464*d;
      m.box(x,29.41,4.87,2.27,.037,.165,0xaea188);
      m.box(x,29.41,4.62,2.03,.163,.199,0x786441);
      m.foliage(()=>{
        for(let j=-2;j<=2;j++)shrub(m,x+j*.81,29.45,.19,.56+.17*rand(j),true);
      });
    }
  }
  for(const [x,z] of [[-34.22,3.882],[-18.962,3.854],[-6.42,3.881],
    [-34.15,19.617],[-6.393,19.586],[7.61,19.654]]){
    bench(m,x,z,.039,z<14?PI:0,0x99866a);
    parkLight(m,x+1.957,z+.11);
  }
  for(const [x,z,h,k] of [[-44.51,8.36,8,2],[-36.651,3.86,6.52,1],[-44.71,-12.44,7.32,0],
    [-45.18,-22.99,9.12,2],[-18.956,-24.42,7.66,2],[-10.343,-21.07,7.4,1],[-7.874,-14.291,7.31,2],
    [-2.31,-17.32,8.51,2],[9.23,-23.31,9.76,1],[16.83,-23.104,8.43,0],[26.622,-3.636,7.61,2],
    [-35.67,12.618,6.73,0],[-33.219,7.41,7.18,2],[-15.948,11.54,6.11,2],[-10.08,11.23,5.6,1],
    [5.899,12.062,6.15,0],[-35.982,17.83,7.18,2],[-23.118,27.433,7.12,1],[-3.296,27.267,4.91,0],
    [25.49,17.867,8.19,2],[-45.23,-6.02,4.59,2],[-43.629,21.873,8.61,1],[-29.18,26.71,9.8,2],
    [-15.48,26.352,9.46,2],[-8.49,28.031,9.33,1],[4.301,26.682,6.72,2],[23.123,27.131,6.83,1],
    [18.761,4.352,6.21,2],[-2.048,-24.75,10.24,2],[2.85,-28.37,9.13,1],[21.837,-23.39,8.74,2]]){
    if(m.near)m.turf(()=>{
      const rim=j=>{
        const a=(j%7)*TAU/7+x,r=1.38+.46*rand(j%7+z);
        return [x+r*cos(a),.015,z+r*sin(a)];
      };
      for(let j=0;j<7;j++){
        m.tri([x,.103,z],rim(j+1),rim(j),tint(0x958352,.84+.214*rand(x+j)));
      }
    });
    riversideTree(m,x,z,h,k);
    shrub(m,x+.807,z-.44,.044,.948);
    m.foliage(()=>shrub(m,x-.707,z+.37,.044,.811,rand(z)>.52));
  }
}
