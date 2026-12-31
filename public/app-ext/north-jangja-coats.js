import {rings} from './north-arm-poses.js';
import {muffler} from './north-jangja-knit.js';

const zip=0xd3cbbc,dark=0x222733;
const {sin,cos,PI}=Math;
export function quilt(k,dye,panel,trim,hem=-.079){
  const loose=hem<-.2?.024:0;
  const rows=[[hem,.238+loose,.188+loose],[hem+.02,.239+loose,.187+loose]];
  const n=hem<-.2?6:4;
  for(let i=0;i<n;i++){
    const t=(i+.5)/n,h=hem+.02+(.365-hem)*t;
    const w=.214-.015*sin(PI*t)+.019*(1-t);
    const d=.196-.045*t+loose*(1-t);
    rows.push([h,w+.02+loose*(1-t),d+.002],[h+(.352-hem)*.5/n,w+.009+loose*(1-t),d-.011]);
  }
  rows.push([.402,.231,.148],[.45,.17,.119],[.476,.077,.086]);
  const p=([h,w,d],a)=>[w*sin(a),h,d*cos(a)+.016-.019*Math.min(1,Math.max(0,1-h/.171))];
  let old;
  for(const row of rows){
    if(old){
      const tone=old[0]>=.362?panel:old===rows[0]?trim:dye;
      for(let j=-6;j<6;j++){
        const a=PI*j/6,b=PI*(j+1)/6;
        k.face(p(old,a),p(old,b),p(row,b),p(row,a),tone,null,old[1]>row[1]?.918:.743);
      }
      const a=.041;
      const l=[old[0],old[1],old[2]+.002],r=[row[0],row[1],row[2]+.002];
      k.face(p(l,-a),p(l,a),p(r,a),p(r,-a),zip);
    }
    old=row;
  }
  for(const s of [-1,1]){
    const a=s*.69,b=s*1.21;
    k.face(p([.068,.246,.199],a),p([.066,.246,.199],a+.091*s),
      p([.184,.239,.194],b+.091*s),p([.186,.239,.194],b),trim);
  }
  k.box(0,.327,.186,.021,.039,.015,dark);
  k.box(.019,.318,.193,.068,.018,.012,trim);
  k.box(.043,.318,.196,.013,.023,.014,dark);
  muffler(k,panel,trim);
}

export function* sleeve(k,add,s,dye,panel,trim){
  add('arm'+s);
  rings(k,[[0,-.356,0,.036,.039],[0,-.31,0,.083,.084,dye],
    [0,-.276,0,.088,.089,dye],[0,-.231,0,.084,.083,dye],
    [0,-.218,0,.087,.086,trim],[0,-.104,0,.093,.096,dye],
    [0,-.072,0,.087,.089,dye],[0,.008,0,.091,.087,panel],
    [0,.065,0,.038,.043,panel]],8);
  add('cuff'+s);
  rings(k,[[0,-.271,0,.051,.052],[0,-.23,0,.061,.064,trim],
    [0,-.215,0,.084,.078,dye],[0,-.136,0,.09,.086,dye],
    [0,-.107,0,.083,.08,dye],[0,-.016,0,.085,.084,dye],
    [0,.039,0,.062,.059,dye]],8);
  add('glove'+s);
  rings(k,[[0,-.122,0,.001,.002],[0,-.116,0,.027,.033,dark],
    [0,-.105,0,.037,.052,dark],
    [0,-.063,0,.046,.062,dark],[0,.018,0,.044,.053,dark],
    [0,.045,0,.046,.051,dye]],7);
  k.box(-.052*s,-.051,.02,.035,.059,.044,dark);
  yield;
}
