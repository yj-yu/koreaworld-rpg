// The wall of Deoksugung, 4 m at a time. Close to the player stands the surveyed wall (public/models/khs/fence.glb, 14,736 triangles a piece),
// farther off a plain form of 32 triangles with the colours of the same survey (scripts/bake-palace-wall.mjs). All pieces of one form are one draw a material.
import {placed} from '../lib/picture-stream.js';

export const NEAR=14, FAR=17, LOAD=60;   // metres: surveyed from here, plain again from here, fetched from here
const SINK=.44, TALL=4.465, THICK=.76;    // the foot goes this deep into the ground, height and thickness scale of the surveyed piece

// The pieces of a wall: [x, z, yaw, length, height over the ground, plain also near by].
export function pieces(walls){
  const out=[];
  for(const [x0,z0,x1,z1,h,plain=0] of walls){
    const long=Math.hypot(x1-x0,z1-z0),n=Math.ceil(long/4),yaw=Math.atan2(z0-z1,x1-x0);
    for(let i=0;i<n;i++)out.push([x0+(i+.5)/n*(x1-x0),z0+(i+.5)/n*(z1-z0),yaw,long/n,h,plain]);
  }
  return out;
}

// Cross-section of the survey, metres: [z, y] and where the point is in the picture (u across the wall's length, v from the top of the picture).
const FRONT=572/828, front=y=>(1-y/TALL)*FRONT, above=z=>FRONT+(1-FRONT)*(z+.985)/1.97;
export function plainGeometry(T){
  const P=[],U=[],I=[];
  const quad=(a,b,va,vb,s)=>{       // a, b: lower and upper edge on the side s
    const n=P.length/3;
    for(const [x,[z,y],v] of [[-2*s,a,va],[2*s,a,va],[2*s,b,vb],[-2*s,b,vb]]){P.push(x,y,z*s);U.push(x/4+.5,1-v);}
    I.push(n,n+1,n+2,n,n+2,n+3);
  };
  for(const s of [1,-1]){
    quad([.765,0],[.6,3.71],front(0),front(3.71),s);
    quad([.6,3.71],[.97,3.74],front(3.735),front(3.745),s);   // dark wood under the eaves
    quad([.97,3.74],[.98,3.93],front(3.75),front(3.9),s);
    quad([.98,3.93],[.15,4.2],above(.97),above(.16),s);
    quad([.15,4.2],[.13,4.44],front(4.22),front(4.44),s);
    quad([.13,4.44],[0,4.465],above(.12),above(0),s);
    // the end of the wall: stone, then the gable
    const n=P.length/3,v=front(1.2),w=front(3.745);
    for(const [z,y,t] of [[.765,0,v],[-.765,0,v],[-.6,3.71,v-.12],[.6,3.71,v-.12],[.97,3.74,w],[-.97,3.74,w],[0,4.44,w]]){P.push(2*s,y,z*s);U.push(.3+z*.12,1-t);}
    I.push(n,n+1,n+2,n,n+2,n+3,n+4,n+5,n+6);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));
  g.setIndex(I);g.computeVertexNormals();
  return g;
}

// One surveyed piece costs nearly 15,000 triangles. Stop at the last
// piece the camera might see. The matrices stay in place, so the shadow
// pass and other cameras still get every piece in the original order.
function trimFence(T,mesh){
  const g=mesh.geometry,view=new T.Frustum(),m=new T.Matrix4(),boxes=[];
  if(!g.boundingBox)g.computeBoundingBox();
  let version=-1,kept=null;
  mesh.onBeforeRender=function(renderer,scene,camera){
    if(!renderer.isWebGLRenderer||camera!==globalThis.__game?.camera||kept!==null)return;
    if(version!==this.instanceMatrix.version){
      for(let i=0;i<this.count;i++){
        this.getMatrixAt(i,m);
        (boxes[i]??=new T.Box3()).copy(g.boundingBox).applyMatrix4(m).expandByScalar(.05);
      }
      version=this.instanceMatrix.version;
    }
    view.setFromProjectionMatrix(m.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(this.matrixWorld));
    kept=this.count;
    while(this.count&&!view.intersectsBox(boxes[this.count-1]))this.count--;
  };
  mesh.onAfterRender=function(){
    if(kept!==null){this.count=kept;kept=null;}
  };
}

