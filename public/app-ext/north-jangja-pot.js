import {rod} from './north-moorings.js';

export const spout=[0,.107,.232],grips=[[-.053,.208,-.021],[.17,.012,-.044]];
const gold=0xd69d51,copper=0x935331,brim=0xf4d49b,ebony=0x3e2922;
export function kettle(k){
  k.barrel(0,0,[[-.094,.089,copper],[-.081,.117,gold],[-.049,.127,brim],
    [-.043,.128,gold],[.034,.124,copper],[.058,.111,gold],[.077,.088,copper],
    [.084,.088,brim],[.092,.091,gold],[.118,.022,ebony],
    [.148,.021,ebony]],16);
  const path=[[0,-.047,.096],[0,-.028,.162],[0,.069,.197],spout];
  for(let i=1;i<path.length;i++)rod(k,path[i-1],path[i],.035-i*.006,gold);
  for(const s of [-1,1]){
    const a=[s*.119,.031,-.016],b=[s*.132,.134,-.02],c=[s*.092,.208,-.021];
    rod(k,a,b,.011,brim);rod(k,b,c,.014,copper);
  }
  for(const z of [-.101,.013])rod(k,[.071,.013,z],[.17,.012,z],.013,brim);
  rod(k,[.17,.012,-.114],[.17,.012,.025],.019,ebony);
  rod(k,[-.104,.208,-.021],[.104,.208,-.021],.021,ebony);
}

export function tea(k){
  // The scale of this strip follows the distance to the cup.
  // The horizontal spacing is uniform. Each vertical offset
  // varies with the square of the time since leaving the spout.
  const p=i=>[0,-.18*i*i/36,.023*i/6];
  for(let i=0;i<6;i++){
    rod(k,p(i),p(i+1),.0061-i*.00045,i%3?0xd3954a:0xedba6b);
  }
}
