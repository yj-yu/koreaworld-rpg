// Residential lane above the market. The pavement rises towards the
// west. Fit each run of whitewash and each sill to its own ground.
import {rod} from './north-moorings.js';
import {rings} from './north-arm-poses.js';
import {reach} from './north-pedestrian.js';
import {source,frame,portrait,tableau} from './north-kimchaek-kit.js';

const {abs,hypot,min,max,PI,cos,sin,round,floor,sqrt}=Math;
const tau=2*PI,degree=PI/180,sides=[-1,1];
const milk=0xf5f4ea,plaster=0xe2ded1,mortar=0x747571,foot=0x393e3b;
const deep=0x382f27,timber=0x866449,glaze=0x2a755f,black=0x161c1d;
const tiles=[4,3,128,120],lime=[140,3,170,92],rush=[319,3,118,120];
const pine=[444,3,64,120],reed=[140,102,170,21];

// Four tile courses by four rolls. Use a separate patch for stacked
// rushes so the thin stalks remain visible when viewed at an angle.
function* pattern(ink){
  const wave=(a,b)=>sin(7*a+2*cos(b))+.54*cos(a*17-3.3*b)+.24*sin(41*b-a);
  yield* ink(tiles,(u,v,z)=>{
    const a=u*4,b=v*4+.038*cos(tau*a)+.021*sin(8.4*a+.63);
    const q=b-floor(b),j=floor(b);
    const t=a+.022*wave(v,u),p=t-round(t);
    const roll=cos(p*tau),chip=sin(41*floor(t+.5)+33*j);
    const clay=chip>.773?1:0;
    const h=179+z*43+21*chip+15*wave(2*u,3*v)+36*roll
      -62*(q<.132)+17*(q>.776)-41*(abs(p)>.422)+26*clay;
    return [h+clay*21,h+2,h-3-15*clay];
  });
  yield* ink(lime,(u,v,z)=>{
    const stains=wave(5*u,v*2.46)+.52*wave(9*u,2*v);
    const wet=36*max(0,(v-.682)*2.77+.246*stains)+18*max(0,.13-v)*7;
    const drip=max(0,4.2*sin(68*u+.17*v)-3.1)*(1-v)**2;
    const a=244+16*z-wet-26*drip+7*stains;
    return [a,a-.033*wet,a-.158*wet];
  });
  // Paint the tangled stalks in short arcs, with light and dark sides.
  const next=source(603),hay=new Uint8Array(118*120).fill(135);
  for(let i=0;i<2000;i++){
    const x=next()*118,y=next()*120,a=next()*tau,t=next()*.2-.1;
    const value=122+next()*129,r=7+next()*21;
    for(let j=0;j<r;j++){
      const u=floor(x+j*sin(a+t*j*.25)),v=floor(y+j*cos(a+t*j*.25));
      if(u<0||v<0||u>=117||v>=120)continue;
      const k=u+v*118;
      hay[k]=value;hay[k+1]=.75*hay[k+1]+.16*value;
    }
    if(i%200===0)yield;
  }
  yield* ink(rush,(u,v,z)=>{
    const a=hay[floor(u*118)+118*floor(v*120)]+z*21+4*wave(4*u,v*2);
    return [a+11,a+8,a-14];
  });
  yield* ink(pine,(u,v,z)=>{
    const t=173+26*z+18*wave(5*u,v)+18*sin(85*u+2*sin(v*4+5*u));
    return [t+8,t+4,t];
  });
  yield* ink(reed,(u,v,z)=>{
    const a=205+z*26+32*cos(tau*14*u)+16*cos(31*v)-33*(v>.828);
    return [a+8,a,a-29];
  });
}

// The white field is set inside a broad grey stripe, with short
// diagonals at all four corners. The cap bends on every green tile.
function* courtyard({kit,h,block}){
  const {box,front,face}=kit,z=-5.26;
  const next=source(516);
  const dark=0x205541,light=0x3a8869;
  const w=4.38;
  for(const side of sides){
    for(let i=0;i<=3;i++){
      const x=side*(1.321+w*i);
      const y=h(x,z)+.191;
      box(x,y+.572,z,.33,1.917,.353,milk,lime);
      box(x,y-.08,z,.352,.584,.375,foot,lime);
      box(x,y+1.546,z,.353,.053,.398,plaster);
      block(x,z,.176,.183,y-.3,y+1.75);
      if(i===3)continue;
      const m=x+side*w*.5,d=h(m,z)+.194;
      const a=m-w*.5,b=m+w*.5;
      box(m,d+.526,z,w-.05,1.796,.238,milk,lime);
      box(m,d-.098,z,w-.044,.591,.254,foot,lime);
      front(m,d+.846,z+.125,w-.169,1.031,mortar,lime);
      const f=z+.131,t=d+1.216,g=d+.472;
      const l=a+.314,r=b-.314,p=.117;
      face([l,g+p,f],[r,g+p,f],[r,t-p,f],[l,t-p,f],milk,[140,16,170,60],.96);
      face([l+p,g,f],[r-p,g,f],[r,g+p,f],[l,g+p,f],milk,[140,76,170,18],.93);
      face([l,t-p,f],[r,t-p,f],[r-p,t,f],[l+p,t,f],milk,[140,4,170,12],.96);
      const fill=(x,s,t)=>[x,h(x,z)+t,z+s*.171];
      for(const s of sides)
        face(fill(a,s,1.516),fill(b,s,1.516),fill(b,s,1.767),fill(a,s,1.767),milk,lime);
      face(fill(a,1,1.767),fill(b,1,1.767),fill(b,-1,1.767),fill(a,-1,1.767),plaster);
      block(m,z,w*.5,.157,d-.37,d+1.77);
      yield;
    }

    const n=47,x0=side>0?1.096:-14.696;
    const at=(i,p)=>{
      const x=x0+(i+p)*13.6/n;
      return [x,h(x,z)+1.831+.007*cos(i*.3+p*.3)+.006*sin(13*x)];
    };
    for(let i=0;i<n;i++){
      const [x,y]=at(i,0),[m,d]=at(i,.484),[r,t]=at(i+1,0);
      const q=.237+next()*.009;
      const c=next()>.38?glaze:light;
      const a=[x,y+.016,z+q],e=[r,t+.016,z+q];
      const o=[m-.044,d-.017,z+q+.009],p=[m+.044,d-.017,z+q+.009];
      const under=([u,v,w])=>[u,v-.11,w];
      const ridge=([u,v])=>[u,v+.092,z];
      const back=([u,v])=>[u,v,z-q];
      for(const [l,r] of [[a,o],[o,p],[p,e]]){
        face(under(l),under(r),r,l,c,reed,.57);
        face(l,r,ridge(r),ridge(l),c,reed,.78);
        face(ridge(l),ridge(r),back(r),back(l),dark,reed);
      }
      if(i%16===0)yield;
    }
  }
}

