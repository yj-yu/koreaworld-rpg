// A period streetscape study by Okryu Restaurant. Geometry in metres,
// looking along +Z. The wearer's right is on the viewer's left.
import { writeFileSync } from 'node:fs';
import { deflateRawSync } from 'node:zlib';
import { pathToFileURL } from 'node:url';
import { portraitParts, packFigureRow } from './park-portrait.mjs';

const ink=0x20222a,shade=0x293a51,slacks=0x2a3650,crease=0x394965,belt=0x362b2b;
const white=0xf6f4ef,glove=0xebe8e6,gold=0xe3b145,red=0xc02b36,wand=0xf84926;
const both=[-1,1];
// Reserve the first three entries for wool, hat and contrasting seams.
const fabric=1,peak=2,fold=3;
export function officer(){
  const paint=[],joints=[];
  let joint=0;
  const {place,shape,stem,bead,panel,face,shoes,data}=portraitParts(false,c=>{
    paint.push(c);
    joints.push(joint);
  });
  place(0,0,0,0,1);
  function piping(points,r,c){
    for(let i=1;i<points.length;i++)stem(points[i-1],points[i],r,r,c,6);
  }
  shoes(ink);
  for(const s of both) {
    const x=s*.105,z=s*.024;
    shape([[.056,.085,.079,x,z],[.132,.087,.089,x,z],[.399,.077,.084,x,z],
      [.492,.084,.09,x,z+.014],[.69,.09,.095,x,z],[.92,.093,.099,x*.87,.002]],slacks,10);
    piping([[x,.082,z+.079],[x,.456,z+.099],[x,.76,z+.102]],.003,crease);
    piping([[s*.185,.122,z],[s*.179,.422,z],[s*.188,.79,z]],.004,shade);
  }
  shape([[.847,.201,.131],[.963,.186,.127],[1.037,.163,.117],
    [1.121,.173,.122],[1.248,.213,.136],[1.345,.224,.105],[1.388,.107,.069]],fabric,16);
  shape([[1.021,.172,.123],[1.072,.174,.128]],belt,18);
  panel(gold,[-.033,1.018,.13],[.033,1.018,.13],[.033,1.074,.13],[-.033,1.074,.13]);
  panel(belt,[-.026,1.025,.132],[.026,1.025,.132],[.026,1.067,.132],[-.026,1.067,.132]);
  panel(white,[-.081,1.38,.095],[0,1.18,.146],[.081,1.38,.095]);
  for(const s of both) {
    // Two notched lapels with a shirt point, pocket flaps and gilt tabs.
    const p=(x,y,z)=>[s*x,y,z];
    panel(fabric,p(.107,1.364,.089),p(.088,1.304,.141),p(.112,1.297,.138),
      p(.002,1.163,.143),p(.072,1.388,.098));
    piping([p(.076,1.382,.105),p(.088,1.304,.143),p(.112,1.298,.14),p(.003,1.166,.146)],.0035,fold);
    panel(white,p(0,1.356,.114),p(.047,1.316,.132),p(.063,1.39,.098));
    panel(fold,p(.065,1.196,.138),p(.162,1.196,.103),p(.155,1.168,.101),p(.103,1.156,.127),p(.065,1.167,.137));
    bead(p(.105,1.176,.128),.006,.006,.005,gold,5,3);
    panel(gold,p(.104,1.385,-.039),p(.241,1.38,-.032),p(.241,1.38,.052),p(.104,1.385,.05));
    stem(p(.114,1.382,.053),p(.236,1.378,.054),.008,.008,gold,5);
    for(const x of [.147,.172,.197])bead(p(x,1.389,.013),.007,.003,.007,white,5,3);
  }
  panel(slacks,[-.019,1.353,.116],[.019,1.353,.116],[.011,1.313,.135],
    [.022,1.232,.149],[0,1.192,.148],[-.022,1.232,.149]);
  for(const y of [1.123,1.092,.954])bead([0,y,.135],.009,.009,.006,gold,6,3);
  piping([[0,.853,.132],[0,.962,.129],[0,1.011,.125]],.003,fold);
  // The thin belt crosses the shoulder and returns down the back.
  const strap=[[-.153,1.375,.052],[-.111,1.285,.137],[-.055,1.2,.149],
    [.054,1.106,.124],[.117,1.057,.096],[.164,1.056,.035],[.16,1.054,-.061],
    [.085,1.122,-.121],[-.031,1.235,-.145],[-.135,1.324,-.096],
    [-.151,1.372,-.056],[-.153,1.375,.052]];
  piping(strap,.013,belt);
  stem([-.083,1.243,.145],[-.074,1.225,.148],.015,.015,gold,6);
  panel(red,[.101,1.228,.13],[.139,1.228,.115],[.139,1.246,.114],[.101,1.246,.129]);

  function palm(x,z,closed){
    bead([x,.741,z],.043,.061,.041,glove,8,4);
    bead([x+.026,.75,z+.027],.02,.029,.02,glove,7,3);
    if(closed)for(let i=0;i<4;i++)bead([x+.017,.77-i*.019,z+.029],.023,.012,.013,white,6,3);
    else for(let i=0;i<4;i++)stem([x,.721,z-.025+i*.016],[x,.664+.009*Math.abs(i-1),z-.022+i*.016],.011,.008,glove,5);
  }
  for(const s of [1,-1]){
    const x=s*.222,z=.012;
    joint=s===-1?2:0;
    bead([x,1.31,z],.066,.069,.077,fabric,9,5);
    stem([x,1.317,z],[x,1.032,z],.067,.056,fabric,10);
    bead([x,1.038,z],.057,.058,.059,fabric,8,4);
    if(s===1){
      stem([x,1.121,z],[x,1.221,z],.063,.067,slacks,12);
      stem([x,1.139,z],[x,1.202,z],.065,.068,red,12);
      for(const y of [1.136,1.207])stem([x,y-.005,z],[x,y+.005,z],.067,.067,white,12);
    }
    if(s===-1)joint=3;
    stem([x,1.038,z],[x,.789,z],.055,.047,fabric,10);
    stem([x,.813,z],[x,.822,z],.049,.05,fold,10);
    stem([x,.786,z],[x,.806,z],.05,.049,white,10);
    palm(x,z,s===-1);
    if(s===-1){
      // One rigid wand from the wrist through a black grip to a bright tip.
      stem([x,.771,z],[x,.614,z],.018,.021,ink,8);
      stem([x,.617,z],[x,.271,z],.021,.019,wand,10);
      stem([x,.27,z],[x,.287,z],.02,.02,red,10);
      bead([x,.266,z],.019,.011,.019,wand,7,3);
    }
  }
  joint=1;
  face(false,false,false,{detail(){
    // The cap, visor, smoked lenses and arms of the glasses all turn with
    // the face. Use a plain disk in place of any official insignia.
    shape([[1.542,.102,.12,0,-.006],[1.591,.114,.122,0,.001]],ink,16);
    shape([[1.583,.115,.125],[1.62,.143,.146,0,.009],
      [1.672,.151,.152,0,.012],[1.698,.112,.122,0,.011]],peak,18);
    bead([0,1.542,.119],.107,.011,.068,ink,14,4);
    bead([0,1.58,.128],.024,.023,.008,gold,9,4);
    stem([-.076,1.514,.107],[.076,1.514,.107],.006,.006,ink,6);
    for(const s of both){
      bead([s*.042,1.503,.108],.038,.026,.01,ink,9,4);
      stem([s*.071,1.523,.104],[s*.092,1.509,.006],.004,.003,ink,6);
      stem([s*.022,1.514,.119],[s*.038,1.519,.119],.002,.002,shade,4);
    }
  }});
  const common=data.tri.length;
  joint=0;
  // Trim and long overcoat skirt occupy only the winter draw range.
  shape([[.642,.218,.169],[.918,.212,.154],[1.018,.173,.127]],fabric,16);
  const tan=0xc8ac83;
  for(let i=0;i<=13;i++){
    const a=-2.53+i*5.06/13;
    const x=.138*Math.sin(a),z=-.112*Math.cos(a);
    bead([x,1.396-.047*Math.abs(a)/2.53,z],.058,.065,.064,i%2?tan:0xb99c76,7,4);
  }
  for(const s of both){
    joint=s===-1?3:0;
    stem([s*.222,.795,.012],[s*.222,.84,.012],.061,.061,tan,9);
  }
  return {...data,common,paint,joints};
}

