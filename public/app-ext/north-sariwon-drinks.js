// Two fictional neighbours sitting under the pennants at Sariwon.
// Human poses face +X. The ceramic jar and hand are in the same frame.
import { workshop, footprint } from './north-display-kit.js';
import { add, mix, oval, joint, taper, portrait, sleeve } from './north-janggi-coats.js';
import { rod } from './north-moorings.js';
import { rings } from './north-arm-poses.js';

const {PI,cos,sin,abs,min,max,sqrt,hypot,floor}=Math;
const tau=2*PI,sides=[-1,1],blank=[500,17,0,0];
const white=0xffffff,ink=0x292532,leather=0x342d2d,rubber=0x211e22;
const wine=0x60323d,pearl=0xd8c6ad,brass=0xc89857;
const navy=0x24283c,stone=0xbcb5b2,paper=0xf3ecd9;
const coat={coat:0xb29886,panel:0xc2ab99,seam:0x8b6a5d,trousers:0x4e433f,
  shoe:0x462c29,skin:0xba7957,hair:0x333039,fringe:null,temples:0x736355};
const shirt={coat:0xa9bcd0,panel:0xc0cddc,seam:0x8399ab,trousers:0x363640,
  shoe:leather,skin:0xc08660,hair:0x302d2f};
const server=[3.946,2.151,100],reader=[2.621,2.197,91];

const print=[6,6,295,116],roses=[310,6,128,116];
function* paint(T){
  const data=new Uint8Array(512*128*4).fill(255);
  function stamp([x,y,w,h],fn){
    for(let j=-3;j<h+4;j++)for(let i=-3;i<w+4;i++){
      const u=min(w,max(0,i)),v=min(h,max(0,j));
      const k=fn(u,v),a=4*((127-j-y)*512+x+i);
      data[a]=k>>16;data[a+1]=k>>8;data[a+2]=k;
    }
  }
  // Draw an original two-page spread. A landscape runs across the
  // fold, with the pavilion in the hills and a line of courtyard roofs.
  stamp(print,(i,j)=>{
    if(i<8||j<6||i>287||j>109)return paper;
    if(j<11)return i<63?wine:0xc1957a;
    if(j<15||j>70&&j<77)return paper;
    if(j>70){
      const a=(i-8)%48;
      return a>39||(j%4)>1||a>24&&j>103?paper:
        (j%4)?0xb3a798:(j*5+i*7)%13<4?0xab9b88:0x676262;
    }
    const u=abs(i-92);
    if(u<33&&j>35-.011*u*u&&j<41-.007*u*u)return navy;
    if(u<21&&j>36&&j<54)return j<43?0x6a9880:u%9<3?0x973f35:0xe5c895;
    if(u<23&&j>23&&j<37-.003*u*u)return j<27-.007*u*u?navy:u%9<2?0x802c28:0xa6b7a2;
    if(u<15&&j>21&&j<25)return navy;
    for(const x of [28,59,133,217,261]){
      const h=26+x%13,w=abs(i-x);
      if(w<2&&j>h&&j<64)return leather;
      if(j>h&&j<h+19&&w<3+(j-h)*.58-((j-h)%6))return 0x355048;
    }
    if(j>53){
      const a=abs(i%38-19);
      return j<55+a*.35?0x899669:j<61+a*.3?0x4f5658:a<15?0xe1c4a1:0x703634;
    }
    if(j>47+3*sin(i*.091)+5*cos(i*.04))return 0x637847;
    return j>34+7*cos(i*.08)+11*sin(i*.046)?0x91a58a:0xadc7df;
  });
  yield;
  stamp(roses,(i,j)=>{
    const x=((i+floor(j/29)*16)%32)-16,y=j%29-14;
    const d=hypot(x,y),a=Math.atan2(y,x);
    if(d<2.35)return brass;
    if(d<7+2.4*sin(5*a+d*.7))return y>3?0xa45153:d<5?0xe3b19a:0xbb716a;
    if(abs(x*.52-y)<3&&d<15)return x<0?0x5a7771:0x819685;
    return abs(x)>14||abs(y)>12?0x462d46:0x2b2438;
  });
  const map=new T.DataTexture(data,512,128);
  map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=true;
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;
  map.needsUpdate=true;
  return map;
}

