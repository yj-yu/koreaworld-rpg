import homes from './north-homes.js';
import {mason} from './north-rajin-masonry.js';
import {row,site} from './north-taechon-row.js';
import {gallery} from './north-taechon-gallery.js';

export default Object.assign(draw,homes);

const corners=[
  [28,-130816.6,-260844.91,-130805.7,-260806.41,-130792.4,-260809.91,-130803.2,-260848.41],
  [12,-130804.2,-260802.2,-130792,-260764.5,-130778.1,-260768.7,-130790.3,-260806.41],
  [28,-130760.9,-260842.41,-130744.6,-260793.7,-130731.7,-260797.7,-130748,-260846.41],
  [28,-130778,-260894.2,-130764.7,-260850.41,-130750.7,-260854.41,-130764,-260898.2]
];

export function match({k,flags,h,hEst,pts}){
  if(k!==1||!hEst||h!==10||pts.length!==8)return -1;
  return corners.findIndex(([tag,...p])=>tag===flags&&p.every((v,i)=>Math.abs(pts[i]-v)<.034));
}

function draw(...args){
  const i=match(args[0]);
  if(i<0)return homes(...args);
  const m=mason(site(i),args),[,,,w,d,,n,paint,rail]=row[i];
  const chalk=0xebe7db,base=0x817c76;
  m.block(0,-1,-d/2,w,1.087,d,base);
  m.block(0,.084,-d/2-.06,w,3.113,d-.12,paint);
  m.block(0,.066,-d/2-.022,w+.115,.361,d+.044,base);
  m.block(0,3.147,-d/2-.452,w,6.505,d-.904,chalk);
  for(const y of [3.046,6.207,9.366]){
    m.block(0,y,-d/2,w+.275,.209,d+.295,paint);
  }
  m.block(0,9.59,-d/2,w+.58,.213,d+.696,chalk);
  m.block(0,9.789,-d/2,w+.29,.147,d+.418,0x888987);
  for(const sign of [-1,1]){
    const x=sign*w*.288;
    m.block(x,9.913,-d*.69,3.087,1.016,2.235,paint);
    m.block(x,10.89,-d*.69,3.342,.136,2.534,0x9c9a8d);
  }
  gallery(m,w,n,paint,rail);
  for(let j=0;j<3;j++){
    const y=.78+j*3.127;
    for(let a=0;a<n*2;a++){
      m.pane(((a+.5)/(n*2)-.5)*w,y,-d-.051,1.69,1.481,0x4c5b61,-1);
    }
    for(const side of [-1,1])for(const v of [.27,.51,.746]){
      m.pane((w*.5+.064)*side,y,-d*v,1.33,1.48,0x5b6568,0,-side);
    }
  }
  m.hit(0,-d/2,w,d,9.94);
  if(args[2]){
    // Preserve the exact mapped wall contact even on a skewed lot.
    const {pts}=args[0],b=args[3].at(-1);
    b.pts=new Float32Array(pts);
    const xs=pts.filter((_,j)=>!(j%2)),zs=pts.filter((_,j)=>j%2);
    b.x0=Math.min(...xs);b.x1=Math.max(...xs);
    b.z0=Math.min(...zs);b.z1=Math.max(...zs);
  }
  return true;
}
