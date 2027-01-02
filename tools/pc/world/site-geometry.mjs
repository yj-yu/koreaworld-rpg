// Bake the same instance transforms as the street modules. Keep translations
// in double precision until after removing the local kilometre origin.
import { Matrix3,Matrix4,Vector3 } from 'three';
import { gridIndex,roadIndex,run } from '../../../src/street-props.js';

export function siteStreams(n,triangles) {
  return {pos:new Float32Array(n*3),norm:new Float32Array(n*3),col:new Float32Array(n*3),
    uv:new Float32Array(n*2),idx:new Uint32Array(triangles*3),finish:new Float32Array(n*2)};
}
// Subtract the tile origin before rounding. In Jeju, an absolute float32
// translation can otherwise displace a narrow rail by more than a cm.
export function solidSite(key,items,geometry,ox,oz,style) {
  const {position,normal}=geometry.attributes,indices=geometry.index.array;
  const part=siteStreams(position.count*items.length,indices.length*items.length/3);
  const matrix=new Matrix4(),tilt=new Matrix4(),normalMatrix=new Matrix3(),v=new Vector3();
  let start=0,out=0;
  for (const item of items) {
    const {x,y,z,yaw,s,col}=item;
    matrix.makeRotationY(yaw);
    if (item.pt) matrix.multiply(tilt.makeRotationX(-item.pt));
    if (item.p || item.rl) matrix.multiply(tilt.makeRotationZ(item.p || item.rl));
    matrix.scale(v.set(...s));
    if (item.rise!=null) {
      // The promenade's two slopes shear a plank, preserving its plan.
      matrix.elements[1]=item.rise;
      matrix.elements[9]=item.cross;
    }
    matrix.setPosition(x-ox,y,z-oz);
    normalMatrix.getNormalMatrix(matrix);
    const [kd,nl]=style(key,item);
    for (let j=0;j<position.count;j++) {
      const i=start+j;
      v.fromBufferAttribute(position,j);
      const a=(v.x+.5)*s[0],b=(v.y+.5)*s[1],c=(v.z+.5)*s[2];
      v.applyMatrix4(matrix).toArray(part.pos,i*3);
      v.fromBufferAttribute(normal,j);
      // Same metre coordinates along the basalt wall as jeju-walls.stones.
      part.uv[i*2]=Math.abs(v.z)>.5?a:c;
      part.uv[i*2+1]=Math.abs(v.y)>.5?a:b;
      v.applyNormalMatrix(normalMatrix).toArray(part.norm,i*3);
      part.col[i*3]=col[0];part.col[i*3+1]=col[1];part.col[i*3+2]=col[2];
      part.finish[i*2]=kd;part.finish[i*2+1]=nl;
    }
    for (let j=0;j<indices.length;j++) part.idx[out++]=start+indices[j];
    start+=position.count;
  }
  return {key,part};
}

// Keep the same neighbouring order, footprint expansion and road clearance
// as src/street-props.js. A tile is normally supplied four central chunks
// with an extra ring for a port, beach path or settlement.
function buildingsNear(tx,tz,coll) {
  const buildings=[];
  if (coll) for (let dz=-1;dz<=1;dz++) for (let dx=-1;dx<=1;dx++) {
    const source=coll.byChunk.get((tx+dx)+','+(tz+dz));
    if (source) for (const b of source) if (!b.bx && !b.tank && !b.ledge) buildings.push(...coll.quads(b));
  }
  return gridIndex(buildings,b=>[b.x0-.4,b.z0-.4,b.x1+.4,b.z1+.4]);
}

// Many bounding cells have no qualifying lane or paved shoreline. Build
// the original indexes only if a placement actually asks for a collision.
export function sitePlacement(tx,tz,coll) {
  let query;
  return (x,z)=>(query??=buildingsNear(tx,tz,coll))(x,z);
}
export function siteRoads(roads) {
  let query;
  return (x,z,d,hi,lo,nb)=>(query??=run(roadIndex(roads,9,undefined,.3)))(x,z,d,hi,lo,nb);
}
