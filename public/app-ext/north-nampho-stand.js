// The attendant, tap and cup share one skinned draw with both shades.
import {workshop} from './north-display-kit.js';
import {skinned,features,heels,reach} from './north-pedestrian.js';
import {rod} from './north-moorings.js';
import {rings} from './north-arm-poses.js';
import {daytime,cloth} from './north-nampho-day.js';
import {awning,parasol} from './north-nampho-awning.js';
import {visitor,receive} from './north-nampho-visitor.js';
import {counter,stand} from './north-nampho-counter.js';

const {PI,cos,sin,min,max}=Math;
const hair=0x282428,gloss=0x483934,palm=0xb77451,skin=0xcf946f,button=0x587589;
const light=0xe5ebe1,grey=0xb0c1c7,white=0xfdfff5,dress=0x314363,blue=0x437283;
const apron=0x619da0,hem=0x335863,ribbon=0xbe5446;
const Y=1.326,Z=-.077;

// Small stagger at the heels, pleats below the apron, two placket folds.
function uniform(kit){
  const {face,place,box}=kit;
  for(const s of [-1,1]){
    const x=s*.126,z=-.12+s*.088;
    place(x,0,z,90-11*s);
    heels(kit,[0,0,0]);
    place(0,0,0,0);
    rings(kit,[[x,.106,z,.029,.033],[x,.16,z,.038,.043,palm],
      [x,.31,z,.05,.055,skin],[x,.42,z,.061,.06,palm],[x*.8,.619,z,.069,.069,skin]],8);
  }
  for(let i=0;i<32;i++){
    const fold=(j,k)=>{
      const t=-j*PI/16,w=.169+k*(.071+.017*(j%2));
      return [w*cos(t),.944-.517*k+k*.009*sin(2*t),-.09+.142*sin(t)+k*(.067*sin(t)+.021)];
    };
    const l=fold(i,1),r=fold(i+1,1);
    cloth(kit,l,r,fold(i+1,0),fold(i,0),i%2?dress:0x3b4f6a);
  }
  rings(kit,[[0,.863,-.113,.151,.13],[0,.977,-.102,.171,.123,grey],
    [0,1.032,-.108,.143,.099,white],[0,1.167,-.097,.177,.138,light],
    [0,1.249,-.085,.19,.144,white],[0,1.338,-.078,.187,.105,light],
    [0,1.387,-.084,.077,.069,white]],16);
  rings(kit,[[0,1.337,-.088,.063,.06],[0,1.474,-.074,.061,.063,palm]],10);
  const layer=[ [.534,.209,.147],[.867,.178,.091],[1.009,.143,.064],
    [1.171,.112,.07],[1.257,.109,.08] ];
  for(let i=0;i<10;i++){
    const p=(k,j)=>{
      const [y,w,z]=layer[k],u=j/5-1;
      return [u*w,y-.009*cos(PI*u),z-.049*u*u];
    };
    for(let k=0;k<4;k++)face(p(k,i),p(k,i+1),p(k+1,i+1),p(k+1,i),k===1?blue:apron,null,.881);
    const a=p(0,i),b=p(0,i+1);
    face(a,b,[b[0],b[1]+.029,b[2]-.003],[a[0],a[1]+.029,a[2]-.003],hem);
  }
  for(const s of [-1,1]){
    rod(kit,[s*.096,1.249,.053],[s*.106,1.367,-.046],.012,apron);
    cloth(kit,[s*.107,1.364,-.025],[s*.091,1.338,.012],[s*.036,1.285,.061],[0,1.331,.034],white);
    rod(kit,[s*.144,.997,.001],[s*.179,.994,-.116],.011,blue);
    rod(kit,[s*.179,.994,-.116],[0,.99,-.253],.011,blue);
    rod(kit,[0,.99,-.253],[s*.062,.763,-.28],.012,apron);
  }
  box(.047,.878,.1,.113,.117,.013,blue);
  box(.047,.935,.1,.119,.019,.014,hem);
  box(0,1.294,.064,.014,.014,.01,button);
}

