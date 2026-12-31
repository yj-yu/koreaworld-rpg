import {sides} from './north-onjong-plots.js';
import {pine} from './north-onjong-paint.js';

const rubber=0x22252a,tyre=0x2c3031,tread=0x373938,steel=0x787c71;
const green=0x525f41,black=0x2a3029;

export function axle(k,s,x,z,pair){
  const profile=[
    [-.184,.322,black],[-.184,.459,rubber],[-.135,.507,tread],
    [.124,.507,rubber],[.185,.466,tyre],[.209,.347,rubber],
    [.203,.298,steel],[.222,.247,black],[.184,.22,green],
    [.218,.137,steel],[.241,.096,black]
  ];
  function point(i,j){
    const a=i*Math.PI/8,[off,r]=profile[j];
    return [s*(x+off),.507+r*Math.cos(a),z+r*Math.sin(a)];
  }
  for(let i=0;i<16;i++){
    for(let j=0;j+1<profile.length;j++){
      k.face(point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1),
        profile[j][2],null,j===2&&i%2?.71:.91);
    }
    k.face(point(i,10),point(i+1,10),[s*(x+.241),.507,z],null,black);
    if(!(i%2)){
      const a=i*Math.PI/8;
      k.box(s*(x+.226),.507+.173*Math.cos(a),z+.173*Math.sin(a),.035,.042,.041,0xb5b196);
    }
    if(pair)k.face([s*(x-.445),...point(i,2).slice(1)],[s*(x-.445),...point(i+1,2).slice(1)],
      point(i+1,2),point(i,2),rubber);
  }
  k.box(.63*s,.524,z,.903,.192,.168,black);
  k.box(s*.92,.603,z-.683,.493,.64,.07,rubber);
}

export function body(k,front,rear){
  for(const s of sides){
    k.box(s*.54,.734,0,.227,.328,6.86,black);
    k.box(s*.86,.716,-.198,.514,.449,1.186,green);
    for(const j of [-.628,.215])k.box(s*.874,.724,j,.538,.453,.065,steel);
    k.box(s*.874,1.118,front,.656,.17,1.277,green);
    k.box(s*.93,1.063,rear,.551,.077,1.235,black);
  }
  k.box(0,1.169,-1.482,2.429,.173,4.281,0x654d39,pine);
  k.box(0,.792,-3.57,2.283,.178,.146,steel);
  k.box(0,.68,3.589,2.432,.211,.19,0x565f58);
}
