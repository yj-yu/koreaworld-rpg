import {cover} from './north-munak-cover.js';
import {cobs,wood} from './north-munak-swatch.js';
import {source} from './north-kimchaek-kit.js';

const shades=[0xeca851,0xe9bc61,0xf2d382,0xf7cb79,0xc58236,0xf9d991];
export function ear(k,x,y,z,a,l,c,tilt=0){
  const r=.036,s=Math.sin(a),d=Math.cos(a);
  const p=(u,h,v)=>[x+u*d-v*s,y+h+u*tilt,z+u*s+v*d];
  const end=p(l*.502,0,0);
  const ring=(t,j)=>p(t*l,r*Math.cos(j*1.571),r*Math.sin(j*1.571));
  for(let j=0;j<4;j++){
    const a=ring(-.484,j),b=ring(-.484,j+1),e=ring(.263,j+1),f=ring(.263,j);
    k.face(a,b,e,f,c,null,.82);
    k.face(f,e,end,null,c);
  }
  k.face(ring(-.484,3),ring(-.484,2),ring(-.484,1),ring(-.484,0),0xf3dbac);
}
function* spread(k,r,x,z,w,d,y,slope){
  const H=b=>y+(z-b)*slope;
  const point=(u,v,h)=>[x+u,H(z+v)+h,z+v];
  const n=Math.ceil(w/2.776);
  for(let i=0;i<n;i++){
    const a=i*w/n-w*.5,b=a+w/n,A=a+.076,B=b-.076;
    const e=point(A,-d*.5,.006),f=point(B,-d*.5,.006);
    const p=point(A,d*.5,.006),q=point(B,d*.5,.006);
    k.face(point(a,d*.5+.075,0),point(b,d*.5+.075,0),
      point(b,-d*.5-.075,0),point(a,-d*.5-.075,0),0xe8ca91,wood);
    const P=point(A+.1,d*.42,.157),Q=point(B-.108,d*.429,.185);
    const E=point(A+.081,-d*.415,.171),F=point(B-.05,-d*.42,.158);
    k.face(p,q,Q,P,0xffdeac,cobs);
    k.face(P,Q,F,E,0xfff8ea,cobs);
    k.face(f,e,E,F,0xcd9046,cobs);
    k.face(e,p,P,E,0xda9c52,cobs);
    k.face(q,f,F,Q,0xd19b39,cobs);
    for(let j=0;j<38;j++){
      const v=(j<19?.413:(r()-.5)*.709)*d;
      const u=A+.188+((j%19)+r()*.393)*(B-A-.327)/19;
      const a=r()*Math.PI;
      ear(k,x+u,H(z+v)+.193,z+v,a,.208+r()*.126,shades[j%6],-Math.sin(a)*slope);
    }
    // Scatter individual cobs on the lower edge of the mat.
    for(let j=0;j<9;j++){
      const u=A+.162+((j+.47*r())/9)*(B-A-.194);
      const v=d*(.444+.039*r());
      const a=(r()-.5)*1.763;
      ear(k,x+u,H(z+v)+.074,z+v,a,.193+r()*.115,shades[(j+2)%6],-Math.sin(a)*slope);
    }
    yield;
  }
}
export function* drying(k){
  const r=source(44276);
  // On the flat awning and on two mats laid just above the tile ribs.
  yield* spread(k,r,-6.424,3.794,5.357,1.498,3.22,0);
  cover(k);yield;
  const grade=1.227/3.053;
  yield* spread(k,r,2.586,1.539,7.715,1.912,3.299+grade*(3.053-1.539),grade);
  yield* spread(k,r,11.449,1.513,5.239,1.758,3.297+grade*(3.053-1.513),grade);
}
