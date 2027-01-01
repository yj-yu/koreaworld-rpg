import {stand,spray,bark} from './north-songgok-palette.js';
import {rod} from './north-moorings.js';

const {sin,cos,PI}=Math,white=0xffffff;
// Alternate crowns in the distance. At the foot of the rows
// build the leader, spurs and cuts in three dimensions.
function card(k,x,h,z,a,w,y,art,tilt=0,col=white){
  const u=w*.5*cos(a),v=w*.5*sin(a),l=tilt*sin(a),r=tilt*cos(a);
  k.face([x-u,h,z-v],[x+u,h,z+v],[x+u+l,h+y,z+v-r],[x-u+l,h+y,z-v-r],col,art,.868);
}
function crown(k,x,y,z,w,a,t){
  card(k,x,y,z,a,w*1.062,w,stand,0,t);
  card(k,x,y,z,a+1.576,w*.977,w*.968,stand,0,t);
}
function stock(k,x,h,z,j){
  const p=(i,u,y,d)=>[x+y*.036+u*cos(i*PI/3),h+y,z-y*.048+d*sin(i*PI/3)];
  for(let i=0;i<6;i++){
    const a=p(i,.137,-.103,.141),b=p(i+1,.137,-.103,.141);
    const c=p(i+1,.093,.69,.095),d=p(i,.093,.69,.095);
    k.face(a,b,c,d,0xd9d6bc,null,.774);
    k.face(d,c,p(i+1,.043,j,.05),p(i,.043,j,.05),0xaca090,bark);
  }
}
function spur(k,x,y,z,w,rand,fruit){
  const a=rand()*6.283;
  for(let i=0;i<7;i++){
    const t=a+i*2.401,d=sin(t),c=cos(t),r=w*(.399-i*.038)*(.896+.191*rand());
    const h=y+w*(.276+i*.051),b=h+.295+rand()*.565;
    const p=[x+.056,h,z-.056];
    const q=[x+.542*r*c,h+.278,z+.542*r*d];
    const u=x+r*c,v=z+r*d;
    rod(k,p,q,.048,0x735238);
    rod(k,q,[u,b,v],.031,0x78573f);
    rod(k,q,[u-.392*d,b+.204,v+.392*c],.021,0x6c5038);
    if(i%2===0)fruit.push([u,b-.146,v,t]);
    card(k,u,b-.093,v,t+1.316,1.476,.646,spray,.258);
    card(k,u,b-.054,v,t,1.259,.537,spray,-.251);
    card(k,q[0],h+.057,q[2],t+.64,1.284,.537,spray,-.279);
    card(k,u-.231*d,b-.142,v+.231*c,t+.272,1.288,.464,spray,-.564);
  }
}

export function orchardTree(k,x,y,z,w,rand,level,fruit){
  const a=rand()*6.283;
  const colour=rand()<.5?0xe0f0e4:0xfff9df;
  if(!level){
    crown(k,x,y-.078,z,w,a,colour);
    return;
  }
  if(level===1){
    crown(k,x,y-.071,z,w,a,colour);
    rod(k,[x,y-.08,z],[x+.024,y+.721,z-.048],.079,0xe2dbbf);
    for(let i=0;i<4;i++){
      const b=a+1.57*i,d=w*.238;
      card(k,x+cos(b)*d,y+w*(.293+i*.079),z+sin(b)*d,b+1.108,w*.62,.939,spray,.476);
    }
    return;
  }
  stock(k,x,y,z,w*.722);
  spur(k,x,y,z,w,rand,fruit);
  crown(k,x,y+.274,z,w*.733,a,0xe3e8cf);
}
// A flatter base, shoulders above the equator and a recessed eye.
// Use a separate short stem on each side of the fruiting spur.
export function pom(k,u,h,v,r,t,gold){
  const point=(i,a,b)=>[u+r*a*cos(i*PI/3+t),h+r*b,v+r*a*sin(i*PI/3+t)];
  const colour=gold?0xf4b83b:0xe34324;
  const top=gold?0xffdf73:0xf37037;
  for(let i=0;i<6;i++){
    const a=point(i,.661,-.803),b=point(i+1,.661,-.803);
    const c=point(i+1,1,.249),d=point(i,1,.249);
    const l=point(i,.736,.786),m=point(i+1,.736,.786);
    k.face(a,b,c,d,colour,null,.658);
    k.face(d,c,m,l,top,null,.718);
    k.face(l,m,[u,h+.591*r,v],null,gold?0xe9a835:0xbd4628);
    k.face(b,a,[u,h-.859*r,v],null,gold?0xbc5a19:0x912715);
  }
}
export function cluster(k,[x,y,z,t]){
  for(let n=0;n<2;n++){
    const d=sin(t+n*3.45),a=cos(t+n*3.45);
    const u=x+a*.079,v=z+d*.091,h=y-.059*n+.016*d;
    pom(k,u,h,v,n?.054:.062,t,t>10&&n);
    const dx=d*.008,dz=-a*.008;
    k.face([u-dx,h+.028,v-dz],[u+dx,h+.028,v+dz],
      [x+dx,y+.151,z+dz],[x-dx,y+.151,z-dz],0x624425);
    k.face([x-.02*a,y+.094,z-.017*d],[x+.043*d,y+.123,z-.043*a],
      [x-.171*a,y+.096,z-.176*d],[x-.033*d,y+.104,z+.039*a],0x688135);
  }
}