function head(kit){
  kit.place(0,0,-.074,90);
  features(kit,0,hair,skin,palm,.112);
  rings(kit,[[-.056,1.48,0,.055,.074],[-.047,1.548,0,.079,.089,hair],
    [-.019,1.583,0,.12,.098,hair],[-.021,1.631,0,.107,.088,hair],
    [-.025,1.667,0,.072,.058,gloss],[-.018,1.676,0,.022,.025,hair]],17);
  rings(kit,[[-.134,1.486,0,.036,.033],[-.133,1.509,0,.06,.059,gloss],
    [-.138,1.548,0,.067,.057,hair],[-.123,1.581,0,.043,.042,hair]],11);
  for(const s of [-1,1]){
    rod(kit,[-.117,1.557,s*.021],[-.13,1.592,s*.046],.012,ribbon);
    for(let j=0;j<4;j++){
      rod(kit,[.086,1.582,s*(.009+j*.015)],[-.002,1.563-j*.009,s*.091],.006,j===1?gloss:hair);
    }
    rod(kit,[.011,1.569,s*.091],[.004,1.52,s*.084],.009,hair);
  }
  kit.place(0,0,0,0);
}

function upper(kit,x){
  rings(kit,[[x,Y-.317,Z,.041,.043],[x,Y-.258,Z,.054,.051,palm],
    [x,Y-.223,Z,.06,.059,skin],[x,Y-.211,Z,.073,.069,blue],
    [x,Y-.193,Z,.077,.074,grey],[x,Y-.16,Z,.077,.076,white],
    [x,Y-.073,Z,.079,.08,light],[x,Y-.038,Z,.083,.08,white],
    [x,Y+.027,Z,.062,.063,light],[x,Y+.049,Z,.031,.026,white]],10);
}

function lower(kit,x,y){
  rings(kit,[[x,y-.293,Z,.021,.022],[x,y-.245,Z,.027,.024,skin],
    [x,y-.114,Z,.044,.041,skin],[x,y-.048,Z,.048,.046,skin],
    [x,y+.013,Z,.045,.043,palm],[x,y+.036,Z,.026,.023,skin]],9);
}

const spout=-.176,depth=.343;
function tap(kit){
  rod(kit,[spout,1.208,depth],[spout,1.282,.25],.011,button);
  rod(kit,[spout,1.282,.25],[-.302,1.289,.251],.014,blue);
  const x=-.257;
  rings(kit,[[x,1.248,.221,.041,.033],[x,1.279,.216,.058,.039,palm],
    [x,1.303,.221,.055,.036,skin],[x,1.311,.244,.041,.025,skin]],9);
  for(let j=0;j<4;j++){
    const u=x-.033+.021*j;
    rod(kit,[u,1.297,.237],[u,1.293,.272],.009,skin);
    rod(kit,[u,1.293,.272],[u,1.269,.263],.008,palm);
  }
  rod(kit,[x+.012,1.267,.226],[x+.073,1.267,.244],.013,skin);
}

function tumbler(kit){
  const x=spout,z=depth;
  kit.barrel(x,z,[[1.008,.032,blue],[1.021,.033,white],[1.082,.042,light],
    [1.094,.044,blue],[1.098,.046,white],[1.101,.043,blue],[1.098,.039,light],[1.014,.028]],12);
}

function fingers(kit){
  const x=spout,z=depth,h=x+.065;
  rings(kit,[[h,1.013,z-.028,.018,.019],[h,1.038,z-.019,.025,.041,palm],
    [h,1.076,z-.012,.023,.047,skin],[h,1.084,z-.021,.016,.027,skin]],8);
  for(let j=0;j<4;j++){
    const y=1.024+j*.014;
    rod(kit,[h,y,z+.004],[h-.029,y,z+.034],.008,skin);
    rod(kit,[h-.029,y,z+.034],[h-.068,y,z+.047],.007,palm);
  }
  rod(kit,[h+.002,1.07,z-.037],[h-.051,1.078,z-.054],.012,skin);
}

