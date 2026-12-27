// A road shoulder on the Migok lane. Golden ox, open cart side,
// empty bed and dark pail based on the 2008 view from the fields.
import {oxCart, wheel, tieLine} from './north-ox.js';
import {farmShoulder} from './north-migok.js';
import {rings} from './north-arm-poses.js';
import {add, mix, oval, joint, taper, portrait} from './north-janggi-coats.js';
import {rod} from './north-moorings.js';

const {PI,sin,cos}=Math,tau=2*PI,sides=[-1,1];
const oak=0xb5936c,pine=0x986e4c,bark=0x755237;
const steel=0x98938a,iron=0x595450,coal=0x342e2b,black=0x242120;
const rope=0x967452,straw=0xc09c58,linen=0xe7d5b5,skin=0xb57b59;
const dun={warm:0xe2b278,coat:0xcf945f,deep:0xb67c4e,dusk:0x925939,
  muzzle:0x866052,sun:0xdaa369,fold:0xc48950,throat:0x996031,
  hip:0xcf8f54,lip:0x775442,brow:0xc89966,cheek:0xc99a6a,lid:0x9d6444};
const plank=[4,5,412,52];

function texture(T){
  const data=new Uint8Array(512*64*4).fill(255);
  let seed=24017;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(let i=0;i<432;i++)for(let j=0;j<64;j++){
    const t=(i-186)*.027,d=(j-33)*.157,r=t*t+d*d;
    const grain=sin(j*.862+1.446*sin(i*.057)+3.172*sin(.017*i-j*.15));
    const knot=r<2?sin(r*6.52)*16-52/(r+1):0;
    const k=172+rand()*20+9*grain+4*cos(j*2.273+i*.02)+knot;
    const p=4*(j*512+i);
    data[p]=k;data[p+1]=k*.806;data[p+2]=k*.627;
  }
  const map=new T.DataTexture(data,512,64);
  map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=true;
  map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;
  map.needsUpdate=true;
  return map;
}

function wood(kit,x,y,z,w,h,d,col=oak){
  const a=x-w/2,b=x+w/2,l=y-h/2,t=y+h/2,u=z-d/2,v=z+d/2;
  kit.face([a,l,v],[b,l,v],[b,t,v],[a,t,v],0xffffff,plank,.888);
  kit.face([b,l,u],[a,l,u],[a,t,u],[b,t,u],0xfaf3ed,plank,.887);
  kit.face([a,t,v],[b,t,v],[b,t,u],[a,t,u],col);
  kit.face([a,l,u],[b,l,u],[b,l,v],[a,l,v],pine);
  kit.face([a,l,u],[a,l,v],[a,t,v],[a,t,u],pine,null,.823);
  kit.face([b,l,v],[b,l,u],[b,t,u],[b,t,v],pine,null,.823);
}

function chassis(kit,level){
  const {box}=kit,axle=1.754,hub=k=>level(axle,k*.775)+.611;
  const beam=[-.894,.894].map((v,i)=>[axle,hub(sides[i]),v]);
  rod(kit,...beam,.046,iron);
  for(const k of sides){
    wheel(kit,axle,hub(k),.775*k);
    wood(kit,1.558,.613,.497*k,2.126,.098,.105,pine);
    box(axle,.636,.594*k,.191,.167,.11,iron);
    for(const s of sides){
      rod(kit,[axle+s*.087,.535,.662*k],[axle+s*.087,.71,.662*k],.011,steel);
      box(axle+s*.087,.711,.664*k,.037,.027,.039,iron);
    }
  }
  for(const x of [.715,1.334,2.145,2.543])box(x,.671,0,.106,.092,1.349,oak);
  for(let i=-5;i<=5;i++)wood(kit,1.613,.742,.111*i,1.965,.057,.107,i%3===1?pine:oak);
  for(const k of sides){
    // Three open slats and three uprights on each side.
    const z=k*.588;
    for(let j=0;j<3;j++)wood(kit,1.918,.836+j*.184,z,1.427,.109,.059);
    wood(kit,1.917,1.319,z,1.473,.059,.085,pine);
    for(const x of [1.251,1.953,2.532]){
      wood(kit,x,1.006,.645*k,.067,.635,.06);
      for(let j=0;j<3;j++)box(x,.836+j*.184,.678*k,.028,.025,.012,steel);
      box(x,1.206,.6*k,.023,.035,.161,iron);
    }
    rod(kit,[.511,.622,.492*k],[1.205,.984,.613*k],.026,pine);
    rod(kit,[.699,.723,.571*k],[1.197,.974,.625*k],.011,bark);
    for(let i=0;i<5;i++){
      const x=1.235+.013*i;
      tieLine(kit,[[x,.939,.687*k],[x,.994,.683*k],[x,1.012,.537*k],
        [x,.918,.527*k],[x,.939,.687*k]],.007,i%2?rope:0xc49a69);
    }
    // Low end steps beside the shafts.
    box(.593,.307,.414*k,.27,.048,.222,bark);
    rod(kit,[.729,.628,.496*k],[.657,.312,.511*k],.016,iron);
    rod(kit,[.532,.314,.506*k],[.604,.634,.492*k],.016,iron);
  }
  for(let i=0;i<3;i++)box(2.588,.849+.164*i,0,.062,.136,1.156,i%2?oak:pine);
  box(2.605,1.311,0,.09,.075,1.191,pine);
  // A pair of iron keepers on the tailboard.
  for(const s of sides){
    const x=2.625,z=.378*s;
    box(x,1.077,z,.025,.494,.071,iron);
    for(let i=0;i<2;i++)box(x+.014,.942+i*.311,z,.017,.034,.033,steel);
    box(x+.023,.852,z,.079,.07,.161,bark);
  }
}