// Each yard has a different floor elevation. Raise the joinery on
// stone footings, carry the eaves past the gables and leave the gate open.
function* house({kit,h,block,steps},side){
  const {face,front,box}=kit;
  const cx=side*7.14,z=-12.18,b=h(cx,z)+.181;
  const width=11.76,d=2.86;
  const coat=side<0?0xddd2b9:0xd7d4c5,frame=side<0?0x664332:0x736456;
  box(cx,b+1.085,z,width,2.736,d*2,coat,lime);
  box(cx,b+.019,z,width+.16,.821,d*2+.103,0x6c6a60,lime);
  box(cx,b+.477,z,width+.115,.096,d*2+.077,0xb0a68f);
  block(cx,z,width*.5+.08,d+.06,b-.267,b+3.88);
  for(const s of sides){
    const x=cx+s*(width*.5-.03);
    box(x,b+1.472,z,.129,2.006,5.786,coat,lime);
    box(x+.072*s,b+2.322,z,.111,.134,5.81,deep,pine);
    for(const q of sides)box(x+.064*s,b+1.441,z+q*2.517,.143,2.044,.134,frame,pine);
    const f=z+d*s;
    for(const i of [-2,-1,0,1,2]){
      const u=cx+i*2.27;
      const door=s>0&&i===-side;
      if(door){
        box(u,b+1.453,f+.031,1.452,1.937,.183,deep);
        for(let j=0;j<2;j++){
          const p=u+(j-.5)*.667;
          box(p,b+1.423,f+.138,.64,1.824,.076,timber,pine);
          front(p,b+1.751,f+.182,.558,.858,0x657c83);
          for(let t=0;t<3;t++)
            box(p+.118*(t-1),b+1.751,f+.194,.023,.892,.029,timber);
          box(p,b+1.722,f+.199,.566,.039,.028,timber);
        }
        for(let j=0;j<4;j++){
          const z=f+.206+.239*j,t=b+.467-j*.141;
          const bottom=min(h(u-.94,z),h(u+.94,z))-.045;
          if(t<bottom+.055)continue;
          box(u,(t+bottom)*.5,z,1.823,t-bottom,.265,0xa49d89,lime);
          steps.push([u,z,.912,.133,t]);
        }
      }else{
        const a=1.47,m=b+1.663;
        box(u,m,f+s*.053,a,1.156,.11,deep,pine);
        for(let t=0;t<4;t++){
          const x=u+(t-1.5)*.331;
          const col=(t+4*i+side)%3?0x686d66:0x858c83;
          box(x,m,f+s*.123,.297,.986,.024,col,lime);
        }
        box(u,m+.21,f+s*.156,a,.062,.051,frame);
        box(u,m-.607,f+s*.119,a+.118,.091,.258,frame,pine);
      }
      box(u-1.093,b+1.421,f+s*.032,.09,2.019,.116,frame,pine);
    }
    box(cx,b+2.368,f+s*.078,width+.34,.138,.314,frame,pine);
    yield;
  }
  for(const s of sides){
    const x=cx+s*(width*.5+.044);
    face([x,b+2.43,z-d],[x,b+2.43,z+d],[x,b+3.855,z],null,milk,lime);
    box(x,b+3.006,z,.104,1.409,.13,deep);
    for(const q of sides)
      box(x+s*.011,b+2.863,z+q*.601,.143,.252,.443,foot,pine);
  }
  yield* roof(kit,cx,b,z,side);
}

