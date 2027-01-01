// Stations in Hamhung and Rajin, and the former seminary at Tokwon.
// Each local +Z faces the public approach. Only the visible station
// pictures use the static regional artwork. The forecourt clock is fixed.
import {PI,TAU,DEG,cos,sin,hypot,tint,TEX} from './model-kit.mjs';

const sides=[-1,1],snow=0xf6f3eb,cream=0xece7d8,grey=0xaba9a1;
const dark=0x273238,steel=0x63747a,sill=0xd0d1cc,shadow=0x6a6863;
const art={
  clock:[7,4,4,106,106],first:[7,115,3,170,56],last:[7,176,3,231,56],
  coach:[7,114,62,252,111],saloon:[7,114,62,147,111],
  hamhung:[7,4,120,70,250],tall:[7,79,120,156,250],door:[7,165,120,251,250],
  panel:[8,6,6,80,106],pair:[8,6,6,158,106],sash:[8,168,5,251,108],
  sign:[8,4,117,252,182],silver:[8,4,191,109,252],lobby:[8,119,192,180,251],
  small:[8,188,192,251,251],brick:[9,3,4,129,96],roof:[9,139,3,252,96],
  triple:[9,4,103,73,251],double:[9,81,103,137,251],narrow:[9,145,103,189,251],
  portal:[9,197,103,252,251]
};
const frame=(m,x,z,a,f)=>m.frame(x,z,a*DEG,f);
const box=(m,a,b,z,q,y,t,c,top=c)=>m.box((a+b)/2,(z+q)/2,b-a,q-z,y,t,c,0,0,0,top);
const rect=(m,a,b,z,q,t,y)=>m.rect((a+b)/2,(z+q)/2,b-a,q-z,t,y);
const uv=([i,j])=>[(i-2.304)/251.392,1-(j-2.304)/251.392];
function image(m,key,a,b,c,d,color=0xffffff){
  const [cell,x,y,u,v]=art[key];
  m.face(a,b,c,d,color,cell,[[x,v],[u,v],[u,y],[x,y]].map(uv));
}
function flat(m,x,z,w,y,t,c,mark){
  const a=x-w/2,b=x+w/2,pts=[[a,y,z],[b,y,z],[b,t,z],[a,t,z]];
  if(mark)image(m,mark,...pts,c);
  else m.face(...pts,c);
}
function cap(m,x,z,w,d,y,c){
  const a=x-w/2,b=x+w/2;
  m.face([a,y,z+d/2],[b,y,z+d/2],[b,y,z-d/2],[a,y,z-d/2],c);
}
const variable=n=>{const v=sin(n*12.987+4.112)*24652.31;return v-Math.floor(v);};
function bough(m,p,q,r,s,c) {
  // Open, tapered limbs. The small tips are triangles, so no nearly
  // coincident vertices survive the two-centimetre position quantizer.
  const a=Math.atan2(q[2]-p[2],q[0]-p[0]);
  const b=Math.atan2(hypot(q[2]-p[2],q[0]-p[0]),q[1]-p[1]);
  const point=([x,y,z],R,k)=>{
    const u=R*cos(k),v=R*sin(k);
    return [x+u*cos(a)*cos(b)-v*sin(a),y-u*sin(b),z+u*sin(a)*cos(b)+v*cos(a)];
  };
  const n=r>.125?5:3;
  for(let i=0;i<n;i++) {
    const u=i*TAU/n,v=(i+1)*TAU/n;
    if(!s)m.tri(point(p,r,v),point(p,r,u),q,c);
    else m.face(point(p,r,v),point(p,r,u),point(q,s,u),point(q,s,v),c);
  }
}
function crown(m,x,y,z,w,h,d,seed,col) {
  const n=m.near?8:4,phase=seed*3.2;
  const peak=[x+.13*w,y+h,z-.063*d],bottom=[x-.09*w,y-h*.81,z];
  const v=(i,l)=>{
    const t=i*TAU/n+phase+l*.19,s=.76+variable(seed*2+i%n)*.34;
    return [x+w*s*cos(t),y+h*(l?.32:-.24)+.2*h*variable(i%n+seed),z+d*s*sin(t)];
  };
  for(let i=0;i<n;i++) {
    const a=v(i,0),b=v(i+1,0),c=v(i+1,1),d=v(i,1);
    m.tri(a,b,bottom,tint(col,.76));
    if(m.near) {
      m.face(b,a,d,c,tint(col,.83+.21*variable(i+seed)));
      m.tri(c,d,peak,tint(col,1+.14*variable(i+8*seed)));
    }else m.tri(b,a,peak,col);
  }
}
function tree(m,x,y,z,h,k,wash=false) {
  const bark=tint(0x655040,.84+.19*variable(k)),snow=0x8b7461;
  const foot=[x,y-.78,z],stub=[x+.04,y+.92,z-.02],fork=[x+.14*cos(k),y+h*.34,z+.12*sin(k)];
  const r=.019*h;
  if(!m.near) {
    m.beam(foot,[x,y+h*.72,z],.029*h,bark,3);
    m.foliage(()=>crown(m,x,y+h*.71,z,h*.298,h*.369,h*.264,k,0x708944));
    return;
  }
  m.rect(x,z,.53,.54,h*.58+y);
  // The armature extends beyond the trunk. Keep the walking camera
  // outside the first fork without adding a wall at pedestrian height.
  m.rect(x,z,h*.57,h*.57,h*.991+y,y+2.257);
  m.rect(x,z,h*.262,h*.265,h*.984+y,y+2.231);
  bough(m,foot,stub,r*1.26,r,wash?snow:bark);
  bough(m,stub,fork,r*1.045,r*.77,bark);
  const colours=[0x687f3e,0x697f36,0x819947,0x667e43,0x728f47];
  for(let i=0;i<5;i++) {
    const a=k+i*2.416,s=.9+.18*variable(k+i),u=i===4?.38:s;
    const p=(t,b,q=0)=>[fork[0]+t*h*cos(a+q),y+b*h,fork[2]+t*h*sin(a+q)];
    const bend=p(.116*u,.486+i*.025),arm=p(.222*u,.616+i*.042,.16);
    bough(m,fork,bend,.075,.054,bark);bough(m,bend,arm,.054,.034,bark);
    bough(m,bend,p(.238*u,.62+.059*i,-.28),.035,0,bark);
    bough(m,arm,p(.298*u,.716+i*.046,.35),.028,0,bark);
    bough(m,arm,p(.226*u,.79+i*.046,-.11),.032,0,bark);
    const [a1,b1,c1]=p(.173*u,.646+i*.039,.126);
    if(i===1||i===3){
      const [u,v,w]=p(.225*s,.573+i*.042,-.156);
      bough(m,bend,[u,v,w],.045,0,bark);
      m.foliage(()=>crown(m,u,v,w,.111*h,.122*h,.087*h,k+i-1,colours[(k+i+2)%5]));
    }
    m.foliage(()=>crown(m,a1,b1,c1,h*(.132+.059*variable(k-i)),h*(.151+.084*variable(6*k+i)),h*(.119+.07*variable(k+i)),k+i,colours[(i+k)%5]));
  }
}
function scrub(m,x,y,z,w,k) {
  if(!m.near)return;
  bough(m,[x,y-.274*w,z],[x,y+.48*w,z],.054,.027,0x5f513d);
  // A broad skirt, staggered midway ring and small domed top.
  const c=k%2?0x4c6545:0x526844;
  const p=(i,j)=>{
    const a=i*.25*PI+k+.081*j,b=(.9+variable(k+i%8)*.163)*w;
    const t=[.446,.523,.314][j]*b;
    return [x+t*cos(a),y+[-.29,.398,.722][j]*b,z+t*sin(a)];
  };
  for(let i=0;i<8;i++){
    const a=p(i,1),b=p(i+1,1),d=p(i,2),q=p(i+1,2);
    m.face(p(i,0),p(i+1,0),b,a,tint(c,.817+.132*variable(i+k)));
    m.face(a,b,q,d,tint(c,.902+.158*variable(i+7*k)));
    m.tri(q,d,[x+.057*w,y+.835*w,z],tint(c,1.116));
  }
  m.rect(x,z,1.113*w,1.113*w,y+.913*w,y-.56*w);
}

