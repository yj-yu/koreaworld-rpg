// Original tram models. Red and ivory articulated cars in Pyongyang,
// single cars in cream and red or white and teal. Approximate
// dimensions. Local +X is forward. Z is positive on the door side.
import { chongjinCar } from './chongjin-car.mjs';
import { writeFileSync } from 'node:fs';
import { deflateRawSync, inflateRawSync } from 'node:zlib';
import { unpackCars } from '../../public/app-ext/north-world.js';
import { detailPlanes, packModels, PI, sin, cos } from './model-kit.mjs';
// --detail writes the finer near model for medium graphics and above.
const fine=process.argv.includes('--detail');

const cream=0xf2eadd, black=0x212933;
const silver=0xbec4c0, dark=0x36424b, sides=[-1,1];

function wheel(m,x,side){
  const z=side*.81;
  // The dark tread still has depth. A circular hub, tyre, wheel bolts
  // and axle cap share the same small patch of the body texture.
  const n=m.near?(fine?24:16):8;
  m.beam([x,.34,z],[x,.34,z-side*.19],.68,black,n);
  if(m.near){
    m.beam([x,.34,z-side*.15],[x,.34,z-side*.2],.74,dark,n);
    if(side>0)m.beam([x,.34,-.62],[x,.34,.62],.14,dark,fine?10:6);
    m.beam([x,.34,z],[x,.34,z+side*.06],.2,0x6b7376,fine?12:8);
  }
  const step=2*PI/n,r=.34/cos(step/2);
  const pt=t=>[x+cos(t)*r,.34+sin(t)*r,z];
  const uv=t=>[.5+cos(t)*.5,.5+sin(t)*.5];
  for(let i=0;i<n;i++){
    const a=(i+.5)*step,b=a+step;
    m.tri([x,.34,z],pt(a),pt(b),0xffffff,10,[[.5,.5],uv(a),uv(b)]);
  }
}

// A diamond collector. Only the front one is raised. Its shoe spans
// the line laid at 5.39 m. The second one is folded against the roof.
function pickup(m,x,h,down=false){
  m.box(x,0,1.8,1.16,h,h+.1,dark);
  const top=down?h+.38:5.39, joint=(top+h+.18)/2;
  for(const s of sides){
    const z=s*.41;
    for(const e of sides){
      const a=[x+e*.4,h+.18,z],k=[x+e*(down?1.39:1),joint,z];
      m.beam(a,k,.06,black);
      m.beam(k,[x,top-.08,z],.05,dark);
      if(m.near){
        for(let k=0;k<3;k++)m.disc(x+e*.4,z,k%2?.05:.085,h+.08+k*.05,h+.13+k*.05,0x85513d,fine?10:6);
        m.beam([x+e*.4,h+.18,-.41],[x+e*.4,h+.18,.41],.05,dark,fine?8:5);
        m.beam([k[0],joint,-.41],[k[0],joint,.41],.05,black,fine?8:5);
        m.beam(k,[k[0],joint,0],.033,0x565f64);
        m.beam(k,[x+.04*e,top-.09,0],.028,black);
      }
    }
    if(m.near)m.beam([x,top,.73*s],[x,top-.14,.98*s],.039,dark);
  }
  m.box(x,0,.16,1.51,top-.09,top+.025,dark);
  if(!m.near)return;
  // Base rails, raising springs and the pair of contact strips.
  for(const s of sides){
    m.beam([x-.86,h+.13,s*.5],[x+.86,h+.13,s*.5],.07,0x565f64,fine?8:5);
    m.beam([x-.34,h+.2,s*.16],[x+.34,h+.2,s*.16],.09,0x6b7376,fine?10:6);
    m.box(x+s*.055,0,.05,1.36,top+.02,top+.045,black);
  }
}

