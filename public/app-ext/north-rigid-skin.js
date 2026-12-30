// Merge equal vertices only on the same rigid part. A rim and a fork
// can touch in the rest pose and turn independently on the street.
// Keep the hand and tool coordinates at their original precision.
export function* bindActors(T,mesh,firstRider){
  const g=mesh.geometry;
  const {position,color,skinIndex,skinWeight}=g.attributes;
  const n=position.count,src=position.array,tones=color.array;
  const xyz=new Float32Array(3*n),rgba=new Uint16Array(4*n);
  const ids=new Uint8Array(n*4),weights=new Uint8Array(4*n);
  const table=new Int32Array(16384),links=new Int32Array(n);
  const out=new Uint32Array(n);
  let size=0,start=0;
  const split=g.index.array.indexOf(firstRider);
  for(let i=0;i<n;i++){
    if(i===firstRider)start=size;
    const p=3*i,x=src[p],y=src[p+1],z=src[p+2],id=skinIndex.array[4*i];
    const key=(Math.imul(8192*x,73856093)^Math.imul(y*8192,19349663)^
      Math.imul(z*8192,83492791)^Math.imul(id,2503))&16383;
    let j=table[key]-1;
    while(j>=0){
      const u=3*j,v=4*j;
      if(ids[v]===id&&xyz[u]===x&&xyz[u+1]===y&&xyz[u+2]===z&&
        rgba[v]===tones[p]&&rgba[v+1]===tones[p+1]&&rgba[v+2]===tones[p+2])break;
      j=links[j]-1;
    }
    if(j<0){
      j=size++;
      const u=3*j,v=4*j;
      xyz[u]=x;xyz[u+1]=y;xyz[u+2]=z;
      rgba[v]=tones[p];rgba[v+1]=tones[p+1];rgba[v+2]=tones[p+2];rgba[v+3]=65535;
      ids[v]=id;weights[v]=skinWeight.array[i*4];
      links[j]=table[key];table[key]=j+1;
    }
    out[i]=j;
    if((i&2047)===2047)yield;
  }
  for(let i=0;i<g.index.count;i++)g.index.array[i]=out[g.index.array[i]];
  g.deleteAttribute('uv');g.deleteAttribute('normal');
  g.setAttribute('position',new T.BufferAttribute(xyz.slice(0,size*3),3));
  g.setAttribute('skinIndex',new T.BufferAttribute(ids.slice(0,size*4),4));
  g.setAttribute('skinWeight',new T.BufferAttribute(weights.slice(0,size*4),4,true));
  const pigment=new T.BufferAttribute(rgba.slice(0,size*4),4,true);
  g.setAttribute('color',pigment);
  mesh.material.flatShading=true;
  let prior=65535;
  return (inside,alpha)=>{
    mesh.visible=inside||alpha>0;
    const from=inside?0:split;
    g.setDrawRange(from,(alpha>0?g.index.count:split)-from);
    const value=Math.round(alpha*65535);
    if(value===prior||!value)return;
    prior=value;
    for(let i=start*4+3;i<size*4;i+=4)pigment.array[i]=value;
    pigment.clearUpdateRanges();
    pigment.addUpdateRange(start*4,4*(size-start));
    pigment.needsUpdate=true;
  };
}