const shirt=0xd4bf9e,shadow=0xa48b6e,pants=0x3c3434,boots=0x3c322c;
function trousers(kit){
  for(const k of sides){
    const hip=[0,.109,.089*k],knee=[.362,.093,.258*k],heel=[.250,-.349,.354*k];
    taper(kit,hip,knee,[[-.291,.062,.063],[-.127,.103,.101,pants],[.128,.117,.103,pants],
      [.537,.094,.088,pants],[.87,.091,.082,pants],[1.122,.076,.079,0x443d39],
      [1.223,.022,.028,pants]],9);
    taper(kit,knee,heel,[[-.214,.046,.041],[-.087,.079,.071,pants],[.021,.091,.093,pants],
      [.217,.082,.084,pants],[.601,.086,.08,pants],[.689,.078,.079,0x443c3b],
      [.921,.07,.072,pants],[1.02,.075,.077,pants]],8);
    const z=.372*k;
    rings(kit,[[.287,-.444,z,.116,.048],[.296,-.432,z,.144,.063,black],
      [.290,-.411,z,.137,.06,boots],[.292,-.375,z,.124,.058,boots],
      [.257,-.343,z,.069,.056,boots],[.253,-.306,z,.062,.05,coal]],10);
    for(let i=0;i<3;i++)
      rod(kit,[.307+.019*i,-.343-.006*i,z-.031],[.315+.019*i,-.347-.006*i,z+.039],.004,bark);
  }
}


const knit=0x454236,edge=0x302f2b,wool=0x675f4e,lining=0x393632;
const mitt=0x322e2c,band=0x272923;
function quiltedSleeve(kit,shoulder,elbow,wrist){
  taper(kit,shoulder,elbow,[
    [-.309,.036,.051],[-.234,.089,.091,knit],[-.132,.104,.11,wool],
    [.186,.097,.109,wool],[.469,.093,.097,wool],[.558,.102,.101,knit],
    [.634,.089,.086,wool],[.757,.094,.093,wool],[.849,.088,.092,knit],
    [.962,.092,.089,wool],[1.164,.067,.071,wool],[1.239,.016,.026,knit]
  ],10);
  taper(kit,elbow,wrist,[
    [-.331,.037,.041],[-.191,.074,.077,wool],[.166,.089,.082,knit],
    [.373,.081,.079,wool],[.486,.093,.08,wool],[.521,.079,.074,knit],
    [.649,.085,.079,wool],[.756,.072,.072,wool],[.849,.079,.078,knit],
    [.971,.074,.071,wool],[1.016,.069,.069,edge],[1.016,.042,.042,lining]
  ],10);
}

// Folded ear flaps, a short dark visor and a patch on the crown.
function winterHat(kit){
  const base=[.181,.814,0],s=sin(.179),c=cos(.179);
  const p=(x,y,z)=>add(base,x*c+y*s,y*c-x*s,z);
  taper(kit,p(-.015,.038,0),p(-.015,.164,0),[
    [-.009,.111,.101],[.058,.124,.111,band],[.416,.124,.112,knit],
    [.696,.118,.11,0x464932],[.895,.092,.082,0x383c29],[1,.043,.045,0x353a28],
    [1.026,.002,.002,0x434531]
  ],16);
  for(const k of sides){
    oval(kit,p(-.027,.099,k*.094),.091,.054,.025,0x3e402c,10);
    joint(kit,p(-.101,.11,k*.074),p(.013,.153,k*.077),.011,.009,band,undefined,6);
  }
  // Bend the visor along the front band, clear of the eyebrows.
  function rim(i,t){
    const a=(i-6)*.126;
    return p(-.015+(.116+.048*t)*cos(a),.055-.019*t,.112*sin(a));
  }
  for(let i=0;i<12;i++){
    kit.face(rim(i,0),rim(i+1,0),rim(i+1,1),null,band);
    kit.face(rim(i,0),rim(i+1,1),rim(i,1),null,edge);
    rod(kit,rim(i,1),rim(i+1,1),.002,knit);
  }
  oval(kit,p(.086,.102,0),.027,.051,.074,band,10);
  oval(kit,p(.112,.112,0),.007,.014,.013,0x897a53,9);
  oval(kit,p(.118,.112,0),.004,.009,.008,0x776349,8);
}

