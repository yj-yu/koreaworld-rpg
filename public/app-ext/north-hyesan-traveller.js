// Hyesan Chongnyon station, on the sheltered island next to the
// central pillar. The traveller and luggage are fictional. See
// docs/NORTH_PHOTOS.md#hyesan-baggage for the photographs.
import { workshop, footprint, plotHeight } from './north-display-kit.js';
import { islandLevel } from './north-hyesan-station.js';
import { rod } from './north-moorings.js';
import { rings } from './north-arm-poses.js';
import { skinned, reach, features, contacts, pavement } from './north-pedestrian.js';

const {cos,sin,PI,floor,min,max,abs,sign,pow}=Math;
const tau=2*PI,sides=[-1,1];
const skin=0xcc9072,palm=0xb67d61,hair=0x24202a,black=0x171722;
const coat=0x795444,navy=0x272b38,cuff=0x483431,welt=0xb98a66;
const white=0xffffff,linen=0xd7ceb8,metal=0xa39773,dark=0x423b36;
const leather=0x493938,lace=0xcbc6ae,sole=0x827d74;
const cord=0xcbb582,strap=0x614839,belt=0x534837;
const upper=.321,fore=.275,hip=.878;
const bootA=[.133,0,-.123],bootB=[-.116,0,.12];
const rose=[2,1,168,93],cloth=[175,1,151,93],pack=[332,1,125,93];

function* weave(T){
  const p=new Uint8Array(512*96*4).fill(255);
  let seed=421;
  const tones=[[235,218,200],[222,228,202],[108,99,66]];
  for(let y=0;y<96;y++){
    if(!(y%12))yield;
    for(let x=0;x<462;x++){
      seed=(Math.imul(1664525,seed)+1013904223)>>>0;
      const bank=x<173?0:x<330?1:2;
      const rough=(seed>>>25)-64;
      const t=x+2.7*sin(y*.281+sin(x*.114+y*.067)),m=t%42;
      const print=bank===0&&y>24&&y<82&&(
        abs(t-82)<18&&y>66&&y<69||
        (m-8)**2+(.73*y-41)**2<31&&m>6&&m<15||
        (m-13)**2+(.73*y-45)**2<14);
      const pull=sin(x*.387+y*.051+cos(.108*y));
      const n=.127*rough+11*pull+7*sin(.793*t-.131*y)+(x+y)%2*5;
      const i=(512*y+x)*4;
      for(let j=0;j<3;j++){
        const v=print?[191,91,88][j]:tones[bank][j];
        p[i+j]=min(255,max(0,v+n));
      }
    }
  }
  const map=new T.DataTexture(p,512,96);
  map.colorSpace=T.SRGBColorSpace;map.magFilter=T.LinearFilter;
  map.minFilter=T.LinearMipmapLinearFilter;map.generateMipmaps=true;
  map.needsUpdate=true;map.anisotropy=4;
  return map;
}

// Keep the ratio of the two axes fixed from one rounded section
// to the next. The cloth panels then remain planar.
function panels(k,x,z,w,d,rows,n,power,tile,col=white){
  const bend=t=>sign(t)*pow(abs(t),power);
  const first=rows[0],last=rows.at(-1);
  const point=([y,r],j)=>{
    const a=-j*tau/n;
    return [x+w*r*bend(cos(a)),y,z+d*r*bend(sin(a))];
  };
  const v=y=>tile&&tile[3]*(last[0]-y)/(last[0]-first[0]);
  for(let i=0;i<n;i++){
    const j=(i+1)%n;
    for(let l=1;l<rows.length;l++){
      const a=rows[l-1],b=rows[l];
      const art=tile&&[tile[0]+tile[2]*i/n,tile[1]+v(b[0]),tile[2]/n,v(a[0])-v(b[0])];
      k.face(point(a,i),point(a,j),point(b,j),point(b,i),b[2]??col,art,.843);
    }
    const top=tile&&[tile[0]+tile[2]*i/n,tile[1]+5,.316,.571];
    k.face([x,last[0],z],point(last,i),point(last,j),null,last[2]??col,top);
    k.face([x,first[0],z],point(first,j),point(first,i),null,first[2]??col,top);
  }
}

