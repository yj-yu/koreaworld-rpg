import {shaft} from './north-pegae-tube.js';
import {deep,paint,pearl,hot,stop} from './north-sokhyon-paint.js';

const enamel=0x2f6978,rail=0x49575a,seat=0xa46a43;
export function shelter(k,gl,ground,solid){
  const x=-2.413,z=1.211,y=ground(x,z);
  // A shallow arched roof above the waiting bench. The windscreen
  // stops short of the ends. Both sides are open.
  for(const d of [-1,1]){
    const u=x+d*2.149;
    const h=ground(u,z+.64);
    k.box(u,h+.146,z+.64,.265,.374,.264,0xb1aaa1);
    k.box(u,(h+y)*.5+1.284,z+.64,.136,2.499+y-h,.137,enamel);
    k.box(u,y+2.18,z,.117,.117,1.793,rail);
    shaft(k,[u,y+1.644,z+.64],[u,y+2.193,z-.457],.056,enamel,4);
    for(const m of [-.8,.86])k.box(u,y+2.297,z+m,.126,.194,.092,enamel);
  }
  k.box(x,y+1.935,z+.64,4.41,.142,.129,enamel);
  k.box(x,y+.588,z+.64,4.41,.116,.134,enamel);
  for(let i=-1;i<=1;i++)k.box(x+i*1.076,y+1.27,z+.64,.078,1.31,.069,pearl);
  gl.front(x,y+1.242,z+.64,4.258,1.379,0x669b94);
  solid(x,z+.64,2.206,.082,2.496);
  for(const m of [-1,0,1]){
    const u=x+m*1.512,b=z+.23;
    k.box(u,y+.204,b,.139,.596,.435,rail);
    k.box(u,y+.684,b+.177,.076,.611,.058,deep);
  }
  for(let i=0;i<4;i++)k.box(x,y+.512,z-.013+i*.126,3.496,.051,.109,seat);
  for(let i=0;i<2;i++)k.box(x,y+.763+i*.151,z+.355,3.496,.119,.064,seat);
  solid(x,z+.211,1.751,.252,1.065);
  const point=(u,t)=>[x+u,y+2.665-.281*t*t,z+t];
  for(let i=-5;i<5;i++){
    const a=.204*i,b=a+.204;
    k.face(point(-2.531,a),point(-2.531,b),point(2.531,b),point(2.531,a),0x49889c);
    for(const d of [-1,1])shaft(k,point(d*2.531,a),point(d*2.531,b),.065,enamel,4);
    for(let j=-3;j<=3;j++){
      const x=.651*j;
      shaft(k,point(x,a),point(x,b),.021,0x76aab6,4);
    }
  }
  for(const f of [-1,1]){
    k.box(x,y+2.312,z+f*1.019,5.151,.183,.105,enamel);
    k.box(x,y+2.309,z+f*1.076,5.124,.054,.016,pearl);
    k.front(x,y+2.32,z+f*1.113,.79,.377,0xffffff,f>0?stop:[403,4,-107,54]);
  }
  k.box(x,y+2.328,z,1,.441,2.167,enamel);
  k.box(x,y+2.505,z,1.259,.065,2.217,paint);
  marker(k,ground,solid,7.739,1.816);
}

function marker(k,ground,solid,x,z){
  const h=ground(x,z);
  solid(x,z,.204,.204,2.658);
  k.box(x,h+.169,z,.416,.327,.387,0xadab9f);
  shaft(k,[x,h+.31,z],[x,h+2.63,z],.052,enamel,7);
  for(let j=0;j<4;j++)shaft(k,[x,h+.414+j*.196,z],[x,h+.514+j*.196,z],.059,paint,7);
  k.box(x,h+2.154,z,.641,.936,.115,pearl);
  k.box(x,h+2.561,z,.659,.163,.124,hot);
  for(const d of [-1,1]){
    k.front(x,h+2.279,z+d*.062,.539,.301,0xffffff,d>0?stop:[403,4,-107,54]);
    k.box(x,h+1.904,z+d*.061,.537,.279,.013,paint);
    // A pictogram remains legible when the stop name is too small.
    const v=z+d*.074;
    k.box(x,h+1.892,v,.326,.125,.009,enamel);
    for(const f of [-1,1]){
      shaft(k,[x+.089*f,h+1.812,v],[x+.089*f,h+1.812,v+d*.009],.028,enamel,8,.027,true);
      shaft(k,[x+.024*f,h+1.946,v],[x-.089+.035*f,h+2.007,v],.008,enamel,5);
    }
    for(let j=-2;j<=2;j++)k.box(x+j*.06,h+1.913,v+.009*d,.045,.041,.009,paint);
  }
}
