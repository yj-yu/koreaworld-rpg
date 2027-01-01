// Work in an individual wall's frame. A long side can deviate by more than
// a metre from the opposite side on this hill. Keep the original corners.
export function side(m,A,B){
  const [x,z]=A,dx=B[0]-x,dz=B[1]-z,w=Math.hypot(dx,dz),c=dx/w,s=dz/w;
  const at=(u,h,d=0)=>[x+c*u-s*d,h,z+s*u+c*d];
  const face=(p,col,near)=>m.face(p.map(q=>at(...q)),col,near);
  function panel(u,v,b,t,d,col,near=false){
    face([[u,b,d],[v,b,d],[v,t,d],[u,t,d]],col,near);
  }
  function pane(u,h,d,width,height,col){
    const [X,,Z]=at(u,h,d);
    m.pane(X,h,Z,width,height,col,c,s);
  }
  // An open back keeps the wall free of coincident faces. The upper
  // edge and both returns are visible from a side path or a higher flat.
  function shelf(u,v,b,t,l,r,tone,cap,shadow,near=false){
    panel(u,v,b,t,r,tone,near);
    face([[u,t,r],[v,t,r],[v,t,l],[u,t,l]],cap,near);
    face([[u,b,l],[v,b,l],[v,b,r],[u,b,r]],shadow,near);
    face([[u,b,l],[u,b,r],[u,t,r],[u,t,l]],tone,near);
    face([[v,b,r],[v,b,l],[v,t,l],[v,t,r]],tone,near);
  }
  return {at,face,panel,pane,shelf,w,c,s};
}