// Four margins keep the tile pattern clear of the mapped road surface.
// The first 8 cm are a bevel at the pavement edge. Do not trap a wheel
// or a pedestrian on the shoulder of the terrain mesh.
function court(m,x,z,w,d,h=.08,paving=0xbdb7aa){
  const a=x-w*.5,b=x+w*.5,p=z-d*.5,q=z+d*.5;
  if(!m.near){cap(m,x,z,w,d,h,paving);return;}
  m.wall([a,h,q],[b,h,q],[a,h,p],[b,h,p],paving,TEX.paving,w/1.58,d/1.42);
  for(const s of sides){
    m.face([x+s*w*.5,h,p],[x+s*w*.5,h,q],[x+s*(w*.5+.31),h-.32,q+.31],[x+s*(w*.5+.31),h-.32,p-.31],tint(paving,.892));
    m.face([a,h,z+s*d*.5],[b,h,z+s*d*.5],[b+.31,h-.32,z+s*(d*.5+.31)],[a-.31,h-.32,z+s*(d*.5+.31)],paving);
  }
  m.tread(x,z,w,d,h);
}
function step(m,x,w,p,q,h,c=grey,shade=sill){
  const z=(p+q)*.5,d=q-p;
  m.box(x,z,w,d,-.28,h,c,0,0,0,shade);
  m.tread(x,z,w,d,h);
  if(!m.near)return;
  const n=Math.ceil(w/1.7);
  for(let j=1;j<n;j++){
    const u=x+w*(j/n-.5);
    cap(m,u,z,.036,d-.064,h+.014,tint(c,.849));
  }
  flat(m,x,q+.022,w,h-.053,h-.018,shade);
}
function post(m,x,z,w,d,y,t,col,base=grey){
  m.rect(x,z,w+.087,d+.087,t);
  m.box(x,z,w,d,y,t,col);
  if(!m.near)return;
  m.box(x,z,w+.08,d+.08,y-.045,y+.327,base);
  m.box(x,z,w+.122,d+.127,y+.327,y+.388,sill);
  m.box(x,z,w+.132,d+.13,t-.229,t,sill);
}
function cover(m,x,z,w,d,y,t){
  // Overhead tests in both directions for the seven metre follow camera.
  const n=Math.ceil(w/2),k=Math.ceil(d/1.48);
  for(let i=0;i<n;i++)m.rect(x+w*((i+.5)/n-.5),z,w/n,d,t,y);
  for(let i=0;i<k;i++)m.rect(x,z+d*((i+.5)/k-.5),w,d/k,t,y);
}
function porch(m,x,w,p,q,y,t,c){
  const z=(p+q)*.5,d=q-p;
  m.box(x,z,w,d,y,t,c,0,0,0,0x83898b);
  cover(m,x,z,w+.33,d+.314,y-.375,t+.127);
  if(!m.near)return;
  m.box(x,z,w+.24,d+.232,t-.11,t+.107,snow);
  m.box(x,z,w-.265,d-.17,y-.047,y,0xd6d3c8);
  for(const s of sides)m.box(x+s*(w*.5-.141),z,.102,d,y-.118,y-.035,grey);
  for(let i=-1;i<=1;i++){
    m.box(x+i*w*.319,z+.276,1.243,.351,y-.148,y-.04,steel);
    m.box(x+i*w*.319,z+.276,1.159,.29,y-.178,y-.143,cream);
  }
}
function picture(m,x,z,w,y,t,key){
  const h=t-y,f=h*.046;
  if(!m.near){flat(m,x,z,w,y,t,0xffffff,key);return;}
  m.box(x,z-.182,w+f*2.6,.305,y-f,t+f,grey);
  flat(m,x,z,w,y,t,0xffffff,key);
  for(const s of sides){
    m.box(x+s*(w+f*.67)*.5,z,w*.023,.081,y-f*.43,t+f*.48,0xd5be95);
    const yy=(t+y+s*(h+f*.74))*.5;
    m.box(x,z,w+f*1.6,.085,yy-f*.36,yy+f*.36,0xd9c399);
  }
  m.box(x,z-.107,w+f*3,.56,t+f,t+f*1.62,cream);
}
// The dark interior is sealed behind the casements, including on the
// two side elevations. The lower transom is deep enough to catch snow.
function glass(m,x,z,w,y,t,key,raised=false,col=0xffffff){
  if(!m.near){flat(m,x,z+.066,w,y,t,col,key);return;}
  const f=raised?.132:.065;
  m.box(x,z+f*.51,w+.163,f+.09,y-.139,t+.132,0x879293);
  flat(m,x,z+f+.073,w,y,t,col,key);
  if(!raised)return;
  m.box(x,z+.197,w+.23,.39,y-.123,y+.024,0xc2c2b6);
  m.box(x,z+.116,w+.226,.252,t-.033,t+.109,sill);
  for(const s of sides){
    m.box(x+s*(w*.5+.014),z+.177,.085,.115,y+.032,t-.02,0xd7dbd6);
    m.box(x+s*w*.246,z+.201,.048,.072,y+.048,t-.058,0xb7bfc1);
  }
  m.box(x,z+.202,w-.026,.064,t-(t-y)*.25-.032,t-(t-y)*.25+.052,0xcfd5d3);
}
function passengerDoors(m,x,z,w,y,h,key='door'){
  glass(m,x,z,w,y,y+h,key);
  if(!m.near)return;
  const top=y+h;
  for(const s of sides){
    m.box(x+s*w*.5,z+.175,.14,.174,y,top+.06,sill);
    m.box(x+s*w*.244,z+.149,.084,.095,y,top-.01,sill);
    m.box(x+s*w*.261,z+.22,w*.461,.106,y+.042,y+.19,grey);
    for(const u of [y+.882,y+1.292])m.box(x+s*.124,z+.235,.067,.181,u-.031,u+.031,steel);
    m.box(x+s*.124,z+.331,.057,.058,y+.842,y+1.333,0xd5bd81);
  }
  m.box(x,z+.165,.087,.063,y,top,sill);
  m.box(x,z+.166,w,.172,top-.161,top+.061,sill);
  m.box(x,z+.178,w,.134,top-h/3-.037,top-h/3+.041,cream);
}
function garden(m,x,z,w,d,seed){
  m.box(x,z,w,d,-.193,.191,0xaca795);
  m.turf(()=>cap(m,x,z,w-.19,d-.19,.208,0x778b51));
  m.tread(x,z,w,d,.21);
  const n=Math.floor(w/1.61);
  for(let i=0;i<n;i++)if(i%4!==1)scrub(m,x+w*((i+.5)/n-.5),.202,z,.68+variable(i+seed)*.24,seed+i);
}
function bench(m,x,z,w=2.7){
  if(!m.near)return;
  m.rect(x,z,w,.734,.99);
  for(const s of sides){
    const u=x+s*(w*.5-.284);
    m.box(u,z,.155,.633,.048,.481,shadow);
    m.beam([u,.291,z-.14],[u,1.058,z-.345],.077,steel);
  }
  for(let i=0;i<4;i++)m.box(x,z-.191+i*.139,w,.112,.467,.528,i%2?0xa47d51:0x997349);
  for(let j=0;j<2;j++)m.box(x,z-.25-.057*j,w,.076,.741+j*.184,.881+j*.184,0x9b734b);
}
function circular(m,x,y,z,r,d,c,n=20){
  const p=(i,t)=>[x+r*cos(i*TAU/n),y+r*sin(i*TAU/n),t];
  for(let i=0;i<n;i++){
    m.face(p(i,z),p(i+1,z),p(i+1,z+d),p(i,z+d),tint(c,.851));
    m.tri([x,y,z+d],p(i,z+d),p(i+1,z+d),c);
  }
}
function hoop(m,x,y,z,r,w,c,n=24){
  const p=(i,u)=>[x+u*cos(i*TAU/n),y+u*sin(i*TAU/n),z];
  for(let i=0;i<n;i++)m.face(p(i,r),p(i+1,r),p(i+1,r-w),p(i,r-w),c);
}

