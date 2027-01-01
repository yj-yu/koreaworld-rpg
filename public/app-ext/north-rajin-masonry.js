// Steady positions for window lights and short faces far from the
// origin. Centre all trim on the same grid as the room contacts.
const {sin,cos,PI,fround,min,max}=Math;
const swatches=new Map();
function rgb(key){
  if(!swatches.has(key))swatches.set(key,[key>>16,key>>8&255,key&255].map(n=>(n/255)**2.2));
  return swatches.get(key);
}
export function mason(site,args){
  const [{k},W,D,coll,,,,box,quad]=args;
  const {x,y,z}=site,r=site.angle*PI/180,c=cos(r),s=sin(r);
  const at=(u,h,v)=>[fround(x+u*c-v*s),fround(y+h),fround(z+u*s+v*c)];
  let slot=0,assigned=0;
  const block=(u,h,v,w,a,d,col,detail=false)=>{
    const B=detail?D:W;
    if(B)box(B,...at(u,h,v),w,a,d,rgb(col),c,s,5000,true);
  };
  function face(points,col,detail=false){
    const B=detail?D:W;
    if(!B)return;
    const pts=points.map(p=>at(...p)),[a,b,d,e=a]=pts;
    const u=d[0]-a[0],h=d[1]-a[1],v=d[2]-a[2];
    const i=e[0]-b[0],j=e[1]-b[1],l=e[2]-b[2];
    const X=h*l-v*j,Y=v*i-u*l,Z=u*j-h*i,t=Math.hypot(X,Y,Z);
    quad(B,pts,X/t,Y/t,Z/t,rgb(col),5000);
  }
  // Open ends are buried in the partitions on both sides of each bay.
  function rail(x,h,z,w,height,d,col,side=0){
    const p=(a,b,c)=>{
      const u=(a-.5)*w,v=(c-.5)*d;
      return side?[x+side*v,h+b*height,z-side*u]:[x+u,h+b*height,z+v];
    };
    const l=p(0,0,1),r=p(1,0,1),t=p(1,1,1),s=p(0,1,1);
    const L=p(0,0,0),R=p(1,0,0),T=p(1,1,0),S=p(0,1,0);
    face([l,r,t,s],col);
    face([R,L,S,T],col);
    face([s,t,T,S],col);
    face([r,l,L,R],col);
  }
  function pane(x,h,z,w,d,col,a=1,b=0){
    const id=slot++,nx=-b*c-a*s,nz=a*c-b*s;
    const p=(i,j)=>W.v(...at(x+a*w*(i-.5),h+d*j,z+b*w*(i-.5)),
      nx,0,nz,rgb(col),7020,id+.16+i*.68,7853.15+j*.69);
    W.q(p(0,0),p(1,0),p(1,1),p(0,1));
  }
  function hit(u,v,w,d,top,under){
    if(!D)return;
    const pts=[],xs=[],zs=[];
    for(const [i,j]of [[-1,-1],[-1,1],[1,1],[1,-1]]){
      const [a,,b]=at(u+i*w/2,0,v+j*d/2);
      pts.push(a,b);xs.push(a);zs.push(b);
    }
    const part={pts:new Float32Array(pts),x0:min(...xs),x1:max(...xs),
      z0:min(...zs),z1:max(...zs),top:y+top,k,gw:false,win:slot-assigned,proceduralFacade:0};
    if(under!=null){part.bx=part.x0;part.bz=part.z0;part.rt=y+under;}
    assigned=slot;
    coll.push(part);
  }
  return {block,face,rail,pane,hit};
}
