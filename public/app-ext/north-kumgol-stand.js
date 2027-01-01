import {sides,plaster,snow} from './north-kumgol-blocks.js';
import {drinks} from './north-kumgol-paint.js';
import {stock} from './north-kumgol-stock.js';

export const u=46.42,v=-14.39;
const pole=0x4a676c,wrap=0x65bdd4,trim=0x408196;
export const deck=read=>read(u+.711,v+1.104)+.101;
export function canvas(k,read,frost){
  k.place(u,deck(read),v,90);
  const a=1.21,t=frost?.042:0;
  k.face([-a,2.322+t,.832],[a,2.322+t,.832],
    [a,2.441+t,-.771],[-a,2.441+t,-.771],frost?snow:wrap);
  if(frost)return;
  k.box(0,2.312,.804,2.453,.061,.087,trim);
  k.box(0,2.431,-.763,2.409,.06,.081,trim);
  for(const d of sides){
    const x=d*1.113;
    k.box(x,1.129,.709,.041,2.369,.041,pole);
    k.box(x,1.211,-.669,.043,2.428,.043,pole);
    k.face([x,0,-.676],[x,0,.718],[x,1.05,.712],[x,2.401,-.676],wrap,null,.65);
    k.face([x,2.31,.824],[x,2.21,.824],[x,2.333,-.771],[x,2.456,-.771],trim);
  }
  k.front(0,1.202,-.681,2.243,2.449,wrap,null,.64);
  for(let i=0;i<12;i++){
    const x=i*.195-1.157;
    const c=[0xd94249,0xf2ca48,0x4c9c88,0xd775ab][i%4];
    k.face([x,2.296,.811],[x+.19,2.296,.811],
      [x+.119,2.051+.043*Math.sin(i*2.21),.839+.068*Math.cos(i)],null,c);
  }
}

export function* stand(k,read,block){
  const h=deck(read);
  canvas(k,read,false);
  k.box(0,-.241,.018,2.27,.482,1.431,trim);
  k.box(0,.47,.51,2.209,.935,.448,wrap);
  k.box(0,.935,.51,2.305,.078,.521,plaster);
  for(let i=0;i<9;i++){
    const y=i*.142-.265;
    const p=(t,j)=>[t*1.137,y+.142*j+.017*t,.768+.022*Math.sin((i+j)*2.54)];
    const colour=i%3?wrap:0x5db4ce;
    k.face(p(-1,0),p(1,0),p(1,1),p(-1,1),colour,null,.8);
  }
  k.front(-.507,.722,.794,.72,.212,0xffffff,drinks);
  block(u,h-.51,v,1.46,2.269,2.987);
  yield;
  yield* stock(k);
}
