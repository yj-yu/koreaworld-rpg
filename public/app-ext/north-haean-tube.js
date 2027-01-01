// Sweep a section along an arch or bent metal tube in a vertical plane.
// Carry the same ring across each bend so neighbouring spans meet.
export function tube(g,path,r,col,n=8,art){
  const rings=path.map(([x,y,z=0],j)=>{
    const [x0,y0]=path[j-1]||path[j],[x1,y1]=path[j+1]||path[j];
    const a=Math.atan2(y1-y0,x1-x0);
    return Array.from({length:n},(_,i)=>{
      const t=i*2*Math.PI/n,h=Math.cos(t)*r;
      return [x+Math.sin(a)*h,y-Math.cos(a)*h,z+Math.sin(t)*r];
    });
  });
  for(let i=0;i<n;i++){
    const k=(i+1)%n;
    for(let j=1;j<rings.length;j++){
      const p=rings[j-1],q=rings[j];
      if(art)g.face(p[i],q[i],q[k],p[k],col,art,.93);
      else{
        g.face(p[i],q[i],q[k],null,col);
        g.face(p[i],q[k],p[k],null,col);
      }
    }
    const p=rings[0],q=rings[rings.length-1];
    g.face(p[i],p[k],[...path[0],0].slice(0,3),null,col);
    g.face(q[k],q[i],[...path[path.length-1],0].slice(0,3),null,col);
  }
}
