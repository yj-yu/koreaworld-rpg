// The seated visitors at the pond and shared figure details face +X.
// The measured lengths in the pose builder are model dimensions.
import { rings } from './north-arm-poses.js';
import { rod } from './north-moorings.js';

const {PI,sin,cos,hypot}=Math;
const sides=[-1,1],ink=0x252324,shadow=0x382921,grey=0x909496;
const white=0xe7e3d5,rust=0x81483a,sole=0x312f33,leather=0x3d3430;
const gold=0xad914f,steel=0xacaba8;
const brown=0x674f44,khaki=0x7e7664,dark=0x222533;
const players=[
  {coat:brown,panel:0x795e50,seam:0x47382e,trousers:dark,shoe:leather,skin:0xbd805b,hair:0x332f30},
  {coat:khaki,panel:0x938775,seam:0x625a4d,trousers:0x47473f,shoe:0x332d29,skin:0xc48a69,hair:0x312b2a}
];
const add=(p,u,v,w)=>[p[0]+u,p[1]+v,p[2]+w];
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
const cross=([a,b,c],[u,v,w])=>[b*w-c*v,c*u-a*w,a*v-b*u];
const unit=a=>{const d=hypot(...a);return a.map(k=>k/d);};

// A tapered section between joints. Use the same reference in all
// poses so the sleeve cannot flip when the hand lowers.
function taper(kit,a,b,rows,n=7,ref=[0,0,1]){
  const axis=unit(b.map((v,i)=>v-a[i]));
  const u=unit(cross(ref,axis)),v=cross(axis,u);
  let prior;
  for(const [t,r,w,col] of rows){
    const p=mix(a,b,t),ring=[];
    for(let i=0;i<n;i++){
      const s=r*cos(i*2*PI/n),q=w*sin(i*2*PI/n);
      ring.push(p.map((k,j)=>k+u[j]*s+v[j]*q));
    }
    if(prior)for(let i=0;i<n;i++){
      const j=(i+1)%n;
      kit.face(prior[i],prior[j],ring[j],null,col,null,.857);
      kit.face(prior[i],ring[j],ring[i],null,col,null,.857);
    }
    prior=ring;
  }
}
function joint(kit,p,q,r,s,col,ref,n=6){
  taper(kit,p,q,[[-.084,r*.36,r*.36],[.038,r,r,col],[.82,s,s,col],[1.043,.003,.003,col]],n,ref);
}
function oval(kit,[x,y,z],w,h,d,col,n=8){
  rings(kit,[[x,y-h,z,w*.161,d*.161],[x,y-.48*h,z,w*.874,d*.874,col],
    [x,y+.198*h,z,w,d,col],[x,y+.78*h,z,.62*w,.62*d,col],
    [x,y+h,z,w*.111,d*.111,col]],n);
}

export { add, mix, oval, joint, taper, portrait, sleeve };

