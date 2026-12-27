// A small ox cart standing clear of the village road at market time.
// Dimensions and the load are estimates from a Nampho countryside view.
// Local X runs from the animal's nose to the tailboard.
import {footprint,plotHeight,workshop} from './north-display-kit.js';
import {arm,rings} from './north-arm-poses.js';
import {rod} from './north-moorings.js';

const {PI,sin,cos,min,max,floor,hypot,abs,round}=Math;
const tau=PI*2,side=[-1,1];
const warm=0x71432a,coat=0x513527,deep=0x392521,dusk=0x261a18;
const black=0x171416,muzzle=0x433332,heel=0x443b33,horn=0xd4ba8f;
const oak=0x94663d,pole=0x54834e,paint=0x3b7158,rope=0xb18954;
const ash=0x84725b,steel=0x585853,rim=0x7d7369,tin=0x9a9586;
const skin=0xb67850,jacket=0x343940,navy=0x283344,olive=0x686047;
const linen=0xe3dbc5,straw=0xc69b5e,sack=0xd6cdb2,paper=0xece5d9;

// Cross sections along X for the flank and muzzle, along Z for the
// horns, hubs and ears. Split non-planar panels before making normals.
function sweep(kit,rows,n,axis='x',shades){
  const turn=axis==='x'?1:axis==='y'?2:0;
  let last;
  for(const [i,[x,y,z,r,h,col]]of rows.entries()){
    const points=Array.from({length:n},(_,j)=>{
      const v=[x,y,z],a=j*tau/n;
      v[turn]+=r*cos(a);
      v[(turn+1)%3]+=h*sin(a);
      return v;
    });
    for(let j=0;j<n;j++){
      const k=(j+1)%n;
      if(last){
        const ink=shades?.(i,(j+.5)*tau/n)??col;
        kit.face(last[j],last[k],points[k],null,ink);
        kit.face(last[j],points[k],points[j],null,ink);
      }else kit.face([x,y,z],points[k],points[j],null,col);
      if(i===rows.length-1)kit.face([x,y,z],points[j],points[k],null,col);
    }
    last=points;
  }
}

function bead(kit,x,y,z,w,h,d,col,n=8){
  const rows=[];
  for(const t of [-1.407,-.801,0,.801,1.407])
    rows.push([x+w*sin(t),y,z,h*cos(t),d*cos(t),col]);
  sweep(kit,rows,n);
}

function tieLine(kit,points,r,col){
  for(let i=1;i<points.length;i++)rod(kit,points[i-1],points[i],r,col);
}

function trunk(kit){
  // Neck, withers, barrel and pin bones. The back line drops just
  // behind the shoulders, then rises to a lighter ridge over each hip.
  const rows=[
    [-2.124,1.004,0,.154,.157,deep],
    [-1.968,1.035,0,.226,.188,deep],
    [-1.792,1.064,0,.264,.233,dusk],
    [-1.651,1.029,0,.354,.271,deep],
    [-1.531,.943,0,.479,.294,deep],
    [-1.409,.954,0,.488,.319,deep],
    [-1.287,1.012,0,.456,.358,coat],
    [-1.148,1.026,0,.414,.366,coat],
    [-.974,.982,0,.409,.379,coat],
    [-.739,.965,0,.423,.404,coat],
    [-.497,.993,0,.395,.385,coat],
    [-.347,1.052,0,.372,.348,coat],
    [-.188,1.016,0,.404,.381,coat],
    [-.011,1.022,0,.369,.362,coat],
    [.118,1.048,0,.294,.303,coat],
    [.186,1.076,0,.192,.217,deep],
    [.213,1.082,0,.096,.115,deep]
  ];
  sweep(kit,rows,20,'x',(i,t)=>{
    const sun=cos(t);
    if(sun<-.47||i<5)return sun<-.641?dusk:deep;
    if(sun>.917&&i>6)return warm;
    if(sun>.53)return 0x633e27;
    if(i===7||i===11||sun<-.02)return 0x462d21;
    return coat;
  });
  // Fold of loose skin from the throat to the brisket.
  sweep(kit,[
    [-2.036,.865,0,.045,.057,dusk],[-1.807,.769,0,.118,.076,deep],
    [-1.712,.674,0,.148,.067,deep],[-1.537,.6,0,.175,.103,dusk],
    [-1.336,.611,0,.091,.135,dusk]
  ],10);
  for(const k of side){
    tieLine(kit,[[-1.586,.682,.242*k],[-1.624,.81,.267*k],
      [-1.691,.914,.241*k],[-1.722,.996,.241*k]],.012,0x34211c);
    bead(kit,-.457,.606,k*.054,.17,.059,.086,deep);
  }
}