function shoe(k,x,z){
  const link=(a,b,r,c)=>rod(k,[x+a[0],a[1],z+a[2]],[x+b[0],b[1],z+b[2]],r,c);
  panels(k,x+.04,z,.139,.054,[[.003,.957],[.014,1,black],
    [.031,1,sole],[.034,.98,lace],[.041,.94,black]],20,.669,null,sole);
  rings(k,[[x+.038,.038,z,.131,.05],[x+.036,.052,z,.133,.051,leather],
    [x+.027,.072,z,.118,.049,0x604443],[x+.004,.106,z,.079,.047,leather],
    [x-.01,.13,z,.064,.047,black],[x-.012,.148,z,.061,.049,leather]],16);
  for(const s of sides){
    link([-.061,.065,.038*s],[.017,.072,.051*s],.003,black);
    link([.017,.072,.051*s],[.082,.054,.046*s],.003,black);
    for(let i=0;i<4;i++){
      const u=.046+i*.013,y=.131-i*.01;
      link([u,y,s*.02],[u+.012,y-.011,0],.0023,lace);
    }
    for(let i=0;i<9;i++){
      k.box(x-.054+i*.021,.008,z+.051*s,.011,.011,.006,black);
    }
  }
}

function legs(k){
  for(const s of sides){
    const [x,,z]=s<0?bootA:bootB;
    const path=[
      [.118,.078,.071,0x191b23],[.143,.083,.074,navy],[.167,.075,.069,0x222533],
      [.19,.077,.069,0x404151],[.213,.068,.065,navy],[.341,.077,.073,navy],
      [.44,.072,.07,0x292d39],[.466,.081,.073,0x3b3f50],[.483,.081,.077,navy],
      [.526,.086,.082,0x313444],[.748,.101,.092,navy],[.856,.117,.095,navy],[.955,.116,.091,navy]
    ];
    const rows=path.map(([h,w,d,c])=>{
      const f=min(1,max(0,(h-.137)/.699));
      return [x*(1-f)+.039*sin(f*PI),h,z*(1-f)+s*.092*f,w,d,c];
    });
    rings(k,rows,14);
    for(let i=1;i<rows.length;i++){
      const p=([a,b,d,,r])=>[a,b,d+s*r*.977];
      rod(k,p(rows[i-1]),p(rows[i]),.0028,0x494754);
    }
    shoe(k,x,z);
  }
}

function band(k,path,w,c){
  const a=(p,s)=>[p[0],p[1],p[2]+w*s];
  for(let i=1;i<path.length;i++){
    const p=path[i-1],q=path[i];
    k.face(a(p,-1),a(q,-1),a(q,1),a(p,1),c,null,.821);
    for(const s of sides)rod(k,a(p,s),a(q,s),.0023,cord);
  }
}

