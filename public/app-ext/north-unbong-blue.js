// A little porcelain pot for the table, separate from the tall
// storage jars on the stone bed. Wrap the blossoms around the belly.
const porcelain=0xf3ece2,cobalt=0x3c5d88,sea=0x80a4bc,moss=0x526e52;
const {sin,cos,PI}=Math;

function paint(k,x,z,a){
  const point=(u,v)=>{
    const h=.236+v,r=.202+.016*Math.min(0,v)/.101;
    return [x+sin(a+u)*r,h,z+cos(a+u)*r];
  };
  const motif=(q,v,w,h,col)=>{
    for(let i=0;i<5;i++){
      const angle=2*PI*i/5+.274;
      const at=(r,t)=>point(q+w*r*sin(t),v+h*r*cos(t));
      k.face(at(.09,angle),at(.706,angle+.728),at(1,angle),at(.734,angle-.699),i%3?col:sea);
    }
    k.face(point(q-.048,v-.01),point(q+.068,v-.011),
      point(q+.058,v+.012),point(q-.049,v+.014),0xceb464);
  };
  motif(-.144,.032,.316,.065,cobalt);
  motif(.254,-.047,.221,.047,0x527cab);
  for(const s of [-1,1]){
    const p=(u,v)=>point(s*u,v);
    k.face(p(.036,-.019),p(.443,-.027*s),p(.671,.079*s),p(.369,.038*s),moss);
    k.face(p(.174,-.032),p(.466,-.049),p(.69,-.007),p(.472,-.029),0x38574b);
  }
}

export function* porcelainJar(k){
  const x=-1.207,z=.607;
  k.barrel(x,z,[[.002,.117,sea],[.031,.119,porcelain],[.073,.157,porcelain],
    [.135,.181,porcelain],[.231,.199,porcelain],[.328,.183,porcelain],
    [.373,.133,sea],[.386,.131,porcelain],[.393,.151,cobalt],[.401,.151,porcelain],
    [.424,.121,porcelain],[.433,.033,cobalt],[.445,.024,porcelain],[.46,.039,sea],
    [.473,.032]],16);
  for(let j=0;j<4;j++)paint(k,x,z,PI*j/2+.168);
  yield;
}
