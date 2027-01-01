import {rod} from './north-moorings.js';

const {sin,cos,PI,sqrt}=Math;
const chalk=0xfffcee,ink=0x202835,tape=0xdaceaf;
export const sweet=.462;

function strings(k){
  for(let i=-8;i<=8;i++){
    const x=i*.011,y=i*.014;
    const h=.124*sqrt(1-(x/.097)**2),w=.097*sqrt(1-(y/.124)**2);
    const a=sweet-h,b=sweet+h;
    k.face([x-.001,a,0],[x+.001,a,0],[x+.001,b,0],[x-.001,b,0],tape);
    k.face([-w,sweet+y-.001,.001],[w,sweet+y-.001,.001],
      [w,sweet+y+.001,.001],[-w,sweet+y+.001,.001],chalk);
  }
}

export function racket(k,i){
  const trim=i===1?0x265891:0xdc452c;
  k.barrel(0,0,[[-.079,.018,ink],[-.063,.018,trim],[-.059,.015,ink],
    [.068,.015,trim],[.076,.015,ink],[.09,.006,0x5f6c7b],[.31,.005,trim],
    [.32,.008,ink],[.342,.008]],8);
  for(let j=0;j<7;j++){
    const a=.05-.016*j;
    k.front(0,a,.0154,.013,.002,0x4e514c);
  }
  const at=t=>[.098*cos(t),sweet+.126*sin(t),0];
  for(let j=0;j<28;j++){
    const c=j%7===4?chalk:j%7>=2?trim:ink;
    rod(k,at(j*PI/14),at((j+1)*PI/14),.005,c);
  }
  strings(k);
}

// +Y is the leading cork. Splay the overlapping feathers around
// the skirt, with two narrow bands holding the shafts together.
export function shuttle(k){
  const lime=0xd3e640;
  k.barrel(0,0,[[-.013,.013,ink],[-.008,.013,chalk],
    [.003,.013,chalk],[.01,.009,chalk],[.013,.004]],12);
  const pt=(i,r,y)=>[r*cos(i*PI/8),y,r*sin(i*PI/8)];
  for(let i=0;i<16;i++){
    const a=pt(i,.01,-.013),b=pt(i+.25,.024,-.05);
    rod(k,a,b,.0011,tape);
    k.face(pt(i-.25,.033,-.075),pt(i+.561,.033,-.076),
      pt(i+.839,.021,-.042),pt(i-.239,.022,-.042),i%3?chalk:0xfffcc7);
    for(const [r,y]of [[.016,-.029],[.021,-.041]]){
      k.face(pt(i,r,y),pt(i+1,r,y),pt(i+1,r-.001,y+.004),pt(i,r-.001,y+.004),lime);
    }
  }
}