function jacket(k){
  const rows=[
    [-.025,.824,0,.158,.195],[-.023,.859,0,.159,.199,cuff],
    [-.019,.887,0,.167,.208,coat],[.002,.976,0,.153,.183,coat],
    [.015,1.09,0,.148,.177,0x654338],[.037,1.236,0,.155,.199,coat],
    [.062,1.322,0,.133,.207,coat],[.062,1.352,0,.114,.181,coat],
    [.071,1.382,0,.079,.109,0x956a4e],[.083,1.392,0,.072,.07,cuff]
  ];
  rings(k,rows,20);
  rings(k,[[.077,1.352,0,.069,.061],[.09,1.41,0,.065,.059,palm],
    [.111,1.455,0,.065,.055,skin]],12);
  rings(k,[[.089,1.347,0,.086,.079],[.084,1.378,0,.086,.084,cuff],
    [.095,1.412,0,.084,.081,0x4a3834],[.098,1.418,0,.084,.081,welt],
    [.1,1.419,0,.072,.066,0x513c34]],20);
  for(let i=1;i<rows.length-1;i++){
    const centre=([u,y,,w],d)=>[u+w+.002,y,d];
    const p=rows[i-1],q=rows[i];
    k.face(centre(p,-.012),centre(q,-.012),centre(q,.012),centre(p,.012),cuff);
    rod(k,centre(p,0),centre(q,0),.0022,metal);
    if(i===6)k.box(...centre(p,.006),.009,.026,.011,metal);
  }
  for(const s of sides){
    const seam=(y,i,lift=0)=>{
      const a=(i+.72)*.221;
      return [(.158+lift)*cos(a)+.006+(y-.97)*.119,y,s*.19*sin(a)];
    };
    for(let i=0;i<4;i++){
      const a=seam(.913,i),b=seam(.913,i+1);
      const c=seam(1.045,i),d=seam(1.045,i+1);
      const e=seam(1.018,i,.004),f=seam(1.018,i+1,.004);
      k.face(a,b,d,c,0x694535);k.face(e,f,d,c,0x8e644c);
      rod(k,e,f,.0026,welt);rod(k,a,b,.0021,cuff);
    }
    k.box(...seam(1.032,2,.015),.008,.011,.013,metal);
    // Straps turn under the arms and back up over the shoulders.
    band(k,[
      [-.19,1.295,s*.119],[-.094,1.326,s*.119],[-.014,1.361,s*.107],
      [.052,1.38,s*.102],[.09,1.381,s*.102],[.154,1.342,s*.11],[.178,1.291,s*.113],
      [.176,1.238,s*.114],[.135,1.147,s*.126],[.079,1.083,s*.166]
    ],.027,belt);
    const fit=[[.093,1.096,.163],[.029,1.061,.189],[-.061,1.022,.184],
      [-.121,.997,.169],[-.203,.957,.152]];
    const pad=([x,y,z],d)=>[x,y+d,s*z];
    for(let i=1;i<fit.length;i++){
      const p=fit[i-1],q=fit[i];
      k.face(pad(p,.018),pad(q,.018),pad(q,-.018),pad(p,-.018),belt);
      for(const v of sides)rod(k,pad(p,.018*v),pad(q,.018*v),.002,cord);
    }
    rod(k,[.083,1.087,s*.161],[.087,1.107,s*.165],.014,belt);
    k.box(.168,1.206,s*.119,.019,.027,.068,metal);
    k.box(.178,1.206,s*.119,.004,.012,.053,dark);
    k.box(.182,1.206,s*.119,.006,.003,.045,metal);
    k.box(.172,1.159,s*.119,.01,.069,.032,strap);
  }
}

function knapsack(k){
  // Padded back panel resting on the coat.
  rings(k,[[-.176,.956,0,.039,.127],[-.162,1,0,.053,.155,0x444438],
    [-.14,1.207,0,.089,.157,0x51503d],[-.121,1.298,0,.099,.149,0x575743],
    [-.119,1.339,0,.076,.129,0x636249]],20);
  const d=-.313;
  panels(k,d,0,.154,.219,[[.89,.749],[.908,.918],[.965,1],[1.171,.982],
    [1.321,1],[1.386,.946],[1.421,.842],[1.447,.59]],32,.509,pack);
  panels(k,d-.016,0,.166,.222,[[1.281,.941],[1.296,1],[1.38,.965],
    [1.429,.79],[1.451,.608]],24,.493,null,0x7a7055);
  panels(k,d-.173,0,.048,.158,[[.975,.847],[.993,.926],[1.044,1],
    [1.158,.957],[1.208,.914],[1.224,.827]],20,.387,null,0x68624c);
  k.box(d-.215,1.176,0,.015,.055,.274,0x857963);
  rod(k,[d-.23,1.15,-.13],[d-.23,1.15,.13],.0027,belt);
  for(const s of sides){
    const z=.103*s;
    panels(k,d-.004,.21*s,.104,.045,[[.964,.796],[.992,.949],
      [1.126,1],[1.183,.934],[1.197,.87]],16,.59,null,0x625946);
    k.box(d-.009,1.159,.253*s,.156,.034,.011,0x897d67);
    k.box(d-.009,1.156,.262*s,.022,.021,.009,metal);
    const at=(x,h)=>[x,h,z];
    band(k,[at(-.149,1.119),at(-.15,.942),at(-.191,.894),at(-.285,.883),
      at(-.427,.888),at(-.461,.941),at(-.487,.965),at(-.53,1.011),
      at(-.542,1.159),at(-.517,1.243),at(-.5,1.319),at(-.493,1.396),
      at(-.462,1.427),at(-.41,1.457),at(-.248,1.459),at(-.176,1.417),
      at(-.148,1.356),at(-.15,1.119)],.013,strap);
    k.box(-.508,1.31,z,.019,.044,.041,metal);
    k.box(-.519,1.31,z,.006,.034,.031,belt);
    k.box(-.523,1.304,z,.003,.005,.033,metal);
    k.box(-.527,1.255,z,.005,.071,.023,strap);
    rod(k,[-.226,1.41,s*.075],[-.223,1.477,s*.048],.009,belt);
    rod(k,[-.223,1.477,s*.048],[-.223,1.479,0],.009,belt);
  }
}