// Trim shared by the sections. Rolled eaves and sills soften the edges
// of the shell. Each window gets a standing rubber and a vent bar.
function eaves(m,a,b,w,h,col){
  if(!m.near)return;
  for(const s of sides){
    m.beam([a,h-.03,s*(w-.03)],[b,h-.03,s*(w-.03)],.17,col,fine?12:8);
    m.beam([a,h-.12,s*(w+.03)],[b,h-.12,s*(w+.03)],.045,0x9fa7a3,fine?6:4);
  }
}
function pane(m,s,x,u,y,t,z,col=black){
  if(!m.near)return;
  if(x>u)[x,u]=[u,x];
  for(const v of [x,u])m.box(v,s*z,.05,.07,y,t,col);
  for(const v of [y,t])m.box((x+u)/2,s*z,u-x+.05,.07,v-.025,v+.025,col);
}
// Welded truck frame with primary springs, axle caps and a track brake.
function truckTrim(m,x,wheelbase){
  if(!m.near)return;
  for(const s of sides){
    m.beam([x-wheelbase-.3,.46,s*.97],[x+wheelbase+.3,.46,s*.97],.15,dark,fine?8:5);
    m.box(x,s*.97,.72,.07,.1,.2,0x4b5458);
    for(const e of sides){
      const u=x+e*wheelbase;
      m.beam([u,.34,s*.9],[u,.34,s*1.05],.24,0x565f64,fine?14:8);
      m.beam([u,.34,s*1.05],[u,.34,s*1.08],.13,silver,fine?10:6);
      m.beam([x+e*.44,.2,s*.99],[x+e*.44,.4,s*.99],.05,black,fine?6:4);
      for(let k=0;k<4;k++)m.disc(u-e*.26,s*.99,k%2?.045:.075,.42+.05*k,.47+.05*k,k%2?dark:0x6b7376,fine?10:6);
    }
  }
}
function roofUnit(m,x,l,w,y,t,col){
  // Louvres along both sides, lid seams and lifting eyes.
  if(!m.near)return;
  const n=Math.round(l/.22);
  for(const s of sides){
    for(let i=0;i<n;i++)m.box(x-l/2+(i+.5)*l/n,s*w*.5,l/n*.55,.05,y+.06,t-.07,0x5b666a);
    m.beam([x-l/2,t,s*w*.5],[x+l/2,t,s*w*.5],.05,col,fine?8:5);
    m.beam([x+s*l/2,t,-w*.5],[x+s*l/2,t,w*.5],.05,col,fine?8:5);
    m.disc(x+s*l*.24,0,w*.25,t,t+.04,0x4b5458,18);
    m.disc(x+s*l*.24,0,w*.08,t+.03,t+.07,silver,fine?10:6);
    for(let k=0;k<4;k++){const a=k*PI/4,r=w*.24;m.beam([x+s*l*.24-r*cos(a),t+.05,-r*sin(a)],[x+s*l*.24+r*cos(a),t+.05,r*sin(a)],.03,0x778084,4);}
  }
}

// The 2019 design has sliding pairs with dark glass. Keep its two
// door panels in the top of cell 7, above the fleet number.
function slider(m,a,b,z){
  const at=(i,y)=>[a+(b-a)*i/2,y,z];
  const leaves=()=>{
    for(let j=0;j<2;j++){
      const u=j/2,v=(j+1)/2;
      m.face(at(j,.36),at(j+1,.36),at(j+1,2.82),at(j,2.82),0xffffff,7,
        [[u,.3125],[v,.3125],[v,1],[u,1]]);
    }
  };
  if(m.near&&z>0)m.moving([a,0,z],[1,0,0],0,leaves);
  else leaves();
}

// A three-leaf door has one hinged pair and a single leaf. A wide
// door has two pairs. The motion range holds only the visible panels.
// No extra pass is needed for a platform or for the closed model.
function entrance(m,a,b,z,n){
  const at=(i,y)=>[a+(b-a)*i/n,y,z];
  m.moving([a,0,z],[0,1,0],0,()=>{
    for(let j=0;j<n;j++){
      const u=j/n,v=(j+1)/n;
      m.face(at(j,.36),at(j+1,.36),at(j+1,2.8),at(j,2.8),0xffffff,n===3?8:9,
        [[u,0],[v,0],[v,1],[u,1]]);
    }
  });
}