function portrait(kit,base,pitch,{skin,hair,fringe,temples},age){
  const c=cos(pitch),s=sin(pitch);
  const p=(x,y,z)=>add(base,c*x+s*y,c*y-s*x,z);
  const seam=temples??(age?0x635c55:0x4e4743);
  const count=14;
  // The cheek, temple and forehead turn as a unit with the eyes.
  function contour(rows){
    let last;
    for(const [x,y,w,d,col] of rows){
      const loop=[];
      for(let i=0;i<count;i++){
        const a=-2*PI*i/count;
        loop.push(p(x+w*cos(a),y,d*sin(a)));
      }
      if(last)for(let i=0;i<count;i++){
        const j=(i+1)%count;
        kit.face(last[i],last[j],loop[j],null,col,null,.882);
        kit.face(last[i],loop[j],loop[i],null,col,null,.882);
      }
      last=loop;
    }
    for(let i=1;i<count-1;i++)kit.face(last[0],last[i],last[i+1],null,rows.at(-1)[4]);
  }
  contour([[.053,-.115,.028,.031],[.032,-.091,.064,.061,skin],
    [.012,-.056,.089,.083,skin],[.001,-.014,.104,.092,skin],
    [-.005,.022,.106,.092,skin],[-.008,.066,.105,.086,skin],
    [-.011,.094,.089,.076,age?skin:hair],[-.025,.115,.069,.063,hair],
    [-.028,.128,.018,.016,hair]]);
  contour([[-.081,-.063,.014,.056],[-.066,-.011,.051,.084,hair],
    [-.047,.044,.076,.098,hair],[-.019,.091,.085,.085,hair],
    [-.019,.123,.06,.061,hair],[-.028,.135,.026,.033,hair]]);
  if(age){
    // A lighter, thinning crown.
    contour([[-.012,.107,.048,.037],[-.012,.123,.046,.033,0x625048],
      [-.019,.133,.037,.025,0x806454],[-.023,.136,.028,.019,0x907365]]);
  }else if(fringe!==null){
    for(let i=-2;i<3;i++){
      const q=i*.025;
      oval(kit,p(.052+.004*i,.091-.003*i*i,q),.039,.041,.032,i%2?hair:(fringe??ink));
    }
  }
  for(const k of sides){
    oval(kit,p(-.016,-.026,.092*k),.019,.033,.014,skin);
    oval(kit,p(-.008,-.021,.102*k),.008,.019,.006,0x9f634f,6);
    joint(kit,p(-.028,.068,.089*k),p(.004,.004,.091*k),.016,.009,seam,undefined,5);
    const line=(x,y,z,u,v,w,r,col)=>rod(kit,p(x,y,z*k),p(u,v,w*k),r,col);
    line(.099,.025,.014,.092,.031,.041,.0039,hair);
    line(.092,.031,.041,.078,.027,.063,.0028,hair);
    line(.104,.006,.018,.097,.009,.039,.0027,ink);
    line(.097,.009,.039,.087,.01,.052,.0021,ink);
    line(.1,.006,.027,.097,.005,.035,.0035,shadow);
    line(.099,.001,.019,.092,.004,.038,.0015,0xab7156);
    line(.087,.008,.05,.076,.004,.062,.0013,rust);
    line(.086,.003,.05,.078,.001,.061,.0012,0xa36b51);
    line(.099,-.046,.018,.088,-.065,.036,.0013,0xa46b51);
    for(let i=0;i<3;i++)line(-.102,.016*i,.06,-.048,.031+.012*i,.094,.0016,seam);
  }
  const tip=p(.128,-.035,0);
  for(const k of sides){
    kit.face(p(.103,.023,0),p(.101,-.043,k*.016),tip,null,skin);
    kit.face(tip,p(.101,-.043,k*.016),p(.104,-.051,0),null,0xa86f54);
  }
  for(const k of sides){
    rod(kit,p(.100,-.064,.0004*k),p(.096,-.067,.024*k),.0019,0x714337);
    rod(kit,p(.099,-.069,.0004*k),p(.096,-.067,.021*k),.0016,0xa36552);
    rod(kit,p(.104,-.045,.012*k),p(.115,-.043,.007*k),.0019,rust);
  }
}

function uniform(kit,palette){
  const {coat,panel,seam,skin}=palette;
  const body=[[0,.086,0,.127,.159],[.027,.173,0,.174,.194,coat],
    [.068,.284,0,.161,.183,coat],[.132,.421,0,.152,.184,panel],
    [.193,.556,0,.149,.216,coat],[.21,.607,0,.109,.179,coat],
    [.216,.635,0,.081,.091,seam]];
  rings(kit,body,12);
  // Project the placket, overlapping flaps and buttons onto the same
  // twelve-sided chest. Straddle each fold rather than bridging a hollow.
  function front(y,z,lift=.004){
    const i=body.findIndex(r=>r[1]>=y);
    const [x1,y1,,w1,d1]=body[i-1],[x2,y2,,w2,d2]=body[i];
    const t=(y-y1)/(y2-y1),d=d1+t*(d2-d1),w=w1+t*(w2-w1),f=Math.abs(z)/d;
    const extent=f<=.5?1-.26795*f:.866025-(f-.5);
    return [x1+(x2-x1)*t+w*extent+lift,y,z];
  }
  joint(kit,[.214,.548,0],[.287,.716,0],.075,.073,skin,undefined,9);
  for(const k of sides){
    // Folded collar and pointed lapel.
    const p=(x,y,z)=>[x,y,z*k];
    kit.face(p(.148,.658,.062),p(.168,.59,.148),p(.312,.579,.107),null,panel);
    kit.face(p(.148,.658,.062),p(.312,.579,.107),p(.301,.653,.044),null,panel);
    kit.face(p(.306,.646,.044),p(.324,.556,.116),p(.322,.476,.061),null,panel);
    kit.face(p(.306,.646,.044),p(.322,.476,.061),p(.313,.518,.01),null,panel);
    kit.face(p(.308,.582,.029),p(.309,.526,.011),p(.323,.578,.062),null,seam);
    const a=front(.384,.036*k),b=front(.384,.126*k);
    const u=front(.484,.036*k),v=front(.484,.126*k);
    const m=front(.384,.092*k),n=front(.484,.099*k);
    kit.face(a,m,n,u,panel);
    kit.face(m,b,v,n,panel);
    rod(kit,a,m,.002,seam);rod(kit,m,b,.002,seam);
    const q=front(.446,.096*k,.012);
    kit.face(u,n,q,front(.456,.036*k,.011),coat);
    kit.face(n,v,front(.456,.126*k,.011),q,coat);
    rod(kit,u,n,.0022,seam);rod(kit,n,v,.0022,seam);
    oval(kit,front(.453,.085*k,.012),.004,.006,.006,seam,6);
  }
  for(const h of [.236,.302,.368,.434,.5]){
    oval(kit,front(h,0),.006,.008,.008,seam,7);
  }
  const trim=[.194,.284,.421,.532].map(h=>front(h,.015));
  for(let i=1;i<trim.length;i++)rod(kit,trim[i-1],trim[i],.0028,seam);
  oval(kit,front(.506,-.103,.009),.006,.009,.006,gold);
  oval(kit,front(.506,-.103,.014),.003,.007,.005,rust);
}

