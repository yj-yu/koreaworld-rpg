// Six groups along the Taedong. Each ensemble is modelled in the front
// elevation, with its own footing and the documented figures and objects.
// The unseen backs, individual features and drapery are interpretations.
import { sin, cos, PI, TAU, hypot, max, tint, mix, add, scale, diff } from './model-kit.mjs';
const rock=0xc3bdae,gray=0xb1ac9e,light=0xdad5c7,edge=0xe5dfce,seam=0x78756e;
const sides=[-1,1],unit=p=>scale(p,1/(hypot(...p)||1));
const cross=([x,y,z],[u,v,w])=>[y*w-z*v,z*u-x*w,x*v-y*u];

// Carve in local metres. Every section is an ellipse, allowing the
// stance, turn of the head and shoulder line to vary independently.
function tools(m,y0=0,s=1) {
  const n=m.near?11:5;
  const to=([x,y,z])=>[s*x,y0+s*y,s*z];
  const face=(a,b,c,d,t)=>m.face(to(a),to(b),to(c),to(d),t);
  const triangle=(a,b,c,t)=>m.tri(to(a),to(b),to(c),t);
  const box=(x,y,z,w,h,d,t=rock)=>m.box(x*s,z*s,w*s,d*s,y0+(y-h/2)*s,y0+(y+h/2)*s,t);
  function shell(profile,t=rock,k=n,fold=0,turn=0){
    const ring=([x,y,z,rx,rz],i)=>{
      const a=TAU*(i+.5)/k+turn,r=1+(i%2?1:-1)*fold;
      return [x+rx*r*cos(a),y,z+rz*r*sin(a)];
    };
    for(let j=1;j<profile.length;j++){
      const a=profile[j-1],b=profile[j];
      for(let i=0;i<k;i++){
        const A=ring(a,i),B=ring(a,(i+1)%k),C=ring(b,(i+1)%k),D=ring(b,i);
        face(B,A,D,C,fold&&i%2?tint(t,.938):t);
        if(j===1)triangle(a.slice(0,3),A,B,tint(t,.84));
        if(j===profile.length-1)triangle(b.slice(0,3),C,D,t);
      }
    }
  }
  // A short tapered section along an arbitrary axis. Shells covering
  // the joints hide the cut ends, so the internal faces can be omitted.
  function taper(a,b,r,R=r,t=rock,k=m.near?7:4){
    const e=unit(diff(b,a)),i=unit(cross(e,Math.abs(e[1])>.85?[1,0,0]:[0,1,0])),j=cross(e,i);
    const v=u=>add(scale(i,cos(u*TAU/k)),scale(j,sin(u*TAU/k)));
    for(let h=0;h<k;h++){
      const l=v(h),w=v(h+1);
      face(add(a,scale(l,r)),add(a,scale(w,r)),add(b,scale(w,R)),add(b,scale(l,R)),t);
    }
  }
  function ball([x,y,z],w,h=w,d=w,t=rock,k=m.near?7:4){
    const row=(y1,r)=>[x,y+h*y1,z,w*r,d*r];
    shell(m.near&&k>=6?[row(-.932,.39),row(-.43,.922),row(.27,.99),row(.86,.56)]:
      [row(-.88,.44),row(0,1),row(.88,.43)],t,k);
  }
  function crease(pts,r,t=light){
    for(let j=1;j<pts.length;j++)taper(pts[j-1],pts[j],r,r,t,4);
  }
  return {shell,taper,ball,box,crease,face,triangle};
}