// Dark pantiles. Let the pans sag slightly between the raised courses,
// carry a separate lip past the rafter tails, then turn up the white crest.
function* roof({box,face},x,y,z,side){
  const next=source(523+side);
  const half=6.337;
  const under=0x302f29,ridge=0xeee9db;
  const tile=[0x8b8b7d,0x8f8a75,0x7b8076,0x858171,0x858275,0x68685f];
  const n=40;
  const dent=Array.from({length:n*2+1},()=>next()*.052);
  function level(i){
    const u=i/n-1;
    return y+2.474+.13*u**6+.037*cos(i*.357+side);
  }
  function point(i,j,s){
    const w=1-j*.25,dx=half*(i/n-1);
    const end=level(i)-.11+.052*(i%2)+dent[i];
    const top=y+3.897+.146*(dx/half)**4;
    return [x+dx,end*w+top*(1-w)-.39*w*(1-w),z+s*w*(3.48+.044*cos(4*i))];
  }
  for(const s of sides){
    for(let i=0;i<2*n;i+=2){
      const a=point(i,0,s),b=point(i+2,0,s),m=point(i+1,0,s);
      const low=([x,y,z])=>[x,y-.082,z];
      const light=tile[floor(next()*6)];
      const k=(i/2)%4;
      for(const [l,r]of [[a,m],[m,b]]){
        face(low(l),low(r),r,l,light,reed,.44);
      }
      const step=s<0?2:1;
      for(let q=0;q<2;q+=step){
        const u=i+q,v=i+q+step;
        for(let j=0;j<4;j+=step){
          face(point(u,j,s),point(v,j,s),point(v,j+step,s),point(u,j+step,s),
            j===0?light:tile[floor(next()*5)],[4+32*k+q*16,93-j*30-(step-1)*30,step*16,30*step],.76);
        }
      }
      if(i%20===0)yield;
    }
    for(let i=0;i<n*2;i+=4){
      const a=point(i,0,s),b=point(i+4,0,s);
      const p=[a[0],a[1]-.091,a[2]-s*.044],q=[b[0],b[1]-.091,b[2]-s*.044];
      const r=point(i+4,4,s),t=point(i,4,s);
      face(q,p,[t[0],t[1]-.316,z],[r[0],r[1]-.316,z],under,pine);
      if(!(i%8))box(a[0]+.25,a[1]-.121,z+s*3.156,.14,.128,.696,deep,pine);
    }
    for(const i of [0,n*2]){
      for(let j=0;j<4;j++){
        const p=point(i,j,s),q=point(i,j+1,s);
        const low=([x,y,z])=>[x,y-.202,z];
        face(low(p),low(q),q,p,milk,lime);
      }
    }
  }
  for(let i=0;i<2*n;i+=5){
    const crest=(a,z0,dy)=>{
      const [u,b]=point(a,4,1);
      return [u,b+dy,z+z0];
    };
    for(const s of sides){
      face(crest(i,.227*s,-.146),crest(i+5,.227*s,-.146),
        crest(i+5,.125*s,.099),crest(i,.125*s,.099),ridge,lime);
    }
    face(crest(i,.125,.099),crest(i+5,.125,.099),
      crest(i+5,-.125,.099),crest(i,-.125,.099),ridge,lime);
  }
  for(const i of [0,80]){
    const [u,b]=point(i,4,1);
    box(u,b-.014,z,.083,.228,.373,ridge);
  }
  yield;
}

// A loose stack balanced over a low side roof. A few layers have
// slipped over its lip. Keep the silhouette uneven against the tiles.
function* straw({kit,h,block}){
  const {face,box}=kit,next=source(554);
  const x=-6.072,z=-8.426,y=h(x,-12.18)+.181;
  const pale=0xe6c483,gold=0xba9257,grain=0x976a3d;
  for(const s of sides){
    const u=x+s*1.765,v=z+1.018;
    box(u,y+.946,v,.105,2.34,.118,deep,pine);
    block(u,v,.076,.078,y-.226,y+2.146);
  }
  box(x,y+2.093,z,3.94,.103,2.322,timber,pine);
  box(x,y+2.179,z,4.047,.079,2.368,0xb2ab84,lime);
  function bundle(x,y,z,a,b,r,lean){
    const n=9;
    const at=(i,m,t)=>{
      const phi=i*tau/n,dx=m*a*cos(phi),dz=m*b*sin(phi);
      return [x+dx+lean*t,y+t*r-.051*dz,z+dz-t*r*.19];
    };
    const foot=[],side=[],top=[];
    for(let i=0;i<n;i++){
      foot.push(at(i,.88+.132*next(),-.045));
      side.push(at(i,1+.14*next(),.586+.18*next()));
      top.push(at(i,.671+.133*next(),.77+.292*next()));
    }
    const head=[x+lean,y+1.011*r,z-.209*r];
    for(let i=0;i<n;i++){
      const j=(i+1)%n;
      face(foot[i],foot[j],side[j],side[i],gold,rush,.723);
      face(side[i],side[j],top[j],top[i],gold,rush,.932);
      face(top[i],top[j],head,null,pale,rush);
      for(let m=0;m<5;m++){
        const p=i+next(),t=next()*.711+.18;
        const q=at(p+.179,1.069,t);
        const end=at(p+.27+next()*.563,1.458,t+next()*.437-.252);
        const c=m%3===0?pale:next()>.64?grain:gold;
        face(q,at(p+.29,1.047,t+.009),end,null,c);
      }
    }
  }
  for(let i=0;i<5;i++){
    const w=(i-2)*.677;
    bundle(x+w,y+2.215,z+.314+next()*.15,.594,.784,.782+next()*.583,-w*.144);
    yield;
  }
  for(let i=0;i<4;i++){
    const w=(i-1.5)*.715;
    bundle(x+w+.172,y+2.827,z-.58,.73,.946,1.198+.53*next()-.342*abs(w),-.116);
    yield;
  }
  for(let i=0;i<3;i++){
    bundle(x+.261+.399*i,y+1.704+next()*.264,z+1.235,.355,.378,.995+next()*.252,-.193);
    yield;
  }
  rod(kit,[x+.652,y+2.136,z+.737],[x+.482,y+4.327,z+.762],.041,0x778080);
  yield;
}

// Chimney pipes, an old spur of wire between two poles and a worn
// threshold through the wall. The inner steps line up with the doors.
function* yard({kit,h,block}){
  const {face,box,barrel}=kit;
  const next=source(974);
  const tin=0x778083,collar=0x464a48;
  const poles=[];
  for(const s of sides){
    const x=s>0?11.61:-2.57,z=s>0?-10.482:-11.214;
    const top=h(s*7.14,-12.18)+5.363+s*.285;
    barrel(x,z,[[top-2.47,.121,tin],[top-.683,.097,collar],[top-.62,.108,tin],
      [top,.108,collar],[top+.022,.087,black]],7);
    const u=s*13.818,b=-5.674,y=h(u,b),t=y+5.513+s*.51;
    box(u,t-2.997,b,.177,6.111,.161,0x766652,pine);
    block(u,b,.09,.091,y,t);
    box(u,t-.246,b,.162,.134,.891,collar);
    for(const q of sides){
      box(u,t-.133,b+.381*q,.095,.104,.099,milk);
      box(u,t-.076,b+.381*q,.113,.025,.117,milk);
    }
    poles.push([u,t-.111,b]);
  }
  const wire=(a,z)=>{
    const x=poles[0][0]*(1-a)+poles[1][0]*a;
    const y=poles[0][1]*(1-a)+poles[1][1]*a-3.081*a*(1-a);
    return [x,y,z];
  };
  for(const s of sides){
    const v=poles[0][2]+s*.381;
    for(let j=0;j<11;j++){
      const [x,y]=wire(j/11,v),[u,t]=wire((j+1)/11,v);
      face([x,y-.011,v],[u,t-.011,v],[u,t+.012,v],[x,y+.012,v],black);
      face([x,y,v-.012],[u,t,v-.012],[u,t,v+.012],[x,y,v+.012],black);
    }
  }
  yield;
  for(const s of sides){
    const at=(x,z)=>[x,h(x,z)+.026,z];
    for(let i=0;i<15;i++){
      const p=s*(1.088+.93*i),q=p+s*.935;
      const z=-5.749-next()*.226,v=-4.524;
      face(at(p,v),at(q,v),at(q,z),at(p,z),0x84775f,lime,.951);
    }
    for(let i=0;i<3;i++){
      const z=-4.602-.61*i,u=s*(1.177-.05*next());
      face(at(.014*s,z),at(u,z),at(u,z-.602),at(.014*s,z-.602),0xb3a696,lime,.841);
    }
  }
  yield;
}

