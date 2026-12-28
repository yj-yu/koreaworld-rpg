// Walking a roadster past the Hoeryong store, looking into the windows.
// Photo and estimates in docs/NORTH_PHOTOS.md#hoeryong-store.
// Rigid parts use a single skeleton local to the bike, facing +X.
// The wheels roll freely and the pedals stay still.
import { workshop, plotHeight } from './north-display-kit.js';
import { rod } from './north-moorings.js';
import { rings } from './north-arm-poses.js';
import { skinned, reach, features, contacts, pavement } from './north-pedestrian.js';

const {PI,cos,sin,atan2,sqrt,abs,min,max,hypot}=Math;
const tau=2*PI,sides=[-1,1],limit=n=>min(1,max(0,n));
const steel=0x656963,tin=0xabaea1,rubber=0x202025,graphite=0x383c3c;
const enamel=0x205952,gilt=0xd9b45b,leather=0x473027,burgundy=0x812f27;
const top=1.076,bar=.206,radius=.335,base=.54;
const skin=0xc58c65,palm=0xddaa87,hair=0x231f21;
const coat=0x71594a,seam=0x967860,crease=0x503e33,shirt=0xd6d1be;
const slack=0x393b40,shadow=0x292931,edge=0x55575a;
const seat=-.239,near=.492,hip=.899,ankle=.081,sweep=1.074;
const thigh=.451,shin=.433,upper=.304,fore=.275;

function pipe(k,points,r,color){
  for(let i=1;i<points.length;i++)rod(k,points[i-1],points[i],r,color);
}

// Surface of revolution about a local axle. Open arcs make the thin
// rolled edge of the mudguard distinct from the moving rim below.
function lathe(k,x,y,profile,n=28,start=0,end=tau){
  for(let j=0;j<n;j++){
    const a=start+(end-start)*j/n,b=start+(end-start)*(j+1)/n;
    const point=(t,[d,z])=>[x+d*cos(t),y+d*sin(t),z];
    for(let i=1;i<profile.length;i++){
      const p=profile[i-1],q=profile[i];
      k.face(point(a,p),point(b,p),point(b,q),point(a,q),p[2],null,.84);
    }
  }
}

function wheel(k,s){
  const x=s*base;
  lathe(k,x,radius,[[.292,-.012,tin],[.301,-.016,steel],[.307,-.016,graphite],
    [.317,-.021,rubber],[.329,-.016,graphite],[radius,-.008,rubber],[radius,.008,rubber],
    [.329,.016,graphite],[.317,.021,rubber],[.307,.016,steel],[.301,.016,tin],
    [.292,.012,steel],[.292,-.012]],36);
  lathe(k,x,radius,[[.016,-.051,steel],[.032,-.035,tin],[.018,-.026,steel],
    [.018,.026,tin],[.032,.035,steel],[.016,.051]],10);
  for(let i=0;i<32;i++){
    const d=i%2?1:-1,t=i*tau/32,f=t+(i%4<2? .57:-.57);
    const rim=[x+.292*cos(t),radius+.292*sin(t),.003*d];
    rod(k,[x+.027*cos(f),radius+.027*sin(f),.034*d],rim,.00156,i%3?0x999c93:steel);
    if(i%8===0)rod(k,rim,[x+.271*cos(t),radius+.271*sin(t),.003*d],.003,gilt);
  }
  const v=s*.491;
  rod(k,[x+.263*cos(v),radius+.263*sin(v),0],[x+.292*cos(v),radius+.292*sin(v),0],.0047,steel);
  const t=s*2.771;
  lathe(k,x,radius,[[.18,-.004,0xe9c57d],[.224,-.004,gilt],[.224,.004,0xffd57d],[.18,.004,gilt],
    [.18,-.004]],3,t-.069,t+.069);
}

function fenders(k,s){
  const x=base*s,dark=0x183838;
  const start=s>0?.703:-.155,end=s>0?3.35:2.926;
  lathe(k,x,radius,[[.348,-.029,dark],[.355,-.029,enamel],[.363,-.017,enamel],
    [.363,.017,enamel],[.355,.029,dark],[.348,.029]],17,start,end);
  lathe(k,x,radius,[[.364,-.004,tin],[.364,.004]],17,start+.051,end-.056);
  const tip=s>0?end:start;
  k.box(x+.352*cos(tip),radius+.352*sin(tip)-.039,0,.014,.089,.065,graphite);
  rod(k,[x,radius,-.079],[x,radius,.079],.013,steel);
  for(const d of sides){
    k.box(x,radius,d*.076,.024,.024,.019,tin);
    for(const a of [s>0?2.375:.744,s>0?3.093:.031])
      rod(k,[x,radius,d*.044],[x+.353*cos(a),radius+.353*sin(a),d*.023],.0039,steel);
  }
}

