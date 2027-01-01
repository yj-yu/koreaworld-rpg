import { plain } from './paint.js';

const { min, max, hypot } = Math;
const white = 0xffffff;

// Build in local coordinates for stable centimetre details even at the
// eastern end of the map. Collisions stay in the game's horizontal frame.
export function batch(T, x0, z0) {
  const xyz=[], uv=[], colors=[], index=[], boxes=[];
  const rgb = new T.Color();
  let last = -1;
  function vertex(p, tint, u, v) {
    xyz.push(p[0]-x0,p[1],p[2]-z0);
    uv.push(u/1024, 1-v/1024);
    if (last!==tint) { rgb.setHex(tint); last=tint; }
    colors.push(rgb.r, rgb.g, rgb.b);
  }
  function face(a,b,c,d,tint=white,[u,v,w,h]=plain) {
    const i=xyz.length/3;
    vertex(a,tint,u,v+h);vertex(b,tint,u+w,v+h);
    vertex(c,tint,u+w,v);vertex(d,tint,u,v);
    index.push(i,i+1,i+2,i,i+2,i+3);
  }
  function quad(x,y,z,u,v,w,h,color,tex) {
    const dx=u*w/2, dz=v*w/2;
    face([x-dx,y,z-dz],[x+dx,y,z+dz],[x+dx,y+h,z+dz],[x-dx,y+h,z-dz],color,tex);
  }
  function solid(a,b,width,top) {
    const x=b[0]-a[0],z=b[2]-a[2],r=width/(2*hypot(x,z));
    const u=z*r,v=-x*r;
    boxes.push({
      x0:min(a[0],b[0])-Math.abs(u), x1:max(a[0],b[0])+Math.abs(u),
      z0:min(a[2],b[2])-Math.abs(v), z1:max(a[2],b[2])+Math.abs(v),
      pts:[a[0]+u,a[2]+v,b[0]+u,b[2]+v,b[0]-u,b[2]-v,a[0]-u,a[2]-v],
      top
    });
  }
  function post(x,y,z,u,v,w,d,h,color,cap) {
    const a=u*w/2,b=v*w/2,c=-v*d/2,e=u*d/2;
    const p=[[x-a+c,y,z-b+e],[x+a+c,y,z+b+e],[x+a-c,y,z+b-e],[x-a-c,y,z-b-e]];
    const q=p.map(([i,j,k])=>[i,j+h,k]);
    for (let i=0;i<4;i++) {
      const j=(i+1)%4;
      face(p[i],p[j],q[j],q[i],color);
    }
    face(...q,cap??color);
  }
  // Flat metal strips are always double sided.
  function strip(a,b,w,color,axis=[0,1,0]) {
    const side=(p,s)=>[p[0]+axis[0]*s*w,p[1]+axis[1]*s*w,p[2]+axis[2]*s*w];
    face(side(a,-.5),side(b,-.5),side(b,.5),side(a,.5),color);
  }
  function finish(mat,name) {
    if (!index.length) return;
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.setIndex(index);
    g.computeVertexNormals();
    g.computeBoundingSphere();
    const mesh=new T.Mesh(g,mat);
    mesh.position.set(x0,0,z0);
    mesh.receiveShadow=true;
    mesh.name=name;
    return mesh;
  }
  return { face,quad,post,strip,solid,finish,boxes };
}
