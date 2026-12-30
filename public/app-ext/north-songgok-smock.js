import {portrait} from './north-kimchaek-kit.js';
import {rings} from './north-arm-poses.js';
import {sides} from './north-songgok-palette.js';

const cream=0xffedc8,mask=0xedede8;
export const skin=[0xe2ac85,0xd19a71];
export const shirt=[0xe68d99,0x38939c],trim=[0xf9bbc1,0x72c6c9];
export function look(k,i){
  const dark=i?0x1f2027:0x342729;
  portrait(k,skin[i],i?2:0);
  rings(k,[[0,-.018,-.112,.057,.061],[0,.029,-.132,.079,.071,dark],
    [0,.079,-.117,.071,.069,dark],[0,.104,-.111,.043,.05,dark]],9);
  for(const d of sides){
    k.face([0,-.108,.127],[d*.062,-.08,.099],
      [d*.079,-.029,.067],[0,-.006,.139],mask,null,.807);
    k.face([d*.077,-.046,.068],[d*.098,-.027,-.018],
      [d*.099,-.02,-.018],[d*.077,-.039,.068],mask);
  }
  // Narrow checked headband on one worker, broad sun hat on the other.
  if(i){
    rings(k,[[0,.075,-.012,.092,.101],[0,.098,-.01,.109,.126,trim[i]],
      [0,.119,-.019,.105,.119,0x22586b],[0,.143,-.023,.053,.072,cream]],12);
    return;
  }
  rings(k,[[0,.074,.013,.198,.197],[0,.084,.016,.224,.201,0xbb8547],
    [0,.096,.016,.224,.201,0xf6cd85],[0,.107,-.023,.109,.119,0xefbe76],
    [0,.132,-.023,.11,.119,0x864932],[0,.178,-.022,.096,.109,0xe8be75],
    [0,.19,-.021,.048,.042,0xffda93]],14);
}
export function blouse(k,i){
  const c=shirt[i],accent=trim[i];
  rings(k,[[0,-.123,0,.218,.164],[0,.009,0,.218,.155,c],
    [0,.051,0,.199,.151,accent],[0,.119,.004,.184,.132,c],
    [0,.323,.014,.207,.146,c],[0,.424,0,.21,.125,c],
    [0,.491,.016,.086,.082,accent],[0,.558,.013,.066,.065,skin[i]]],11);
  for(const d of sides){
    k.face([.085*d,.482,.069],[.154*d,.424,.103],
      [.049*d,.311,.166],[0,.406,.162],cream);
    k.face([.044*d,.26,.166],[.153*d,.257,.112],
      [.148*d,.163,.108],[.043*d,.151,.163],accent);
  }
  k.box(.013,.249,.164,.017,.293,.009,accent);
  for(let j=0;j<4;j++)k.box(.013,.133+j*.069,.174,.016,.017,.009,cream);
}
