// The park and the reading path can be visible together. Share a
// vertex where the position, paint and print match, even across a
// corner. Flat shading takes the normal of each face in the shader.
// Keep the leaves in order for the winter cut and the autumn palette.
export function* parkMesh(T,g,foliage=g.attributes.position.count){
  const {position,color,uv}=g.attributes;
  const n=position.count;
  const points=new Int16Array(3*n),tones=new Uint8Array(3*n),ink=new Uint16Array(2*n);
  const indices=g.index.array,remap=new Uint16Array(n);
  const buckets=new Int32Array(65536),next=new Int32Array(n);
  // remap holds packed indices. Only distinct vertices use this
  // budget, which excludes the WebGL primitive restart index.
  const {min,max}=g.boundingBox;
  const span=axis=>Math.max(Math.abs(min[axis]),Math.abs(max[axis]),1);
  const sx=span('x'),sy=span('y'),sz=span('z');
  let count=0,first=0;
  for(let i=0;i<n;i++){
    const p=i*3,t=i*2;
    const x=Math.round(position.array[p]*32767/sx);
    const y=Math.round(position.array[p+1]*32767/sy);
    const z=Math.round(position.array[p+2]*32767/sz);
    const r=Math.round(color.array[p]/257);
    const green=Math.round(color.array[p+1]/257);
    const blue=Math.round(color.array[p+2]/257);
    const u=uv.array[t],v=uv.array[t+1];
    const key=(Math.imul(x,73856093)^Math.imul(y,19349663)^Math.imul(z,83492791))&65535;
    if(i===foliage)first=count;
    let j=i<foliage?buckets[key]-1:-1;
    while(j>=0){
      const a=j*3,k=j*2;
      if(points[a]===x&&points[a+1]===y&&points[a+2]===z&&
        tones[a]===r&&tones[a+1]===green&&tones[a+2]===blue&&ink[k]===u&&ink[k+1]===v)break;
      j=next[j]-1;
    }
    if(j<0){
      if(count===65535)throw new RangeError('Haeju park mesh exceeds 16 bit indices');
      j=count++;
      const a=j*3,k=j*2;
      points[a]=x;points[a+1]=y;points[a+2]=z;
      tones[a]=r;tones[a+1]=green;tones[a+2]=blue;
      ink[k]=u;ink[k+1]=v;
      next[j]=buckets[key];buckets[key]=j+1;
    }
    remap[i]=j;
    if((i&2047)===2047)yield;
  }
  for(let i=0;i<indices.length;i++)indices[i]=remap[indices[i]];
  if(indices instanceof Uint32Array)g.setIndex(new T.BufferAttribute(new Uint16Array(indices),1));
  g.deleteAttribute('normal');
  g.setAttribute('position',new T.BufferAttribute(points.slice(0,3*count),3,true));
  g.setAttribute('uv',new T.BufferAttribute(ink.slice(0,2*count),2,true));
  g.setAttribute('color',new T.BufferAttribute(tones.slice(0,3*count),3,true));
  g.computeBoundingBox();g.computeBoundingSphere();
  const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,flatShading:true});
  const mesh=new T.Mesh(g,mat);
  mesh.scale.set(sx,sy,sz);
  return {mesh,first};
}