function faceOf(m,q,y,ox,oz,style,look){
  const {shell,ball,taper,crease,triangle}=q;
  const female=/woman|dancer|harvest|girl|mother/.test(style);
  const young=style==='child'||style==='boy',round=young?.47:female?.398:.417;
  const helmet=style==='soldier',cap=/worker|farmer|boy|student|cadet|miner/.test(style);
  const head=(x,h,z)=>[ox+x,y+h,oz+z+look*(h-.36)];
  const row=(h,x,z,w,d)=>[...head(x,h,z),w,d];
  shell([row(-.36,0,-.045,.337,.284),row(-.014,0,.012,.267,.254),row(.39,0,-.036,.306,.308)],rock,7);
  shell(m.near?[
    row(0,0,.192,.177,.221),row(.12,0,.079,.311,.345),
    row(.271,0,.054,round*.937,.392),row(.362,0,.041,round,.374),row(.567,0,-.026,round,.447),
    row(.77,0,-.038,round*.918,.408),row(.94,0,-.068,.237,.285)]:
    [row(.03,0,.11,.281,.32),row(.52,0,0,.43,.45),row(.94,0,-.09,.301,.326)],light,m.near?16:6);
  if(helmet){
    shell([row(.53,0,-.121,.532,.579),row(.74,0,-.107,.51,.556),
      row(.91,0,-.109,.387,.451),row(1.028,0,-.07,.192,.27)],gray,10);
    if(m.near){
      shell([row(.53,0,-.067,.558,.604),row(.611,0,-.067,.537,.627)],rock,12);
      for(const d of sides)crease([head(.439*d,.568,.082),head(.357*d,.078,.211),head(.174*d,-.026,.245)],.039,gray);
    }
  }else if(cap){
    shell([row(.611,0,-.074,.461,.487),row(.803,0,-.031,.484,.526),
      row(.966,0,-.046,.373,.378)],rock);
    ball(head(0,.651,.36),.375,.056,.265,gray,7);
    if(style==='miner') {
      taper(head(0,.846,.397),head(0,.844,.599),.144,.152,gray,8);
      ball(head(0,.842,.585),.136,.126,.052,edge,7);
      if(m.near)crease([head(-.374,.792,.24),head(0,.806,.458),head(.372,.792,.237)],.051,gray);
    }
  }else{
    const back=female?.456:.278;
    shell([row(.287,0,-.296,.364,.23),row(.568,0,-.182,.45,.413),
      row(.788,0,-.068,.432,.466),row(.926,0,-.088,.334,.343),row(1.003,0,-.083,.157,.188)],gray);
    if(female)ball(head(0,.344,-.417),.301,.321,back,rock);
    if(m.near)for(let j=-2;j<=2;j++){
      const x=j*.132;
      crease([head(x,.739-Math.abs(x)*.249,.369-x*x),head(x+.021,.929-x*x,.126),head(x+.055,.982-x*x,-.056),head(x,.644,-.476+x*x)],.048,rock);
    }
  }
  if(!m.near)return;
  for(const d of sides){
    ball(head(d*.391,.316,-.015),.083,.135,.098,rock,6);
    const outer=head(.307*d,.464,.253),inner=head(.049*d,.46,.423),mid=head(.172*d,.491,.393);
    crease([outer,mid,inner],.034,rock);
    const lid=[head(.269*d,.382,.329),head(.181*d,.413,.41),head(.092*d,.389,.424)];
    crease(lid,.018,0x8f8879);
    ball(head(.179*d,.386,.401),.072,.041,.031,0xb9b2a5,6);
    taper(head(.092*d,.364,.411),head(.239*d,.35,.364),.019,.021,edge,5);
  }
  const nose=head(0,.282,female?.522:.539),ridge=head(0,.51,.401),l=head(-.074,.263,.428),r=head(.074,.263,.428);
  triangle(l,nose,ridge,light);triangle(nose,r,ridge,edge);triangle(nose,l,r,gray);
  const smile=young||female?.029:.009;
  crease([head(-.156,.143+smile,.405),head(0,.142,.452),head(.156,.143+smile,.405)],.018,0x9e9787);
  taper(head(-.091,.117,.426),head(.091,.117,.426),.024,.023,edge,5);
  if(style==='elder'){
    shell([row(-.766,.04,.492,.079,.091),row(-.342,0,.418,.294,.236),
      row(.043,0,.362,.30,.232),row(.187,0,.315,.331,.163)],light,14,.072);
    for(const d of sides)crease([head(0,.204,.461),head(.18*d,.153,.46),head(.282*d,.029,.373)],.061,rock);
  }
}