// Short kerbside stop on the west half of the square. A rounded pale
// coach with dark green glazing is visible beyond the bicycles. The
// far side, wheelbase and doors are inferred from vehicles of this era.
function coach(m) {
  const ivory=0xeee9db,rail=0x324947,tyre=0x262829;
  const s=1.241;
  m.rect(0,0,11.567,2.651,3.322);
  if(!m.near){
    m.box(0,0,11.33,2.42,.481,3.156,ivory);
    m.box(0,0,11.422,2.482,1.62,2.806,rail);
    for(const x of [-3.35,3.289])m.beam([x,.626,-1.276],[x,.626,1.276],1.034,tyre,6);
    return;
  }
  m.box(-.14,0,10.712,2.279,.401,.889,0x303839);
  m.box(0,0,10.823,2.317,.84,2.87,0x202e2e);
  // Sweep the reveal and waist round the four corner posts. The upper
  // section converges under the folded rain gutter.
  const loop=(x,z,d,y)=>{
    const out=[];
    for(const a of [1,-1]){
      out.push([-a*(x-d),y,a*z],[a*(x-d),y,a*z],[a*(x-.29*d),y,a*(z-.29*d)],[a*x,y,a*(z-d)],
        [a*x,y,-a*(z-d)],[a*(x-.29*d),y,-a*(z-.29*d)]);
    }
    return out;
  };
  let prev;
  for(const [x,z,d,y,c] of [[5.52,1.169,.218,.533],[5.645,s,.176,.694,rail],[5.663,s,.193,1.534,ivory],
    [5.682,1.258,.203,1.609,0x33655e],[5.682,1.251,.206,1.691,ivory],
    [5.632,1.193,.281,2.798,ivory],[5.637,1.201,.281,2.921,ivory],[5.654,1.22,.274,2.953,0x9eada4],
    [5.559,1.134,.291,3.104,ivory],[5.394,.976,.32,3.192,ivory],[5.019,.626,.32,3.263,0xdad9cf]]){
    const q=loop(x,z,d,y);
    if(prev)for(let i=0;i<q.length;i++){
      const k=(i+1)%q.length;
      m.face(prev[i],prev[k],q[k],q[i],c);
    }
    prev=q;
  }
  for(let i=0;i<prev.length;i++)m.tri([0,3.315,0],prev[i],prev[(i+1)%prev.length],0xe4e3d9);
  m.box(.782,0,1.422,.872,3.24,3.386,grey);
  m.box(.782,0,1.514,.95,3.365,3.419,ivory);
  for(const side of sides)frame(m,0,0,side<0?180:0,()=>{
    const front=side<0;
    // Six paired bays at the non-boarding side. The passenger side
    // has folding doors just aft of the front wheel and behind the rear.
    const marks=front?[-5.39,-3.969,-2.08,-.765,1.091,2.993,4.169,5.39]:[-5.39,-3.611,-1.817,-.005,1.775,3.558,5.39];
    for(let i=0;i<marks.length-1;i++) {
      const a=marks[i]+.054,b=marks[i+1]-.054,w=b-a,x=(a+b)/2;
      const door=front&&(i===2||i===5);
      if(door){
        m.box(x,1.254,w,.049,.569,2.792,rail);
        for(const t of sides) {
          const u=x+t*w*.236;
          m.box(u,1.291,w*.435,.075,.602,2.718,ivory);
          flat(m,u,1.354,w*.321,.882,1.411,0xa3aba8);
          flat(m,u,1.349,w*.321,1.631,2.644,0xddddcc,'saloon');
        }
        m.box(x,1.334,w,.158,.531,.614,steel);
      }else{
        m.box(x,1.229,w,.114,1.701,2.748,0x273430);
        flat(m,x,1.312,w-.058,1.763,2.681,0xe2f2ec,i===0?'saloon':'coach');
        m.box(x,1.327,w-.063,.07,2.331,2.375,0xc9cfc4);
        if(i!==0)m.box(x,1.325,.048,.053,1.782,2.683,0xc3c9bc);
        m.box(x,1.262,w-.061,.082,1.687,1.732,grey);
        if(Math.abs(x)<2.47){
          m.box(x,1.262,w-.078,.079,.781,1.389,0xe0ddd0);
          flat(m,x,1.327,.175,1.235,1.296,steel);
        }
      }
    }
    for(const x of [-3.35*side,3.289*side]){
      circular(m,x,.667,1.179,.585,.18,tyre);
      hoop(m,x,.667,1.38,.605,.058,0x494e4c);
      circular(m,x,.667,1.391,.32,.067,0x778380,16);
      circular(m,x,.667,1.476,.181,.054,0x4b5756,12);
      for(let i=0;i<6;i++){
        const a=i*TAU/6;
        flat(m,x+.243*cos(a),1.477,.071,.632+.242*sin(a),.7+.242*sin(a),0x293533);
      }
      for(let i=0;i<14;i++){
        const t=(j,r)=>[x+r*cos(j*PI/14),.668+r*sin(j*PI/14),1.344];
        m.face(t(i,.727),t(i+1,.727),t(i+1,.645),t(i,.645),0xced5cf);
      }
    }
    m.box(0,1.27,5.224,.108,.559,.624,0x3d5852);
  });
  for(const side of sides)frame(m,0,0,side>0?90:-90,()=>{
    const front=side===1;
    m.box(0,5.65,2.023,.104,1.671,2.739,rail);
    for(const s of sides){
      flat(m,s*.484,5.725,.886,1.716,2.685,0xe4ecee,'saloon');
      if(front){
        m.beam([s*.179,1.711,5.751],[s*.779,2.056,5.751],.043,dark);
        m.beam([s*.827,1.913,5.763],[s*.635,2.288,5.763],.041,dark);
        m.beam([s*.911,2.432,5.62],[s*1.466,2.391,5.723],.058,rail);
        m.box(s*1.434,5.668,.178,.132,2.088,2.411,dark);
      }
      circular(m,s*.814,1.052,5.672,.157,.091,rail,10);
      circular(m,s*.814,1.052,5.779,.107,.054,front?0xffeeb9:0xb23b2c,10);
      flat(m,s*.839,5.738,.219,1.272,1.379,0xf6aa43);
    }
    for(let j=0;j<(front?6:4);j++)flat(m,0,5.727,1.053,.843+j*.087,.889+j*.087,rail);
    m.box(0,5.627,2.194,.235,.537,.706,rail);
    m.box(0,5.757,.476,.075,.526,.702,0x999279);
  });
}

function bicycle(m,x,z,a,k) {
  if(!m.near)return;
  frame(m,x,z,a,()=>{
    const col=k%2?0x3d4d4b:0x5f5146;
    for(const u of [-.508,.508]){
      hoop(m,u,.428,.01,.349,.042,dark,16);
      for(let j=0;j<4;j++){
        const t=j*PI/4;
        m.beam([u-.321*cos(t),.428-.321*sin(t),.012],[u+.321*cos(t),.428+.321*sin(t),.012],.03,0x9da2a0,3);
      }
    }
    const p=[[-.508,.428,0],[-.137,.931,0],[.39,.991,0],[.508,.428,0],[-.027,.361,0]];
    for(const [i,j]of [[0,1],[0,4],[1,4],[1,2],[2,3],[2,4]])m.beam(p[i],p[j],.046,col);
    circular(m,-.027,.361,.033,.102,.044,col,7);
    m.beam(p[2],[.33,1.179,0],.041,steel);
    m.beam([.33,1.179,-.226],[.33,1.179,.226],.043,col);
    m.box(-.145,0,.23,.126,.926,1.011,dark);
    m.beam(p[4],[-.242,.076,.132],.042,steel);
  });
}

// In the station photograph nine clerestory bays sit over the giant order.
// w170653526 and the approach w525602497 offset the clock from the shell
// centroid. Keep that axis clear from the street to the centre doors.
function hamhungFace(m){
  const blue=0xd1dbdf,plaster=0xe2e5e4,light=0xf1efea,roof=0x6b818a;
  const dx=4.446,front=12.41,corner=dx*10.5;
  const wing=12.52;
  box(m,-49.34,46.69,-13.338,front,-1.75,wing,blue,roof);
  rect(m,-49.61,46.96,-13.62,13.266,wing);
  box(m,-19.618,19.618,-11.431,11.862,wing-.11,19.961,0xcbd1d6,roof);
  m.box(0,.259,42.683,26.527,19.831,20.474,light,0,0,0,roof);
  m.box(-1.314,-.331,97.071,27.89,12.109,12.904,light,0,0,0,roof);
  for(let i=-10;i<=10;i++) {
    const x=i*dx;
    if(Math.abs(i)<=3)passengerDoors(m,x,front,3.322,.543,3.394);
    else glass(m,x,front,2.907,.976,3.59,'hamhung',Math.abs(i)%2===0);
    const mark=Math.abs(i)<=3?'tall':'hamhung';
    const w=Math.abs(i)<=3?3.522:2.965;
    glass(m,x,front,w,5.26,i?9.157:7.267,mark,false,Math.abs(i)>=4?0xf1f8ff:0xd6dee1);
    if(m.near&&i){
      for(const s of sides)m.box(x+s*w*.247,12.62,.062,.147,5.318,9.305,0xb5c0c5);
      m.box(x,12.628,w+.048,.122,8.21,8.321,snow);
    }
    if(m.near&&Math.abs(i)>1){
      flat(m,x,12.532,3.461,10.881,11.57,0x586d74);
      for(let k=-2;k<=2;k++)m.box(x+.62*k,12.554,.061,.079,10.874,11.578,sill);
    }
    if(Math.abs(i)<5){
      glass(m,x,11.862,3.547,14.603,17.945,'hamhung',false,0xe0e2de);
      if(m.near){
        for(const s of sides)m.box(x+s*.636,12.167,.135,.342,14.364,18.023,light);
        m.box(x,12.138,3.592,.277,16.848,17.056,light);
        m.box(x,12.102,3.884,.377,14.387,14.567,sill);
      }
    }
  }
  for(let i=-10.5;i<=10.5;i++) {
    const x=i*dx,w=Math.abs(i)<3.6?.665:Math.abs(i)>9?.657:.894;
    if(m.near){
      m.box(x,12.745,w,.873,.164,12.116,plaster);
      m.box(x,12.768,w+.075,.915,.219,.746,0x968e81);
      m.box(x,12.791,w+.125,1.064,11.757,12.156,snow);
      m.box(x,12.789,w+.081,.906,4.74,4.981,sill);
      m.rect(x,12.884,w+.093,.937,12.23);
      if(Math.abs(i)<5){
        m.box(x,12.013,.536,.968,12.897,18.716,light);
        m.box(x,12.145,.68,.823,18.594,18.923,sill);
      }
    }else{
      flat(m,x,13.061,w,.173,12.163,light);
      if(Math.abs(i)<5)flat(m,x,12.36,.583,12.902,18.796,light);
    }
  }
  box(m,-49.3,46.711,12.46,12.65,9.296,9.573,plaster);
  box(m,-49.372,46.815,12.329,13.273,4.354,4.77,0xe6e6df);
  porch(m,0,37.731,12.784,16.674,4.083,4.537,snow);
  for(const s of sides)post(m,s*16.89,15.74,.761,.784,.54,4.126,plaster);
  if(m.near){
    for(let j=0;j<3;j++){
      m.box(-1.26,13.628+j*.074,97.104,.086,12.254+j*.196,12.329+j*.196,j===1?0x99a6a6:snow);
      m.box(0,13.586+j*.069,42.722,.087,19.936+j*.204,20.002+j*.204,j===1?0xbbc1bc:snow);
    }
    m.box(0,12.261,40.453,.897,18.781,19.051,0xced2cf);
    m.box(0,12.539,40.975,.126,13.909,14.116,grey);
    m.box(-1.244,12.81,96.531,.782,.07,.337,0x9f968d);
    for(let j=0;j<2;j++){
      m.box(0,16.758,37.691,.141,4.154+j*.212,4.228+j*.212,sill);
      m.box(0,13.264,93.126,.08,4.398+j*.21,4.466+j*.21,0xa7b1b5);
    }
    for(let j=-8;j<=8;j++)m.box(j*2.039,14.729,.082,3.624,3.989,4.049,0xa0a5a2);
    for(let j=-4;j<=4;j++)m.box(j*4.39,.43,.08,25.98,20.474,20.566,0x90a0a3);
    m.box(0,.275,35.924,.238,21.353,21.487,0x788e95);
  }
  // Shallow folded metal cap above the clerestory.
  for(const s of sides){
    m.face([-20.813,20.522,13.18*s],[20.813,20.522,13.18*s],[17.84,21.407,.28],[-17.84,21.407,.28],roof);
    m.tri([s*20.813,20.522,-13.18],[s*20.813,20.522,13.18],[s*17.84,21.407,.28],0x5d747a);
  }
  m.box(0,12.852,3.879,.789,7.186,11.176,0x7c9694);
  flat(m,0,13.316,3.836,7.225,11.136,0xffffff,'clock');
  if(m.near){
    hoop(m,0,9.181,13.374,1.887,.061,0x5f6a62,40);
    circular(m,0,9.181,13.414,.127,.134,0x998353,10);
    for(const [x,y,d]of [[-.938,8.518,.069],[.937,8.938,.091]])m.beam([0,9.181,13.461],[x,y,13.461],d,dark);
  }
  for(const s of sides){
    m.box(s*dx,12.823,1.565,.686,10.066,11.915,0x8c6c4f);
    flat(m,s*dx,13.203,1.407,10.205,11.794,0xffffff,s<0?'first':'last');
  }
  if(m.near)m.box(0,12.174,4.491,.694,13.642,18.976,sill);
  picture(m,0,12.848,3.161,14.238,18.503,'panel');
  step(m,-1.183,96.294,12.31,14.55,.229,0x9e9994);
  step(m,0,38.842,12.32,16.178,.387);
  step(m,0,38.111,12.33,15.74,.536,sill);
  step(m,0,39.598,14.457,16.646,.227);
}

