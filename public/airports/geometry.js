// Geometry is local to the airfield. This keeps sub-metre paint and window
// frames stable even at Jeju, over 450 km from the map's origin.
export function batch(T,root,material) {
  // Only textured pavement samples UVs. Skip the staging array as well
  // as the GPU attribute for paint, terminal panels and bridge frames.
  const positions=[],colours=[],uv=material.map?[]:null,colour=new T.Color();
  let lastHex;
  function quad(p,q,r,s,c,u=1,v=1) {
    positions.push(p[0],p[1],p[2],q[0],q[1],q[2],r[0],r[1],r[2],s[0],s[1],s[2]);
    // Consecutive faces of a box usually share a hex colour.
    if(typeof c!=='number' || c!==lastHex)colour.set(c);
    lastHex=c;
    colours.push(colour.r,colour.g,colour.b);
    if(uv)uv.push(0,0,u,0,u,v,0,v);
  }
  function finish() {
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    // Expand directly into the final arrays once the number of faces is
    // known. WebGL reserves 0xffff as the fixed primitive restart index.
    const count=positions.length/3, Index=count>65535?Uint32Array:Uint16Array;
    const indices=new Index(count/4*6), rgb=new Float32Array(positions.length);
    for(let i=0,k=0,j=0;i<count;i+=4,j+=3) {
      indices[k++]=i; indices[k++]=i+1; indices[k++]=i+2;
      indices[k++]=i; indices[k++]=i+2; indices[k++]=i+3;
      for(let v=i*3;v<i*3+12;v+=3) {
        rgb[v]=colours[j]; rgb[v+1]=colours[j+1]; rgb[v+2]=colours[j+2];
      }
    }
    g.setAttribute('color',new T.BufferAttribute(rgb,3));
    if(uv)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.setIndex(new T.BufferAttribute(indices,1));
    // The unlit terminal light batch uses vertex colour alone.
    if(!material.isMeshBasicMaterial)g.computeVertexNormals();
    const m=new T.Mesh(g,material);
    m.receiveShadow=true;
    root.add(m);
    return m;
  }
  return {quad,finish,get count(){return positions.length/3;}};
}