function figure(m,x,z,y,s,turn,style,arms,detail,pose={}){
  m.frame(x,z,turn,()=>{
    const q=tools(m,y,s),{taper,ball,box,shell,face,crease,triangle}=q;
    const robe=/woman|dancer|harvest|girl|mother|elder|cadet/.test(style);
    const skirt=style==='cadet',dress=robe&&!skirt&&style!=='elder';
    const cape=/miner|soldier|worker|student/.test(style);
    const bend=pose.lower||0,step=pose.step??.17,lean=pose.lean||0;
    const w=dress?.697:.814,h=4.58-bend;
    const core=(a,b,c)=>[a,b-bend,c+lean];
    const side=pose.side||1;
    const shoulder=d=>core(w*d,4.5,0);
    // A broad kneeling base turns to one side. The front knee lifts the
    // robe while the train and the opposite calf rest on the plinth.
    if(robe){
      const hem=skirt?1.379:.51;
      if(bend){
        // Wrap each kneeling skirt around the lifted knee. The lower
        // folds converge on the foot instead of floating in front of it.
        const k=m.near?26:8;
        const column=(j,i)=>{
          const a=TAU*i/k+.131,r=sin(a),l=cos(a);
          const knee=Math.pow(max(0,r*.88+side*l*.48),3);
          const [u,t,v,rw,rd,hump,relief]=[
            [-side*.59,.021,.18,1.469,.948,.237,.064],
            [-side*.498,.248,.251,1.435,.857,.341,.081],
            [-side*.296,.629,.32,1.25,.723,.452,.096],
            [-side*.184,1.145,.298,1.061,.704,.594,.074],
            [-side*.064,1.512,.158,.947,.578,.508,.051],
            [0,1.692,.106,.831,.537,.349,.046],
            [0,3.465-bend,.03,.79,.527,.12,.055],
          ][j];
          const fold=1+relief*cos(a*8-j*.364);
          return [u+rw*l*fold+side*hump*knee*.426,t+j*.021*knee,v+rd*r*fold+hump*knee];
        };
        for(let j=0;j<6;j++)for(let i=0;i<k;i++){
          const f=(a,b)=>column(j+a,(i+b)%k);
          face(f(0,1),f(0,0),f(1,0),f(1,1),i%3?rock:light);
        }
      }else{
        const r=dress?1.043:.938;
        shell([[0,hem-.19,0,r,.702],[0,hem+.38,0,r*.922,.665],
          [0,2.23,0,.92,.522],[0,2.89,.03,.816,.481],[0,3.586,lean*.39,.652,.433]],
          rock,m.near?20:6,m.near?.052:0);
      }
    }
    for(const sign of sides){
      const a=sign*(pose.stride||.397),b=sign*step;
      const foot=[a,.189,b],knee=[sign*.386,1.516,b+.12];
      if(!bend||!robe){
        if(!robe){
          const hip=[sign*.39,2.861-bend,.01];
          taper(knee,hip,.333,.413,rock);
          if(m.near)ball(knee,.326,.363,.348,rock,6);
          if(m.near)crease([[sign*.405,2.95-bend,.413],add(knee,[0,.043,.312]),[a,.517,b+.249]],.036);
        }
        const below=sign<0?1.546:1.478;
        if(!robe||skirt)taper(foot,knee,.229,.33,style==='soldier'||skirt?gray:rock);
        else taper(foot,[a,below,b],.203,.237);
        if(m.near){
          if(!dress)ball([a,.426,b],.288,.191,.302,gray);
          ball([a,.162,b+.16],.271,.213,.444,rock);
          box(a,.064,b+.152,.459,.119,.752,gray);
        }
      }
    }
    // A flared tunic, short jacket or high skirt waist at the chest.
    const waist=dress?3.946:3.42;
    const tunic=[
      [0,(dress?3.41:2.683)-bend,lean*.41,dress?.766:.882,.535],
      [0,waist-bend,lean*.57,.701,.458],
      [0,4.239-bend,lean*.91,w+.043,.524],
      [0,h,lean,w+.053,.408],
      [0,4.855-bend,lean,.408,.306],
    ];
    shell(tunic,light,m.near?12:5,m.near?.019:0);
    if(cape){
      shell([[0,3.45-bend,-.488,1.061,.481],[0,4.386-bend,lean-.392,1.035,.436],
        [0,4.784-bend,lean-.23,.621,.269]],rock);
    }
    if(m.near) {
      const wh=waist-bend;
      shell([[0,wh-.064,lean*.57,.757,.502],[0,wh+.088,lean*.57,.742,.5]],gray,12);
      const v=core(0,dress?4.18:4.021,.535);
      for(const sign of sides) {
        const a=core(.174*sign,4.924,.193),b=core((dress?.437:.541)*sign,4.671,.336);
        triangle(a,b,v,rock);
        crease([a,b,v],.044,edge);
        if(/cadet|miner|worker|soldier/.test(style)){
          box(.458*sign,h-.557,lean+.428,.405,.31,.117,rock);
          box(.465*sign,h-.445,lean+.499,.427,.096,.067,edge);
        }
      }
      if(dress){
        for(const d of sides){
          taper(v,core(.314*d,4.17+d*.071,.561),.081,.125,rock,6);
          crease([v,core(.098*d,3.941,.56),core(.184*d,3.565,.517)],.055,light);
        }
      }else{
        crease([core(0,4.016,.526),[0,wh,lean*.57+.49],[0,2.7-bend,lean*.41+.549]],.032);
        for(let i=0;i<3;i++)ball(core(.079,3.946-i*.191,.512-i*.011),.044,.049,.04,gray,5);
        box(0,wh,lean*.57+.517,.25,.171,.073,rock);
      }
    }
    for(const [i,sign] of sides.entries()){
      const start=shoulder(sign),[elbow,hand]=arms[i];
      const wrist=mix(elbow,hand,.792);
      taper(start,elbow,.343,.29,light);
      ball(start,.345,.314,.351,light);
      ball(elbow,.304,.298,.302);
      taper(elbow,wrist,.282,dress?.306:.234,light);
      taper(wrist,hand,.181,.173,rock);
      ball(hand,.221,.225,.202,light);
      if(m.near){
        taper(mix(elbow,hand,.71),wrist,.298,.291,gray);
        const d=unit(diff(hand,elbow)),u=unit(cross(d,[0,0,1]));
        const palm=add(hand,scale(d,.099));
        for(let j=-1;j<=2;j++){
          const base=add(palm,scale(u,(j-.5)*.082));
          const tip=add(add(base,scale(d,.136-.019*Math.abs(j-.5))),[0,0,-.034]);
          taper(base,tip,.063,.042,rock,5);
        }
        ball(add(hand,[.117*-sign,.077,.096]),.091,.131,.114,edge,6);
        crease([add(elbow,[sign*.087,.046,.245]),add(mix(elbow,hand,.332),[0,.025,.267])],.043);
      }
    }
    const a=pose.head||0;
    if(a)m.frame(0,lean*s,a,()=>faceOf(m,q,4.989-bend,0,0,style,pose.look??.151));
    else faceOf(m,q,4.989-bend,0,lean,style,pose.look??.151);
    detail?.(q,arms.map(([,p])=>p));
  });
}