// Ground-level return walls and platform side. The canopy stops before
// the rail corridor. The mapped footway at the eastern end remains clear.
function hamhungReturns(m){
  for(const s of sides)frame(m,s*19.624,0,-90*s,()=>{
    for(let j=-2;j<=2;j++)flat(m,j*4.183,.052,2.52,14.604,17.947,0xd7dfdd,'hamhung');
    if(m.near){
      for(let j=-2.5;j<=2.5;j++)m.box(j*4.169,.192,.533,.397,12.882,19.089,cream);
      for(const y of [14.386,18.793])m.box(0,.264,21.841,.547,y,y+.193,sill);
    }
  });
  for(const s of sides)frame(m,s<0?-49.35:46.7,0,-90*s,()=>{
    for(let j=-2;j<=2;j++){
      flat(m,j*4.323,.031,2.495,1.281,3.771,0xced5d5,'hamhung');
      flat(m,j*4.323,.035,2.69,5.736,9.391,0xd0d8d6,'tall');
    }
    if(m.near)for(const y of [.623,4.741,9.415,11.886])m.box(-s*.282,.096,25.88,.234,y,y+.156,sill);
  });
  frame(m,0,0,180,()=>{
    for(let i=-10;i<=10;i++){
      const x=i*4.477+.981;
      flat(m,x,13.391,2.814,.903,3.536,0xd5dcde,i%3?'hamhung':'door');
      flat(m,x,13.396,2.928,5.451,9.64,0xd2dedc,i%4?'hamhung':'tall');
      if(Math.abs(i)<4.5)flat(m,i*4.444,11.514,3.004,14.388,18.061,0xd1dbe2,'hamhung');
      if(!m.near)continue;
      m.box(x-1.97,13.401,.571,.445,.156,11.968,0xdce3df);
      m.box(x,13.426,3.147,.398,5.273,5.448,grey);
    }
    if(m.near){
      m.box(1.27,13.668,95.977,.296,9.72,9.96,cream);
      m.box(.974,13.67,95.853,.344,.084,.441,grey);
    }
  });
}

function hamhungSquare(m) {
  court(m,0,21.852,96.452,19.356,.08,0xc9bfb0);
  if(m.near){
    for(const s of sides)for(const x of [8.72,21.43,36.41]){
      cap(m,s*x,24.597,.112,13.593,.109,0x968f82);
    }
    // The turning circle starts beyond the paving. There is no vehicle
    // geometry on the live lane or the centreline of the public footway.
    cap(m,-16.653,27.294,14.82,4.173,.105,0x9e9b94);
    for(const x of [-16.65-7.312,-16.65+7.312])cap(m,x,27.294,.139,4.011,.132,0xd2c8b4);
    cap(m,-16.65,29.314,14.587,.132,.135,0xccbe9e);
    bench(m,29.262,15.552);bench(m,-36.518,15.625);
    for(let j=0;j<6;j++)bicycle(m,35.652+j*.894,21.009+variable(j)*.294,64+variable(j+11)*19,j);
    m.rect(37.847,21.193,5.914,2.782,1.391);
    for(let j=0;j<4;j++)m.disc(35.331+j*1.697,21.962,.062,.083,.66,steel,7);
    m.beam([35.33,.629,21.962],[40.42,.629,21.962],.087,steel);
    for(const x of [-25.87,26.19]){
      m.disc(x,25.001,.243,.073,.456,grey,10);
      m.disc(x,25.001,.109,.447,5.77,0x747f83,8);
      m.rect(x,25.001,.47,.48,5.91);
      for(const s of sides){
        m.beam([x,5.38,25.001],[x+s*.768,5.841,25.001],.094,steel);
        m.box(x+s*.689,25.001,.522,.261,5.824,6.003,0xd0d6d0);
        m.box(x+s*.689,25.001,.57,.323,5.981,6.078,steel);
      }
    }
  }
  frame(m,-16.643,27.318,.82,()=>coach(m));
}

export function hamhungRail(m){
  hamhungSquare(m);
  m.frame(1.828,0,0,()=>{
    hamhungFace(m);
    hamhungReturns(m);
  });
  for(const s of sides){
    garden(m,s*43.68,28.771,8.126,3.377,s<0?30:40);
    tree(m,s*44.71,.201,28.31,s<0?6.93:7.91,s<0?27:28);
  }
}

