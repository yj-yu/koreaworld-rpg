// A small ox cart standing clear of the village road at market time.
// Dimensions and the load are estimates from a Nampho countryside view.
// Local X runs from the animal's nose to the tailboard.
import {sweep,bead,tieLine,wheel,oxCart} from './north-ox.js';
import {arm,rings} from './north-arm-poses.js';
import {rod} from './north-moorings.js';

const {PI,sin,cos}=Math;
const tau=PI*2,side=[-1,1];
const black=0x171416,dusk=0x261a18;
const oak=0x94663d,pole=0x54834e,paint=0x3b7158,rope=0xb18954;
const ash=0x84725b,steel=0x585853,tin=0x9a9586;
const skin=0xb67850,jacket=0x343940,navy=0x283344,olive=0x686047;
const linen=0xe3dbc5,straw=0xc69b5e,sack=0xd6cdb2,paper=0xece5d9;

const plank=[4,5,412,52];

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

function* load(frame,level){
  wagon(frame,level);
  yield;
  packing(frame);driver(frame);
  yield;
  verge(frame,level);
  yield;
}

export function createScenery(opts){
  const [site]=opts.sites;
  const d=site.angle*PI/180;
  const x=site.x+17.17*cos(d)-3.21*sin(d),z=site.z+3.21*cos(d)+17.17*sin(d);
  return oxCart(opts,{x,z,angle:site.angle-91.5,prefix:'KP Jeungak',texture,load});
}
