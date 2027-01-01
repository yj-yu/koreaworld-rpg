// The log cabins in the Sobaek valley and the eastern walk at Lake Samji.
// Local X follows the long wall at the camp and the footbridge at the lake.
// The shore group's exact spot, the path finishes and the trees are estimates.
import { PI, TAU, DEG, TEX, abs, cos, hypot, max, min, mix, sin, tint } from './model-kit.mjs';
import { burnish, profile, shell, sweep } from './bronze.mjs';

const pair=[-1,1],seq=n=>Array.from({length:n},(_,i)=>i);
const noise=x=>sin(7.2317*x+17.71*sin(27.8914*x+8.09));
const rise=([x,y,z],h)=>[x,y+h,z];
const wood=0x9f8776,cork=0x775940,shale=0x999384,pine=0x364e36,needle=0x527044;
const dark=0x271f19,black=0x1c2223,ink=0x2b4136,light=0xf4eee6;
const cell=TEX.clock;
const uv=(x,y)=>[(x/256-.009)/.982,1-(y/256-.009)/.982];
const crop=(x,y,w,h)=>[uv(x,y+h),uv(x+w,y+h),uv(x+w,y),uv(x,y)];
const grain=k=>crop(6+13*(1+noise(k)),5+6*(1+noise(k+1)),147,20);
const shake=crop(4,46,175,49),endgrain=crop(191,4,60,58);
const paving=crop(5,108.2,100,86.28),paper=crop(221,72,30,21),birch=crop(198,159,52,38);
const ripples=crop(119,102,132,50),grit=crop(118,160,70,36),logs=crop(4,204,89,47);
const bulb=crop(192,73,20,18),campName=crop(101,204,151,22),lakeName=crop(101,230,151,22);

function between(m,a,b,fn){
  const dx=b[0]-a[0],dz=b[2]-a[2];
  m.frame(a[0],a[2],Math.atan2(dz,dx),()=>fn(hypot(dx,dz)));
}

// Subdivide a continuous walk without raising a decorative skin over the
// contact plane. The surface remains supported even at the outer corners.
function path(m,x,z,w,d,y,c,tex=grit,depth=2.04,tread=true){
  const a=x-w/2,b=x+w/2,u=z-d/2,v=z+d/2;
  const r=[[a,y,v],[b,y,v],[b,y,u],[a,y,u]];
  if(!m.near){
    m.face(...r,tint(c,.79));
  }else{
    const span=tex===paving?2.52:3.67;
    const n=Math.ceil(w/span),k=Math.ceil(d/(tex===paving?2.165:3.55));
    for(let i=0;i<n;i++)for(let j=0;j<k;j++){
      const p=a+i*w/n,q=u+j*d/k;
      m.face([p,y,q+d/k],[p+w/n,y,q+d/k],[p+w/n,y,q],[p,y,q],
        tint(c,1+.024*noise(i*7+j+z)),cell,tex);
    }
  }
  for(let i=0;i<4;i++){
    const p=r[i],q=r[(i+1)%4];
    m.face(rise(p,-depth),rise(q,-depth),q,p,tint(c,.69),cell,grit);
  }
  if(tread)m.tread(x,z,w,d,y);
}
function stairs(m,x,z,run,w,y,h,n,c=0xc0b7a6){
  const dy=(h-y)/n,dx=run/n;
  if(!m.near){
    m.face([x,y,z+w/2],[x+run,h,z+w/2],[x+run,h,z-w/2],[x,y,z-w/2],tint(c,.81));
    for(const s of pair){
      const v=z+w*s/2,b=min(y,h)-1.53;
      m.face([x,b,v],[x+run,b,v],[x+run,h,v],[x,y,v],tint(c,.62));
    }
    return;
  }
  for(let i=0;i<n;i++){
    const top=y+(i+(dy>0?1:0))*dy;
    path(m,x+(i+.5)*dx,z,dx,w,top,tint(c,1+.052*noise(i)),grit);
    const a=x+(i+(dy>0?0:1))*dx+(dy>0?-.023:.023);
    m.face([a,top-.063,z-w/2],[a,top-.063,z+w/2],[a,top,z+w/2],[a,top,z-w/2],tint(c,1.112));
  }
}
function edge(m,x,z,w,d,y,c=shale){
  m.box(x,z,w,d,y-.423,y+.093,c,0,1,1,tint(c,1.143));
}
function sign(m,x,z,y,rot,name){
  m.frame(x,z,rot*DEG,()=>{
    for(const p of pair){
      m.box(.664*p,0,.127,.136,y-.743,y+1.404,cork);
      if(m.near)m.box(.664*p,0,.16,.166,y-.21,y+.171,0x756b60);
    }
    m.box(0,.087,1.984,.132,y+1.053,y+1.47,ink);
    m.rect(0,.058,1.97,.203,y+1.47);
    if(!m.near)return;
    m.face([-.946,y+1.107,.18],[.946,y+1.107,.18],[.946,y+1.437,.18],[-.946,y+1.437,.18],0xffffff,cell,name);
    for(const p of pair)m.box(.942*p,.15,.065,.144,y+1.07,y+1.46,wood);
    m.box(0,.084,2.086,.237,y+1.459,y+1.537,wood);
  });
}
function lamp(m,x,z,y){
  const top=y+2.853;
  if(!m.near){m.beam([x,y-2.183,z],[x,top+.676,z],.161,black);return;}
  m.disc(x,z,.077,y-2.183,top+.094,black,6);
  m.rect(x,z,.203,.203,top+.55);
  m.ring(x,z,.261,.261,top+.52,.105,.105,top+.707,black,6);
  m.disc(x,z,.137,y-.344,y+.373,black,6);
  m.disc(x,z,.141,top+.035,top+.117,black,6);
  m.disc(x,z,.072,top+.68,top+.817,black,6);
  for(let i=0;i<6;i++){
    const pt=(a,r,h)=>[x+sin(a*PI/3)*r,top+h,z+cos(a*PI/3)*r];
    m.face(pt(i,.119,.103),pt(i+1,.119,.103),pt(i+1,.203,.525),pt(i,.203,.525),light,cell,bulb);
    m.beam(pt(i,.125,.071),pt(i,.204,.56),.034,black);
  }
}

// The end-on rings of the transverse logs alternate half a course below
// the longer wall logs. They are also visible under the roof overhang.
function log(m,a,b,z,y,r,c,k=1,ends=true,n=8){
  const p=(x,i)=>[x,y+r*sin(i*TAU/n),z+r*cos(i*TAU/n)];
  const t=i=>uv(221+27*cos(i*TAU/n),33-27*sin(i*TAU/n));
  const bark=grain(k);
  for(let i=0;i<n;i++){
    const col=tint(c,.93+.141*sin((i+.5)*TAU/n)+.043*noise(k+.17*i));
    m.face(p(a,i),p(b,i),p(b,i+1),p(a,i+1),col,cell,bark);
    if(ends){
      const u=uv(221,33);
      m.tri([a,y,z],p(a,i),p(a,i+1),0xc0bab4,cell,[u,t(i),t(i+1)]);
      m.tri([b,y,z],p(b,i+1),p(b,i),0xc0bab4,cell,[u,t(i+1),t(i)]);
    }
  }
}
function upright(m,x,z,y,h,w,d,c,k=0){
  m.box(x,z,w,d,y,y+h,tint(c,.857));
  const a=x-w/2,b=x+w/2,v=z+d*.5+.022;
  m.face([a,y+h,v],[a,y,v],[b,y,v],[b,y+h,v],c,cell,grain(k));
  m.face([a,y+h+.022,z+d/2],[b,y+h+.022,z+d/2],[b,y+h+.022,z-d/2],[a,y+h+.022,z-d/2],light,cell,endgrain);
}
function latch(m,x,z,y){
  // Cord loop and the tapered hoof-shaped pull.
  const a=[x,y+.136,z+.019],b=[x-.024,y+.055,z+.095],d=[x+.04,y-.021,z+.123];
  m.disc(x,z+.032,.034,y+.096,y+.158,0x806143,6);
  m.beam(a,b,.032,0xd0b685);
  m.beam(a,d,.032,0xe0c795);
  sweep(m,0xc6a475,[[...b,.046],[...d,.044],[x+.031,y-.135,z+.166,.041]],5);
  m.beam([x+.031,y-.12,z+.166],[x+.011,y-.179,z+.178],.063,dark,5);
}
function door(m,x,z,y,w,open){
  const h=1.985,front=z+.082,edge=x+w/2;
  for(const s of pair){
    m.box(x+s*(w/2+.057),z-.408,.105,.804,y,h+y,0x513b29);
    upright(m,x+s*(w/2+.07),z,y,h,.144,.249,wood,s+5);
  }
  m.box(x,z,w+.299,.258,y+h-.02,y+h+.128,wood);
  m.box(x,z,w+.065,.347,y-.135,y+.032,0xb4997d);
  // A shadowed reveal, closed to walking at the original threshold.
  m.frame(edge,front,open,()=>{
    const panel=0xad7a5a;
    m.box(w/2,0,w,.081,y+.037,y+h,panel);
    m.rect(w/2,0,w+.04,.127,y+h);
    for(const s of pair){
      const at=(u,v,depth=.05)=>[u,y+v,s*depth];
      for(let i=0;i<7;i++){
        const a=i*w/7+.007,b=(i+1)*w/7-.007;
        m.face(at(a,h),at(a,.041),at(b,.041),at(b,h),tint(panel,1+.125*noise(i+x)),cell,grain(i+8));
      }
      const top=x<0?h-.117:h-.382;
      m.face(at(.097,1.3,.077),at(w-.097,1.3,.077),at(w-.097,top,.077),at(.097,top,.077),light,cell,paper);
    }
    for(const u of [.047,w-.047])upright(m,u,0,y+.018,h-.018,.086,.145,0xc49e80);
    for(const v of [.1,.685,1.286,x<0?h-.08:h-.348])m.box(w/2,0,w-.15,.186,y+v-.036,y+v+.036,0x987454);
    for(const v of [.227,1.702])m.disc(.039,-.041,.051,y+v,y+v+.205,0x66574a,6);
    latch(m,w-.079,.07,y+.914);
  });
}
function window(m,x,z,y,w,h,open){
  for(const s of pair){
    m.box(x+s*(w/2+.054),z-.324,.107,.642,y,y+h+.084,0x573d2e);
    upright(m,x+s*(w/2+.064),z,y-.025,h+.182,.128,.262,wood,x+s);
  }
  for(const v of [y,y+h+.121])log(m,x-w/2-.185,x+w/2+.185,z,v,.089,0xb49c80,x);
  if(!open){
    m.box(x,z,w,.227,y+.029,y+h+.068,0x3b2c20);
    for(let i=0;i<=5;i++)m.box(x+w*(i/5-.5),z+.146,.054,.052,y,y+h+.141,wood);
    m.box(x,z+.161,w,.074,y+.446,y+.506,wood);
    return;
  }
  const point=(u,v)=>[x+u*w/2,y+h+.163-.327*v,z+.161+.746*v];
  m.face(point(-1,1),point(1,1),point(1,0),point(-1,0),0xeae6d9,cell,paper);
  for(const s of pair){
    m.beam(point(s,0),point(s,1),.067,wood);
    m.beam(point(-1,(1-s)/2),point(1,(1-s)/2),.071,wood);
    m.beam([x+s*w*.486,y+.698,z+.105],point(s,.855),.036,cork);
  }
}