// The front basket sits on the fork. Both rims have their own axle.
const bikeX=-.443,tyre=.334,axle=.533;
function* pushbike(k,group,parent){
  const ink=0x1b1c1e,stem=0x468728,trim=0xb1bbb4;
  group('cycle',[bikeX,tyre,0],parent);
  const bar=(y,z,t,v,r=.021,col=stem,x=bikeX,w=x)=>rod(k,[x,y,z],[w,t,v],r,col);
  for(const s of sides){
    const x=bikeX+.06*s;
    bar(.334,axle,.871,.401,.017,stem,x);
    bar(.334,-axle,.271,-.034,.014,stem,x);
    bar(.334,-axle,.691,-.149,.011,trim,x);
    bar(.334,-axle,.737,-.418,.009,trim,x);
    bar(.722,-.671,.732,-.234,.013,trim,x);
    bar(.463,.539,.754,.673,.009,trim,x);
    bar(.978,.381,.973,.266,.012,trim,bikeX+s*.16,bikeX+s*.225);
    bar(.973,.266,.959,.128,.022,ink,bikeX+s*.225);
    bar(.964,.206,.954,.05,.008,trim,bikeX+s*.184,bikeX+s*.186);
    const span=(i,t,x)=>[bikeX+x,.334+.365*cos(i),t*axle+.365*sin(i)];
    for(let i=0;i<12;i++){
      const a=-1.764+2.92*i/12,b=-1.764+2.92*(i+1)/12;
      k.face(span(a,s,.04),span(a,s,-.04),span(b,s,-.04),span(b,s,.04),trim);
      for(const q of sides){
        const p=span(a,s,.04*q),u=span(b,s,.04*q);
        k.face(p,u,[u[0],u[1]-.024,u[2]],[p[0],p[1]-.024,p[2]],0x808785);
      }
    }
  }
  bar(.261,-.034,.941,-.174,.023);
  bar(.258,-.04,.558,.439,.026);
  bar(.407,-.079,.711,.443,.017);
  bar(.803,-.155,.916,-.173,.016,trim);
  bar(.819,.416,.982,.401,.014,trim);
  bar(.978,.38,.978,.38,.014,trim,bikeX-.192,bikeX+.192);
  k.box(bikeX,.907,-.154,.173,.069,.158,ink);
  k.box(bikeX,.908,-.054,.103,.052,.138,ink);
  k.box(bikeX,.716,-.487,.141,.021,.433,trim);
  k.box(bikeX,.72,-.706,.082,.073,.054,0xbe332a);
  k.box(bikeX-.064,.326,-.237,.017,.104,.49,0x677a59);
  for(const s of sides){
    const y=.286+s*.107,v=-.043-s*.137;
    bar(.271,-.033,y,v,.015,trim,bikeX+s*.062);
    k.box(bikeX+s*.117,y,v,.101,.038,.07,ink);
  }
  const basket=(u,v,d)=>[bikeX+u*(.137+.037*d),.741+.196*d,.621+v*(.12+.035*d)];
  const point=(i,x,t)=>i===0?basket(x,-1,t):i===1?basket(1,x,t):i===2?basket(-x,1,t):basket(-1,-x,t);
  for(let i=0;i<4;i++){
    for(const t of [0,1]){
      const a=point(i,-1,t),b=point(i,1,t);
      k.face(a,b,point(i,1,t+.068),point(i,-1,t+.068),ink);
      const inset=([u,v,w])=>[bikeX+.909*(u-bikeX),v,.621+.909*(w-.621)];
      k.face(a,b,inset(b),inset(a),ink);
    }
    for(let j=0;j<8;j++){
      const s=j*.25-1;
      k.face(point(i,s,0),point(i,s+.051,0),point(i,s+.051,1),point(i,s,1),ink);
    }
  }
  for(let i=0;i<4;i++){
    for(const t of [.283,.531,.78])
      k.face(point(i,-1,t),point(i,1,t),point(i,1,t+.036),point(i,-1,t+.036),ink);
  }
  k.box(bikeX,.741,.621,.281,.012,.246,ink);
  yield;
  for(const s of sides){
    const id=s<0?'rear':'front';
    const z=axle*s;
    group(id,[bikeX,tyre,z],parent);
    const N=28;
    const p=(i,r,a)=>[bikeX+a,tyre+r*cos(i*tau/N),z+r*sin(i*tau/N)];
    for(let i=0;i<N;i++){
      for(const t of sides){
        const a=.023*t;
        k.face(p(i,.288,a),p(i+1,.288,a),p(i+1,.327,a),p(i,.327,a),ink);
        k.face(p(i,.276,a*.62),p(i+1,.276,a*.62),p(i+1,.293,a),p(i,.293,a),trim);
      }
      k.face(p(i,.329,.023),p(i+1,.329,.023),p(i+1,.329,-.023),p(i,.329,-.023),ink);
      k.face(p(i,.279,.014),p(i+1,.279,.014),p(i+1,.279,-.014),p(i,.279,-.014),foot);
      if(i%2===0){
        const v=i%4===0?.027:-.027;
        k.face(p(i,.027,v),p(i+.74,.027,v),p(i+.1,.283,0),p(i,.283,0),trim);
      }
    }
    bar(tyre,z,tyre,z,.037,trim,bikeX-.084,bikeX+.084);
    yield;
  }
}

