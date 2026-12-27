// Shared by roadside figures. All points are local to a
// person or tool. The shoulders and hand grips determine the elbows.
const {PI,sin,cos,hypot}=Math;

// Horizontal rings around a vertical axis. The centre of the relief
// changes with every layer, so split each side along its diagonal.
export function rings(kit,rows,n=8){
  let prev;
  for(const [u,y,v,w,d,col] of rows){
    const row=[];
    for(let i=0;i<n;i++){
      const a=-i*PI*2/n;
      row.push([u+w*cos(a),y,v+d*sin(a)]);
    }
    if(prev)for(let i=0;i<n;i++){
      const j=(i+1)%n;
      kit.face(prev[i],prev[j],row[j],null,col,null,.849);
      kit.face(prev[i],row[j],row[i],null,col,null,.849);
    }
    prev=row;
  }
  const [u,y,v,,,col]=rows.at(-1);
  for(let j=0;j<n;j++)kit.face([u,y,v],prev[j],prev[(j+1)%n],null,col);
}

// Align each sleeve with its arm. Use a reference axis away from
// the joint direction so the cuff never twists between the two poses.
function sleeve(kit,a,b,r,along,shirt,trim){
  const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2];
  const d=hypot(dx,dy,dz),h=along?hypot(dx,dz):hypot(dy,dz);
  const u=along?dz/h:0,v=along?0:dz/h,w=along?-dx/h:-dy/h;
  const i=(dy*w-dz*v)/d,j=(dz*u-dx*w)/d,k=(dx*v-dy*u)/d;
  function mark(m,n){
    const t=[-.064,.093,.799,1.09][n],rho=[.764,1.06,.923,.826][n]*r;
    const p=rho*cos(m*PI/3),q=rho*sin(m*PI/3);
    return [a[0]+t*dx+u*p+i*q,a[1]+t*dy+v*p+j*q,a[2]+t*dz+w*p+k*q];
  }
  for(let m=0;m<6;m++){
    for(let n=0;n<3;n++)kit.face(mark(m,n),mark(m+1,n),mark(m+1,n+1),mark(m,n+1),
      n===2?trim:shirt,null,.843);
    kit.face(a,mark(m+1,0),mark(m,0),null,shirt);
  }
}

// Intersection of two spheres in a plane through shoulder, elbow
// and grip. Bend the upper arms outwards and down at a fixed length.
export function arm(kit,a,b,side,shirt,glove){
  const [x,y,z]=a,dx=b[0]-x,dy=b[1]-y,dz=b[2]-z;
  const d=hypot(dx,dy,dz),along=.5*(1+(.323**2-.306**2)/(d*d));
  const t=(.55*side*dz-dy-.36*dx)/(d*d);
  const q=-.36-t*dx,r=-1-t*dy,w=.55*side-t*dz;
  const n=Math.sqrt(.323**2-(along*d)**2)/hypot(q,r,w);
  const elbow=[x+along*dx+n*q,y+along*dy+n*r,z+along*dz+n*w];
  const p=k=>elbow.map((v,j)=>v+(b[j]-v)*k);
  sleeve(kit,a,elbow,.082,false,shirt,shirt);
  sleeve(kit,elbow,p(.887),.069,true,shirt,glove);
  const [u,h,v]=b;
  rings(kit,[[u,h-.05,v,.042,.037],[u,h-.021,v,.059,.055,glove],
    [u-.008,h+.047,v,.055,.044,glove],[u-.024,h+.058,v,.036,.028,glove]],7);
  kit.box(u+.032,h+.029,v-side*.033,.061,.035,.042,glove);
}

// Bend through a middle pose with position and normal deltas. Keep the
// number and order of vertices fixed in the supplied pose builder.
export function* flex(T,pose){
  const arm=pose(0),base=arm.attributes.position;
  arm.morphAttributes.position=[];
  arm.morphAttributes.normal=[];
  arm.morphTargetsRelative=true;
  for(const t of [.5,1]){
    yield;
    const f=pose(t),p=f.attributes.position;
    for(let i=0;i<p.array.length;i++)p.array[i]-=base.array[i];
    arm.morphAttributes.position.push(p);
    // The folded sleeve turns enough for its highlights to shift.
    // Unpack the signed bytes before subtracting the resting normal.
    const d=new Float32Array(p.array.length);
    const a=arm.attributes.normal,b=f.attributes.normal;
    for(let i=0;i<d.length;i++)d[i]=(b.array[i]-a.array[i])/127;
    arm.morphAttributes.normal.push(new T.BufferAttribute(d,3));
    f.dispose();
  }
  arm.computeBoundingBox();arm.computeBoundingSphere();
  return arm;
}
