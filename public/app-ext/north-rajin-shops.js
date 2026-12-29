// Two open counters and an inhabited block on the mapped lane. Keep the
// shared roof above both rooms. Doorways do not have a ground-level hit.
import homes from './north-homes.js';
import {row,arches,bays,piers,pilaster,split} from './north-rajin-form.js';
import {mason} from './north-rajin-masonry.js';
import {flats} from './north-rajin-flats.js';
export default Object.assign(draw,homes);
const {abs,cos,sin,PI,min}=Math;
const jade=0x32c6c0,mint=0x46dfd0,shade=0x218889,sill=0x13777e;
const white=0xf4f6ec,slate=0x718185,cream=0xf8e9d4;

function draw(...args){
  const [{pts,k,hEst,h,flags},,,,base]=args;
  if(k!==0||!hEst)return homes(...args);
  // w1159667062, four vertices. Don't take over a remapped lot.
  if(flags===92&&h===5.5&&pts.length===8&&abs(pts[0]-293119.406)<.07&&
     abs(pts[1]+519743)<.07&&abs(pts[4]-293169.094)<.07&&abs(pts[5]+519738)<.07){
    store(mason(row,args),min(-.41,base-row.y-.12));
    return true;
  }
  if(flags===24&&h===10&&pts.length===10&&abs(pts[0]-293151.313)<.07&&
     abs(pts[1]+519718.906)<.07&&abs(pts[8]-293166.813)<.07&&abs(pts[9]+519719.906)<.07){
    flats(args,base);
    return true;
  }
  return homes(...args);
}

function store(m,bottom){
  const {block,hit,pane}=m;
  const wall=(x,z,w,d,h=4.42,col=jade)=>{
    block(x,bottom,z,w,h-bottom,d,col);
    hit(x,z,w,d,h);
  };
  // Solid back and returns. Recessed plaster, with green below the sill.
  wall(0,-4.557,48.847,.279);
  block(0,.1,-4.381,48.26,4.31,.117,cream);
  block(0,.076,-4.307,48.26,.981,.065,shade);
  for(const s of [-1,1]){
    wall(s*24.267,.027,.29,8.944);
    block(s*24.066,.1,0,.137,4.24,8.69,cream);
    block(24.452*s,.121,0,.101,.627,8.925,sill);
  }
  for(let i=-6;i<=6;i++){
    const x=i*3.57;
    pane(x,1.786,-4.848,2.246,1.4,i%3?0x40636c:0x445462,-1,0);
  }
  wall(split,.025,.204,8.88,4.4,cream);
  block(0,bottom,0,48.52,.079-bottom,9.247,0x988f7d);
  block(0,4.247,-.03,49,.274,9.549,0xccc4ae);
  block(0,4.504,-.06,49.04,.132,9.603,slate);
  for(const s of [-1,1]){
    block(24.31*s,4.59,0,.291,.24,9.52,jade);
  }
  hit(0,0,48.9,9.55,4.636,4.24);

  // Leave the tops of the three arches free of the low roof.
  block(-18.79,4.989,4.624,11.16,1.31,.306,jade);
  block(-9.31,4.152,4.584,7.79,1.316,.315,jade);
  block(7.373,3.406,4.587,25.563,1.81,.318,jade);
  block(22.224,3.241,4.558,4.32,1.211,.298,jade);
  let left=-24.19;
  for(const [x,w,base,top] of bays){
    const a=x-w/2,b=x+w/2;
    wall((left+a)*.5,4.593,a-left,.271,arches.includes(x)||x< -12?5.026:4.273);
    if(base){
      wall(x,4.599,w,.277,base);
    }
    const arched=arches.includes(x);
    if(arched)arch(m,x,top,w/2);
    else block(x,top,4.575,w+.011,4.239-top,.297,jade);
    const y=base?top-.843:2.457;
    if(base){
      // Dark transom above a clear display window.
      block(x,y+.082,4.561,w-.198,top-y-.093,.119,0x334e5b);
    }else{
      block(x,y,4.569,w,top-y,.149,0x42636c);
      hit(x,4.569,w,.231,top,y);
    }
    left=b;
  }
  wall((left+24.176)/2,4.594,24.176-left,.269);
  for(const x of piers){
    const [w,high]=pilaster(x);
    block(x,bottom,4.798,w,high-bottom,.483,x===-5.04?jade:mint);
  }
  for(const [x,w,y] of [[-18.74,10.546,6.06],[-9.46,7.16,5.439],
    [7.422,25.285,4.934],[22.175,3.821,4.256]]){
    block(x,y,4.794,w,.147,.28,shade);
  }
  block(7.401,3.559,4.784,25.136,.183,.106,white);
  block(-9.41,4.851,4.78,7.302,.116,.162,white);
  for(let i=-5;i<=5;i++){
    const x=-18.73+i*.46;
    block(x,6.281,4.619,.253,.646-abs(i)*.03,.381,mint);
  }
}

// Keystones and a recessed fanlight with a separate, pale intrados.
function arch({face},x,y,r){
  const p=(i,r,z)=>[x+cos(i*PI/12)*r,y+sin(i*PI/12)*r,z];
  for(let i=0;i<12;i++){
    const l=p(i+1,r,4.74),b=p(i,r,4.74);
    face([l,b,[b[0],4.992,4.74],[l[0],4.992,4.74]],jade);
    face([p(i,r,4.432),p(i+1,r,4.432),[l[0],4.991,4.432],[b[0],4.991,4.432]],jade);
    face([p(i+1,r,4.532),[x,y,4.532],p(i,r,4.532)],0x386979);
    face([p(i,r,4.706),p(i+1,r,4.706),p(i+1,r-.132,4.706),p(i,r-.132,4.706)],white);
    face([l,b,p(i,r,4.451),p(i+1,r,4.451)],white,true);
  }
}
