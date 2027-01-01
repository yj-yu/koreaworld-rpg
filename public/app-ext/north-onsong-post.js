import { workshop } from './north-display-kit.js';
import { shaft } from './north-pegae-tube.js';

const iron=0x434849,rim=0x797e7c,cable=0x262a29,glaze=0xf1e5b3;
// Dimensions estimated from the northern streets. Local +X faces the road.
function shaftAndBands(k){
  const point=(i,y,r)=>[Math.cos(i*Math.PI/6)*r,y,Math.sin(i*Math.PI/6)*r];
  for(let i=0;i<12;i++){
    const chip=0xfffefb;
    k.face(point(i+1,-.13,.195),point(i,-.13,.195),point(i,1.42,.176),point(i+1,1.42,.176),
      chip,[i*37,53,37,135],.81);
    k.face(point(i+1,1.42,.176),point(i,1.42,.176),point(i,7.07,.112),point(i+1,7.07,.112),
      chip,[i*37,3,37,50],1);
  }
  k.barrel(0,0,[[7.07,.115,rim],[7.13,.118,iron],[7.16,.078,rim],[7.2,.062,iron]],12);
  for(const y of [6.23,6.88]){
    const r=y>6.5?.127:.136;
    shaft(k,[0,y-.04,0],[0,y+.04,0],r,iron,10);
    k.box(.127,y,0,.077,.113,.144,rim);
    for(const z of [-.079,.079])k.box(.15,y,z,.046,.048,.024,cable);
  }
  // Ceramic bushing with two skirts, strapped junction box and conduit.
  k.box(-.107,6.465,0,.21,.067,.076,iron);
  k.barrel(-.194,0,[[6.495,.026,iron],[6.562,.026,glaze],[6.569,.066,glaze],
    [6.608,.03,glaze],[6.625,.061,glaze],[6.66,.029,iron],[6.71,.023,cable]],7);
  k.box(-.174,2.1,0,.166,.318,.21,iron);
  k.box(-.268,2.1,0,.034,.288,.184,rim);
  k.box(-.274,2.263,0,.072,.022,.226,iron);
  k.box(-.285,2.051,-.054,.016,.038,.03,cable);
  shaft(k,[-.186,2.258,0],[-.13,6.462,0],.014,iron,5);
  for(const y of [2.03,3.37,5.04])shaft(k,[0,y-.016,0],[0,y+.016,0],.191-(y-1)*.012,iron,10);
}

function arm(k){
  // A tangent arc into a shallow rise, then a cast shoe and opal lens.
  const sweep=t=>[.186+1.58*t*t,6.96+2.45*t-1.064*t*t,0];
  const ring=(i,j)=>{
    const t=Math.max(i/12,0),h=2.45-2.128*t,w=3.16*t,L=Math.hypot(w,h);
    const [x,y]=sweep(t),r=.046-.008*t;
    const a=(j+.5)*Math.PI/4,q=Math.cos(a)*r/L;
    return [x+h*q,i<0?6.185:y-w*q,Math.sin(a)*r];
  };
  for(let i=-1;i<12;i++)for(let j=0;j<8;j++){
    k.face(ring(i,j),ring(i+1,j),ring(i+1,j+1),ring(i,j+1),rim,null,.96);
  }
  shaft(k,sweep(1),[2.035,8.373,0],.039,iron,7);
  const edge=(i,h,rx,rz)=>{
    const a=i*Math.PI/6;
    return [2.29+rx*Math.cos(a),8.321+h+.027*Math.cos(a),rz*Math.sin(a)];
  };
  for(let i=0;i<12;i++){
    const rimFace=(h,r,b,H,R,B,col,lit=false)=>{
      const art=lit?[498,80,1,1]:null,p=edge(i+1,h,r,b),q=edge(i,H,R,B);
      k.face(p,edge(i,h,r,b),q,null,col,art);
      k.face(p,q,edge(i+1,H,R,B),null,col,art);
    };
    rimFace(.017,.424,.165,.101,.329,.13,rim);
    rimFace(.101,.329,.13,.126,.168,.075,iron);
    rimFace(-.018,.427,.168,.017,.424,.165,iron);
    rimFace(-.097,.265,.104,-.018,.389,.15,glaze,true);
    k.face(edge(i,-.097,.265,.104),edge(i+1,-.097,.265,.104),[2.29,8.209,0],null,glaze,[498,80,1,1]);
    k.face(edge(i+1,.126,.168,.075),edge(i,.126,.168,.075),[2.29,8.459,0],null,rim);
  }
}

export function lantern(T){
  const k=workshop(T,192,[467,32,0,0]);
  k.place(-2.29,-8.32,0,0);
  shaftAndBands(k);arm(k);
  return k.finish();
}
