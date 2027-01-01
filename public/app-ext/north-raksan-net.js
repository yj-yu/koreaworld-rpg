import {rod} from './north-moorings.js';

const patch=[453,71,32,48],oak=0x71553d,cord=0x54493a;
export function web(g){
  g.save();
  g.clearRect(451,68,36,54);
  g.strokeStyle='#d2e0db';g.lineWidth=1.493;
  g.beginPath();
  for(let j=0;j<=10;j++){
    const a=8*j;
    const u=Math.max(0,a-48),v=Math.min(32,a);
    g.moveTo(453+u,71+a-u);g.lineTo(453+v,71+a-v);
    g.moveTo(485-u,71+a-u);g.lineTo(485-v,71+a-v);
  }
  g.stroke();g.restore();
}

// A drying net split into strips sharing the sag of the top rope.
export function net(k,floor,block){
  const x=71.47,z=20.793,r=-.118,w=6.636,angle=r*180/Math.PI;
  const c=Math.cos(r),s=Math.sin(r),ground=u=>floor(x+u*c,z+u*s);
  const h=ground(0);
  k.place(x,h,z,angle);
  for(const d of [-1,1]){
    const u=d*w*.5,y=ground(u)-h;
    k.box(u,y+1.135,0,.129,2.477,.116,oak);
    for(let j=0;j<3;j++)k.box(u,y+2.018+j*.063,0,.148,.047,.157,cord);
    block(x+c*u,ground(u),z+s*u,.151,.154,2.377,angle);
  }
  const get=(j,t)=>{
    const f=j/12,u=(f-.5)*w,a=Math.sin(f*Math.PI);
    const y=ground(u)-h+2.071-.323*a-.158*Math.cos(j*1.459)*t;
    return [u,y-1.412*t,(.127+.063*t)*a+.202*t*Math.sin(j*.843)];
  };
  for(let i=0;i<12;i++){
    const a=get(i,0),b=get(i+1,0);
    rod(k,a,b,.022,cord);
    const c=get(i,1),d=get(i+1,1);
    k.face(c,d,b,a,i%3?0x3b6561:0x41645d,patch);
    rod(k,c,d,.014,cord);
    if(!i||i===11)rod(k,i?b:a,i?d:c,.016,oak);
    if(!i)continue;
    const [u,y,z]=a;
    k.barrel(u,z,[[y-.078,.045,0xa04c22],[y,.075,i%3?0xe38138:0xcfb774],
      [y+.077,.043,0x7b563d]],6);
  }
  block(x,h-.39,z,w,.237,2.492,angle);
  k.place(0,0,0,0);
}