function chassis(k){
  const head=[.334,.945,0],stay=[.404,.697,0],pivot=[.006,.32,0],post=[-.13,.834,0];
  rod(k,pivot,stay,.0148,enamel);
  pipe(k,[head,post,pivot],.0148,enamel);
  rod(k,head,stay,.022,enamel);
  rod(k,[.415,.735,0],[.316,.978,0],.013,tin);
  rod(k,[-.112,.762,0],[-.151,.923,0],.011,tin);
  // Set each pinstripe against the side face of its own tube.
  function trim([x,y],[u,v],a,b,s){
    const at=t=>[x+(u-x)*t,y+(v-y)*t,.015*s];
    rod(k,at(a),at(b),.0023,gilt);
    rod(k,at(a-.072),at(a-.028),.0023,gilt);
  }
  for(const s of sides){
    trim(pivot,stay,.316,.532,s);
    trim(post,head,.409,.727,s);
    trim(pivot,post,.587,.657,s);
  }
  for(const s of sides){
    pipe(k,[stay,[.44,.49,.045*s],[.465,.404,.052*s],[base,radius,.053*s]],.011,enamel);
    const axle=[-base,radius,.054*s];
    pipe(k,[post,axle,pivot],.011,enamel);
    // Tubular rear rack, stays, lamp and spring clamp.
    rod(k,axle,[-.676,.762,.081*s],.0067,steel);
    rod(k,axle,[-.405,.762,.081*s],.0057,steel);
    pipe(k,[[-.102,.754,.025*s],[-.313,.757,.081*s],[-.747,.76,.081*s]],.008,steel);
    rod(k,[-.641,.784,.033*s],[-.354,.783,.033*s],.004,tin);
  }
  for(let i=0;i<6;i++)rod(k,[-.313-i*.087,.765,-.086],[-.313-i*.087,.765,.086],.0049,tin);
  k.box(-.748,.742,0,.045,.055,.094,graphite);
  k.box(-.774,.745,0,.015,.042,.079,0xb53327);
  // A tinted lacquer chain case with a light lip.
  rod(k,[-.543,.36,-.069],[.002,.411,-.069],.007,tin);
  rod(k,[-.547,.305,-.069],[.002,.24,-.069],.004,graphite);
  for(const z of [-.084,-.063])
    k.face([-.56,.301,z],[.004,.234,z],[.007,.417,z],[-.543,.362,z],enamel);
  rod(k,[.006,.32,-.116],[.006,.32,.116],.022,steel);
  lathe(k,.006,.32,[[.018,-.092,steel],[.082,-.092,enamel],[.09,-.081,tin],
    [.09,-.047,enamel],[.022,-.047]],18);
  lathe(k,.006,.32,[[.061,-.093,gilt],[.066,-.093]],18);
  for(const s of sides){
    const x=.006+s*.058,y=.32-s*.154;
    rod(k,[.006,.32,s*.105],[x,y,s*.105],.012,tin);
    k.box(x,y,s*.149,.077,.02,.101,rubber);
    k.box(x-.041,y,s*.154,.006,.012,.073,gilt);
    k.box(x,y,s*.201,.031,.024,.008,steel);
    // A visible pair of springs under the saddle.
    const spring=[];
    for(let j=0;j<=32;j++){
      const a=j*PI/4;
      spring.push([-.224+.018*cos(a),.858+j*.00156,.049*s+.018*sin(a)]);
    }
    pipe(k,spring,.0026,steel);
    pipe(k,[[-.15,.887,0],[-.179,.859,.042*s],[-.237,.861,.05*s]],.0047,tin);
    k.box(-.225,.86,s*.049,.036,.007,.041,steel);
  }
  rings(k,[[-.17,.891,0,.101,.074],[-.176,.908,0,.118,.079,graphite],
    [-.178,.929,0,.114,.082,leather],[-.184,.942,0,.098,.07,0x694a36]],14);
  rings(k,[[-.066,.907,0,.06,.023],[-.057,.921,0,.074,.033,leather],
    [-.058,.938,0,.065,.029,0x644738]],10);
  for(const s of sides){
    for(let i=0;i<3;i++){
      const t=.093+i*.397;
      k.box(-.176-.11*sin(t),.919,s*.081*cos(t),.007,.006,.006,gilt);
    }
  }
}