// A blue kerchief, drawstring, knitted cuffs and a cloth satchel.
function layers(k,id){
  const [coat,trim]=clothes[id];
  const col=id===1?0xf3ce92:id===2?0x425f85:0x949b96;
  const a=id===1?0xc56a2c:id===2?0x28344e:0x414b48;
  const neck=id===0?foot:id===3?0x85a0b5:trim;
  rings(k,[[0,1.242,.04,.101,.087],[0,1.287,.044,.118,.105,a],
    [0,1.34,.053,.101,.096,neck],[0,1.344,.07,.074,.066,neck]],8);
  for(const s of sides){
    const p=s*.123;
    k.face([s*.044,1.173,.191],[p,1.281,.146],[p*.711,1.351,.107],[s*.008,1.243,.187],neck);
    k.face([p,.753,.107],[s*.063,.707,.151],[s*.005,.798,.171],[p,.867,.122],trim,pine);
  }
  if(id===1||id===3){
    for(const s of sides){
      const p=s*.093,y=id===1?.778:.744;
      rod(k,[p,y,.118],[p+.023*s,y-.123,.159],.006,col);
      k.box(p+.023*s,y-.123,.159,.017,.035,.018,deep);
    }
  }
  if(id===1){
    for(const s of sides){
      k.face([s*.109,1.076,-.087],[0,.951,-.176],[0,1.197,-.201],
        [s*.157,1.274,-.067],trim,pine);
      k.face([s*.157,1.274,-.067],[0,1.197,-.201],[0,1.318,-.147],[s*.076,1.312,-.019],coat);
    }
  }
  if(id===2){
    const bag=frame(k,[-.09,.851,-.186],-8,-.084,-.114);
    bag.box(0,0,0,.276,.283,.117,0x756858,pine);
    bag.box(0,.065,-.077,.286,.141,.055,0x97826a,lime);
    for(const s of sides)bag.box(.077*s,.008,-.114,.052,.076,.016,deep);
    rod(k,[-.185,.943,-.137],[.159,1.288,-.084],.021,deep);
    rod(k,[.173,1.27,.122],[.027,1.09,.194],.021,deep);
    rod(k,[.027,1.09,.194],[-.171,.918,.082],.021,deep);
    rod(k,[-.171,.918,.082],[-.182,.937,-.15],.022,deep);
  }
}
function grip(k,id,x,z){
  const {face,box}=k;
  const skin=clothes[id][5];
  const glove=id===1?0xbfb8a5:skin;
  const y=.598;
  rings(k,[[x,y-.081,z,.032,.039],[x,y-.028,z,.049,.049,glove],
    [x,y+.023,z,.037,.034,glove]],7);
  for(let i=0;i<4;i++){
    const a=z+(i-1.5)*.021,b=y-.086+.004*(i-2)**2;
    box(x,b,a,.057,.058,.019,glove);
  }
  const palm=x-Math.sign(x)*.037;
  box(palm,y-.048,z+.037,.024,.063,.026,glove);
  if(id===1&&x>0){
    // A short sickle hangs from the gloved hand, its blade pointing down.
    const u=x+.017;
    rod(k,[u,y-.068,z-.119],[u,y-.076,z+.191],.017,0xa4825a);
    const blade=(i,r)=>[u,y-.191+r*cos(i*.21),z+.15+r*sin(i*.21)];
    for(let j=0;j<12;j++){
      face(blade(j,.141),blade(j+1,.141),blade(j+1,.09+.0042*(j+1)),
        blade(j,.09+.0042*j),0x9ca6a3);
    }
  }
}
function pennant(k,x,z){
  const a=[x,.546,z+.473],b=[x,.547,z-1.194];
  rod(k,a,b,.018,timber);
  // Fold both ends around the shaft. In the carrying pose the free
  // corners fall behind the shoulder.
  const fold=(i,j)=>{
    const f=i/6,t=j/5;
    return [x+.072*sin(9*f-4*t)*t,.546-.195*t-.254*t*f,z-1.182+.574*f-.384*t];
  };
  for(let i=0;i<6;i++)for(let j=0;j<5;j++){
    k.face(fold(i,j),fold(i+1,j),fold(i+1,j+1),fold(i,j+1),0xd2383a,lime,.744);
  }
}

