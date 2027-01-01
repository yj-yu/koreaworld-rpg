// The same person receives and returns one enamel cup. +Z is towards
// the road, so the customer looks along -Z at the counter.
import {features,heels,reach} from './north-pedestrian.js';
import {cloth} from './north-nampho-day.js';
import {rod} from './north-moorings.js';
import {rings,arm} from './north-arm-poses.js';

const shirt=0xc1b292,fold=0xa79779,cream=0xd5c6a7,coal=0x332f30;
const trousers=0x343a42,grey=0x484d58,palm=0xaa6949,skin=0xc1885d;
const hair=0x272323,peak=0x394049,front=0x535963;
const X=.337,Y=1.355,Z=1.139;
const neck=[.493,1.431,1.091],chin=[0,.061,-.09];

export function visitor(kit,joint){
  const {place,box}=kit;
  // The front shoe stops on the paving just short of the canvas.
  for(const s of [-1,1]){
    const x=.597+s*.148,z=1.421+s*.095;
    place(x,0,z,-96+s*9);
    heels(kit,[0,0,0]);
    place(0,0,0,0);
    rings(kit,[[x,.093,z,.079,.081],[x,.136,z,.088,.091,grey],
      [x,.156,z,.08,.087,trousers],[x,.181,z,.084,.081,grey],
      [x-.008,.433,z-.05,.091,.084,trousers],[x-.011,.497,z-.072,.091,.085,grey],
      [x-.014,.516,z-.052,.088,.082,trousers],[x-.037,.734,1.35+s*.059,.105,.104,trousers],
      [.584+s*.101,.833,1.348+s*.032,.116,.134,grey],
      [.586+s*.089,.924,1.329+s*.021,.115,.118,grey]],10);
  }
  rings(kit,[[.584,.786,1.339,.158,.113],[.582,.852,1.341,.207,.152,trousers],[.579,.911,1.321,.199,.146,trousers],
    [.577,.95,1.308,.193,.129,grey],[.575,.984,1.291,.18,.138,coal],
    [.573,1.006,1.289,.185,.139,fold],[.562,1.052,1.265,.194,.142,shirt],
    [.556,1.113,1.237,.181,.146,fold],[.548,1.229,1.201,.202,.156,shirt],
    [.532,1.312,1.168,.236,.158,shirt],[.526,1.379,1.145,.213,.148,cream],
    [.51,1.417,1.128,.083,.079,fold]],16);
  for(let i=0;i<4;i++)box(.52+.01*i,1.342-.071*i,.992+.03*i,.011,.014,.008,cream);
  for(const s of [-1,1]){
    cloth(kit,[.507,1.326,.988],[.487+s*.086,1.426,1.091],[.491+s*.161,1.374,1.034],
      [.485+s*.072,1.302,.994],cream);
  }
  rings(kit,[[.505,1.36,1.134,.077,.079],[.495,1.421,1.097,.078,.076,fold],
    [.49,1.48,1.071,.064,.061,palm]],9);

  // The spare hand holds the two handles of a cloth bag.
  arm(kit,[.721,1.336,1.192],[.861,.751,1.299],1,fold,skin);
  for(const s of [-1,1]){
    for(const j of [-1,1])rod(kit,[.869+s*.092,.52,1.29+j*.09],[.867,.734,1.306],.009,coal);
  }
  rings(kit,[[.869,.188,1.326,.074,.119],[.864,.221,1.326,.113,.174,0x734934],
    [.872,.343,1.318,.122,.161,0x97664a],[.876,.475,1.307,.111,.15,0xa97653],
    [.869,.528,1.302,.094,.137,0x7c513b]],11);
  box(.988,.359,1.311,.017,.147,.194,0x7c513b);
  box(.999,.421,1.311,.017,.038,.193,0x633f34);

  joint('visitor',...neck);
  place(neck[0],.035,neck[2],-90);
  features(kit,0,hair,skin,palm);
  rings(kit,[[-.046,1.489,0,.06,.073],[-.027,1.538,0,.081,.086,hair],
    [-.017,1.568,0,.097,.092,hair],[-.019,1.585,0,.127,.107,coal],
    [-.016,1.625,0,.125,.11,peak],[-.032,1.674,0,.101,.088,front],
    [-.047,1.693,0,.031,.029,peak]],16);
  for(let j=0;j<14;j++){
    const p=(n,r)=>{
      const a=Math.PI*(n/14-.5);
      return [.052+(.035+r*.108)*Math.cos(a),1.584-.024*r-.014*Math.sin(a)**2,.098*Math.sin(a)];
    };
    cloth(kit,p(j,0),p(j,1),p(j+1,1),p(j+1,0),peak);
    rod(kit,p(j,1),p(j+1,1),.0028,coal);
  }
  place(0,0,0,0);
  joint('shoulder',X,Y,Z);
  rings(kit,[[X,Y-.345,Z,.034,.035],[X,Y-.321,Z,.047,.052,palm],
    [X,Y-.252,Z,.052,.052,skin],[X,Y-.237,Z,.072,.069,fold],
    [X,Y-.199,Z,.079,.074,cream],[X,Y-.182,Z,.076,.074,fold],
    [X,Y-.027,Z,.093,.091,shirt],[X,Y+.023,Z,.082,.086,cream],
    [X,Y+.053,Z,.039,.046,shirt]],9);
  joint('elbow',X,Y-.327,Z);
  rings(kit,[[X,Y-.65,Z,.031,.029],[X,Y-.59,Z,.033,.031,skin],
    [X,Y-.429,Z,.051,.054,skin],[X,Y-.337,Z,.054,.051,palm],[X,Y-.299,Z,.041,.042,skin]],9);

  joint('hold',.251,1.131,.467);
  place(.251,1.131,.467,0);
  rings(kit,[[-.013,-.042,.075,.023,.021],[-.027,-.026,.072,.044,.024,palm],
    [-.022,.022,.071,.049,.026,skin],[-.019,.035,.063,.041,.019,skin]],8);
  for(let j=0;j<4;j++){
    const y=-.028+j*.015;
    rod(kit,[-.043,y,.067],[-.06,y,.027],.009,skin);
    rod(kit,[-.06,y,.027],[-.053,y,-.007],.008,palm);
  }
  rod(kit,[.008,.021,.066],[.039,.005,.044],.012,skin);
  place(0,0,0,0);
}