function steering(k){
  const neck=[.314,1.031,0];
  rod(k,[.32,.953,0],neck,.017,tin);
  for(const s of sides){
    pipe(k,[neck,[.328,1.032,.129*s],[.31,1.069,.186*s],
      [bar,top,s*.206],[bar,top,s*.304]],.011,tin);
    rod(k,[bar,top,s*.199],[bar,top,s*.312],.018,rubber);
    for(let i=0;i<7;i++)k.box(bar,top,s*(.202+i*.017),.038,.038,.004,graphite);
    pipe(k,[[.283,1.041,.174*s],[.197,1.031,.22*s],[.201,1.031,.287*s]],.0045,steel);
    pipe(k,[[.198,1.031,.219*s],[.321,.996,.074*s],[.348,.887,.046*s],[.416,.712,.052*s]],.003,graphite);
    rod(k,[.341,.942,.046*s],[.449,.934,.127*s],.0082,steel);
    rod(k,[.541,.336,.064*s],[.581,.732,.117*s],.0057,steel);
  }
  k.barrel(.292,-.171,[[1.054,.02,steel],[1.084,.03,steel],
    [1.092,.034,tin],[1.106,.027,tin],[1.114,.006]],12);
  rod(k,[.267,1.093,-.15],[.231,1.116,-.177],.005,graphite);
  // Lamp attached to the front lip of the basket.
  rod(k,[.699,.763,-.049],[.733,.808,-.027],.0058,steel);
  rod(k,[.699,.763,.049],[.733,.808,.027],.0058,steel);
  k.box(.725,.845,0,.097,.082,.092,steel);
  k.box(.778,.845,0,.026,.073,.08,0xf7d683);
  k.box(.792,.847,0,.008,.05,.063,0xffeeba);
  k.box(.781,.888,0,.061,.008,.083,graphite);
}

// Tapered wire basket, parcel in a folded cloth, two spring onions.
function basket(k){
  const at=(u,v,t)=>[.582+u*(.105+.039*t),.727+.232*t,v*(.145+.049*t)];
  k.box(.582,.727,0,.212,.011,.292,graphite);
  for(const s of sides){
    for(let j=0;j<=5;j++){
      const h=j/5,r=j===5?.006:j===0?.004:.002;
      rod(k,at(-1,s,h),at(1,s,h),r,graphite);
      rod(k,at(s,-1,h),at(s,1,h),r,graphite);
    }
    for(const u of sides)rod(k,at(u,s,0),at(u,s,1),.0036,graphite);
    for(let i=0;i<10;i++){
      const a=-1+i*.2,b=a+.2;
      if(i)rod(k,at(a,s,0),at(a,s,1),.0021,graphite);
      if(i)rod(k,at(s,a,0),at(s,a,1),.0025,graphite);
      rod(k,at(s,a,.22),at(s,b,.84),.0018,steel);
    }
    rod(k,at(-1,s,0),at(1,s,1),.0034,steel);
    rod(k,at(1,s,0),at(-1,s,1),.0024,steel);
  }
  const saffron=0xd8994a;
  rings(k,[[.567,.737,.025,.081,.116],[.568,.798,.017,.087,.123,0x9b5634],
    [.573,.86,.017,.098,.135,0xac5c35],[.572,.931,.028,.119,.131,saffron],
    [.583,.977,.026,.101,.126,0xd08a37],[.547,1.039,.043,.059,.062,saffron],
    [.541,1.058,.029,.029,.038,0xaa5431]],14);
  for(const s of sides){
    const edge=[[.576,.801,.12],[.609,.905,.144],[.637,.994,.1],[.562,1.036,.052]];
    pipe(k,edge.map(([x,y,z])=>[x,y,.023+s*z]),.006,0x8f3b21);
    rings(k,[[.54,1.035,.034,.024,.022],[.543,1.062,.036+s*.021,.023,.027,burgundy],
      [.54,1.09,.028+s*.056,.031,.023,0xa3392e],[.547,1.094,.029+s*.058,.014,.014,0xc04a2c]],8);
    const x=.564+s*.042;
    rod(k,[x,.806,-.069],[x,.995,-.139],.014,0xebe5ae);
    rod(k,[x,.986,-.134],[x+.012,1.048,-.164],.012,0x8ba752);
    for(let j=-1;j<=1;j++){
      const p=[x+.012,1.043,-.164];
      const q=[x+.024+j*.033,1.14-j*.027,-.207+s*.03];
      const tip=[q[0]+j*.04,q[1]+.033,q[2]-.037];
      k.face([p[0]-.012,p[1],p[2]],[p[0]+.012,p[1],p[2]],q,null,0x69873b);
      k.face([p[0]-.012,p[1],p[2]],q,tip,null,0x497138);
    }
  }
}

