// Changwon Jungang. Keep the original station's local 54 degree axes.
// u follows the tracks to the southeast, v faces the town plaza.
export const ID='station-ktx-changwon-jungang', angle=54;
const turn=degrees=>[Math.cos(degrees*Math.PI/180),Math.sin(degrees*Math.PI/180)];
const [C,S]=turn(angle),[c,s]=turn(2);
const r=n=>+n.toFixed(6);
export const world=(u,v)=>[r(C*u-S*v),r(S*u+C*v)];
export const local=(x,z)=>[C*x+S*z,C*z-S*x];
const center=[152059.4780587146,257881.085];
const anchor=[152040,257880];

// public/metro/intercity.js and rail-hubs.js put the rail-23 doorway
// on a slightly different bearing. x to the right, d out towards town.
// The moving doors, signs and the 30 m portico are built by rail-building.
const hall=[-29.2696,8.545,2];
export const plaza=(x,d)=>[r(hall[0]+c*x-s*d),r(hall[1]+s*x+c*d)];
const stations=[-8,0,8];
const posts=[-15.62,15.62].map(x=>[x,4.38,.19]);
const supports=[-4.37,4.37].map(x=>[x,8.5,.245]);
const lamps=[-4.37,4.37].flatMap(x=>[12.3,15.7].map(d=>[x,d,.245]));
const gates=[...stations.map(x=>[...plaza(x,2.6),3]),[14,10.4,6.8]];
const courts=[[-45.35,-13.5,2.17,17.48],[-13.5,-1,2.17,15.4],[-1,29.42,8.55,15.4],
  [-36,-23,17.48,20.25]];
const paving=.115,trim=0xbdcdd4;
const glass={
  hall:[0x365862,0x487881,0x619496],
  door:[0x234858,0x32606a,0x52837f],
  aqua:[0x365e69,0x406f75,0x4d8281,0x5b9590,0x6aa499,0x83b4ac],
  lift:[0x163747,0x174a57,0x215b65,0x397681,0x62999f]
};
export const plan={hall,posts,supports,lamps,courts,paving,gates,trim,glass};
const pts=p=>p.map(([u,v])=>world(u,v));
const slab=(u,U,v,V)=>pts([[u,v],[U,v],[U,V],[u,V]]);
const around=p=>pts(p.map(([x,d])=>plaza(x,d)));
const court=(x,X,d,D)=>around([[x,d],[X,d],[X,D],[x,D]]);
export function jungangMeta(previous) {
  const wall=[[-15,-7.1],[15,-7.1],[15,2.17]];
  for(const x of stations.slice().reverse())
    wall.push([x+1.57,2.17],[x+1.57,.81],[x-1.57,.81],[x-1.57,2.17]);
  wall.push([-15,2.17]);
  const portico=[-14.67,14.67,...stations.flatMap(x=>[x-2.95,x+2.95])];
  const coll=[
    {pts:slab(-41.3,34.2,-9.8,.4),h:14.8},
    {pts:slab(-41.3,29.2,.4,2.2),h:14.8},
    {pts:slab(-1,29.2,2.2,8.6),h:14.8},
    {pts:slab(-39.5,16,-15,-9.8),h:8.8},
    {pts:around(wall),h:12.42},
    {pts:court(-15.2,15.2,.8,6.75),h:4.1,low:3.78},
    {pts:court(-4.96,4.96,6.38,10.6),h:4.18,low:3.7},
    {pts:slab(-52.3,-41.3,-3.7,4.12),h:14.85},
    {pts:slab(-53,-52.42,-3.82,12.4),h:14.52},
    {pts:slab(-52.42,-49.79,4.1,9.72),h:16.18},
    {pts:slab(-13.5,-1,2.15,6.73),h:5.92},
    {pts:slab(-53,-3.8,2.3,14.5),h:15.57,low:14.4},
    {pts:slab(10.6,17.4,8.5,10.4),h:3.57},
    {pts:slab(-13.55,-.97,6.73,12.09),h:3.78,low:3.21},
    {pts:slab(-.97,29.2,8.6,12.09),h:3.78,low:3.21},
    ...portico.map(x=>({pts:court(x-.21,x+.21,5.97,6.43),h:3.98})),
    ...posts.map(([x,d,a])=>({pts:court(x-a,x+a,d-a,d+a),h:14.83})),
    ...supports.map(([x,d,a])=>({pts:court(x-a,x+a,d-.4,d+.4),h:3.79})),
    ...lamps.map(([x,d,a])=>({pts:court(x-a,x+a,d-a,d+a),h:3.73})),
    {pts:pts(Array.from({length:12},(_,j)=>[-47.39+2.36*Math.cos(j*Math.PI/6),6+2.36*Math.sin(j*Math.PI/6)])),h:7.55}
  ];
  const plat=courts.map(bounds=>({pts:slab(...bounds),h:paving}));
  return {...previous,yOff:0,coll,plat,viewColl:coll.map((_,i)=>i),
    groundOffset:[r(anchor[0]-center[0]),r(anchor[1]-center[1]),0]};
}

// The nearest 10 m samples to the three doors, side bay and pavement.
// The west seam, track centre and roads remain on native terrain. Only
// taper the deeper southeast valley when the detailed DEM has arrived.
export function jungangPads() {
  const index=(a,b)=>a+2+(b+82)*105;
  const q=index(4,8),floor=[],detail=[];
  for(const [x,z0,z1] of [[1,6,6],[2,5,7],[3,5,9],[4,6,10],[5,7,11],[6,8,12],[7,10,11]])
    for(let z=z0;z<=z1;z++)if(index(x,z)!==q)floor.push([index(x,z)-q,0]);
  for(const [x,z,h] of [[4,5,9],[7,12,-28],[6,13,-42]])floor.push([index(x,z)-q,h]);
  for(const [x,z,h] of [[1,13,-121],[2,12,-84],[2,13,-100],[2,14,-116],[3,10,-39],
    [3,11,-47],[3,12,-63],[3,13,-78],[3,14,-103],[4,11,-26],[4,12,-41],[4,13,-63],
    [4,14,-90],[5,12,-23],[5,13,-50],[5,14,-77],[6,14,-64],[7,13,-32]])
    detail.push([index(x,z)-q,h]);
  return [[152,257,q,floor,0,[],[],null],[152,257,q,detail,1,[],[],null]];
}