export function bakeSignal(){
  const {pos,tri,common,paint,joints}=officer(),n=paint.length;
  const palette=[0,1,2,3,...new Set(paint.filter(x=>x>3))];
  if(pos.length!==3*n || !n || n>65535 || tri.length>65535 || palette.length>64 ||
    !pos.every(v=>Number.isFinite(v)&&Math.abs(v)<3))throw Error('Bad signal figure');
  const out=Buffer.alloc(12+4*palette.length+2*tri.length+n*7);
  let at=out.write('KPT2');
  for(const k of [n,tri.length,common,palette.length])at=out.writeUInt16LE(k,at);
  for(const c of palette)at=out.writeUInt32LE(c,at);
  for(const id of tri)at=out.writeUInt16LE(id,at);
  for(const v of pos)at=out.writeInt16LE(Math.round(v*1000),at);
  for(let i=0;i<n;i++)at=out.writeUInt8((joints[i]<<6)|palette.indexOf(paint[i]),at);
  packFigureRow(out,12+palette.length*4,n,tri.length);
  return deflateRawSync(out,{level:9});
}
if(process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url){
  const buf=bakeSignal();
  writeFileSync(new URL('../../public/north/okryu-signal.bin',import.meta.url),buf);
  console.log('Okryu traffic figure',buf.length,'bytes');
}
