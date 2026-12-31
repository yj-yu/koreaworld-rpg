// Only the wings, engines and tail are visible through the cabin windows.
// Vertex IDs in a joined fine mesh need not start at zero. Remap just
// the referenced vertices in the active draw range to a dense buffer.
export function outerParts(T,body) {
  const {index,attributes,drawRange}=body.geometry;
  const {position,normal,color}=attributes, ids=index.array;
  const {start,count,drawn}=body.cabinRange||drawRange;
  if(drawn&&body.userData.sharedGeo)return sharedCut(T,body.cabinRange);
  const end=Math.min(ids.length,start+count);
  // Zero means unused. Even a large joined mesh can have a short draw.
  const MapIndex=Math.min(position.count,end-start)<=65535?Uint16Array:Uint32Array;
  const remap=new MapIndex(end>start?position.count:0);
  // A hidden triangle may share all three vertices with crossing faces.
  // Remember one bit per triangle, relative to the active draw.
  const visible=new Uint32Array(Math.ceil(Math.max(0,end-start)/96));
  let vertices=0,indices=0,first=position.count,last=-1;
  for(let i=start,face=0;i<end;i+=3,face++){
    if(!(Math.abs(position.getX(ids[i]))>=1.99 ||
         Math.abs(position.getX(ids[i+1]))>=1.99 ||
         Math.abs(position.getX(ids[i+2]))>=1.99))continue;
    visible[face>>>5]|=1<<(face&31);
    indices+=3;
    for(let k=i;k<i+3;k++){
      const v=ids[k];
      if(remap[v])continue;
      remap[v]=++vertices;
      first=Math.min(first,v);
      last=Math.max(last,v);
    }
  }
  const out=new T.BufferGeometry();
  // Visit the source range once, especially for sparse distant draws.
  const pos=new Float32Array(vertices*3),norm=new Float32Array(vertices*3),col=new Float32Array(vertices*3);
  for(let v=first;v<=last;v++){
    if(!remap[v])continue;
    const at=(remap[v]-1)*3;
    pos[at]=position.getX(v);pos[at+1]=position.getY(v);pos[at+2]=position.getZ(v);
    norm[at]=normal.getX(v);norm[at+1]=normal.getY(v);norm[at+2]=normal.getZ(v);
    col[at]=color.getX(v);col[at+1]=color.getY(v);col[at+2]=color.getZ(v);
  }
  out.setAttribute('position',new T.BufferAttribute(pos,3));
  out.setAttribute('normal',new T.BufferAttribute(norm,3));
  out.setAttribute('color',new T.BufferAttribute(col,3));
  const faces=vertices>65535?new Uint32Array(indices):new Uint16Array(indices);
  let n=0;
  for(let word=0;word<visible.length;word++){
    // Read set bits from low to high to preserve the original draw order.
    for(let bits=visible[word];bits;bits&=bits-1){
      const i=start+word*96+(31-Math.clz32(bits&-bits))*3;
      faces[n++]=remap[ids[i]]-1;
      faces[n++]=remap[ids[i+1]]-1;
      faces[n++]=remap[ids[i+2]]-1;
    }
  }
  out.setIndex(new T.BufferAttribute(faces,1));
  return out;
}

// A fleet body already rendered outside owns the GPU vertex buffers.
// Filter only the indices and keep the original winding and source IDs.
function windowIndices(ids,x,start,count){
  const end=Math.min(ids.length,start+count);
  const visible=new Uint32Array(Math.ceil((end-start)/96));
  let size=0;
  for(let i=start,f=0;i<end;i+=3,f++){
    if(Math.abs(x[ids[i]*3])<1.99&&Math.abs(x[ids[i+1]*3])<1.99&&Math.abs(x[ids[i+2]*3])<1.99)continue;
    visible[f>>>5]|=1<<(f&31);
    size+=3;
  }
  const faces=ids.BYTES_PER_ELEMENT===2?new Uint16Array(size):new Uint32Array(size);
  let n=0;
  for(let w=0;w<visible.length;w++){
    for(let bits=visible[w];bits;bits&=bits-1){
      const i=start+w*96+(31-Math.clz32(bits&-bits))*3;
      faces[n++]=ids[i];faces[n++]=ids[i+1];faces[n++]=ids[i+2];
    }
  }
  return faces;
}

function sharedCut(T,range){
  const {drawn:source,start,count}=range;
  // The joined mesh preserves both original ranges. Keep only the three
  // possible index lists on this aircraft, never on the shared fleet model.
  const cuts=range.cuts??=new Map();
  let faces=cuts.get(start);
  if(!faces){
    faces=windowIndices(source.index.array,source.attributes.position.array,start,count);
    cuts.set(start,faces);
  }
  const out=new T.BufferGeometry();
  for(const key of ['position','normal','color'])out.setAttribute(key,source.attributes[key]);
  out.setIndex(new T.BufferAttribute(faces,1));
  if(source.boundingSphere)out.boundingSphere=source.boundingSphere.clone();
  out.addEventListener('dispose',detach);
  return out;
}

// Detach the fleet attributes before Three releases the cut's own index.
function detach({target}){
  target.deleteAttribute('position');
  target.deleteAttribute('normal');
  target.deleteAttribute('color');
}