function hairdo(k){
  const x=.128;
  features(k,x,hair,skin,palm,.112);
  const black=0x211c22,wave=0x312833,light=0x45373c;
  // Part the hair to one side, clear of the eyes. Sweep it further
  // down on the back of the head and turn it in at the nape.
  const n=32;
  const lock=(i,j,g=0)=>{
    const a=-i*tau/n,c=cos(a),s=sin(a);
    const fringe=max(0,c),length=.14+.078*fringe**2-.018*max(0,-c)+.018*abs(s)**9;
    const y=1.35+length+.009*fringe*sin(a*4+.73);
    const roll=[.923,1.051,1.035,.994,.797,.47,.068][j];
    const rho=roll+.021*sin(11*a+.306*j)+g;
    const step=[0,.132,.461,.651,.852,.971,1][j];
    const part=.013*step*sin(a*2-.773);
    return [x-.018-.025*max(0,-c)*(1-step)+.119*rho*c,
      y+(1.673-y)*step,.103*rho*s-.013*step+part];
  };
  for(let i=0;i<n;i++){
    const j=(i+1)%n;
    for(let h=0;h<6;h++){
      const a=lock(i,h),b=lock(j,h),c=lock(j,h+1),d=lock(i,h+1);
      const tint=(i+h*2)%9===2?wave:h===0?black:hair;
      k.face(a,b,c,null,tint);k.face(c,d,a,null,tint);
      if(h>0&&h<5&&i%3===1){
        k.face(lock(i,h,.008),lock(i+.147,h,.009),lock(i,h+1,.012),null,light);
      }
    }
    k.face([x-.018,1.673,-.023],lock(i,6),lock(j,6),null,hair);
    k.face([x-.041,1.526,0],lock(j,0),lock(i,0),null,black);
  }
  for(let i=-7;i<8;i++){
    const origin=i*.79;
    const tone=i%5===0?light:wave;
    const gap=origin<0?1.63:-.416;
    const path=[lock(origin,0,.019),lock(origin*.739+gap,1,.038),
      lock(origin*.583+gap,2,.046),lock(origin*.433+gap,3,.033),
      lock(origin*.501+gap,4,.032),lock(origin*.614+gap,5,.024)];
    for(let j=1;j<path.length;j++)rod(k,path[j-1],path[j],.0015,tone);
  }
  for(const s of sides){
    const p=[x+.026,1.53,s*.094];
    rod(k,[x+.058,1.557,s*.079],p,.007,hair);
    rod(k,p,[x+.017,1.502,s*.089],.004,wave);
  }
  // A small folded section over the dark elastic.
  rings(k,[[x-.112,1.501,0,.034,.037],[x-.136,1.526,0,.047,.05,black],
    [x-.14,1.558,0,.042,.048,wave],[x-.118,1.575,0,.039,.032,hair]],15);
  rings(k,[[x-.147,1.474,.009,.02,.03],[x-.159,1.487,.011,.041,.056,hair],
    [x-.174,1.53,.005,.052,.072,wave],[x-.17,1.564,.001,.047,.068,black],
    [x-.153,1.589,-.003,.033,.046,wave],[x-.145,1.592,0,.021,.022,hair]],17);
  for(const s of sides){
    rod(k,[x-.055,1.571,s*.087],[x-.104,1.564,s*.058],.0051,black);
    rod(k,[x-.104,1.564,s*.058],[x-.123,1.542,s*.048],.0048,wave);
  }
}