// The shingles run to the gable tips. Only the distant roof uses unbroken
// slopes. The nearer roof casts a little shadow beneath every stepped lip.
function shingleRoof(m,w,d,y,h,k){
  const point=(x,s,t,dy=0)=>[x,y+h*t+dy,s*d*(1-t)];
  for(const s of pair){
    const a=point(-w,s,0),b=point(w,s,0),c=point(w,s,1),e=point(-w,s,1);
    const base=0x6d6158;
    m.face(a,b,c,e,base);
    if(!m.near){
      m.face(rise(a,.13),rise(b,.13),rise(c,.13),rise(e,.13),0xb7ada4,cell,logs);
      continue;
    }
    for(const p of pair){
      const u=point(p*(w-.068),s,0,-.055),v=point(p*(w-.068),s,1,-.055);
      m.beam(u,v,.123,tint(cork,.85));
    }
    const n=14,span=2*w/5;
    for(let j=0;j<n;j++){
      const start=j/n,stop=(j+1)/n;
      const shingle=(u,v)=>point(u,s,start+v/n,.143-.032*v);
      for(let i=0;i<5;i++){
        const x=-w+span*i,v=x+span;
        const p=shingle(x,0),q=shingle(v,0);
        m.face(p,q,shingle(v,1),shingle(x,1),tint(0xe2e4e7,1+.078*noise(j*6+i+k)),cell,shake);
        m.face(rise(p,-.04),rise(q,-.04),q,p,tint(0x8c8178,1+.141*noise(3*i+j)),cell,shake);
      }
      for(const p of pair){
        const u=shingle(w*p,0),v=shingle(w*p,1);
        m.face(point(w*p,s,start),point(w*p,s,stop),v,u,wood);
      }
    }
  }
  const ridge=y+h+.163;
  if(m.near){
    log(m,-w-.049,w+.049,0,ridge,.116,0xbca491,k);
    for(const s of pair)m.box(0,s*(d-.188),2*w-.167,.132,y-.205,y+.021,0x604b3a);
    const n=15;
    for(let i=0;i<n;i++){
      const x=(w-.186)*(i*2/(n-1)-1);
      m.frame(x,0,PI/2,()=>{
        log(m,-d-.062,d+.062,0,y-.12,.084,0x997862,i,true,6);
      });
      for(const s of pair)m.beam(point(x,s,0,-.041),point(x,s,1,-.041),.096,0x795f4e);
    }
  }else m.beam([-w,ridge,0],[w,ridge,0],.189,wood);
}
function wall(m,z,r,y,holes,side,weathered){
  const rows=11,pitch=.229;
  const c=weathered?0x99968f:0x9c8478;
  const shift=side?.5:0;
  for(let j=0;j<rows;j++){
    const v=(j+.5+shift)*pitch;
    let u=-r-.231-.039*noise(j+z);
    const finish=r+.215+.048*noise(j+3*z);
    const lengths=[];
    for(const {x,w,b,h} of holes){
      if(v<b||v>b+h)continue;
      lengths.push([u,x-w/2-.03]);
      u=x+w/2+.03;
    }
    lengths.push([u,finish]);
    for(const [a,b] of lengths)log(m,a,b,z,y+v,.128+.007*noise(j+3*z),
      tint(c,1+.127*noise(j+.5*z)),j+z+3*a,true,8);
  }
  if(side){
    // Ends of the ridge wall are made from progressively shorter logs.
    for(let i=0;i<5;i++){
      const v=i*.215+.207,l=(r+.217)*(1-v/1.341);
      log(m,-l,l,z,y+rows*pitch+v,.12,tint(c,1+.086*noise(i)),z+i,true,7);
    }
  }
  for(const {x,w,b,h,open} of holes){
    if(b)window(m,x,z+.045,y+b,w,h,open);
    else door(m,x,z+.115,y,w,open);
  }
}
function cabin(m,base,second=false){
  const r=second?4.249:4.738,d=second?2.36:2.416;
  const y=base+.288,h=y+2.628;
  const pane=(x,w=1.261,open=true)=>({x,w,b:1.146,h:.817,open});
  const entry=(x,open)=>({x,w:1.008,b:0,h:2.049,open});
  const front=second?[pane(-2.081,1.06),pane(-.412,1.06),entry(2.794,1.27)]
                    :[entry(-3.19,.169),pane(.063,1.492),entry(3.239,.226)];
  m.rect(0,0,2*r+.629,2*d+.622,h+1.247);
  const length=(r+.47)*2;
  path(m,0,.155,length,2*d+1.006,base+.186,0x9f8d75,grit,.756);
  path(m,0,d+1.023,length,.73,base+.103,0xb2a58f,grit,.608);
  m.box(0,0,2*r+.18,2*d+.166,base+.173,y+.044,0x675342);
  if(m.near){
    // Darken the recesses behind open shutters without inventing rooms.
    m.box(0,-.184,2*r-.614,2*d-.83,y-.052,h+.067,0x15130f);
    for(const s of pair){
      m.frame(0,0,s===1?0:PI,()=>wall(m,d,r,y,s===1?front:[],false,second));
      m.frame(0,0,-s*PI/2,()=>wall(m,r,d,y,[pane(.046,1.018,false)],true,second));
      log(m,-length/2,length/2,s===1?d+.578:-d-.21,base+.217,.094,0xc6ac8f,s+1);
    }
    // Short chinking keys occur in alternating courses, on both sides of
    // the window and again alongside the tall door jambs.
    const keys=second?[-2.956,-1.236,.412,1.906,3.749]:[-4.051,-1.147,1.179,2.394];
    for(const x of keys)for(let i=0;i<5;i++){
      const t=y+.079+i*.457;
      upright(m,x,d+.117,t,.229,.083,.107,0x8f8172,x+i);
    }
    if(second){
      m.frame(1.215,0,PI/2,()=>{
        for(let j=0;j<11;j++)log(m,d-.317,d+.273,0,y+.228+j*.229,.128,0x92806e,j);
      });
    }
    const top=h+1.238;
    for(const s of pair){
      const plane=s*(r-.179);
      m.tri([plane,h-.14,-d],[plane,h-.14,d],[plane,top,0],dark);
    }
  }else{
    for(let i=0;i<4;i++)m.frame(0,0,i*PI/2,()=>{
      const x=(i%2?d:r)+.09,z=(i%2?r:d)+.094;
      m.face([-x,y,z],[x,y,z],[x,h,z],[-x,h,z],second?0xc3bcb3:0xc1a38f,cell,logs);
    });
    for(const {x,w,b,h} of front){
      m.box(x,d+.137,w,.053,y+b,y+b+h,dark);
      if(b)m.box(x,d+.511,w,.769,y+b+h-.079,y+b+h-.034,0xe5dcd1);
    }
    for(const s of pair){
      const x=s*r;
      m.tri([x,h-.081,-d],[x,h-.081,d],[x,h+1.319,0],0x8c7766,cell,logs);
    }
  }
  shingleRoof(m,r+.921,d+.783,h,1.263,second?58:1);
}