function splitHoof(kit,u,y,v){
  for(const f of side){
    const p=v+.036*f;
    rings(kit,[
      [u-.027,y-.006,p,.087,.033,heel],[u-.035,y+.019,p,.089,.036,black],
      [u-.026,y+.064,p,.078,.034,heel],[u-.007,y+.099,p,.059,.031,0x635345]
    ],8);
  }
  for(const f of side)bead(kit,u+.063,y+.118,v+.024*f,.016,.021,.014,heel,5);
}

function leg(kit,ground,k,fore){
  const u=fore?-1.361+k*.094:-.147-k*.137,v=k*(fore? .238:.256);
  const h=ground(u-.041,v);
  splitHoof(kit,u,h,v);
  // Front knee below the breast. The rear leg has a forward stifle,
  // a backward hock and a narrow cannon above the fetlock.
  const shank=[
    [u,h+.076,v,.056,.046,black],[u+.023,.151,v,.057,.051,dusk],
    [u+.024,.209,v,.041,.043,dusk],
    [u+(fore? .024:.079),.352,v,.044,.043,dusk]
  ];
  const top=fore?[
    [u+.024,.438,v,.074,.062,deep],[u+.036,.489,v,.074,.067,dusk],
    [-1.314+.05*k,.607,v,.105,.084,deep],[-1.295,.743,v,.124,.107,dusk],
    [-1.338,.9,v,.166,.117,deep],[-1.293,1.075,v,.177,.146,coat],
    [-1.218,1.25,v*.84,.121,.102,coat]
  ]:[
    [u+.117,.447,v,.073,.058,deep],[u+.106,.502,v,.09,.066,deep],
    [u+.032,.605,v,.113,.089,dusk],[-.184-.081*k,.734,v,.195,.134,deep],
    [-.226-.047*k,.844,v,.236,.152,0x4c3023],[-.169,1.014,v,.246,.133,coat],
    [-.181,1.197,v*.95,.222,.114,0x633e27],[-.184,1.322,v*.76,.138,.081,coat]
  ];
  rings(kit,shank.concat(top),12);
}

function face(kit){
  sweep(kit,[
    [-2.561,.771,0,.086,.105,muzzle],[-2.52,.789,0,.122,.143,0x3a2e2b],
    [-2.421,.81,0,.121,.139,dusk],[-2.318,.897,0,.144,.133,deep],
    [-2.216,.983,0,.191,.172,0x382624],[-2.153,1.035,0,.222,.181,deep],
    [-2.057,1.062,0,.226,.19,dusk],[-1.967,1.079,0,.145,.179,deep]
  ],16);
  for(const f of side){
    bead(kit,-2.144,.94,.143*f,.131,.131,.067,0x392621,10);
    bead(kit,-2.225,1.036,.164*f,.042,.027,.017,0x110e0d);
    bead(kit,-2.229,1.036,.175*f,.027,.019,.013,0x5e3821);
    bead(kit,-2.235,1.037,.184*f,.019,.011,.007,black);
    bead(kit,-2.246,1.045,.19*f,.0048,.0036,.0036,linen,5);
    tieLine(kit,[[-2.273,1.061,.145*f],[-2.224,1.085,.184*f],[-2.161,1.106,.184*f]],.013,0x513324);
    bead(kit,-2.548,.799,f*.094,.022,.029,.032,0x161312);
    bead(kit,-2.464,.872,f*.074,.039,.019,.034,muzzle);
    // Dark horn base, ivory tip.
    const hornRows=[
      [-2.081,1.189,f*.104,.061,.054,0x5a4838],
      [-2.071,1.211,f*.172,.063,.049,0x927559],
      [-2.052,1.235,f*.239,.041,.036,horn],
      [-2.036,1.265,f*.278,.023,.027,0xe0cb9d],
      [-2.042,1.323,f*.31,.006,.008,0xcaa262]
    ];
    sweep(kit,f>0?hornRows:hornRows.reverse(),9,'z');
  }
  for(let i=-6;i<=6;i++){
    const x=-2.166+.015*cos(i*23),t=i*.019;
    kit.face([x+.043,1.264,t-.031],[x+.028,1.257,t+.016],
      [x-.071,1.129+.052*abs(i)/6,t-.021],null,i%3?dusk:deep);
  }
  // A brass nose ring and a halter tied to the crosspiece.
  let a=[-2.565,.753,0];
  for(let i=1;i<=16;i++){
    const t=tau*i/16;
    const b=[-2.565-.021*(1-cos(t)),.675+.078*cos(t),.074*sin(t)];
    rod(kit,a,b,.008,i%7===1?0xf7ce73:0xb7813b);
    a=b;
  }
  for(const f of side){
    tieLine(kit,[[-2.57,.751,.021*f],[-2.489,.781,.144*f],
      [-2.394,.871,.142*f],[-2.213,1.094,.171*f],[-2.046,1.218,.112*f],
      [-1.806,1.338,.236*f]],.009,f>0?0x657562:rope);
  }
}