// Rajin. The earlier red brick frontage and its two top projections
// predate the broad portico in the later views. This is the pink finish
// of the latter. The outer ends adjoin houses kept on the original map.
const rose=0xe6afb0,peach=0xedbcaf,coral=0x9e5548,porcelain=0xf8eee2;
function rajinEntrance(m){
  const z=17.84;
  m.box(0,7.577,20.122,20.526,-1.41,12.853,rose);
  m.box(0,-3.483,19.998,2.116,-1.49,5.273,rose);
  m.rect(0,6.764,21.428,23.146,13.791);
  m.box(0,7.614,21.071,21.548,12.697,13.047,snow);
  m.box(0,7.673,21.971,22.452,13.013,13.745,porcelain,0,0,0,0x8e8e83);
  m.box(0,7.713,22.216,22.663,13.736,13.944,coral,0,0,0,grey);
  if(m.near){
    m.box(0,7.681,22.326,22.769,13.951,14.082,porcelain,0,0,0,grey);
    for(let j=0;j<3;j++){
      m.box(0,7.696,21.282+.235*j,21.673+.25*j,13.035+j*.205,13.109+j*.205,j===0?0xc9897e:cream);
    }
    for(const x of [-8,-5.5,-3,-.5,2,4.5,7,9])m.box(x,7.694,.082,22.411,14.083,14.168,0x979993);
  }
  // The recessed casements flank three double doors. Leave all three
  // door positions clear for a player to approach from the square.
  m.box(0,17.906,8.799,.284,.09,3.622,sill);
  for(const s of sides){
    m.box(4.377*s,z+.201,.658,.526,.039,3.836,porcelain);
    m.box(9.84*s,z+.073,.796,.372,.068,12.771,porcelain);
    m.box(4.394*s,z+.141,.817,.383,3.737,12.761,cream);
    for(const x of [6.719,8.011])glass(m,s*x,z,.693,1.632,2.943,'small',true,0xc8beb6);
    // Two shadowed vertical panels, each divided twice with a warm
    // recessed bead. Their horizontal joints align across the clockless hall.
    const x=6.982*s;
    flat(m,x,z+.033,3.153,4.276,11.387,0xd59b90);
    flat(m,x,z+.086,3.002,4.37,11.303,peach);
    if(m.near){
      for(const t of sides){
        m.box(x+1.586*t,z+.139,.093,.197,4.286,11.489,t>s?0xd29284:0xe8baa9);
        m.box(x+1.48*t,z+.124,.043,.109,4.343,11.31,0xf6c9b7);
      }
      for(let i=0;i<4;i++){
        const h=4.31+i*2.347;
        m.box(x,z+.099,3.173,.152,h,h+.071,0xb67d76);
        m.box(x,z+.156,3.131,.073,h+.071,h+.119,0xf0c8b5);
      }
      // Fine joints in the limestone-toned surrounds.
      for(let j=1;j<=12;j++)for(const x of [4.391,9.831]){
        const h=1.461+j*.841;
        if(x<5&&h<3.99)continue;
        flat(m,x*s,z+.369,.712,h,h+.036,0xb4aea0);
      }
      m.box(9.196*s,18.025,.14,.248,.741,12.635,sill);
      m.box(9.196*s,18.028,.246,.311,.111,.885,grey);
      for(const y of [2.233,5.14,8.523,11.859])m.box(9.194*s,18.078,.221,.268,y,y+.084,0x8d9589);
    }
  }
  for(let i=-1;i<=1;i++)passengerDoors(m,2.616*i,18.069,2.137,.318,2.709,'lobby');
  m.box(0,17.949,7.644,.429,3.765,12.568,sill);
  for(let j=0;j<4;j++)flat(m,0,18.196,7.477,3.816+j*2.166,3.816+(j+1)*2.166,0xe3f0f1,j?'silver':'sign');
  picture(m,0,18.513,3.684,8.551,10.988,'pair');
  if(m.near){
    for(const s of sides){
      m.box(s*3.856,18.153,.089,.215,3.839,12.441,0x91a6a8);
      m.box(9.813*s,18.171,.899,.396,.252,.729,0xb6aea2);
    }
    m.box(0,18.046,19.384,.459,.191,.517,0xb5aaa2);
    m.box(0,18.038,20.612,.381,12.281,12.47,coral);
  }
  porch(m,0,12.24,17.672,20.675,3.445,3.884,porcelain);
  m.box(0,20.687,12.473,.148,3.627,3.896,coral);
  m.box(0,20.704,12.522,.173,3.856,3.938,0xf3d4ae);
  for(const s of sides)post(m,4.365*s,19.928,.494,.568,.312,3.461,cream);
  step(m,0,21.706,17.42,21.848,.2,0xb3ada2);
  step(m,0,20.819,17.487,21.41,.327,sill,0xd4cec1);
}
function rajinArcade(m,s){
  const end=s===-1?39.079:39.829,side=s===-1?-12.41:7.689;
  const a=Math.min(side,end*s),b=Math.max(side,end*s),mid=(a+b)*.5,w=b-a;
  const n=4,dx=w/n;
  m.box(mid,1.238,w,11.277,-1.366,4.872,peach);
  rect(m,a,b,-4.479,7.314,4.904);
  m.box(mid,2.798,w+.009,14.642,4.522,5.594,rose,0,0,0,grey);
  m.box(mid,2.831,w+.053,14.733,5.479,5.794,porcelain,0,0,0,grey);
  porch(m,mid,w-.273,6.759,9.976,3.714,4.22,porcelain);
  m.box(mid,9.945,w,.327,4.179,4.623,coral);
  m.box(mid,10.018,w,.367,4.233,4.418,0xbe7966);
  m.box(mid,10.067,w,.312,4.447,4.573,snow);
  if(m.near){
    m.box(mid,6.949,w,.327,.143,.567,0xada7a0);
    m.box(mid,6.928,w,.276,.532,.675,sill);
    for(const y of [3.926,4.841,5.461])m.box(mid,10.133,w-.094,.154,y,y+.102,sill);
    for(let j=0;j<3;j++)m.box(mid,8.064+j*.669,w-.28,.079,3.603,3.666,0xbeb6aa);
  }
  for(let j=0;j<=n;j++){
    const x=a+.393+(w-.806)*j/n;
    post(m,x,9.664,j===0||j===n?.607:.459,.572,.18,3.802,snow);
    if(j===n)continue;
    const u=a+dx*(j+.5);
    if((j===1&&s===-1)||(j===2&&s===1)){
      passengerDoors(m,u,6.884,2.104,.196,2.976,'lobby');
      if(m.near)for(const t of sides)glass(m,u+t*2.287,6.884,.984,1.182,2.981,'sash',false);
    }else {
      for(const k of sides){
        const x=u+k*dx*.215;
        glass(m,x,6.884,j===0?1.048:1.468,.915,3.034,j%2?'sash':'small',true,j%2?0xccd1c8:0xe1d3c9);
      }
      if(m.near)m.box(u,7.029,.196,.298,.614,3.564,0xe2aea1);
    }
  }
  step(m,mid,w-.019,6.715,10.655,.202,0xbdb6ac,0xcec8c0);
}
function rajinBack(m){
  m.box(0,-8.676,67.162,9.318,-1.19,5.653,0xe2b198,0,0,0,grey);
  m.rect(0,-8.638,67.437,9.981,5.749);
  m.box(0,-8.674,67.973,9.83,5.434,5.822,porcelain,0,0,0,grey);
  m.box(-2.45,-6.611,19.83,13.339,4.724,10.304,peach);
  m.box(-2.45,-6.415,20.541,14.116,10.27,10.631,snow,0,0,0,grey);
  frame(m,0,0,180,()=>{
    for(let j=-8;j<=8;j++){
      const x=j*3.779+.334;
      flat(m,x,13.427,2.175,1.049,3.262,0xd6d7ce,j%4?'sash':'lobby');
      if(m.near){
        m.box(x,13.478,2.432,.381,.897,1.047,sill);
        m.box(x-1.577,13.471,.461,.271,.223,5.409,porcelain);
      }
    }
    for(let j=-2;j<=2;j++)flat(m,2.453+j*3.482,13.372,2.318,6.618,9.455,0xd9e1d8,'sash');
    if(m.near)for(const y of [.632,3.578,4.397])m.box(0,13.477,67.418,.308,y,y+.195,sill);
  });
  for(const s of sides)frame(m,-2.45+s*10.078,7.57,-90*s,()=>{
    if(m.near){
      m.box(-s*5.974,.09,8.605,.164,.094,.694,0xb6aea3);
      for(const y of [.696,3.675,3.909])m.box(-s*5.975,.13,8.615,.232,y,y+.144,cream);
      for(const u of [3.842,5.919,7.964])m.box(-u*s,.046,.079,.081,.843,3.653,0xd69c92);
      m.box(-s*8.997,.074,.221,.16,.32,5.739,porcelain);
    }
    for(let j=-2;j<=2;j++){
      flat(m,j*3.893,.055,2.011,6.233,8.922,0xdedfd7,'sash');
      flat(m,j*3.893,.053,2.01,9.583,11.937,0xd0d4cf,'small');
      if(m.near){
        m.box(j*3.893,.111,2.315,.214,5.997,6.242,sill);
        m.box(j*3.893,.119,2.29,.244,9.467,9.569,cream);
      }
    }
    if(m.near)for(const y of [5.815,9.113,12.311])m.box(.04,.231,20.693,.391,y,y+.141,cream);
  });
}
function suitcaseCart(m,x,z,a){
  if(!m.near)return;
  frame(m,x,z,a,()=>{
    m.rect(0,0,2.713,1.612,1.446);
    for(const s of sides){
      m.box(0,s*.471,1.947,.099,.342,.467,steel);
      m.box(.918*s,0,.127,1.038,.326,.446,steel);
      m.beam([-.868,.362,s*.431],[-1.143,1.197,s*.431],.064,steel);
      for(const t of sides){
        const x=t*.676;
        m.box(x,s*.447,.19,.237,.19,.353,0x536765);
        if(s>0)m.beam([x,.243,-.51],[x,.243,.51],.217,dark,9);
      }
    }
    for(let j=0;j<3;j++)m.beam([-1.03-j*.044,.816+.163*j,-.441],[-1.03-j*.044,.816+.163*j,.441],.067,steel);
    for(let j=0;j<8;j++)m.box(-.768+j*.213,0,.181,1.016,.449,.531,j%2?0xaf8d64:0x9f805b);
    for(const side of sides)frame(m,0,0,side>0?0:180,()=>{
      for(const x of [-.676,.676]){
        circular(m,x,.245,.432,.165,.111,dark,12);
        circular(m,x,.245,.55,.071,.044,grey,8);
      }
    });
    for(const t of sides){
      const x=t*.438;
      m.box(x,.007,.768,.741,.536,.951,t>0?0x885b3c:0x74774f);
      m.box(x,.007,.789,.764,.881,.973,t>0?0xa58264:0x8e8e69);
      for(const u of sides)m.box(x+.223*u,.007,.054,.782,.542,.982,0xc1a06b);
    }
  });
}