// Block joints and the wide, slightly battered foundation course are
// shared. Each rough back follows the high side of its own composition.
function pedestal(m,w,d,shift,top){
  const {shell,box}=tools(m);
  const n=Math.ceil(w/1.76);
  box(0,.123,0,w+.53,.138,d+.518,0xb0aea6);
  for(let i=0;i<n;i++){
    box(w*((i+.5)/n-.5),.574,0,w/n-.024,.818,d,tint(0xb5b1a7,.992+.034*sin(i*7.41)));
  }
  box(0,.656,0,w-.096,.631,d-.076,seam);
  shell([[0,.965,0,w*.527,d*.507],[0,1.39,-.034,w*.478,d*.469],
    [0,1.801,-.132,w*.427,d*.453]],rock,8);
  shell([[0,1.402,-.313,w*.447,d*.335],[shift*.15,top*.491,-d*.174,w*.34,d*.301],
    [shift*.6,top*.818,-d*.19,w*.25,d*.251],
    [shift,top,-d*.178,w*.136,d*.234]],gray,8,.057,.106);
  if(m.near){
    for(const side of sides) {
      const a=side*w*.214;
      shell([[side*w*.31,1.01,-d*.156,w*.182,d*.308],
        [side*w*.289,2.035,-d*.174,w*.197,d*.296],
        [a+shift*.35,top*.757,-d*.222,w*.113,d*.194]],tint(gray,1.045),6,.09,.238);
    }
  }
  m.rect(0,0,w+.135,d+.113,top-.311);
}

