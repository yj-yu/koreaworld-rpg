// Main theatre of Seongsan Art Hall, local metres. z points towards the
// SE forecourt and negative x towards the covered side plaza. Keep the
// rotation in the asset so the map pin, physical outline and camera agree.
export const ID = 'culture-changwon-seongsan';
export const angle = 55.3*Math.PI/180;
const c=Math.cos(angle), s=Math.sin(angle), round=x=>+x.toFixed(6);
export const world=(x,z)=>[round(c*x+s*z),round(-s*x+c*z)];
export const local=(x,z)=>[c*x-s*z,s*x+c*z];
const apron=.055, high=.335, step=(high-apron)/2;
const curve=x=>[x,47.6-4.4*((x-3)/17.8)**2];
const glass=Array.from({length:17},(_,i)=>curve(-14.8+i*35.6/16));
const piers=[-8.7,-.9,6.9,14.7].map(x=>[x,curve(x)[1]+1.36]);
const doors=[[-4.8,46.55],[3,47.33],[10.8,46.55]];
const canopies=doors.map(([x,z])=>[
  [x-3.48,z-.38],[x+3.48,z-.38],...Array.from({length:11},(_,i)=>{
    const t=i*Math.PI/10;
    return [x+3.48*Math.cos(t),z+2.18+1.12*Math.sin(t)];
  })
]);
// Keep the apron level. The survey and the fallback terrain cover most
// of this approach. On the 2 km overview the soil at the parking side is
// over a metre below it. Share the six paving faces with Blender.
const west=apron-1.72, toe=apron-(74.6-58.4)/15, tip=apron-(74.6-63.1)/15;
const approach=[
  [[-62,39,west],[-49,39,apron],[-49,58.4,apron],[-62,58.4,west]],
  [[-62,58.4,west],[-49,58.4,apron],[-49,74.6,toe]],
  [[-49,58.4,apron],[-31.2,58.4,apron],[-31.2,74.6,toe],[-49,74.6,toe]],
  [[-31.2,58.4,apron],[-26.5,58.4,apron],[-26.5,63.1,apron]],
  [[-31.2,58.4,apron],[-26.5,63.1,apron],[-26.5,74.6,tip],[-31.2,74.6,toe]],
  [[-26.5,63.1,apron],[6,63.1,apron],[6,74.6,tip],[-26.5,74.6,tip]]
];
export const plan={
  approach,
  apron, high, step, glass, piers, doors, canopies,
  rear:[[-26.5,-37],[-9.6,-37],[-9.4,-44.3],[14.5,-44.3],[14.9,-37],[32.2,-37]],
  poles:[-56.5,-32].flatMap(x=>[-13,3,19,35].map(z=>[x,z])),
  feature:[-44.6,3.5],
  benches:[-7.8,14.1,28.7].map(z=>[-28.26,z]),
  bowls:piers.slice(1,3).map(([x,z])=>[x,z+.84]),
  wings:[[-26.5,-14.8],[20.8,32.2]]
};
const tile=(a,b,u,v)=>[[a,u],[b,u],[b,v],[a,v]];
const path=ring=>ring.map(([x,z])=>world(x,z));
const base=(a,b,u,v,h)=>({pts:path(tile(a,b,u,v)),h});
const circle=([x,z],r,h,n=8)=>({pts:path(Array.from({length:n},(_,i)=>
  [x+r*Math.cos(2*Math.PI*i/n),z+r*Math.sin(2*Math.PI*i/n)])),h});

