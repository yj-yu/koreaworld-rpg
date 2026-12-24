// A detailed street block includes several independent buildings. Keep every
// surface of one building together, with its textures and original transform.
function isolate(T, group, [left,right,back,front]) {
  group.updateMatrixWorld(true);
  const p = new T.Vector3(), empty = [];
  let kept = 0;
  group.traverse(mesh => {
    if (!mesh.isMesh) return;
    const geometry = mesh.geometry, pos = geometry.attributes.position;
    const indices = geometry.index?.array;
    const map = new Int32Array(pos.count).fill(-1), source = [], triangles = [];
    for (let i=0; i<pos.count; i++) {
      p.fromBufferAttribute(pos,i).applyMatrix4(mesh.matrixWorld);
      if (p.x>=left && p.x<=right && p.z>=back && p.z<=front) {
        map[i] = source.length;
        source.push(i);
      }
    }
    if (!source.length) { empty.push(mesh); return; }
    for (let i=0; i<(indices?.length ?? pos.count); i+=3) {
      const a=map[indices ? indices[i] : i], b=map[indices ? indices[i+1] : i+1], c=map[indices ? indices[i+2] : i+2];
      if (a>=0 && b>=0 && c>=0) triangles.push(a,b,c);
      else if (a>=0 || b>=0 || c>=0) throw Error('Building boundary cuts a surface');
    }
    // Compact even the unused vertices. Orbit framing and shadow projection
    // both measure vertex positions, including those outside the index range.
    const part = new T.BufferGeometry();
    for (const [key,attribute] of Object.entries(geometry.attributes)) {
      const {array,itemSize,normalized} = attribute;
      const stride = attribute.data?.stride ?? itemSize;
      const start = attribute.offset || 0;
      const values = new array.constructor(source.length * itemSize);
      for (let i=0; i<source.length; i++) {
        const at = start + source[i]*stride;
        for (let j=0; j<itemSize; j++) values[i*itemSize+j] = array[at+j];
      }
      part.setAttribute(key, new T.BufferAttribute(values, itemSize, normalized));
    }
    part.setIndex(triangles);
    mesh.geometry = part;
    kept += triangles.length;
  });
  for (const mesh of empty) mesh.removeFromParent();
  if (!kept) throw Error('Empty building selection');
}

// Metres in model space, stored as millimetres. A single material and mesh
// close all shop floors, roof plates and wall backs for this model.
export function completeBuilding(T, group, {blocks,crop}) {
  if (crop) isolate(T,group,crop);
  const positions = [], normals = [];
  for (const [lo,hi,...ring] of blocks) {
    const points = [];
    for (let i=0; i<ring.length; i+=2) points.push(new T.Vector2(ring[i]/1000,-ring[i+1]/1000));
    const solid = new T.ExtrudeGeometry(new T.Shape(points), {depth:(hi-lo)/1000,bevelEnabled:false});
    solid.rotateX(-Math.PI/2);
    solid.translate(0,lo/1000,0);
    for (const value of solid.attributes.position.array) positions.push(value);
    for (const value of solid.attributes.normal.array) normals.push(value);
    solid.dispose();
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
  group.add(new T.Mesh(geometry,new T.MeshStandardMaterial({color:0x89949c,roughness:.85,metalness:.08})));
  return group;
}