// Leave the platform side open at the doorways. The two recessed
// steps and vestibule only need to exist when the leaves can move.
function bodywork(m,a,b,w,low,y,t,h,body,cuts){
  const side=(lo,hi,z,u,v,col,cell=0)=>
    m.face([u,lo,z],[v,lo,z],[v,hi,z],[u,hi,z],col,cell);
  function section(u,v,z){
    side(low,y,z,u,v,cream);
    side(y,t,z,u,v,body);
    side(t,h,z,u,v,cream);
  }
  section(b,a,-w);
  let last=a;
  for(const [x,u] of cuts){
    if(x>last)section(last,x,w);
    side(2.8,h,w,x,u,cream);
    last=u;
    if(!m.near)continue;
    const back=w-.57;
    side(.64,2.8,back,x,u,0xffffff,15);
    for(const f of [x,u])
      m.face([f,.32,w],[f,.32,back],[f,2.82,back],[f,2.82,w],dark);
    for(const i of [0,1]){
      const z=w-.17-i*.2,y=.36+i*.17;
      side(y,y+.17,z,x,u,0x777065);
      m.face([x,y+.17,z],[u,y+.17,z],[u,y+.17,z-.21],[x,y+.17,z-.21],0xb5ac94);
    }
  }
  if(last<b)section(last,b,w);
  for(const f of [a,b])
    m.face([f,low,-w],[f,low,w],[f,h,w],[f,h,-w],cream);
  m.face([a,h,-w],[b,h,-w],[b,h,w],[a,h,w],cream);
}

function cab(m,d,body,h){
  const x=d*5.05, c=d*3.79, y=1.77;
  const p=(a,b,offset=0)=>[x+d*(offset-.19*Math.max(0,b-y)),b,a];
  const pane=(a,b,low,top,col,cell=0,k=0)=>
    m.face(p(b*d,low,k),p(a*d,low,k),p(a*d,top,k),p(b*d,top,k),col,cell);
  // Flat windscreen, flanking driver's windows and the indented skirt.
  pane(-1.09,1.09,.64,.92,cream);
  pane(-1.09,1.09,.92,1.62,body);
  pane(-1.09,1.09,1.62,h,cream);
  pane(-1.02,1.02,y,h-.07,black,0,.027);
  pane(-.98,.98,1.82,h-.11,0xffffff,d>0?11:3,.053);
  pane(-.45,.45,2.86,3.09,0xffffff,4,.072);
  pane(-.39,.39,1.1,1.49,0xffffff,12,.04);
  m.face([c,h,-1.23],[c,h,1.23],p(1.09,h),p(-1.09,h),0xc3c6c1);
  m.box(x,0,.14,2.16,.8,.93,silver);
  if(m.near){
    // Wrapped bumper, marker lamps, grille and the brow over the glass.
    m.beam([x+.09*d,.865,-1.06],[x+.09*d,.865,1.06],.17,silver,fine?12:8);
    for(const s of sides)m.beam([x+.09*d,.865,1.06*s],[x-.75*d,.865,1.21*s],.15,silver,fine?10:6);
    m.beam(p(-1.06,h-.03),p(1.06,h-.03),.14,cream,fine?12:8);
    m.beam(p(-1.05,1.72,.03),p(1.05,1.72,.03),.06,black,fine?8:5);
    for(let i=0;i<4;i++)m.beam(p(-.36,.97+i*.035,.03),p(.36,.97+i*.035,.03),.022,dark,4);
    for(const s of sides)m.beam(p(s*.81,1.44,0),p(s*.81,1.44,.05),.1,0xf0a23a,fine?12:8);
  }
  m.box(x+.25*d,0,.66,.16,.6,.71,black);
  m.box(x+.58*d,0,.12,.27,.58,.79,dark);
  for(const s of sides){
    const z=s*1.09, wall=b=>[c,b,s*1.23];
    const strip=(a,b,col)=>m.face(wall(a),p(z,a),p(z,b),wall(b),col);
    strip(.64,.92,cream);strip(.92,1.62,body);strip(1.62,y,cream);
    strip(y,h-.08,0x263e47);strip(h-.08,h,cream);
    const f=(t,r,k)=>p(s*.81+r*cos(t),1.19+r*sin(t),k);
    if(m.near){
      for(let i=0;i<20;i++){
        const a=i*PI/10,b=a+PI/10;
        m.face(f(a,.15,.02),f(b,.15,.02),f(b,.11,.07),f(a,.11,.07),silver);
        m.tri(p(s*.81,1.19,.08),f(a,.11,.08),f(b,.11,.08),0xffffff,d>0?5:6);
      }
      m.beam(p(z,y),p(z,h),.064,cream);
      m.beam(wall(y),wall(h),.088,cream);
      m.beam(wall(2.18),p(z,2.18),.035,silver);
      m.beam(p(s*.09,1.74,.09),p(s*.72,2.24,.11),.034,black);
      m.beam(p(s*.6,1.8,.11),p(s*.85,2.64,.11),.036,black);
      m.beam([c,2.89,s*1.19],[c+.23*d,2.74,s*1.53],.044,dark);
      m.box(c+.23*d,1.53*s,.094,.21,2.49,2.8,0x274a40);
    }else pane(.7*s,.92*s,1.08,1.3,0xffffff,d>0?5:6,.045);
  }
}

