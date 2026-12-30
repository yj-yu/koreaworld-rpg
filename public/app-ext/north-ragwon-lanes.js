import {setts,grill} from './north-ragwon-paint.js';
import {bend} from './north-ragwon-quay.js';

// Let the narrow northern lane end at the mapped residential road.
// Give the other side access to all three rows of houses.
export function* lanes(k,land,deck){
  const streets=[
    [[21.61,55.07],[21.61,-36],[22,-39],[26,-42],[30,-43],[57,-43],[63,-42],[68,-39],[71,-34]],
    [[-53,16.14],[19.14,16.14]],
    [[24.08,16.14],[59,16.14],[66,17.3],[74,20.3],[98,23.3],[109,25.1]],
    [[-22.91,-14.58],[19.14,-14.58]],
    [[24.08,-14.58],[58.52,-14.58],[63,-17.02],[70.78,-32.47]],
    [[-20.95,52.94],[-20.95,18.61]],
    [[73.1,58.1],[73.1,22.75]]
  ];
  for(const [i,line] of streets.entries()){
    function corner(j){
      const [u,v]=line[j],r=line[j+1]||line[j],p=line[j-1]||line[j];
      const a=Math.atan2(r[1]-p[1],r[0]-p[0]);
      return [u,v,-Math.sin(a),Math.cos(a)];
    }
    for(let j=1;j<line.length;j++){
      const a=corner(j-1),b=corner(j),n=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/3.4);
      const point=(f,s,h)=>{
        const x=a[0]+a[2]*s+(b[0]-a[0]+(b[2]-a[2])*s)*f;
        const z=a[1]+a[3]*s+(b[1]-a[1]+(b[3]-a[3])*s)*f;
        return [x,land(x,z)+h,z];
      };
      const dark=i===0||i===5||i===6;
      for(let t=0;t<n;t++){
        const strip=(u,v,h,c,art)=>{
          const q=[point(t/n,u,h),point(t/n,v,h),point((t+1)/n,v,h),point((t+1)/n,u,h)];
          k.face(...q,c,art);deck.top(...q);
        };
        const y=dark?.117:.089;
        strip(-2.23,2.23,y,dark?0x545860:0xe7e2d5,dark?null:setts);
        for(const s of [-1,1])strip(s*2.23,s*2.47,y,0xc7b9a3);
        if(t%6===5)yield;
      }
    }
    yield;
  }
  for(const x of [-39.6,-21,0,19,52.5,75,93.75]){
    const v=bend(x)+3.751,y=land(x,v)+.12;
    k.face([x-.44,y,v+.185],[x+.44,y,v+.185],[x+.44,y,v-.185],
      [x-.44,y,v-.185],0x575457,grill);
  }
}
