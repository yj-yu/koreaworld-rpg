// 불상 한 점의 정점과 충돌체만 담는다. 월드 좌표를 정점에 직접 쓰면 멀리서 이음선이 벌어진다.
// +u는 정면에서 보는 오른쪽, +v는 불상에서 참배객을 향한 방향이다.
const { PI, sin, cos, max, min } = Math, tau = 2 * PI;
const world = (x,z,fx,fz,u,v) => [x+u*fz+v*fx, z-u*fx+v*fz];
export const ring = (n, point) => Array.from({length:n}, (_,i) => point(i*tau/n, i));
export function rimSamples({ x,z },fx,fz,rim) {
  return [[x,z], ...ring(16, a => world(x,z,fx,fz,rim*sin(a),rim*cos(a)))];
}

export function sculpture({ THREE,x,z,base,fx,fz,robe,skin,grain,sides=24 }) {
  const P=[], N=[], C=[], I=[], solids=[], palette=new Map();

  let offset=0;
  function vertex([u,y,v], color, light=1) {
    const j=P.length/3;
    P.push(u*fz+v*fx,y+offset,-u*fx+v*fz);
    let k=palette.get(color);
    if (!k) palette.set(color,k=new THREE.Color(color));
    // 조각면의 약한 색 편차는 정점마다 한 번만 굽는다.
    const t=color===robe||color===skin ? grain*sin(7*u-5*v+23*y)*cos(15*u+19*v):0;
    C.push(Math.round(k.r*(light+t)*255),Math.round(k.g*light*255),Math.round(k.b*(light-t)*255));
    return j;
  }
  function strip(rows, color, close=true) {
    let prev;
    for (const row of rows) {
      const ids=row.map(([u,y,v,light])=>vertex([u,y,v],color,light));
      if (prev) for (let i=0;i<ids.length-(close?0:1);i++) {
        const k=(i+1)%ids.length;
        I.push(prev[i],prev[k],ids[k],prev[i],ids[k],ids[i]);
      }
      prev=ids;
    }
    return prev;
  }
  // 단면 위아래를 같은 정점으로 이어 법선이 무릎과 어깨 굴곡을 따른다.
  function loft(n, rows, color) {
    strip(rows.map(([y,w,d,z=0,x=0,l=1])=>ring(n,a=>[x+w*sin(a),y,z+d*cos(a),l])),color);
  }
  function frame(path,i,normal) {
    const a=path[max(0,i-1)], b=path[min(path.length-1,i+1)];
    const t=new THREE.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize();
    const r=new THREE.Vector3().crossVectors(t,normal).normalize();
    if(!r.lengthSq()) r.crossVectors(t,new THREE.Vector3(1,0,0)).normalize();
    normal.crossVectors(r,t);
    const p=path[i];
    return (v,h,l=1)=>[p[0]+v*r.x+h*normal.x,p[1]+v*r.y+h*normal.y,p[2]+v*r.z+h*normal.z,l];
  }
  function tube(path,w,color,n=6,ratio=1,cap=false) {
    const front=new THREE.Vector3(0,0,1);
    const end=strip(path.map((p,i)=>{
      const R=p[3]??w, at=frame(path,i,front);
      return ring(n,a=>at(R*sin(a),ratio*R*cos(a),p[4]));
    }),color);
    if(cap) for(let i=1;i<n-1;i++) I.push(end[0],end[i],end[i+1]);
  }
  // 옷주름의 얕은 윗면과 아래로 접히는 모서리를 한 띠로 만든다.
  function fold(path,w,h,color=robe) {
    strip(path.map((p,i)=>{
      const at=frame(path,i,new THREE.Vector3(sin(p[3]||0),0,cos(p[3]||0)));
      const k=p[4]??(i===0||i===path.length-1 ? .15:1);
      return [at(-w*k,-.048,.81),at(0,h*k,1.06),at(w*k*.24,h*k*.94,1.1),at(w*k*.47,-.06,.56)];
    }),color,false);
  }
  function solid(rx,rz,y0,y1,x0=0,z0=0,n=sides,phase=0) {
    const pts=ring(n,a=>world(x,z,fx,fz,x0-rx*sin(a+phase),z0+rz*cos(a+phase)));
    const X=pts.map(p=>p[0]), Z=pts.map(p=>p[1]);
    solids.push({x0:min(...X),x1:max(...X),z0:min(...Z),z1:max(...Z),bottom:base+y0+offset,top:base+y1+offset,pts});
  }

  // 나발처럼 면을 공유하지 않는 곳만 제작 시 지정한 법선으로 덮는다.
  function rigid(j,u,h,v) { N.push(j,u,h,v); }
  function lift(height) { offset=height; }
  function finish() {
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(P),3));
    g.setAttribute('color',new THREE.BufferAttribute(new Uint8Array(C),3,true));
    g.setIndex(new THREE.BufferAttribute(new Uint16Array(I),1));
    g.computeVertexNormals();
    const n=g.attributes.normal.array;
    for (let i=0;i<N.length;i+=4) {
      const j=N[i]*3,u=N[i+1],y=N[i+2],v=N[i+3];
      n[j]=u*fz+v*fx; n[j+1]=y; n[j+2]=-u*fx+v*fz;
    }
    g.setAttribute('normal',new THREE.BufferAttribute(Int8Array.from(n,v=>Math.round(v*127)),3,true));
    g.computeBoundingSphere();
    const mesh=new THREE.Mesh(g,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.78}));
    mesh.position.set(x,base,z);
    return {mesh,solids};
  }
  return { strip, loft, tube, fold, vertex, I, solid, rigid, lift, finish };
}
