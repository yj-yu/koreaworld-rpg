// Nampho station forecourt. The mechanics in photos of Nampho and
// Kangdong have bicycles propped up on the ground, with one wheel
// free and hand tools within reach. The position on the square is an estimate.
import {daytime,cloth} from './north-nampho-day.js';
import {workshop} from './north-display-kit.js';
import {skinned,reach,features,heels} from './north-pedestrian.js';
import {rings} from './north-arm-poses.js';
import {rod} from './north-moorings.js';
import {invert,hubX,hubY} from './north-nampho-wheel.js';

const {PI,cos,sin,max,min}=Math,tau=PI*2;
const iron=0x424949,rubber=0x2b2826,chrome=0xb4b6ac,brass=0xba893b;
const board=0x976946,edge=0x663c27,lath=0xc39761,red=0x9d402a;
const coat=0x58483c,leaf=0x776257,deep=0x483832,cuff=0x8b7e75;
const trousers=0x313a45,denim=0x424f5a,palm=0xb07555,skin=0xc08b63,hair=0x302c28;
const X=.602,Y=.824,Z=-.469;

// A wooden box, a tin of patches, a short pump and a cotton sack.
function tools(kit){
  const {box,barrel}=kit;
  box(-.117,.044,0,.23,.088,.21,board);
  box(-.102,.095,0,.26,.014,.23,lath);
  box(X,.119,-.673,.32,.232,.28,edge);
  for(const s of [-1,1]){
    box(X+s*.088,.24,-.673,.172,.025,.313,board);
    box(X,.204,-.673+s*.144,.36,.036,.021,lath);
    for(const j of [-1,1])box(X+j*.152,.122,-.673+s*.125,.036,.215,.058,board);
  }
  // Low metal tray. Offset wrenches keep the jaws visible.
  box(-.046,.016,-.534,.53,.032,.36,iron);
  for(const sign of [-1,1]){
    box(-.046,.047,-.534+sign*.179,.54,.071,.017,rubber);
    box(-.046+sign*.26,.047,-.534,.017,.071,.367,iron);
  }
  for(let i=0;i<3;i++){
    const x=-.27+i*.074,z=-.65+i*.012;
    box(x,.051,z+.091,.019,.022,.188,i===2?brass:chrome);
    for(const s of [-1,1]){
      box(x,.053,z+.09+s*.086,.045,.02,.019,chrome);
      for(const j of [-1,1])box(x+j*.017,.052,z+.09+s*.099,.011,.023,.024,chrome);
    }
  }
  // The valve key and three washers sit between the spanners and tin.
  rod(kit,[-.064,.047,-.649],[-.049,.047,-.504],.008,chrome);
  rod(kit,[-.079,.047,-.649],[-.047,.047,-.649],.006,iron);
  for(let i=0;i<3;i++){
    const x=.01+.046*i,z=-.407-.014*(i%2);
    barrel(x,z,[[.032,.017,chrome],[.04,.017,rubber],[.042,.008]],8);
  }
  barrel(.088,-.56,[[.029,.07,red],[.084,.069,chrome],[.098,.073,red],[.11,.068]],14);
  box(.088,.111,-.56,.066,.002,.044,0xe7d4a1);
  box(.088,.113,-.56,.042,.002,.009,red);
  const px=-.423,pz=-.425;
  box(px,.015,pz,.207,.03,.085,iron);
  barrel(px,pz,[[.014,.025,rubber],[.068,.028,brass],[.077,.022,0x2b695f],
    [.404,.022,brass],[.427,.024,iron],[.43,.009,chrome],[.51,.009]],9);
  rod(kit,[px-.094,.51,pz],[px+.094,.51,pz],.017,board);
  // Curl the hose on the paving between the foot of the pump and the pedal.
  let prev=[px,.061,pz];
  for(let j=0;j<=19;j++){
    const a=5.09*j/19;
    const v=[px-.026+.116*sin(a),.0105+.039*max(0,1-j/6)**2,pz+.195-.102*cos(a)];
    rod(kit,prev,v,.006,j===19?brass:rubber);
    prev=v;
  }
  rod(kit,prev,[prev[0],.012,prev[2]-.038],.01,brass);
  const x=-.784,z=-.396,linen=0xb9a889;
  rings(kit,[[x,.001,z,.187,.152],[x-.014,.099,z,.204,.171,linen],
    [x+.004,.231,z,.153,.11,0xddd0b3],[x+.047,.294,z,.091,.067,linen],
    [x+.039,.34,z,.041,.035,0xd5c4a1],[x+.039,.361,z,.046,.036,board],
    [x+.016,.398,z,.085,.047,0xd9cbb2]],11);
  rod(kit,[x+.042,.35,z],[x+.135,.24,z-.023],.006,edge);
  rod(kit,[x+.039,.352,z],[x+.102,.219,z+.082],.007,edge);
}

