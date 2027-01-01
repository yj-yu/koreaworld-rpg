import {board} from './north-hamhung-letters.js';
import {glass,jade,stone} from './north-hamhung-sheet.js';
import {windowBay,festoons} from './north-hamhung-wire.js';

const frame=0x8d8775,green=0x759d84,dark=0x384c45;
const tile=0xfff8ed;
function door(k,x){
  k.box(x,1.427,.336,2.62,2.773,.275,0x373d37);
  k.front(x,1.43,.494,2.51,2.63,0x9caba0,glass);
  k.box(x,.195,.798,2.725,.139,.752,0xaba096);
  k.box(x,1.163,.542,1.507,1.94,.077,0x413c34);
  k.front(x-.3,1.19,.599,.827,1.8,0x98a697,glass);
  k.front(x+.38,1.214,.604,.514,1.72,0x927569,stone,.73);
  for(const s of [-1,1]){
    k.box(x+1.227*s,1.437,.747,.064,2.641,.282,frame);
    k.box(x+.743*s,1.274,.601,.051,2.071,.156,0x857252);
    k.box(x+s*.82,2.501,.861,.026,.391,.061,frame);
  }
  k.box(x,2.272,.834,2.524,.068,.236,frame);
  // The green storm door is part way open against its right jamb.
  k.place(x+.749,0,1.137,-32);
  k.box(0,1.245,0,1.033,2.042,.054,0x336952);
  k.front(0,1.574,.033,.919,1.232,0xbbeed0,glass);
  k.front(0,.588,.034,.898,.538,0x537059);
  k.front(0,.607,.045,.783,.45,green);
  k.front(0,1.575,-.033,.915,1.222,0x688d80,glass);
  k.front(0,.588,-.038,.893,.539,0x68967f);
  for(const i of [-.361,.349])k.box(i,1.547,-.056,.018,1.127,.026,0x4b624f);
  k.box(-.369,1.109,.063,.042,.19,.088,0xb8a575);
  k.place(0,0,0,0);
}

export function* kitchen(k,block){
  const x=3.09;
  k.box(-1.517,1.657,.399,6.174,3.446,.722,dark);
  for(const i of [-3.6,-2.14,-.68,.78]){
    k.box(i,2.032,.771,1.46,2.633,.033,tile,jade);
    k.box(i,.302,.832,1.46,.85,.121,0xccc3b4,jade);
  }
  for(const i of [-4.284,-1.41,1.483,4.423]){
    for(let j=0;j<4;j++)k.box(i,.403+.847*j,.579,.493,.847,.791,tile,jade);
    yield;
  }
  door(k,x);
  k.box(x,3.035,.647,2.644,.606,.617,tile,jade);
  for(let i=0;i<2;i++){
    const x=-2.845+i*2.878;
    k.box(x,3.058,.815,2.52,.581,.143,0xece2cb,jade);
    yield* windowBay(k,x,i);
    yield* festoons(k,x);
  }
  k.box(0,3.438,.828,9.871,.214,1.394,0xe9e1ce,stone);
  k.box(0,3.527,.838,9.984,.067,1.46,0xe6decb);
  for(let j=-48;j<=48;j++){
    k.front(j*.101,3.408,1.533,.009,.14,0xb5b2a4);
    if(j%16===0)yield;
  }
  k.box(-.345,3.629,1.277,3.624,.165,.331,0xddd5bd);
  k.box(-.345,4.066,1.224,3.133,.814,.153,0x494237);
  k.front(-.345,4.067,1.317,3.115,.795,0xffffff,board);
  for(const s of [-1,1])k.box(-.345+s*1.215,4.043,1.016,.049,.72,.298,0x60554e);
  block(0,.643,9.376,.812,3.48);
  block(3.839,1.137,1.068,.099,2.261,.219,-32);
}
