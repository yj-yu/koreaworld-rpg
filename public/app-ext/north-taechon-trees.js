import {shaft} from './north-pegae-tube.js';
import {petal,spray} from './north-taechon-paint.js';

const {sin,cos,PI}=Math;
const bark=0x624e42, twig=0x514235;

// Keep the lime on the trunks below the first fork. Branch tips are
// also the anchors for the lobes of the summer crown.
export function* stems(k,trees,pots,rand,tips){
  for(const [x,h,z]of trees){
    k.place(x,h,z,0);
    const top=4.614+rand()*1.62,phi=rand()*PI;
    const mid=[.046,top*.706,.052];
    k.barrel(0,0,[[-.156,.194,0xb8b4a3],[.218,.137,0xededdf],[1.153,.101]],7);
    shaft(k,[0,1.132,0],mid,.112,bark,6,.054);
    shaft(k,mid,[.31,top,.116],.06,twig,4,.016);
    const tuft=[];
    for(let j=0;j<6;j++){
      const a=j*2.397+phi,u=cos(a),v=sin(a);
      const d=1.22+rand()*.448,b=1.7+j*.271;
      const high=top*(.68+.048*j+rand()*.089);
      const p=[u*d*.67,(b+high)*.482,v*d*.67],q=[u*d,high,v*d];
      shaft(k,[.018,b,.026],p,.064,bark,4,.041);
      shaft(k,p,q,.043,twig,4,.014);
      shaft(k,p,[u*d*.83-v*.538,high+.291,v*d*.83+u*.538],.035,bark,3,.012);
      shaft(k,q,[u*d*1.196+v*.28,high+.657,v*d*1.196-u*.28],.024,twig,3,.009);
      tuft.push([u*d*.705,high-.094,v*d*.705]);
    }
    tips.push([x,h,z,tuft]);
    yield;
  }
  for(const [x,h,z]of pots){
    k.place(x,h,z,0);
    k.box(0,.233,0,.836,.34,.594,0x624d43);
    k.box(0,.436,0,.975,.199,.691,0x493c36);
    k.box(0,.533,0,.992,.059,.732,0x83624f);
    k.box(0,.566,0,.879,.027,.613,0x48372c);
    for(let j=0;j<8;j++){
      const a=j*2.4;
      shaft(k,[cos(a)*.196,.55,sin(a)*.109],[cos(a)*.481,.857+rand()*.26,sin(a)*.31],.036,bark,3,.012);
    }
  }
}
export function blooms(k,pots){
  for(const [x,h,z]of pots){
    k.place(x,h,z,0);
    for(let j=0;j<12;j++){
      const a=j*2.399,s=sin(a),c=cos(a),u=.537*c,v=.331*s;
      const p=(i,t)=>[u-i*s+t*c*.13,.744+.344*t+.145*c*c,v+i*c+t*s*.13];
      k.face(p(-.318,0),p(.318,0),p(.318,1),p(-.318,1),0xffffff,petal);
      k.face(p(-.288,1),p(.288,1),[u*.236,1.224,v*.23],[u*.23,1.258,v*.238],0xffebef,petal);
    }
  }
}

export function* crowns(k,tips,rand){
  for(const [x,h,z,tuft]of tips){
    k.place(x,h,z,0);
    for(const [u,y,v]of tuft){
      const w=.913+rand()*.398,offset=rand()*3;
      const at=(j,d,h)=>{
        const a=j*PI/3+offset,b=w*d*(1+.117*sin(2*a));
        return [u+b*cos(a),y+w*h+.133*sin(3*a+d*5),v+b*sin(a)];
      };
      const l=[u,y-w*.953,v],r=[u+.173,y+w*1.123,v-.092];
      for(let i=0;i<6;i++){
        const a=at(i,1,-.15),b=at(i+1,1,-.15);
        const c=at(i,.752,.556),d=at(i+1,.752,.556);
        k.face(l,a,b,null,0x4d682f);
        k.face(b,a,c,d,i%2?0x63853b:0x6e8d41,null,.71);
        k.face(d,c,r,null,0x789949);
        const t=offset+(i+.5)*PI/3,flank=i%2;
        function p(spread,h){
          const a=t+spread;
          const len=flank?.787+h*.44:.587+h*.529;
          const height=flank?.28-h*.844:.37+h*.723;
          return [u+cos(a)*w*len,y+w*height,v+sin(a)*w*len];
        }
        k.face(p(-.611,0),p(.611,0),p(.611,1),p(-.611,1),
          flank?0x70914a:0x86a44d,spray,.723);
      }
    }
    yield;
  }
}
