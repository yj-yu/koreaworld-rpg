// Keep props behind the camera out of the GPU draw without removing their
// original transforms, local indices, interactions or collision boxes.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Matrix4, PerspectiveCamera, Scene, Sphere, Frustum } from 'three';
import { createRooftopProps } from '../src/props/rooftop-props.js';
import { ChunkCollider } from '../src/streamer.js';

const read = p => JSON.parse(readFileSync('public/'+p));
const {files} = read('data/rooftop-props-meta.json');
const tiles = ['-3_9','-3_10','-2_9','-2_10'];
const origin = { lat:37.5665, lon:126.978, kx:88237.38064104556, kz:110950 };
const p = { x:-2455.466, y:45.3, z:9549.22 };
const field = 'seoul-street-furniture';
const scene = new Scene(), coll = new ChunkCollider();
const saved = globalThis.fetch;
const savedGame = globalThis.__game;
let low = false, api;
globalThis.fetch = async link => {
  if (link.endsWith('chunks/bake-tiles.json')) return Response.json(tiles);
  const path = link.endsWith('.glb') ? 'models/'+link.split('/').at(-1) : link.replace(/^.*chunks\//,'chunks/');
  return new Response(readFileSync('public/'+path));
};
const source = () => files.slice(0,43).map(name => scene.getObjectByName(name)).filter(m => m?.count);
const snapshot = () => source().map(m=>[m.name, m.count, ...m.instanceMatrix.array.subarray(0,16*m.count)]);
async function setup(batch) {
  api = createRooftopProps({
    scene, coll, manifest:{ origin }, heightAt:()=>p.y, isLowSpec:()=>low,
    streamer:{committedCount:0}, renderer:{extensions:{has:k=>batch && k==='WEBGL_multi_draw'}}
  });
  await api.readyPromise;
  for (let i=0; i<8; i++) {
    api.update(.25,p,'noon');
    await new Promise(setImmediate);
  }
  // Seoul National University Station has real canopies next to the
  // crossing. They must remain independently foldable in both draw paths.
  const shade = scene.getObjectByName('seoul-crosswalk-shade');
  assert.ok(shade?.count && !shade.streetBatch);
  for (const [month, mode, open] of [[4,'clear',false],[5,'clear',true],
      [8,'storm',false],[9,'clear',true],[10,'clear',false]]) {
    globalThis.__game = { month, weather:{mode} };
    api.update(.1,p,'noon');
    assert.equal(shade.visible, open, month+' '+mode);
  }
  globalThis.__game = { month:7, weather:{mode:'clear'} };
  api.update(.1,p,'noon');
  assert.ok(shade.visible);
}
try {
  await setup(false);
  const direct = snapshot(), obstacles = structuredClone(coll.propObstacles);
  assert.ok(direct.length > 10 && obstacles.length > 50);
  assert.equal(scene.getObjectByName(field), undefined);
  api.dispose();
  await setup(true);
  const page = scene.getObjectByName(field);
  assert.ok(page?.visible && page.isBatchedMesh);
  assert.deepEqual(snapshot(),direct);
  assert.deepEqual(coll.propObstacles,obstacles);
  // Two bytes per index while the page is small enough; three versions of every prop can take it past 65,535 vertices
  const verts = page.geometry.attributes.position.count, wide = verts > 65535;
  assert.equal(page.geometry.index.array.BYTES_PER_ELEMENT, wide ? 4 : 2);
  const pageMB = [...Object.values(page.geometry.attributes), page.geometry.index].reduce((n, a) => n + a.array.byteLength, 0) / 1048576;
  assert.ok(pageMB < 16, `prop page takes ${pageMB.toFixed(1)} MB`);
  if (process.env.PAGE) console.log(verts, page.geometry.index.count, pageMB);
  const packed = source().filter(m=>m.streetBatch===page);
  assert.ok(packed.length>10);
  assert.ok(packed.every(m=>!m.visible));
  for (const m of source()) if ([7,19,21].includes(files.indexOf(m.name))) assert.ok(!m.streetBatch);
  const transform = new Matrix4(), bounds = new Sphere(), fr = new Frustum();
  const cam = new PerspectiveCamera(59,16/9,.3,24000);
  cam.position.set(p.x,p.y,p.z);
  for (const m of packed) {
    for (const k of ['position','normal','color']) assert.equal(m.geometry.attributes[k].array.buffer, page.geometry.attributes[k].array.buffer);
  }
  const sourceTri = packed.reduce((n,m)=>n+m.geometry.index.count/3*m.count,0);
  for (let angle=0;angle<360;angle+=45) {
    cam.rotation.y=angle*Math.PI/180;
    cam.updateMatrixWorld();
    fr.setFromProjectionMatrix(transform.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
    page.onBeforeRender(null,scene,cam);
    let tris=0;
    const visible = new Set();
    for (const m of packed) for (let i=0;i<m.count;i++) {
      m.getMatrixAt(i,transform);
      bounds.copy(m.geometry.boundingSphere).applyMatrix4(transform);
      if (fr.intersectsSphere(bounds)) visible.add(transform.elements.join(','));
    }
    for (let k=0;k<page._multiDrawCount;k++) {
      const id=page._indirectTexture.image.data[k];
      transform.fromArray(page._matricesTexture.image.data,id*16);
      visible.delete(transform.elements.join(','));
      tris+=page._multiDrawCounts[k]/3;
    }
    assert.equal(visible.size,0,'no missed objects at '+angle);
    assert.ok(tris>0 && tris<sourceTri*.75);
    const version=page._indirectTexture.version;
    page.onBeforeRender(null,scene,cam);
    assert.equal(page._indirectTexture.version,version);
    if (angle===180) console.log('SNU entrance',packed.length,'slots',sourceTri,'triangles in original batches,',tris,'submitted');
  }
  low=true;
  api.update(.25,p,'noon');
  assert.ok(!page.visible && source().every(m=>!m.visible));
  let freed = 0;
  for(const r of [page.geometry,page._matricesTexture,page._indirectTexture]) r.addEventListener('dispose',()=>freed++);
  api.dispose();
  assert.equal(freed,3);
  assert.equal(scene.getObjectByName(field),undefined);
  console.log('[PASS] SNU street furniture, eight views, live matrices, collision and cleanup');
} finally {
  api?.dispose();
  globalThis.fetch = saved;
  globalThis.__game = savedGame;
}