function flick(kit,t){
  for(const f of side){
    const bend=t*(f<0? .82:1);
    const ears=[
      [-2.003,1.134,f*.138,.042,.046,dusk],
      [-1.991+.017*bend,1.126,f*.213,.062,.073,deep],
      [-1.971+.043*bend,1.106+.055*bend,f*.302,.046,.068,coat],
      [-1.951+.064*bend,1.072+.091*bend,f*.374,.011,.023,deep]
    ];
    sweep(kit,f>0?ears:ears.slice().reverse(),9,'z',(i,a)=>cos(a)<-.56?0x78483e:deep);
  }
  sweep(kit,[
    [-2.541,.685-t*.013,0,.014,.081,black],[-2.493,.671-t*.019,0,.033,.104,muzzle],
    [-2.361,.694-t*.016,0,.058,.105,dusk],[-2.144,.859,0,.072,.135,deep]
  ],10);
}

function tail(kit,t){
  rings(kit,[
    [.343,.274,.064+.291*t,.017,.02,dusk],
    [.301,.38,.097+.305*t,.053,.049,black],
    [.263,.547,.12+.257*t,.031,.032,dusk],
    [.226,.641,.109+.223*t,.021,.022,dusk],
    [.246,.888,.047+.118*t,.023,.026,deep],
    [.235,1.113,.019+.062*t,.036,.034,deep],
    [.105,1.302,0,.048,.045,coat]
  ],9);
}

function wheel(kit,axle,y,z){
  const N=36,profile=[
    [.556,-.037,steel],[.577,-.041,rim],[.593,-.038,tin],
    [.611,-.033,rim],[.612,.033,rim],[.593,.038,tin],
    [.577,.041,rim],[.556,.037,steel]
  ];
  function point(j,r,w){
    const a=tau*j/N;
    return [axle+r*cos(a),y+r*sin(a),z+w];
  }
  for(let i=0;i<N;i++){
    for(let j=0;j<profile.length;j++){
      const [r,w,col]=profile[j], [a,b]=profile[(j+1)%profile.length];
      kit.face(point(i,r,w),point(i,a,b),point(i+1,a,b),point(i+1,r,w),
        i%5===3&&j===3?0x6a5a47:col,null,.913);
    }
    if(i%2===0)rod(kit,point(i,.058,i%4? .041:-.041),point(i,.569,0),.012,0x563e31);
  }
  sweep(kit,[
    [axle,y,z-.139,.061,.061,steel],[axle,y,z-.097,.071,.071,ash],
    [axle,y,z-.084,.112,.112,dusk],[axle,y,z-.047,.112,.112,steel],
    [axle,y,z+.046,.096,.096,dusk],[axle,y,z+.092,.116,.116,steel],
    [axle,y,z+.103,.074,.074,dusk],[axle,y,z+.14,.062,.062,ash]
  ],12,'z');
  for(const f of side)bead(kit,axle,y,z+.143*f,.027,.027,.011,tin,6);
}

