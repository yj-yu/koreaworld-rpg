// The outer face is stepped back at both stair flights. The inner
// edge follows the existing 2.08 m vault and the projecting voussoirs.
import {source} from './north-kimchaek-kit.js';
import {chips} from './north-kuju-grit.js';

const {sqrt,max,min}=Math;
const pale=[0xeee1cc,0xded0b6,0xe2d7c5,0xe9d5b5,0xdacba7,0xe6ddd2];
const grey=[0xc2b6a5,0xc1b29d,0xc6bba7,0xd7c9b6,0xd4c6aa,0xd1b695];
const shade=[0xafa48f,0xb7aa91,0xac9b84,0xcbbba4,0xb3a596,0xb8af99];

// Stone frames follow the same 21 radial seams as the vault.
function rim(k,next){
  const r=2.08;
  const p=(i,d,z)=>[d*Math.cos(i*Math.PI/21),2.1+d*Math.sin(i*Math.PI/21),z];
  for(let i=0;i<21;i++){
    const a=i+.046,b=i+.954,h=r+(i===10?.545:.418);
    const front=i===10?7.61:7.572;
    const A=p(a,r+.022,front),B=p(b,r+.022,front);
    const C=p(b,h-.014,front),D=p(a,h-.014,front);
    const m=p(a,r+.005,7.549),n=p(b,r+.005,7.549);
    const u=p(b,h,7.535),v=p(a,h,7.535);
    k.face(A,B,C,D,i===10?0xf0dcad:i%2?0xc9bfa7:0xb8a991,chips(next));
    k.face(A,m,n,B,0x706357);
    k.face(B,n,u,C,0x735f51);
    k.face(C,u,v,D,0xe5d2b2);
    k.face(D,v,m,A,0x89765e);
  }
}

function course(k,next,s,z,y,h,start,end){
  let x=start;
  // Keep dark, recessed joints over the pale original foundation.
  const a0=s*(start+.002),b0=s*(end-.002),v=z+.004;
  k.face([a0,y,v],[b0,y,v],[b0,y+h,v],[a0,y+h,v],0x837762);
  const tones=y>3.93?pale:y<.54?shade:grey;
  while(x<end-.09){
    let b=x+.685+.566*next();
    if(end-b<.392)b=end;
    const height=y+h-.006,low=y+.005,mid=z+.007;
    const e=.016+next()*.013,t=e;
    const m=mid+.014+.018*next();
    const A=[s*(x+.008),low,mid],B=[s*(b-.008),low,mid];
    const C=[s*(b-.008),height,mid],D=[s*(x+.008),height,mid];
    const a=[s*(x+e),low+.009,m],d=[s*(x+t),height-.014,m];
    const l=[s*(b-t),low+.009,m],u=[s*(b-e),height-.014,m];
    const col=tones[(next()*tones.length)|0];
    k.face(a,l,u,d,col,chips(next),.934+.061*next());
    k.face(D,C,u,d,0xf4eee2);
    k.face(A,a,l,B,0x736958);
    k.face(D,d,a,A,0x978878);
    k.face(B,l,u,C,0xa69985);
    x=b;
  }
}

export function* ashlar(k){
  const next=source(17494);
  for(const angle of [0,180]){
    k.place(0,0,0,angle);
    rim(k,next);
    yield;
    course(k,next,1,7.48,4.748,.229,-.624,.624);
    for(const s of [-1,1]){
      for(let i=0;i<12;i++){
        const y=.095+4.884*i/12,h=4.884/12;
        const t=max(0,y-2.1),q=t>2.55?0:sqrt(max(0,2.55**2-t*t));
        const r=q===0?.001:q+.019;
        // The foundation steps out beside each end of the raised passage.
        course(k,next,s,7.48,y,h,r,8.02);
        const end=17.85-8.12*min(1,(y+h-.14)/5.08);
        course(k,next,s,6.91,y,h,8.051,end);
        if(i%4===3)yield;
      }
    }
  }
  k.place(0,0,0,0);
}