// Keep the near lip of the tilted cup at the mouth during the sip.
export function receive(T,joints){
  const {visitor,shoulder,elbow,hold,cup}=joints,move=reach(T);
  const grip=new T.Vector3(),tip=new T.Vector3(),rim=new T.Vector3();
  const passing=new T.Vector3(.251,1.131,.467);
  return (ease,offer)=>{
    const grasp=ease(4.256,5.322)-ease(11.654,12.58);
    const sip=ease(5.96,7.57)-ease(9.631,11.439);
    const tilt=ease(7.58,8.832)-ease(8.958,9.626);
    visitor.rotation.set(-.213-.104*offer+.349*tilt,.275*(1-sip),.047*sip,'YXZ');
    cup.rotation.x=tilt*1.029;
    tip.fromArray(chin).applyQuaternion(visitor.quaternion).add(visitor.position);
    rim.set(0,.05,.044).applyQuaternion(cup.quaternion);
    cup.position.lerp(tip.sub(rim),sip);
    hold.position.set(.147,1.004,.749).lerp(sip>0?cup.position:passing,grasp);
    hold.quaternion.copy(cup.quaternion);
    grip.set(-.035,.001,.091).applyQuaternion(hold.quaternion).add(hold.position);
    move(shoulder,elbow,grip,.327,.318,-1,-.542,.091);
  };
}