// Fold one leg underneath, the other across it. Keep shoe tips beside
// the mat and both outside knees clear of the loose pieces.
function crossed(kit,{trousers,shoe},i){
  rings(kit,[[-.008,.001,0,.117,.126],[0,.033,0,.141,.165,trousers],
    [.007,.102,0,.156,.184,trousers],[.021,.146,0,.132,.171,trousers]],12);
  for(const side of sides){
    const s=i?-side:side;
    const knee=[s>0?.331:.264,s>0?.133:.153,.345*side];
    const ankle=[s>0?.362:.205,.093,-side*.029];
    const hip=[.008,.119,side*.103];
    taper(kit,hip,knee,[[-.135,.074,.08],[.115,.113,.128,trousers],[.61,.131,.113,trousers],
      [.89,.108,.118,trousers],[1.112,.056,.055,trousers],[1.133,.003,.003,trousers]],9);
    const ref=[1,0,0];
    taper(kit,knee,ankle,[[-.13,.043,.061],[-.067,.091,.092,trousers],
      [.26,.102,.094,trousers],[.553,.078,.083,trousers],[.633,.088,.087,trousers],
      [.816,.077,.073,trousers],[.85,.061,.064,dark],[.96,.047,.054,grey]],8,ref);
    // Toe box, heel, dark welt, instep and laces.
    const tip=add(ankle,-.033,-.046,-.159*side);
    taper(kit,ankle,tip,[[-.39,.019,.03],[-.267,.061,.043,shoe],[.03,.057,.052,shoe],
      [.433,.049,.055,shoe],[.802,.039,.054,shoe],[1.03,.018,.038,shoe],
      [1.063,.004,.003,sole]],8,ref);
    const under=add(ankle,-.02,-.079,-.065*side);
    oval(kit,under,.057,.013,.13,sole,10);
    for(let j=0;j<4;j++){
      const p=mix(ankle,tip,.096+.088*j);
      rod(kit,add(p,-.028,.046,0),add(p,.027,.049,-side*.009),.0029,0x756962);
    }
  }
}

