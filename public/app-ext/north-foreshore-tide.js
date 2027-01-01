import {shaft,path} from './north-pegae-tube.js';

const {sin,cos,PI}=Math;
function star(k,x,z,scale,ground){
  const violet=0x8a4867,ink=0x673652;
  const p=(angle,r,y)=>[
    x+r*scale*cos(angle),ground(x+r*scale*cos(angle),z+r*scale*sin(angle))+scale*y-.001,
    z+r*scale*sin(angle)
  ];
  const center=p(0,0,.217);
  for(let i=0;i<5;i++){
    const a=i*PI*.4-.26,b=a+.18*sin(i*1.68);
    const l=p(a-.627,.313,.064),r=p(a+.627,.311,.066);
    const tip=p(b,1.034+.08*cos(a),.041),mid=p(a,.51,.18);
    const low=p(a-.147,.611,.055),high=p(a+.147,.605,.048);
    k.face(l,low,mid,center,violet);
    k.face(r,high,mid,center,ink);
    k.face(mid,low,tip,null,violet);
    k.face(mid,high,tip,null,ink);
    path(k,[center,mid,tip],.0033,0xe6aeb2,3);
    for(const w of [l,r]){
      const [u,y,v]=w;
      k.box(u,y+.002,v,.007,.005,.006,0xebc8b3);
    }
  }
}
function crab(k,x,z,ground){
  const scale=.812,shell=0x713f32,leg=0x774630;
  const p=(u,h,v)=>[x+u*scale,ground(x+u*scale,z+v*scale)+(h-.008)*scale,z+v*scale];
  const center=p(0,.067,0);
  const edge=i=>p(.068*cos(i*PI/4),.033,.052*sin(i*PI/4));
  for(let i=0;i<8;i++){
    const a=edge(i),b=edge(i+1);
    k.face(a,b,center,null,i%3?shell:0x985944);
    k.face(a,b,p(0,.011,0),null,0x382b21);
  }
  for(const f of [-1,1]){
    k.box(...p(.029*f,.057,.037),.009,.011,.008,0x1a160f);
    for(let i=0;i<4;i++){
      const a=p(.042*f,.037,.018-.014*i);
      const b=p((.09-.004*i)*f,.049,.012-.025*i);
      const c=p((.131-.014*i)*f,.006,.018-.042*i);
      shaft(k,a,b,.0074,leg,4,.005);
      shaft(k,b,c,.006,leg,4,.0025);
    }
    const claw=p(.063*f,.046,.085);
    shaft(k,p(.042*f,.038,.009),p(.094*f,.038,.061),.013,shell,5);
    shaft(k,p(.094*f,.038,.061),claw,.014,leg,6,.022);
    for(let i=0;i<2;i++)shaft(k,claw,p((.022+i*.019)*f,.048,.116),.012,0xba7050,4,.003);
  }
}

// The exposed edge of the shoal, between the pebbles.
export function tide(k,rnd,ground){
  star(k,.093,.195,.117,ground);
  star(k,-4.307,.09,.084,ground);
  crab(k,-.285,.083,ground);
  crab(k,2.444,.139,ground);
  for(let j=0;j<42;j++){
    const x=-12.1+29.11*rnd(),z=.11+.103*rnd();
    if(x>=-.532&&x<.297)continue;
    const c=j%3===0?0xc7b996:0xe3d3bb,r=.017+.041*rnd();
    const at=i=>[x+r*cos(i*.71),ground(x+r*cos(i*.71),z+r*sin(i*.71))+.002,z+r*sin(i*.71)];
    for(let i=0;i<4;i++)k.face([x,ground(x,z)+r*.24,z],at(i),at(i+1),null,c);
  }
  for(let j=0;j<18;j++){
    const x=-13.58+31.12*rnd(),z=.046+.144*rnd(),y=ground(x,z)-.007;
    if(x>=-.643&&x<.327)continue;
    for(let i=0;i<5;i++){
      const a=2*PI*rnd(),r=.086+.116*rnd();
      const at=(length,w,h)=>{
        const u=r*length*cos(a)-w*sin(a),v=r*length*sin(a)+w*cos(a);
        return [x+u,ground(x+u,z+v)+h-.011,z+v];
      };
      const l=at(.493,-.015,.046),m=at(.482,.013,.031);
      k.face([x,y,z],l,m,null,0x524b27);
      k.face(l,m,at(1,.027,.021),at(1,.01,.02),i%2?0x818033:0x655729);
    }
  }
}
