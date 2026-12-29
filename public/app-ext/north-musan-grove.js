import {rod} from './north-moorings.js';

const {cos,sin,PI}=Math;
const bark=0x674d3c,moss=0x485330;
function crown(k,x,y,z,w,h,ink,n,flat=.56){
  const ring=(i,t)=>{
    const a=i*2*PI/n;
    const radius=t?flat:1;
    return [x+w*radius*cos(a),y+h*(t?.32:-.26)+.06*sin(i*4),z+w*radius*sin(a)];
  };
  for(let i=0;i<n;i++){
    const a=ring(i,0),b=ring((i+1)%n,0),c=ring((i+1)%n,1),d=ring(i,1);
    k.face(b,a,d,c,ink,null,.49);
    k.face(d,c,[x,y+h*.48,z],null,ink,null,.88);
    k.face(a,b,[x,y-h*.55,z],null,moss);
  }
}

// Individual fans of needles let light through the lowest boughs.
// The patches of soil are level with the stone kerbs along the street.
function pine(k,x,z,index){
  const f=.85+.12*(index%4);
  const y=3.85*f;
  k.barrel(x,z,[[.16,.171,bark],[1.2,.108,bark],[y,.045]],7);
  for(let i=0;i<7;i++){
    const a=i*2.513+index*.97;
    const l=f*(1.27-i*.123),u=x+l*cos(a),v=z+l*sin(a);
    const h=(1.64+i*.299)*f;
    rod(k,[x,h-.387,z],[u,h,v],.048,bark);
    crown(k,u,h+.197,v,.807*f,.899*f,i%3?0x3b5943:0x526848,6,.45);
  }
  crown(k,x,y,z,.872*f,1.13*f,0x526545,6,.42);
}

function verge(k,x,z,w,d){
  k.box(x,.179,z,w,.124,d,0xc7c3b4);
  k.box(x,.232,z,w-.26,.054,d-.26,0x85815d);
}

export function* grove(k,block){
  for(const [start,end,z] of [[-23.12,-5.772,1.498],[5.91,13.194,1.48],
    [31.648,34.676,1.476],[14.59,18.12,1.16]]){
    const w=end-start,u=start+w*.5;
    verge(k,u,z,w,1.76);
    for(let i=0;i<Math.floor(w/1.367);i++){
      const x=start+1.02+1.46*i;
      if(x>end-.23)continue;
      const s=.41+.027*(i%4);
      k.barrel(x,z,[[.246,.067,bark],[.527,.032]],5);
      crown(k,x,.649,z,s,.586,i%3?0x47522f:0x5e642e,8,.78);
    }
    block(u,z,w-.06,1.54,.85);
    yield;
  }
  const crowns=[];
  for(const sign of [-1,1]){
    if(sign>0){
      verge(k,14.561,29.141,13.128,4.063);
      verge(k,28.758,29.141,9.448,4.063);
    }else verge(k,-20.74,29.141,25.51,4.063);
    for(let i=0;i<6;i++){
      const x=sign>0&&i===3?24.947:sign*(10.113+4.13*i),z=29.12+.339*sin(i*2.679);
      if(i%2===0)pine(k,x,z,sign+i+2);
      else{
        k.barrel(x,z,[[.192,.143,bark],[2.124,.092,bark],[4.736,.033]],7);
        for(let j=0;j<7;j++){
          const a=j*2.47+sign,h=2.014+j*.241;
          const u=x+cos(a)*.855,v=z+sin(a)*.833;
          rod(k,[x,h,z],[u,h+.759,v],.044,bark);
          rod(k,[u,h+.759,v],[u+.294,h+1.41,v-.22],.02,bark);
          rod(k,[u,h+.759,v],[u-.289,h+1.16,v+.12],.021,bark);
        }
        crowns.push([x,z]);
      }
      block(x,z,.277,.277,3.47);
      yield;
    }
  }
  return crowns;
}

export function* leaves(k,trees){
  for(const [x,z] of trees){
    for(let i=0;i<4;i++){
      const a=1.59*i;
      crown(k,x+.674*cos(a),3.82+.493*sin(1.833*i),z+.58*sin(a),1.091,2.28,i%2?0x60753b:0x6b7840,7);
    }
    crown(k,x,5.061,z,1.25,2.19,0x75854a,7);
    yield;
  }
}
