// Keep the same wall outline all the way up from the sloping ground.
// The short pitched roofs share a valley with the long one.
export function contacts(m,coll,toWorld,p,door,poly,D,H,rise,G,centres){
  const box=(pts,top,under)=>{
    m.hit(0,0,1,1,top,under);
    const b=coll[coll.length-1],xs=[],zs=[];
    b.pts=pts;
    for(let j=0;j<pts.length;j+=2){
      xs.push(pts[j]);zs.push(pts[j+1]);
    }
    Object.assign(b,{x0:Math.min(...xs),x1:Math.max(...xs),z0:Math.min(...zs),z1:Math.max(...zs)});
    if(under!=null){b.bx=b.x0;b.bz=b.z0;}
    return b;
  };
  const part=box(p,H+rise);
  const along=poly.map(([u])=>u);
  part.ridge=[...toWorld(Math.min(...along),-D),...toWorld(Math.max(...along),-D),rise,D,0];
  for(const u of centres){
    const q=[...toWorld(u-G,0),...toWorld(u+G,0),...toWorld(u+G,-D),...toWorld(u-G,-D)];
    const cap=box(new Float32Array(q),H+rise,H-.173);
    cap.ridge=[...toWorld(u,0),...toWorld(u,-D),rise,G,0];
  }
  const [pts,y]=door;
  box(pts,y+2.664,y+2.5);
}
