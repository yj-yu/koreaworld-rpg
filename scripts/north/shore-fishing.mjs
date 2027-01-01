// An original seated and standing pose for Wonsan's concrete pier.
// +Z faces the water. Coordinates in metres from the standing shoe sole.
// A shared jacket, face and reel keep both poses in one optional download.
import { writeFileSync } from 'node:fs';
import { deflateRawSync } from 'node:zlib';
import { pathToFileURL } from 'node:url';
import { portraitParts, packFigureRow } from './park-portrait.mjs';

const {sin,cos,PI}=Math, sides=[-1,1];
const cloth=1, shade=2, trim=3, trousers=4, hat=5, pocket=6, fold=7;
const dark=0x20232a, skin=0xd9a27f, rubber=0x292422, black=0x19191d;
const sand=0xd4c8a9, red=0xb23b28, redGrip=0x92251a, cane=0x4c3830;
const alloy=0xb9bab4, nickel=0x60646a, brass=0xb89e66, boot=0x372f2b;
const grip=[.013,1.066,.453], base=[.013,.972,.251];

function anglers(){
  const colors=[],joints=[];
  let joint=0;
  const {place,vertex,shape,rings,bead,stem,face,panel,shoes,data}=portraitParts(false,c=>{
    colors.push(c);joints.push(joint);
  });
  function stitch(points,r,c){
    for(let i=1;i<points.length;i++)stem(points[i-1],points[i],r,r,c,5);
  }
  place(0,0,0,0,1);
  // Sport jacket with a ribbed hem, a narrow standing collar, two side
  // pockets and a short back yoke. The figure leans over the rod.
  shape([[.891,.203,.146,0,.036],[.946,.201,.134,0,.036],
    [1.018,.177,.138,0,.046],[1.208,.213,.143,0,.059],
    [1.306,.217,.106,0,.055],[1.353,.13,.081,0,.046]],cloth,14);
  shape([[.879,.198,.146,0,.032],[.928,.205,.146,0,.036]],shade,14);
  shape([[1.293,.103,.119,0,.063],[1.356,.102,.11,0,.055],[1.39,.095,.1,0,.06]],shade,12);
  panel(trim,[-.075,1.353,.153],[0,1.227,.203],[.075,1.353,.153]);
  stitch([[0,.9,.181],[0,1.035,.188],[0,1.18,.203],[0,1.23,.202]],.005,trim);
  bead([0,1.228,.211],.009,.014,.004,alloy,6,3);
  panel(shade,[-.193,1.267,-.01],[0,1.273,-.089],[.193,1.267,-.01],
    [.136,1.305,-.038],[0,1.328,-.053],[-.136,1.305,-.038]);
  for(const s of sides){
    const p=(x,y,z)=>[x*s,y,z];
    panel(pocket,p(.102,1.071,.173),p(.161,1.101,.123),p(.156,.959,.116),p(.1,.946,.159));
    panel(fold,p(.102,1.071,.174),p(.161,1.101,.124),p(.167,1.08,.127),p(.1,1.047,.177));
    stitch([p(.067,1.343,.141),p(.11,1.315,.15),p(.044,1.243,.207)],.008,shade);
    const elbow=p(.217,s<0?1.021:1.057,s<0?.167:.206);
    const hand=s<0?[-.011,1.028,.375]:[.035,1.067,.458];
    const wrist=elbow.map((v,i)=>v*.18+hand[i]*.82);
    stem(p(.188,1.269,.07),elbow,.079,.067,cloth,9);
    bead(p(.193,1.273,.072),.079,.064,.082,cloth,8,4);
    bead(elbow,.071,.067,.065,shade,8,4);
    stem(elbow,wrist,.067,.045,cloth,9);
    const cuff=wrist.map((v,i)=>v*.81+elbow[i]*.19);
    stem(cuff,wrist,.052,.047,shade,8);
    stem(wrist,hand,.035,.032,skin);
    // Thumb crosses the near grip. Fingers curl below the pole.
    bead(hand,.044,.042,.058,skin,8,4);
    for(let k=0;k<3;k++){
      const [x,y,z]=hand,dz=(k-1)*.016;
      stem([x,y-.027+dz*.5,z+dz],[x-s*.04,y-.023+dz*.5,z+dz],.01,.008,skin,5);
    }
    stem([hand[0]+.011*s,hand[1]+.021,hand[2]-.028],
      [hand[0]-.024*s,hand[1]+.037,hand[2]+.017],.015,.01,skin,6);
  }
  function head(seated){
    joint=1;
    place(0,0,.069,0,1);
    face(false,false,seated,{skin:seated?skin:0xd29c7d,covered:seated,detail(){
      if(!seated)return;
      // Six crown panels, a stitched bill and two small eyelets. Suppress
      // the fringe under this cap so the hair never crosses the front.
      shape([[1.531,.106,.12,0,-.009],[1.573,.112,.126,0,-.009],
        [1.62,.108,.12,0,-.014],[1.66,.083,.084,0,-.018],[1.673,.028,.038,0,-.02]],hat,16);
      shape([[1.53,.11,.123,0,-.009],[1.55,.114,.125,0,-.009]],fold,16);
      bead([0,1.675,-.02],.015,.01,.016,fold,6,3);
      for(const s of sides){
        stitch([[0,1.675,-.02],[s*.059,1.658,.038],[s*.086,1.619,.053],
          [s*.093,1.546,.058]],.0025,fold);
        bead([s*.108,1.604,-.023],.004,.006,.006,fold,5,2);
      }
      rings(16,2,(j,t)=>vertex([.106*cos(t),1.567-.021*Math.abs(cos(t))-.009*j,.12+.078*sin(t)],j?hat:shade));
    }});
    joint=0;
    place(0,0,0,0,1);
  }
  // A red two-part grip, bail, spool, handle and four tapered sections.
  // The pole is supported on both sides of the reel. Its outer third
  // flexes independently from the short handle and ferrules.
  const rod=t=>[grip[0]+.047*t,grip[1]+1.955*t-.46*t*t-.242*t**6,grip[2]+4.12*t];
  stem(base,grip,.018,.015,redGrip,9);
  stem([.013,.967,.228],base,.022,.021,black,8);
  stem([.013,1.024,.388],[.013,.922,.426],.013,.016,alloy);
  stem([.013,.925,.38],[.013,.925,.465],.042,.047,nickel,11);
  stem([.013,.925,.464],[.013,.925,.513],.036,.033,brass,12);
  stem([.013,.925,.508],[.013,.925,.522],.041,.043,alloy,12);
  for(let j=0;j<9;j++){
    const pt=n=>[.013+.054*cos(n*PI/9),.925+.054*sin(n*PI/9),.44+.096*sin(n*PI/9)];
    stem(pt(j),pt(j+1),.003,.003,alloy,4);
  }
  stitch([[-.011,.927,.405],[-.061,.927,.403],[-.077,.868,.39]],.007,alloy);
  stem([-.077,.868,.39],[-.107,.868,.39],.012,.012,black);
  joint=2;
  for(let i=0;i<16;i++){
    if(i===10)joint=3;
    const t=i/16,r=.015-.009*t;
    stem(rod(t),rod(t+.0625),r,r-.00056,i<2?red:cane,6);
    if(i%4===0||i===15){
      const a=i===15?.989:t+.048;
      stem(rod(a-.005),rod(a),r+.003,r+.004,i%8===4?red:alloy,7);
      const [x,y,z]=rod(a);
      const p=t=>[x+.014*cos(t),y-.025+.014*sin(t),z];
      for(let j=0;j<6;j++)stem(p(j*PI/3),p((j+1)*PI/3),.0025,.0025,nickel,3);
    }
  }
  // One end of the hairline follows the last rod joint, the other follows
  // the floating cork. No rigid line is rotated through the water.
  const tip=rod(1),cork=[tip[0],0,5.4];
  rings(4,2,(j,t)=>{
    joint=j?4:3;
    const [x,y,z]=j?cork:tip;
    vertex([x+.003*cos(t),y+(j?.146:0),z+.003*sin(t)],nickel);
  });
  shape([[-.096,.009,.009,cork[0],cork[2]],[-.016,.035,.035,cork[0],cork[2]],
    [.039,.029,.029,cork[0],cork[2]],[.081,.009,.009,cork[0],cork[2]]],sand,8);
  stem([cork[0],.048,cork[2]],[cork[0],.146,cork[2]],.015,.009,0xe54016,7);
  joint=0;
  function pail(y){
    const x=-.563,z=-.108,blue=y?0x446b7a:0x875546;
    place(x,y,z,0,1);
    shape([[0,.109,.109],[.022,.112,.112],[.263,.137,.137],[.271,.127,.127],
      [.222,.12,.12],[.215,.118,.118,0,0,0x243339]],blue,14);
    shape([[.244,.14,.14],[.262,.14,.14],[.268,.129,.129],
      [.247,.129,.129,0,0,blue]],y?0x79969a:0xbf8e6f,14);
    shape([[.25,.126,.126],[.255,.126,.126]],0x344550,14);
    const bail=t=>[.142*cos(t),.215+.137*sin(t),0];
    for(let i=0;i<10;i++)stem(bail(i*PI/10),bail((i+1)*PI/10),.004,.004,nickel,4);
    stem([-.043,.351,0],[.043,.351,0],.011,.011,dark,6);
    place(0,0,0,0,1);
  }
  const common=data.tri.length;
  head(true);
  pail(.785);
  for(const s of sides){
    const x=s*.114,z=s*.028;
    const knee=[x*1.22,.88,.404+z];
    // Thigh and shin meet above the drop. The heel clears the sea wall.
    stem([x,.889,.029],knee,.102,.09,trousers,10);
    bead(knee,.089,.091,.093,trousers,8,4);
    stem(knee,[x*1.31,.459,.442+z],.087,.071,trousers,9);
    stem([x*1.31,.459,.442+z],[x*1.31,.426,.442+z],.06,.057,dark);
    bead([x*1.31,.406,.492+z],.064,.055,.134,boot,9,4);
    bead([x*1.31,.371,.494+z],.065,.016,.136,rubber,9,3);
  }
  const seated=data.tri.length-common;
  head(false);
  pail(0);
  shoes(boot);
  for(const s of sides){
    const x=s*.105;
    shape([[.063,.078,.078,x,.024*s],[.183,.074,.084,x,.022*s],
      [.418,.078,.09,x,.032*s],[.49,.082,.093,x,.042*s],
      [.689,.088,.1,x,.02],[.936,.101,.099,x*.91,.031]],trousers,10);
  }
  return {...data,colors,joints,common,seated};
}