// Small variations at the collar, cap, coat hem, rubber boots and cuffs.
const clothes=[
  [0x564539,0x735a47,0x1e2428,0x28548f,0x4069aa,0xbb7853],
  [0xc56532,0xf39354,0x232934,0x383738,0x646461,0xd69767],
  [0x223a58,0x335173,0x4e3830,0x2775a5,0x459aca,0xc17a55],
  [0x1f3049,0x365175,0x72534a,0x7631a2,0x9846d8,0xda956d]
];
const hips=.803,toes=.087,thigh=.397,shin=.392;
function body(k,id){
  const [a,t,,,,f]=clothes[id];
  rings(k,[
    [0,.699,0,.169,.142],[0,.752,0,.194,.154,a],
    [0,.797,.01,.192,.151,t],[0,.923,.006,.165,.141,a],
    [0,1.137,.034,.193,.157,a],[0,1.245,.041,.212,.135,a],
    [0,1.287,.039,.164,.103,t],[0,1.314,.05,.091,.079,a]
  ],9);
  rings(k,[[0,1.271,.042,.067,.071],[0,1.439,.064,.056,.059,f]],7);
  for(const s of sides){
    const q=s*.132;
    k.face([0,1.114,.193],[q,1.278,.105],[s*.081,1.333,.044],[s*.014,1.24,.152],t);
    const p=s*.122;
    k.face([s*.059,.808,.151],[p,.814,.132],[p, .937,.114],[s*.056,.927,.156],a);
    k.face([s*.056,.901,.156],[p,.914,.133],[p,.936,.131],[s*.056,.93,.154],t);
  }
  if(id===3){
    rings(k,[[0,1.229,.041,.089,.132],[0,1.302,.04,.131,.111,0x558cb8],
      [0,1.356,.053,.092,.084,0x417499]],8);
    k.face([-.108,1.06,.195],[.042,1.124,.204],[.114,1.304,.135],[-.015,1.273,.172],0x5789ac);
  }else{
    for(let i=0;i<5;i++){
      const h=.827+.076*i,z=.153+abs(.89-h)*.184;
      k.face([-.009,h,z],[.009,h,z],[.009,h+.017,z],[-.009,h+.017,z],0xafa894);
    }
  }
}
function hat(k,id){
  if(id===1||id===3){
    const col=id===3?0xd8b577:0xe0c382;
    rings(k,[
      [0,.071,-.007,.136,.148],[0,.077,-.007,.197,.228,0x96653b],[0,.098,-.009,.202,.234,col],
      [0,.12,-.014,.129,.139,col],[0,.147,-.017,.127,.13,0x947246],
      [0,.211,-.019,.103,.113,col],[0,.22,-.02,.076,.081,col]
    ],12);
  }else if(id===0){
    rings(k,[[0,.041,-.011,.117,.124],[0,.077,-.019,.116,.12,foot],
      [0,.137,-.019,.109,.114,0x434749],[0,.167,-.024,.068,.08,foot]],9);
    k.face([-.089,.036,.141],[.089,.036,.141],[.106,.062,.031],[-.106,.062,.031],foot);
  }
}
function legs(k,id,x){
  const [,,trousers]=clothes[id];
  rings(k,[[x,hips-thigh-.042,.024,.072,.079],
    [x,.478,.013,.097,.108,trousers],
    [x,.658,0,.096,.117,trousers],[x,.814,0,.117,.134,trousers]],8);
}
function boots(k,id,x){
  const [,,trousers,rubber,lip]=clothes[id];
  rings(k,[
    [x,.066,-.007,.059,.063],[x,.148,0,.058,.069,rubber],
    [x,.284,0,.094,.091,rubber],[x,.321,0,.096,.101,lip],
    [x,.334,.004,.074,.082,trousers],[x,.374,0,.098,.097,trousers],
    [x,.484,0,.092,.091,trousers]
  ],7);
}
function step(k,id,x){
  const [,,,rubber,lip]=clothes[id];
  rings(k,[
    [x,.003,.047,.069,.133],[x,.026,.047,.074,.139,0x1d1f1e],
    [x,.053,.047,.073,.139,lip],[x,.079,.044,.065,.118,rubber],
    [x,.112,.007,.058,.066,rubber]
  ],8);
  k.face([x-.056,.004,-.057],[x+.056,.004,-.057],[x+.052,.004,.149],[x-.052,.004,.149],black);
}
function* neighbour(T,k,id,group){
  const [coat,cuff,,,,skin]=clothes[id];
  const root=new T.Object3D();
  const attach=(name,p)=>group(name+id,p,root);
  attach('body',[0,hips,0]);
  body(k,id);
  layers(k,id);
  attach('face',[0,1.37,.064]);
  const head=frame(k,[0,1.453,.067],0,id===1?-.123:.056);
  portrait(head,skin,id===2?0:2);
  hat(head,id);
  yield;
  for(const s of sides){
    const x=s*.103,key=s<0?'l':'r',z=.034,u=.199*s;
    attach(key+'Thigh',[x,hips,0]);
    legs(k,id,x);
    attach(key+'Boot',[x,hips-thigh,0]);
    boots(k,id,x);
    attach(key+'Step',[x,toes,0]);
    step(k,id,x);
    attach(key+'Upper',[u,1.227,z]);
    rings(k,[
      [u,.886,z,.07,.067],[u,1.017,z,.076,.078,coat],
      [u,1.169,z,.082,.088,coat],[u,1.24,z,.079,.084,coat],[u,1.279,z,.041,.049,cuff]
    ],7);
    attach(key+'Lower',[u,.904,z]);
    rings(k,[[u,.572,z,.043,.041],[u,.653,z,.051,.059,cuff],
      [u,.761,z,.063,.065,coat],[u,.885,z,.075,.078,coat],[u,.953,z,.054,.061,coat]],7);
    attach(key+'Hand',[u,.598,z]);
    grip(k,id,u,z);
    if(id===2&&s<0)pennant(k,u,z);
  }
  yield;
  if(id===3)yield* pushbike(k,group,root);
  return root;
}

const curb=-4.6,slab=.232;
function smooth(t){
  const a=min(1,max(0,t));
  return a*a*(3-2*a);
}
// There are two steps over the kerb on each lap. Keep landings
// clear of the edge, including the overhang of a boot on descent.
function landing(u,w,tip){
  laneAt(u,w,tip);
  const v=tip.z-curb;
  if(v>=.126||v<-.207)return u;
  const target=v>=-.043?.126:-.207;
  return u+(target-v)/(cos(tip.yaw)*(1+w/radius));
}