// A split calabash has a thick, much lighter cut edge. Shape the
// hollow side separately so both the rim and the pale inside show.
function bowl(kit,p,n,long=false,flip=1,scale=1,yaw=0){
  const section=[
    [.28,-.061],[.62,-.051,0xb57436],[.91,-.029,0xd99147],
    [1,0,0xe5aa5a],[.98,.009,0xefbc76],[.88,.009,0xffe4aa],
    [.86,-.014,0xffedbf],[.63,-.038,0xffdfad],[.21,-.05,0xf7d79b]
  ];
  const point=(i,j)=>{
    const [r,y]=section[j],a=i*tau/n,k=cos(a),q=sin(a);
    if(long){
      const neck=k<0?1-.27*k:1;
      return add(p,r*.067*k*neck,y+.003*k*q,r*.062*q*(1+.08*k));
    }
    // Drying gourds narrow at the waist. The wider lobe has a
    // deeper cavity. Turn the spare shells over on the metal tray.
    const waist=1-.681/(1+22*(k+.077)**2);
    const u=-r*.081*q*(1+.179*k)*waist*scale,v=r*.129*k*scale;
    return add(p,u*cos(yaw)-v*sin(yaw),flip*(y+.008*r*q-.003*k*r),
      v*cos(yaw)+u*sin(yaw));
  };
  for(let i=0;i<n;i++){
    const p0=j=>point(i,j),p1=j=>point(i+1,j);
    for(let j=1;j<section.length;j++){
      const tint=section[j][2],a=p0(j-1),b=p1(j-1),c=p1(j),d=p0(j);
      kit.face(b,a,d,null,tint,null,.854);
      kit.face(b,d,c,null,tint,null,.854);
    }
    kit.face(p0(0),p1(0),add(p,0,-.061*flip,0),null,0xaa6b39);
    kit.face(p1(8),p0(8),add(p,0,-.05*flip,0),null,0xf8d697);
  }
}

function tray(kit){
  kit.place(3.215,.755,2.961,-12);
  const {box}=kit;
  box(0,.009,0,.352,.016,.339,0xa09c95);
  box(0,.017,0,.344,.003,.329,0xceccc5);
  for(const side of sides){
    const lip=side*.176;
    rod(kit,[-.181,.037,lip],[.18,.037,lip],.005,0xe7dfd4);
    rod(kit,[lip,.037,-.175],[lip,.037,.175],.005,0xe7dfd4);
    box(lip,.023,0,.006,.025,.35,stone);
    box(0,.023,lip,.347,.025,.008,stone);
    for(let j=0;j<2;j++){
      const x=side*.078,z=.008-j*.011;
      bowl(kit,[x,(side<0?.036:.08)+j*.027,z],24,false,side,1-j*.057,.087*side+.029*j);
    }
  }
  // A spare bottle at the far edge. The cloudy walls pick up
  // the pink tablecloth at the bottom and the sky at the neck.
  kit.place(3.639,.755,3.198,0);
  kit.barrel(0,0,[[0,.045,0xa69987],[.013,.054,0xe3ded1],[.024,.051,0xcfcabc],
    [.038,.049,0xe7e3d7],[.107,.051,0xe8e6da],[.117,.049,0xe0ded4],
    [.144,.05,0xe8e5de],[.201,.047,0xd7d8d3],[.229,.026,0xd7dfdf],
    [.248,.02,0xbcbec2],[.252,.022,0xd3d7d8],[.26,.021,0x668190],
    [.263,.023,0x91a8b0],[.278,.024,0x98b3bd],[.282,.02]],16);
  kit.place(3.352,.755,3.283,-4);
  kit.box(0,.005,0,.274,.009,.155,0xd3c4aa);
  kit.face([-.136,.011,.077],[.136,.011,.077],[.136,.011,-.077],
    [-.136,.011,-.077],white,print);
}