function quilt(kit){
  // Gathered jacket over the belt, with four loop fastenings.
  rings(kit,[
    [0,.087,0,.132,.175],[.01,.14,0,.189,.214,edge],
    [.018,.195,0,.207,.221,knit],[.027,.255,0,.202,.213,wool],
    [.031,.298,0,.189,.205,knit],[.039,.336,0,.196,.206,wool],
    [.041,.362,0,.187,.198,wool],[.057,.5,0,.191,.223,wool],
    [.064,.57,0,.178,.226,wool],[.061,.628,0,.158,.227,wool],
    [.058,.671,0,.124,.196,knit],[.083,.698,0,.096,.109,edge]
  ],14);
  const seam=[[.211,.178],[.221,.259],[.238,.332],[.234,.369],
    [.253,.502],[.247,.575],[.219,.63]];
  for(let i=1;i<seam.length;i++)
    rod(kit,[...seam[i-1],-.014],[...seam[i],-.014],.006,knit);
  for(const [x,y] of [[.229,.199],[.239,.341],[.253,.461],[.248,.568]]){
    rod(kit,[x-.003,y-.005,-.052],[x+.005,y+.004,.029],.005,edge);
    oval(kit,[x+.001,y,.029],.008,.009,.009,0x94805d,6);
  }
  for(const k of sides){
    const a=[.051,.713,k*.086],b=[.018,.649,k*.255],c=[.201,.596,k*.227];
    const d=[.253,.537,k*.014],e=[.195,.676,k*.06];
    kit.face(a,b,c,null,edge);kit.face(a,c,e,null,lining);
    kit.face(c,d,e,null,edge);
    rod(kit,b,c,.008,knit);rod(kit,c,d,.009,knit);
  }
  winterHat(kit);
}

function arm(kit,side,winter){
  const shoulder=[.079,.589,.168*side],hand=[.393,.295,.083*side];
  const elbow=[.119,.298,.245*side],wrist=mix(elbow,hand,.753);
  if(winter)quiltedSleeve(kit,shoulder,elbow,wrist);
  else{
    taper(kit,shoulder,elbow,[[-.227,.041,.052],[-.096,.078,.085,shirt],
      [.191,.089,.091,linen],[.516,.084,.088,shirt],[.586,.092,.084,shirt],
      [.644,.081,.079,shadow],[.663,.063,.062,skin],[.926,.054,.055,skin],
      [1.118,.043,.045,skin],[1.164,.008,.005,skin]],9);
    taper(kit,elbow,wrist,[[-.133,.041,.046],[.173,.057,.064,skin],
      [.314,.059,.058,skin],[.819,.039,.04,skin],[1.107,.038,.039,skin]],8);
  }
  const col=winter?mitt:skin;
  joint(kit,wrist,hand,.037,.044,col);
  oval(kit,hand,.057,.043,.039,col);
  for(let i=0;i<4;i++){
    const u=add(hand,.041-.002*i,.028-.018*i,.013*side);
    joint(kit,u,add(u,-.016,-.005,-.057*side),.011,.01,col,undefined,5);
  }
  joint(kit,add(hand,-.037,.017,-.006*side),add(hand,.014,.034,-.047*side),.02,.015,col);
}

function rider(kit){
  kit.place(.824,.775,0,180);
  trousers(kit);
  joint(kit,[.092,.585,0],[.168,.762,0],.072,.071,skin,undefined,10);
  portrait(kit,[.181,.814,0],.179,
    {skin,hair:0x302828,fringe:0x3b322d,temples:0x69635d},false);
  kit.place(0,0,0,0);
}

