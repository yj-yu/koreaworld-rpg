// Only the wings, engines and tail are visible through the cabin windows.
// Vertex IDs in a joined fine mesh need not start at zero. Remap just
// the referenced vertices in the active draw range to a dense buffer.
export function outerParts(T,body) {
  const {index,attributes,drawRange}=body.geometry;
  const {position}=attributes, ids=index.array;
  const {start,count}=drawRange, end=Math.min(ids.length,start+count);
  // Zero marks an unused vertex. The joined airliner still fits in
  // 16 bits, including its one-based fine model vertex numbers.
  const Id=position.count>65535?Uint32Array:Uint16Array;
  const remap=new Id(position.count);
  let vertices=0,indices=0,first=position.count,last=-1;
  function visible(i){
    return Math.abs(position.getX(ids[i]))>=1.99 ||
      Math.abs(position.getX(ids[i+1]))>=1.99 ||
      Math.abs(position.getX(ids[i+2]))>=1.99;
  }
  // Count before allocating. Keep crossing faces for the fuselage shader.
  for(let i=start;i<end;i+=3){
    if(!visible(i))continue;
    indices+=3;
    for(let k=i;k<i+3;k++){
      const id=ids[k];
      if(remap[id])continue;
      remap[id]=++vertices;
      if(id<first)first=id;
      if(id>last)last=id;
    }
  }
  const out=new T.BufferGeometry();
  for(const key of ['position','normal','color']){
    const src=attributes[key],dst=new Float32Array(vertices*3);
    for(let v=first;v<=last;v++){
      if(!remap[v])continue;
      const at=(remap[v]-1)*3;
      dst[at]=src.getX(v);
      dst[at+1]=src.getY(v);
      dst[at+2]=src.getZ(v);
    }
    out.setAttribute(key,new T.BufferAttribute(dst,3));
  }
  const faces=vertices>65535?new Uint32Array(indices):new Uint16Array(indices);
  let n=0;
  for(let i=start;i<end;i+=3){
    if(!visible(i))continue;
    faces[n++]=remap[ids[i]]-1;
    faces[n++]=remap[ids[i+1]]-1;
    faces[n++]=remap[ids[i+2]]-1;
  }
  out.setIndex(new T.BufferAttribute(faces,1));
  return out;
}