function jar(kit){
  const x=.713,z=.151,ivory=0xe5d9c5,bisque=0xf8f1de,band=0x9f6a40;
  kit.barrel(x,z,[[.755,.095,0xad8660],[.771,.096,bisque],[.797,.133,ivory],
    [.861,.155,bisque],[.913,.153,bisque],[.941,.123,ivory],[.95,.117,band],
    [.955,.117,bisque],[.965,.126,ivory],[.982,.126,bisque],[.982,.111,ivory],
    [.957,.11,ivory],[.939,.116,0xdecca3],[.939,.014]],28);
  for(let j=0;j<12;j++){
    const a=j*tau/12;
    const p=(t,h,r=.1559)=>[x+r*cos(a+t),h,z+r*sin(a+t)];
    for(const k of sides){
      const b=p(.114*k,.868),c=p(.139*k,.891,.155);
      kit.face(p(0,.861),b,c,null,j%2?0x808854:0x6f8169);
      kit.face(p(0,.861),c,p(.026*k,.887,.155),null,j%2?0x9f9f64:0x649182);
    }
    kit.face(p(-.046,.891),p(0,.88),p(.046,.891),p(0,.902,.155),wine);
  }
}

function legs(kit,{trousers,shoe},small){
  const hem=small?0x695853:0x42424e;
  const {box}=kit;
  for(const k of sides){
    const hip=[-.021,.555,.085*k],knee=[.374,.487,.103*k];
    const ankle=small?[.337,.104,k===1?.04:-.12]:[.423,.109,.116*k];
    taper(kit,hip,knee,[[-.178,.026,.051],[-.102,.079,.086,trousers],
      [.113,.091,.097,trousers],[.29,.085,.097,hem],[.518,.08,.086,trousers],
      [.91,.074,.074,trousers],[1.083,.056,.069,hem],[1.147,.024,.026,trousers]],9);
    taper(kit,knee,ankle,[[-.144,.028,.041],[-.053,.078,.074,trousers],
      [.166,.083,.079,trousers],[.212,.071,.066,hem],[.279,.074,.072,trousers],
      [.738,.061,.068,trousers],[.762,.069,.072,hem],[.916,.057,.058,trousers],
      [.937,.059,.059,hem],[.941,.039,.037,leather],[1.103,.039,.037,ink]],8);
    const [x,,z]=ankle;
    // The shoes touch the paving. Keep the right shoe tucked behind
    // the folding brace of the little table.
    oval(kit,[x+.058,.024,z],.131,.024,.053,rubber,12);
    box(x-.016,.013,z,.081,.026,.079,rubber);
    const toe=[x+.183,.042,z+.017*k];
    taper(kit,add(ankle,-.062,-.038,0),toe,[
      [-.012,.01,.02],[.063,.031,.046,shoe],[.31,.051,.051,shoe],
      [.557,.037,.054,shoe],[.798,.034,.051,shoe],[.957,.023,.037,shoe],
      [1,.011,.014,rubber]],9);
    for(let j=0;j<3;j++)
      rod(kit,[x+.02+j*.022,.104-.007*j,z-.032],[x+.035+j*.022,.098-.007*j,z+.039],
        .004,small?0x805b4a:0x645c57);
  }
}