// The knees flank the fork. Shoes and seat stay planted during both
// the turn of the spanner and the test of the tyre.
function tailor(kit){
  const {box,place,face}=kit;
  for(const sign of [-1,1]){
    const x=X+sign*.231;
    place(x,0,-.334,90-18*sign);
    heels(kit,[0,0,0]);
    for(let j=0;j<3;j++){
      const a=.034+j*.017,h=.109-.006*j;
      rod(kit,[a,h,-.033],[a-.005,h+.002,.033],.002,0x8d877a);
    }
    place(0,0,0,0);
    rings(kit,[[x,.079,-.346,.069,.074],[x,.112,-.337,.071,.079,trousers],
      [x,.123,-.337,.073,.081,denim],[x,.138,-.336,.076,.081,trousers],
      [x,.146,-.336,.067,.067,denim],[x,.249,-.331,.073,.071,trousers],
      [x,.392,-.319,.081,.093,denim],[x,.492,-.31,.089,.096,trousers],
      [x,.536,-.298,.071,.079,denim],[x,.555,-.301,.044,.051,trousers]],9);
    // Draw the thigh along its own axis. The hip crosses the lower
    // edge of the coat only within the belt.
    const pt=(k,i)=>{
      const a=tau*i/10,t=cos(a),v=sin(a),r=k===0 ? .106:.093;
      return [X+sign*(.094+k*.137)+r*t,.338+k*.131+r*v,-.667+k*.366-.031*v];
    };
    for(let i=0;i<10;i++)cloth(kit,pt(0,i),pt(0,i+1),pt(1,i+1),pt(1,i),i<5?denim:trousers);
  }
  rings(kit,[[X,.246,-.673,.128,.089],[X,.329,-.667,.183,.142,trousers],
    [X,.414,-.634,.166,.123,denim],[X,.451,-.596,.16,.11,trousers]],11);
  rings(kit,[[X,.374,-.63,.169,.132],[X,.398,-.624,.175,.138,deep],
    [X,.484,-.596,.161,.132,coat],[X,.532,-.573,.174,.134,deep],
    [X,.706,-.513,.209,.145,coat],[X,.799,-.475,.209,.142,coat],
    [X,.852,-.455,.178,.115,leaf],[X,.884,-.449,.072,.078,deep]],14);
  rings(kit,[[X,.852,-.457,.067,.057],[X,.952,-.405,.066,.059,palm]],10);
  face([X,.712,-.362],[X+.072,.858,-.353],[X-.071,.858,-.353],null,0xaaa89d);
  for(const s of [-1,1]){
    const a=[X+s*.057,.887,-.413],b=[X+s*.138,.836,-.376],d=[X+s*.054,.777,-.334];
    cloth(kit,a,b,d,[X,.76,-.343],leaf);
    cloth(kit,[X+s*.039,.711,-.363],[X+s*.13,.711,-.389],
      [X+s*.13,.74,-.377],[X+s*.039,.74,-.35],deep);
  }
  rod(kit,[X,.422,-.484],[X,.712,-.361],.008,deep);
  // The cloth folds towards the inside of each bent knee.
  for(const s of [-1,1]){
    const x=X+s*.233;
    rod(kit,[x-.051,.402,-.25],[x+.032,.43,-.238],.007,trousers);
    rod(kit,[x-.048,.371,-.261],[x+.033,.385,-.24],.005,denim);
  }
  for(let j=0;j<4;j++)box(X,.462+.074*j,-.462+.031*j,.017,.016,.009,0x99947b);
}