export function bakeAnglers(){
  const {pos,tri,colors,joints,common,seated}=anglers(),n=joints.length;
  const palette=[0,1,2,3,4,5,6,7,...new Set(colors.filter(x=>x>7))];
  if(palette.length>64 || tri.length>65535 || n>65535 || n*3!==pos.length ||
    !pos.every(v=>Number.isFinite(v)&&Math.abs(v)<8))throw Error('Invalid pier character');
  const out=Buffer.alloc(16+palette.length*4+2*tri.length+8*n);
  let at=out.write('KPF2');
  for(const q of [n,tri.length,common,seated,palette.length,0])at=out.writeUInt16LE(q,at);
  for(const c of palette)at=out.writeUInt32LE(c,at);
  for(const i of tri)at=out.writeUInt16LE(i,at);
  for(const v of pos)at=out.writeInt16LE(Math.round(1000*v),at);
  for(const c of colors)at=out.writeUInt8(palette.indexOf(c),at);
  for(const joint of joints)at=out.writeUInt8(joint,at);
  packFigureRow(out,16+palette.length*4,n,tri.length);
  return deflateRawSync(out,{level:9});
}
if(process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url){
  const buf=bakeAnglers();
  writeFileSync(new URL('../../public/north/shore-fishing.bin',import.meta.url),buf);
  console.log('Wonsan anglers',buf.length,'bytes');
}