function body(kit,who,small){
  const {skin,coat:tint,panel,seam}=who;
  const rows=[
    [-.012,.515,0,.12,.17],[-.011,.613,0,.153,.194,tint],
    [.019,.675,0,.161,.201,tint],[.021,.703,0,.157,.189,panel],
    [.039,.771,0,.136,.18,tint],[.069,.84,0,.118,.189,tint],
    [.078,.853,0,.127,.195,panel],[.097,.949,0,.136,.191,tint],
    [.125,1.027,0,.106,.217,tint],[.128,1.058,0,.092,.154,panel],
    [.132,1.082,0,.057,.081,tint],[.138,1.089,0,.034,.046,seam]
  ];
  rings(kit,rows,16);
  taper(kit,[.138,1.038,0],[.193,1.178,0],[
    [0,.077,.078],[.45,.064,.063,skin],[1,.065,.062,skin]],10);
  for(let i=1;i<8;i++){
    const [x,y,,r]=rows[i],[a,b,,s]=rows[i+1];
    const l=[x+r+.003,y,0],u=[a+s+.003,b,0];
    rod(kit,l,u,.004,seam);
    if(i%2===1)oval(kit,add(l,.004,.009,0),.006,.009,.009,small?wine:pearl,6);
  }
  for(const k of sides){
    const a=[.18,1.077,.091*k],b=[.228,1.003,.081*k],p=[.258,.972,.009*k];
    kit.face(a,b,p,null,small?panel:paper,null,.831);
    kit.face(a,p,[.226,1.062,.017*k],null,small?panel:paper,null,.831);
    rod(kit,a,b,.005,small?seam:stone);
    rod(kit,b,p,.004,small?seam:stone);
    // Flaps fold over the outer panels.
    const u=[.147,.689,.136*k],v=[.14,.752,.13*k];
    const w=[.063,.761,.19*k],f=[.041,.694,.197*k];
    kit.face(u,v,w,null,seam);kit.face(u,w,f,null,seam);
    kit.face(add(v,.004,-.029,0),v,w,add(w,.005,-.029,0),panel);
    rod(kit,v,w,.004,seam);
  }
  if(!small){
    oval(kit,[.235,1.029,0],.021,.032,.022,navy);
    // Shape the blade to the folds across the chest.
    const line=[[.248,1.017,.012],[.249,.949,.023],[.232,.887,.027],
      [.213,.852,.028],[.202,.805,.033],[.194,.762,.036],[.192,.727,0]];
    for(let i=1;i<line.length;i++){
      const [x,y,w]=line[i-1],[u,v,d]=line[i];
      kit.face([x,y,w],[x,y,-w],[u,v,-d],d?[u,v,d]:null,navy);
    }
    rod(kit,[.232,.882,-.03],[.237,.895,.028],.0038,brass);
  }
}

function headPoint(base,pitch){
  const c=cos(pitch),s=sin(pitch);
  return (x,y,z)=>add(base,c*x+s*y,c*y-s*x,z);
}

function spectacles(kit,p){
  for(const k of sides){
    const eye=[.114,.008,.037*k];
    const corner=i=>{
      const a=i*tau/12,dz=.029*cos(a);
      return p(eye[0]-.412*dz,eye[1]+.021*sin(a),eye[2]+k*dz);
    };
    for(let j=0;j<12;j++)rod(kit,corner(j),corner(j+1),.0018,0x4a3b2f);
    rod(kit,corner(0),p(-.007,.019,.099*k),.0023,leather);
    rod(kit,p(.121,.014,.012*k),p(.125,.017,0),.002,brass);
    oval(kit,corner(0),.003,.003,.005,brass,5);
  }
}

