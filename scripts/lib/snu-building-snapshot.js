// Browser adapter for bake-snu-buildings.py. Run the original campus generators with
// index.html's bilinear elevation, metre coordinates and immediate detail generation.
// Trees belong to the destination map, and animated material effects are baked at daylight.
function prepare(D, ids) {
 window.WoodlandTrees={instances:()=>new THREE.Group()};
 window.CampusCars={placeSteps:function*(){return new THREE.Group();}};
 window.BuildQueue={slices:(k,f)=>{f(Infinity)},wrap:(k,a,b)=>typeof a==='function'?a:b,add:(k,f)=>f()};
 window.setInterval=()=>0;
 let seed=1;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const T=THREE,scene=new T.Scene(),camera=new T.PerspectiveCamera();
 const [X0,Z0,X1,Z1]=D.bounds,GN=D.hm.n,HV=D.hm.v,BASE=40;
 function hAt(x,z){
   const u=(x-X0)/(X1-X0)*(GN-1),v=(z-Z0)/(Z1-Z0)*(GN-1),c=Math.floor(u),r=Math.floor(v),a=u-c,b=v-r,k=r*GN+c;
   return (1-b)*(HV[k]*(1-a)+a*HV[k+1])+b*(HV[k+GN]*(1-a)+a*HV[k+GN+1])-BASE;
 }
 const B=D.b.filter(b=>ids.includes(b.d)).map(b=>{
   const q=b.p.map(([x,z])=>hAt(x,z)),ground=Math.min(...q),top=Math.max(...q)+b.h,H=top-ground;
   const mesh=new T.Mesh(BuildingGeometry.shell(b.p,H,false));
   mesh.position.y=ground-.3;scene.add(mesh);mesh.name=b.d;
   const x=b.p.map(p=>p[0]),z=b.p.map(p=>p[1]);
   return {...b,mesh,ground,top,H,dong:b.d,name:b.n,inCampus:true,bb:[Math.min(...x),Math.min(...z),Math.max(...x),Math.max(...z)]}
 });
 camera.position.set(B[0].c[0],100,B[0].c[1]);
 window.__g={scene,camera,B,hAt,D,MATS:{},renderer:{capabilities:{isWebGL2:true}},makeLabel:()=>new T.Object3D(),buildingAt:()=>null};
}

