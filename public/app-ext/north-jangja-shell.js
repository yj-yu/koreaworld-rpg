// A low white waterline, the dark, raked middle band and a thin
// cream rubbing strip. The pointed bow rises above the rail.
import {water,deck,upper,roof,pivot,stations,side} from './north-jangja-berth.js';

const zinc=0xe5e3db,steel=0x667373,white=0xf5efe7,tar=0x293439;
const ring=[[water-.786,.61],[water+.416,.883],[water+.69,.935],
  [deck-.326,.989],[deck-.095,1],[deck-.035,1]];
const tones=[0xcdd1ca,0xcdd1ca,0x325254,tar,zinc];
function stem(x,z,s,j){
  const [h,t]=ring[j];
  const bow=Math.max(0,(x-30.754)/6.966);
  return [x+(x<0?.38:-bow*2.66)*(1-t),h+.54*bow*bow*t,pivot+s*z*t];
}
export function shell({face,block}){
  for(const s of side){
    for(let i=1;i<stations.length;i++){
      const [x,w]=stations[i-1],[u,d]=stations[i];
      const a=j=>stem(x,w,s,j),b=j=>stem(u,d,s,j);
      for(let j=0;j<tones.length;j++){
        const p=[a(j),b(j),b(j+1),a(j+1)];
        face(s===1?p:p.reverse(),tones[j]);
      }
      const p=[a(5),b(5),stem(u,0,s,5),stem(x,0,s,5)];
      face(s===1?p:p.reverse(),0x746d66);
    }
    const [x,w]=s<0?stations[0]:stations.at(-1);
    const a=j=>stem(x,w,s,j),b=j=>stem(x,w,-s,j);
    for(let j=0;j<tones.length;j++)face([a(j),b(j),b(j+1),a(j+1)],tones[j]);
  }
  // Recess the dark panes behind a projecting white deck. The
  // lower dining room stays hollow. Its doors face the stairs.
  block(11.03,upper-.213,pivot,40.56,.217,9.83,zinc);
  block(11.03,upper-.274,pivot,40.61,.074,9.884,tar);
  block(11.4,upper-.02,pivot,37.98,2.876,8.215,0x33484c);
  block(11.21,roof-.254,pivot,39.544,.268,9.233,steel);
  block(11.21,roof-.147,pivot,39.748,.131,9.438,zinc);
  block(7.312,roof-.035,pivot,18.818,.447,6.428,0x949997);
  block(28.132,roof-.041,pivot,5.348,.356,5.59,zinc);
  block(30.16,upper-.082,pivot,1.168,3.446,8.125,white);
}
