// Tapered sleeves, pipes and pole sections. The first axis is
// horizontal, so posts and the horizontal guard rails share an edge.
const {cos,sin,PI,hypot}=Math;
export function shaft(k,a,b,r,col,n=4,end=r,cap=false){
  const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],d=hypot(x,y,z);
  if(d<.0001)return;
  const h=hypot(x,z),u=h?z/h:1,w=h?-x/h:0;
  const I=w*y/d,J=(u*z-w*x)/d,K=-u*y/d;
  let c,e;
  for(let j=0;j<=n;j++){
    const p=(j+.5)*2*PI/n,C=cos(p),S=sin(p);
    const dx=u*C+I*S,dy=J*S,dz=w*C+K*S;
    const A=[a[0]+r*dx,a[1]+r*dy,a[2]+r*dz];
    const B=[b[0]+end*dx,b[1]+end*dy,b[2]+end*dz];
    if(j){
      k.face(c,A,B,e,col);
      if(cap){
        k.face(a,A,c,null,col);
        k.face(b,e,B,null,col);
      }
    }
    c=A;e=B;
  }
}
export function path(k,points,r,col,n=4){
  for(let i=1;i<points.length;i++)shaft(k,points[i-1],points[i],r,col,n);
}