// Work out the planted foot on the path, rather than orbiting it around
// the hips. During support its world position is independent of the body.
function shoe(h,leg,p,u,stride,offset,phase,walking){
  const {s,tip,step}=leg;
  const t=phase-floor(phase);
  // A stopped leg must also lose its swing phase. Advancing a planted
  // boot by the remainder of a stride would pull the hip into the kerb.
  const swing=walking?max(0,(t-.54)/.46):0,a=sin(PI*swing);
  const w=offset+s*.101;
  const start=walking?u+(.27-t)*stride:u+s*.123;
  const from=landing(start,w,tip);
  const to=swing?landing(start+stride,w,tip):from;
  laneAt(from+(to-from)*smooth(swing),w,tip);
  const c=cos(p.yaw),q=sin(p.yaw);
  const x=tip.x-p.x,z=tip.z-p.z;
  const rise=slab*smooth((tip.z-curb+.199)/.191);
  const y=h(tip.x,tip.z)+toes+rise;
  const up=a*(.083+.14*max(0,1-abs(tip.z-curb)));
  const foot=step.position.set(c*x-q*z,y-p.y+up,q*x+c*z);
  step.rotation.set(a*(swing-.52)*.594,tip.yaw-p.yaw,0,'YXZ');
  const d=foot.x-s*.103;
  return foot.y+sqrt(max(.01,.784**2-d*d-foot.z**2));
}

// In a bend, changing the pitch of the frame also moves both axles a
// few centimetres along the path. Solve for both contact points together.
function tyreHeight(h,x,z){
  const gap=max(0,curb-z);
  const lip=gap>tyre?0:max(0,slab+sqrt(tyre*tyre-gap*gap)-tyre);
  return h(x,z)+lip+tyre;
}
function steer(rig,p,h,m,d,offset){
  const {cycle,front,rear}=rig;
  const c=cos(p.yaw),q=sin(p.yaw);
  const x=p.x+c*bikeX,z=p.z-q*bikeX;
  const angle=tau*floor((m+half)/loop)-p.yaw-PI*.5;
  const rot=(m+(bikeX+offset)*angle)/tyre;
  for(const s of sides){
    const wheel=s<0?rear:front;
    const a=laneAt(m+s*axle,bikeX+offset,d).yaw;
    wheel.rotation.set(rot,sin(a-p.yaw),0,'YXZ');
  }
  let run=axle,f,b;
  for(let i=0;i<5;i++){
    f=tyreHeight(h,x+q*run,z+c*run)-p.y;
    b=tyreHeight(h,x-q*run,z-c*run)-p.y;
    const fit=sqrt(axle*axle-.25*(b-f)**2);
    if(abs(fit-run)<.00035)break;
    run=fit;
  }
  cycle.rotation.x=Math.atan2(b-f,2*run);
  cycle.position.y=(b+f)*.5;
  front.position.set(bikeX,f,run);
  rear.position.set(bikeX,b,-run);
}

// A continuous circuit along the pavement and back behind the wall.
// Offset is positive towards the street on the outward leg.
const half=14.92,middle=-5.113,radius=1.439,turn=PI*radius;
const loop=4*half+2*turn;
function laneAt(s,offset,pt){
  let d=s+half;
  d-=loop*floor(d/loop);
  const r=radius+offset;
  if(d<half*2){
    pt.x=half-d;pt.z=middle+r;pt.yaw=-PI*.5;
  }else if((d-=2*half)<turn){
    const a=d/radius;
    pt.x=-half-r*sin(a);pt.z=middle+r*cos(a);pt.yaw=-PI*.5-a;
  }else if((d-=turn)<half*2){
    pt.x=d-half;pt.z=middle-r;pt.yaw=-1.5*PI;
  }else{
    const a=(d-2*half)/radius;
    pt.x=half+r*sin(a);pt.z=middle-r*cos(a);pt.yaw=-1.5*PI-a;
  }
  return pt;
}

// Four walkers share a single skin. Nothing here affects the population
// database. Stop the group before walking into the player's position.
function stroll(T,{root,joints},frames,h,origin){
  const solve=reach(T),low=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  const people=frames.map((obj,i)=>{
    const at=[2.322,1.139,-.162,-2.315][i];
    const stride=[1.107,1.07,1.16,1.113][i],offset=[-.11,.212,-.174,.237][i];
    const legs=sides.map(s=>{
      const get=name=>joints[(s<0?'l':'r')+name+i];
      return {s,tip:{},top:get('Thigh'),boot:get('Boot'),step:get('Step'),
        arm:get('Upper'),cuff:get('Lower'),hand:get('Hand')};
    });
    return {i,obj,at,offset,stride,legs,body:joints['body'+i],head:joints['face'+i],pos:{}};
  });
  const check={},c=cos(origin.angle*degree),s=sin(origin.angle*degree);
  function set({i,obj,legs,head,body,pos:p,offset,at,stride},distance,walking){
    const m=at+distance;
    laneAt(m,offset,p);
    p.y=h(p.x,p.z)+slab*smooth((p.z-curb+.451)/.87);
    obj.position.set(p.x,p.y,p.z);
    obj.rotation.y=p.yaw;
    const phase=m/stride+.267*i;
    const a=walking?cos(tau*(phase-.27)):0;
    let y=walking?hips+.018*(1-2*a*a):hips;
    for(const leg of legs)y=min(y,shoe(h,leg,p,m,stride,offset,phase+(leg.s>0?.5:0),walking));
    if(i===3)steer(joints,p,h,m,check,offset);
    const bob=y-hips;
    body.position.y=y;
    body.rotation.set(.048,.093*a,.026*a,'YXZ');
    head.position.y=1.37+bob;
    head.rotation.set(.084+.031*a,.11*a+(i%2?.843:-.173)*max(0,cos(.524*m+i*2.48))**3,-.037*a);
    for(const {s,top,boot,step,arm,cuff,hand}of legs){
      top.position.y=y;
      solve(top,boot,step.position,thigh,shin,.143*s,0,1);
      arm.position.set(s*.207,1.218+bob+s*.017*a,.056+s*.019*a);
      if(i===3&&s<0){
        const bar=joints.cycle;
        hand.position.set(bikeX+.227,.966-tyre+.051,.146);
        hand.position.applyQuaternion(bar.quaternion);
        hand.position.y+=bar.position.y;
        hand.rotation.x=-.997;
      }else if(i===2&&s<0){
        hand.position.set(-.233,1.159+bob,.322);
        hand.rotation.x=.532+a*.037;
      }else{
        hand.position.set(s*(.258+.017*a),.658+bob+.046*a*a,.12+s*.233*a);
        hand.rotation.x=i===1&&s>0?.114*a:-.168-s*.339*a;
      }
      solve(arm,cuff,hand.position,.323,.306,s*.516,-.503,-1);
    }
  }
  let then,standing,dist=0;
  return (pos,now)=>{
    const near=pos&&(pos.x-origin.x)**2+(pos.z-origin.z)**2<41**2;
    const pause=!near||!!low?.matches;
    if(!pause&&!standing&&then!=null&&now>=then&&now-then<32)return;
    const step=then==null?0:max(0,min(126,now-then))*.001095;
    then=now;
    let stop=pause;
    if(!stop){
      const x=pos.x-origin.x,z=pos.z-origin.z,u=x*c+s*z,v=c*z-x*s;
      for(const person of people){
        laneAt(dist+step+person.at,person.offset,check);
        const a=check.x-u,b=check.z-v,w=person.i===3?1.587:.966;
        if(a*a+b*b<w*w){stop=true;break;}
      }
    }
    if(stop&&standing)return;
    standing=stop;
    if(!stop)dist+=step;
    for(const person of people)set(person,dist,!stop);
    root.updateMatrixWorld(true);
  };
}