// Talus, low moss cushions and little islands between the round paving blocks.
function stone(m,x,z,y,w,d,h,k,c=shale,solid=false){
  const n=m.near?6:5;
  const ring=(scale,dy,nudge)=>seq(n).map(j=>{
    const a=j*TAU/n+k,r=scale+.137*noise(k+11*j);
    return [x+w*(r*sin(a)+nudge*noise(k)),y+dy+.113*h*noise(j+k*7),z+d*(r*cos(a)+nudge*noise(k+1))];
  });
  const base=ring(.833,-max(.658,h),0),middle=ring(1,.19*h,.037),cap=ring(.691,.845*h,.161);
  if(solid)m.rect(x,z,w*1.88,d*1.925,y+h);
  for(let i=0;i<n;i++){
    const j=(i+1)%n;
    const tone=tint(c,.967+.125*noise(i+k));
    if(m.near){
      m.face(base[i],base[j],middle[j],middle[i],tint(tone,.817),cell,grit);
      m.face(middle[i],middle[j],cap[j],cap[i],tone,cell,grit);
    }else m.face(base[i],base[j],cap[j],cap[i],tone);
    m.tri(cap[i],cap[j],[x,y+h,z],tint(tone,1.114),cell,grit);
  }
}
function crown(m,x,z,y,w,d,h,k,c,n=8){
  const rim=seq(n).map(i=>{
    const a=i*TAU/n+k,r=i%2?1.014+.116*noise(k+i):.601+.119*noise(k+i);
    return [x+w*r*sin(a),y+(.064+.189*noise(i+k*2))*h,z+d*r*cos(a)];
  });
  const top=[x+.21*w*noise(k),y+h,z+.196*d*noise(k+11)];
  const low=[x,y-.231*h,z];
  for(let j=0;j<n;j++){
    const a=rim[j],b=rim[(j+1)%n];
    if(m.near)m.tri(a,b,top,tint(c,1.153+.158*noise(k+j)),cell,grit);
    else m.tri(a,b,top,tint(c,1+.155*noise(k+j)));
    if(m.near)m.tri(b,a,low,tint(c,.63+.089*noise(k+3*j)));
  }
}
// The lowest limbs frame close views without hiding the centres of the walks.
// Asymmetrical, folded clusters keep their shape when seen from underneath.
function branch(m,a,b,k,c=0x547241){
  if(!m.near)return;
  const joint=rise(mix(a,b,.56),.162);
  m.beam(a,joint,.092,0x715942,5);
  m.beam(joint,b,.061,0x76624d,5);
  const dx=b[0]-a[0],dz=b[2]-a[2],len=hypot(dx,dz),u=dx/len,v=dz/len;
  for(let j=0;j<8;j++){
    const side=j%2?-1:1,t=.33+j*.089;
    const p=t<.56?mix(a,joint,t/.56):mix(joint,b,(t-.56)/.44);
    const width=side*(.744+.161*noise(k+j)-t*.323);
    const q=[p[0]+u*.412-v*width,p[1]+.233*noise(j*3+k),p[2]+v*.412+u*width];
    m.beam(p,q,.041,0x725638);
    for(let i=0;i<6;i++){
      const w=2.31*i+k+j,scale=.941+.215*noise(4*i+j),at=mix(p,q,.281+.149*i);
      const px=sin(w),pz=cos(w);
      const point=(r,h,d)=>[at[0]+(r*px-d*pz)*scale,at[1]+h*scale,at[2]+(r*pz+d*px)*scale];
      const tip=point(.322,.122*noise(w)-.039,.042),ridge=point(.154,.107,0);
      const shade=tint(c,1+.202*noise(w*k));
      m.face(at,point(.178,.041,-.123),tip,ridge,tint(shade,1.1));
      m.face(at,ridge,tip,point(.158,.028,.101),tint(shade,.844));
    }
  }
}
function sprig(m,x,z,y,s,k,c=needle){
  if(!m.near)return;
  m.beam([x,y-1.923,z],[x,y+.057,z],.042,tint(c,.576));
  for(let j=0;j<6;j++){
    const a=j*PI/3+k,f=s*(.54+.239*noise(k+j));
    const u=sin(a),v=cos(a);
    const base=[x,y-.263,z],tip=[x+u*f,y+.74*s+.319*s*noise(k+j),z+v*f];
    const leaf=t=>[x+.65*u*f-.197*v*s*t,y+.56*s,z+.65*v*f+.197*u*s*t];
    m.face(base,leaf(1),tip,leaf(-1),tint(c,1+.175*noise(j+1+k)));
  }
}
function bush(m,x,z,y,s,k,c=needle){
  if(!m.near)return;
  m.beam([x,y-1.841,z],[x,y+.176*s,z],.109*s,cork);
  crown(m,x,z,y+.08*s,s,.813*s,.739*s,k,c,8);
  for(let i=0;i<2;i++){
    const a=i*2.873+k;
    crown(m,x+.507*s*sin(a),z+.601*s*cos(a),y+.167*s,s*.612,s*.614,s*.561,k+i+8,tint(c,1.183),6);
  }
}
function trunk(m,x,z,y,h,r,k,pale=false){
  const n=m.near?6:4,c=pale?0xe2dfd2:0x746251;
  const root=[x,y-1.907,z],a=[x+.158*noise(k),y+h*.691,z+.187*noise(k+9)];
  const segments=m.near?(pale?3:1):1;
  if(!m.near){m.beam(root,a,2*r,c);return;}
  for(let t=0;t<segments;t++){
    const p=t/segments,q=(t+1)/segments;
    const at=(i,b)=>{
      const [u,v,w]=mix(root,a,b),s=(1.303-.725*b)*r;
      return [u+s*sin(i*TAU/n),v,w+s*cos(i*TAU/n)];
    };
    for(let i=0;i<n;i++){
      const u=at(i,p),v=at(i+1,p),a=at(i,q),b=at(i+1,q);
      if(pale)m.face(u,v,b,a,tint(c,1+.075*noise(k+i)),cell,birch);
      else m.face(a,u,v,b,tint(c,1+.14*noise(k+i)),cell,grain(i+t+k));
    }
  }
}
function fir(m,x,z,y,h,k,detailed=false){
  const r=max(.102,.014*h),w=h*(.142+.031*noise(1+k));
  trunk(m,x,z,y,h,r,k);
  m.rect(x,z,2*r,2*r,y+h*.728);
  const n=m.near?(detailed?5:4):2;
  const c=tint(k%3===1?needle:pine,1+.18*noise(k));
  for(let i=0;i<n;i++){
    const u=i/n,dx=x+.15*u*noise(k),dz=z+.167*u*noise(k+9);
    const v=y+h*(.293+u*.707),d=w*(1-.61*u);
    const height=min(y+h-v,h*(.717/n+.147));
    crown(m,dx,dz,v,d,d,height,k+i*2.405,tint(c,.84+.37*u),m.near?(detailed?12:8):6);
    if(!m.near||!detailed||i===n-1)continue;
    for(let j=0;j<2;j++){
      const a=k+i*2.217+j*PI,tx=dx+.671*d*sin(a),tz=dz+.671*d*cos(a);
      crown(m,tx,tz,v-.04*h,.469*d,.429*d,.693*height,a,tint(c,1.099+.14*noise(a)),6);
      m.beam([dx,v+.071*h,dz],[tx,v-.012*h,tz],r*.394,cork);
    }
  }
}
function birchTree(m,x,z,y,h,k,c=0x77954b){
  const r=max(.092,.012*h);
  trunk(m,x,z,y,h,r,k,true);
  m.rect(x,z,2*r,2*r,y+h*.719);
  if(!m.near){
    // One closed crown replaces the open spray of individual branches.
    // Its lower tip is inside the pale trunk, even in the distant mesh.
    const rim=seq(6).map(j=>{
      const a=j*PI/3+k,r=h*(.176+.03*noise(k+j));
      return [x+r*cos(a),y+h*(.683+.077*noise(2*k+j)),z+r*sin(a)];
    });
    for(let i=0;i<6;i++){
      const a=rim[i],b=rim[(i+1)%6];
      m.tri(b,a,[x+.042*h*noise(k),y+h,z],tint(c,1+.136*noise(i+k)));
      m.tri(a,b,[x,y+.39*h,z],tint(c,.792+.129*noise(i-k)));
    }
    return;
  }
  for(let j=0;j<5;j++){
    const a=j*2.4+k,t=j/4,radius=(.144-.119*t)*h;
    const p=[x,y+h*(.291+.317*t),z],u=x+radius*sin(a),v=z+radius*cos(a),top=y+h*(.477+t*.4);
    const q=[u,top,v],s=h*(.113+.019*noise(k+j));
    const col=tint(c,1+.164*noise(k+9*j));
    m.beam(p,q,r*(1.064-.56*t),j%2?0xaea999:0x8f897a);
    crown(m,u,v,top,s,s,1.179*s,a,col,8);
    if(j%2===0){
      const [u1,h1,v1]=mix(p,q,.75);
      crown(m,u1,v1,h1,s*.951,s*.82,s*.89,k+j,tint(col,.9),6);
    }
  }
}
function nearPath(m,x,z,r){
  return m.treads.some(id=>{
    const p=m.obstacles[id],u=[p[2],p[4],p[6],p[8]],v=[p[3],p[5],p[7],p[9]];
    return x>=min(...u)-r&&x<=max(...u)+r&&z>=min(...v)-r&&z<=max(...v)+r;
  });
}
function grove(m,layout,k){
  for(const [i,[x,z,y,h,species]] of layout.entries()){
    const key=k+i;
    if(!m.near&&key%2&&species!==3)continue;
    if(species===1||species===2)birchTree(m,x,z,y,h,key,species===1?0x7d994f:0xb98062);
    else fir(m,x,z,y,h,key,species===3);
    if(m.near&&i%3===2&&!nearPath(m,x+.44,z-.41,h*.124))bush(m,x+.44,z-.41,y-.238,h*.109,key);
  }
}
function protectedTree(m,x,z,y){
  // The glass is represented by its edge highlights, leaving the actual
  // trunk visible. The rolled cover is gathered below an octagonal hood.
  m.frame(x,z,.19,()=>{
    const n=m.near?8:5,r=.612;
    const stem=(t,p)=>[p*sin(t*TAU/n),y,p*cos(t*TAU/n)];
    trunk(m,0,0,y,5.15,.193,52);
    m.rect(0,0,1.219,1.219,y+4.313);
    m.ring(0,0,r+.08,r+.08,y-.17,r+.073,r+.073,y+.098,0x83836f,n);
    m.ring(0,0,r,r,y+2.14,r,r,y+3.864,0x4b4d34,n);
    m.ring(0,0,r+.06,r+.06,y+3.802,.41,.41,y+4.202,0x454842,n);
    if(!m.near)return;
    m.disc(0,0,.414,y+4.122,y+4.306,0x363b37,n);
    m.disc(0,0,.651,y+2.114,y+2.243,0x4a4f3b,n);
    for(let i=0;i<n;i++){
      const p=stem(i,r),a=stem(i,.621),b=stem(i+1,.621);
      m.beam(rise(p,.016),rise(p,2.129),.054,0xbfc0b6);
      const q=mix(p,b,.143);
      m.face(rise(q,.086),rise(p,.086),rise(p,2.22),rise(q,2.22),0x90b6ad);
      for(let j=0;j<3;j++){
        const u=2.32+j*.193;
        m.tri(rise(a,u+.105*noise(i)),rise(b,u+.083*noise(i+1)),rise(stem(i+.5,.661),u-.121),0x626347);
      }
    }
    stone(m,.864,.791,y,.243,.189,.355,13);
    m.box(.849,.803,.293,.228,y+.184,y+.574,0x9a9078);
  });
}

