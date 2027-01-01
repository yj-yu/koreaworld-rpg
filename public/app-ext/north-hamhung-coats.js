import {rings} from './north-arm-poses.js';
import {rod} from './north-moorings.js';
import {skin,scarf} from './north-hamhung-hair.js';

const wool=[0x433c3e,0x28584f],shade=[0x302d30,0x25423b];
const button=0x94826a;

export function* coat(k,add,i){
  const cloth=wool[i],dark=shade[i];
  add('winter');
  const rows=[[0,-.098,.006,.205,.151],[0,-.061,.001,.218,.144,dark]];
  for(let j=0;j<5;j++){
    const w=.209+.004*Math.abs(j-1),r=.142+.008*(j%3),y=j*.086;
    rows.push([0,y,0,w+.008,r+.012,cloth],[0,y+.039,0,w,r,cloth],
      [0,y+.052,0,w-.002,r-.008,dark]);
  }
  rows.push([0,.411,-.006,.192,.121,cloth],[0,.455,.003,.127,.107,cloth]);
  rings(k,rows,12);
  for(const s of [-1,1]){
    rod(k,[s*.097,.149,.134],[s*.149,.04,.115],.013,dark);
    rod(k,[s*.148,.04,.117],[s*.105,.142,.138],.004,button);
  }
  for(let j=0;j<5;j++)k.box(0,.342-.085*j,.164,.019,.019,.013,button);
  yield;
  rings(k,[[0,.41,0,.083,.078],[0,.518,.008,.072,.067,skin[i]],
    [0,.556,.015,.058,.048,skin[i]]],9);
  scarf(k,i);
  yield;
  for(const s of [-1,1]){
    for(const lower of [false,true]){
      add((lower?'wrist':'upper')+s);
      const cuff=lower?-.248:-.313;
      const rows=[[0,cuff,0,.051,.054],[0,cuff+.02,0,.06,.062,dark]];
      for(let j=0;j<3;j++){
        const r=(lower?.071:.085)+j*.004,y=-.226+.093*j;
        rows.push([0,y,0,r+.008,r+.008,cloth],[0,y+.052,0,r,r,cloth],
          [0,y+.067,0,r-.008,r-.008,dark]);
      }
      rows.push([0,.033,0,.077,.078,cloth],[0,.068,0,.05,.058,cloth]);
      rings(k,rows,9);
      yield;
    }
  }
}

export function blouse(k,i){
  const shirt=i?0x617666:0x934945;
  rings(k,[[0,-.049,0,.175,.112],[0,.001,.002,.18,.123,shirt],
    [0,.163,.008,.158,.106,shirt],[0,.295,.02,.185,.127,shirt],
    [0,.394,.002,.2,.105,shirt],[0,.421,.003,.146,.081,shirt],
    [0,.443,.015,.071,.066,shirt],[0,.54,.01,.065,.067,skin[i]]],11);
  for(const s of [-1,1]){
    k.face([0,.364,.116],[s*.119,.316,.132],[s*.092,.429,.076],
      [s*.047,.446,.069],0xddd6c0);
  }
}
