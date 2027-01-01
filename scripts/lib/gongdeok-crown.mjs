// Both H marks run diagonally across their wings. Keep the landing
// on the painted deck, clear of the outer parapet and rooftop plant.
const white=0xf3eed9,copper=0x947349,green=0x467361,slate=0x535852;

function paint(k,X,Z,h){
  const uv=(a,b)=>[X+Math.SQRT1_2*(a-b),Z+Math.SQRT1_2*(a+b)];
  const mark=(a,b,c,d)=>k.roof(k.rect(a,b,c,d).map(p=>uv(...p)),h,white);
  for(const x of [-5.33,5.09]){
    mark(x,x+.24,-5.33,5.33);
    mark(-5.09,5.09,x,x+.24);
  }
  const out=k.circle(X,Z,4.62,40),inside=k.circle(X,Z,4.3,40);
  for(let i=0;i<40;i++){
    const j=(i+1)%40;
    k.face([out[i],inside[i],inside[j],out[j]].map(([u,v])=>[u,h,v]),white);
  }
  for(const u of [-1.84,1.27])mark(u,u+.57,-2.62,2.62);
  mark(-1.27,1.27,-.275,.275);
}

export function crown(k,X,Z){
  const {h}=k.site;
  const rim=k.circle(X,Z,13.28,40);
  const side=k.tier(rim,h-6.7,h-1.02,slate);
  for(const [i,w] of side.entries()){
    const a=i%10/10,b=a+.1;
    w.surface(0,w.length,h-6.7,h-1.02,0,k.uv('gilt',a,b,.18,.1175));
    w.surface(-.02,w.length+.02,h-1.51,h-1.02,.045,copper);
    w.surface(0,.078,h-6.7,h-1.03,.036,0xd3b074);
    w.cap(0,w.length,h-.72,-.38,.10,white);
    w.surface(-.05,w.length+.05,h-1.03,h-.72,.10,copper);
    w.surface(w.length,0,h-1.03,h-.72,-.38,slate);
    if(i%5===0)w.surface(.19,.46,h-1.3,h-1.11,.123,k.uv('light'));
  }
  k.proxy([X-11.81,X+11.81,Z-11.81,Z+11.81],h-6.7,h-1.02,0x806748);
  const half=9.66;
  const deck=[[X,Z-half],[X+half,Z],[X,Z+half],[X-half,Z]];
  k.volume(deck,h-1.02,h,0);
  k.roof(deck,h-.035,green);
  for(const w of k.sides(deck)){
    w.surface(0,w.length,h-1.02,h-.035,0,0x93a496);
    w.surface(0,w.length,h-.33,h-.035,.034,white);
  }
  k.proxy([X-6.83,X+6.83,Z-6.83,Z+6.83],h-1.02,h,green);
  k.far.at(-1).push(-Math.PI/4);
  paint(k,X,Z,h);
  for(const s of [-1,1])k.plant(X+s*7.81,Z+s*6.18,1.95,1.78,h-1.02,.73);
  return [X,Z];
}
