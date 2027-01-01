// Build-time only. World metres, +Y up, closed centre line of [x,y,z,bank].
// The caller supplies beam(a,b,radius,colour) so geometry can be batched with
// the rest of its park. Each returned frame can also anchor local supports.
import { Vector3, Quaternion } from 'three';

const point = p => new Vector3(...p);
const worldUp = new Vector3(0,1,0);
const lerp = (a,b,t) => a.clone().lerp(b,t);
const transport = (v,from,to) => v.clone().applyQuaternion(new Quaternion().setFromUnitVectors(from,to));

export function coasterTrack(points, {
  beam, gauge=1.2, rail=.08, color='#ffffff', tieColor='#eeeeee',
  tieEvery=2.2, tieRadius=.1, parallel=false
}) {
  const n=points.length, centers=points.map(point);
  if(n<3 || !(tieEvery>0 && gauge>0 && rail>0)) throw Error('Invalid track layout');
  const tangents=centers.map((_,i)=>centers[(i+1)%n].clone().sub(centers[(i+n-1)%n]).normalize());
  // For a looping steel coaster, transport the frame through vertical
  // segments. Distribute residual twist so the last pair of rails meets.
  const axes=[];
  const distances=[0];
  for(let i=0;i<n;i++) {
    const len=centers[i].distanceTo(centers[(i+1)%n]);
    if(!(len>.001 && tangents[i].lengthSq()>.99)) throw Error('Degenerate coaster segment '+i);
    distances.push(distances.at(-1)+len);
    const right=tangents[i].clone().cross(worldUp);
    if(i && (parallel || right.lengthSq()<1e-6)) {
      right.copy(transport(axes[i-1],tangents[i-1],tangents[i]));
    } else if(!i && right.lengthSq()<1e-6) {
      right.set(1,0,0);
    }
    axes.push(right.normalize());
  }
  const end=transport(axes.at(-1),tangents.at(-1),tangents[0]);
  const fix=parallel ? Math.atan2(end.clone().cross(axes[0]).dot(tangents[0]),end.dot(axes[0])) : 0;
  const frames=centers.map((c,i)=>{
    const tangent=tangents[i];
    const right=axes[i].applyAxisAngle(tangent,(points[i][3]??0)+fix*distances[i]/distances[n]);
    const up=right.clone().cross(tangent).normalize();
    return {center:c.toArray(),tangent:tangent.toArray(),right:right.toArray(),up:up.toArray()};
  });
  const rim=(i,side)=>centers[i].clone().addScaledVector(axes[i],side*gauge/2).toArray();
  const step=distances[n]/Math.max(1,Math.round(distances[n]/tieEvery));
  let tie=0;
  for(let i=0;i<n;i++) {
    const j=(i+1)%n;
    for(const side of [-1,1]) beam(rim(i,side),rim(j,side),rail,color);
    for(;tie<distances[i+1]-1e-6;tie+=step){
      const t=(tie-distances[i])/(distances[i+1]-distances[i]);
      const axis=lerp(axes[i],axes[j],t).normalize().multiplyScalar(gauge/2+.19);
      const up=lerp(point(frames[i].up),point(frames[j].up),t).normalize();
      const c=lerp(centers[i],centers[j],t).addScaledVector(up,-rail);
      beam(c.clone().sub(axis).toArray(),c.add(axis).toArray(),tieRadius,tieColor);
    }
  }
  return frames;
}

// Start denotes the frame at the nose. Follow arc length backwards, not
// vertex indices, so the cars keep their spacing as sampling density changes.
export function coasterTrain(frames, {
  beam, start=0, count=6, length=2, body='#a13325', seat='#322a23'
}) {
  const n=frames.length;
  let current=start, remaining=length*.5;
  if(!frames[current] || !(length>0)) throw Error('Invalid train starting point');
  for(let car=0;car<count;car++) {
    let a,b,d;
    for(;;){
      a=frames[current]; b=frames[(current+n-1)%n];
      d=point(a.center).distanceTo(point(b.center));
      if(!(d>.001)) throw Error('Degenerate train segment');
      if(remaining<=d) break;
      remaining-=d;
      current=(current+n-1)%n;
    }
    const blend=key=>lerp(point(a[key]),point(b[key]),remaining/d);
    const center=blend('center'), right=blend('right').normalize(), up=blend('up').normalize();
    const tangent=blend('tangent').normalize();
    const p=(x,y,z)=>center.clone().addScaledVector(right,x).addScaledVector(up,y).addScaledVector(tangent,z).toArray();
    for(const side of [-1,1]) {
      beam(p(side*.39,.53,-length*.42),p(side*.39,.53,length*.42),.39,body);
      beam(p(side*.4,1.06,-length*.26),p(side*.4,1.36,-length*.29),.27,seat);
    }
    beam(p(-.64,.91,length*.27),p(.64,.91,length*.27),.13,body);
    remaining+=length;
  }
}
