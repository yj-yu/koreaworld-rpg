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

export async function checkCameras(cases, { readSingleRange } = {}) {
  const ranges = readSingleRange ? [false] : [false,true];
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
  let ground = 70;
  const lm = createLandmarkManager({ scene: new Scene(), coll, origin, heightAt: () => ground, hasTerrainAt: () => true });
  const UP = new Vector3(0,1,0);

  function frame(site, baked) {
    const [ox, oz, yaw] = baked || [0, 0, site.ry || 0];
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const world = (x,y,z) => new Vector3(site.x + ox + c*x + s*z, site.y + y, site.z + oz - s*x + c*z);
    return {world,yaw,c,s};
  }
  function aim(site, baked, [x,z,u,v,y], pitch, d, reverse, camera, id) {
    const {world,c,s} = frame(site,baked);
    const foot = world(x + d*u, y, z + d*v);
    assert.ok(!coll.push(foot.clone(), .35, foot.y + .5), id+' pushed before reaching '+[x,z]);
    const head = foot.addScaledVector(UP, 1.6);
    const k = Math.cos(pitch) * (reverse ? 1 : -1);
    const eye = head.clone().addScaledVector(new Vector3((c*u+s*v)*k,Math.sin(pitch),(-s*u+c*v)*k),7);
    camera(eye, head, 1/30);
    const boom = eye.sub(head), length = boom.length();
    return {head,boom,length};
  }

  // A visit starts loading the outlines of nearby buildings too. Test
  // every cold camera before the first update, then keep the same one
  // through the load. The two halls in Namak are only 121 m apart.
  const cold = new Map();
  for (const [id, {posts, baked}] of Object.entries(cases)) {
    if (!delayed.has(id) || !posts?.length) continue;
    const camera = createWalkCamera(coll), site = lm.get(id);
    assert.equal(site.collF,1,id+' already has its outline');
    assert.ok(aim(site,baked,posts[0],.12,2,false,camera,id).length > 6.99,id+' cold camera blocked');
    cold.set(id,camera);
  }

  // Points are [x, z, outwardX, outwardZ, standingY] in the architect's
  // local frame. A rotation baked into a model must not be applied twice.
  for (const [id, primary] of Object.entries(cases)) {
    const { posts = [], baked, otherEntrances = [] } = primary;
    const entrances = [primary, ...otherEntrances];
    const site = lm.get(id), surface = await (readSingleRange ?? readSurfaces)(id);
    // A previous update may have evicted the next pair of buildings.
    // ensureNear can request both, even when only one door is under test.
    for (const m of pack.meta) lm.get(m.id).nearPromise = Promise.resolve();
    const {world,yaw} = frame(site,baked);
    const local = p => p.clone().applyAxisAngle(UP, baked ? 0 : -yaw);
    let rays = 0, nearest = Infinity;
    function arm([x,z,u,v,y], pitch, d, reverse, camera = createWalkCamera(coll)) {
      const {head,boom,length} = aim(site,baked,[x,z,u,v,y],pitch,d,reverse,camera,id);
      const start = local(head.sub(new Vector3(site.x,site.y + (site.yOff || 0),site.z)));
      const direction = local(boom.normalize());
      let gap = Infinity;
      for (const far of ranges) gap = Math.min(gap, surface(...start.toArray(), ...direction.toArray(), far) - length);
      return {length, gap};
    }
    function covered(point, pitch, d, reverse=false, camera) {
      const {length,gap} = arm(point,pitch,d,reverse,camera);
      assert.ok(length > .4 && length < 7 && gap > .08, 'camera crossed '+[id,point,pitch,d,length,gap]);
      nearest = Math.min(nearest,gap); rays++;
    }
    if (delayed.has(id)) {
      const camera = cold.get(id);
      await lm.ensureNear(site, true);
      assert.equal(site.collF,3);
      if (posts.length) covered(posts[0],.12,2,false,camera);
    }
    // A second door can face an open ramp while the first looks into
    // a narrow courtyard. Reuse the mesh and the same terrain update.
    for (const { doors, open, distance = 1.5 } of entrances) {
      for (const p of doors) {
        for (const d of new Set([1.5,distance]))
          for (const pitch of [.12,.28,.55,.80]) covered(p,pitch,d);
        const outside = arm(p,.08,1.5,true);
        assert.ok(outside.length > (open?.min || 6.99) && outside.gap > 0, 'obstructed square '+[id,p,outside.length]);
        for (const angle of open?.roof || []) covered(p,angle,1.5,true);
        for (const angle of open?.sky || []) {
          const up = arm(p,angle,1.5,true);
          assert.ok(up.length > 6.99 && up.gap > .08, 'blocked sky '+[id,p,angle,up.length,up.gap]);
        }
      }
      for (const p of open?.passages || []) {
        const through = arm(p,.08,1.5,false);
        assert.ok(through.length > 6.99 && through.gap > 0, 'closed passage '+[id,p,through.length]);
      }
    }
    for (const [x,z,u,v,y] of posts) {
      const post = world(x,y,z);
      assert.ok(coll.push(post,.35,post.y+.5),id+' missing post '+[x,z]);
      covered([x,z,u,v,y],.12,2);
    }
    // A rising boom can reach a projecting jamb or soffit between
    // the standard pitches. Sample those exact positions as well.
    for (const [point, pitch, d, reverse] of cases[id].closeViews ?? []) covered(point,pitch,d,reverse);
    const y = site.y;
    // One update can already seat the next building across the street.
    if (y === ground) ground += 10;
    lm.update(site,null,0,true);
    assert.notEqual(site.y,y);
    for (const key of primary.prefetch || []) {
      const neighbour = lm.get(key);
      assert.ok(delayed.has(key) && neighbour.collP,key+' expected a nearby outline request');
      await neighbour.collP;
      assert.equal(neighbour.collF,3,key+' outline after visiting '+id);
    }
    for (const { doors } of entrances) covered(doors[0],.28,1.5);
    console.log(id,rays,readSingleRange ? 'camera probes, minimum gap' : 'camera probes at both ranges, minimum gap',nearest.toFixed(3));
  }
  lm.dispose();
  assert.ok(!coll.viewWalls);
}
