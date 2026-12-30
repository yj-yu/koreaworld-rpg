import {pitch,both,soot} from './north-pujon-pitch.js';

const wall=0xe3dbc8,foot=0x827861,iron=0x45403c;
export function shed(m,q,bottom){
  const {block,face,pane,hit}=m;
  const a=4.412,b=7.524,high=5.637,low=3.271;
  block(0,bottom,0,15.184,.47-bottom,9.024,foot);
  block(0,.438,0,2*b,low-.438,2*a,wall);
  pitch(m,0,0,a,b,low,high,q.id===667?0x8a7d67:0x847863,wall,true);
  // Poles laid along the courses of the split wood roof.
  for(const s of both){
    for(const v of [1.177,2.71,4.323]){
      const level=high-v*(high-low)/a;
      block(0,level+.016,v*s,16.434,.134,.185,soot);
    }
    const x=s*(b+.114);
    for(const z of [-2.726,1.998]){
      pane(x,1.526,z,1.247,.877,0x4e5551,0,-s);
      for(const t of [-.34,0,.34])block(x+s*.065,1.477,z+t,.122,1.034,.066,iron);
    }
    for(const t of [-1,1])block(7.376*s,.388,4.309*t,.232,2.896,.356,soot);
    block(1.089*s,.137,-4.512,2.123,2.892,.214,0x78573a);
    block(1.087*s,1.013,-4.641,2.171,.142,.151,iron);
    for(const z of [-2.087,2.087]){
      const x0=s*(b+.124);
      const pt=(y,v)=>[x0,y,z-s*v];
      face([pt(3.123,-.458),pt(3.123,.458),pt(3.772,0)],iron);
    }
  }
  block(0,2.953,4.378,15.34,.204,.208,soot);
  block(0,2.938,-4.457,4.669,.297,.573,soot);
  hit(0,0,b*2,a*2,high);
}
