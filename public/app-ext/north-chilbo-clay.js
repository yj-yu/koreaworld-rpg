// The lane slopes to the beach by almost a metre across the pitch.
// Keep the marked court level. A graded apron carries the player
// back onto the original terrain well before the coastal road.
export const X=-28.86,Z=29.37,H=-.527;
const w=10.071,d=5.657,edge=2.134;
export function clay(read){
  return function floor(u,v){
    const a=u-X,b=v-Z;
    const r=Math.max(Math.abs(a)-w,Math.abs(b)-d);
    if(r>edge)return;
    if(r<=0)return H;
    const x=r/edge;
    return H+(read(u,v)+.014-H)*x*(1.218-.218*x);
  };
}
export const blank=[397,219,0,0],dirt=[4,4,320,166];
const soil=0xc3b099;

export function* apron(k,floor){
  k.place(X,H,Z,0);
  k.face([-w,0,d],[w,0,d],[w,0,-d],[-w,0,-d],0xdecfbe,dirt);
  for(const s of [-1,1])for(const end of [false,true]){
    const count=end?20:36;
    const at=(i,j)=>{
      const t=j*edge/6,q=(2*i/count-1);
      const x=end?s*(w+t):q*(w+t),z=end?q*(d+t):s*(d+t);
      const y=j===6?floor(X+x*.999999,Z+z*.999999)-H-.041:floor(X+x,Z+z)-H;
      return [x,y,z];
    };
    for(let i=0;i<count;i++){
      for(let j=0;j<6;j++){
        const col=j<2?soil:j<4?0xad9574:0x9b9365;
        const art=[6+i%4*78,5+(j%3)*52,74,50];
        k.face(at(i,j),at(i+1,j),at(i+1,j+1),at(i,j+1),col,art);
      }
      if(!(i%6))yield;
    }
  }
  // Leave small gaps along the two attack lines.
  for(const s of [-1,1]){
    k.box(0,.004,s*4.5,18.07,.009,.052,0xf3e8ce);
    k.box(s*9,.004,0,.054,.008,9,0xefe2ca);
    for(let i=-7;i<=7;i++){
      k.box(s*3,.003,i*.596,.049,.008,i%4?.585:.401,0xe5d7be);
    }
  }
}