export function createWall(T,parent,walls,ox,oz,ground,loadFence){
  const list=pieces(walls),n=list.length,o=new T.Object3D(),full=[],m=new T.Matrix4();
  o.rotation.order='YXZ';
  for(const [x,z,yaw,l,h] of list){
    o.position.set(x,ground(ox+x,oz+z)-SINK,z);o.rotation.y=yaw;o.scale.set(l/4,(h+SINK)/TALL,THICK);o.updateMatrix();full.push(o.matrix.clone());
  }
  // one grey point until the picture is here, so that the shader is built once
  const dot=document.createElement('canvas'),picture=new Image();dot.width=dot.height=1;
  const pen=dot.getContext('2d');pen.fillStyle='#8b8272';pen.fillRect(0,0,1,1);
  const map=new T.CanvasTexture(dot);
  picture.onload=()=>{map.dispose();map.image=picture;map.needsUpdate=true;};
  picture.crossOrigin='anonymous';picture.src=new URL('deoksu-wall.jpg',import.meta.url).href;
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  const plain=new T.InstancedMesh(plainGeometry(T),new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:2.5,roughness:.92}),n);
  plain.name='palace-wall-plain';
  const fine=[],near=new Uint8Array(n);let state=0;
  const lay=()=>{
    let a=0,b=0;
    for(let i=0;i<n;i++)if(near[i]){for(const [mesh,own] of fine)mesh.setMatrixAt(b,m.multiplyMatrices(full[i],own));b++;}else plain.setMatrixAt(a++,full[i]);
    plain.count=a;plain.instanceMatrix.needsUpdate=true;plain.visible=a>0;
    for(const [mesh] of fine){mesh.count=b;mesh.instanceMatrix.needsUpdate=true;mesh.visible=b>0;}
  };
  plain.castShadow=plain.receiveShadow=true;plain.frustumCulled=false;parent.add(plain);lay();
  function fetchFine(){
    state=1;
    loadFence().then(model=>{
      model.position.set(-1.661,4.516,-2.07);model.updateMatrixWorld(true);
      // where the pieces stand, for the levels of their pictures
      const places=full.map(f=>{const p=new T.Object3D();p.matrixAutoUpdate=false;p.matrix.multiplyMatrices(f,model.matrixWorld);parent.add(p);return p;});
      parent.updateMatrixWorld(true);
      model.traverse(q=>{
        if(!q.isMesh)return;
        const mesh=new T.InstancedMesh(q.geometry,q.material,n);
        mesh.name='palace-wall-fine';mesh.castShadow=mesh.receiveShadow=true;mesh.frustumCulled=false;mesh.count=0;mesh.visible=false;
        trimFence(T,mesh);
        parent.add(mesh);fine.push([mesh,q.matrixWorld.clone()]);
      });
      placed(model,places);state=2;
    }).catch(err=>{state=3;console.warn('KHS fence',err);});
  }
  // Solid boxes in map metres for the walker, cars and residents.
  const solid=list.map(([x,z,yaw,l],i)=>{
    const c=Math.cos(yaw),s=Math.sin(yaw),pts=new Float32Array([[-l/2,-.58],[l/2,-.58],[l/2,.58],[-l/2,.58]].flatMap(([u,v])=>[ox+x+u*c+v*s,oz+z-u*s+v*c]));
    const X=[0,2,4,6].map(k=>pts[k]),Z=[1,3,5,7].map(k=>pts[k]);
    return {pts,x0:Math.min(...X),z0:Math.min(...Z),x1:Math.max(...X),z1:Math.max(...Z),top:full[i].elements[13]+SINK+list[i][4],mgate:1};
  });
  let shut=null;
  return {
    pieces:n,plain,fine,
    solid(on){
      const collider=globalThis.__game?.streamer?.collider;
      if(on&&collider?.addExtra&&shut!==collider){collider.addExtra(solid);shut=collider;}
      else if(!on&&shut){shut.removeExtra(solid);shut=null;}
    },
    update(P){
      let least=Infinity,change=false;
      for(let i=0;i<n;i++){
        const d=Math.hypot(P.x-ox-list[i][0],P.z-oz-list[i][1]);
        if(list[i][5])continue;
        if(d<least)least=d;
        if(state===2){const v=d<(near[i]?FAR:NEAR)?1:0;if(v!==near[i]){near[i]=v;change=true;}}
      }
      if(!state&&least<LOAD)fetchFine();
      if(change)lay();
    },
  };
}

