const {sin,cos,PI}=Math;
const tau=2*PI;

// Raised embroidery on the ridged panels just above the gilt piping.
export function* blossoms(k,blue){
  const silk=blue?0x87c7d4:0xe2be9b;
  const gold=blue?0xf7dd8e:0xc99c72;
  for(let j=0;j<10;j++){
    const a=j*tau/10,u=cos(a),v=sin(a);
    function p(dx,dh){
      const h=-.692+dh;
      const r=.341-dh*.177-Math.abs(dx)*.24;
      return [u*r-v*dx,h,(v*r+u*dx)*.901];
    }
    for(let i=0;i<5;i++){
      const t=i*tau/5,l=sin(t),d=cos(t);
      k.face(p(l*.005,d*.005),p(l*.023-d*.011,d*.023+l*.011),
        p(l*.039,d*.039),p(l*.023+d*.011,d*.023-l*.011),i%2?gold:silk);
    }
    k.face(p(0,-.009),p(-.009,0),p(0,.009),p(.009,0),gold);
    if(j%5===4)yield;
  }
}

// Contact tone for renderers without close shadows. This joint
// follows the feet horizontally and never rotates with the skirt.
export function contact(k){
  for(let j=0;j<14;j++){
    const p=(a,r)=>[.431*r*cos(a),.004,.376*r*sin(a)];
    const a=j*tau/14,b=(j+1)*tau/14;
    k.face(p(0,0),p(b,.663),p(a,.663),null,0x9b9183,null,.82);
    k.face(p(a,.663),p(b,.663),p(b,1),p(a,1),0xbcb1a4,null,.713);
  }
}