function sobaek(m){
  // Bends taken from the waterway centre line. The shallow riffles pitch
  // downhill toward negative X and widen below the large outcrops.
  const bends=[[-38.424,-2.118,56.788],[-32.2,-1.93,52.711],[-29.87,-1.84,51.2],[-21.16,-1.658,49.64],
    [-8.12,-1.337,48.5],[7.59,-1.046,49.94],[20.22,-.716,50.46],[30.63,-.231,51.33],[37.47,.215,51.91]];
  for(let j=1;j<bends.length;j++){
    const a=bends[j-1],b=bends[j],segment=j-1;
    const n=m.near?Math.ceil((b[0]-a[0])/2.251):1;
    for(let i=0;i<n;i++){
      const pt=(t,v,h=0)=>{
        const [x,y,z]=mix(a,b,t/n);
        return [x,y+h,z+v];
      };
      const tag=i+13*segment;
      for(const s of pair){
        m.face(pt(i,0),pt(i+1,0),pt(i+1,s*3.1),pt(i,s*3.1),0x88aa98,cell,ripples);
        m.face(pt(i,s*2.48,-.279),pt(i+1,s*2.48,-.279),pt(i+1,s*5,.932),pt(i,s*5,.932),0x7f8155,cell,grit);
        if(!m.near&&segment%2===0)continue;
        const [x,y,z]=pt(i+.31,s*(2.564+.72*noise(tag+s)));
        stone(m,x,z,y-.21,1.172+.403*noise(i-segment*s),.893+.232*noise(i+tag),.772+.494*noise(segment+3*i+s),tag+s,tag%3===1?0x878071:0x716f61);
        if(!m.near)continue;
        if(tag%3===0)bush(m,x+.13,z+s*.091,y+.069,.814,tag,0x81934c);
        else sprig(m,x-.177,z+s*.523,y+.112,.745,tag);
      }
      if(!m.near)continue;
      if(tag%2===1){
        const [x,y,z]=pt(i+.774,1.634*noise(tag));
        stone(m,x,z,y-.246,.352,.449,.386,tag,0x847869);
      }
      const u=noise(tag-1);
      m.face(pt(i+.153,u+.984,.039),pt(i+.517,u+.337,.027),
        pt(i+.643,u+.366,.058),pt(i+.192,u+1.21,.064),0xe5eee0,cell,ripples);
    }
  }
}
function streamPath(m){
  const pathTint=0xb4a487;
  m.frame(-6.184,16.66,PI/2,()=>{
    path(m,2.7,0,5.4,3.02,.04,pathTint);
    stairs(m,5.4,0,3.48,3.02,.04,-.981,6);
    path(m,12.355,0,6.95,3.02,-.981,pathTint);
  });
  path(m,-1.847,33.99,11.694,3,-.981,pathTint);
  stairs(m,4,33.99,4.172,3,-.981,.119,7);
  path(m,12.026,33.99,7.708,3,.119,pathTint);
  path(m,12.498,38.32,3.482,5.66,.119,pathTint);
  path(m,12.498,43.307,8.913,4.314,.119,0xaea896);
  for(let i=0;i<6;i++){
    const x=8.75+i*1.511;
    stone(m,x,46.587,.032,.927,.688,.373+.205*noise(i),i,0x8a8472,true);
  }
  if(m.near){
    for(const s of pair)for(const [x,z,h] of [[-6.184,19.388,.04],[-6.184,29,-.981],[12.498,38.465,.119]]){
      const u=x+1.58*s,d=z<22?5.4:z>36?5.39:6.725;
      edge(m,u,z,.167,d,h,0x917a60);
    }
    for(let i=0;i<10;i++){
      const v=i*2.117+21;
      if(v>31&&v<37)continue;
      const x=-6.184+(i%2?1:-1)*(3.268+.38*noise(i));
      stone(m,x,v,v<25?-.196:-1.238,.911,.823,.709,i+38,0x756c5e);
      bush(m,x,v+.051,v<25?.152:-.832,.836,i+1);
    }
    // A trunk left on the gravel shelf, away from the opening to the water.
    const a=[-7.83,-1.97,44.725],b=[1.83,-.888,41.576];
    m.beam(a,b,.358,wood,7);
    for(let i=1;i<6;i++){
      const p=mix(a,b,i/6);
      m.beam(p,[p[0]+.443,p[1]+.448,p[2]+noise(i)],.113,cork,5);
    }
    between(m,a,b,w=>m.rect(w/2,0,w,.368,-.729));
  }
}
function campPath(m){
  const c=0xccc9c6;
  path(m,-33.118,14.96,5.844,3.238,-2.464,0xafa99e);
  stairs(m,-30.196,14.96,9.066,3.238,-2.464,.04,15);
  path(m,-15.415,14.96,11.43,3.238,.04,c,paving);
  path(m,.4,6.105,20.2,21.11,.04,c,paving);
  path(m,15.261,14.99,9.522,3.328,.04,c,paving);
  stairs(m,20.022,14.99,7.196,3.328,.04,1.732,10);
  path(m,30.724,14.99,7.012,3.328,1.732,c,paving);
  // Leave a slight level difference at each oblique junction. The two
  // approaches meet inside the court instead of leaving a sliver of grass.
  m.frame(34.23,14.99,Math.atan2(5.69,13.24),()=>{
    path(m,1.104,0,3.715,3.328,1.83,c,paving);
    stairs(m,2.9615,0,6.616,3.328,1.83,3.306,9);
    path(m,10.761,0,2.367,3.328,3.306,c,paving);
  });
  path(m,53.72,18.526,20.36,17.048,3.452,c,paving);
  if(m.near){
    for(const s of pair){
      edge(m,-15.428,14.96+s*1.567,11.32,.126,.04);
      edge(m,15.261,14.99+s*1.612,9.5,.121,.04);
      edge(m,30.66,14.99+s*1.619,6.707,.122,1.732);
      if(s<0)edge(m,.414,-4.349,19.954,.145,.04);
      edge(m,s===1?10.42:-9.615,4.406,.134,17.46,.04);
      edge(m,53.72,18.526+s*8.449,20.305,.14,3.452);
      for(const [x,z,y] of [[-12,11.9,.04],[18.458,11.8,.04],[31.449,11.726,1.732],[42.334,22.431,2.899]]){
        const v=z+(s>0?6.42:0);
        stone(m,x,v,y-.197,1.401,1.131,.761,x+s);
        bush(m,x+(x>40?-.193:.72),v,y+.06,1.178,x+s+2);
      }
    }
    edge(m,63.799,18.549,.156,16.81,3.452);
    // A fine diagonal seam between the side walk and the apron.
    const u=[8.153,.069,5.76],v=[.628,.069,16.62];
    m.beam(u,v,.043,0x88857d);
  }
}
function campForest(m){
  // A moss island splits the main clearing. Leave a clear view from
  // immediately inside the gate and a full camera arm behind the walker.
  stone(m,4.669,8.226,.046,1.417,.954,.194,1.239,0x849040);
  fir(m,5.038,8.162,.107,10.776,113,true);
  fir(m,3.977,8.004,.102,10.033,48);
  birchTree(m,4.419,8.469,.131,8.957,67);
  branch(m,[-8.651,4.382,4.602],[-5.036,4.185,4.057],12,0x436940);
  branch(m,[5.058,4.105,8.164],[3.16,3.478,6.413],28,0x67864d);
  grove(m,[[-8.296,-2.361,.013,11.62,3],[-7.261,-.921,.016,8.69,1],
    [-8.652,4.641,-.17,12.038],[-13.186,1.462,-.19,14.724,3],
    [-9.061,-6.443,-.03,15.2],[-6.148,-7.943,-.115,13.839,3],
    [-10.67,-.633,-.12,10.938],[-10.822,-4.313,-.185,16.764,1],[-4.227,-10.727,.057,10.48,1],[-1.03,-9.523,.036,8.792,2],
    [2.537,-6.865,.03,12.661,3],[5.646,-9.857,.16,17.457],
    [7.188,-6.694,-.055,13.693],[8.632,-.823,.034,9.481,1],
    [11.281,-2.469,-.145,15.704],[12.725,-5.811,-.065,16.871,1],[10.842,2.582,-.156,14.686,3],[14.089,4.072,-.056,10.278],
    [10.978,7.398,-.16,11.45,3],[11.678,11.093,-.21,13.771],
    [-11.37,9.554,-.19,12.224,3],[-15.66,10.336,-.311,11.28],
    [-18.265,9.746,-.521,10.98,1],[16.229,10.177,-.098,16.557,3],
    [20.968,7.654,-.046,12.841],[21.018,10.768,-.274,9.467,1]],33);
  grove(m,[[-26.196,10.472,-1.483,14.789,3],[-30.197,11.584,-2.446,12.685],
    [-33.365,19.014,-2.551,17.424],[-27.042,20.19,-1.986,11.477],
    [-21.181,20.22,-.476,14.221,1],[-16.501,18.961,-.141,12.217,3],
    [-12.284,21.629,-.152,10.212],[-8.635,20.29,-.198,8.663,1],
    [-2.178,22.335,-.389,11.334,3],[3.264,19.019,-.177,14.954],
    [6.622,18.88,-.06,11.232,1],[10.65,19.635,-.247,14.224,3],
    [14.869,19.484,-.233,12.35],[18.993,21.625,-.11,16.617,1],
    [22.452,18.851,.161,13.317],[26.54,20.992,.846,12.269,3]],11);
  grove(m,[[27.992,10.809,1.325,15.163,3],[32.827,8.561,1.466,17.081],
    [35.632,11.185,1.786,12.031,1],[39.824,12.668,2.161,11.854],
    [30.519,18.796,1.491,12.987],[33.109,20.364,1.462,11.68,1],
    [35.493,22.11,1.755,14.187,3],[39.681,24.573,2.627,10.564],
    [43.892,25.157,3.452,12.778,1],[46.224,12.287,3.441,13.476,3],
    [51.095,9.352,3.45,17.536],[55.712,9.116,3.271,14.777,1],
    [59.788,10.67,3.47,13.348],[61.725,14.104,3.403,14.44,3],
    [64.216,19.817,3.437,16.114],[61.908,24.694,3.452,14.302],
    [56.632,28.871,3.216,12.138,1],[54.139,26.535,3.479,15.542,3],
    [50.265,27.601,3.36,12.41],[47.965,26.703,3.405,11.215]],82);
  grove(m,[[-11.626,26.624,-.836,12.824,1],[-9.27,30.261,-1.038,13.387],
    [-2.023,28.549,-.989,14.16,3],[2.124,28.901,-.983,16.215],
    [6.273,25.896,-.56,13.271,1],[10.248,28.421,-.215,14.678],
    [16.819,25.761,-.132,15.046],[17.787,31.233,-.411,15.87,1],
    [-3.32,38.379,-1.006,15.826],[-.217,37.755,-1.004,11.464,3],
    [5.026,39.424,-.768,13.458],[7.348,43.581,-.638,11.576,1],
    [8.814,37.256,-.257,15.474],[15.918,38.835,-.112,13.625,1],
    [18.288,43.359,-.068,15.919],[20.737,38.695,-.164,12.075],
    [24.868,42.232,.118,16.329,1]],124);
  if(m.near)for(const s of pair)for(let j=0;j<11;j++){
    const x=s*((s>0?12.671:11.804)+.397*noise(j-3)),z=-8.15+1.677*j;
    bush(m,x,z,-.175,1.221+.186*noise(j),j,0x4e6539);
    if(j%2===1)sprig(m,x-s*.672,z+.566,-.107,.824,j*5);
  }
  for(let i=0;i<17;i++){
    if(!m.near&&i%2)continue;
    const x=-30+i*4.29,z=55.992+1.16*noise(i),y=-1.034+.053*x;
    const k=i+221,h=13.511+3.193*noise(k);
    if(i%4===3)birchTree(m,x,z,y,h,k);
    else fir(m,x,z,y,h,k,i===8);
  }
}
export function paektuCabins(m){
  campPath(m);
  streamPath(m);
  sobaek(m);
  cabin(m,.04);
  m.frame(56.64,18.014,85.732*DEG,()=>cabin(m,3.452,true));
  protectedTree(m,-13.279,18.875,.009);
  sign(m,-10.839,12.277,-.028,53,campName);
  for(const [x,z,y] of [[-18.03,17.224,-.076],[9.961,11.573,.04],[32.249,17.479,1.659],[44.825,15.114,3.452]])lamp(m,x,z,y);
  campForest(m);
}

