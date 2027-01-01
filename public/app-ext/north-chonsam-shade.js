import {source} from './north-kimchaek-kit.js';
import {rod} from './north-moorings.js';
import {rings} from './north-arm-poses.js';

const white=0xeee6d2,wood=0x65543f,bark=0x48392c;
// The older trees stand in the wider bends, not across the gates.
// Small whips on the other side of a yard thin the winter outline.
const posts=[
  [-89.77,10.97,1.472],[-79.11,9.479,.764],[17.439,9.017,1.217],
  [-40.929,6.379,.64],[-34.911,5.184,.853],[15.108,5.636,.67],
  [-90.582,5.933,.761],[36.913,5.531,.834]
];

export function* shade(k,land,buds){
  const {sin,cos}=Math,r=source(31171);
  for(const [i,[x,z,m]] of posts.entries()){
    const y=land.ground(x,z),w=i===0||i===2?.13:.062;
    const point=(a,h,b)=>[x+a*m,y+h*m,z+b*m];
    const lean=r()*.364-.166;
    const ring=(a,h,b,t,c)=>[...point(a,h,b),m*w*t,m*w*t,c];
    rings(k,[ring(0,-.17,0,1.39),ring(0,.31,.019,1,white),
      ring(.039,.657,.012,.893,0xddd7bd),ring(lean,1.217,0,.7,bark),
      ring(lean-.032,1.982,.062,.446,wood),ring(.011,2.64,0,.236,bark)],7);
    land.stop(x,z,m*w*2,m*w*2,2.17*m);
    for(let j=0;j<(i<3?7:5);j++){
      const a=i*.718+j*2.39,t=j*.242;
      const p=point(j<3?lean:lean*.577,1.136+t,0);
      const reach=j>4?.661:1.061;
      const q=point(cos(a)*.566*reach,1.792+t,.388*sin(a));
      rod(k,p,q,w*.319*m,bark);
      for(const s of [-1,1]){
        const b=a+s*(.319+r()*.355);
        const tip=point(cos(b)*reach,2.23+t+r()*.57,.826*sin(b));
        rod(k,q,tip,w*.197*m,wood);
        buds.push([q,tip,b,(i<3?.889:.525)*m]);
      }
    }
    yield;
  }
}