export function rajinRail(m){
  court(m,.373,23.467,78.383,33.923,.08,0xb0a49e);
  if(m.near){
    // Larger panels are retained down the axis of the forecourt.
    for(const x of [-33.922,-24.742,-12.671,7.811,21.477,30.372]){
      cap(m,x,29.012,.105,21.992,.109,0x90847d);
      cap(m,x+.154,29.012,.113,21.992,.102,0xc6b9b1);
    }
    for(const z of [23.129,31.252,38.736])cap(m,.376,z,78.183,.082,.106,0xa29389);
  }
  m.frame(-2.45,0,0,()=>rajinEntrance(m));
  for(const s of sides)rajinArcade(m,s);
  rajinBack(m);
  // A small public railing and baggage trolley stand out of the main
  // pedestrian route. Their details and the benches are interpretive.
  suitcaseCart(m,-22.659,14.283,-16);
  suitcaseCart(m,24.25,13.887,25);
  for(const s of sides){
    bench(m,s*32.15,11.849);
    garden(m,s*36.78,34.781,4.321,3.371,s<0?34:37);
    tree(m,s*37.33,.206,34.682,s<0?6.412:7.068,s<0?33:36);
    if(m.near){
      const x=s*32.772;
      for(let j=0;j<5;j++){
        const u=x-.984+j*.486;
        m.box(u,16.108,.093,.077,.073,1.02,steel);
        m.box(u,16.108,.123,.13,.085,.168,grey);
      }
      for(const y of [.375,.929])m.box(x,16.108,2.217,.09,y,y+.084,steel);
      m.rect(x,16.108,2.322,.18,1.041);
    }
  }
}

// Tokwon. The H plan follows w761714966. The low garden elevation
// has a central oriel, a circular attic opening and paired fanlights.
// The opposite side is plainer in the historic view over the seminary.
const brickRed=0x8d4937,ember=0x773825,stone=0xbaa991,roofGrey=0x51595b;
function brickwork(m,x,z,w,y,t,shade=0xffffff) {
  if(!m.near)return;
  const cols=Math.ceil(w/5.1),rows=Math.ceil((t-y)/3.57);
  for(let i=0;i<cols;i++)for(let j=0;j<rows;j++) {
    const a=x+w*((i+.5)/cols-.5);
    flat(m,a,z,w/cols,y+(t-y)*j/rows,y+(t-y)*(j+1)/rows,shade,'brick');
  }
}
function fan(m,x,z,w,y,t,kind='double',stonework=false){
  const portal=kind==='portal',h=t-y,r=w*.493,s=t-r,sz=portal?.26:stonework?.159:.119;
  if(!m.near){
    flat(m,x,z+.176,w,y,t,0xffffff,kind);
    return;
  }
  const [cell,x0,y0,x1,y1]=art[kind];
  const v0=(kind==='triple'?137.5:kind==='narrow'?125.5:129.5);
  const a=x-r,b=x+r,d=z+.153;
  const mark=(u,v)=>uv([x0+(x1-x0)*(u-a)/(2*r),v0-(v-s)*(v0-y0)/r]);
  const pos=(i,k,n=10)=>[x+cos(i*PI/n)*k,s+sin(i*PI/n)*k];
  m.face([a,y,d],[b,y,d],[b,s,d],[a,s,d],0xffffff,cell,[[x0,y1],[x1,y1],[x1,v0],[x0,v0]].map(uv));
  const masonry=portal?0xc2ab8e:stonework?0xb7876c:0x723a31;
  const rim=portal?0xe5d7bd:stonework?0xceae91:0xaa6a51;
  const n=portal?16:10;
  for(let j=0;j<n;j++){
    const p=pos(j,r,n),q=pos(j+1,r,n);
    const edge=(v,g)=>[v[0],v[1],g];
    m.tri([x,s,d],edge(p,d),edge(q,d),0xffffff,cell,[mark(x,s),mark(...p),mark(...q)]);
    const a=pos(j,r+sz,n),b=pos(j+1,r+sz,n);
    const u=portal?.354:.217;
    const bright=j%2===0?1.094:.913;
    m.face(edge(p,d),edge(q,d),edge(q,z+u),edge(p,z+u),tint(ember,.795));
    m.face(edge(q,z+u),edge(p,z+u),edge(a,z+u),edge(b,z+u),tint(masonry,bright));
    if(stonework||portal)m.face(edge(a,z+u),edge(b,z+u),edge(b,z+.031),edge(a,z+.031),rim);
  }
  for(const u of sides){
    const xx=x+u*(r+sz*.5);
    flat(m,xx,z+.219,sz,y,s,portal?stone:masonry);
    if(portal||stonework){
      m.box(xx,z+.158,sz,.286,y-.054,s,portal?stone:masonry);
      m.box(xx,z+.174,sz+.133,.393,s-.144,s+.046,rim);
      if(portal){
        for(let j=0;j<5;j++)m.box(xx,z+.201,sz+.046,.302,y+j*.408,y+j*.408+.334,tint(stone,1+.043*(j%2)));
        m.box(x+.119*u,z+.234,.071,.172,y+.653,y+1.139,0xb9964d);
      }
    }
  }
  if(!portal)m.box(x,z+.162,w+.391,.433,y-.148,y+.012,stonework?stone:0xa78466);
  if(stonework||portal){
    const b=portal?.184:.111;
    m.face([x-b*.69,t-.035,z+.389],[x+b*.69,t-.035,z+.389],[x+b,t+sz+.111,z+.389],[x-b,t+sz+.111,z+.389],rim);
    m.box(x,z+.171,b*1.32,.391,t+.022,t+sz+.069,masonry);
    const c=portal?0x684329:0xebdfc7;
    m.box(x,z+.193,w,.065,s-.053,s+.017,c);
    for(const f of [-.176,.176]){
      const xx=x+f*w;
      m.box(xx,z+.177,.053,.069,y+.033,s-.062,c);
    }
  }
}
function eave(m,x,z,w,y) {
  if(!m.near)return;
  m.box(x,z+.177,w+.111,.407,y-.509,y-.427,0xae7352);
  m.box(x,z+.186,w+.217,.469,y-.304,y-.162,ember);
  m.box(x,z+.234,w+.432,.617,y-.164,y-.068,0xab795b);
  const count=Math.round(w/.488);
  for(let i=0;i<count;i++){
    const u=x+w*((i+.5)/count-.5);
    flat(m,u,z+.253,.204,y-.417,y-.313,i%2?0x663225:0x76402d);
  }
}
function reveal(m,w,base,z,center=0){
  if(!m.near)return;
  brickwork(m,center,z+.038,w,base,11.436);
  eave(m,center,z,w,11.443);
  m.box(center,z+.061,w+.141,.215,base-.206,base,stone);
  m.box(center,z+.072,w+.051,.093,base+.122,base+.193,0xad6954);
  m.box(center,z+.101,w+.017,.166,6.371,6.491,0x753624);
  m.box(center,z+.084,w+.05,.213,6.524,6.613,0xba7859);
  const n=Math.round(w/.901),k=Math.ceil(base/.414);
  for(let j=0;j<k;j++){
    const h=base*j/k;
    flat(m,center,z+.044,w,h,h+.028,0x8a8272);
    for(let i=0;i<n;i++){
      const x=center+w*((i+.276+.456*(j%2))/n-.5);
      flat(m,x,z+.051,.027,h+.035,h+base/k-.042,0x807567);
    }
  }
}
function pipes(m,x,z,y=0){
  if(!m.near)return;
  m.disc(x,z+.349,.069,y+.417,11.489,0x727a76,7);
  m.beam([x,y+.451,z+.349],[x,y+.274,z+.636],.153,steel,7);
  for(const h of [1.38,4.42,7.46,10.487])m.box(x,z+.346,.196,.204,h,h+.091,0x59605e);
}
function artslope(m,a,b,c,d,col,detail=true){
  if(!m.near||!detail){m.face(a,b,c,d,col);return;}
  const point=(p,q,s)=>p.map((v,i)=>v+s*(q[i]-v));
  const n=Math.ceil(hypot(a[0]-b[0],a[2]-b[2])/3.474);
  for(let i=0;i<n;i++){
    const t=i/n,r=(i+1)/n;
    image(m,'roof',point(a,b,t),point(a,b,r),point(d,c,r),point(d,c,t),0xe7e4d9);
  }
}
function hipped(m,x,z,w,d,y,t,rise){
  m.box(x,z,w,d,y-.251,y,0x443934);
  for(const s of sides){
    const u=x+s*w*.5,v=x+s*(w*.5-rise),a=z-d*.5,b=z+d*.5;
    m.tri([u,y,a],[v,t,z],[u,y,b],roofGrey);
    artslope(m,[x-w*.5,y,z+s*d*.5],[x+w*.5,y,z+s*d*.5],[x+w*.5-rise,t,z],[x-w*.5+rise,t,z],roofGrey);
    if(m.near){
      for(const h of [a,b])m.beam([u,y+.051,h],[v,t+.051,z],.163,0x717576,6);
      m.box(x,z+s*(d*.5-.034),w,.15,y-.159,y+.03,0x616b69);
    }
  }
  if(m.near)m.box(x,z,w-2*rise+.12,.267,t-.075,t+.096,0x6b726d);
}
function pediment(m,x,z,w,y,t,depth,small=false) {
  const a=x-w*.5,b=x+w*.5;
  m.tri([a,y,z],[b,y,z],[x,t,z],brickRed);
  for(const u of [a,b]){
    artslope(m,[u,y-.07,z+.22],[u,y-.07,z-depth],[x,t+.179,z-depth],[x,t+.179,z+.22],roofGrey,!small);
    if(!m.near)continue;
    m.beam([u,y-.02,z+.174],[x,t+.172,z+.174],small?.156:.271,0x504d46);
    m.beam([u,y-.032,z+.319],[x,t+.177,z+.319],small?.095:.176,small?0xc2aba0:0xe6d7b8);
    m.beam([x+(u-x)*.862,y+.061,z+.216],[x,t-.321,z+.216],small?.091:.114,0xbc875e);
  }
  if(!m.near)return;
  m.box(x,z+.026,w,.231,y-.156,y+.039,0xc3a785);
  const r=small?.464:.729,cy=y+(t-y)*(small?.392:.41);
  circular(m,x,cy,z+.045,r+.151,.143,0x784737);
  circular(m,x,cy,z+.197,r,.069,0x263941);
  hoop(m,x,cy,z+.273,r+.08,.119,0xc6986c);
  const n=small?3:6;
  for(let j=0;j<n;j++){
    const a=PI*j/n,q=r-.064;
    m.beam([x+q*cos(a),cy+q*sin(a),z+.297],[x-q*cos(a),cy-q*sin(a),z+.297],small?.041:.047,sill);
  }
  hoop(m,x,cy,z+.337,r*.42,.051,cream,14);
}
function chimney(m,x,z,y,t) {
  m.box(x,z,.693,.805,y,t,brickRed);
  m.box(x,z,.821,.963,t-.335,t+.056,stone,0,0,0,shadow);
  if(!m.near)return;
  m.box(x,z,.839,.945,t-.579,t-.451,ember);
  m.box(x,z,.814,.914,t-.162,t-.074,0x9f7d60);
  cap(m,x,z,.417,.571,t+.074,dark);
}
function dormer(m,x,z,y,w){
  if(!m.near)return;
  const h=y+1.122;
  m.box(x,z-.709,w,1.487,y,h,ember);
  flat(m,x,z+.083,w-.232,y+.063,h,cream,'narrow');
  for(const s of sides){
    m.beam([x+s*(w*.5+.123),h,z+.189],[x,h+.637,z+.189],.133,sill);
    m.box(x+s*(w*.5-.049),z+.112,.112,.137,y+.079,h,sill);
    m.face([x+s*(w*.5+.063),h+.038,z+.198],[x+s*(w*.5+.063),h+.038,z-1.876],
      [x,h+.704,z-1.876],[x,h+.704,z+.198],roofGrey);
  }
  m.tri([x-w*.5,h,z+.041],[x+w*.5,h,z+.041],[x,h+.615,z+.041],brickRed);
}