function carry(k,s){
  const plain=s<0,canvas=plain?cloth:rose;
  const fold=plain?0xc7c8b8:0xcfae9e,light=plain?0xf0efe6:0xf4e5d9;
  const depth=plain? .14:.119,width=plain? .219:.159;
  const h=plain?-.622:-.657,n=36;
  const profile=plain?[
    [h,.297],[h+.021,.73],[h+.057,.84],[h+.137,.916],[-.422,1],
    [-.357,.988],[-.322,.865],[-.253,.84],[-.211,.633],[-.183,.496],
    [-.142,.227],[-.124,.123]
  ]:[
    [h,.561],[h+.016,.842],[h+.036,.979],[h+.136,.96],[-.471,.894],
    [-.332,.978],[-.261,.939],[-.184,.747],[-.142,.463],[-.131,.112]
  ];
  const point=([y,r],j)=>{
    const a=-j*tau/n,t=1+(y+.12)/.54;
    const f=sin(13*a+2*t*s)+.397*sin(7*a-5*t+s);
    const rho=r*(1+(.029+.092*t)*f);
    const bend=v=>sign(v)*pow(abs(v),plain? .894:.686);
    return [.023*(1-t)*s+width*rho*bend(cos(a)),y+.012*r*sin(3*a+t*s),
      .021*s*(1-t)+depth*rho*bend(sin(a))];
  };
  const v=y=>canvas[1]+canvas[3]*(y+.12)/(h+.12);
  for(let i=0;i<n;i++){
    for(let j=1;j<profile.length;j++){
      const p=profile[j-1],q=profile[j];
      const a=point(p,i),b=point(p,i+1),c=point(q,i+1),d=point(q,i);
      const x=canvas[0]+canvas[2]*i/n,w=canvas[2]/n;
      const y=v(q[0]),l=v(p[0])-y;
      const tint=sin(13*i*tau/n+s*2*j/profile.length)>.758?0xede9e0:white;
      k.face(a,b,c,null,tint,[x,y,w,l],.914);
      k.face(c,d,a,null,tint,[x+w,y+l,-w,-l],.964);
    }
    const bottom=profile[0],top=profile.at(-1);
    k.face([.022*s,h,.019*s],point(bottom,i+1),point(bottom,i),null,fold);
    k.face([0,-.12,0],point(top,i),point(top,i+1),null,light);
  }
  // Thin scrunched handles fan back out where they join the bag.
  for(const j of sides)for(const l of sides){
    const cut=l===j;
    const strand=[
      [.021*j,-.071,l*.008,.006],[.053*j,-.074,l*.011,.006],
      [.067*j,-.091,l*.014,.008],[.074*j,-.117,l*.019,.012],
      [.026*j,-.145,l*.021,.017]
    ];
    const tab=[
      [.009*j,-.122,l*.012,.007],[.045*j,-.116,l*.028,.012],
      [.06*j,-.117,l*.036,.014],[.078*j,-.099,l*.046,.016],
      [.089*j,-.104+(cut? .008:0),l*.057,.013]
    ];
    for(const row of [strand,tab]){
      const point=([x,y,z,w],v)=>[x+v*w*.217*j,y+w*(v===0? .37:.05),z+v*w*l];
      for(let n=1;n<row.length;n++)for(const v of sides){
        const a=row[n-1],b=row[n],tone=v===1?fold:light;
        k.face(point(a,v),point(b,v),point(b,0),null,tone);
        k.face(point(b,0),point(a,0),point(a,v),null,tone);
      }
    }
    const p=[.021*j,-.084,.009*l];
    rod(k,p,[.006*j,-.123,.018*l],.006,fold);
  }
  rod(k,[-.055,-.072,0],[.055,-.072,0],.013,fold);
  panels(k,0,0,.043,.031,[[-.148,.769],[-.135,1,light],
    [-.119,.862,fold],[-.11,.699,light]],11,.84,null,fold);
}