function hitch(kit){
  const neck=-1.795,h=1.397;
  sweep(kit,[
    [neck,h-.051,-.728,.071,.079,ash],
    [neck,h-.033,-.488,.079,.082,oak],
    [neck,h,-.254,.088,.086,0xb68e5c],
    [neck,h,.254,.085,.083,0xc59d6c],
    [neck,h-.03,.49,.08,.076,0xb38a58],
    [neck,h-.049,.728,.071,.078,oak]
  ],10,'z');
  for(const f of side){
    const z=.598*f;
    // Pole, lashings and U-shaped bow. The poles pass outside the
    // shoulder and rest below the ends of the yoke.
    const ends=[[neck,1.167,z],[-1.604,1.128,z],[.021,.652,z],[1.748,.492,z]];
    tieLine(kit,ends,.035,pole);
    rod(kit,[neck-.071,1.175,z],ends[0],.036,paint);
    for(let j=-1;j<=1;j++){
      const q=z+.019*j;
      tieLine(kit,[[neck+.093,1.183,q],[neck+.05,1.439,q],
        [neck-.079,1.425,q],[neck-.057,1.159,q],[neck+.093,1.183,q]],.009,j?dusk:rope);
    }
    const loop=[[neck,1.472,.31*f],[neck-.058,1.378,.324*f],
      [neck-.133,1.085,.316*f],[neck-.113,.846,.302*f],
      [neck-.128,.752,.207*f],[neck-.147,.734,0]];
    tieLine(kit,loop,.021,0xb89259);
    for(let j=0;j<3;j++){
      const v=(.315+.02*j)*f;
      tieLine(kit,[[neck+.08,1.333,v],[neck+.05,1.462,v],
        [neck-.074,1.459,v],[neck-.093,1.298,v]],.009,rope);
    }
  }
}

const plank=[4,5,412,52],white=[475,32,0,0];

function texture(T){
  const data=new Uint8Array(512*64*4).fill(255);
  let seed=4142;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(let i=0;i<423;i++)for(let j=0;j<64;j++){
    const a=sin(i*.074+cos(j*.603)),b=sin(j*.39+.933*a);
    const grain=sin(j*2.51+.072*i+a)+.9*cos(j*.6-.034*i);
    const chip=sin(i*.172+sin(j*.51))+grain*.46>1.357+rand()*.422;
    const dust=rand()*23+grain*7+8*b;
    const col=chip?[127,109,72]:[48,103,84];
    const p=4*(j*512+i);
    for(let k=0;k<3;k++)data[p+k]=col[k]+dust;
  }
  const map=new T.DataTexture(data,512,64);
  map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=true;
  map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;
  map.needsUpdate=true;
  return map;
}

function bundle(kit,x,y,z,tint,band){
  const profile=[
    [-.44,.042,.126],[-.406,.094,.214],[-.298,.141,.243],
    [-.042,.157,.254],[.162,.153,.262],[.34,.131,.232],[.41,.068,.149]
  ];
  sweep(kit,profile.map(([u,r,h])=>[x+u,y,z,r,h,tint]),12);
  for(const f of side){
    const u=x+f*.202;
    if(band)tieLine(kit,[[u,y-.09,z-.215],[u,y+.041,z-.248],[u,y+.128,z-.152],
      [u,y+.157,z],[u,y+.128,z+.152],[u,y+.041,z+.248],[u,y-.09,z+.215]],
      .011,band);
    tieLine(kit,profile.map(([a,,w])=>[x+a,y+.02,z+f*w]),.0055,0xb19e83);
  }
  kit.box(x-.442,y,z,.019,.087,.304,linen);
  kit.box(x+.413,y+.021,z,.041,.071,.272,linen);
}

