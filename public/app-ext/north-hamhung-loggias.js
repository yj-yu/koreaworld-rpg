import {glass,curtain} from './north-hamhung-sheet.js';
import {pane} from './north-hamhung-sashes.js';

const trim=0xe2dbc6,red=0xb47766,tan=0xbb947d;

function herbs(k,x,y,z,n){
  const paint=n%2?0x794737:0x87795c;
  k.barrel(x,z,[[y,.084,paint],[y+.155,.127,0xb89170],[y+.188,.134,0x493426]],7);
  for(let j=0;j<9;j++){
    const a=j*2.4+n,h=y+.211+.046*(j%5);
    const u=Math.cos(a),v=Math.sin(a),r=.204-.018*(j%5);
    k.face([x,y+.159,z],[x+r*u-.055*v,h+.088,z+r*v+.055*u],
      [x+r*1.14*u,h+.185,z+r*1.14*v],[x+r*u+.055*v,h+.101,z+r*v-.055*u],
      j%2?0x6e8750:0x47663b);
  }
}
export function* balcony(k,x,w,y,n){
  const rail=y+.903;
  k.front(x,y+1.336,.217,w,2.81,n%7?0xa26658:0x977263,null,.63);
  k.box(x,y+.039,.562,w+.013,.113,.809,trim);
  k.box(x-w*.5+.069,y+1.39,.563,.141,2.81,.804,trim);
  k.box(x+w*.5-.071,y+1.39,.56,.143,2.81,.815,trim);
  pane(k,x-.143,y+1.174,.239,1.534,1.938,n,true);
  k.box(x,y+.507,.846,w-.26,.85,.127,n%4?red:tan);
  k.box(x,rail+.032,.843,w-.244,.092,.18,trim);
  if(n%7===0){
    k.front(x,y+1.834,.902,w-.235,1.704,0xf3ebdb);
    for(let j=0;j<4;j++){
      const sw=(w-.31)*.25;
      k.front(x+(j-1.5)*sw,y+1.82,.913,sw-.044,1.622,0xd4d6d1,j<2?glass:curtain,.816);
    }
  }else if(n%3===1&&y<10){
    herbs(k,x+.528,rail+.079,.862,n);
    herbs(k,x+.176,rail+.079,.862,n+3);
  }else if(n%5===1){
    const col=n%2?0x796666:0x617788;
    k.box(x+.19,rail+.086,.856,1.041,.034,.26,col);
    k.front(x+.193,rail-.356,.993,1.035,.902,col);
    for(const d of [0,.074,.14])k.front(x+.193,rail-.733+d,.999,1.035,.034,trim);
  }
  yield;
}
