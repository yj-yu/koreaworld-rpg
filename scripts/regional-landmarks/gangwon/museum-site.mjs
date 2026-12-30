// The stone drum and rose-stone wings keep the original local axes.
// x south, z towards the western visitor bridge. Source photographs show
// a level bridge. The two outer flights and the southern grade are fitted
// to the game terrain, not a survey of the museum's adjoining facilities.
export const id = 'chuncheon-national-museum';
const yaw = -1.287, c = Math.cos(yaw), s = Math.sin(yaw);
const round = n => +n.toFixed(6);
const turn = ([u,v]) => [round(c*u+s*v),round(c*v-s*u)];
const quad = (a,b,f,w) => [[a,f],[b,f],[b,w],[a,w]].map(turn);
const posts = [[-19.5,15.65],[-4.5,15.65]];
const lamps = [[-18.18,29.22],[-5.82,29.22]];
const seats = [[-25.6,20.2],[-33.9,17.86]];
const bridge = [-17.4,-6.6,31,35.75];
const guards = [
  [-52.82,14.3,-52.82,19.8],[-52.82,19.8,-29.84,19.8],
  [-29.84,19.8,-29.84,30.8],[-29.84,30.8,-17.24,30.8],
  [-6.76,30.8,9.8,30.8],[9.8,30.8,9.8,24.43],
  [-17.24,30.8,-17.24,bridge[3]],[-6.76,30.8,-6.76,bridge[3]],
];
const tubs = [-16.73,-7.27].flatMap(u=>[28.31,30.47,32.63,34.79].map(v=>[u,v]));
const area = [
  [-53,-30,14.2,20],[-30,10,14.2,31],[-28,4,11.6,14.2],bridge,
];
// A short stride would pull a trailing 7 m camera inside the steps.
// Broad stone treads keep a clear sightline without extra camera walls.
const stairs = {count:19,tread:.515,rise:.147,landing:1.48};
const ramp = [10,32,14.2,24.4,-.071];
export const arcade = {columns:Array.from({length:7},(_,i)=>round(-14.2+26.4*i/6)),soffit:6.4};
const grove = [[24,.54,16.6],[32,.96,16.8],[44,1.7,16.8]];
export const plan = {grove,posts,lamps,seats,bridge,guards,tubs,area,stairs,ramp};

export function registration(previous) {
  if (previous.id!==id || previous.ry!==yaw) throw Error('Unexpected museum placement');
  // Retain both solid wings, the recessed opening and the drum. Everything
  // after the drum follows the actual deck, railings and entrance in the GLB.
  const coll = previous.coll.slice(0,5);
  if (coll[4]?.h!==16.4) throw Error('Expected the existing drum');
  const viewColl = [0,1,2,3,4];
  const wall = bounds => viewColl.push(coll.push(bounds)-1);
  const plat = area.map(rect=>({pts:quad(...rect),slope:[0,0,0]}));
  // Include the projecting door stiles as well as the recessed glass.
  wall([-19.01,-4.99,11.6,13.28,2.96]);
  wall([-20.48,-3.52,11.61,16.18,3.43,null,2.94]);
  for (const [u,v] of posts) wall([u-.12,u+.12,v-.12,v+.12,2.95]);
  for (const [u,v] of lamps) wall([u-.095,u+.095,v-.095,v+.095,6.4]);
  for (const [u,v] of seats) coll.push([u-1.25,u+1.25,v-.35,v+.35,.75]);
  for (const [u,v] of tubs) coll.push([u-.27,u+.27,v-.78,v+.78,.69]);
  for (const [x,z,u,v] of guards)
    coll.push([Math.min(x,u)-.1,Math.max(x,u)+.1,Math.min(z,v)-.1,Math.max(z,v)+.1,1.18]);
  for (const [u,,v] of grove) coll.push([u-.204,u+.204,v-.204,v+.204,3.7]);
  for (const rect of area) coll.push([...rect,0]);
  // The side frame sits on a steeper part of the hill. Only its
  // uprights block the walk. Keep the strips between beams open.
  const h = arcade.soffit;
  for (const v of arcade.columns) {
    wall([59,59.4,v-.2,v+.2,h]);
    wall([54,59.4,v-.12,v+.12,h+.3,null,h]);
  }
  wall([58.9,59.5,-14.7,12.7,h+.6,null,h+.3]);

  const [left,right,,start] = bridge;
  const {count,tread,rise,landing} = stairs;
  const mid = round(start+count*tread);

  // Rotate the west-facing steps into world coordinates for platformAt.
  // Quantize from the upper nosing so a reverse trip uses the same treads.
  for (const i of [0,1]) {
    const z = i===0?start:mid+landing;
    const [x0,z0] = turn([0,z]);
    const bottom = round(z+count*tread), m = -rise/tread;
    plat.push({pts:quad(left,right,z,bottom),slope:[
      round(-i*count*rise),round(m*c),-z0,round(m*s),-x0,rise,
    ]});
    // A single full-height wall per handrail would cross the garden
    // after the bottom treads have disappeared into the coarser relief.
    for (const u of [left+.14,right-.14]) {
      const rail = (a,b,h) => coll.push([round(u-.093),round(u+.093),round(a),round(b),round(h)]);
      for (let j=0;j<count;j+=4) {
        const next = Math.min(count,j+4);
        rail(z+j*tread,z+next*tread,.86-(i*count+(j+next)*.5)*rise);
      }
      if (!i) rail(mid,mid+landing,.86-count*rise);
    }
    if (!i) plat.push({pts:quad(left,right,mid,mid+landing),slope:[round(-count*rise),0,0]});
  }
  const [a,b,f,w,m] = ramp;
  plat.push({pts:quad(a,b,f,w),slope:[round(-a*m),round(-s*m),0,round(c*m)]});
  const rounded = coll.map(r=>Array.isArray(r)?r.map(x=>x==null?x:round(x)):r);
  // Sample beside the southern pair of doors. The centre sample leaves
  // the high end of the bridge out of the 2.55 m pedestrian search.
  const groundOffset = [...turn([-8.06,19]),-.825];
  return {...previous,coll:rounded,viewColl,plat,yOff:0,walkSlope:true,groundOffset};
}