function support(m,x,z,w,d,h){
  const {shell,box}=tools(m);
  const low=max(1.116,h-.596);
  shell([[x,1.131,z-.179,w*.556,d*.551],[x,low,z,w*.503,d*.511],
    [x,h-.223,z,w*.488,d*.501],[x,h,z,w*.513,d*.534]],rock,8,.044,.374);
  if(m.near)box(x,(h+low)/2,z,w*.852,h-low+.038,d*.921,rock);
}
function family(m){
  pedestal(m,5.74,3.3,-.195,5.86);
  support(m,0,.342,5.627,2.678,2.187);
  support(m,-.283,.431,2.406,2.836,2.372);
  // Coat and folder on the left, mother lifting a child in the centre.
  figure(m,-1.858,.59,2.193,.841,-.28,'student',
    [[[-1.022,3.43,.153],[-1.026,2.611,.429]],[[.898,3.479,.176],[.913,2.536,.267]]],
    ({box})=>box(-1.16,2.423,.055,.196,1.258,.856,gray),{head:.154,step:-.148});
  figure(m,-.263,.825,2.368,.962,-.08,'mother',
    [[[-.846,3.73,.697],[.681,3.937,.829]],[[1.241,3.96,.63],[1.246,4.932,.676]]],
    null,{look:-.163,head:-.327});
  figure(m,.561,1.018,5.486,.582,.056,'child',
    [[[-1.14,4.298,.184],[-1.446,3.881,.116]],[[1.061,5.53,.22],[1.112,6.641,.32]]],
    ({ball},[,hand])=>ball(add(hand,[0,.232,.05]),.29,.325,.284,edge),{stride:.399,look:-.243});
  figure(m,1.685,.581,2.173,.946,.24,'elder',
    [[[-.878,3.171,.41],[-.571,3.421,.866]],[[.923,3.521,.035],[.981,2.583,.136]]],
    ({ball,shell})=>{
      ball([-.497,3.592,.81],.626,.427,.382,rock);
      shell([[-.492,3.447,.813,.714,.424],[-.502,3.557,.825,.701,.415]],gray);
    },{head:-.177,look:-.069});
}

function sentries(m){
  pedestal(m,6.53,3.83,.915,7.285);
  support(m,-1.525,.233,2.66,2.97,1.883);
  support(m,.826,.281,3.479,3.49,2.726);
  const {box}=tools(m);
  // A low angular slab behind the cloak carries the vertical inscription.
  box(2.277,4.086,-.32,1.433,5.505,2.171,gray);
  figure(m,-1.506,.571,1.862,.927,.088,'cadet',
    [[[-1.106,3.45,.23],[-.859,3.91,.691]],[[.927,3.524,0],[.916,2.648,.328]]],
    ({crease,taper,box})=>{
      box(-.585,3.818,-.553,1.073,1.648,.53,gray);
      taper([-1.099,2.819,-.39],[-1.062,5.443,-.359],.103,.085,gray);
      taper([-1.055,5.206,-.363],[-1.054,5.313,-.349],.144,.148);
      if(m.near)crease([[-.76,4.76,-.444],[-.756,4.677,.211],[-.819,3.52,.524]],.068,gray);
    },{head:-.246});
  figure(m,.367,.723,2.698,1.154,-.069,'soldier',
    [[[-1.204,3.593,.369],[-.57,3.19,.708]],[[1.127,3.533,.29],[.905,4.483,.686]]],
    ({taper,ball,crease,box,face})=>{
      // Silhouette of the slung object across the jacket, and the two
      // oculars held beside it. The cloak falls over the raw rear block.
      taper([-1.089,2.653,.708],[1.424,5.17,.693],.176,.111,gray);
      taper([-1.271,2.541,.694],[-.774,3.021,.71],.224,.174,rock);
      taper([1.32,5.04,.703],[1.551,5.389,.687],.082,.073,gray);
      if(m.near){
        crease([[-.913,3.681,.386],[.11,3.83,.713],[.463,3.617,.697],[.722,3.551,.701]],.084,rock);
        crease([[-.548,4.778,.271],[.512,3.679,.711],[.781,3.336,.369]],.066,gray);
        for(const a of [.795,1.053]){
          taper([a,4.579,.642],[a,4.355,1.181],.128,.152);
          ball([a,4.34,1.186],.146,.128,.063,gray,7);
        }
      }
      box(.912,3.265,.009,.351,.605,.561,gray);
      const a=[-.941,4.626,.144],b=[.389,4.807,.151],c=[1.697,4.141,-.234],d=[-1.091,3.404,-.249];
      face(a,b,c,d,rock);
      if(m.near)crease([a,b,c],.097,light);
    },{stride:.403,step:-.234,head:-.106,look:.033});
}