function fist(k,s){
  rings(k,[[0,-.079,0,.032,.019],[.006,-.05,s*.003,.044,.028,palm],
    [.001,-.026,s*.004,.036,.025,skin],[0,.013,0,.031,.022,skin]],12);
  for(let i=0;i<4;i++){
    const u=-.032+i*.021;
    const p=(a,b)=>[u,a,b*s];
    rod(k,p(-.041,.015),p(-.072,.023),.01,skin);
    rod(k,p(-.072,.023),p(-.092,.01),.01,skin);
    rod(k,p(-.092,.01),p(-.09,-.015),.009,palm);
    rod(k,p(-.09,-.015),p(-.072,-.021),.009,skin);
  }
  rod(k,[.028,-.027,-s*.014],[.047,-.057,-s*.019],.013,skin);
  rod(k,[.047,-.057,-s*.019],[.027,-.076,-s*.026],.011,palm);
}

function sleeve(k,forearm){
  const d=forearm?fore:upper;
  const rows=forearm?[
    [-d-.003,.037],[-d+.022,.042,cuff],[-d+.024,.048,welt],
    [-d+.05,.061,coat],[-d+.082,.058,0x664034],[-.107,.064,coat],
    [-.066,.066,coat],[-.051,.063,0x614135],[-.019,.063,coat],[.013,.059,coat]
  ]:[
    [-d-.042,.051],[-d-.013,.063,cuff],[-d+.044,.069,coat],[-d+.054,.067,cuff],
    [-d+.075,.073,coat],[-.109,.073,coat],[-.063,.081,0x8b6351],
    [.014,.077,coat],[.049,.06,coat],[.063,.033,0x8b6351]
  ];
  panels(k,0,0,1,.938,rows,14,1,null,coat);
}

function* model(T){
  const k=workshop(T,96,[480,41,0,0]),groups=[];
  const add=(id,p=[0,0,0])=>groups.push([id,p,k.count]);
  add('legs');legs(k);
  yield;
  add('body',[0,hip,0]);
  jacket(k);knapsack(k);
  yield;
  add('head',[.115,1.424,0]);hairdo(k);
  yield;
  for(const s of sides){
    add('arm'+s);sleeve(k,false);
    add('fore'+s);sleeve(k,true);
    add('load'+s);fist(k,s);carry(k,s);
    yield;
  }
  const map=yield* weave(T);
  return skinned(T,k,groups,map,'KP Hyesan traveller',new T.Vector3(0,.848,0),1.183);
}