// Cast group on the low granite shelf. Pose and spacing follow front and
// three-quarter photographs. Hands, clothing folds and the rear surfaces
// are hand-modelled, with no attempt at identifying a sitter.
const bronze=0x746f61,verdigris=0x506059,aged=0x494b43,polished=0x958a71;
const shelf=.308,groupX=8.841,groupZ=59.72,groupAngle=-48.01*DEG;
function castOval(m,x,y,z,w,h,d,c,n=8){
  const rows=profile(m,c,[[y-.695*h,x,z,.713*w,.713*d],[y,x,z,w,d],[y+.695*h,x,z,.713*w,.713*d]],n);
  for(let i=0;i<n;i++){
    const j=(i+1)%n;
    m.tri([x,y-h,z],rows[0][i],rows[0][j],c);
    m.tri([x,y+h,z],rows[2][j],rows[2][i],c);
  }
}
function strap(m,points,width,c=aged){
  for(let i=1;i<points.length;i++)m.beam(points[i-1],points[i],width,c);
}
function boot(m,x,z,y,tilt){
  m.frame(x,z,tilt,()=>{
    if(m.near){
      const q=[[y,0,.05,.102,.185],[y+.048,0,.05,.108,.185],[y+.108,.003,.064,.094,.167],
        [y+.164,0,-.014,.084,.098],[y+.234,.003,-.018,.089,.094]];
      profile(m,(i)=>i===1?aged:bronze,q,9);
    }else m.box(0,.047,.173,.309,y,y+.151,bronze);
  });
}
function standingLegs(m,skirt){
  for(const s of pair){
    const x=s*(skirt?.144:.159),z=s*(skirt?.084:.061);
    boot(m,x,z,.003,-s*.241);
    if(!m.near){
      m.beam([x,.08,z],[s*.117,1.134,0],.17,aged);
      continue;
    }
    const shin=[[.121,x,z-.022,.082,.093],[.18,x,z-.016,.099,.094],[.296,x,z,.092,.088],
      [.474,.964*x,z*.637,.116,.109],[.558,.931*x,z*.53,.099,.101]];
    profile(m,(j)=>j===2||j===5?aged:bronze,[...shin,[.604,x*.921,z*.42,.105,.112],[.645,.9*x,z*.39,.097,.099]],9);
    if(skirt)profile(m,bronze,[[.58,x*.932,z*.46,.094,.104],[.797,x*.864,z*.3,.111,.132]],8);
    else{
      const crease=([a,b,v],t)=>[a+.009*sin(t*3.3),b+.014*sin(t+s),v];
      profile(m,(j)=>j===1||j===3?aged:bronze,[[.568,.937*x,z*.572,.109,.105,crease],
        [.637,.903*x,z*.57,.112,.114,crease],[.687,.875*x,z*.57,.116,.125],
        [.738,.896*x,z*.622,.128,.132,crease],[.903,.757*x,z*.294,.15,.152],
        [1.123,.712*x,0,.151,.156]],10);
    }
  }
  if(skirt){
    const folds=([x,y,z],a)=>{
      const pleat=.035*sin(a*12);
      return [x+sin(a)*pleat,y+.029*sin(a*3),z+cos(a)*pleat];
    };
    const rings=m.near?[[.583,0,.007,.302,.23,folds],[.756,0,0,.279,.221,folds],[1.134,0,0,.246,.176]]
      :[[.58,0,.008,.304,.236],[1.133,0,0,.253,.172]];
    profile(m,bronze,rings,m.near?32:6);
  }
}
function sleeve(m,a,b,c){
  if(!m.near){
    strap(m,[a,b,c],.146,bronze);
    return;
  }
  const at=(u,v,f,d)=>[...mix(u,v,f),d];
  sweep(m,bronze,[[...a,.088],at(a,b,.194,.116),at(a,b,.689,.099),at(a,b,.827,.115),
    [...b,.092],at(b,c,.139,.108),at(b,c,.283,.087),at(b,c,.408,.094),
    at(b,c,.863,.075),[...c,.079]],8);
  m.beam(mix(b,c,.893),mix(b,c,1.042),.169,aged,8);
}
function hand(m,a,b,flat=false){
  if(!m.near){m.beam(a,b,.083,bronze);return;}
  const u=mix(a,b,.475),v=mix(a,b,.81);
  sweep(m,bronze,[[...a,.049],[...u,.059,flat?.035:.054],
    [...v,.054,flat?.025:.046],[...b,.037,flat?.023:.034]],7);
  m.beam([u[0]-.029,u[1]+.016,u[2]],[v[0]-.061,v[1]+.039,v[2]+.041],.041,polished,5);
}
function longArm(m,stock,muzzle,loop=false){
  if(!m.near){m.beam(stock,muzzle,.046,aged);return;}
  const f=t=>mix(stock,muzzle,t);
  m.beam(stock,f(.172),.084,aged);
  m.beam(f(.161),f(.55),.058,bronze);
  m.beam(f(.537),muzzle,.044,aged,5);
  for(const t of [.256,.592,.774,.924])m.beam(f(t),f(t+.037),.062,verdigris);
  const a=f(.162),b=f(.614);
  if(loop)strap(m,[a,[a[0]+.119,a[1]-.169,a[2]+.053],[b[0]+.083,b[1]-.026,b[2]+.042],b],.029,aged);
}
function coat(m,base,lean,forward,female=false,ammo=false){
  const w=female?.931:1;
  const point=(x,y,z)=>[w*x+lean*y,base+y,z+forward*y];
  const section=(v,x,z,warp)=>[base+v,lean*v,forward*v,x*w,z,warp];
  const flap=([x,y,z],t)=>[x,y+.025*sin(3*t+.53),z+.009*cos(4*t)];
  if(!m.near){
    profile(m,bronze,[section(-.243,.253,.181),section(.495,.268,.152),section(.63,.097,.082)],6);
    return point;
  }
  profile(m,bronze,[section(-.255,.267,.191,flap),section(-.172,.254,.185,flap),
    section(.011,.199,.146),section(.087,.221,.158,flap),section(.19,.218,.157),
    section(.329,.267,.177),section(.496,.268,.151),section(.573,.203,.116),section(.615,.119,.104)],14);
  profile(m,aged,[section(-.018,.212,.157),section(.049,.216,.153)],12);
  // Inclined seams, collar points, square breast pockets and buckled belt.
  const buckle=point(-.005,.013,.16);
  const plate=(u,v,a,b,col)=>{
    m.face(point(u,v,a),point(u+b,v,a),point(u+b,v+.054,a+.003),point(u,v+.054,a+.003),col);
  };
  m.box(buckle[0],buckle[2],.121,.031,buckle[1]-.035,buckle[1]+.035,polished);
  for(const s of pair){
    const a=.087*s,b=.18*s;
    const neck=point(.107*s,.598,.083);
    m.face(point(.006*s,.547,.144),point(.091*s,.455,.184),point(.157*s,.537,.142),neck,polished);
    m.face(point(a,.245,.198),point(b,.245,.159),point(b,.362,.164),point(a,.375,.194),bronze);
    m.tri(point(a,.375,.201),point(b,.363,.173),point(.135*s,.301,.208),tint(bronze,1.185));
    m.tri(point(.117*s,.064,.126),point(.169*s,.122,.131),point(.067*s,.163,.172),aged);
    if(!female)plate(.132*s-.04,-.141,.174,.107,tint(bronze,1.16));
  }
  for(let j=0;j<4;j++){
    const p=point(0,.137+.103*j,j===0?.163:.176);
    m.box(p[0],p[2],.039,.031,p[1]-.017,p[1]+.017,polished);
  }
  const cross=[point(-.233,-.102,.143),point(-.081,.106,.174),point(.074,.297,.204),
    point(.193,.499,.164),point(.191,.589,.074),point(.144,.521,-.137),point(-.102,.126,-.178),point(-.203,-.088,-.139)];
  strap(m,cross,.065,aged);
  if(ammo)for(let i=0;i<6;i++){
    const p=mix(cross[1],cross[3],.091+i*.15);
    m.beam([p[0]-.042,p[1]+.028,p[2]+.045],[p[0]+.045,p[1]-.032,p[2]+.043],.039,polished);
  }
  return point;
}
function faceCast(m,x,z,y,turn,bare=false){
  m.frame(x,z,turn,()=>{
    const section=(v,dx,dz,off=0,form)=>[y+v,0,off,dx,dz,form];
    const n=m.near?12:6;
    const cheeks=([a,b,v],t)=>[a,b,v+cos(t)*(.016*cos(3*t)-.012*cos(5*t))];
    if(m.near){
      profile(m,aged,[section(-.076,.091,.098),section(.103,.084,.086,-.029)],8);
      profile(m,(j)=>j===1?aged:j===5?tint(bronze,1.18):bronze,
        [section(.031,.053,.073,.037),section(.074,.094,.103,.03),
          section(.111,.112,.124,.013,cheeks),section(.168,.128,.128,0,cheeks),
          section(.211,.118,.127,.001),section(.246,.12,.141,.004),section(.294,.128,.131,-.009),
          section(.338,.082,.103,-.016)],n);
      for(const s of pair){
        // Outlined brow and the bridge and wings of the nose.
        m.beam([.024*s,y+.214,.137],[.093*s,y+.202,.098],.031,aged);
        m.tri([.022*s,y+.188,.133],[.111*s,y+.166,.077],[.073*s,y+.134,.129],tint(bronze,1.13));
        m.tri([0,y+.222,.132],[0,y+.152,.187],[.038*s,y+.145,.128],polished);
        m.tri([0,y+.152,.187],[.038*s,y+.145,.125],[0,y+.13,.131],aged);
        m.beam([s*.121,y+.126,-.024],[s*.131,y+.193,-.018],.049,bronze,5);
      }
      m.beam([-.041,y+.106,.149],[.041,y+.106,.149],.032,aged);
      m.tri([-.039,y+.151,.141],[.039,y+.151,.141],[0,y+.182,.172],polished);
    }else profile(m,bronze,[section(-.061,.101,.084),section(.141,.151,.151),section(.32,.116,.123)],n);
    if(bare){
      castOval(m,0,y+.292,-.032,.145,.095,.154,aged,n);
      if(m.near)for(let j=-1;j<3;j++){
        const u=j*.044;
        strap(m,[[u-.054,y+.297,.114],[u-.024,y+.356,.078],[u+.014,y+.387,-.013],[u+.042,y+.316,-.146]],.031,bronze);
      }
      return;
    }
    if(!m.near){
      m.disc(0,0,.165,y+.273,y+.402,bronze,6);
      return;
    }
    profile(m,aged,[section(.262,.14,.15),section(.305,.142,.151)],12);
    const fold=([a,b,v],t)=>[a-.031,b+.017*sin(2*t),v];
    const cap=profile(m,tint(bronze,1.12),[section(.301,.146,.155),section(.349,.163,.165,.027,fold),
      section(.391,.131,.142,.018,fold)],12);
    const brim=[];
    for(let i=0;i<12;i++){
      const a=cap[2][i],b=cap[2][(i+1)%12];
      m.tri([-.026,y+.418,.035],b,a,bronze);
      if(i<7){
        const t=(i-3)*PI/6,u=.132*sin(t);
        brim.push([[u,y+.302,.045+.085*cos(t)],[u*1.037,y+.275,.091+.126*cos(t)]]);
      }
    }
    for(let j=1;j<brim.length;j++){
      const [a,b]=brim[j-1],[p,q]=brim[j];
      m.face(a,p,q,b,polished);
      m.face(b,q,rise(q,-.03),rise(b,-.03),aged);
    }
  });
}

