// Tongyeong International Concert Hall, coordinates in the original world-aligned frame.
// Heights are relative to the moving ground sample at the centre of the site.
export const apron = [34.8261893,128.4395767,18,'통영국제음악당 서편 보행광장'];
export const plan = {
  low:.36, high:4.2, start:-69, landing:-31, rise:.0825, north:-30.4, south:-3.5,
  stair:-11.75, end:-.75, run:100/256, riser:.16, count:12, width:5.8,
  bridge:[[-22,-34.6],[-15,-17.8],[-10,-21],[-15.5,-34]],
  posts:[[-16.5,-23],[-18.5,-29]],
  west:[[-12,-21],[-28.5,-3.5]], upper:[[15,-21],[-12,-21]], studio:[[-10,-38],[14,-36.5]],
  doors:[8.1,7,12],
  plaza:[[-31,-30.4],[-11.75,-30.4],[-11.75,-21],[-12,-21],[-28.5,-3.5],[-31,-3.5]],
  terrace:[[-13,-33.5],[-10,-38],[14,-36.5],[21,-34],[27,-26],[38.5,-9],[36,-4.5],[15,-21],
    [-12,-21],[-12,-24.6],[-.75,-24.6],[-.75,-30.4],[-13,-30.4]],
  coast:[[21,-34],[27,-26],[38.5,-9],[36,-4.5]],
};
const round = n => +n.toFixed(3);
const rectangle = (x,y,u,v) => [[x,u],[y,u],[y,v],[x,v]];
export function foyer() {
  const { low,high,start,landing,north,south,rise,stair,end,width,run,riser,count } = plan;
  const coll = [], viewColl = [], plat = [], viewWalls = [];
  const add = (pts,h,low) => {
    viewColl.push(coll.length);
    coll.push(low == null ? {pts,h} : {pts,h,low});
  };
  const box = (...args) => {
    viewColl.push(coll.length);
    coll.push(args.map(round));
  };
  const onWall = ([a,b],s,t,u,v,h,base) => {
    const yaw = Math.atan2(a[1]-b[1],b[0]-a[0]);
    const c=Math.cos(yaw), d=Math.sin(yaw);
    const x=a[0]*c-a[1]*d, z=a[0]*d+a[1]*c;
    const rect=[x+s,x+t,z+u,z+v,h].map(round);
    viewColl.push(coll.length);
    rect.push(+yaw.toFixed(7));
    if(base!=null)rect.push(round(base));
    coll.push(rect);
  };

  // Keep the returns of the stone walls. In particular, do not close off
  // the studio entrance by shortcutting its two re-entrant corners.
  add([[-64.5,53.5],[-18.5,67],[40,9],[36,-4.5],[15,-21],[-12,-21],[-28.5,-3.5],[-51.5,23],[-59.5,31]],15.5);
  add([[-22.5,-35],[-13,-33.5],[-10,-38],[14,-36.5],[21,-34],[28.5,-80],[24,-84.5],[4,-89.5],[-9.5,-88.5]],10);
  // The folded frame projects to the outside of the four wall lines.
  add([[-22.63,-34.58],[-15.44,-17.41],[-9.53,-20.96],[-15.19,-34.41]],9.25,3.38);
  onWall([[36,-4.5],[15,-21]],0,26.14,-.1,.76,15.52);
  onWall([[-28.5,-3.5],[-51.5,23]],1,31.8,-.01,.28,4.1);
  for (const [x,z] of plan.posts) box(x-.42,x+.42,z-.42,z+.42,3.58);
  for (const [j,axis] of [plan.west, plan.upper, plan.studio].entries()) {
    const s=plan.doors[j], base=j?high:low;
    onWall(axis, -.02, j===1?27.01:24.06, -.1,.36, j===2?10:15.5);
    onWall(axis,s-3.06,s+3.06,.32,.69,base+3.12);
    onWall(axis,s-3.33,s+3.33,.24,j===0?2.63:1.53,base+3.48,base+2.87);
  }
  // Parapets beside the two flights, side cheeks of the apron, lookout rail.
  for (const v of [north,round(north+width)]) box(v===north?-13.06:-12.16,end+.04,v-.186,v+.186,5.37);
  for (const v of [north,south]) {
    box(-45,landing,v-.12,v+.12,1.49);
    box(-59,-45,v-.12,v+.12,.33);
    box(start,-59,v-.12,v+.12,-1.394);
  }
  box(landing,-22.36,north-.12,north+.12,1.49);
  box(landing,-28.5,south-.12,south+.12,1.49);
  for (let i=1; i<plan.coast.length; i++) {
    const [a,b]=plan.coast.slice(i-1,i+1);
    onWall([a,b],-.05,Math.hypot(b[0]-a[0],b[1]-a[1])+.05,-.17,.11,5.33);
  }
  for (const [x,z] of [[4,-29],[20,-25]]) box(x-.24,x+.24,z-.24,z+.24,8.74);

  // Stone retaining faces on either side of the cut in the court.
  box(-13.04,end,-33.6,north,high);
  box(-12.16,end,north+width,-21,high);
  const surface = (pts,...slope) => plat.push({pts,slope});
  surface(rectangle(start,landing,north,south),low,0,0,rise,-landing);
  surface(plan.plaza,low,0,0);
  const level = (a,b,...slope) => surface(rectangle(a,b,north,round(north+width)),...slope);
  // Keep both flights on the GLB position lattice so a foot and a visible
  // nosing cross each riser together, including the end of the level rest.
  const mid = stair+count*run, second = end-count*run;
  for (const [i,x] of [stair,second].entries()) {
    level(x,i?end:mid,round(low+(i*count+1)*riser),0,0,riser/run,-x,riser);
    // Three camera-only cross sections keep the lens out of the stair risers.
    for (let j=3;j<=count;j+=4)
      viewWalls.push([round(x+(j-3)*run),round(x+(j+1)*run),north,round(north+width),-2,round(low+(i*count+j+1)*riser)]);
  }
  level(mid,second,round(low+count*riser),0,0);
  surface(plan.terrace,high,0,0);
  return {coll,viewColl,viewWalls,plat,walkSlope:true};
}