// The long Pyongyang car has a red waist and white skirts. Looking from
// the cab the pattern is a narrow folding door, two panes, a broad folding
// door and one pane. The opposite cab reverses the order. Distances are
// estimates in metres. One chart covers the two sides of all three units.
function longCar(m,dir){
  const inner=4.79, edge=3.79, h=3.21;
  const a=dir===-1?-edge:-inner, b=dir===1?edge:inner;
  const centre=(a+b)/2,n=b-a, body=0xc93032;
  m.box(0,0,9.32,1.28,.44,.77,dark);
  m.box(centre,0,n,2.35,h,h+.09,0xcac9bf);
  m.box(centre-dir*1.66,0,dir?3.12:4.2,1.7,h+.08,h+.34,0x8c9697);
  roofUnit(m,centre-dir*1.66,dir?3.12:4.2,1.7,h+.08,h+.34,0x9aa3a4);
  eaves(m,a,b,1.23,h,cream);
  const side=(s,x,u,y,t,z,col,cell=0)=>{
    if(s<0)[x,u]=[u,x];
    m.face([x,y,z*s],[u,y,z*s],[u,t,z*s],[x,t,z*s],col,cell);
  };
  const bays=dir?[
    [-4.53,-2.9],[-2.68,-1.14,4],[-.99,.56],[.66,2.22],[2.44,3.59,3]
  ]:[[-4.53,-2.79],[-2.68,-.94],[-.76,.76,4],[.94,2.68],[2.79,4.53]];
  const cuts=bays.filter(v=>v[2]).map(([l,r])=>dir===-1?[-r,-l]:[l,r]);
  bodywork(m,a,b,1.23,.58,.92,1.62,h,body,cuts.sort((u,v)=>u[0]-v[0]));
  for(const s of sides){
    for(const [j,[start,end,leaves]] of bays.entries()){
      const [x,u]=dir===-1?[-end,-start]:[start,end];
      if(leaves){
        if(s>0&&m.near)entrance(m,x,u,1.28,leaves);
        else side(s,x,u,.36,2.8,1.28,0xffffff,leaves===4?9:8);
        m.box((x+u)/2,1.19*s,u-x,.24,.29,.36,dark);
        if(m.near){
          side(s,x,u,.31,.35,1.33,silver);
          for(const v of [x,u])m.box(v,1.24*s,.054,.09,.35,2.8,cream);
        }
      }else{
        side(s,x,u,1.79,2.99,1.25,black);
        side(s,x+.042,u-.042,1.84,2.94,1.27,0xffffff,1+(j+(s===1?1:2))%3);
        pane(m,s,x+.02,u-.02,1.81,2.97,1.27);
      }
    }
    if(dir){
      const x=dir*.63;
      side(s,x-.38,x+.38,1.08,1.44,1.27,0xffffff,12);
    }
    if(m.near){
      side(s,centre-dir*1.66-.57,centre-dir*1.66+.57,h+.13,h+.31,.87,0xffffff,13);
      m.box(centre,1.23*s,n,.074,h-.07,h+.02,0x9fa7a3);
      // Terminate the moulding on the jambs, clear of the open aisle.
      let last=a;
      for(const [x,u] of cuts){
        side(s,last,x,1.61,1.65,1.254,silver);
        last=u;
      }
      side(s,last,b,1.61,1.65,1.254,silver);
    }
  }
  // Four bogies under a three-section set. The inner two sit below
  // the hinges and share the centre section's orientation.
  for(const x of dir?[dir*1.48]:[-5.05,5.05]){
    m.box(x,0,2.18,1.73,.31,.56,black);
    truckTrim(m,x,.81);
    for(const e of sides)for(const s of sides)wheel(m,x+e*.81,s);
    for(const s of sides){
      m.box(x,.9*s,1.53,.11,.29,.55,dark);
      if(m.near)for(const e of sides)m.box(x+e*.36,.99*s,.28,.09,.34,.62,0x7b8180);
    }
  }
  if(dir)cab(m,dir,body,h);
  if(dir!==-1){
    m.box(-5.05,0,.62,2.2,.54,h,dark);
    if(m.near)for(let i=0;i<8;i++){
      const u=-4.8-i*.071,w=i%2?1.1:1.17,t=i%2?h-.02:h+.05;
      m.box(u,0,.05,w*2,.52,t,i%2?dark:black);
    }
  }
}

