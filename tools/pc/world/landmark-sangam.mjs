// Read the original three sizes, seat transforms and numbers at cook time.
import { Float32BufferAttribute, Group, Matrix4, Vector3 } from 'three';
import { visitWorldcup } from '../../../src/landmarks/worldcup.js';

// Only the first LOD carries a number. Save the original quad as part
// of that mould. The shared enamel material reads its 8 by 8 tile id.
function installPlate(g,plate) {
  const {position:p,normal:n,color:c}=g.attributes;
  const start=p.count;
  const [a,b,d]=plate.map(x=>x.p);
  const normal=b.clone().sub(a).cross(d.clone().sub(a)).normalize().toArray();
  const extend=(attr,values)=>new Float32BufferAttribute([...attr.array,...values],3);
  g.setAttribute('position',extend(p,plate.flatMap(v=>v.p.toArray())));
  g.setAttribute('normal',extend(n,plate.flatMap(()=>normal)));
  g.setAttribute('color',extend(c,Array(12).fill(1)));
  g.setAttribute('uv',new Float32BufferAttribute([...Array(start*2).fill(0),...plate.flatMap(v=>v.uv)],2));
  g.setIndex([...g.index.array,...[0,1,2,0,2,3].map(i=>i+start)]);
}

// The public visit owns the slot order, bay cuts, compression and seat
// numbers. Read the quads it actually draws. Slot indices are transient
// and change even when a chair in another section leaves the view.
export function worldcup() {
  const e={nearGroup:new Group()};
  const visit=(eye,light=0)=>visitWorldcup(e,eye,light,true);
  const dispose=()=>visitWorldcup(e,new Vector3(),0,false);
  return scanSeats(visit,()=>e.nearGroup.children[0],dispose);
}

// Both visitors use grandstand.seatBank. Keep the original plate UVs
// and unproject in stand space, before applying the site's bearing.
export function scanSeats(visit,stand,dispose) {
  try {
    visit(new Vector3(0,200,0));
    const group=stand();
    const [far,mid,seats]=group.children.filter(m=>m.isInstancedMesh)
      .sort((a,b)=>a.geometry.index.count-b.geometry.index.count);
    const bowl=group.getObjectByName('Terraces')??group.children.find(m=>!m.isInstancedMesh && m.material.vertexColors);
    const tags=group.children.find(m=>m.material.map?.isDataTexture);
    if (!bowl || !tags || !far.count || mid.count || seats.count) throw Error('Unexpected stand layout');
    const count=far.count, poses=far.instanceMatrix.array.slice(), paint=far.instanceColor.array.slice();
    const views=new Map(), cells=new Map(), numbers=new Int16Array(count).fill(-1), v=new Vector3();
    const cell=(x,z)=>Math.floor(x)*1024+Math.floor(z);
    for (let i=0;i<count;++i) {
      v.fromArray(poses,16*i+12);
      const key=cell(v.x,v.z);
      if (!cells.has(key)) cells.set(key,[]);
      cells.get(key).push(i);
      // The diagonal of half a cell fits inside the 7 m reading radius.
      v.divideScalar(8).round();
      views.set(v.toArray().join(','),v.clone().multiplyScalar(8));
    }
    const {position:p,uv}=tags.geometry.attributes, matrix=new Matrix4(), point=new Vector3();
    seats.geometry.computeBoundingBox();
    const bounds=seats.geometry.boundingBox;
    let plate;
    for (const eye of views.values()) {
      visit(eye);
      const n=tags.geometry.drawRange.count/6;
      if (!Number.isInteger(n) || n*4>p.count) throw Error('Seat plates overflow');
      for (let j=0;j<n*4;j+=4) {
        // Match the centre line to one chair. A plate cannot be in the
        // next row or on the other side of the aisle, even at a corner.
        v.fromBufferAttribute(p,j).lerp(point.fromBufferAttribute(p,j+2),.5);
        let id=-1;
        for (let dx=-1;dx<=1;dx++) for (let dz=-1;dz<=1;dz++) {
          const found=cells.get(cell(v.x+dx,v.z+dz));
          if (!found) continue;
          for (const i of found) {
            const a=16*i, x=v.x-poses[a+12], y=v.y-poses[a+13], z=v.z-poses[a+14];
            if (y<bounds.max.y*.7 || y>bounds.max.y ||
                Math.abs(x*poses[a]+z*poses[a+2])>.001) continue;
            const depth=x*poses[a+8]+z*poses[a+10];
            if (depth<bounds.min.z || depth>0) continue;
            if (id!==-1) throw Error('Ambiguous chair');
            id=i;
          }
        }
        if (id<0) throw Error('Unmatched plate');
        const x=Math.floor(uv.getX(j)*8), y=Math.floor(uv.getY(j)*8), label=x+y*8;
        if (numbers[id]>=0 && numbers[id]!==label) throw Error('Plate moved between chairs');
        if (numbers[id]===label) continue;
        numbers[id]=label;
        matrix.fromArray(poses,id*16).invert();
        if (!plate) plate=Array.from({length:4},(_,k)=>({
          p:new Vector3().fromBufferAttribute(p,j+k).applyMatrix4(matrix),
          uv:[uv.getX(j+k)*8-x,uv.getY(j+k)*8-y],
        }));
        for (let k=0;k<4;k++) {
          if (point.fromBufferAttribute(p,j+k).applyMatrix4(matrix).distanceTo(plate[k].p)>.0001 ||
              Math.abs((uv.getX(j+k)*8-x)-plate[k].uv[0])>1e-5 ||
              Math.abs((uv.getY(j+k)*8-y)-plate[k].uv[1])>1e-5) throw Error('Nonuniform plate');
        }
      }
    }
    if (numbers.includes(-1)) throw Error('Incomplete plate map');
    // Read full-power tints through the original light controller.
    // The same site schedule scales them again in the game.
    visit(new Vector3(0,200,0),1);
    installPlate(seats.geometry,plate);
    return {bowl,seats,count,levels:[mid,far],poses,paint,numbers,dispose};
  } catch (error) {dispose();throw error;}
}
