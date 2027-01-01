import {lamp,wood} from './north-sabong-prints.js';
import {counter,groceries} from './north-sabong-stock.js';

const shell=0xede4d1,red=0xb03d2f,navy=0x244365;
const {sin,cos,PI}=Math;
function barber(k,x,i){
  k.box(x,1.088,4.739,1.774,.082,.416,0xe4d8c6,wood);
  k.box(x,1.543,4.622,.918,1.374,.111,shell);
  k.box(x,1.539,4.694,.813,1.247,.044,0x7b9294);
  k.front(x,2.192,4.729,.731,.039,0xfff1cd,lamp);
  for(const t of [-1,1])k.box(x+.554*t,1.19,4.857,.066,.124,.116,t===1?navy:shell);
  if(i%3===1)return;
  const seat=i%2?0x75352d:0x304748;
  k.barrel(x,5.303,[[.664,.243,0x77766a],[.717,.217,0x62605b],
    [.78,.066,0xadb4ae],[1.071,.075]],10);
  k.box(x,1.123,5.206,.49,.152,.506,seat);
  k.box(x,1.341,5.428,.489,.451,.117,seat);
  k.box(x,1.626,5.446,.302,.14,.101,seat);
  for(const d of [-1,1]){
    k.box(x+.269*d,1.237,5.097,.041,.262,.053,0x9c9a92);
    k.box(x+.269*d,1.364,5.202,.096,.054,.419,0x39302b);
  }
}
function pole(k,x){
  k.box(x,2.693,6.165,.104,.081,.789,navy);
  k.barrel(x,6.474,[[1.733,.093,navy],[1.806,.138,shell],[1.871,.138]],10);
  k.barrel(x,6.474,[[2.481,.138,navy],[2.576,.144,shell],[2.626,.072,navy],[2.709,.05]],10);
  for(let i=0;i<10;i++)for(let j=0;j<12;j++){
    const p=(a,b)=>[x+cos((a+b*.51)*PI*.2)*.128,1.863+b*.052,
      6.474+sin((a+b*.51)*PI*.2)*.128];
    k.face(p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1),
      [red,red,red,shell,shell,navy,navy,navy,shell,shell][i]);
  }
}
export function* shops(k){
  k.place(-5.4043,0,19.661,178.780482);
  for(const [i,stock] of [groceries,counter,barber].entries()){
    const door=(i-1)*19.064;
    for(const d of [-1,1]){
      const u=door+4.887*d;
      k.box(u,2.393,5.86,6.174,.112,.62,0xdcd2be);
      k.box(u,2.322,6.108,6.256,.111,.176,[red,navy,0x487c6b][i]);
      for(let j=-1;j<=1;j++){
        const x=u+1.916*j;
        stock(k,x,j+1+(d>0?3:0));
        k.front(x,2.193,5.689,1.803,.237,0x405051);
        k.front(x,2.255,5.719,1.281,.029,shell,lamp);
        yield;
      }
    }
  }
  pole(k,19.064+1.556);
  k.place(0,0,0,0);
}
