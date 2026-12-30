// Fragments of salt and fine marks in the nearby pans. Leave
// the centre of each bank smooth enough for a bicycle wheel.
import {random,mud,salt} from './north-hwado-paint.js';

const {sin,cos,PI}=Math,turn=2*PI;
const pale=[0xece3ca,0xf6f4ea,0xeeeadb,0xdedac9,0xeeeadb];
const straw=[0x9b874f,0xc09856,0xc3b47a,0x89774d,0xa99557];
const stone=[0x936c45,0xb18762,0x7f644b,0xa18b6e,0x735d46];

function scatter(k,x,h,z,w,ink,art){
  const p=[x,h+.438*w,z];
  const a=[x-.811*w,h,z-.52*w],b=[x+.477*w,h,z-.451*w];
  const c=[x+.92*w,h,z+.26*w],d=[x-.29*w,h,z+.61*w];
  k.face(a,p,b,null,ink,art,.815);
  k.face(b,p,c,null,ink,art,.832);
  k.face(c,p,d,null,ink,art,.71);
  k.face(d,p,a,null,ink,art,.714);
}

function edge(k,r,x,n){
  const z=4.254*n;
  for(let j=0;j<7;j++){
    const a=x+1.257*r(),b=z-.191*n*r();
    const h=.071+.156*r(),u=Math.cos(j*1.359)*.087;
    const w=.014+.017*r(),v=.041+.066*r();
    k.face([a-w,.127,b+v],[a+w,.127,b+v],[a+u,.133+h,b],null,straw[j%5],null,.622);
    k.face([a-.5*w,.122,b+v],[a+w,.122,b+v],[a+.057,.13+.7*h,b+.124],null,straw[(j+2)%5]);
  }
  for(let j=0;j<4;j++)
    scatter(k,x+1.493*r(),.124,n*(3.964+r()*.374),.072+r()*.123,stone[j],mud);
}

function clots(k,r,x,v){
  const a=r()*turn,w=1.22+r()*1.485;
  const m=cos(a),n=sin(a);
  for(let j=0;j<24;j++){
    const u=(r()-.5)*w,b=(r()-.5)*w*.49;
    const p=x+u*m-b*n,q=v+u*n+b*m;
    const d=.034+.219*r()*r(),l=.022+r()*.054;
    const h=.045+r()*.004;
    k.face([p-d,h,q-l*.6],[p-d*.4,h,q+l],[p+d,h,q],[p+d*.7,h,q-l],
      pale[j%5],salt);
    if(j%4===0)scatter(k,p,.043,q,l*1.166,pale[(j+1)%5],salt);
  }
}

export function* margins(k){
  const r=random(4617728);
  for(const n of [-1,1]){
    for(let i=0;i<15;i++)
      edge(k,r,(i<7?-39:3)+(i%7)*5.61+1.449*r(),n);
    yield;
    for(const a of [-1,1]){
      for(const [x,v] of [[4.96,7.685],[11.224,13.446],[19.411,9.902],
        [21.734,16.212],[10.45,24.768],[6.141,31.845]])
        clots(k,r,a*(x+r()),n*(v+r()));
      yield;
    }
  }
}