function cap(kit){
  // The worker looks along +Z. The shared face is drawn facing +X.
  kit.place(X,-.525,-.398,90);
  features(kit,0,hair,skin,palm);
  const felt=0x333438,seam=0x494a50,rim=0x242328;
  rings(kit,[[-.056,1.486,0,.05,.068],[-.042,1.524,0,.079,.082,hair],
    [-.031,1.564,0,.095,.091,hair],[-.019,1.571,0,.113,.093,rim],
    [-.011,1.589,0,.12,.096,rim],[-.004,1.598,0,.126,.11,seam],
    [.006,1.624,0,.128,.112,felt],[-.009,1.654,0,.106,.095,felt],
    [-.022,1.669,0,.068,.066,seam],[-.026,1.677,0,.008,.008,felt]],16);
  rod(kit,[-.026,1.676,0],[-.026,1.682,0],.009,rim);
  for(let j=0;j<11;j++){
    const f=(i,k)=>{
      const a=PI*(i/11-.5);
      return [.045+(.033+k*.091)*cos(a),1.584-.019*k-.012*sin(a)**2,.089*sin(a)];
    };
    cloth(kit,f(j,0),f(j,1),f(j+1,1),f(j+1,0),felt);
    rod(kit,f(j,1),f(j+1,1),.0035,rim);
  }
  kit.place(0,0,0,0);
}

function sleeve(kit,x,y,z){
  rings(kit,[[x,y-.322,z,.043,.05],[x,y-.285,z,.06,.063,deep],
    [x,y-.24,z,.059,.066,coat],[x,y-.215,z,.072,.074,deep],
    [x,y-.107,z,.079,.089,coat],[x,y-.013,z,.084,.091,coat],
    [x,y+.033,z,.07,.071,leaf],[x,y+.065,z,.022,.028,coat]],9);
}

function forearm(kit,x,y,z){
  rings(kit,[[x,y-.277,z,.028,.028],[x,y-.233,z,.032,.033,palm],
    [x,y-.131,z,.047,.048,skin],[x,y-.119,z,.065,.061,cuff],
    [x,y-.082,z,.069,.066,cuff],[x,y-.064,z,.066,.064,leaf],
    [x,y-.033,z,.061,.065,deep],[x,y+.018,z,.058,.057,coat],
    [x,y+.047,z,.033,.031,deep]],9);
}

// The palm lies beyond the rubber and the fingers curl over the top.
function sweep(kit){
  const x=hubX+.352,y=hubY;
  rings(kit,[[x+.011,y-.055,-.052,.026,.04],[x,y-.025,-.049,.029,.058,palm],
    [x+.004,y+.036,-.048,.03,.065,skin],[x,y+.047,-.041,.022,.052,skin]],8);
  for(let i=0;i<4;i++){
    const h=y-.034+i*.021,b=[x+.008,h,.026];
    rod(kit,[x+.013,h,-.031],b,.01,i===2?palm:skin);
    rod(kit,b,[x-.014,h-.003,.035],.009,palm);
  }
  rod(kit,[x,y-.037,-.083],[x-.019,y-.075,-.055],.016,skin);
}

function spanner(kit){
  const x=hubX,y=hubY;
  rod(kit,[x-.207,y,-.083],[x-.019,y,-.083],.011,chrome);
  for(const s of [-1,1]){
    const p=[x-.012,y+s*.02,-.083];
    rod(kit,[x-.028,y,-.083],p,.008,chrome);
    rod(kit,p,[x+.018,y+s*.022,-.083],.008,chrome);
  }
  rings(kit,[[x-.161,y-.034,-.097,.032,.022],[x-.161,y-.022,-.112,.055,.036,palm],
    [x-.167,y+.027,-.106,.054,.035,skin],[x-.163,y+.044,-.105,.034,.026,skin]],8);
  for(let j=0;j<4;j++){
    const u=x-.193+.022*j;
    rod(kit,[u,y-.012,-.123],[u,y-.031,-.073],.011,skin);
    rod(kit,[u,y-.03,-.073],[u,y+.004,-.061],.01,palm);
  }
}

