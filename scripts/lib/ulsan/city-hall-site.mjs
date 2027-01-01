// The published axes and OSM footprint are baked into the mesh, with
// u along the street frontage and v towards the south-east forecourt.
export const ID='civic-ulsan-city-hall';
export const c=.953, s=.3016;
const scale=Math.hypot(c,s), ry=.3065;
const round=n=>+n.toFixed(4);
export const world=(u,v)=>[c*u+s*v,c*v-s*u];
export const local=(x,z)=>[(c*x-s*z)/(scale*scale),(c*z+s*x)/(scale*scale)];
const rect=(u,U,v,V)=>[[u,v],[U,v],[U,V],[u,V]].map(p=>world(...p).map(round));
const posts=[], beams=[];
const axes=[3.85,9.4,16.6,22.15];
for(const u of axes) {
  for(const v of [25.3,30.8])posts.push([u,v,.8,6.95]);
  beams.push([u-.31,u+.31,22.18,31.12,7.6,6.95]);
}
for(const v of [25.3,30.8])beams.push([3.53,22.47,v-.32,v+.32,7.63,6.91]);

// Keep the older eastern grid, including the staggered interior columns.
// Both cross-aisles and the centre of the frame stay open to the sky.
for(let i=0;i<=3;i++) {
  const u=36.6+12.8*i/3;
  for(let j=0;j<=8;j++)if(!(i%3 && j%8 && (i+j)%2))
    posts.push([u,-20.6+5.2*j,.84,12.54]);
  beams.push([u-.3,u+.3,-20.9,21.3,13.4,12.5]);
}
for(let j=0;j<=8;j++){
  const v=-20.6+5.2*j;
  beams.push([36.3,49.7,v-.3,v+.3,13.43,12.54]);
}
for(const y of [4.6,9]){
  for(const u of [36.6,49.4])beams.push([u-.26,u+.26,-20.92,21.32,y,y-.42]);
  for(const v of [-20.6,21])beams.push([36.28,49.72,v-.26,v+.26,y+.03,y-.39]);
}

// Three wrapping treads let the two sides meet the varying crossfall.
// At 20 Hz even a bicycle covers less than one 55 cm tread per frame.
const steps=Array.from({length:4},(_,i)=>
  [1+.55*i,25-.55*i,21.82,34.2-.55*i,+(.085+i*.175).toFixed(3),.002*(i-3)]);
const glass={
  lobby:[0x314b54,0x405860,0x506973],
  door:[0x214554,0x2e5966,0x496875],
  blue:[0x153e59,0x145477,0x196392,0x266b91,0x367fa3,0x4c91ad,0x72b1c8],
  lower:[0x254857,0x335566,0x435f6d,0x4b7180,0x587d8b],
  tower:[0x293f54,0x355064,0x445d6c,0x476679,0x507083],
  office:[0x34566a,0x546f83,0x688490]
};
export const plan={c,s,posts,beams,steps,glass,trim:0xc5cfd2,doorV:21.94};

export function cityHallMeta(previous) {
  // Compact oriented rectangles. Keep the OSM dimensions and account for
  // the small rounding in the original, non-unit axes.
  const block=(u,U,v,V,h,low)=>[[u,U,v,V].map(x=>round(x*scale)),[h,ry],
    low==null ? [] : [low]].flat();
  const coll=[
    block(-26.05,-1.6,-13.75,13,48.7),
    block(9,35.95,-13.75,15,46.5),
    block(-1.6,9,-11.5,10,36),
    block(-1.6,9,10,14.8,50.35),
    block(-26.05,35.95,13,21.8,13.6),
    block(-26.05,4,21.8,22.32,13.6),
    block(22,35.95,21.8,22.32,13.6),
    block(4,22,21.8,plan.doorV,13.6),
    block(4,22,plan.doorV,22.32,13.6,4.31),
    ...posts.map(([u,v,w,h])=>block(u-w/2,u+w/2,v-w/2,v+w/2,h)),
    ...beams.map(a=>block(...a))
  ];
  // Slight crossfall, tapering to a level entrance. slope order is
  // [datum, dy/dz, z offset, dy/dx] in map axes, not the porch axes.
  const plat=steps.map(([u,U,v,V,h,q])=>({pts:rect(u,U,v,V),
    slope:[+(h-13*q).toFixed(5),+(-s*q/(scale*scale)).toFixed(9),0,+(c*q/(scale*scale)).toFixed(9)]}));
  return {...previous,coll,plat,walkSlope:1,viewColl:coll.map((_,i)=>i),yOff:0,
    groundOffset:[...world(13,34.2).map(round),0]};
}

// Keep the step heights, pillars and camera occluders tied to the same plan.
// Only replace this single source row. Never edit a packed collision catalogue.
export function cityHallCatalog(text) {
  const rows=JSON.parse(text).meta.filter(e=>e.id===ID), [row]=rows;
  if(rows.length!==1 || row.glb!=='models/heroes/'+ID+'.glb' || row.ry!==0 || row.collF || !Array.isArray(row.coll))
    throw Error('Expected one unpacked Ulsan City Hall in its original frame');
  const before=JSON.stringify(row);
  if(!text.includes(before)) throw Error('Review landmark catalog format');
  return text.replace(before,()=>JSON.stringify(cityHallMeta(row)));
}
