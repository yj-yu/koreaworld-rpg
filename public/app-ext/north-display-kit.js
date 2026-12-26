// Shared by small freestanding street displays. Use local coordinates
// to keep the channels in the frames crisp even far from Seoul.
const tau=Math.PI*2;
export function workshop(T,height=256,blank=[477,35,0,0]) {
  let ox=0,oy=0,oz=0,cs=1,sn=0;
  function place(x,y,z,angle){
    ox=x;oy=y;oz=z;
    cs=Math.cos(angle*tau/360);sn=Math.sin(angle*tau/360);
  }
  const pos=[],norm=[],rgb=[],uv=[],idx=[],colors=new Map();
  const ab=new T.Vector3(),ac=new T.Vector3();
  function face(a,b,c,d,col,art,shade=1) {
    const n=pos.length/3;
    ab.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
    ac.set(c[0]-a[0],c[1]-a[1],c[2]-a[2]);
    ab.cross(ac).normalize();
    if(!colors.has(col))colors.set(col,new T.Color(col));
    const color=colors.get(col);
    const [x,y,w,h]=art || blank;
    for(const [i,p] of (d?[a,b,c,d]:[a,b,c]).entries()){
      const weight=i<2?shade:1;
      pos.push(ox+cs*p[0]-sn*p[2],oy+p[1],oz+sn*p[0]+cs*p[2]);
      norm.push(Math.round(127*(cs*ab.x-sn*ab.z)),Math.round(127*ab.y),Math.round(127*(sn*ab.x+cs*ab.z)));
      rgb.push(Math.round(65535*color.r*weight),Math.round(65535*color.g*weight),Math.round(65535*color.b*weight));
      uv.push(Math.round(65535*(x+(i===1||i===2?w:0))/512),Math.round(65535*(1-(y+(i<2?h:0))/height)));
    }
    idx.push(n,n+1,n+2);
    if(d)idx.push(n,n+2,n+3);
  }
  function front(x,y,z,w,h,col,art,shade) {
    face([x-w/2,y-h/2,z],[x+w/2,y-h/2,z],[x+w/2,y+h/2,z],[x-w/2,y+h/2,z],col,art,shade);
  }
  function box(x,y,z,w,h,d,col,art,shade=.88) {
    const a=x-w/2,b=x+w/2,l=y-h/2,t=y+h/2,f=z+d/2,r=z-d/2;
    const A=[a,l,f],B=[b,l,f],C=[b,t,f],D=[a,t,f];
    const E=[a,l,r],F=[b,l,r],G=[b,t,r],H=[a,t,r];
    face(A,B,C,D,col,art,shade);
    face(F,E,H,G,col,art,shade);
    face(B,F,G,C,col,art,shade);
    face(E,A,D,H,col,art,shade);
    face(D,C,G,H,col);
    face(E,F,B,A,col);
  }
  function barrel(x,z,profile,count=10) {
    for(let i=0;i<count;i++){
      const point=(j,k)=>{
        const t=-(i+k)*tau/count,[y,r]=profile[j];
        return [x+r*Math.cos(t),y,z+r*Math.sin(t)];
      };
      const last=profile.length-1;
      for(let j=0;j<last;j++)face(point(j,0),point(j,1),point(j+1,1),point(j+1,0),profile[j][2],null,.79);
      face([x,profile[last][0],z],point(last,0),point(last,1),null,profile[last-1][2]);
    }
  }
  function finish(){
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geometry.setAttribute('normal',new T.BufferAttribute(new Int8Array(norm),3,true));
    geometry.setAttribute('color',new T.BufferAttribute(new Uint16Array(rgb),3,true));
    geometry.setAttribute('uv',new T.BufferAttribute(new Uint16Array(uv),2,true));
    geometry.setIndex(idx);
    geometry.computeBoundingBox();geometry.computeBoundingSphere();
    return geometry;
  }
  return {place,face,front,box,barrel,finish,get count(){return pos.length/3;}};
}

export function footprint({x,z,y,angle},halfWidth,back,front,top) {
  const t=angle*tau/360,c=Math.cos(t),s=Math.sin(t),pts=[];
  let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity;
  for(const [u,v] of [[-halfWidth,back],[halfWidth,back],[halfWidth,front],[-halfWidth,front]]){
    const a=x+c*u-s*v,b=z+s*u+c*v;
    pts.push(a,b);
    x0=Math.min(x0,a);x1=Math.max(x1,a);
    z0=Math.min(z0,b);z1=Math.max(z1,b);
  }
  return {x0,z0,x1,z1,pts,low:y-.22,top:y+top};
}

// Height on a dry plot in one inland relief tile. Match the same
// decimetre vertices and triangles used under the player's feet.
export function plotHeight(tx,tz,{heights}){
  const read=i=>Math.round(heights[i]*10)*.1;
  return (x,z)=>{
    const a=(x-tx*1000+20)/10,b=(z-tz*1000+20)/10;
    const i=Math.floor(a),j=Math.floor(b),p=i+j*105,u=a-i,v=b-j;
    return u+v<1?read(p)*(1-u-v)+read(p+1)*u+read(p+105)*v
      :read(p+106)*(u+v-1)+read(p+105)*(1-u)+read(p+1)*(1-v);
  };
}