function wagon(kit,level){
  const {box}=kit,axle=1.758;
  const hub=k=>level(axle,k*.775)+.611;
  rod(kit,[axle,hub(-1),-.845],[axle,hub(1),.845],.047,dusk);
  for(const k of side){
    wheel(kit,axle,hub(k),k*.775);
    box(1.581,.563,k*.488,1.972,.111,.096,oak);
    box(axle,.583,k*.598,.208,.159,.095,steel);
  }
  // Low platform with a mat of loose straw at the driver's end.
  for(let i=-5;i<=5;i++)box(1.673,.651,i*.111,1.942,.067,.108,i%2?oak:0xa2784c);
  for(const x of [.791,1.359,2.282,2.517])box(x,.566,0,.105,.092,1.338,oak);
  for(const k of side){
    for(let i=0;i<3;i++)box(1.982,.743+i*.112,k*.593,1.336,.108,.047,0xffffff,plank);
    box(1.982,1.038,k*.593,1.369,.048,.054,pole);
    for(const x of [1.357,2.184,2.553]){
      box(x,.846,.638*k,.059,.463,.058,paint);
      for(const y of [.718,.966])box(x,y,.669*k,.031,.031,.023,tin);
    }
  }
  for(let j=0;j<3;j++)box(2.634,.744+j*.113,0,.053,.106,1.188,0xd5d2af,plank);
  box(1.016,.697,.012,.66,.036,1.144,straw);
  for(let i=0;i<92;i++){
    const z=.543*sin(911*i),u=.719+.084*sin(i*23.81);
    rod(kit,[u,.707+.021*cos(12*i),z],[u+.446,.724,z+.07*cos(i*14)],.005,
      i%2?0xd4b064:0x9b7132);
  }
  for(const f of side){
    bundle(kit,1.824,.823,f*.264,f>0?linen:sack,f>0?0x858458:0xb48851);
    bundle(kit,1.881,1.098,f*.241,paper,0);
  }
  for(const k of side){
    const z=k*.232;
    box(2.464,.886,z,.282,.399,.41,0x958457);
    box(2.464,1.098,z,.295,.032,.429,0xbf9c58);
    box(2.464,1.123,z,.308,.022,.059,0x765437);
  }
}

function driver(kit){
  // Sit across the corner with both boots outside the shaft.
  kit.place(.982,.723,-.368,247);
  const {box}=kit;
  for(const f of side){
    const z=.12*f;
    sweep(kit,[
      [-.08,.095,z,.085,.121,navy],[.058,.098,z,.109,.101,navy],
      [.243,.134,z,.089,.089,0x303846],[.366,.112,z,.079,.078,navy],
      [.412,.075,z,.05,.063,navy]
    ],10);
    rings(kit,[[.416,-.279,z,.072,.069,navy],[.405,-.225,z,.079,.072,navy],
      [.391,-.05,z,.066,.072,navy],[.354,.098,z,.086,.081,navy]],9);
    box(.427,-.31,z,.143,.081,.128,dusk);
    box(.482,-.362,z,.251,.056,.137,black);
    bead(kit,.511,-.333,z,.107,.052,.063,dusk,7);
  }
  rings(kit,[[-.06,.106,0,.103,.194,navy],[-.03,.17,0,.135,.201,jacket],
    [.012,.322,0,.128,.166,jacket],[.053,.484,0,.123,.186,0x414849],
    [.074,.546,0,.109,.217,jacket],[.072,.586,0,.099,.092,jacket],
    [.085,.633,0,.069,.071,skin]],12);
  for(const f of side){
    arm(kit,[.076,.512,f*.191],[.333,.219,f*.109],f,jacket,skin);
    for(let i=-1;i<3;i++){
      const t=.114*f+i*.018;
      bead(kit,.377,.201,t,.017,.029,.009,0xaa6646,6);
    }
    bead(kit,.362,.227,.067*f,.032,.018,.019,skin,6);
    box(.339,.279,.113*f,.08,.029,.104,olive);
    kit.face([.164,.578,.074*f],[.173,.502,.114*f],[.193,.451,.013*f],null,olive);
    box(.146,.711,f*.086,.044,.059,.029,skin);
  }
  for(const h of [.207,.291,.375,.459])box(.101+h*.156,h,0,.019,.021,.019,ash);
  rings(kit,[[.19,.61,0,.038,.061,skin],[.15,.636,0,.084,.08,skin],
    [.129,.721,0,.098,.093,0xc8865b],[.119,.807,0,.098,.095,skin]],10);
  for(const f of side){
    box(.22,.717,.038*f,.018,.008,.022,black);
    box(.217,.744,.042*f,.015,.009,.035,dusk);
  }
  box(.232,.694,0,.034,.041,.026,skin);
  box(.229,.653,0,.012,.007,.047,0x854331);
  box(.168,.789,0,.239,.023,.229,0x3f4330);
  rings(kit,[[.109,.722,0,.085,.103,dusk],[.111,.783,0,.117,.118,black],
    [.109,.811,0,.126,.118,olive],[.096,.864,0,.109,.113,olive],
    [.091,.892,0,.073,.089,0x747254]],12);
  tieLine(kit,[[.372,.229,-.123],[.401,.212,.01],[.364,.234,.105]],.009,rope);
  for(let j=0;j<3;j++){
    const loop=[];
    for(let i=0;i<=14;i++){
      const t=i*tau/14;
      loop.push([.419+.036*sin(t),.069+.162*cos(t),.126+.096*sin(t)+j*.016]);
    }
    tieLine(kit,loop,.007,j%2?0x9e7546:0xc29b64);
  }
  kit.place(0,0,0,0);
}