// The cut maize and the low rows on the other side of the pavement
// frame the view from the path through the greens.
function* strip({kit,h}){
  const {face}=kit;
  const next=source(107);
  const beds=[];
  for(const [x,z,s] of [[-7.83,5.466,1],[2.184,5.378,1]]){
    for(let i=0;i<3;i++){
      const u=x+i*.06*s,v=z+.585*i;
      beds.push([u,v]);
      const p=(j,t)=>{
        const a=u+.697*j,b=v+.263*t+.035*sin(j*1.326+i*2);
        return [a,h(a,b)+(t===0?.093:.024),b];
      };
      for(let j=0;j<10;j++){
        for(const t of sides)face(p(j,t),p(j+1,t),p(j+1,0),p(j,0),0x73624e,lime,.847);
      }
    }
  }
  const first=kit.count;
  yield;
  for(const [x,z] of beds){
    for(let j=0;j<6;j++){
      const u=x+j*1.114+.295+next()*.161,v=z+.182*(next()-.5);
      const y=h(u,v)+.031;
      const a=.45+.457*next(),c=.58+next()*.378;
      const t=.234+next()*.527;
      const pt=(w,p,r)=>[u+p*cos(a)+r*sin(a),y+w,v+p*sin(a)-r*cos(a)];
      const col=next()>.51?0xb69669:0xb8a583;
      face(pt(0,-.031,0),pt(0,.031,0),pt(t,.037,0),pt(t,.006,0),col,pine);
      face(pt(0,0,-.03),pt(0,0,.03),pt(t,.021,.013),pt(t,.021,-.014),col,pine);
      for(const s of sides){
        const p=t*c*.63;
        face(pt(p,.013,.026),pt(p,.013,-.026),
          pt(p+.12,.14*s,-.018),pt(p+.136,.146*s,.012),col,reed);
        face(pt(p+.136,.146*s,.012),pt(p+.12,.14*s,-.018),pt(p+.049,.253*s,.025),null,col);
      }
    }
  }
  yield;
  for(const [x,z] of beds){
    for(let j=0;j<8;j++){
      const u=x+.829*j+.546,v=z+.021*(next()-.5);
      const y=h(u,v)+.064,heading=next()*PI,t=.779+.318*next();
      for(let i=0;i<8;i++){
        const a=heading+i*2.392,c=cos(a),s=sin(a);
        const p=(d,w,r)=>[u+(d*c-w*s)*t,y+r*t,v+(d*s+w*c)*t];
        const inner=i>3;
        const d=inner?.086:.171,r=inner?.165:.057+.055*cos(1.59*j+2.39*i+.66);
        const col=inner?(i%2?0x98ae55:0xaabd61):(i%2?0x5e8636:0x748938);
        const left=p(d,-.103,r),right=p(d,.103,r);
        face(p(.016,-.046,0),p(.016,.046,0),right,left,col,lime,.397);
        const tip=inner?.042:.253+.057*sin(i*j);
        const a1=p(tip,-.07,r+.091),a2=p(tip,.063,r+.093);
        face(left,right,a2,a1,col,lime,.833);
        if(inner)face(a1,a2,p(.004,-.016,r+.128),null,col);
      }
    }
    yield;
  }
  return first;
}

// Keep the low earth ridges in winter. Cache the date and the observer
// so the botany lookup doesn't run in the pedestrian update loop.
function greens(g,first){
  const limit=g.index.array.indexOf(first);
  let last,day,bare=false;
  return (read,time=Date.now())=>{
    if(!read)return bare;
    const stamp=floor((time+32400000)/86400000);
    if(last===read&&day===stamp)return bare;
    last=read;day=stamp;
    const winter=read(time,40.67,27).k==='bare';
    if(winter!==bare)g.setDrawRange(0,winter?limit:g.index.count);
    return bare=winter;
  };
}

function* lane({T,origin,h,kit,block,actors,group,steps}){
  const context={kit,h,block,steps};
  yield* courtyard(context);
  for(const side of sides)yield* house(context,side);
  yield* straw(context);
  yield* yard(context);
  const first=yield* strip(context);
  const frames=[];
  for(let i=0;i<4;i++)frames.push(yield* neighbour(T,actors,i,group));
  return {
    name:'KP Kimchaek lane',label:'KP Kimchaek neighbours',
    focus:[0,.844,-5.8],radius:19,
    prepare:g=>greens(g,first),
    play:rig=>stroll(T,rig,frames,h,origin)
  };
}
export function createScenery(options){
  return tableau(options,lane,pattern,[]);
}