// Rounded short cars. A continuous side in three courses prevents the
// cream panel from quantising to the same plane as the coloured band.
function single(m,body){
  const c=5.94,h=3.1;
  m.box(0,0,13.06,1.22,.38,.71,dark);
  bodywork(m,-c,c,1.21,.54,.87,1.65,h,body,[-5.28,0,5.28].map(x=>[x-.62,x+.62]));
  m.box(0,0,11.88,2.29,h,h+.12,0xd0cfc5);
  if(m.near){
    eaves(m,-c,c,1.21,h,cream);
    for(const s of sides)m.beam([-c,h+.1,s*1.11],[c,h+.1,s*1.11],.1,0xd0cfc5,fine?10:6);
    for(const x of [-4.4,-2.6,-.8,1,2.8].filter(x=>x<2.2)){m.box(x,0,.62,.46,h+.1,h+.24,0xa7aca8);roofUnit(m,x,.62,.46,h+.1,h+.24,0xb4b9b4);}
    for(const s of sides)m.beam([-c,1.7,s*1.225],[c,1.7,s*1.225],.05,silver,fine?8:5);
  }
  for(const s of sides){
    const side=(a,b,y,t,col,cell=0,z=1.24)=>{
      if(s<0)[a,b]=[b,a];
      m.face([a,y,z*s],[b,y,z*s],[b,t,z*s],[a,t,z*s],col,cell);
    };
    for(let i=0;i<9;i++){
      const x=(i-4)*1.32;
      if(s>0&&(i===0||i===4||i===8)){
        if(m.near)entrance(m,x-.62,x+.62,1.26,4);
        else side(x-.62,x+.62,.36,2.8,0xffffff,9,1.26);
        m.box(x,1.14,1.25,.29,.3,.36,dark);
        if(m.near)side(x-.65,x+.65,.32,.36,silver,0,1.31);
      }else{
        side(x-.63,x+.63,1.71,2.78,black);
        side(x-.58,x+.58,1.76,2.74,0xffffff,i%3+1,1.26);
        pane(m,s,x-.6,x+.6,1.73,2.77,1.26);
      }
    }
    side(2.24,3.04,1.06,1.44,0xffffff,14);
    m.box(0,s*1.2,11.9,.073,2.96,3.03,silver);
    const x=3.98*s;
    m.box(x,0,2.08,1.54,.32,.57,black);
    truckTrim(m,x,.74);
    for (const e of sides)for(const t of sides)wheel(m,x+e*.74,t);
  }
  for(const d of sides){
    const shape=[[c,-1.21],[6.46,-1.16],[6.76,-1.04],[6.9,-.78],
      [6.9,.78],[6.76,1.04],[6.46,1.16],[c,1.21]];
    const p=(i,y,scale=1)=>{
      const [dx,z]=shape[i],r=scale*(1-Math.max(0,y-1.72)*.065);
      return [d*(c+(dx-c)*r),y,z*(i===0||i===7?scale:r)];
    };
    for(let i=0;i<7;i++){
      const course=(lo,hi,col,cell=0,cut=1)=>{
        const [u,v]=d>0?[i+1,i]:[i,i+1];
        m.face(p(u,lo),p(v,lo),p(v,hi,cut),p(u,hi,cut),col,cell);
      };
      course(.5,.87,cream);course(.87,1.65,body);
      course(1.65,1.79,cream);
      course(1.79,2.78,0xffffff,i===3&&d>0?11:3);
      course(2.78,h,cream);course(h,h+.12,cream,0,.88);
      m.tri([c*d,h+.12,0],p(i,h+.12,.88),p(i+1,h+.12,.88),0xd0cfc5);
      if(m.near&&i%3===0)m.beam(p(i,1.78),p(i,2.78),.048,black);
    }
    const front=(width,y,t,depth,cell)=>{
      const pt=(s,v)=>[d*(depth-Math.max(0,v-1.72)*.0624),v,d*s*width*.5];
      m.face(pt(1,y),pt(-1,y),pt(-1,t),pt(1,t),0xffffff,cell);
    };
    front(.86,2.8,3.08,6.94,4);
    front(.68,1.15,1.46,6.93,14);
    if(m.near){
      // Full-width rubbing strip and roof lamp follow the rounded end.
      for(let i=0;i<shape.length-1;i++){
        m.beam(p(i,.79,1.02),p(i+1,.79,1.02),.12,dark,fine?8:5);
        m.beam(p(i,1.7,1.01),p(i+1,1.7,1.01),.05,silver,fine?6:4);
        m.beam(p(i,h-.02,1),p(i+1,h-.02,1),.12,cream,fine?10:6);
        m.beam(p(i,1.79,1.005),p(i+1,1.79,1.005),.045,black,fine?6:4);
      }
      for(const s of sides)m.beam([d*6.9,1.44,s*.61],[d*6.96,1.44,s*.61],.1,0xf0a23a,fine?12:8);
    }
    m.box(d*6.89,0,.15,1.7,.71,.84,dark);
    m.box(d*6.92,0,.35,.24,.43,.61,black);
    for(const s of sides){
      const eye=(t,r,x)=>[d*x,1.17+r*sin(t),s*.61+r*cos(t)];
      if(m.near){
        for(let k=0;k<20;k++){
          const a=k*PI/10,b=a+PI/10;
          m.face(eye(a,.142,6.92),eye(b,.142,6.92),eye(b,.106,6.97),eye(a,.106,6.97),silver);
          m.tri(eye(0,0,6.98),eye(a,.106,6.98),eye(b,.106,6.98),0xffffff,d===1?5:6);
        }
        if(d>0){
          m.beam([6.97,1.73,s*.14],[6.86,2.53,s*.58],.03,black);
          m.beam([c,2.74,s*1.14],[c-.04,2.53,s*1.5],.039,dark);
          m.box(c-.04,s*1.5,.09,.22,2.32,2.59,black);
        }
      }else m.box(6.91*d,.61*s,.07,.22,1.07,1.28,0xffffff,d===1?5:6);
    }
  }
  // The diamond base sits over the forward bogie, about a quarter of
  // the way back from the cab in the 2012 Pyongyang side view.
  pickup(m,3.38,h+.12);
}