function kerchief(kit,p){
  // Fold the print around an opening that widens over the cheeks.
  const rows=[
    [-.178,-.043,.145,.155,.262],[-.095,-.023,.134,.134,.58],
    [.024,-.024,.119,.117,.883],[.097,-.019,.103,.088,.628],
    [.137,-.022,.073,.049,.159],[.146,-.024,.016,.02,0]
  ];
  const count=24;
  function point(i,j){
    const [y,x,r,w,h]=rows[j],a=h+(tau-2*h)*i/count;
    const d=sin(7*a+j*.841)*.006;
    return p(x+(r+d)*cos(a),y+d,.998*(w+d)*sin(a));
  }
  const [x,y,w,h]=roses;
  for(let j=0;j<rows.length-1;j++){
    for(let i=0;i<count;i++){
      const a=point(i,j),b=point(i+1,j),c=point(i+1,j+1),d=point(i,j+1);
      const u=x+w*(i%12)/12,v=y+h*(4-j)/5;
      kit.face(b,a,d,null,white,[u+w/12,v,-w/12,h/5],.81);
      kit.face(d,c,b,null,white,[u,v+h/5,w/12,-h/5],.81);
    }
    for(const k of [0,count])rod(kit,point(k,j),point(k,j+1),.004,wine);
  }
  for(let j=0;j<count;j++)kit.face(point(j+1,5),point(j,5),p(-.024,.149,0),null,wine);
  oval(kit,p(.102,-.124,0),.046,.036,.049,0x492e47);
  for(const k of sides){
    const tip=[.279+.016*k,.883+.024*k,k*.128];
    const panel=(j,u)=>{
      const a=j/5,l=.042*(1-.19*a)*u;
      return add(mix(p(.114,-.128,k*.014),tip,a),
        .019*sin(j*.52)+l*.408,.014*sin(u+j),l);
    };
    for(let j=0;j<5;j++){
      const a=panel(j,-1),b=panel(j,1),c=panel(j+1,1),d=panel(j+1,-1);
      kit.face(a,b,c,null,white,[x,y+j*h/5,w/2,h/5]);
      kit.face(c,d,a,null,white,[x+w/2,y+(j+1)*h/5,-w/2,-h/5]);
      rod(kit,a,d,.0045,wine);rod(kit,b,c,.003,navy);
    }
    for(let j=-4;j<=4;j++){
      const a=panel(5,j/4);
      rod(kit,a,add(a,.012,-.039-.006*cos(j*8),.012*k),.0026,ink);
    }
  }
}

function* person(kit,who){
  const small=who===coat;
  const [x,z,a]=small?server:reader;
  kit.place(x,0,z,a);
  legs(kit,who,small);
  body(kit,who,small);
  yield;
  const p=small?[.216,1.196,0]:[.223,1.213,0],angle=small?.351:.508;
  portrait(kit,p,angle,who,!small);
  const shape=headPoint(p,angle);
  if(small)kerchief(kit,shape);else spectacles(kit,shape);
  yield;
}

// A bent elbow lies on the circle cut by the upper arm and forearm
// spheres. Project the preferred bend into the plane of that circle.
function reach(kit,who,side,wrist){
  const shoulder=[.111,1.016,.184*side];
  const axis=wrist.map((v,i)=>v-shoulder[i]);
  const d=hypot(...axis),f=(.294**2-.26**2+d*d)/(2*d*d);
  const down=[-.16,-1,side*(who===coat&&side>0?.493:.327)];
  const q=axis.reduce((s,k,i)=>s+k*down[i],0)/(d*d);
  const bend=axis.map((k,i)=>down[i]-k*q);
  const h=sqrt(.294**2-(f*d)**2)/hypot(...bend);
  const elbow=axis.map((k,i)=>shoulder[i]+f*k+h*bend[i]);
  sleeve(kit,shoulder,elbow,wrist,who,false);
}

function reading(kit){
  const [x,y,w,h]=print;
  // The fold and outer edges curl towards the reader.
  function page(i,k){
    return [.46+.167*k-.022*i*i,.754+.183*k-.023*abs(i)+.011*i,i*.244];
  }
  for(let i=-4;i<4;i++){
    const a=page(i/4,0),b=page((i+1)/4,0),c=page((i+1)/4,1),d=page(i/4,1);
    const shade=i<0?.983:.93;
    kit.face(a,b,c,d,white,[x+(i+4)*w/8,y,w/8,h],shade);
    for(const k of [1,2])
      rod(kit,add(a,k*.001,-.003*k,0),add(b,k*.001,-.003*k,0),.0017,k===1?stone:paper);
  }
  for(const k of sides){
    const p=page(.935*k,.427),palm=add(p,.008,-.017,.029*k);
    const wrist=add(palm,-.083,-.038,-.009*k);
    reach(kit,shirt,k,wrist);
    joint(kit,wrist,palm,.035,.038,shirt.skin);
    for(let j=0;j<4;j++){
      const q=add(palm,.007+j*.009,.002+j*.012,-.008*k);
      joint(kit,q,add(q,.013,.015,-.055*k),.009,.008,shirt.skin);
    }
    joint(kit,add(palm,-.036,.008,-.006*k),add(palm,-.012,.04,-.062*k),.013,.01,shirt.skin);
  }
}