// A folded jacket hangs over the bags. The narrow end of a sleeve
// crosses the green side rail, well ahead of the spokes.
function packing(kit){
  const {box}=kit;
  for(const f of side){
    const z=f*.236;
    const a=1.694;
    for(const x of [a-.014,a+.014]){
      tieLine(kit,[[x,.992,z-.239],[x,1.145,z-.232],[x,1.223,z-.131],
        [x,1.257,z],[x,1.223,z+.148],[x,1.139,z+.237],[x,.994,z+.227]],
        .007,0xa89766);
    }
    for(let j=-4;j<=4;j++){
      const p=j*.022;
      const r=1.254-.106*(p/.258)**2;
      box(1.978,r,z+p,.136,.008,.012,j%3?0xbbac87:0xd0c09c);
    }
  }
  const indigo=0x393151;
  sweep(kit,[
    [1.384,1.216,.202,.049,.189,navy],
    [1.428,1.262,.256,.101,.24,indigo],
    [1.59,1.24,.256,.117,.251,0x4c486b],
    [1.685,1.228,.206,.056,.221,indigo]
  ],10);
  const rows=[[1.451,1.276,.28,.107,.091,navy],
    [1.396,1.274,.461,.117,.079,indigo],
    [1.402,1.18,.544,.114,.107,navy],
    [1.443,1.08,.598,.097,.075,0x474667],
    [1.454,1.018,.66,.081,.101,indigo]];
  sweep(kit,rows,9,'z');
  box(1.457,.946,.682,.151,.058,.079,navy);
  box(1.465,.95,.727,.027,.026,.02,ash);
}

// Split hoof impressions and two narrow tracks where the cart
// turned off the lane. Their edges break up towards the shoulder.
function verge(kit,level){
  function scuff(x,z,w,d,h,ink){
    const c=cos(h),s=sin(h);
    const p=(a,b)=>{
      const u=x+a*w*c-b*d*s,v=z+a*w*s+b*d*c;
      return [u,level(u,v)+.012,v];
    };
    const mid=p(0,0);
    const pts=[[-1,-.34],[-1,.77],[-.31,1],[.82,.802],[1,-.52],[.174,-1]];
    const edge=pts.map(([a,b])=>p(a,b));
    for(let i=0;i<edge.length;i++)kit.face(mid,edge[i],edge[(i+1)%edge.length],null,ink);
  }
  let seed=418;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(const k of side){
    for(let i=0;i<33;i++){
      if(i>10&&rand()<(i-10)*.029)continue;
      const x=1.776+i*.141,z=k*.776-.054*(x-1.78)**2;
      scuff(x,z,.081,.024+.022*rand(),-.108*(x-1.78),i%3?0xa89475:0x9c8769);
      if(i%2)scuff(x+.011,z+.055,.053,.009,0,0xc4aa81);
    }
    for(let i=1;i<9;i++){
      const x=-.246+i*.689+k*.238+.177*rand();
      const z=k*.252-.02*x*x+.071*rand();
      for(const f of side)scuff(x-.015*f,z+.034*f,.072,.027,.163*f,i%3?0x89765e:0x9d886c);
    }
    for(let i=0;i<31;i++){
      const x=.53+rand()*2.244,z=k*(.62+rand()*.672);
      const a=rand()*tau,d=.08+rand()*.172;
      const u=x+d*cos(a),v=z+d*sin(a);
      rod(kit,[x,level(x,z)+.006,z],[u,level(u,v)+.013,v],.0043,i%3?straw:oak);
    }
  }
}

