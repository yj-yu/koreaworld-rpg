import {glass,curtain} from './north-hamhung-sheet.js';

const edge=0xccc9b8,sill=0xd8d5c8;

// Face the opening with a cill and a separate return. In a
// balcony the lower sash sits behind the parapet.
export function pane(k,x,y,z,w,h,n,door=false){
  const closed=n%5<3;
  k.front(x,y,z,w+.16,h+.16,0x634d40);
  k.front(x,y,z+.019,w+.102,h+.101,n%7?edge:0x929b98);
  k.front(x,y,z+.035,w,h,n%4===1?0xd8d3c4:0xffffff,closed?curtain:glass,.858);
  k.front(x+(door?.14:-.063)*w,y,z+.047,.042,h,edge);
  k.front(x,y+h*.248,z+.049,w,.045,edge);
  if(door)k.front(x-w*.2,y-h*.31,z+.056,w*.65,h*.36,0x798986);
  else{
    k.front(x,y-h*.5-.05,z+.011,w+.32,.136,0x805f4e);
    k.box(x,y-h*.5-.038,z+.077,w+.232,.071,.162,sill);
  }
}
export function* landings(k,at){
  const cream=0xe4dacc;
  k.box(at,10.13,.171,2.53,20.56,.202,0xc7bc9f);
  for(const s of [-1,1])k.box(at+s*1.213,10.1,.284,.144,20.48,.151,cream);
  k.front(at,1.18,.295,1.925,2.345,0x373b37);
  for(const s of [-1,1]){
    k.box(at+s*.445,1.212,.349,.848,2.041,.091,0x5b7972);
    k.front(at+s*.445,1.608,.404,.709,.933,0xc9daca,glass);
    k.front(at+s*.445,.718,.406,.623,.613,0x506560);
    k.box(at+s*.135,1.104,.439,.041,.253,.075,0xc7c7a5);
  }
  k.box(at,2.492,.846,2.65,.163,1.376,cream);
  k.box(at,2.573,.847,2.73,.057,1.428,0x789d96);
  yield;
  for(let i=0;i<6;i++){
    const y=4.212+i*2.81;
    pane(k,at,y,.292,1.073,1.437,3);
    for(let j=-1;j<=1;j++)k.front(at+1.153*j*.233,y,.37,.035,1.493,cream);
  }
}
