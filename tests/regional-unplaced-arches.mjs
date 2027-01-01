// Shape and cost checks in local coordinates. A provisional site pin gives no
// information about bearing, grade, abutments, collision or a playable route.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Box3, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const near = (value, expected, label, eps=.002) =>
  assert.ok(Math.abs(value-expected)<eps, label+' expected '+expected+', got '+value);

async function inspect(id, limits, size) {
  const bytes=fs.readFileSync('public/models/heroes/'+id+'.glb');
  const info=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)));
  assert.equal(info.images?.length ?? 0,0);
  assert.equal(info.buffers.length,1);
  assert.equal(info.buffers[0].uri,undefined);
  const parts=info.meshes.flatMap(m=>m.primitives);
  assert.equal(parts.length,1);
  const tris=info.accessors[parts[0].indices].count/3;
  assert.ok(bytes.length<=limits[0] && tris<=limits[1], id+' cost');
  const {scene}=await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer,'');
  scene.updateMatrixWorld();
  const bounds=new Box3().setFromObject(scene);
  near(bounds.min.y,0,id+' ground');
  bounds.getSize(new Vector3()).toArray().forEach((v,i)=>near(v,size[i],id+' axis '+i,.004));
  console.log(id, tris, 'triangles', bytes.length, 'bytes');
  const ray=(at,dir,reach=20) => new Raycaster(new Vector3(...at),new Vector3(...dir),0,reach)
    .intersectObject(scene)[0]?.point;
  return {scene,ray};
}

{
  const {ray}=await inspect('ganghwa-gyodong-south-gate',[1350000,20000],[15.92,9.263,5.686]);
  for (const z of [-1.4,0,1.4]) {
    for (const s of [-1,1]) near(ray([0,1,z],[s,0,0])?.x,s*1.72,'jamb');
    near(ray([0,1,z],[0,1,0])?.y,3.85,'vault');
  }
  for (const x of [-1.70,0,1.70]) assert.equal(ray([x,1.5,4],[0,0,-1]),undefined);
  for (const s of [-1,1]) {
    near(ray([2,1,4*s],[0,0,-s])?.z,1.57*s,'passage length');
    for (const dx of [-.116,0,.116])
      near(ray([2.78*s+dx,5,1.95],[0,-1,0])?.y,dx ? 4.505 : 4.385,'drain');
    // Both rings have ten dressed faces and nine recessed radial joints.
    for (let i=1; i<20; i++) {
      const a=i*Math.PI/20;
      const hit=ray([1.955*Math.cos(a),1.39+2.65*Math.sin(a),3*s],[0,0,-s]);
      if (i%2) near(s*hit?.z,1.57,'voussoir '+i);
      else assert.ok(s*hit?.z<1.562 && s*hit?.z>1.52, 'radial joint '+i);
    }
    for (let i=0; i<7; i++)
      near(ray([s*(5.65+.34*i),5,.5],[0,-1,0])?.y,4.78-.18*(i+1),'stair '+i);
  }
  for (const x of [-3.82,-1.80,1.80,3.82]) assert.ok(ray([x,5.5,4],[0,0,-1]));
  for (const x of [-2.8,0,2.8]) assert.equal(ray([x,5.5,4],[0,0,-1]),undefined);
  const ridge=x=>ray([x,12,0],[0,-1,0])?.y;
  for (const x of [-3.24,3.24]) assert.ok(ridge(x)>ridge(0)+.26,'lifted ridge');
}

{
  // The roadway is 4.50 m across. Two supports project 60 mm on the front.
  const {scene,ray}=await inspect('boseong-beolgyo-honggyo',[1047892,14956],[27.6,4.435,4.56]);
  // The exposed corbel has one dark vertical stain, stopping short of
  // its two clean edges. Check both ends of the band after watermarking.
  const light=[], dark=[], vertex=new Vector3();
  scene.traverse(obj => {
    if (!obj.isMesh) return;
    const {position,color}=obj.geometry.attributes;
    for (let i=0; i<position.count; i++) {
      vertex.fromBufferAttribute(position,i).applyMatrix4(obj.matrixWorld);
      const {x,y,z}=vertex;
      if (Math.abs(z-2.31)>.001 || y<3.50 || y>3.80) continue;
      if (Math.abs(Math.abs(x+9.78)-.165)<.001) light.push(color.getX(i));
      if (Math.abs(x+9.713)<.009) dark.push(color.getX(i));
    }
  });
  assert.ok(light.length>=4 && light.every(r=>r>.34 && r<.39),'light edges of corbel');
  assert.ok(dark.length>=2 && dark.every(r=>r>.13 && r<.18),'corbel stain');
  // Only the photographed face gets the shelf, one on each side of the key.
  for (const [cx,drop] of [[-9.78,.22],[-6.60,.33]]) {
    for (const dx of [-.14,-.04,.04,.14]) {
      const x=cx+dx, deck=4.38-.0036*x*x;
      near(ray([x,deck-.12,3],[0,0,-1])?.z,2.25,'curb');
      near(ray([x,deck-.40,3],[0,0,-1])?.z,2.31,'support');
      for (const z of [2.26,2.30]) near(ray([x,5,z],[0,-1,0])?.y,deck-.29,'ledge');
      near(ray([x,0,2.30],[0,1,0])?.y,deck-.29-drop,'support underside');
      assert.equal(ray([x,5,2.32],[0,-1,0]),undefined);
      assert.equal(ray([x,5,-2.26],[0,-1,0]),undefined);
    }
    for (const dx of [-.175,.175]) assert.equal(ray([cx+dx,5,2.30],[0,-1,0]),undefined);
  }
  for (const [x,riseX,riseY] of [[-8.15,3.10,3.23],[0,3.63,3.58],[8.52,3.55,3.36]]) {
    near(ray([x,0,0],[0,1,0])?.y,riseY-.47,'pendant',.005);
    for (const s of [-1,1]) {
      near(ray([x,0,s*.72],[0,1,0])?.y,riseY,'crown',.005);
      assert.equal(ray([x+s*(riseX-.04),.22,4],[0,0,-1]),undefined);
      assert.ok(ray([x+s*(riseX+.04),.22,4],[0,0,-1]));
      // The tenth course has two 20 mm dark joints. A single pale joint
      // 40 mm across breaks the next course. Sample 1 mm inside and out.
      for (const [row,centers,width,depth] of [[3,[.75,-.62],.020,.020],[2,[-.03],.040,.004]]) {
        const angle=(row+.5)*Math.PI/27, cos=Math.cos(angle);
        const recess=z => (s*(ray([x,riseY*Math.sin(angle),z],[s,0,0])?.x-x)-riseX*cos)*cos;
        for (const z of centers) {
          near(recess(z),depth,'joint depth '+x+','+row,.0015);
          for (const d of [-1,1]) {
            assert.ok(recess(z+d*(width/2-.001))>depth/2,'inside joint');
            assert.ok(recess(z+d*(width/2+.001))<depth/2,'outside joint');
          }
        }
      }
    }
  }
}
console.log('Unplaced gate and bridge geometry passed');