// Low-waisted, sloping cab in the 2019 side view. The middle car is
// shorter and hangs between the two inner bogies. Photographic estimates.
const maroon=0x941f32, silvery=0xe9e9e2, windowTrim=0x15242c;
function lowCab(m,d){
  const at=(u,h,off=0)=>{
    const r=Math.max(0,h-1.22),t=r/2.17;
    const x=5.16-.34*r-.44*t*t-.23*u*u-.26*Math.max(0,.96-h);
    return [d*(x+off),h,u*(1.13-.049*t*t)];
  };
  const edge=(s,h)=>[d*3.56,h,s*1.22];
  const side=(s,a,b,c,f,col)=>m.face(edge(s,a),at(s,b),at(s,c),edge(s,f),col);
  for(const s of sides){
    side(s,.42,.53,.98,.96,maroon);
    side(s,.96,.98,1.17,1.54,cream);
    side(s,1.54,1.17,1.32,1.72,maroon);
    side(s,1.72,1.32,1.76,1.94,cream);
    side(s,1.94,1.76,2.55,2.55,windowTrim);
    side(s,2.55,2.55,2.97,2.97,windowTrim);
    side(s,2.97,2.97,3.1,3.12,cream);
    side(s,3.12,3.1,3.18,3.21,maroon);
    side(s,3.21,3.18,3.27,3.39,silvery);
    if(m.near){
      const door=h=>[d*3.62,h,s*1.242];
      const pane=h=>at(s*1.034,h,-.081);
      m.face(door(2),pane(1.91),pane(2.55),door(2.55),0x32505f);
      m.face(door(2.55),pane(2.55),pane(2.86),door(2.86),0x32505f);
      m.beam(door(1.93),door(3),.052,windowTrim);
      m.beam(door(3.04),[d*3.61,2.73,1.55*s],.052,windowTrim);
      m.box(d*3.61,s*1.55,.086,.26,2.44,2.78,windowTrim);
      m.beam(at(.16*s,1.83,.09),at(.51*s,2.18,.1),.044,black);
      m.beam(at(.44*s,2.09,.11),at(.71*s,2.73,.11),.044,black);
    }
    const head=(u,h,t)=>at(s*u,h,t);
    m.face(head(.46,1.14,.05),head(.98,1.2,.05),head(.94,1.46,.05),head(.57,1.34,.05),windowTrim);
    m.face(head(.55,1.18,.083),head(.95,1.24,.083),head(.91,1.41,.083),head(.6,1.31,.083),0xffffff,d>0?5:6);
    if(m.near)m.face(head(.91,1.24,.115),head(.98,1.25,.1),head(.95,1.37,.1),head(.87,1.35,.115),0xf7b253);
  }
  const n=m.near?6:3;
  for(let j=0;j<n;j++){
    const u=j/n,v=(j+1)/n,l=d*(1-u*2),r=d*(1-v*2);
    const band=(h,t,c,off=0,tile=0,a=0,b=1)=>m.face(at(l,h,off),at(r,h,off),at(r,t,off),at(l,t,off),c,tile,
      [[u,a],[v,a],[v,b],[u,b]]);
    band(.53,.98,maroon);band(.98,1.17,cream);band(1.17,1.32,maroon);
    band(1.32,1.76,cream);band(1.76,2.55,windowTrim);band(2.55,2.97,windowTrim);
    band(2.97,3.1,cream);band(3.1,3.18,maroon);band(3.18,3.27,silvery);
    band(1.81,2.53,0xffffff,.046,d>0?11:3,0,.64);
    band(2.53,2.96,0xffffff,.046,d>0?11:3,.64,1);
    if(m.near){
      band(.55,.61,windowTrim,.053);
      band(.83,.87,0xc43b42,.025);
    }
    m.face(edge(l,3.39),at(l,3.27),at(r,3.27),edge(r,3.39),paleRoof);
  }
  const sign=(a,b)=>at(a*d,b,.116);
  m.face(sign(.42,2.72),sign(-.42,2.72),sign(-.42,2.95),sign(.42,2.95),0xffffff,4);
  if(m.near)m.box(5.12*d,0,.067,.78,.68,.81,0x762436);
}
const paleRoof=0xb3bcbf;
function lowCar(m,d){
  const end=d?4.72:2.87;
  const a=d===-1?-3.56:-end, b=d===1?3.56:end;
  const gaps=d?[[-2.48,-1.32],[2.33,3.52]]:[[-.6,.6]];
  const cuts=d<0?gaps.map(([l,r])=>[-r,-l]).reverse():gaps;
  bodywork(m,a,b,1.22,.76,.93,.96,3.39,silvery,cuts);
  const centre=(a+b)/2,w=b-a;
  m.box(centre,0,w,1.66,.45,.8,dark);
  if(d){
    m.box(centre-.87*d,0,3.24,1.64,3.39,3.68,0x647680);
    roofUnit(m,centre-.87*d,3.24,1.64,3.39,3.68,0x7a8a92);
    lowCab(m,d);
  }
  const z=1.25;
  eaves(m,a,b,1.22,3.39,silvery);
  for(const s of sides){
    const side=(l,r,h,t,depth,col,tex=0)=>{
      if(s<0)[l,r]=[r,l];
      m.face([l,h,s*depth],[r,h,s*depth],[r,t,s*depth],[l,t,s*depth],col,tex);
    };
    const section=(x,u)=>{
      if(u-x<.13)return;
      // The low red skirt steps up around the bogies. Leave the
      // dark wheel wells visible behind the chamfered cut-outs.
      const well=(l,r)=>{
        const a=Math.max(l,x),b=Math.min(r,u);
        if(b-a<.05)return;
        const lip=Math.min(.135,(b-a)*.25);
        m.tri([a,.42,z*s],[a+lip,.75,z*s],[a,.75,z*s],maroon);
        m.tri([b,.42,z*s],[b-lip,.75,z*s],[b,.75,z*s],maroon);
        side(a,b,.75,.96,z,maroon);
      };
      const gaps=d>0?[[-6,-3.84],[.27,2.34]]:d<0?[[-2.34,-.27],[3.84,6]]:[[-3.95,-2.02],[2.02,3.95]];
      let base=x;
      for(const [l,r] of gaps){
        if(l>=u||r<=x)continue;
        if(l>base)side(base,l,.42,.96,z,maroon);
        well(l,r);
        base=Math.max(base,r);
      }
      if(base<u)side(base,u,.42,.96,z,maroon);
      side(x,u,1.54,1.72,z,maroon);
      const n=Math.max(1,Math.round((u-x)/1.47));
      for(let i=0;i<n;i++){
        const l=x+((u-x)*i/n)+(i?.012:.19);
        const r=x+((u-x)*(i+1)/n)-(i===n-1?.19:.012);
        if(r-l<.08)continue;
        const bank=i?0:.24,tip=i===n-1?.24:0;
        const glass=(h,t,y,k,p,c,tex)=>{
          const pts=[[l+k,h,y*s],[r-p,h,y*s],[r,t,y*s],[l,t,y*s]];
          if(s<0)pts.reverse();
          m.face(...pts,c,tex);
        };
        glass(1.88,2.97,z,bank,tip,windowTrim,0);
        glass(1.96,2.9,1.27,bank+.011,tip+.011,0xffffff,1+((i+1+d)%3));
        if(m.near)side(l-.026,l+.025,2.17,2.98,1.29,black);
      }
    };
    side(a,b,3.12,3.21,z,maroon);
    let last=a;
    for(const [l,r] of cuts){
      section(last,l);last=r;
      side(l,r,2.8,2.97,z,windowTrim);
      slider(m,l,r,s*1.29);
      m.box((l+r)/2,1.14*s,r-l,.32,.3,.36,windowTrim);
    }
    section(last,b);
    if(d){
      const u=.33*d-.51*s,v=.33*d+.51*s;
      m.face([u,1.09,s*z],[v,1.09,s*z],[v,1.44,s*z],[u,1.44,s*z],0xffffff,7,
        [[0,0],[1,0],[1,.3],[0,.3]]);
      if(m.near)side(centre-.87*d-1.34,centre-.87*d+1.34,3.45,3.63,.84,0xffffff,13);
    }
  }
  if(d){
    for(const x of [d*1.36,-d*4.98]){
      m.box(x,0,2.12,1.78,.32,.52,black);
      truckTrim(m,x,.76);
      for(const s of sides){
        for(const e of sides)wheel(m,x+.76*e,s);
        m.box(x,.94*s,1.38,.12,.28,.55,dark);
        if(m.near)m.box(x,.995*s,.68,.12,.34,.52,0x656d72);
      }
    }
    m.box(-d*4.98,0,.55,2.24,.52,3.31,windowTrim);
    if(m.near)for(let j=0;j<5;j++)m.box(-d*(4.77+j*.106),0,.06,2.38,.54,3.36,black);
  }
  if(d===1){
    m.box(1.19,0,2.32,1.29,3.39,3.57,windowTrim);
    for(const s of sides){
      const k=[.15,4.43,.4*s];
      m.beam([1.95,3.58,.4*s],k,.064,maroon);
      m.beam(k,[1.37,5.36,.4*s],.058,maroon);
      if(m.near)m.beam([1.83,3.58,.38*s],[.16,4.47,-.38*s],.04,black);
    }
    m.box(1.37,0,.15,1.58,5.34,5.42,black);
  }
}
const recipes={
  swiftNose:m=>lowCar(m,1),
  swiftLink:m=>lowCar(m,0),
  swiftRear:m=>lowCar(m,-1),
  nose:m=>{longCar(m,1);pickup(m,.78,3.31);},
  middle:m=>longCar(m,0),
  rear:m=>{longCar(m,-1);pickup(m,-.78,3.31,true);},
  cream:m=>single(m,0xb8242b),
  green:m=>chongjinCar(m,fine,wheel,entrance),
};
const source=inflateRawSync(packModels(Object.keys(recipes).map(key=>({key,city:'KP'})),recipes));
const start=4+source.readUInt32LE();
const cars=deflateRawSync(Buffer.concat([source.subarray(0,start),detailPlanes(source.subarray(start))]),{level:9});
const check=inflateRawSync(cars);
if(!source.equals(Buffer.from(unpackCars(check.buffer.slice(check.byteOffset,check.byteOffset+check.length)))))
  throw Error('Streetcar geometry did not round trip');
// A different path keeps older clients using the previous inline format.
writeFileSync(new URL(`../../public/north/tram-cars${fine?'-detail':''}.bin`,import.meta.url),cars);
console.log('Tram model bytes',cars.length);
