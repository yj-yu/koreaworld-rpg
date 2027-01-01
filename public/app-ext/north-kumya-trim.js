import {walk,terrace} from './north-kumya-porch.js';
import {rows} from './north-kumya-rows.js';
import {depth,edge,bank} from './north-kumya-yard.js';
import {screen} from './north-kumya-screen.js';

const chalk=0xf5edde,frame=0xeee4d7,brick=0xba5338;

function fence(k,d,w,i){
  const mid=(w/2+edge)/2,n=4,span=(w/2-edge-.382)/n;
  for(const s of [-1,1]){
    const h=-.61+s*bank(i),z=d+depth;
    for(let j=0;j<n;j++){
      const x=s*mid+span*(j-n/2+.5);
      k.front(x,h+.658,z+.075,span+.012,.617,0xdac198,screen);
      k.front(x,h+.658,z-.075,-span-.012,.617,0xc79a72,screen);
    }
  }
}

function sash(k,x,y,z,w){
  k.front(x,y+1.013,z+.192,w+.103,.069,frame);
  k.front(x,y+.677,z+.195,.059,1.443,chalk);
  const a=x-w/2-.163,b=x+w/2+.163,t=y-.058;
  k.face([a,t,z+.244],[b,t,z+.244],[b,t,z+.054],[a,t,z+.054],chalk);
  k.front(x,y-.104,z+.244,b-a,.092,0xd7cbb5);
}

function rolls(k,d,w,free){
  const a=d+.455,rise=Math.min(2*d*.229,2.018);
  const n=Math.floor(w/.33),left=w*.5+(free?.29:-.058),dx=left*2/n;
  for(let j=0;j<=n;j++){
    const x=j*dx-left,r=3.011+rise,z=a+.032;
    const A=[x-.071,3.021,z],B=[x,3.097,z],C=[x+.065,3.021,z];
    const p=[x-.071,r,0],q=[x,r+.087,0],t=[x+.065,r,0];
    k.face(A,B,q,p,j%8?0xc56247:0xb55839);
    k.face(B,C,t,q,brick);
  }
  // Narrow rolls on the two slopes above the door run across
  // the main roof. They stop where the upper pitch meets it.
  for(const s of [-1,1]){
    for(let j=0;j<6;j++){
      const z=d+1.713-j*.327,x=s*2.074;
      const a=[x,2.634,z-.072*s],b=[x,2.713,z],c=[x,2.634,z+.072*s];
      const p=[0,3.853,z-.072*s],q=[0,3.927,z],t=[0,3.853,z+.072*s];
      k.face(a,p,q,b,brick);k.face(b,q,t,c,0xc05a41);
    }
  }
}

export function* details(k,site,land){
  const r=site.angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
  for(const [i,[,,,,x,z,angle,span,d,n,floors]] of rows.entries()){
    const a=angle*Math.PI/180,w=span/floors.length;
    for(const [j,h] of floors.entries()){
      const off=(j+.5)*w-span*.5;
      const u=x-site.x+off*Math.cos(a),v=z-site.z+off*Math.sin(a);
      k.place(c*u+s*v,h-site.y,c*v-s*u,angle-site.angle);
      if(!i)walk(k,land,c*u+s*v,c*v-s*u,h-site.y,a-r,d*.5,j);
      if(n===1){
        rolls(k,d*.5,w,floors.length===1);
        fence(k,d*.5,w,i*5+j);
      }
      const door=d*.5+(n===1?0:.699);
      for(const t of [-1,1]){
        k.front(.291*t,1.545,door+.139,.483,.87,0x526673);
        k.front(.291*t,1.817,door+.174,.49,.049,frame);
        k.front(t*.093,.977,door+.172,.062,.262,0xbda16c);
      }
      for(let f=0;f<n;f++){
        for(const q of [-.386,-.206,.206,.386]){
          const y=.834+2.822*f;
          sash(k,w*q,y,d*.5,w<13?1.321:1.69);
          if(n===1)continue;
          k.front(w*q,y+1.89,d*.5+.072,1.979,.472,0xc96b58);
          k.front(w*q,y+.373,d*.5+.191,1.752,.069,chalk);
          if(f===1&&q===(i%2?-.386:.386))terrace(k,w*q,y-.789,d*.5,2.319);
        }
      }
      yield;
    }
  }
  k.place(0,0,0,0);
}