function animate(T,site,{mesh,joints,root}){
  const {x,y,z,angle,at,blocks,collider}=site;
  mesh.position.set(x,y,z);
  mesh.rotation.y=-angle*PI/180;
  mesh.updateMatrix();mesh.matrixAutoUpdate=false;
  const shade=contacts(T,mesh,5,'KP Hyesan luggage shadows');
  shade.begin(.884);
  for(const foot of [bootA,bootB])shade.patch(at,y,foot[0]+.034,foot[2],.185,.066,170);
  shade.patch(at,y,-.089,0,.511,.414,77);
  for(const s of sides)shade.patch(at,y,.121,s*.38,.289,.145,78);
  shade.finish();

  const {head,body}=joints;
  const aim=reach(T),reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  const ramp=(t,a,b)=>{
    const q=max(0,min(1,(t-a)/(b-a)));
    return q*q*(3-2*q);
  };
  let still=false;
  return (ms,pos,hour)=>{
    const game=globalThis.__game;
    hour??=game?.clockH?.()??12;
    const open=hour>=6&&hour<19&&game?.weather?.mode!=='storm';
    if(open!==mesh.visible){
      if(open&&pos&&blocks.some(b=>pos.x>b.x0-.41&&pos.x<b.x1+.41&&
        pos.z>b.z0-.41&&pos.z<b.z1+.41))return;
      mesh.visible=open;
      if(open)collider?.addExtra(blocks);
      else collider?.removeExtra(blocks);
    }
    if(!open)return;
    const pause=!pos||(x-pos.x)**2+(z-pos.z)**2>34**2||reduced?.matches;
    if(pause&&still)return;
    still=pause;
    const t=pause?2.71:ms*.001%12;
    const up=ramp(t,4.986,5.61)-ramp(t,5.75,6.676);
    const down=ramp(t,3.612,4.898)-ramp(t,5.284,6.361);
    const glance=ramp(t,.541,2.162)-ramp(t,3.642,4.9);
    const other=ramp(t,7.492,8.912)-ramp(t,10.02,11.554);
    const breath=sin(tau*t/4),f=.021*breath+.047*up-.117*down;
    const dy=.004*breath+.019*up-.011*down;
    const side=.018*sin(tau*t/12)-.021*up;
    body.position.set(0,hip+dy,side);
    body.rotation.z=f;
    const a=cos(f),b=sin(f);
    head.position.set(.115*a-.546*b,hip+dy+.546*a+.115*b,side);
    head.rotation.set(-.034*up,.766*glance-.643*other,-.042+.062*glance-.316*down+.069*up,'YZX');
    for(const s of sides){
      const shoulder=joints['arm'+s],grip=joints['load'+s];
      shoulder.position.set(.061*a-.428*b,hip+dy+.428*a+.061*b,side+.191*s);
      const reachX=.182+.013*s+.044*up+.055*down;
      const wrist=shoulder.position.y-.462+(s<0? .061:.113)*up;
      grip.position.set(reachX,wrist,side+s*(.357+.026*up+.014*down));
      grip.rotation.z=.027*sin(tau*t/3)+.026*s+.037*up-.068*down;
      aim(shoulder,joints['fore'+s],grip.position,upper,fore,-1,-.185,.271*s);
    }
    root.updateMatrixWorld(true);
  };
}

export function createScenery({T,scene,sites:[site],terrain,collider}){
  const a=site.angle*PI/180,c=cos(a),s=sin(a);
  const [u,v]=[21.46,-36];
  const x=site.x+c*u-s*v,z=site.z+s*u+c*v;
  const angle=site.angle-80;
  const f=cos(angle*PI/180),g=sin(angle*PI/180);
  const tx=floor(x/1000),tz=floor(z/1000);
  const blocks=[];
  let view,stopped=false;
  const ready=terrain(tx,tz).then(tile=>{
    if(stopped)return;
    const height=plotHeight(tx,tz,tile);
    // Project the passenger's shoe and bag shadows onto the same slope
    // as the island, including the turn relative to the hall.
    const at=(a,b)=>{
      const dx=f*a-g*b,dz=g*a+f*b;
      const platform=site.y+islandLevel(u+dx*c+dz*s);
      return max(platform,height(x+dx,z+dz));
    };
    const y=at(0,0),actor={x,y,z,angle,at,blocks,collider};
    const shift=d=>({x:x+f*d,z:z+g*d,angle,y});
    blocks.push(footprint(actor,.217,-.237,.247,1.679),
      footprint(shift(-.344),.198,-.242,.242,1.478));
    for(const k of sides)blocks.push(footprint(shift(.183),.232,
      k<0?-.502:.216,k<0?-.216:.502,.869));
    view=pavement({T,scene,sites:[actor]},model,animate);
    return view.ready;
  });
  return {ready,watch(hour,pos,ms=performance.now()){
    view?.frame(ms,pos,hour);
  },dispose(){
    if(stopped)return;
    stopped=true;
    collider?.removeExtra(blocks);
    view?.dispose();
    view=null;
  }};
}
