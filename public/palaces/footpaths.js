// Adapted from OpenStreetMap contributors, ODbL, way 379994148.
// The other paths are already in the road tiles. Leave clearance at the
// spirit gate and turn west around the obstacle at the Jaegung junction.
// Width is estimated. Coordinates are game metres, not survey control.
export const westPath=[
  [1272.2,-992.5],[1270.08,-987.43],[1296.72,-961.25],[1309.9,-905.11],
  [1348.71,-856.99],[1366.94,-829.74],[1396.88,-785.29],[1396,-777],
  [1400,-771],[1415,-742],[1440.51,-682.64],[1456.61,-642.48],[1462.14,-630.46]
];

// Sample the same terrain as the walker across the full path width.
// Keep the outside edges slightly buried, including on cross slopes.
export function gravel(T,ground){
  const positions=[],uv=[],indices=[];
  const line=westPath;
  let last=-1,length=0;
  for(let i=1;i<line.length;i++){
    const [x,z]=line[i-1],dx=line[i][0]-x,dz=line[i][1]-z;
    const run=Math.hypot(dx,dz),n=Math.ceil(run/1.15);
    for(let j=i===1?0:1;j<=n;j++){
      const row=positions.length/3;
      for(let k=-2;k<=2;k++){
        const u=x+dx*j/n-k*.52*dz/run,v=z+dz*j/n+k*.52*dx/run;
        const h=ground(u,v);
        positions.push(u-1370,h+(Math.abs(k)===2?-.055:.035),v+810);
        uv.push(k*.25,length/2.08+j*run/n/2.08);
        if(last>=0&&k<2){
          const a=last+k+2,b=row+k+2;
          indices.push(a,a+1,b,b,a+1,b+1);
        }
      }
      last=row;
    }
    length+=run;
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const size=128,bytes=new Uint8Array(size*size*4);
  let seed=391;
  for(let i=0;i<size*size;i++){
    seed=Math.imul(1664525,seed)+1013904223|0;
    const tone=150+(seed>>>26)-32-28*Math.pow(Math.abs(i%size/64-1),3);
    bytes.set([tone+16,tone+2,tone-21,255],4*i);
  }
  const map=new T.DataTexture(bytes,size,size);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.colorSpace=T.SRGBColorSpace;
  map.generateMipmaps=true;
  map.minFilter=T.LinearMipmapLinearFilter;
  map.magFilter=T.LinearFilter;
  map.needsUpdate=true;
  const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial({map,roughness:1}));
  mesh.position.set(1370,0,-810);
  mesh.receiveShadow=true;
  return mesh;
}
