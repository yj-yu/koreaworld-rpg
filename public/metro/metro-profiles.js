// Sweep metre-scale sections into one indexed train mesh per moving part.
// UV.x is the material code used by metro-finish, as on the station boxes.
export function profiles(T) {
  const vertices=[], colours=[], indices=[], uv=[], paint=new T.Color();
  function vertex(x,y,z,finish) {
    vertices.push(x,y,z);
    colours.push(paint.r,paint.g,paint.b);
    uv.push(finish,0);
  }
  function strip(a,b,n,loop=true) {
    for(let i=0;i<(loop?n:n-1);i++) {
      const j=(i+1)%n;
      indices.push(a+i,b+i,a+j,a+j,b+i,b+j);
    }
  }
  // Rectangular section with quarter round corners. A second, inset
  // section leaves the opening clear all the way through the gasket.
  function trim(x,y,z,w,h,r,depth,rim,col,end=false,finish=0) {
    paint.setHex(col);
    const start=vertices.length/3, n=16;
    for(const inset of rim ? [0,rim] : [0]) {
      for(const d of [-depth/2,depth/2]) {
        for(let i=0;i<n;i++) {
          const k=i>>2, a=(k+(i%4)/3)*Math.PI/2;
          const radius=Math.max(.003,r-inset);
          const u=(k===1||k===2?-1:1)*(w/2-r)+radius*Math.cos(a);
          const v=(k>=2?-1:1)*(h/2-r)+radius*Math.sin(a);
          vertex(x+(end?d:u),y+v,z+(end?u:d),finish);
        }
      }
    }
    strip(start,start+n,n);
    if(rim) {
      strip(start+3*n,start+2*n,n);
      strip(start+2*n,start,n);
      strip(start+n,start+3*n,n);
    } else {
      // Duplicate cap vertices for sharp planar faces.
      for(const base of [start,start+n]) {
        const a=vertices.length/3;
        for(let i=0;i<n;i++) {
          const j=(base+i)*3;
          vertex(vertices[j],vertices[j+1],vertices[j+2],finish);
          if(i>=2) indices.push(a,a+i-1,a+i);
        }
      }
    }
  }
  // The bend plane stays fixed along a handrail. Average adjacent segment
  // directions at corners to keep the rings perpendicular to the path.
  function tube(points,r,col,axis=0,finish=3,sides=8) {
    paint.setHex(col);
    const tangent=new T.Vector3(),u=new T.Vector3(),v=new T.Vector3();
    const start=vertices.length/3;
    for(let i=0;i<points.length;i++) {
      const p=points[i], a=points[i-1]||p, b=points[i+1]||p;
      tangent.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize();
      u.set(0,0,0).setComponent(axis,1);
      v.crossVectors(tangent,u);
      for(let j=0;j<sides;j++) {
        const t=j*2*Math.PI/sides, s=r*Math.sin(t), c=r*Math.cos(t);
        vertex(p[0]+s*v.x+c*u.x,p[1]+s*v.y+c*u.y,p[2]+s*v.z+c*u.z,finish);
      }
      if(i) strip(start+(i-1)*sides,start+i*sides,sides);
    }
  }
  function seat(x,side,pink,platform=false) {
    // Continuous seat pan, lumbar radius, backrest and rolled front lip.
    const shape=[[.76,.413],[.753,.466],[.783,.492],[.91,.492],[1.121,.464],
      [1.17,.48],[1.203,.517],[1.23,.64],[1.257,.94],[1.278,.986],[1.307,1.005],[1.35,.998]];
    const start=vertices.length/3;
    for(const dx of [-.255,-.226,-.211,-.15,0,.15,.211,.226,.255]) {
      const edge=Math.abs(dx), border=edge>.22, rise=.033*(dx/.255)**4;
      paint.setHex(platform ? (border?0x215646:0x316c52) : border?0xe1e7e8:pink?0xbb5a80:0x354979);
      for(const [d,y] of shape) {
        vertex(x+dx,y+rise*(y<.59?1:.16),1.7+side*(d-(y>.5?rise:0)),border||platform?8:5);
      }
      const b=vertices.length/3-shape.length;
      if(b!==start) strip(b-shape.length,b,shape.length,false);
    }
  }
  function bake() {
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    geometry.setAttribute('color',new T.Float32BufferAttribute(colours,3));
    geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    return geometry;
  }
  return {trim,tube,seat,bake};
}
