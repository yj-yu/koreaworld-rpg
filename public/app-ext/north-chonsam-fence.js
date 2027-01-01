import {white,door,verge} from './north-chonsam-rows.js';
import {fence,screen} from './north-chonsam-ink.js';

function panels(k,land,u,v,angle,length){
  const r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
  const n=Math.ceil(length/2.96),step=length/n;
  const y=x=>land.ground(u+x*c,v+x*s);
  k.place(u,0,v,angle);
  const cap=0xd6cfbe;
  for(let i=0;i<n;i++){
    const x=i*step,t=(i+1)*step,a=y(x),b=y(t);
    // Split the pierced screen into short panels over the grade.
    const slab=(p,q,w,col)=>{
      const A=[x,a+p,w],B=[t,b+p,w],C=[t,b+q,w],D=[x,a+q,w];
      const L=[x,a+p,-w],R=[t,b+p,-w],S=[t,b+q,-w],T=[x,a+q,-w];
      k.face(A,B,C,D,col,null,.782);
      k.face(R,L,T,S,col,null,.787);
      k.face(D,C,S,T,cap);
    };
    slab(-.198,.224,.118,0xe2dace);
    slab(.699,.781,.109,white);
    const width=Math.max(3,Math.min(9,Math.round(step/.32)));
    for(const side of [-1,1]){
      const z=.038*side;
      k.face([x,a+.214,z],[t,b+.214,z],[t,b+.712,z],[x,a+.712,z],
        white,[fence[0],fence[1],20*width,fence[3]]);
    }
    k.box(x,a+.344,0,.141,.915,.264,white);
  }
  k.box(length,y(length)+.349,0,.151,.912,.27,cap);
  k.place(0,0,0,0);
  land.stop(u+c*length/2,v+s*length/2,length,.219,1.28,angle);
}

function gate(k,land,x,z,s){
  const u=x+s*1.368,y=land.ground(u,z);
  k.place(u,y,z,s>0?-90:90);
  const a=.666*s;
  k.front(a,.521,.007,1.334,.76,white,screen);
  for(const q of [0,1.297*s])k.box(q,.517,0,.054,.825,.076,0x696661);
  k.box(a,.868,0,1.327,.058,.062,0x817e76);
  k.box(1.207*s,.692,.061,.136,.063,.077,0x6f6756);
  k.place(0,0,0,0);
  land.stop(u,z-.664,.081,1.35,1.141);
}

export function* court(k,land,row,i){
  const [,,,u,v,,s]=row;
  const z=verge(u,i),entry=u+door(s);
  for(const side of [-1,1]){
    const x=entry+side*1.424,end=u+side*(i===4?8.87:8.28);
    panels(k,land,Math.min(x,end),z,0,Math.abs(end-x));
    const y=land.ground(x,z);
    k.box(x,y+.44,z,.312,1.144,.344,white);
    k.box(x,y+1.039,z,.369,.088,.407,0xc5c4bd);
    land.stop(x,z,.337,.352,1.069);
    panels(k,land,end,z,-90,side===s?6.58:7.392);
    gate(k,land,entry,z,side);
    yield;
  }
}