function jacket(k){
  // Upright box pleats flank the seam of the short jacket.
  const add=(p,y,z,w,d,c)=>[seat+p,y,near+z,w,d,c];
  rings(k,[
    add(0,.801,0,.071,.136),add(-.006,.84,0,.112,.179,crease),
    add(-.006,.873,0,.115,.181,slack),add(0,.912,0,.102,.149,shadow),
    add(0,.927,0,.118,.177,crease),add(.004,.976,0,.122,.18,seam),
    add(.018,1.008,0,.118,.168,coat),add(.016,1.042,0,.124,.165,crease),
    add(.021,1.08,0,.12,.164,coat),add(.031,1.228,0,.132,.19,coat),
    add(.037,1.302,0,.126,.202,coat),add(.042,1.368,0,.089,.202,coat),
    add(.046,1.392,0,.078,.142,seam),add(.05,1.407,0,.071,.114,shirt)
  ],18);
  rings(k,[add(.051,1.384,0,.07,.074),add(.054,1.425,0,.067,.07,crease),
    add(.06,1.449,0,.061,.066,palm),add(.061,1.483,0,.066,.064,skin)],12);
  const pt=(x,y,z=0)=>[seat+x,y,near+z];
  const line=[[.115,.944],[.125,.992],[.136,1.081],[.16,1.201],[.163,1.272],[.146,1.344]];
  pipe(k,line.map(p=>pt(p[0]+.009,p[1])),.0051,crease);
  for(const [x,y] of line)k.box(...pt(x+.015,y),.008,.015,.015,0xb89670);
  for(const s of sides){
    const z=s*.099;
    const tip=pt(.163,1.258),fold=pt(.096,1.396,s*.113),inner=pt(.145,1.347);
    k.face(inner,pt(.046,1.425,s*.074),fold,null,shirt);
    k.face(inner,fold,tip,null,shirt);
    k.face(pt(.102,1.398,s*.118),pt(.174,1.309,s*.052),pt(.15,1.25,s*.039),null,seam);
    k.face(pt(.055,1.421,s*.09),pt(.1,1.386,s*.129),pt(.17,1.328,s*.071),null,coat);
    k.face(pt(.168,1.19,s*.056),pt(.124,1.19,s*.143),pt(.126,1.291,s*.139),
      pt(.169,1.291,s*.056),coat,null,.76);
    k.face(pt(.175,1.263,s*.056),pt(.132,1.263,s*.143),pt(.133,1.298,s*.143),
      pt(.178,1.298,s*.056),seam,null,.72);
    k.box(...pt(.155,1.268,z),.012,.011,.012,0xb49372);
    rod(k,pt(.089,1.062,s*.115),pt(.112,.991,s*.092),.006,crease);
    k.box(...pt(.087,1.383,.125*s),.03,.009,.074,coat);
  }
  k.box(...pt(.164,1.32,-.076),.007,.013,.025,0xa93225);
}