function outfit(kit,winter){
  kit.place(.824,.775,0,180);
  if(winter)quilt(kit);
  else{
    // Gather a loose, pale summer shirt above the belt.
    rings(kit,[[0,.088,0,.128,.17],[.005,.157,0,.163,.208,pants],
      [.007,.181,0,.162,.202,coal],[.018,.217,0,.154,.187,shirt],
      [.012,.248,0,.169,.193,shadow],[.024,.275,0,.158,.184,shirt],
      [.047,.436,0,.148,.18,shirt],[.069,.539,0,.152,.198,linen],
      [.077,.606,0,.127,.19,shirt],[.088,.659,0,.074,.094,shadow]],12);
    for(const k of sides){
      kit.face([.075,.669,k*.053],[.076,.61,k*.168],[.199,.553,k*.111],
        null,linen);
      kit.face([.075,.669,k*.053],[.199,.553,k*.111],[.184,.66,k*.036],
        null,0xe6d6b9);
    }
    for(const [x,y] of [[.186,.306],[.195,.412],[.218,.513],[.214,.584]])
      oval(kit,[x,y,0],.008,.008,.008,0xd3be9c,5);
  }
  for(const k of sides)arm(kit,k,winter);
  kit.place(0,0,0,0);
}

function reins(kit){
  for(const k of sides){
    const t=.083*k;
    tieLine(kit,[[.421,1.061,t],[.337,1.178,.203*k],[.233,1.363,.375*k],
      [-.073,1.303,.447*k],[-.611,1.304,.47*k],[-1.19,1.316,.498*k],
      [-1.819,1.342,.501*k]],.0084,0x5f4935);
  }
  for(let i=0;i<4;i++){
    const p=j=>[.442+.009*i+.026*cos(tau*j/14),
      .992+.088*cos(tau*j/14),.108*sin(tau*j/14)];
    for(let j=0;j<14;j++)rod(kit,p(j),p(j+1),.0064,i%2?pine:rope);
  }
}

function pail(kit){
  const x=1.324,y=1.093,z=.04;
  for(let i=0;i<3;i++)kit.box(1.317,.907,.384*(i-1),.069,.294,.071,pine);
  kit.box(1.32,1.059,0,.363,.071,1.191,oak);
  const p=(j,r,h)=>[x+r*cos(tau*j/20),y+h,z+r*sin(tau*j/20)];
  for(let j=0;j<20;j++){
    kit.face(p(j,.127,0),p(j+1,.127,0),p(j+1,.163,.282),p(j,.163,.282),j%6?coal:black,null,.779);
    rod(kit,p(j,.168,.281),p(j+1,.168,.281),.009,iron);
    rod(kit,p(j,.131,.016),p(j+1,.131,.016),.005,black);
    kit.face(p(j,.126,.006),p(j+1,.126,.006),[x,y+.006,z],null,black);
    const h=i=>[x+.174*cos(PI*i/20),y+.254-.087*sin(PI*i/20),z+.172*sin(PI*i/20)];
    rod(kit,h(j),h(j+1),.004,steel);
  }
  for(const s of sides)
    joint(kit,[x+s*.151,y+.254,z],[x+s*.182,y+.254,z],.012,.009,iron);
}

function* load(kit,level){
  chassis(kit,level);
  pail(kit);
  yield;
  rider(kit);
  reins(kit);
  yield;
  // Loose straw and a worn strip beside the iron tyre.
  for(let i=0;i<91;i++){
    const x=1.617+.864*(.5+.499*cos(i*14.63)),z=.439*sin(i*17.21);
    rod(kit,[x,.778+.002*(i%5),z],[x+.117,.783,z+.086*sin(i*8.9)],.003,
      i%2?straw:0xd8b769);
  }
  for(const k of sides)for(let i=0;i<26;i++){
    const u=1.726+i*.108,z=k*.775+.014*cos(i*.691);
    const p=(u,v)=>[u,level(u,v)+.009,v];
    const a=p(u,z-.032),b=p(u,z+.03),c=p(u+.14,z+.021),d=p(u+.149,z-.036);
    const col=i%3?0x987953:0x8c7658;
    if(i%5!==4){
      kit.face(a,b,c,null,col);
      kit.face(c,d,a,null,col);
    }
  }
  yield;
}

export function createScenery(opts){
  const [site]=opts.sites,t=site.angle*PI/180,c=cos(t),s=sin(t);
  const u=29.163,v=3.734;
  const x=site.x+c*u-s*v,z=site.z+s*u+c*v;
  const grade=surface=>{
    const ground=(i,j)=>surface(site.x+c*i-s*j,site.z+s*i+c*j);
    return (a,b)=>farmShoulder(ground,u-a,v-b);
  };
  return oxCart(opts,{x,z,angle:site.angle+180,prefix:'KP Migok',grade,
    coat:dun,pole:pine,paint:bark,texture,load,outfit});
}