function bedroll(m,x,z,y,fallen=false){
  if(!m.near){
    m.box(x,z,.363,.255,y,y+.472,aged);
    return;
  }
  const ring=(h,w,d)=>[y+h,x,z,w,d];
  profile(m,(j)=>j%3===0?aged:bronze,[ring(.012,.183,.131),ring(.097,.221,.159),
    ring(.222,.223,.149),ring(.264,.21,.139),ring(.31,.222,.15),ring(.438,.211,.14),
    ring(.479,.197,.145),ring(.531,.216,.13),ring(.583,.147,.092)],10);
  castOval(m,x,y+.562,z,.169,.062,.112,aged);
  for(const s of pair){
    const v=z+.014*s;
    strap(m,[[x+s*.151,y+.036,v+.118],[x+s*.119,y+.316,v+.145],
      [x+s*.086,y+.593,v+.096],[x+s*.094,y+.587,v-.121],[x+s*.11,y+.124,v-.127]],.038,aged);
  }
  if(fallen)longArm(m,[x-.367,y+.139,z-.109],[x+.573,y+.74,z-.132]);
}
function leftGuard(m){
  standingLegs(m,false);
  const at=coat(m,1.18,.019,.084);
  faceCast(m,.014,.053,1.777,.128);
  const a=at(-.081,.071,.352),b=at(.021,.17,.365);
  sleeve(m,at(-.231,.469,0),at(-.263,.123,.103),a);
  sleeve(m,at(.232,.464,0),at(.293,.154,.105),b);
  hand(m,a,at(.018,.136,.399));
  hand(m,b,at(-.064,.178,.396));
  if(!m.near)return;
  for(const s of pair)strap(m,[at(.126*s,.573,.104),at(.052*s,.363,.21),at(.059*s,.191,.373)],.033,aged);
  m.disc(-.034,.413,.062,1.144,1.354,aged,7);
  strap(m,[[-.066,1.23,.397],[-.097,.973,.338],[-.067,.805,.308],[.013,.846,.319],[.024,1.26,.392]],.029,bronze);
  bedroll(m,-.013,-.19,1.107);
}
function tallGuard(m){
  standingLegs(m,false);
  const at=coat(m,1.181,-.031,-.014,false,true);
  faceCast(m,-.018,.011,1.778,.119);
  const a=at(-.559,.424,.138),b=at(.284,-.108,.097);
  sleeve(m,at(-.221,.46,.017),at(-.403,.296,.06),a);
  hand(m,a,at(-.651,.448,.206));
  sleeve(m,at(.23,.443,.012),at(.311,.163,.044),b);
  hand(m,b,at(.276,-.269,.149));
  longArm(m,[-.149,.879,-.231],[.436,2.286,-.18]);
}
function frontGuard(m){
  // Weight on the right knee, both hands cupped in front.
  boot(m,.222,.233,.008,-.222);
  const hip=[-.039,.614,-.126],knee=[.194,.518,.339],lower=[-.333,.141,.249];
  if(m.near){
    boot(m,-.234,-.338,.006,2.873);
    sweep(m,bronze,[[.218,.141,.232,.096],[.239,.318,.28,.113],[.216,.476,.354,.105],
      [...knee,.144],[.142,.553,.208,.16],[.078,.59,.026,.163],[...hip,.14]],10);
    sweep(m,bronze,[[-.228,.132,-.282,.096],[-.258,.144,-.006,.112],
      [...lower,.117],[-.301,.247,.167,.162],[-.253,.322,.13,.148],[-.212,.47,.021,.167],
      [-.167,.607,-.116,.176]],10);
    castOval(m,-.319,.14,.213,.141,.137,.149,bronze);
    castOval(m,.19,.532,.327,.159,.136,.148,bronze);
    m.beam([-.309,.221,.333],[-.142,.513,.109],.041,aged);
    strap(m,[[.111,.182,.27],[.086,.32,.26],[.128,.439,.299]],.039,aged);
  }else{
    strap(m,[hip,knee,[.23,.141,.219]],.216,bronze);
    strap(m,[hip,lower,[-.238,.136,-.227]],.224,bronze);
  }
  const at=coat(m,.698,-.019,.219,false,true);
  faceCast(m,-.028,.183,1.291,.288,true);
  for(const s of pair){
    const wrist=[s*.103,.625,.491];
    sleeve(m,at(.243*s,.479,0),[s*.253,.836,.224],wrist);
    hand(m,wrist,[s*.031,.633,.659],true);
    if(m.near)m.beam([s*.09,.619,.559],[s*.042,.641,.678],.047,polished,5);
  }
}
function lookout(m){
  standingLegs(m,true);
  const at=coat(m,1.169,.113,.017,true,true);
  faceCast(m,.078,.019,1.764,-.388);
  const a=[-.467,1.089,.164],b=[.463,1.851,.21];
  sleeve(m,at(-.228,.481,.008),[-.332,1.344,.09],a);
  sleeve(m,at(.217,.454,.018),[.582,1.588,.093],b);
  hand(m,a,[-.643,1.002,.212],true);
  hand(m,b,[.357,2.011,.218],true);
  longArm(m,[-.362,.91,.189],[.328,2.06,.19]);
  if(m.near){
    for(const s of pair){
      const p=at(.067*s,.646,-.078);
      strap(m,[p,at(.129*s,.532,-.157),at(.177*s,.412,-.135)],.077,aged);
    }
    strap(m,[[.405,1.86,.24],[.386,1.933,.242],[.331,1.971,.229]],.033,bronze);
    strap(m,[[-.28,1.063,.17],[-.191,1.038,.209],[.018,1.317,.241],[.206,1.725,.203]],.039,aged);
  }
}
function byWater(m){
  boot(m,.244,.09,.008,-1.017);
  const n=m.near?28:8;
  const rows=[[.018,-.029,-.021,.44,.283],[.082,-.047,-.039,.438,.26],
    [.21,-.021,-.053,.413,.241],[.401,-.072,-.044,.297,.201],[.483,-.078,-.021,.252,.199]];
  // The folds rise up over the bent leg instead of ending in a level skirt.
  const cloth=rows.map(([y,x,z,a,b],j)=>seq(n).map(i=>{
    const v=i*TAU/n,t=sin(v),pleat=.024*sin(v*9-.24*j);
    const lift=max(0,t)**2*(j===0?.167:j===1?.194:j===2?.266:j===3?.213:.116);
    return [x+t*(a+pleat)+lift*.32,y+lift,z+cos(v)*(b+pleat)+lift*.437];
  }));
  shell(m,cloth,(i,j)=>i===1||j%3===2?0x656659:bronze);
  if(m.near){
    const rim=cloth.at(-1);
    for(let j=0;j<n;j++)m.tri(rim[j],rim[(j+1)%n],[-.056,.509,-.023],bronze);
    castOval(m,.298,.54,.072,.162,.124,.126,bronze);
    strap(m,[[-.303,.343,.111],[-.144,.327,.18],[.066,.381,.213],[.241,.518,.205],[.36,.607,.169]],.045,polished);
    bedroll(m,-.056,-.203,.461);
    for(const s of pair)strap(m,[[s*.162-.04,.79,-.21],[s*.157,.948,-.117],
      [s*.159+.167,1.102,.036],[s*.152+.172,1.038,.173]],.05,aged);
  }
  const at=coat(m,.594,.504,.176,true);
  faceCast(m,.339,.168,1.146,-.631);
  const a=[-.582,.811,.154],b=[.816,.323,.264];
  sleeve(m,at(-.227,.457,.025),[-.287,.887,.113],a);
  sleeve(m,at(.202,.425,.018),[.635,.626,.196],b);
  hand(m,a,[-.693,.84,.229]);
  hand(m,b,[1.024,.242,.314],true);
  longArm(m,[-.587,.009,.183],[-.702,1.364,.203],true);
}
function castGroup(m){
  const start=m.data.length;
  function figure(x,z,turn,stretch,fn){
    const first=m.data.length;
    m.frame(x,z,turn,()=>fn(m));
    for(let i=first+1;i<m.data.length;i+=6)m.data[i]=shelf+m.data[i]*stretch;
  }
  figure(-1.693,-.138,.398,.996,leftGuard);
  figure(-1.043,-.564,.253,1.095,tallGuard);
  figure(.824,-.642,-.136,.995,lookout);
  figure(-.62,.661,.101,1.006,frontGuard);
  figure(1.414,.483,-.079,1,byWater);
  figure(-.048,.821,.283,1,()=>bedroll(m,0,0,.002,true));
  burnish(m,start);
}
function island(m){
  // A worn ivory shelf with smaller facets below its eaves. The five
  // figures rest on the same plane, without a separate square pedestal.
  const rim=[[-2.638,.503],[-2.151,.976],[-1.287,1.233],[-.119,1.337],[.468,1.294],
    [1.629,1.187],[2.27,1.031],[2.612,.583],[2.55,.174],[2.664,-.221],
    [2.378,-.741],[1.737,-1.081],[.746,-1.284],[-.345,-1.311],[-1.827,-1.094],[-2.477,-.635]];
  const row=(s,y,d)=>rim.map(([x,z],j)=>[x*s,y+d*noise(j),z*s]);
  const rows=[row(1.084,-1.846,.127),row(1.084,.084,.041),row(1.041,.24,.037),row(1,shelf,0)];
  for(let i=0;i<rim.length;i++){
    const j=(i+1)%rim.length;
    for(let t=0;t<3;t++){
      const a=rows[t],b=rows[t+1],c=t===0?0xc2af90:t===1?0xe4d6bc:0xefe1c8;
      m.face(a[i],a[j],b[j],b[i],tint(c,1+.081*noise(12*i+t)),cell,grit);
    }
    m.tri(rows[3][i],rows[3][j],[0,shelf,0],0xf0e7d1,cell,grit);
  }
  m.block(rim,shelf+2.501);
}