function cup(kit){
  // Support the smaller lobe from below. The fingertips curve
  // up around the shell, leaving the hollow clear.
  const p=[.54,.906,-.143],palm=add(p,-.027,-.09,-.059);
  const wrist=add(palm,-.092,.029,-.049);
  reach(kit,coat,-1,wrist);
  bowl(kit,p,26,false,1,.912,-.122);
  const {skin}=coat;
  joint(kit,wrist,palm,.034,.032,skin);
  for(let j=0;j<4;j++){
    const q=add(palm,-.012,.009,.021-.015*j);
    const b=add(q,.059,[.012,.019,.028,.037][j],-.006);
    joint(kit,q,b,.01,.009,skin);
    const c=add(b,.033,.023,-.008);
    joint(kit,b,c,.01,.008,skin);
    joint(kit,c,add(c,.007,.026,.001),.009,.007,skin);
  }
  const joint1=add(p,-.057,-.051,-.078);
  joint(kit,add(palm,-.031,.016,0),joint1,.014,.014,skin);
  joint(kit,joint1,add(joint1,-.003,.044,.011),.013,.01,skin);
}

function lift(kit,t){
  const [x,z,a]=server;
  kit.place(x,0,z,a);
  const pull=max(0,t*2-1);
  const p=[.724-.077*pull,.929+.243*t-.056*pull,.151-.089*pull];
  bowl(kit,p,16,true);
  // The narrow end of the shell rises over the rolled lip of the jar.
  const grip=add(p,-.214,.11,0),neck=add(p,-.093,.082,0);
  // Lift it vertically until it clears the porcelain, then draw
  // it towards the spare cup. The small surface stays level.
  for(let i=0;i<18;i++){
    const pt=j=>add(p,.052*cos(j*tau/18),-.018,.046*sin(j*tau/18));
    kit.face(pt(i+1),pt(i),add(p,0,-.018,0),null,0xe6d5af);
  }
  taper(kit,add(p,-.071,-.01,0),neck,[
    [-.011,.011,.019],[.149,.017,.024,0xf0bf78],[.78,.014,.019,0xe9b36b],
    [.976,.017,.02,0xe8b06a],[1.134,.013,.015,0xffcc8b],[1.16,.002,.002,pearl]],10);
  taper(kit,neck,add(grip,-.046,.011,0),
    [[-.074,.009,.012],[.059,.016,.02,0xe3a85f],[.74,.018,.019,0xd8994e],
    [.917,.027,.028,0xc78743],[1,.017,.019,0xe5b76f],[1.03,.003,.004,pearl]],10);
  const palm=add(grip,.003,-.004,.032),wrist=add(grip,-.061,-.026,.034);
  reach(kit,coat,1,wrist);
  const {skin}=coat;
  joint(kit,wrist,palm,.034,.035,skin);
  for(let j=0;j<4;j++){
    const q=add(grip,(j-1.5)*.017,(1.5-j)*.006,0);
    const b=add(q,0,.023,.017),c=add(q,.004,.021,-.017);
    joint(kit,add(q,.001,-.012,.031),b,.011,.01,skin);
    joint(kit,b,c,.01,.009,skin);
    joint(kit,c,add(q,.009,-.007,-.023),.009,.008,skin);
  }
  joint(kit,add(palm,-.012,-.022,0),add(grip,.032,-.025,-.014),.016,.011,skin);
}