// White basement, brick courses, contrasting frames and the shaded
// inner return of each wing. The eight to ten side openings are counted
// independently of the three groups on each projecting end.
function semWing(m,s){
  const x=s<0?-18.264:18.482,w=s<0?9.886:9.128;
  const back=-19.039,front=s<0?18.343:18.156,d=front-back,z=(back+front)*.5;
  const base=2.087;
  m.box(x,z,w,d,-2.771,base,0xd0c1ab);
  m.box(x,z,w,d,base,11.271,brickRed);
  m.rect(x,z,w+1.422,d+1.224,12.098);
  frame(m,x,z,90,()=>hipped(m,0,0,d+1.057,w+1.128,11.481,14.239,4.783));
  for(const face of sides)frame(m,x,face>0?front:back,face>0?0:180,()=>{
    reveal(m,w,base,0);
    if(face>0) {
      for(let j=-1;j<=1;j++){
        const u=w*j*.296,kind=j?'narrow':'double',a=j?1.15:1.423;
        fan(m,u,0,a,3.099,5.718,kind,!j);
        fan(m,u,0,a,7.38,10.188,kind,!j);
      }
      if(m.near){
        for(const a of sides)for(const b of sides){
          for(const y of [2.948,7.234]){
            const u=w*a*.296+b*.562;
            m.box(u,.211,.088,.156,y+.08,y+2.197,0xbf947c);
          }
        }
        for(let j=0;j<4;j++)flat(m,w*(j-1.5)*.201,.088,.507,.652,1.446,0x948f82,'narrow');
        for(const u of sides)m.box(u*w*.474,.067,.187,.198,2.048,11.11,0x884835);
      }
      // Small round attic light sits in the gablet at the hip.
      pediment(m,0,.342,w*.592,11.294,13.663,5.463,true);
    }else if(m.near){
      for(let j=-1;j<=1;j++){
        if(s<0)for(const y of [3.148,7.572])flat(m,w*j*.273,.137,1.13,y,y+2.311,0xe8e1d6,'narrow');
      }
    }
  });
  frame(m,x+w*.5*s,z,-s*90,()=>{
    reveal(m,d,base,0);
    for(let j=0;j<10;j++){
      const u=(j-4.5)*(d-1.604)/10,k=j===4||j===5;
      for(const y of [3.117,7.374])fan(m,u,0,k?1.517:1.281,y,y+2.433,k?'double':'narrow',k);
      if(m.near&&z-u*s>1.41){
        flat(m,u,.116,.692,.59,1.378,0xe4ded6,'small');
        m.box(u,.179,.847,.302,.489,.604,0xb4ac96);
      }
    }
    for(const t of sides)pipes(m,t*(d*.5-.451),0,t*s>0?1.658:0);
  });
  for(const side of sides)frame(m,x-s*w*.5,side<0?-13.8:13.949,s*90,()=>{
    const depth=side<0?10.249:8.369;
    reveal(m,depth,base,0);
    for(const i of sides){
      const u=i*depth*.213;
      fan(m,u,0,1.475,3.051,5.644,'double');
      fan(m,u,0,1.474,7.442,10.063,'double');
      if(m.near&&side>0)flat(m,u,.114,.717,.565,1.495,0xc5b59b,'small');
    }
  });
  chimney(m,x-s*.739,z+7.213,13.064,15.722);
  if(m.near)chimney(m,x+s*1.011,z-9.523,12.779,15.188);
}

function semGardenFace(m) {
  const base=2.087;
  reveal(m,27.49,base,9.629);
  const front=10.56,w=7.622;
  m.box(0,9.893,w,1.334,-1.677,base,0xd2c1a9);
  m.box(0,9.893,w,1.334,base,11.674,brickRed);
  m.rect(0,10.31,w+1.173,2.028,11.653);
  brickwork(m,0,front+.038,w,base,11.693);
  pediment(m,0,10.689,w+.341,11.654,16.273,10.323,false);
  fan(m,0,front,2.072,1.923,5.475,'portal',true);
  fan(m,0,front,1.994,7.289,10.542,'triple',true);
  if(m.near){
    m.box(0,10.627,w+.138,.221,6.313,6.477,0x723529);
    m.box(0,10.758,w+.311,.389,6.442,6.591,0xc19873);
    m.box(0,10.773,w+.463,.338,10.902,11.065,0x874631);
  }
  for(const s of sides){
    for(const y of [3.102,7.319])fan(m,s*2.474,front,1.126,y,y+2.531,'narrow');
    if(m.near){
      m.box(s*3.562,10.652,.427,.384,-.148,2.183,0xb9a98a);
      m.box(s*3.562,10.657,.419,.372,2.17,11.486,0x7b392c);
      m.box(s*2.567,10.621,2.382,.237,1.904,2.071,stone);
      m.box(s*3.558,10.741,.571,.477,2.082,2.393,0xb08a6a);
      m.box(s*3.573,10.733,.632,.469,11.263,11.671,0xb18569);
      // Shallow stone returns make the depth of the round-headed door
      // visible from the foot of the approach.
      m.box(s*1.397,10.782,.195,.458,1.91,3.932,0xc7a881);
      m.box(s*1.387,10.841,.386,.624,3.891,4.066,0xe4ceb2);
      m.box(s*1.384,10.893,.432,.653,1.846,2.303,0xd0b395);
    }
    for(const x of [5.706,8.891,12.067]){
      for(const y of [3.088,7.412])fan(m,x*s,9.63,1.398,y,y+2.54,'double');
      if(m.near){
        flat(m,x*s,9.721,.671,.682,1.463,0xd6c6b1,'small');
        m.box(x*s,9.844,.842,.374,.583,.679,0x97846a);
      }
    }
    pipes(m,4.307*s,9.658);
    dormer(m,s*7.749,7.412,12.259,1.431);
  }
}
function semGardenSteps(m) {
  // Ten risers are divided equally. Sweep both kerbs to the landing
  // so that a player beside the steps cannot fall off a high tread.
  step(m,0,4.064,10.433,12.189,1.929,0xac9b84,0xd0c2a8);
  for(let j=1;j<=9;j++){
    const a=12.155+(j-1)*.411,b=a+.447;
    step(m,0,4.083,a,b,1.929-.185*j,0x998873,j%2?0xbeb19c:0xc8bba8);
  }
  for(const side of sides){
    const x=2.184*side;
    m.rect(x,13.367,.554,5.842,2.451);
    m.box(x,11.36,.474,1.739,-.29,2.218,0x9b8871);
    m.box(x,11.357,.526,1.787,2.218,2.367,0xc3ac8c);
    const p=[12.156,15.926],h=[2.281,.558];
    for(const s of sides){
      const a=x+s*.229;
      m.face([a,-.271,p[0]],[a,-.27,p[1]],[a,h[1],p[1]],[a,h[0],p[0]],0x9e8870);
    }
    m.face([x-.247,h[0],p[0]],[x+.247,h[0],p[0]],[x+.247,h[1],p[1]],[x-.247,h[1],p[1]],0xbea789);
    m.beam([x,2.322,p[0]],[x,.603,p[1]],.151,0xcbb997);
    m.box(x,15.776,.591,.742,-.22,.626,0xac9b7d);
    m.box(x,15.767,.647,.781,.61,.776,0xcab396);
    if(m.near){
      for(let j=0;j<6;j++){
        const z=12.496+.544*j,h=2.031-.255*j;
        m.box(x,z,.495,.037,.113,h,0x87745f);
      }
    }
  }
}
function semReturn(m) {
  reveal(m,27.171,2.087,8.598);
  m.box(0,8.754,6.881,.743,-1.671,11.482,brickRed);
  m.rect(0,8.97,7.231,1.377,11.545);
  brickwork(m,0,9.151,6.881,2.042,11.422);
  for(let j=-1;j<=1;j++){
    fan(m,j*2.103,9.134,1.283,7.311,10.079,'narrow');
    if(j)fan(m,j*2.103,9.134,1.277,3.154,5.654,'narrow');
    else fan(m,0,9.134,1.633,1.721,4.932,'portal');
    dormer(m,j*2.17,8.133,11.882,1.438);
  }
  // Modest shed over the upper garden door in the reverse elevation.
  m.box(0,10.101,3.273,2.684,5.257,5.416,roofGrey);
  cover(m,0,10.101,3.51,2.846,4.944,5.993);
  m.tri([-1.648,5.404,11.436],[1.648,5.404,11.436],[0,5.959,11.436],ember);
  for(const side of sides){
    post(m,1.361*side,11.126,.171,.188,1.675,5.319,0x5d4e42);
    m.face([1.681*side,5.379,11.554],[1.681*side,5.379,8.926],
      [0,5.998,8.926],[0,5.998,11.554],roofGrey);
    if(m.near)m.beam([1.684*side,5.394,11.547],[0,5.968,11.547],.106,sill);
    for(const x of [5.883,8.793,11.849]){
      flat(m,x*side,8.73,1.252,3.199,5.633,0xd2c6b8,'small');
      flat(m,x*side,8.731,1.252,7.456,9.973,0xd5cabb,'small');
    }
    pipes(m,side*3.73,8.659,1.535);
    dormer(m,side*7.966,6.623,12.536,1.18);
  }
}

