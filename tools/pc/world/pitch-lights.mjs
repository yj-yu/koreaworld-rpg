// Every elevated cluster in the game's combined light mesh can illuminate
// the pitch with one broad source. Stair strips and kiosks stay emissive.
import { Vector3 } from 'three';
import { toUE } from '../ue-mesh.mjs';

export function pitchLights(group) {
  const fixture=group.getObjectByName('Floodlights');
  if (!fixture?.geometry.attributes.color) return [];
  const {position:p,color:tint}=fixture.geometry.attributes;
  const point=i=>new Vector3().fromBufferAttribute(p,i).applyMatrix4(fixture.matrixWorld);
  // The visitor batches axis-aligned panels and beams as four corners.
  // Pick near-square, upright lamp faces above the covered seats.
  if (p.count%4!==0) return [];
  const units=[];
  for (let i=0;i<p.count;i+=4) {
    const a=point(i),b=point(i+1),c=point(i+2),d=point(i+3);
    if (a.y<25 || Math.abs(a.y-b.y)>.005 || Math.abs(c.y-d.y)>.005 ||
        Math.abs(a.x-d.x)+Math.abs(a.z-d.z)>.005 || c.y<=b.y) continue;
    const w=a.distanceTo(b),h=b.distanceTo(c);
    if (w<.25 || w>1.5 || h/w<.72 || h/w>1.28) continue;
    const color=new Vector3().fromBufferAttribute(tint,i+2);
    units.push({p:a.lerp(c,.5),color,w,h});
  }
  const banks=[];
  while (units.length) {
    const cells=[units.pop()];
    for (const cell of cells)
      for (let k=units.length-1;k>=0;--k)
        if (units[k].p.distanceToSquared(cell.p)<2.25) cells.push(...units.splice(k,1));
    if (cells.length<8) continue;
    const centroid=field=>cells.reduce((v,u)=>v.add(u[field]),new Vector3()).divideScalar(cells.length);
    const pos=centroid('p'),color=centroid('color');
    const aim=new Vector3().setFromMatrixPosition(group.matrixWorld).sub(pos).normalize();
    const area=cells.reduce((s,c)=>s+c.w*c.h,0);
    banks.push({at:toUE(pos.x,pos.y,pos.z),aim:[-aim.z,aim.x,aim.y],
      color:color.toArray(),lenses:cells.length,area});
  }
  // A later layout with a different rig keeps the source emission.
  return banks.length<=8 ? banks : [];
}