export function createScenery({T,scene,sites:[site],collider}){
  const {x,y,z,angle}=site,radians=angle*PI/180,c=cos(radians),s=sin(radians);
  const blocks=[];
  // Fit straight backs to the bench. Rotating the rectangles with
  // the readers' shoulders catches walkers in the lane behind them.
  for(const [u,w] of [[3.887,.363],[2.613,.334]]){
    const v=2.457;
    blocks.push(footprint({x:x+c*u-s*v,y,z:z+s*u+c*v,angle},
      w,-.47,.449,1.37));
  }
  let gone=false,still,moving;
  const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  function watch(hour,pos,ms=performance.now()){
    if(!still)return;
    const weather=globalThis.__game?.weather?.mode;
    const open=hour>=9&&hour<18&&weather!=='rain'&&weather!=='snow'&&weather!=='storm';
    if(open!==still.visible){
      if(open&&pos&&blocks.some(b=>pos.x>b.x0-.43&&pos.x<b.x1+.43&&
        pos.z>b.z0-.43&&pos.z<b.z1+.43))return;
      still.visible=moving.visible=open;
      if(open)collider?.addExtra(blocks);
      else collider?.removeExtra(blocks);
    }
    if(!open)return;
    const active=pos&&(pos.x-x)**2+(pos.z-z)**2<38**2&&!reduced?.matches;
    const k=active?max(0,min(1,.527-.666*cos(ms*.00129))):.667;
    const t=2*k*k*(3-2*k);
    moving.morphTargetInfluences[0]=1-abs(t-1);
    moving.morphTargetInfluences[1]=max(0,t-1);
  }
  function* build(){
    const kit=workshop(T,128,blank);
    yield* person(kit,shirt);
    reading(kit);
    yield;
    yield* person(kit,coat);
    cup(kit);jar(kit);
    yield;
    tray(kit);
    const fixed=kit.finish();
    yield;
    const pose=t=>{
      const m=workshop(T,128,blank);
      lift(m,t);
      return m.finish();
    };
    const arm=pose(0),base=arm.attributes.position;
    arm.morphAttributes.position=[];
    arm.morphAttributes.normal=[];
    arm.morphTargetsRelative=true;
    for(const t of [.5,1]){
      yield;
      const f=pose(t),p=f.attributes.position;
      for(let i=0;i<p.array.length;i++)p.array[i]-=base.array[i];
      arm.morphAttributes.position.push(p);
      // The folded sleeve turns enough for its highlights to shift.
      // Unpack the signed bytes before subtracting the resting normal.
      const d=new Float32Array(p.array.length);
      const a=arm.attributes.normal,b=f.attributes.normal;
      for(let i=0;i<d.length;i++)d[i]=(b.array[i]-a.array[i])/127;
      arm.morphAttributes.normal.push(new T.BufferAttribute(d,3));
      f.dispose();
    }
    arm.computeBoundingBox();arm.computeBoundingSphere();
    const map=yield* paint(T);
    const material=new T.MeshLambertMaterial({vertexColors:true,map,side:T.DoubleSide});
    function place(g,name){
      const m=new T.Mesh(g,material);
      m.name=name;m.position.set(x,y,z);m.rotation.y=-radians;
      m.castShadow=m.receiveShadow=true;m.visible=false;
      m.updateMatrix();m.matrixAutoUpdate=false;
      scene.add(m);return m;
    }
    still=place(fixed,'KP Sariwon by the table');
    moving=place(arm,'KP Sariwon gourd dipper');
    // north-world shows both together once the bench is in place.
  }
  const job=build();
  const ready=Promise.resolve().then(()=>{
    if(gone)return;
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* source viewer */ }
  });
  return {ready,watch,dispose(){
    if(gone)return;
    gone=true;
    if(!still){job.return();return;}
    if(still.visible)collider?.removeExtra(blocks);
    for(const m of [still,moving]){
      scene.remove(m);globalThis.__koopRest?.discard(m.geometry);
      m.geometry.dispose();
    }
    still.material.map.dispose();still.material.dispose();
    still=moving=null;
  }};
}