// Earth bed behind a wall. The ground knows its kind only every 10 m, so the street's paving in front reaches through under the wall
// into the garden. This strip lies over it on the left side of the line, `wide` metres, and thins out at its far edge.
// Several beds in one mesh, each with its own walls, width and tint.
export function createBed(T,parent,beds,ox,oz,ground){
  const P=[],C=[],U=[],I=[],row=6;
  for(const {walls,wide=13,tint=0xc9c4bb} of beds){
    const across=[.2,.15*wide,.3*wide,.46*wide,.8*wide,wide],{r,g,b}=new T.Color(tint),from=P.length/3;let gone=0;
    walls.forEach(([ax,az,bx,bz],w)=>{
      const l=Math.hypot(bx-ax,bz-az),n=Math.ceil(l/2),dir=[(bz-az)/l,-(bx-ax)/l],next=walls[w+1];
      for(let i=w?1:0;i<=n;i++){
        if(i<n&&(w&&l*i/n<4||next&&l-l*i/n<4))continue; // room for the slanted joint at a corner
        // at a corner halfway between both walls, else the strips fold over each other
        let [nx,nz]=dir;
        if(i===n&&next){const m=Math.hypot(next[2]-next[0],next[3]-next[1]);nx+=(next[3]-next[1])/m;nz-=(next[2]-next[0])/m;const k=2/(nx*nx+nz*nz);nx*=k;nz*=k;}
        const x=ax+(bx-ax)*i/n,z=az+(bz-az)*i/n,at=gone+(l*i/n);
        across.forEach((v,k)=>{
          // the edge wavers, and the first and last metres fade as well
          const u=k===row-1?v+wide/13*(Math.sin(at*.41)*.8+Math.sin(at*.17+2)*.9):v,X=x+nx*u,Z=z+nz*u;
          P.push(X,ground(ox+X,oz+Z)+.05,Z);U.push(at/3,u/3);
          const end=!w&&i===0||w===walls.length-1&&i===n;C.push(r,g,b,k===row-1||end?0:1);
        });
      }
      gone+=l;
    });
    for(let a=from;a+row<P.length/3;a+=row)for(let k=0;k<row-1;k++){const i=a+k,j=i+row;I.push(i,j,i+1,i+1,j,j+1);}
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setAttribute('color',new T.Float32BufferAttribute(C,4));
  g.setIndex(I);g.computeVertexNormals();
  // sand of weathered granite: grains and pebbles, the same every time
  const c=document.createElement('canvas'),pen=c.getContext('2d');c.width=c.height=256;let s=7;const rnd=()=>(s=s*16807%2147483647)/2147483647;
  pen.fillStyle='#b8a386';pen.fillRect(0,0,256,256);
  for(let i=0;i<5200;i++){const v=rnd(),d=v>.985?3:v>.8?2:1;pen.fillStyle=['#a89276','#c6b294','#9c876c','#b19b7d','#cdbda2'][rnd()*5|0];pen.fillRect(rnd()*256|0,rnd()*256|0,d,d);}
  const map=new T.CanvasTexture(c);map.wrapS=map.wrapT=T.RepeatWrapping;map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  const mesh=new T.Mesh(g,new T.MeshStandardMaterial({map,vertexColors:true,transparent:true,depthWrite:false,roughness:1,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));
  mesh.name='palace-wall-bed';mesh.receiveShadow=true;parent.add(mesh);
  return mesh;
}