function cap(k){
  const x=seat+.065;
  k.place(0,0,near,0);
  features(k,x,hair,skin,palm,.118);
  rings(k,[[x-.057,1.46,0,.027,.058],[x-.059,1.477,0,.037,.071,hair],
    [x-.052,1.518,0,.047,.08,hair],[x-.028,1.568,0,.085,.094,hair],
    [x-.014,1.612,0,.107,.096,hair]],14);
  const brown=0x594a3b;
  rings(k,[[x-.005,1.569,0,.111,.1],[x-.007,1.586,0,.113,.103,crease],
    [x-.008,1.605,0,.115,.103,brown],[x+.001,1.622,0,.118,.108,seam],
    [x+.006,1.658,0,.112,.104,brown],[x,1.676,0,.092,.089,brown],
    [x-.017,1.682,0,.054,.066,0x79664e]],16);
  for(let i=-7;i<7;i++){
    const brim=(j,t)=>{
      const a=j*PI/15;
      return [x+.021+(.158-.082*t)*cos(a),1.581+.019*t-.028*sin(a)**2,.103*sin(a)];
    };
    k.face(brim(i,0),brim(i,1),brim(i+1,1),null,brown);
    k.face(brim(i,0),brim(i+1,1),brim(i+1,0),null,brown);
    rod(k,brim(i,0),brim(i+1,0),.0036,crease);
  }
  for(const s of sides){
    rod(k,[x-.047,1.615,.098*s],[x+.066,1.608,.084*s],.003,crease);
    k.box(x+.06,1.608,.089*s,.01,.012,.007,0xb19468);
  }
  k.box(x+.112,1.626,0,.011,.018,.029,0xd0b483);
  k.place(0,0,0,0);
}

function limb(k,rows){
  rings(k,rows.map(([x,y,r,c,d=r])=>[x,y,0,r,d,c]),11);
}

function sleeves(k,high){
  const h=high?upper:fore;
  limb(k,high?[
    [0,-h-.044,.047],[0,-h-.01,.066,crease],[0,-h+.019,.07,coat],
    [.002,-h+.065,.069,coat],[-.006,-h+.076,.068,crease],
    [-.005,-h+.092,.075,coat],[.001,-.066,.083,coat],[.004,-.017,.082,coat],
    [.002,.022,.067,seam],[0,.047,.043,coat]
  ]:[
    [0,-h-.011,.039],[0,-h+.021,.046,crease],[.002,-h+.027,.056,seam],
    [0,-h+.062,.062,coat],[-.005,-h+.073,.059,crease],
    [0,-h+.101,.066,coat],[0,-.122,.066,coat],[.004,-.033,.069,coat],
    [0,.01,.062,coat],[0,.026,.043,crease]
  ]);
  if(!high)k.box(0,-h+.041,-.057,.009,.011,.008,0xceb186);
}

function leg(k,high){
  const h=high?thigh:shin;
  limb(k,high?[
    [.003,-h-.046,.069],[.006,-h-.02,.076,shadow],
    [.009,-h+.024,.082,slack],[.003,-h+.049,.082,slack],
    [-.003,-h+.104,.086,slack],[0,-.196,.096,slack],
    [-.004,-.094,.103,slack,.093],[0,-.016,.108,slack,.091],[0,.027,.084,shadow]
  ]:[
    [0,-h-.012,.066],[0,-h+.004,.067,edge],[.002,-h+.045,.072,slack],
    [-.005,-h+.068,.075,shadow],[-.001,-h+.074,.077,edge],
    [-.006,-.22,.075,slack],[-.011,-.104,.081,slack],
    [-.014,-.049,.077,shadow],[0,-.018,.081,slack],[.006,.019,.07,slack]
  ]);
  rod(k,[.009,-h+.031,.074],[.015,-.107,.083],.0018,edge);
}

function shoe(k){
  const row=(x,y,w,d,c)=>[x,y-ankle,0,w,d,c];
  rings(k,[row(.057,0,.135,.054),row(.057,.022,.137,.056,rubber),
    row(.056,.029,.138,.055,0x493933),row(.054,.062,.13,.056,0x362d29),
    row(.046,.071,.118,.054,leather),row(.003,.111,.081,.049,0x342f2b),
    row(.002,.156,.063,.049,rubber)],14);
  for(let i=0;i<3;i++)rod(k,[.108-.014*i,.01+i*.011,-.035],
    [.099-.014*i,.012+i*.011,.035],.0036,0x736254);
  for(const s of sides)rod(k,[.094,-.016,.051*s],[.164,-.033,.028*s],.0022,seam);
}

// This hand stays fixed to the grip. The elbow is solved from the
// moving shoulder, keeping all four fingers in contact on slopes.
const wrist=[bar-.06,top+.04,.269];
function handle(k){
  const at=(x,y,z)=>[bar+x,top+y,.254+z];
  rod(k,wrist,at(.007,.036,.005),.031,skin);
  rod(k,at(.001,.032,-.028),at(.001,.036,.037),.024,skin);
  for(let i=0;i<4;i++){
    const p=-.026+.0195*i;
    pipe(k,[at(.001,.046,p),at(.029,.035,p),at(.033,.005,p),
      at(.022,-.014,p),at(.006,-.019,p)],.0097,palm);
    rod(k,at(.034,.004,p-.005),at(.034,.008,p+.004),.004,0xedbd96);
  }
  pipe(k,[at(-.04,.035,.033),at(-.028,.004,.056),at(-.006,-.018,.049)],.012,skin);
}