function engineers(m){
  pedestal(m,9.24,4.528,2.091,7.325);
  support(m,-2.854,.49,3.171,3.418,1.95);
  support(m,.002,.579,3.539,3.667,2.238);
  support(m,2.692,-.182,3.52,3.962,3.317);
  const {box}=tools(m);
  for(let j=0;j<4;j++)box(3.631,4.572+.471*j,-.963,1.395,.336,1.82,rock);
  // Textile worker presenting a length of folded cloth.
  figure(m,-2.886,.708,1.931,.929,-.082,'woman',
    [[[-1.065,3.648,.217],[-1.471,3.231,.693]],[[.911,3.651,.24],[1.138,3.215,.579]]],
    (q,[l,r])=>swag(m,q,l,r,1.353,1.153),{head:.097});
  // Miner's lamp and upright drill with a looped hose.
  figure(m,-.119,1.172,2.228,1.061,-.045,'miner',
    [[[-.904,3.564,.033],[-1.013,2.611,.239]],[[.969,3.611,.017],[1.074,2.739,.326]]],
    ({box,taper,crease})=>{
      box(1.104,2.53,.293,.837,.2,.311,gray);
      box(1.115,1.71,.282,.407,1.448,.374,rock);
      taper([1.104,.106,.273],[1.106,1.343,.284],.087,.145,gray,6);
      if(m.near){
        crease([[1.403,2.433,.262],[1.751,2.001,.233],[1.662,1.338,.17],[1.112,.855,.247]],.062,gray);
        for(const t of [1.432,2.025])box(1.117,t,.283,.537,.116,.423,gray);
      }
    },{look:-.151,head:-.036,step:.255});
  figure(m,2.682,.607,3.316,1.071,-.071,'worker',
    [[[-.87,3.503,.087],[-.879,2.585,.182]],[[1.004,3.816,.211],[.677,4.39,.772]]],
    ({box,crease})=>{
      box(.669,4.37,.582,.536,1.286,.379,gray);
      if(m.near)for(let i=0;i<3;i++){
        box(.673,4.659+.113*i,.783,.533,.059,.066,light);
        crease([[-.343,4.276+i*.142,.482],[-.071,4.135+i*.142,.549]],.031);
      }
    },{head:-.141,look:-.077});
}

// Woven fabric, arcs of flower garlands and sprays of rice have different
// silhouettes. A few ridges carry the fine folds into the shadow.
function swag(m,q,a,b,sag,drop){
  const cols=m.near?17:7,rows=m.near?6:2;
  const point=(i,j)=>{
    const t=i/cols,f=j/rows,r=4*t*(1-t);
    return add(mix(a,b,t),[r*.134*sin(f*PI),-r*(sag+drop*f)-.11*f,
      r*(.213+.137*cos(f*TAU*2.62+t))-.082*f]);
  };
  for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
    const p=point(i,j),u=point(i,j+1),v=point(i+1,j+1),w=point(i+1,j);
    q.face(p,u,v,w,j%2?rock:light);
    if(m.near&&(j===0||j===rows-1))q.taper(u,v,.037,.038,edge,5);
  }
}

function grapes(m,q,p,r){
  q.ball(p,.315*r,.434*r,.296*r,gray);
  if(!m.near)return;
  for(let j=0;j<4;j++)for(let i=0;i<5-j;i++){
    const a=i*2.413+.375*j;
    const t=r*(.257-.044*j);
    q.ball(add(p,[t*cos(a),(.259-.184*j)*r,.118*r+t*sin(a)]),r*.124,r*.148,r*.119,light,5);
  }
}