// The OSM footbridge joins the east trail to a wooded tongue of land.
// Its timber finish, shallow camber, trestles and rails are estimates.
function footbridge(m){
  const bay=24.9/12,half=1.306;
  const x=i=>-12.45+i*bay;
  const h=i=>2.252+.582*sin(i*PI/12);
  const plank=0xc0a17d;
  for(let i=0;i<12;i++){
    const a=x(i),b=x(i+1),y=h(i+.5);
    if(m.near){
      const p=(x,z)=>[x,y,z];
      m.tread((a+b)/2,0,bay,2*half,y);
      m.box((a+b)/2,0,bay,2*half,y-.201,y-.023,0x5b4535);
      for(let j=0;j<8;j++){
        const u=a+bay*j/8,v=a+bay*(j+1)/8;
        m.face(p(u,-half),p(u,half),p(v,half),p(v,-half),tint(plank,1+.132*noise(i*8+j)),cell,grain(j+i));
        for(const s of pair){
          const a=p(u,s*half),b=p(v,s*half);
          m.face(rise(a,-.07),rise(b,-.07),b,a,wood,cell,endgrain);
        }
      }
    }else m.face([a,h(i),half],[b,h(i+1),half],[b,h(i+1),-half],[a,h(i),-half],wood);
    for(const s of pair){
      const z=s*(half-.084),p=(i,t)=>[x(i),h(i)+t,z];
      if(!m.near){
        m.face(p(i,.941),p(i+1,.941),p(i+1,1.131),p(i,1.131),cork);
        m.face(p(i,-.369),p(i+1,-.369),p(i+1,.018),p(i,.018),cork);
        continue;
      }
      m.beam(p(i,1.04),p(i+1,1.04),.134,cork);
      m.beam(p(i,-.278),p(i+1,-.278),.24,0x684b38);
      m.beam(p(i,.431),p(i+1,.431),.096,wood);
      m.beam(p(i,.14),p(i+1,.14),.127,0x836143);
      m.beam(p(i+.022,.458),p(i+.5,1.024),.079,0x85694f);
      m.beam(p(i+.978,.458),p(i+.5,1.024),.079,0x85694f);
      m.beam(p(i+.5,.167),p(i+.5,1.042),.095,0xad8564);
      for(const j of [0,1]){
        const t=j?.908:.236;
        m.box(x(i+.5),z,.14,.157,h(i+.5)+t-.031,h(i+.5)+t+.031,black);
      }
    }
  }
  for(const s of pair){
    const z=s*(half-.084);
    m.rect(0,z,25.012,.191,3.941);
    for(let i=0;i<=12;i++){
      const a=x(i),b=h(i),c=i%3===0;
      if(!m.near&&!c)continue;
      m.box(a,z,.167,.169,b-.39,b+1.173,cork);
      if(c){
        const side=s*.84;
        m.box(a,side,.29,.29,-2.776,b-.211,0x624a39);
        if(m.near){
          m.box(a,side,.386,.386,-1.586,.431,0x6e6861);
          m.beam([a,s*.757,.421],[a,-s*.784,b-.419],.157,wood);
          for(const d of pair){
            if(i===0&&d<0||i===12&&d>0)continue;
            m.beam([a,1.117,side],[a+d*1.154,b-.315,side],.163,0x81644b);
          }
        }
        if(s===1)m.box(a,0,.349,2.632,b-.44,b-.156,0x775c45);
      }
      if(m.near){
        m.box(a,z,.229,.232,b+1.146,b+1.225,tint(wood,1.186));
        m.box(a,z,.19,.193,b+.802,b+.897,black);
        m.box(a,z,.226,.218,b+.018,b+.218,0x6c533e);
      }
    }
  }
}
function walkway(m){
  const gravel=0xc8b797;
  path(m,-24.431,0,23.962,3.558,2.241,gravel,grit,3.17);
  path(m,-39.262,0,5.7,7.69,2.241,0xc5b8a3,grit,3.54);
  path(m,21.311,0,17.722,3.352,2.241,gravel,grit,3.512);
  stairs(m,30.172,0,15.708,3.352,2.241,6.137,23);
  path(m,50.711,-.618,9.662,4.588,6.137,gravel);
  // The lakeside spur carries the camera through a screen of birch,
  // finishing in an open break between the shrubs on the waterline.
  m.frame(24.277,1.676,PI/2,()=>{
    path(m,10.707,0,21.414,3.135,2.241,gravel);
    stairs(m,21.414,0,5.726,3.135,2.241,1.121,7);
    path(m,42.69,0,31.098,3.135,1.121,gravel);
  });
  path(m,20.728,65.261,13.846,10.692,1.121,0xc9b89d,grit,2.958);
  if(m.near){
    for(const s of pair){
      edge(m,-24.402,s*1.74,23.84,.149,2.241,0x99806a);
      edge(m,18.021,s*1.634,11.055,.155,2.241,0x82654c);
      edge(m,24.277+1.53*s,12.361,.15,21.185,2.241,0xa38e73);
      edge(m,24.277+1.53*s,44.373,.15,30.953,1.121,0xae9981);
    }
  }
  footbridge(m);
  sign(m,20.517,3.409,2.116,-143,lakeName);
}
function inlet(m){
  // A shallow flat strip bridges the last samples of the lake behind
  // the island and the coarser water field outside the graded clearing.
  const quad=(a,b,c,d,y,u,v,n,k)=>{
    const x=(b-a)/n,z=(d-c)/k;
    const glint=[uv(184,136),uv(120,120),uv(184,103),uv(250,120)];
    for(let i=0;i<n;i++)for(let j=0;j<k;j++){
      const p=(i,j)=>{
        const x0=a+i*x,z0=c+j*z;
        // Taper the patch under the surrounding lake in an uneven line.
        const fade=x0<-6.1?min(1,(-x0-6.1)*.125):0;
        const delta=fade*(-.54+.271*noise(7.1*z0));
        return [x0+fade*2.523*sin(.436*z0),y+u*i/n+v*j/k+delta,z0];
      };
      const remote=!m.near||a+(i+.5)*x<-5;
      m.face(p(i,j),p(i,j+1),p(i+1,j+1),p(i+1,j),tint(0x588497,1+.038*noise(i+7*j)),
        cell,remote?crop(119,140,130,11):glint);
    }
  };
  const near=m.near;
  quad(-12.74,16.36,-26.12,14.54,1.884,0,-1.102,near?4:2,near?12:3);
  quad(-10.63,23.817,14.54,37.53,.782,0,-.732,near?5:2,near?6:2);
  quad(-20.41,24.516,37.53,83.363,.05,0,0,near?8:4,near?15:4);
  quad(-20.41,24.516,83.363,111.281,.05,0,-.456,near?8:4,near?9:2);
  if(!m.near)return;
  m.frame(groupX,groupZ,groupAngle,()=>{
    // Short broken reflections and narrow wavelets below the bronze.
    const samples=[[-1.722,1.274,.244],[-1.086,1.479,.25],[-.603,.867,.326],[.83,1.25,.198],[1.421,.798,.291]];
    for(const [index,[x,reach,span]] of samples.entries())for(let i=0;i<13;i++){
      const k=i*1.231+index*5.829,t=i/13;
      const z=1.396+reach*1.714*t+noise(k)*.107;
      const u=x+.126*noise(k+11),w=span*(.916+.32*noise(k+5)-t*.27);
      const h=.081+.032*(index%2);
      m.face([u-w,h,z],[u+w,h,z-.038],[u+.097,h,z+.087],[u-.095,h,z+.091],
        tint(i%2?0x586e75:0x445a63,1+.19*noise(k)),cell,ripples);
    }
    for(let j=0;j<4;j++)for(let i=0;i<23;i++){
      const p=(a,r)=>[r*2.633*sin(a),.124,.653*r*2.41*cos(a)];
      const a=i*TAU/23+j*.281,r=1.082+j*.066+.026*noise(i+j);
      if(noise(i-j*17)<-.362)continue;
      m.tri(p(a,r),p(a+.142,r+.017),p(a+.273,r),j%2?0x9dc5d4:0xc8dfe6);
    }
  });
}
function waterline(m){
  // East and west ends of the footbridge, with a narrow passage for
  // water underneath. Stones are deliberately kept outside the rail.
  for(const s of pair){
    const edge=s<0?-10.614:9.554;
    for(let i=0;i<12;i++){
      const z=-12.948+i*2.281,x=edge+.901*noise(i+s);
      const h=2.124+.387*noise(i*4+s);
      if(!m.near&&i%2)continue;
      stone(m,x,z,h-1.784,1.891,1.78,1.886,i+s,0x867969);
      if(m.near&&abs(z)>2.8&&i%3!==2)bush(m,x+s*.671,z,h-.209,1.365,i+4);
    }
  }
  if(!m.near)return;
  for(let i=0;i<38;i++){
    const z=11.13+2.243*i,k=i+13;
    const x=(z<31?9.477+.327*(z-11):z<57?15.838:z<74?13.34:16.181)+.811*noise(k);
    const y=z<31?1.614:1.047;
    if(z>58.28&&z<71.23)continue;
    const w=1.714+.364*noise(9*k);
    stone(m,x,z,y-1.292,w,1.576,1.476+.445*noise(k+1),k,i%2?0x938879:0x847866);
    if(z<59.3||z>71.581){
      if(i%3===0)bush(m,x,z,y-.53,1.567,k,0x718748);
      else sprig(m,x+.263,z,y-.518,1.017,k);
    }
  }
  for(let i=0;i<11;i++){
    const z=60.697+i*.945;
    const h=abs(z-64.2)<2.81?.742:1.083;
    stone(m,13.238,z,.173,.648,.657,h+.068*noise(i),i,0x867b69,true);
    stone(m,12.59+.24*noise(i),z-.185,-.096,.583,.611,.477+.176*noise(i+2),i+84,0x726b62);
  }
}