function freeHand(k){
  limb(k,[[-.003,-.088,.019,palm,.014],[.006,-.062,.038,palm,.018],
    [0,-.02,.034,skin,.017],[0,.018,.031,skin,.02]]);
  for(let i=-1;i<=2;i++){
    const x=i*.017-.005;
    pipe(k,[[x,-.061,.002],[x,-.099,.006],[x+.004,-.117+i*i*.003,-.009]],.0089,skin);
  }
  rod(k,[.023,-.019,.006],[.049,-.077,-.015],.013,palm);
}

function* model(T){
  const k=workshop(T),parts=[];
  const at=(id,p=[0,0,0])=>parts.push([id,p,k.count]);
  at('bike',[0,radius,0]);
  chassis(k);
  yield;
  steering(k);handle(k);
  for(const s of sides)fenders(k,s);
  yield;
  basket(k);
  yield;
  for(const s of sides){
    at('wheel'+s,[base*s,radius,0]);
    wheel(k,s);
    yield;
  }
  at('hips',[seat,hip,near]);jacket(k);
  yield;
  at('head',[seat+.065,1.423,near]);cap(k);
  yield;
  at('hand');freeHand(k);
  for(const s of sides){
    at('arm'+s);sleeves(k,true);
    at('cuff'+s);sleeves(k,false);
    at('thigh'+s);leg(k,true);
    at('shin'+s);leg(k,false);
    at('shoe'+s);shoe(k);
    yield;
  }
  return skinned(T,k,parts,null,'KP Hoeryong roadster',new T.Vector3(0,.81,.163),1.46);
}

function gait(T,{joints:j,root},ground){
  const bend=reach(T),target=new T.Vector3();
  const {bike,hips,head,hand}=j;
  return (travel,time,walk,looking)=>{
    const rear=ground(-base,0),front=ground(base,0),mid=(rear+front)/2;
    const pitch=atan2(front-rear,2*base);
    bike.rotation.z=pitch;
    const phase=travel/sweep+.012,beat=tau*phase,shift=near+.018*sin(beat);
    const left=cos(beat);
    const y=ground(seat,near)-mid+hip-.022*left*left;
    const lean=-.048-.016*sin(time*2)-.02*walk;
    hips.position.set(seat,y,shift);
    hips.rotation.z=lean;
    const follow=(part,x,h,z)=>{
      part.position.set(seat+x*cos(lean)-h*sin(lean),y+x*sin(lean)+h*cos(lean),shift+z);
    };
    follow(head,.065,1.423-hip,0);
    const turn=-.44*looking-(1-looking)*(.108+.157*sin(.837*time));
    head.rotation.set(0,turn,lean+.027+.025*sin(2*beat),'YZX');
    for(const s of sides){
      const wheel=j['wheel'+s];
      wheel.position.set(base*s*cos(pitch),radius+(s>0?front:rear)-mid,0);
      wheel.rotation.z=-travel/radius;
      const thighBone=j['thigh'+s],shoe=j['shoe'+s];
      const f=(phase+(s<0? .5:0))%1;
      const swing=limit((f-.569)/.431),air=sin(PI*swing);
      const x=seat+(.2845-f+swing*swing*(3-2*swing))*sweep,z=near+s*.101;
      const a=ground(x-.078,z),b=ground(x+.192,z);
      const tilt=atan2(b-a,.27)-.243*walk*air*sin(tau*swing);
      const floor=max(a+.078*sin(tilt),b-.192*sin(tilt));
      shoe.position.set(x,floor-mid+ankle*cos(tilt)+.081*walk*air+.001,z);
      shoe.rotation.z=tilt;
      thighBone.position.set(seat,y,shift+s*.093);
      bend(thighBone,j['shin'+s],shoe.position,thigh,shin,1,0,s*.105);
      const shoulder=j['arm'+s];
      follow(shoulder,.038,1.322-hip,s*.178);
      if(s<0){
        target.fromArray(wrist).sub(bike.position).applyQuaternion(bike.quaternion).add(bike.position);
      }else{
        const sway=walk*(-.161*left);
        follow(hand,.091+sway,-.071+.06*left*left*walk,.25);
        hand.rotation.set(.066,0,sway*.75);
        target.copy(hand.position);
      }
      bend(shoulder,j['cuff'+s],target,upper,fore,-1,.043,.389*s);
    }
    root.updateMatrixWorld(true);
    return mid;
  };
}