// Sight limits are shared with the physical walls. In particular the low
// edge of each canopy must follow the live datum, above the player's head.
export function artHallMeta(old) {
  const coll=[];
  const wall=(p,h,low)=>coll.push({pts:path(p),h,...(low===undefined?{}:{low})});
  // One continuous perimeter. A map arrival inside two abutting boxes can
  // otherwise oscillate across their common edge without reaching the street.
  const lobby=[[-26.5,43.2],curve(-14.8),curve(-13.275),curve(-11.75),curve(-10.225)];
  for(const [i,[x,z]] of piers.entries()) {
    const l=x-1.06,r=x+1.06;
    lobby.push([l,i?doors[i-1][1]+.17:curve(l)[1]],[l,z+.14],[r,z+.14],
      [r,i<3?doors[i][1]+.17:curve(r)[1]]);
  }
  lobby.push(curve(16.225),curve(17.75),curve(19.275),curve(20.8),[32.2,43.2]);
  const jambs=[];
  for(let k=0;k<10;k++)for(const offset of [-2.26,1.87]){
    const z=36-(k+.5)*7.3-offset;
    jambs.push([-26.5,z],[-27.04,z],[-27.04,z-.39],[-26.5,z-.39]);
  }
  wall([...plan.rear,...lobby.reverse(),...jambs],7.15);
  wall([...plan.rear,[32.2,36],[-26.5,36]],18.2,7.15);
  wall(tile(-14.35,20.35,-34.35,-13.65),33.2,18.2);
  for(const [l,r] of plan.wings)wall(tile(l,r,36,43.2),23.55,7.15);
  wall([...glass,[20.8,36],[-14.8,36]],22.1,6.9);
  for(const roof of canopies)wall(roof,4.32,3.57);
  // Ring and slim folded centre in the open-air foyer.
  coll.push(circle(plan.feature,4.14,1.22,16),circle(plan.feature,1.73,14.08,12));
  const viewColl=coll.map((_,i)=>i);
  for(const [x,z] of plan.benches)coll.push(base(x-.32,x+.32,z-1.23,z+1.23,.99));
  for(const p of plan.bowls)coll.push(circle(p,.63,.86,10));
  // The 43 cm shade overhangs each slender pole. Limit the boom at
  // the shade without widening the pedestrian or vehicle collision.
  const viewWalls=plan.poles.map(p=>{
    viewColl.push(coll.length);
    coll.push(circle(p,.175,4.18));
    const [x,z]=world(...p);
    return [round(x-.43),round(x+.43),round(z-.43),round(z+.43),3.61,4.15];
  });
  const plat=[
    base(-62,-26.5,-19,39,apron),base(-49,-26.5,39,58.4,apron),
    base(-26.5,18.4,43.2,63.1,apron),
    base(-12,14.2,43.2,58.4,high),
    base(-12,0,58.4,58.94,high-step),
    base(6,14.2,58.4,58.94,high-step)
  ];
  // Flat centre to a broad 1:15 drop, with a step-free bypass on each side.
  const ramp=(l,r,a,b,y,dx,dz)=>{
    const gx=dx*c+dz*s, gz=-dx*s+dz*c;
    plat.push({pts:path(tile(l,r,a,b)),slope:[y-dx*l-dz*a,gz,0,gx,0]});
  };
  ramp(0,6,58.4,62.6,high,0,(apron-high)/4.2);
  ramp(-16.2,-12,43.2,58.4,apron,(high-apron)/4.2,0);
  ramp(14.2,18.4,43.2,58.4,high,(apron-high)/4.2,0);
  // Use the same slope convention in both triangulations. At the outer
  // limit hypot(49,74.6) is 89.25 m, beyond the old 78 m platform radius.
  for(const pts of approach) {
    const [[x,z,h],[u,v,k],[a,b,l]]=pts;
    const det=(u-x)*(b-z)-(a-x)*(v-z);
    const dx=((k-h)*(b-z)-(l-h)*(v-z))/det;
    const dz=((l-h)*(u-x)-(k-h)*(a-x))/det;
    plat.push({pts:path(pts),slope:[h-dx*x-dz*z,-dx*s+dz*c,0,dx*c+dz*s,0]});
  }
  return {...old,r:90,coll,viewColl,viewWalls,plat,walkSlope:true,groundOffset:[...world(3,50),0]};
}

// Fit the connected plazas to a relative datum. The DEM peak behind the
// east wing is absent on the fallback terrain. Leave both road margins alone.
export function artHallPads(x,z) {
  const n=105,j=(u,v)=>(u/10-15000+2)+n*(v/10-25900+2),q=j(150530,259250);
  const cells=new Set([q]), margin=5*(c+s);
  for(let u=150430;u<=150580;u+=10)for(let v=259200;v<=259330;v+=10){
    const [a,b]=local(u+5-x,v+5-z);
    if(![[-62,-26.5,-19,39],[-49,-26.5,39,58.4],[-26.5,18.4,43.2,63.1]].some(
      ([l,r,d,h])=>a>=l-margin && a<=r+margin && b>=d-margin && b<=h+margin))continue;
    for(const du of [0,10])for(const dv of [0,10])cells.add(j(u+du,v+dv));
  }
  const core=[...cells].map(i=>[i-q,0]), rim=[[0,0]];
  const row=(a,b,...dm)=>dm.forEach((h,i)=>{
    const k=a+n*b+i;
    if(cells.has(q+k))throw Error('Overlapping Seongsan surfaces');
    rim.push([k-1,h]);
  });
  // On the west side the plaza meets a shallow slope in both modes.
  for(const [a,b,h] of [[-9,0,-10],[-10,1,-14],[-10,2,-14],[-10,3,-14],[-9,4,-13],
    [-8,4,-10],[-7,5,-11],[-6,6,-10]]) {
    if(cells.has(q+a+n*b))throw Error('Overlapping plaza transition');
    core.push([a+n*b,h]);
  }
  row(-4,7,-19,-17,-14,-11,-10);
  // The east shoulder eases toward the street only on the detailed DEM.
  // q+1 is already on the apron after the first pass. Using a second key
  // avoids a collision with the apron on repeated atlas registrations.
  row(2,-3,22,37);
  row(3,-2,17,27);
  row(5,-1,25,33);
  row(5,0,14,25);
  row(5,1,12,22);
  row(4,2,9,17,23);
  row(3,3,7,12,16);
  row(3,4,7,12);
  return [[150,259,q,core,0,[],[],null],[150,259,q+1,rim,1,[],[],null]];
}