function sleeve(kit,shoulder,elbow,wrist,palette,watch){
  const {coat,seam,panel,skin}=palette;
  taper(kit,shoulder,elbow,[[-.23,.031,.042],[-.086,.091,.084,coat],
    [.146,.087,.087,panel],[.65,.074,.078,coat],[.689,.081,.082,coat],
    [.937,.07,.079,coat],[1.106,.046,.052,coat],[1.13,.002,.002,seam]],8);
  const stop=watch ? .781 : .87;
  taper(kit,elbow,wrist,[[-.126,.027,.045],[.026,.083,.078,coat],
    [.19,.074,.081,panel],[.31,.081,.079,coat],[stop-.102,.069,.068,coat],
    [stop-.081,.072,.066,seam],[stop,.061,.059,panel],[stop+.014,.037,.04,seam],
    [1.07,.04,.033,skin]],8);
  if(!watch)return;
  taper(kit,elbow,wrist,[[.847,.041,.043],[.865,.046,.046,steel],
    [.935,.046,.046,steel],[.947,.042,.042,grey]],10);
  const q=mix(elbow,wrist,.899);
  const bezel=add(q,.025,0,-.033);
  oval(kit,bezel,.024,.026,.014,steel,10);
  oval(kit,add(bezel,.006,0,-.01),.018,.02,.008,ink,9);
  rod(kit,add(bezel,.01,0,-.019),add(bezel,.007,.014,-.018),.0016,white);
  rod(kit,add(bezel,.01,0,-.019),add(bezel,-.001,-.004,-.017),.0018,white);
}

function relaxed(kit,p,a,side,skin){
  joint(kit,p,a,.034,.037,skin,undefined,8);
  for(let i=0;i<4;i++){
    const b=add(a,(i-1.48)*.015,0,(i-1.48)*.009);
    const tip=add(b,.011,-.041+Math.abs(i-1)*.005,-.031*side);
    joint(kit,b,tip,.009,.007,skin,undefined,5);
  }
  joint(kit,add(a,.027,.017,0),add(a,.037,-.018,-side*.017),.011,.009,skin);
}

export function seated(kit,i){
  const person=players[i],{skin}=person;
  crossed(kit,person,i);
  uniform(kit,person);
  const base=[.292,.738,0];
  portrait(kit,base,i ? .648 : .562,person,i);
  const wrist=i?[.382,.24,.182]:[.412,.226,.214];
  sleeve(kit,[.182,.568,.189],[.089,.293,.306],wrist,person,false);
  relaxed(kit,wrist,[.461,.19,.182],1,skin);
  if(i){
    const watch=[.362,.537,-.091];
    sleeve(kit,[.184,.565,-.188],[.298,.267,-.235],watch,person,true);
    // Knuckles against the jaw, thumb tucked under the chin.
    const fist=[.335,.607,-.057];
    joint(kit,watch,fist,.038,.041,skin,undefined,8);
    for(let j=0;j<4;j++){
      const base=add(fist,-.004,.002,.019*(j-1));
      const joint1=add(base,.014-j*.002,.026-.004*j,0),end=add(joint1,-.027,.003,.004);
      joint(kit,base,joint1,.011,.01,skin,undefined,6);
      joint(kit,joint1,end,.01,.008,skin,undefined,5);
    }
    joint(kit,add(fist,-.018,-.03,0),add(fist,-.04,.002,.02),.015,.013,skin);
  }
}

// Shoulder to wrist, then to the fingertip. A small adjustment of the
// elbow keeps the upper arm and forearm lengths constant at both ends
// of the gesture. Only this sleeve and hand need a second pose.
export function pointing(kit,t){
  const person=players[0],{skin}=person;
  const finger=[.631+.052*t,.049+.118*(1-t),-.202+.035*(t-1)];
  const wrist=add(finger,-.099,.128,-.013);
  const shoulder=[.196,.554,-.181];
  const axis=wrist.map((v,i)=>v-shoulder[i]),d=hypot(...axis);
  const f=(.306**2-.277**2+d*d)/(2*d*d);
  const q=unit(cross(axis,[.4,.71,-.51])),w=Math.sqrt(.306**2-(f*d)**2);
  const elbow=axis.map((v,i)=>shoulder[i]+f*v-q[i]*w);
  sleeve(kit,shoulder,elbow,wrist,person,false);
  const palm=add(finger,-.025,.079,-.004);
  joint(kit,wrist,palm,.035,.033,skin,undefined,8);
  joint(kit,add(palm,.012,.005,.006),finger,.012,.008,skin);
  for(let j=0;j<3;j++){
    const p=add(palm,.002-.014*j,0,-.009-.009*j);
    const mid=add(p,.009,-.043+j*.004,0),end=add(mid,-.024,-.016,.005);
    joint(kit,p,mid,.01,.009,skin,undefined,5);
    joint(kit,mid,end,.009,.007,skin,undefined,5);
  }
  joint(kit,add(palm,-.026,.014,.028),add(palm,0,-.033,.024),.012,.011,skin);
}