function bouquet(m,q,p,r){
  q.ball(p,1.05*r,.691*r,.706*r,rock);
  if(!m.near)return;
  for(let i=0;i<14;i++){
    const a=2.39*i,R=r*Math.sqrt((i+.5)/14);
    const c=add(p,[R*cos(a),.57*R*sin(a)+r*.071,r*.578]);
    q.ball(c,.198*r,.214*r,.17*r,gray,5);
    for(let j=0;j<4;j++){
      const b=j*PI/2+i;
      q.ball(add(c,[cos(b)*r*.13,sin(b)*r*.14,r*.105]),.112*r,.112*r,.119*r,edge,4);
    }
  }
}
function grain(m,q,p){
  const a=add(p,[0,-.68,-.035]);
  q.ball(a,.762,.817,.661);
  if(!m.near)return;
  for(let i=0;i<17;i++){
    const t=i*.379,a=.583+.101*sin(i*9.871),b=.697+.185*cos(i*9.71);
    const outside=add(p,[a*cos(t),-.278,a*sin(t)]);
    const end=add(outside,[.109*cos(t),-b,.114*sin(t)]);
    q.crease([p,mix(add(outside,[0,.233,0]),p,.14),outside,end],.058,light);
    for(let j=0;j<5;j++){
      const r=(j%2?.051:-.045);
      q.ball(add(mix(outside,end,(j+.5)*.2),[r*sin(t),0,-r*cos(t)]),.073,.132,.072,edge,4);
    }
  }
}

