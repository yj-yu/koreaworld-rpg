import { cutouts } from './metro-cutouts.js';

// Both Seoul and regional tiles arrive quantised to decimetres. Match
// geometry, not slot numbers (those can change between data releases).
const index=new Map();
for(const [key,rings] of Object.entries(cutouts)) {
  const [x,z]=key.split(',',2).map(Number);
  const id=Math.floor(x/5000)*65536+Math.floor(z/5000);
  if(!index.has(id)) index.set(id,new Map());
  index.get(id).set(key,rings);
}

export function metroBuildings(buildings,veto) {
  const n=buildings.length;
  for(let i=0;i<n;i++) {
    const b=buildings[i], p=b.pts;
    const x=Math.round(p[0]*10), z=Math.round(p[1]*10);
    const cell=index.get(Math.floor(x/5000)*65536+Math.floor(z/5000));
    if(!cell) continue;
    const rings=cell.get([x,z,p.length,Math.round(p[2]*10),Math.round(p[3]*10)].join(','));
    if(!rings) continue;
    // Keep the source indices used by era, roof and instance tables.
    // Replacement wings use the ordinary facade AND collision builder.
    veto.push(i);
    buildings[i]={...b,pts:p.slice(0,2)};
    for(const ring of rings) buildings.push({...b,pts:Float32Array.from(ring,v=>v/100)});
  }
}