function capture() {
 const {B,hAt,scene}=__g,T=THREE,out=[];
 scene.updateMatrixWorld(true);
 // Central Library surface categories from central-library.js, daytime linear reflectance.
 const palette=[
 [.82,.7,.51],[.07,.10,.12],[.26,.25,.24],[.52,.52,.50],[.74,.65,.48],[.29,.29,.30],[.3,.42,.22],
 [.73,.70,.63],[.73,.70,.63],[.73,.70,.63],[.73,.70,.63],[.75,.72,.65],[.74,.71,.64],[.55,.55,.53],
 [.09,.13,.14],[.8,.78,.72],[.79,.76,.70],[.30,.30,.31],[.65,.52,.32],[.62,.56,.43],[.052,.062,.062],
 [.53,.59,.60],[.66,.34,.15],[.10,.22,.22],[.16,.24,.23],[.36,.45,.41],[.38,.42,.44]];
 function pack(a) {
   let s='',v=new Uint8Array(a.buffer);
   for(let i=0;i<v.length;i+=8192)s+=String.fromCharCode(...v.subarray(i,i+8192));
   return btoa(s);
 }
 const rmCache=new WeakMap();
 function avgRM(img) {
   if(!rmCache.has(img)){
     const c=document.createElement('canvas');c.width=64;c.height=64;
     const ctx=c.getContext('2d',{willReadFrequently:true});
     ctx.drawImage(img,0,0,64,64);
     const d=ctx.getImageData(0,0,64,64).data;
     let g=0,b=0;for(let i=0;i<d.length;i+=4){g+=d[i+1];b+=d[i+2];}
     const n=d.length/4*255;
     rmCache.set(img,[g/n,b/n]);
   }
   return rmCache.get(img);
 }
 const tileCache=new Map();
 function sliceTile(img, u0, v0, du, dv, alpha) {
   const key=`${u0.toFixed(4)},${v0.toFixed(4)},${du.toFixed(4)},${dv.toFixed(4)},${alpha?1:0}`;
   if(!tileCache.has(key)){
     const sx=Math.max(0,Math.round(u0*img.width)),sy=Math.max(0,Math.round((1-v0-dv)*img.height));
     const sw=Math.max(1,Math.min(img.width-sx,Math.round(du*img.width)));
     const sh=Math.max(1,Math.min(img.height-sy,Math.round(dv*img.height)));
     const c=document.createElement('canvas');c.width=256;c.height=256;
     c.getContext('2d').drawImage(img,sx,sy,sw,sh,0,0,256,256);
     tileCache.set(key,c.toDataURL(alpha?'image/png':'image/jpeg',.88));
   }
   return tileCache.get(key);
 }
 const centralLib=B.length===2&&B[0].dong==='62';
 const meshes=[];scene.traverseVisible(o=>{if(o.isMesh&&o.material.visible!==false)meshes.push(o)});
 for(const o of meshes){
   const g=o.geometry,{position:p,color:c,uv,ck,tile}=g.attributes;
   // Keep the library pillars, roof fittings and stone stairs, omit the adjacent cafe, vegetation and road site meshes.
   if(o.name==='eng301-site')continue;
   if(centralLib&&!B.some(b=>b.mesh===o)&&!meshes.slice(-3).includes(o))continue;
   const b=B.find(b=>b.mesh===o)||B[0],base=hAt(...b.c);
   // Central library accessories share two instanced batches. Associate each box with its own building.
   const library=centralLib&&o.isInstancedMesh;
   const roof=library&&o===meshes.at(-2);
   const groups=Array.isArray(o.material)?g.groups:[{start:0,count:g.index?.count||p.count}];
   for(const {start,count,materialIndex} of groups){
     const m=Array.isArray(o.material)?o.material[materialIndex]:o.material;
     if(!m?.visible||!count)continue;
     const tex=m.map?.image;
     const hasAlpha=!!(m.alphaTest||m.transparent);
     const pic=tex&&!tile?tex.toDataURL(hasAlpha?'image/png':'image/jpeg',.88):undefined;
     const rough=ck ? .52 : (m.roughness ?? .85)*(m.roughnessMap?.image?avgRM(m.roughnessMap.image)[0]:1);
     const metal=ck ? .12 : (m.metalness ?? 0)*(m.metalnessMap?.image?avgRM(m.metalnessMap.image)[1]:1);
     const batches=new Map(),v=new T.Vector3(),mat=new T.Matrix4(),rgb=new T.Color(),t=new T.Vector2();
     m.map?.updateMatrix();
     for(let j=0;j<(o.isInstancedMesh?o.count:1);j++){
       mat.copy(o.matrixWorld);rgb.copy(m.color);
       if(o.isInstancedMesh){
         o.getMatrixAt(j,mat);mat.premultiply(o.matrixWorld);
         if(o.instanceColor)rgb.multiply(new T.Color().fromArray(o.instanceColor.array,3*j));
       }
       let owner=b;
       if(library){
         const y=new T.Box3().setFromBufferAttribute(p).applyMatrix4(mat).max.y;
         if(y-base>(roof?42:32)) owner=B[1];
       }
       const floor=hAt(...owner.c);
       for(let k=start;k<start+count;k+=3){
         let batchPic=pic;
         if(tile&&tex){
           const i0=g.index?g.index.getX(k):k;
           batchPic=sliceTile(tex,tile.getX(i0),tile.getY(i0),tile.getZ(i0),tile.getW(i0),hasAlpha);
         }
         const bKey=owner.dong+'|'+(batchPic||'');
         if(!batches.has(bKey))batches.set(bKey,{owner,pic:batchPic,vertices:[]});
         const vertices=batches.get(bKey).vertices;
         for(let s=0;s<3;s++){
           const i=g.index?g.index.getX(k+s):k+s;
           v.fromBufferAttribute(p,i).applyMatrix4(mat);
           if(batchPic){t.fromBufferAttribute(uv,i).applyMatrix3(m.map.matrix);if(m.map.flipY)t.y=1-t.y;}
           const color=ck?palette[ck.getX(i)]:m.vertexColors&&c?[c.getX(i)*rgb.r,c.getY(i)*rgb.g,c.getZ(i)*rgb.b]:rgb.toArray();
           vertices.push(v.x,v.y-floor,v.z,...color,t.x,t.y);
         }
       }
     }
     for(const {owner,pic:bPic,vertices} of batches.values())out.push({dong:owner.dong,at:owner.c,raw:pack(new Float32Array(vertices)),pic:bPic,
       rough:+rough.toFixed(3),metal:+metal.toFixed(3),alpha:m.alphaTest,opacity:m.opacity,
       off:m.polygonOffset?[m.polygonOffsetFactor,m.polygonOffsetUnits]:null});
   }
 }
 return out;
}