function animate(T,site,rig){
  const {mesh,joints}=rig;
  const {x,z,angle,height}=site;
  const a=angle*PI/180,c=-cos(a),s=-sin(a);
  const from=62.04,lane=5.64,home=47*sweep,length=from-2.43;
  const wx=x-c*from+s*lane,wz=z-s*from-c*lane;
  const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  mesh.rotation.y=-a-PI;
  let px,pz,prev,dist=home,pace=0,time=0,wait=5.6,stop,walk=0,look=1;
  const floor=(u,v)=>height(px+u*c-v*s,pz+u*s+v*c);
  const pose=gait(T,rig,floor);
  const shade=contacts(T,mesh,8,'KP Hoeryong roadster shadows');
  return (now,pos,hour)=>{
    const dt=prev==null?0:max(0,min(.125,(now-prev)*.001));
    prev=now;
    const game=globalThis.__game;
    hour??=game?.clockH?.()??12;
    const sky=game?.weather?.mode;
    mesh.visible=false;
    if(!pos||hour<7||hour>=18||sky==='storm'||sky==='rain'||sky==='snow')return;
    const still=reduced?.matches,travel=still?home:dist;
    px=wx+c*travel;pz=wz+s*travel;
    const dx=pos.x-px,dz=pos.z-pz,range=hypot(dx,dz);
    const front=dx*c+dz*s,side=dz*c-dx*s;
    if(!still){
      time+=dt;
      wait=max(0,wait-dt);
      look=limit(look+dt*(wait>0?2.03:-1.34));
      // Brake at the end of a stride. If somebody steps directly
      // into the path, keep the wheels still and settle the lifted foot.
      if(front<-.968||front>3.486||side<-.914||side>1.428)stop=undefined;
      else if(stop==null){
        const step=sweep*.5;
        stop=front<2.25||pace<.03?dist:Math.ceil((dist+.017)/step)*step;
      }
      const left=(dist<home?home:length)-dist;
      const desired=wait>0?0:min(1.133,sqrt(4.64*min(left,stop==null?3:max(0,stop-dist))));
      pace+=max(-dt*2.32,min(1.14*dt,desired-pace));
      dist+=pace*dt;
      if(stop!=null&&dist>=stop){dist=stop;pace=0;}
      if(travel<home&&dist>=home){dist=home;pace=0;wait=5.6;}
      walk=limit(walk+(pace>.01?5:-6)*dt);
      if(dist>=length){dist=pace=walk=0;stop=undefined;wait=9.7;}
    }
    const alpha=limit(min(travel/4.4,(length-travel)/3.8,(100-range)/21));
    if(!alpha)return;
    const mid=pose(travel,still?0:time,still?0:walk,still?1:look);
    mesh.position.set(px,mid,pz);
    mesh.visible=true;
    mesh.material.opacity=alpha;
    mesh.castShadow=range<57;
    if(shade.begin(alpha*limit((55-range)/11))){
      shade.patch(floor,mid,0,0,.968,.303,73);
      shade.patch(floor,mid,seat,near,.428,.313,78);
      for(const s of sides){
        const p=joints['shoe'+s].position;
        const weight=limit(1-(p.y-ankle+mid-floor(p.x,p.z))/.09);
        shade.patch(floor,mid,p.x+.118,p.z,.127,.059,217*weight);
        shade.patch(floor,mid,p.x-.027,p.z,.081,.061,198*weight);
        shade.patch(floor,mid,s*base,0,.148,.046,216);
      }
      shade.finish();
    }
  };
}

export function createScenery({T,scene,terrain,sites:[site]}){
  const u=Math.floor(site.x/1000),v=Math.floor(site.z/1000);
  let next,closed=false;
  const ready=terrain(u,v).then(tile=>{
    if(closed)return;
    const height=plotHeight(u,v,tile);
    next=pavement({T,scene,sites:[{...site,height}]},model,animate);
    return next.ready;
  });
  return {ready,frame(ms,pos,hour){next?.frame(ms,pos,hour);},dispose(){
    if(closed)return;
    closed=true;
    next?.dispose();
    next=null;
  }};
}