function seminary(m) {
  const w=27.632;
  m.box(.341,.528,w,18.21,-2.761,2.087,0xc9baa3);
  m.box(.341,.528,w,18.21,2.087,11.269,brickRed);
  m.rect(.341,.528,w+.313,19.359,11.411);
  hipped(m,.341,.527,w+3.734,19.372,11.47,15.927,2.683);
  for(const s of sides) {
    semWing(m,s);
    for(const z of [-1.656,4.188])chimney(m,.361+s*10.293,z,13.684,16.269);
  }
  m.frame(.341,0,0,()=>{
    semGardenFace(m);
    semGardenSteps(m);
  });
  m.frame(.341,0,PI,()=>semReturn(m));
}

// Evergreen boughs stay on the permanent stream. The fine brown forks
// of the neighbouring deciduous trees remain visible after leaf fall.
function fir(m,x,y,z,h,k){
  const bark=0x674f40,p=[x,y-.793,z],t=[x+.266,y+h*.946,z-.111];
  const limb=(a,r,v)=>[x+.244+r*cos(a),y+h*v,z-.11+r*sin(a)];
  m.rect(x,z,.598,.609,y+h*.98);
  m.rect(x,z,h*.443,h*.451,y+h,y+h*.327);
  if(m.near){
    const q=limb(0,0,.476);
    bough(m,p,q,.246,.167,bark);bough(m,q,t,.179,.062,bark);
  }else m.beam(p,t,.349,bark,3);
  const levels=m.near?9:4;
  for(let j=0;j<levels;j++){
    const u=j/(levels-1),w=h*(.171-.112*u),a=k+j*2.38;
    const v=.414+u*.517,col=[0x345848,0x415f47,0x446847,0x3d604c][(k+j)%4];
    if(m.near){
      const q=limb(a,w*.639,v+.011),r=limb(a+.061,w*(.866+.217*variable(k+j)),v+.043);
      bough(m,limb(a,.014,v-.063),q,.097,.049,bark);
      bough(m,q,r,.048,0,bark);
      crown(m,...r,w*.843,h*(.047+.013*u),w*.723,k+j,col);
      const s=limb(a+2.407,w*.751,v+.019);
      bough(m,limb(a,0,v-.043),s,.097,.037,bark);
      crown(m,...s,w*.775,h*.05,w*.732,k-j,0x456444);
    }
    crown(m,x+.133,y+h*v,z,w*(m.near?.706:1.18),h*(m.near?.087:.123),w*.821,k*j,col);
  }
}
// Elevation sections sampled on the graded game terrain. Each row
// records the local north-south offset in metres and five ground heights
// in centimetres across a 2.4 m walk. Walking uses the slope underneath.
function hillside(m,s) {
  if(!m.near)return;
  const sections=s<0?[
    [-21.3,170,170,170,170,170],[-13.7,169,170,170,170,170],[-13.4,165,170,170,170,170],
    [-13,161,165,169,170,170],[-12.6,157,161,165,169,170],[-12.2,152,156,161,165,169],
    [-4.8,71,75,80,84,88],[-3.3,55,59,63,66,68],[-1.8,43,42,44,46,48],
    [-1.4,39,38,39,41,43],[-1,37,37,35,36,38],[-0.7,36,37,35,33,34],
    [-0.3,34,36,34,32,30],[2.8,24,25,27,25,23],[5.5,15,16,18,19,17],
    [8.3,5,7,8,9,11],[10.2,0,0,2,3,4],[11.1,0,0,0,0,1],
    [19.7,0,0,0,0,0]
  ]:[
    [-21.3,170,170,170,170,170],[-10.8,170,170,170,170,169],[-10.5,170,170,170,170,164],
    [-10.1,170,170,170,164,159],[-9.7,170,169,164,158,153],[-9.3,169,164,158,153,147],
    [-4.5,101,95,90,84,79],[-1.8,62,56,51,46,50],[0.9,23,18,13,16,20],
    [1.7,12,6,4,9,15],[2.3,3,0,0,6,11],[2.6,0,0,0,4,9],
    [3.4,0,0,0,0,5],[4.3,0,0,0,0,0],[19.7,0,0,0,0,0]
  ];
  const at=(i,j)=>[(24.3+j*.6)*s,.04+sections[i][j+1]*.01,sections[i][0]];
  for(let i=1;i<sections.length;i++){
    for(let j=0;j<4;j++){
      m.face(at(i-1,j),at(i-1,j+1),at(i,j+1),at(i,j),0xb9a687);
    }
    for(const j of [0,4]){
      const p=at(i-1,j),q=at(i,j);
      const edge=([x,y,z])=>[x+s*(j?.216:-.216),y-.155,z];
      m.face(p,q,edge(q),edge(p),0xa18c6c);
    }
  }
}

function semGround(m){
  // Main approach, three cross paths and two narrow margins on the
  // long elevations. Exterior paths are approximate within this terrace.
  const tan=0xb49b79;
  court(m,.345,14.689,26.078,9.982,.08,tan);
  court(m,.145,21.273,51.955,3.176,.079,tan);
  court(m,.349,29.304,3.863,12.862,.072,0xbca68b);
  court(m,.336,-11.445,4.218,3.909,1.698,tan);
  court(m,.351,-15.085,14.467,3.457,1.766,tan);
  court(m,.32,-19.665,3.167,5.732,1.773,tan);
  court(m,.021,-22.471,51.798,2.353,1.778,tan);
  for(const s of sides){
    hillside(m,s);
    const x=.34+8.021*s;
    m.box(x,14.281,6.651,6.891,-.221,.187,0x968a76);
    m.turf(()=>cap(m,x,14.281,6.454,6.67,.207,0x7b8748));
    m.tread(x,14.281,6.651,6.891,.209);
    for(const i of [-2,-1,0,1,2])scrub(m,x+i*1.073,.204,11.903+variable(i+s)*.38,.741+variable(2*i)*.178,i+7);
    for(const t of sides)scrub(m,x+2.293*t,.204,16.548,.825,13+t);
    if(m.near) {
      if(s===1)for(let i=1;i<=7;i++){
        cap(m,.336,23.428+1.578*i,3.541,.037,.094,0x8d7963);
      }
      for(let j=0;j<11;j++){
        const u=(3.353+1.924*j)*s;
        cap(m,u,21.269,.038,2.982,.101,0x887461);
      }
      for(let j=0;j<9;j++){
        const u=(3.571+2.236*j)*s;
        m.box(u,22.835,2.197,.159,-.08,.124,0xb8a58a);
      }
    }
  }
  for(const [x,z,h,k] of [[-21.69,27.331,9.23,13],[22.842,25.207,8.43,16],[-11.42,29.527,7.63,41],
    [19.93,32.47,8.947,32],[-9.562,-14.018,7.871,39],[10.043,-13.032,8.6,44]])tree(m,x,z<0?1.681:.079,z,h,k,true);
  for(const [x,z,h,k] of [[-19.13,31.264,13.98,6],[25.68,32.663,12.89,8],[-15.917,-24.244,13.59,8],
    [16.121,-25.621,15.149,18]])fir(m,x,z<0?1.722:.04,z,h,k);
}

export function tokwonHall(m){
  semGround(m);
  seminary(m);
}