function shoreForest(m){
  // The first basin is shallow behind the wooded spit. A low-cost second
  // row of conifers continues past the bridge, out of the camera's way.
  for(let j=0;j<27;j++){
    if(!m.near&&j%2)continue;
    const x=-45.108-j*2.271,z=j===0?2.541:(j%2?-6.21:3.364)+2.662*noise(j);
    const y=x<-94?2.037:x<-62?3.727:2.271,h=12.07+3.926*noise(87+j);
    m.beam([x,y-3.209,z],[x,y+.73*h,z],.493,0x685543);
    m.rect(x,z,.514,.517,y+h*.739);
    for(let i=0;i<3;i++){
      const w=h*(.245-.055*i);
      crown(m,x,z,y+h*(.224+.253*i),w,w,h*.368,j+i,tint(pine,1+.116*noise(7*i+j)),8);
    }
  }
  grove(m,[[-15.476,-3.951,1.985,12.561,3],[-16.466,4.321,1.932,10.271,1],
    [-19.917,-4.59,2.021,14.765],[-21.964,5.377,1.863,11.192,3],
    [-25.831,4.583,1.93,15.887],[-27.799,-4.717,1.98,12.53,2],
    [-31.936,-5.697,1.611,13.045,1],[-32.528,3.731,1.726,15.102,3],
    [-35.878,6.691,1.774,12.253],[-38.926,-6.569,1.855,11.725],
    [-44.291,4.32,1.922,14.131,1],[-45.176,-2.848,1.76,13.687]],77);
  grove(m,[[15.461,4.425,2.051,12.638,1],[14.734,-6.261,2.082,16.294],
    [20.321,-4.982,2.006,14.592,3],[25.61,-4.321,2.053,11.471,1],
    [30.133,-5.52,2.151,17.457],[32.117,5.466,2.379,10.329],
    [35.499,-4.142,3.321,11.647],[38.659,5.911,4.071,14.749,1],
    [42.712,-4.938,3.152,12.435,3],[46.153,3.494,4.012,10.486],
    [48.798,-4.713,5.834,14.901],[54.341,3.466,5.921,15.088,1]],95);
  grove(m,[[17.861,11.58,1.894,14.198,3],[20.912,16.261,1.921,11.792,1],
    [28.125,13.125,1.902,16.044],[32.336,16.681,2.18,13.706],
    [18.737,20.201,1.795,13.009,1],[28.334,22.61,1.876,13.626,3],
    [20.162,25.397,1.428,14.014],[27.896,28.035,1.132,9.885,1],
    [21.035,32.195,.946,12.91,3],[32.834,32.791,1.032,10.662],
    [18.636,36.201,.868,13.651],[27.73,37.281,.924,15.747,3],
    [29.148,41.645,.981,10.817,2],[20.745,43.194,.829,14.361,1],
    [19.137,48.152,.876,15.341],[33.551,46.231,1.18,10.273],
    [28.419,50.141,.927,12.986,3],[19.261,53.895,.915,12.355,1]],48);
  grove(m,[[15.397,57.565,.971,12.174,3],[21.139,56.734,.953,12.237],
    [27.465,56.358,.963,13.717,1],[29.276,59.744,.98,16.72],
    [32.317,62.496,1.126,13.412,3],[35.141,66.34,1.342,13.756],
    [29.221,67.967,1.095,11.231,1],[27.127,72.246,.962,16.327],
    [22.166,72.187,.967,15.135,3],[18.56,74.379,.812,11.646,1],
    [15.245,72.467,.76,12.488,3],[19.981,79.892,.964,15.331],
    [23.006,83.467,1.101,16.521],[27.874,79.163,.982,10.149,1]],22);
  if(!m.near)return;
  birchTree(m,13.139,67.568,.012,9.349,86,0x527036);
  branch(m,[13.141,4.219,67.546],[11.47,3.291,64.968],43,0x405b39);
  branch(m,[15.39,4.46,57.561],[13.436,3.756,61.341],47);
  for(const s of pair){
    const z=65.174+s*7.514;
    bush(m,14.861,z,.473,1.487,11+s);
    bush(m,13.392,z-s*.713,.249,1.29,38+s,0x415832);
    for(let i=0;i<5;i++)sprig(m,14.415+i*.826,z+s*.333,.799,1.134,17+i,0x75824a);
    for(let i=0;i<9;i++){
      const x=-36.848+i*2.769;
      bush(m,x,s*(5.617+.328*noise(i)),i===8?1.169:1.671,1.267,17-i,0x6f8942);
    }
  }
}
export function samjiShore(m){
  walkway(m);
  inlet(m);
  waterline(m);
  shoreForest(m);
  m.frame(groupX,groupZ,groupAngle,()=>{
    island(m);
    castGroup(m);
  });
}
