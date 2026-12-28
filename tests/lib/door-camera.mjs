// Stand outside a door and look towards the street. Compare the actual
// camera arm with both triangle ranges of the shipped GLB, after loading
// the outlines and again after a change of the underlying terrain.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Scene, Vector3 } from 'three';
import '../../scripts/lib/world-static.mjs';
import { ChunkCollider } from '../../src/streamer.js';
import { createWalkCamera } from '../../public/structs/walk-camera.js';
import { readSurfaces } from './packed-surfaces.mjs';

export async function checkCameras(cases) {
  const pack = JSON.parse(readFileSync('public/data/landmarks-meta.json'));
  pack.meta = pack.meta.filter(m => Object.hasOwn(cases, m.id));
  assert.equal(pack.meta.length, Object.keys(cases).length);
  const delayed = new Map();
  for (const m of pack.meta) if (JSON.stringify(m.coll).length >= 1500) {
    delayed.set(m.id, m.coll);
    delete m.coll;
    m.collF = 1;
  }
  const origin = JSON.parse(readFileSync('public/chunks/manifest.json')).origin;
  globalThis.fetch = async url => {
    if (url === 'data/landmarks-meta.json') return Response.json(pack);
    const id = String(url).match(/data\/lm-coll\/(.+)\.json/)?.[1];
    assert.ok(delayed.has(id), 'unexpected request ' + url);
    return Response.json(delayed.get(id));
  };
  globalThis.document = { createElement: () => ({ getContext: () => ({
    fillRect() {}, createLinearGradient: () => ({ addColorStop() {} })
  }) }) };
  const { createLandmarkManager } = await import('../../src/landmarks/index.js');
  const coll = new ChunkCollider();
  const lm = createLandmarkManager({ scene: new Scene(), coll, origin, heightAt: () => 70, hasTerrainAt: () => true });
  const UP = new Vector3(0,1,0);
  for (const {id} of pack.meta) lm.get(id).nearPromise = Promise.resolve();

  // Points are [x, z, outwardX, outwardZ, standingY] in the architect's
  // local frame. A rotation baked into a model must not be applied twice.
  for (const [id, { doors, posts = [], baked, open, distance = 1.5 }] of Object.entries(cases)) {
    const site = lm.get(id), surface = await readSurfaces(id);
    site.nearPromise = Promise.resolve();
    const [ox, oz, yaw] = baked || [0, 0, site.ry || 0];
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const world = (x,y,z) => new Vector3(site.x + ox + c*x + s*z, site.y + y, site.z + oz - s*x + c*z);
    const local = p => p.clone().applyAxisAngle(UP, baked ? 0 : -yaw);
    let rays = 0, nearest = Infinity;
    function arm([x,z,u,v,y], pitch, d, reverse, camera = createWalkCamera(coll)) {
      const foot = world(x + d*u, y, z + d*v);
      assert.ok(!coll.push(foot.clone(), .35, foot.y + .5), id+' pushed before reaching '+[x,z]);
      const head = foot.addScaledVector(UP, 1.6);
      const k = Math.cos(pitch) * (reverse ? 1 : -1);
      const eye = head.clone().addScaledVector(new Vector3((c*u+s*v)*k,Math.sin(pitch),(-s*u+c*v)*k),7);
      camera(eye, head, 1/30);
      const boom = eye.sub(head), length = boom.length();
      const start = local(head.sub(new Vector3(site.x,site.y + (site.yOff || 0),site.z)));
      const direction = local(boom.normalize());
      let gap = Infinity;
      for (const far of [false,true]) gap = Math.min(gap, surface(...start.toArray(), ...direction.toArray(), far) - length);
      return {length, gap};
    }
    function covered(point, pitch, d, reverse=false, camera) {
      const {length,gap} = arm(point,pitch,d,reverse,camera);
      assert.ok(length > .4 && length < 7 && gap > .08, 'camera crossed '+[id,point,pitch,d,length,gap]);
      nearest = Math.min(nearest,gap); rays++;
    }
    if (delayed.has(id)) {
      const camera = createWalkCamera(coll);
      if (posts.length) assert.ok(arm(posts[0],.12,2,false,camera).length > 6.99);
      await lm.ensureNear(site, true);
      assert.equal(site.collF,3);
      if (posts.length) covered(posts[0],.12,2,false,camera);
    }
    for (const p of doors) {
      for (const d of new Set([1.5,distance]))
        for (const pitch of [.12,.28,.55,.80]) covered(p,pitch,d);
      const outside = arm(p,.08,1.5,true);
      assert.ok(outside.length > (open?.min || 6.99) && outside.gap > 0, 'obstructed square '+[id,p,outside.length]);
      for (const angle of open?.roof || []) covered(p,angle,1.5,true);
    }
    for (const [x,z,u,v,y] of posts) {
      const post = world(x,y,z);
      assert.ok(coll.push(post,.35,post.y+.5),id+' missing post '+[x,z]);
      covered([x,z,u,v,y],.12,2);
    }
    const y = site.y;
    site.nearPromise = Promise.resolve();
    lm.update(site,null,0,true);
    assert.notEqual(site.y,y);
    covered(doors[0],.28,1.5);
    console.log(id,rays,'camera probes at both ranges, minimum gap',nearest.toFixed(3));
  }
  lm.dispose();
  assert.ok(!coll.viewWalls);
}