function* model(T){
  const kit=workshop(T),groups=[['fixed',[0,0,0],0]];
  const joint=(name,x,y,z)=>groups.push([name,[x,y,z],kit.count]);
  awning(kit);parasol(kit);
  yield;
  stand(kit);
  yield;
  counter(kit);
  yield;
  uniform(kit);
  visitor(kit,joint);
  yield;
  joint('head',0,1.412,-.073);
  head(kit);
  yield;
  for(const s of [-1,1]){
    const x=s*.174;
    joint(s<0?'left':'right',x,Y,Z);upper(kit,x);
    joint(s<0?'leftArm':'rightArm',x,Y-.3,Z);lower(kit,x,Y-.3);
  }
  joint('lever',spout,1.206,depth);
  tap(kit);
  joint('cup',spout,1.051,depth);
  tumbler(kit);
  joint('fingers',spout,1.051,depth);
  fingers(kit);
  joint('drink',spout,1.015,depth);
  kit.barrel(spout,depth,[[1.014,.028,0xe0a628],[1.016,.028]],12);
  joint('water',spout,1.158,depth);
  rod(kit,[spout,1.158,depth],[spout,1.018,depth],.007,0xe8b14a);
  yield;
  return skinned(T,kit,groups,null,'KP Nampho refreshments',new T.Vector3(1.42,1.273,0),3.61);
}

function pour(T,rig){
  const {cup,lever,left,leftArm,right,rightArm,head,water,drink,fingers}=rig.joints;
  const sip=receive(T,rig.joints);
  const apply=reach(T),grip=new T.Vector3();
  const still=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  let stopped=false;
  return (now,far)=>{
    const pause=!!(far||still?.matches);
    if(stopped&&pause)return;
    stopped=pause;
    const t=pause?0:now*.001%14.8;
    const ease=(a,b)=>{
      const v=max(0,min(1,(t-a)/(b-a)));
      return v*v*(3-2*v);
    };
    const open=ease(.6,.99)-ease(3.05,3.45);
    lever.rotation.x=-open*.423;
    const flow=ease(.777,1.06)-ease(3.11,3.439);
    water.scale.set(flow,flow,flow);
    const give=ease(3.65,5.35)-ease(11.628,13.328),lift=sin(give*PI);
    cup.position.set(spout+.427*give,1.051+.057*lift+.08*give,depth+.124*give-.039*lift);
    grip.set(-.082,.07,-.153).applyQuaternion(lever.quaternion).add(lever.position);
    apply(left,leftArm,grip,.3,.286,-.681,-1,-.15);
    const free=ease(5.422,5.911)-ease(11.442,11.624);
    fingers.position.copy(cup.position);
    fingers.position.x+=free*.119;
    fingers.position.z-=free*.174;
    grip.set(.079,-.002,-.03).add(fingers.position);
    apply(right,rightArm,grip,.3,.286,.865,-1,-.364);
    sip(ease,give);
    // The drink rises in the cup, staying level as the rim tips.
    const fill=ease(.984,3.25)-ease(7.64,8.791),a=cup.rotation.x;
    drink.position.copy(cup.position);
    const h=-.036+.058*fill;
    drink.position.y+=h*cos(a);
    drink.position.z+=h*sin(a);
    const r=(.989+.258*fill)*(.001+.999*min(1,fill*12));
    drink.scale.set(r,r,r/cos(a));
    water.scale.y*=1-.456*fill;
    const look=ease(3.17,4.753)-ease(10.71,12.495);
    head.rotation.set(.448-.369*look,-.362+.679*look,.019*sin(2*PI*t/14.8),'YXZ');
    rig.root.updateMatrixWorld(true);
  };
}

export function createScenery(options){
  // Face the median from the north pavement. The long walk past the
  // shop fronts and the gaps between the trees stay open.
  const scene=daytime(options,-26.15,9.57,-90,[
    [.637,1.362,.795,.53,1.747],[0,0,2.688,2.067,1.738],[3.248,.317,1.57,.666,.795],
    [3.26,-.171,.584,.576,2.34],[2.604,-.467,.461,.507,.809],
    [3.792,-.543,.485,.477,.62]
  ],model,pour);
  // Share the season of the trees on this block. The paving itself
  // sits 12 cm above the elevation used for the site's trees.
  const {lat,y}=options.sites[0];
  let last,day,closed=false;
  return {ready:scene.ready,dispose:scene.dispose,watch(read,hour,pos,now){
    const ms=Date.now(),d=Math.floor((ms+32400000)/86400000);
    if(last!==read||d!==day){
      closed=read?.(ms,lat,y)?.k==='bare';
      day=d;last=read;
    }
    scene.watch(hour,pos,now,closed);
  }};
}
