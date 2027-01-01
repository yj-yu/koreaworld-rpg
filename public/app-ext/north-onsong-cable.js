// A shared shallow sag. Shear the local span between two surveyed
// posts, including the height difference, instead of tilting the sag.
export function cable(T){
  const a=[],index=[];
  for(let j=0;j<=12;j++){
    const t=j/12,h=-4*t*(1-t);
    for(let i=0;i<4;i++){
      const k=j*4+i,n=j*4+(i+1)%4;
      a.push(t,h+(i===0?.034:i===2?-.034:0),i===1?.014:i===3?-.014:0);
      if(j)index.push(k-4,n-4,k,n-4,n,k);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(a,3));
  g.setIndex(index);g.computeBoundingSphere();
  const leads=new T.InstancedMesh(g,new T.MeshBasicMaterial({color:0x292b28}),60);
  leads.name='KP Onsong drops';
  leads.visible=false;leads.count=0;
  return leads;
}
