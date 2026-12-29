// Two layered junipers and the narrow flower borders at the entrance.
// Foliage and flower colours vary slightly between the two beds.
import {leaves} from './north-jangsusan-ink.js';

const {PI,sin,cos,hypot}=Math,tau=PI*2;
const bark=0x543b2e,limb=0x604639,soil=0x554838,red=0xbb735c;
const cement=0xc1b6a5,stone=0x8d877c,rim=0xddd8c6;
const needles=[0x3c5b42,0x566e4e,0x476145,0x53704a,0x3d5c43];
const yew=[0x405135,0x486239,0x57713e,0x6a773e,0x627142];
const hedge=[0x515b33,0x555532,0x5f623b,0x65703c,0x556530];

function branch({face},a,b,r,h,n=5){
  const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2];
  const v=hypot(x,y),l=hypot(v,z);
  const at=(i,p,w)=>{
    const c=w*cos(tau*i/n),s=w*sin(tau*i/n);
    return [p[0]-c*y/v-s*x*z/(l*v),p[1]+c*x/v-s*y*z/(l*v),p[2]+s*v/l];
  };
  for(let i=0;i<n;i++)
    face(at(i,a,r),at(i+1,a,r),at(i+1,b,h),at(i,b,h),i&1?limb:bark,null,.73);
}

// The broad low crown is not a cone. Low sprays rise and fork away
// from three trunks. Keep a dark band of needles beneath each fan.
function fan({face},x,y,z,w,h,d,ink,seed,n=8){
  const t=seed*.427;
  const at=(j,r,m)=>{
    const a=t-j*tau/n,s=sin(a),c=cos(a);
    const p=r*(1+.109*sin(3*a+t)+.042*cos(5*a));
    const v=m+r*.157*sin(a*3-2.823*t);
    return [x+w*c*p,y+h*v,z+d*s*p];
  };
  for(let i=0;i<n;i++){
    const j=i+1,col=ink[(i+seed)%ink.length];
    const a=at(i,1,-.187),b=at(j,1,-.187);
    const p=at(i,.702,.557),q=at(j,.702,.557);
    face([x,y-h*.821,z],b,a,null,ink[0],null,.61);
    face(a,b,q,p,col,null,.71);
    face(p,q,[x,y+h,z],null,col);
    const r=t-(i+.5)*tau/n;
    const tall=ink===yew;
    const slope=.197+.163*sin(t+i*5.476),f=1.017+.174*sin(7*r);
    const point=(k,v)=>[
      x+w*((.883+v*slope)*cos(r)+.491*k*f*sin(r)),
      y+h*(-.653+v*(tall?2.038:1.706)*f+.205*k*cos(5*r)),z+d*((.883+v*slope)*sin(r)-.491*k*f*cos(r))];
    face(point(-1,0),point(1,0),point(1,1),point(-1,1),col,leaves,.67);
  }
}

function* juniper(kit,k){
  const x=k*8.362,z=k>0?8.638:8.329;
  const low=[x,-.188,z],fork=[x+.085*k,.469,z+.151];
  branch(kit,low,fork,.202,.135,7);
  for(const i of [-1,0,1]){
    const a=x+k*i*1.172,b=z-.641+i*i*.462;
    const elbow=[a,.729+.208*i,b];
    const crown=[a+k*(i*.626+.161),1.143+.467*i,b+.452];
    branch(kit,fork,elbow,.124,.082);
    branch(kit,elbow,crown,.094,.051);
    for(let j=0;j<4;j++){
      const r=j*2.399+i*1.26+k;
      const u=crown[0]+cos(r)*.877,v=crown[2]+sin(r)*.788;
      const y=crown[1]+j*.173,tip=[u,y,v];
      branch(kit,elbow,tip,.043,.021,4);
      fan(kit,u,y,v,.991-.034*j,.413+.027*j,.698,needles,i*16+j+38+k);
    }
    fan(kit,crown[0]+k*.169,crown[1]+.871,crown[2],.76,.49,.694,needles,31+i+k);
    yield;
  }
}

export function* beds(kit,bound){
  const {box,front}=kit;
  const petals=[];
  for(const k of [-1,1]){
    // A long low curb follows the lower edge of the terrace.
    const u=k*11.851;
    box(u,-.603,6.549,10.355,1.173,7.082,red);
    box(u,-.048,6.528,10.129,.11,6.877,soil);
    box(u,.014,10.074,10.434,.073,.207,cement);
    for(const j of [-1,1])box(u+j*5.139,.018,6.568,.138,.061,7.044,cement);
    box(u,-.838,10.673,10.349,.774,1.143,stone);
    box(u,-.471,10.636,10.151,.081,1.043,soil);
    box(u,-.421,11.195,10.392,.074,.191,rim);
    for(let j=-5;j<=5;j++)front(u+j*.938,-.676,11.251,.031,.47,cement);
    bound(u,7.13,0,5.163,4.118,1.392);
    yield* juniper(kit,k);
    for(let i=0;i<6;i++){
      const x=k*(10.967+i*1.037),v=8.291+.433*sin(i*3.14+.637*k);
      branch(kit,[x,-.052,v],[x+.02,.594,v],.057,.036);
      fan(kit,x,.482+.083*sin(i+k),v,.61,.579,.58,yew,71+i+k,7);
    }
    for(let i=0;i<19;i++){
      const x=k*(7.128+i*.516),y=-.309+.053*cos(i*13.57),z=10.683+.09*sin(i);
      fan(kit,x,y,z,.368,.24,.302,hedge,i+7+k,6);
      for(let j=0;j<4;j++){
        const a=i*2.39996+j*1.67;
        petals.push([x+.217*cos(a),y+.199+.052*sin(a*7),z+.204*sin(a)]);
      }
      if(i%6===0)yield;
    }
  }
  return petals;
}

export function flowers({face},petals){
  for(const [j,[x,y,z]]of petals.entries()){
    const r=.043+.012*cos(j*5.317),stem=0x557036;
    const angle=j*2.399,tilt=.614+.382*sin(j*9.38),rise=cos(tilt);
    const head=j%11===4?0xf28461:j%7===6?0xb73832:0xdc4031;
    const p=[x,y+.011,z],tip=[x,y+.021,z-.013];
    const lo=[x-.031,y-.239,z-.034];
    const edge=(a,w)=>{
      const u=r*w*cos(a),v=r*w*sin(a),h=r*(w-.55)*.651;
      return [x+u,y+h*rise+v*sin(tilt),z+h*sin(tilt)-v*rise];
    };
    face(lo,[lo[0]+.018,lo[1],lo[2]],p,null,stem);
    face(lo,p,[lo[0]-.008,lo[1],lo[2]+.023],null,stem);
    for(let k=0;k<5;k++){
      const a=k*tau/5+angle;
      const l=edge(a,.667),v=edge(a+PI/5,1.245),u=edge(a+tau/5,.667);
      face(p,l,v,null,k%3?head:0xeb644a);
      face(p,v,u,null,head);
      if(k===2)face(l,u,tip,null,0xe7b34a);
    }
  }
}
