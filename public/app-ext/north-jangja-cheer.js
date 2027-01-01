import {reach,heels} from './north-pedestrian.js';
import {frame} from './north-kimchaek-kit.js';
import {rings} from './north-arm-poses.js';
import {quilt,sleeve} from './north-jangja-coats.js';
import {knit} from './north-jangja-knit.js';
import {deck,water} from './north-jangja-berth.js';

const {sin,cos,max}=Math;
const pairs=[-1,1],ink=0x292935,beige=0xd7c6b1;
export const spectators=[
  [-28.104,66.089,-.834,.972,0xb97870,0x5a4542,beige],
  [-27.132,66.015,-.779,1.047,0x2c3d47,0x70737a,0x456175],
  [-21.795,66.059,-.83,.957,0xe1d6be,0x934739,0x80403d],
  [-20.912,66.034,-.628,.992,0x343137,0xb8735b,beige]
];

export function* neighbor(k,add,i){
  const [,,,,base,shawl,trim]=spectators[i];
  add('feet');
  for(const s of pairs){
    const x=.113*s,z=s*.021;
    heels(frame(k,[x,0,z],90-s*6),[0,0,0]);
    rings(k,[[x,.074,z,.064,.059],[x,.157,z,.067,.067,ink],
      [x,.274,z,.078,.074,ink],[x,.293,z,.082,.077,shawl],
      [x,.489,z+.012,.081,.086,ink],[.093*s,.89,0,.099,.111,ink]]);
  }
  add('coat');
  quilt(k,base,shawl,trim,-.358);
  yield;
  add('head');
  knit(k,i+6,shawl,trim);
  yield;
  for(const s of pairs)yield* sleeve(k,add,s,base,shawl,trim);
}

export function clap(T,group,j,i){
  const [x,z,a,size]=spectators[i],solve=reach(T);
  group.position.set(x,deck-water+.005,z);
  group.scale.setScalar(size);
  group.rotation.y=a;
  return t=>{
    const beat=t*2.071+i*1.423;
    const hold=max(0,sin(beat*.456)+.101)*.91;
    const gap=(1-cos(t*(11.37+i*.635)+i))*.069;
    const spread=gap*hold+.147*(1-hold);
    const {coat,head}=j;
    coat.position.set(0,.887,0);
    coat.rotation.x=.027+.09*hold;
    head.position.set(0,.557,.044).applyQuaternion(coat.quaternion).add(coat.position);
    head.rotation.set(.163+.044*cos(beat),.323*sin(beat*.413),.054*sin(beat),'YXZ');
    for(const s of pairs){
      const arm=j['arm'+s],cuff=j['cuff'+s],hand=j['glove'+s];
      arm.position.set(.213*s,.392,.013).applyQuaternion(coat.quaternion).add(coat.position);
      hand.position.set(s*(.069+spread),1.042+.286*hold,.226+.152*hold);
      hand.rotation.set(-1.043-.776*hold,0,.04*s,'YXZ');
      solve(arm,cuff,hand.position,.305,.289,1.034*s,-1.23,-.511);
    }
  };
}