export function createScenery({T,scene,terrain,collider,sites:[site]}){
  const d=site.angle*PI/180;
  const x=site.x+17.17*cos(d)-3.21*sin(d),z=site.z+3.21*cos(d)+17.17*sin(d);
  const angle=site.angle-91.5,t=angle*PI/180,c=cos(t),s=sin(t);
  const tx=floor(x/1000),tz=floor(z/1000),bounds=[];
  const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  let job,cart,ears,gone=false;
  function watch(hour,pos,ms=performance.now()){
    if(!cart)return;
    const h=hour??globalThis.__game?.clockH?.()??12;
    const inMarket=h>=7&&h<18;
    const dx=pos?pos.x-x:Infinity,dz=pos?pos.z-z:Infinity;
    if(inMarket!==cart.visible){
      // A player may be standing on the verge when trading begins.
      if(inMarket&&pos&&abs(dx*c+dz*s)<3.28&&abs(dz*c-dx*s)<1.64)return;
      cart.visible=ears.visible=inMarket;
      if(inMarket)collider?.addExtra(bounds);
      else collider?.removeExtra(bounds);
    }
    if(!inMarket)return;
    const awake=dx*dx+dz*dz<62*62&&!reduced?.matches;
    const m=ears.morphTargetInfluences;
    m[0]=awake?(.5+.5*cos(ms*.00542))**8:0;
    m[1]=awake?cos(ms*.00371)*(.5+.5*cos(ms*.00142))**3:0;
  }
  function* build(tile){
    const surface=plotHeight(tx,tz,tile),y=surface(x,z);
    const level=(u,v)=>surface(x+c*u-s*v,z+s*u+c*v)-y;
    function bound(u,v,w,l,h){
      bounds.push(footprint({x:x+c*u-s*v,z:z+s*u+c*v,y,angle},w/2,-l/2,l/2,h));
    }
    const frame=workshop(T,64,white);
    trunk(frame);
    yield;
    for(const k of side){
      leg(frame,level,k,true);leg(frame,level,k,false);
      yield;
    }
    face(frame);hitch(frame);
    yield;
    wagon(frame,level);
    yield;
    packing(frame);driver(frame);
    yield;
    verge(frame,level);
    yield;
    const pose=(a,b)=>{
      const k=workshop(T,64,white);
      flick(k,a);tail(k,b);
      return k.finish();
    };
    const moving=pose(0,0);
    moving.morphTargetsRelative=true;
    moving.morphAttributes.position=[];
    for(const [a,b] of [[1,0],[0,1]]){
      const g=pose(a,b),offset=g.attributes.position;
      const base=moving.attributes.position;
      for(let i=0;i<offset.array.length;i++)offset.array[i]-=base.array[i];
      moving.morphAttributes.position.push(offset);
      g.dispose();
    }
    moving.computeBoundingBox();moving.computeBoundingSphere();
    const mat=new T.MeshLambertMaterial({map:texture(T),side:T.DoubleSide,vertexColors:true});
    cart=new T.Mesh(frame.finish(),mat);
    ears=new T.Mesh(moving,mat);
    cart.name='KP Jeungak ox cart';
    ears.name='KP Jeungak ox at rest';
    bound(-2.19,0,.83,.713,1.33);
    bound(-.752,0,2.168,1.345,1.49);
    bound(1.563,-.051,2.201,1.908,1.654);
    for(const m of [cart,ears]){
      m.position.set(x,y,z);m.rotation.y=-t;
      m.castShadow=m.receiveShadow=true;
      m.updateMatrix();m.matrixAutoUpdate=m.visible=false;
      scene.add(m);
    }
    watch(undefined,globalThis.__game?.st?.pos);
  }
  const ready=terrain(tx,tz).then(tile=>{
    if(gone)return;
    job=build(tile);
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* synchronous source viewer */ }
  });
  return {ready,watch,dispose(){
    if(gone)return;
    gone=true;
    if(!cart){job?.return();return;}
    if(cart.visible)collider?.removeExtra(bounds);
    for(const m of [cart,ears]){
      scene.remove(m);
      m.geometry.dispose();
    }
    cart.material.map.dispose();cart.material.dispose();
    cart=ears=job=null;
  }};
}
