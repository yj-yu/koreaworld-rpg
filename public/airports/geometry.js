// Geometry is local to the airfield. This keeps sub-metre paint and window
// frames stable even at Jeju, over 450 km from the map's origin.
export function batch(T,root,material) {
  // Only textured pavement samples UVs. Skip the staging array as well
  // as the GPU attribute for paint, terminal panels and bridge frames.
  const positions=[],colours=[],uv=material.map?[]:null,indices=[],colour=new T.Color();
  function quad(p,q,r,s,c,u=1,v=1) {
    const i=positions.length/3;
    positions.push(...p,...q,...r,...s);
    colour.set(c);
    for(let j=0;j<4;j++) colours.push(colour.r,colour.g,colour.b);
    if(uv)uv.push(0,0,u,0,u,v,0,v);
    indices.push(i,i+1,i+2,i,i+2,i+3);
  }
  function finish() {
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    g.setAttribute('color',new T.Float32BufferAttribute(colours,3));
    if(uv)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.setIndex(indices);
    // The unlit terminal light batch uses vertex colour alone.
    if(!material.isMeshBasicMaterial)g.computeVertexNormals();
    const m=new T.Mesh(g,material);
    m.receiveShadow=true;
    root.add(m);
    return m;
  }
  return {quad,finish,get count(){return positions.length/3;}};
}
