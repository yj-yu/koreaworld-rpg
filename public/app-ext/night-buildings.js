// Loaded by URL from src/main.js. The bundle passes its own modules in.
// A tile holds only the buildings left out of the original skyline.
// Reuse its material with a simpler box, and retire a tile when the real one arrives.
export function nightBuildings(scene, skyline, buffer, heightAt, { THREE, planes, inSphere, ROOF_PALETTE, CHUNK_SIZE }) {
  const data = new DataView(buffer), tiles = new Map(), live = new Map();
  const key = (x,z) => x*65536+z;
  for (let p=0; p<data.byteLength;) {
    const tx=data.getInt8(p), tz=data.getInt8(p+1), count=data.getUint16(p+2,true);
    p+=4;
    if (count) tiles.set(key(tx,tz), {tx,tz,count,start:p});
    p+=9*count;
    if (p>data.byteLength) throw Error('Incomplete Seoul building tile');
  }
  const root = new THREE.Group();
  root.name = 'Seoul night buildings';
  root.visible = false;
  scene.add(root);
  const box = new THREE.BoxGeometry(1,1,1).translate(0,.5,0);
  const matrix = new THREE.Matrix4(), color = new THREE.Color();
  // Only visible tiles share the GPU buffers. Keep short runs packed across
  // camera turns, and skip uploads while the visible set stays unchanged.
  const pages=[], capacity=16384;
  const before=scene.onBeforeRender;
  scene.onBeforeRender=function(renderer, s, cam) {
    before.apply(this, arguments);
    if (!root.visible) return;
    const frustum=!cam.isArrayCamera && planes(cam, root.matrixWorld);
    let n=0;
    for (const entry of live.values()) {
      const {mesh}=entry, {center,radius}=mesh.boundingSphere;
      const visible=mesh.visible && (!frustum || inSphere(frustum,center.x,center.y,center.z,radius+(entry.at>=0?80:0)));
      if (!visible) {entry.at=-1;continue;}
      const start=n;
      if (entry.at!==n) {
        let from=0;
        while (from<mesh.count) {
          const page=Math.floor(n/capacity), offset=n%capacity;
          if (!pages[page]) {
            // Every visible instance is copied below. Avoid writing 16K
            // identity matrices and white tints when rebuilding after travel.
            const draw=new THREE.InstancedMesh(box,skyline.mat,0);
            draw.instanceMatrix=new THREE.InstancedBufferAttribute(new Float32Array(capacity*16),16);
            draw.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(capacity*3),3);
            draw.frustumCulled=false;
            for (const a of [draw.instanceMatrix,draw.instanceColor]) {
              a.setUsage(THREE.DynamicDrawUsage);
              a.onUpload(()=>a.clearUpdateRanges());
            }
            pages.push(draw);
            root.add(draw);
          }
          const draw=pages[page], take=Math.min(mesh.count-from,capacity-offset);
          for (const key of ['instanceMatrix','instanceColor']) {
            const dst=draw[key], stride=dst.itemSize;
            dst.array.set(mesh[key].array.subarray(from*stride,(from+take)*stride),offset*stride);
            dst.addUpdateRange(offset*stride,take*stride);
            dst.needsUpdate=true;
          }
          n+=take;
          from+=take;
        }
        entry.at=start;
      } else n+=mesh.count;
    }
    for (let i=0;i<pages.length;i++) {
      pages[i].count=Math.max(0,Math.min(capacity,n-i*capacity));
      pages[i].visible=pages[i].count>0;
    }
  };
  function add(tile) {
    const {start,count,tx,tz} = tile;
    const mesh = new THREE.InstancedMesh(box, skyline.mat, count);
    for (let i=0,p=start;i<count;i++,p+=9) {
      const x=data.getInt16(p,true), z=data.getInt16(p+2,true);
      const w=data.getUint8(p+4), d=data.getUint8(p+5), h=data.getUint8(p+6);
      const yaw=data.getUint8(p+7)*Math.PI/256, c=Math.cos(yaw), s=Math.sin(yaw);
      const y=heightAt(x,z);
      matrix.set(c*w,0,-s*d,x, 0,h+2,0,y-2, s*w,0,c*d,z, 0,0,0,1);
      mesh.setMatrixAt(i,matrix);
      const tone=.23+.16*((x*31+z*13)&15)/15;
      const kind=data.getUint8(p+8);
      const roof=ROOF_PALETTE[kind>>3];
      if (roof) color.setRGB(roof[0]*.63,roof[1]*.63,roof[2]*.63);
      else color.setRGB(tone,tone*.96,tone*.93);
      color.b=(Math.floor(color.b*4096)*8+(kind&7))/32768;
      mesh.setColorAt(i,color);
    }
    mesh.visible=!skyline.isMasked(tx,tz);
    mesh.computeBoundingSphere();
    live.set(key(tx,tz),{mesh,tile,at:-1});
  }
  let queue=[], lastX, lastZ, lastRadius, retireAt=0;
  // A wide view can leave several empty pages behind after the camera
  // turns. Only drop that unused tail. The packed prefix and its offsets
  // must survive a return without a single reallocation or extra upload.
  function trimPages() {
    while (pages.length && !pages[pages.length-1].count) {
      const draw=pages.pop();
      root.remove(draw);
      draw.dispose();
    }
    retireAt=0;
  }
  function update(pos, visible, budget=2) {
    root.visible=visible;
    if (!visible && pages.length && !pages[pages.length-1].count && (Math.abs(pos.x)>30000 || Math.abs(pos.z)>30000)) {
      const now=performance.now();
      if (!retireAt) retireAt=now+3000;
      else if (now>=retireAt) trimPages();
      return;
    }
    retireAt=0;
    if (!visible) return;
    const x=Math.floor(pos.x/CHUNK_SIZE), z=Math.floor(pos.z/CHUNK_SIZE);
    const radius=pos.y>600?10:8;
    if (x!==lastX || z!==lastZ || radius!==lastRadius) {
      lastRadius=radius;
      lastX=x; lastZ=z;
      for (const [k,{mesh,tile}] of live) {
        if ((tile.tx-x)**2+(tile.tz-z)**2<=(radius+1)**2) continue;
        mesh.dispose();
        live.delete(k);
      }
      queue=[];
      for (let i=-radius;i<=radius;i++) for (let j=-radius;j<=radius;j++) {
        const k=key(x+i,z+j), tile=tiles.get(k);
        if (tile && !live.has(k) && i*i+j*j<=radius*radius) queue.push(tile);
      }
      const dist=t=>(t.tx-x)**2+(t.tz-z)**2;
      queue.sort((a,b)=>dist(b)-dist(a));
    }
    const end=performance.now()+budget;
    while (queue.length && performance.now()<end) add(queue.pop());
  }
  skyline.onMask=(tx,tz,on)=>{
    const entry=live.get(key(tx,tz));
    if (entry) entry.mesh.visible=!on;
  };
  return {root,update,live};
}