// Constant torque under the palm, then friction. The wheel stops
// after one full turn, with the same spoke beside the valve.
function movement(T,rig){
  const {wheel,cap,wipe,turn,left,foreLeft,right,foreRight}=rig.joints;
  const move=reach(T),hand=new T.Vector3();
  const push=.676,glide=2.865,w=2*tau/(push+glide);
  const rest=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  let held=false;
  return (now,far)=>{
    const pause=!!(far||rest?.matches);
    if(held&&pause)return;
    held=pause;
    const t=pause?1.29:now*.001%6.34;
    const driven=min(push,max(0,t-1.58));
    const spun=min(glide,max(0,t-1.58-push));
    const roll=.5*w*driven*driven/push;
    wheel.rotation.z=roll+w*spun*(1-.5*spun/glide);
    const loosen=sin(PI*min(1,t/1.447))**2;
    turn.rotation.z=.284*loosen;
    hand.set(-.173,-.004,-.054).applyQuaternion(turn.quaternion).add(turn.position);
    move(left,foreLeft,hand,.302,.274,-.5,-1,-.33);

    // Retract before returning. The fingertips clear the revolving spokes.
    const f=min(1,spun/1.135);
    const travel=min(1,max(0,(f-.089)/.711));
    const back=travel*travel*(3-2*travel),lift=sin(PI*f);
    wipe.rotation.z=-.092+roll*(1-back);
    wipe.position.z=-.164*lift;
    wipe.position.x=hubX+.072*lift*cos(wipe.rotation.z);
    wipe.position.y=hubY+.014*lift*sin(wipe.rotation.z);
    hand.set(.368,.001,-.078).applyQuaternion(wipe.quaternion).add(wipe.position);
    move(right,foreRight,hand,.302,.274,.68,-1,-.364);
    cap.rotation.set(.311-.218*sin(PI*min(1,max(0,(t-1.58)/2.688))),
      .114-.286*loosen+.055*cos(wheel.rotation.z),-.071+.038*loosen,'YXZ');
    rig.root.updateMatrixWorld(true);
  };
}

function* mechanic(T){
  const kit=workshop(T);
  const frame=invert(T,kit);
  try{
    yield;
    const groups=[['fixed',[0,0,0],0]];
    const joint=(name,x,y,z)=>groups.push([name,[x,y,z],frame.count]);
    tools(kit);
    yield;
    tailor(kit);
    yield;
    joint('cap',X,.925,-.398);
    cap(kit);
    for(const s of [-1,1]){
      const x=X+s*.194;
      joint(s<0?'left':'right',x,Y,Z);
      sleeve(kit,x,Y,Z);
      joint(s<0?'foreLeft':'foreRight',x,Y-.302,Z);
      forearm(kit,x,Y-.302,Z);
    }
    joint('turn',hubX,hubY,-.083);
    spanner(kit);
    joint('wipe',hubX,hubY,0);
    sweep(kit);
    yield;
    joint('wheel',hubX,hubY,0);
    const rig=skinned(T,frame,groups,null,'KP Nampho bicycle repair',
      new T.Vector3(.132,.594,-.212),1.43);
    frame.spokes(rig.mesh.geometry.attributes.skinIndex,groups.length-1);
    return rig;
  }finally{frame.dispose();}
}

export function createScenery(options){
  // The north end of the forecourt. Leave both sides of the existing
  // pedestrian path at 16.12 clear, including its outer 62 cm.
  return daytime(options,-37.37,18.41,0,[
    [.033,-.012,1.886,.659,1.149],
    [.602,-.575,.667,.632,1.221],
    [-.53,-.507,.936,.407,.519]
  ],mechanic,movement);
}