function harvest(m){
  pedestal(m,9.64,5.56,-1.465,5.412);
  support(m,-2.499,-.088,4.171,4.673,2.782);
  support(m,.112,.526,3.87,3.851,1.706);
  support(m,2.549,-.98,3.833,3.219,2.761);
  figure(m,-2.681,-.095,2.763,1.143,.122,'harvest',
    [[[-1.404,3.879,.109],[-1.681,3.283,.447]],[[1.191,3.67,.014],[1.391,2.949,.601]]],
    (q,[l,r])=>{grain(m,q,l);grain(m,q,r);},{head:.279,step:.217,look:-.06});
  figure(m,.121,1.319,1.693,1.048,.16,'girl',
    [[[-1.115,2.474,.31],[-1.314,1.768,.805]],[[1.098,2.78,.284],[1.108,1.821,.911]]],
    (q,[l,r])=>{
      const p=add(r,[.01,-.236,-.099]);
      q.ball(p,.715,.568,.611,rock);
      if(m.near){
        for(let i=0;i<4;i++)q.shell([[p[0],p[1]-.48+i*.149,p[2],.675,.595],
          [p[0],p[1]-.419+i*.149,p[2],.716,.622]],i%2?gray:light,12);
      }
      grapes(m,q,add(p,[-.193,.196,.621]),.849);
      grapes(m,q,add(l,[.07,-.232,.177]),.878);
      q.ball(add(p,[.208,.526,.073]),.28,.292,.222,edge);
      q.ball(add(p,[-.238,.515,.185]),.24,.25,.215,light);
    },{lower:1.228,side:-1,head:.196,look:-.219});
  figure(m,2.583,-.63,2.692,.973,-.218,'farmer',
    [[[-1.136,3.667,.623],[-.463,3.535,1.138]],[[.849,3.551,.63],[.713,3.614,1.074]]],
    (q,[a,b])=>{
      const center=mix(a,b,.5);
      q.taper([.031,2.348,.616],center,.166,.118,gray);
      const point=i=>add(center,[.821*cos(TAU*i/14),.222*sin(TAU*i/14),.638*sin(TAU*i/14)]);
      for(let i=0;i<14;i++){
        q.taper(point(i),point(i+1),.084,.089,light,5);
        if(i%5===0)q.taper(center,point(i),.067,.052,rock);
      }
    },{head:.657,step:.053});
  const q=tools(m);
  q.shell([[2.975,1.37,.426,1.558,1.543],[2.726,3.213,.22,1.803,1.412],
    [2.837,5.52,-.491,1.003,1.215]],rock,8);
  if(m.near){
    for(let i=0;i<19;i++){
      const a=2.197+(i%4)*.512+.124*cos(i*14),b=2.103+Math.floor(i/4)*.47+.166*sin(i*4.24);
      q.ball([a,b,2.041-.239*(b-2)-.25*(a-2)+.092*cos(i)],.385,.32+.058*cos(i),.412,
        i%3?light:rock,6);
    }
    for(const [x,y,z] of [[2.667,1.994,2.52],[2.522,4.397,1.391],[1.973,4.16,1.469]])grapes(m,q,[x,y,z],1.294);
  }
}
function school(m){
  pedestal(m,8.74,5.307,-1.61,6.753);
  support(m,.02,-.008,7.414,4.813,2.861);
  // Book held against a jacket, teacher behind the pupil, peaked cap
  // and the two straps of the satchel. The centre view is inferred.
  figure(m,-1.914,.81,2.835,1.133,-.146,'student',
    [[[-1.067,3.578,-.048],[-1.081,2.655,.52]],[[.981,3.497,.335],[1.298,3.325,.539]]],
    ({box,crease})=>{
      box(-.942,2.796,.366,.262,1.176,1.063,gray);
      if(m.near){
        box(-.94,2.828,.911,.161,1.054,.044,edge);
        crease([[-1.102,3.352,.898],[-1.102,2.253,.898],[-1.102,2.253,-.149]],.043);
      }
    },{look:-.032,head:-.113,step:.273});
  figure(m,1.026,.225,2.839,1.049,.046,'woman',
    [[[-1.057,3.764,.226],[-.754,4.05,.68]],[[.959,3.794,.442],[1.406,3.513,.871]]],
    ({box})=>box(-.338,3.73,.583,.956,1.057,.188,rock),{head:-.138,look:-.037});
  figure(m,2.142,1.278,2.851,.785,.133,'boy',
    [[[-1.146,3.623,.155],[-.828,4.047,.462]],[[.986,3.466,.279],[.701,4.126,.601]]],
    ({box,crease})=>{
      box(-.045,3.747,-.585,1.682,1.486,.65,gray);
      if(m.near)for(const d of sides)crease([[d*.72,4.466,-.723],[d*.612,4.811,.029],
        [d*.623,4.031,.423],[d*.721,3.274,.344]],.087,gray);
    },{stride:.365,step:-.517,head:-.094,look:-.21});
}
function artists(m){
  pedestal(m,8.672,5.55,.016,6.983);
  support(m,-2.33,.587,4.095,3.616,1.669);
  support(m,2.281,.63,4.07,3.701,1.659);
  support(m,.11,-.618,3.804,3.227,3.887);
  figure(m,.032,-.878,3.788,1.017,-.076,'woman',
    [[[-.956,3.783,.274],[-1.154,3.771,.741]],[[.879,3.792,.278],[1.134,3.464,.661]]],
    (q,[a,b])=>{bouquet(m,q,add(a,[-.127,.319,0]),.717);bouquet(m,q,b,.653);},
    {look:-.18,head:.153});
  figure(m,-2.227,1.091,1.643,1.197,.084,'dancer',
    [[[-1.127,4.673,.18],[-.905,6.102,.509]],[[1.541,3.156,.271],[2.919,3.362,.22]]],
    null,{lower:1.028,side:-1,head:.246,look:-.301});
  figure(m,2.347,1.066,1.63,1.092,-.182,'dancer',
    [[[-.985,3.737,.41],[.374,3.095,.772]],[[1.071,2.517,.251],[1.681,2.043,.553]]],
    (q,[,p])=>bouquet(m,q,p,.407),{lower:1.205,side:1,head:-.251,look:-.261});
  const q=tools(m);
  swag(m,q,[-3.354,8.963,1.635],[1.231,5.679,1.643],2.896,1.108);
  swag(m,q,[1.237,5.679,1.643],[4.283,3.861,1.328],1.316,.954);
  for(const [x,y,z,w] of [[-1.54,8.226,.241,.729],[-.031,6.435,.533,.72],
    [1.114,7.103,.561,.751],[.865,6.237,.824,.647]])bouquet(m,q,[x,y,z],w);
}

export function carvedGroups(m){
  for(const [x,z,draw] of [
    [-155.76,-36.135,family],[-123.079,-36.035,sentries],[-89.583,-35.299,engineers],
    [89.08,-33.6,harvest],[121.746,-32.97,school],[154.363,-33.184,artists],
  ])m.frame(x,z,.0098,()=>{
    const begin=m.data.length;
    draw(m);
    if(!m.near)return;
    // Project a single quarry pattern across the whole ensemble. Seams
    // between the large courses continue across sleeves, folds and hands.
    const [ox,oz]=m.org,c=cos(m.angle),s=sin(m.angle);
    for(let j=begin;j<m.data.length;j+=6){
      const u=m.data[j]-ox,v=m.data[j+2]-oz;
      m.data[j+4]=(3.5+((c-.47*s)*u+(s+.47*c)*v)/15)/4;
      m.data[j+5]=.5+(.012+m.data[j+1]*.089)/4;
    }
    if(draw===sentries)m.face([1.612,2.4,.794],[2.936,2.4,.794],
      [2.936,6.778,.794],[1.612,6.778,.794],0xffffff,8);
  });
}
