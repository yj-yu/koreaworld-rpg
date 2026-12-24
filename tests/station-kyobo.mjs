// node tests/station-kyobo.mjs
// Sample the actual GLB before the game's 0.365-radian placement rotation.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster, Texture, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { heightAt } from '../scripts/bake-props.mjs';
import { checkGlbStats, inspectGlb, summary } from '../public/contribute/asset-checks.mjs';

const read = name => readFileSync(new URL('../public/' + name, import.meta.url));
const { meta, farShapes } = JSON.parse(read('data/landmarks-meta.json'));
const tower = meta.find(m => m.id === 'kyobo-tower');
assert.ok(tower.far && farShapes[tower.id].length === 3);
assert.equal(tower.ry, .365);
assert.deepEqual(tower.coll, [[-24.4,24.4,-31.2,31.2,118]]);
const bytes = read(tower.glb);
const stats = inspectGlb(bytes);
assert.deepEqual(checkGlbStats(stats,'landmark',tower.glb).errors, []);
assert.ok(stats.drawCalls <= 4 && stats.tris < 20000 && stats.bytes < 800 * 1024);
assert.equal(stats.textures.length, 1);
assert.ok(stats.min[1] <= -3.9 && Math.abs(stats.max[1]-118) < .2);
assert.ok(stats.min[0] >= -24.42 && stats.max[0] <= 24.42);
assert.ok(stats.min[2] >= -31.22 && stats.max[2] <= 31.22);

// Ignore PNG decoding only. Use the shipped geometry, transforms and UVs.
const loader = new GLTFLoader().register(() => ({ name:'SkipImage', loadTexture:async () => new Texture() }));
const { scene } = await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '');
scene.updateMatrixWorld(true);
const east = (y,z) => new Raycaster(new Vector3(35,y,z), new Vector3(-1,0,0)).intersectObject(scene,true)[0];
const north = y => new Raycaster(new Vector3(16,y,-40), new Vector3(0,0,1)).intersectObject(scene,true)[0];
function lit(hit) {
  assert.ok(hit?.object.material.emissiveMap?.channel === 1 && hit.object.geometry.hasAttribute('uv1'));
  return hit.point;
}
for (const s of [-1,1]) {
  assert.ok(lit(east(50,15*s)).x > 24, 'missing masonry wing');
  assert.ok(lit(east(4,1.55*s)).x > 22, 'missing pilotis column');
  assert.ok(Math.abs(lit(east(4,19.45*s)).x-17.7) < .1, 'open seam at the end of the lobby');
}
assert.ok(Math.abs(lit(east(98,1.45)).x-10.36) < .1, 'skybridge must be set back');
assert.ok(lit(east(50,2)).x < 8, 'central slot must remain deeper than the bridge');
assert.ok(!east(111,0), 'clear skyline above the bridge');
const glass = lit(north(30.57)), masonry = lit(north(31.22));
assert.ok(glass.z-masonry.z > .3 && glass.z < -30.5, 'ribbon windows should sit behind the brick lintels');
// The two bookshop signs must sit in front of the central pier.
// Keep the set-back crown glass in front of the solid backing and the
// opening above it clear. Both wings share these details.
for (const s of [-1,1]) {
  const flank = (x,y) => new Raycaster(new Vector3(x,y,40*s), new Vector3(0,0,-s))
    .intersectObject(scene,true)[0];
  for (const x of [-2.94,-.21,.04,.21,2.94]) for (const y of [4.98,5.7,6.4]) {
    const h = flank(x,y);
    assert.ok(h?.object.material.name==='Lobby and roof lighting' && h.object.material.emissiveMap && h.point.z*s > 31.02,
      'bookshop name hidden behind column');
  }
  for (const [x,y] of [[-5.4,97.6],[5.4,97.6],[-1.3,105.1],[1.3,105.1]]) {
    const depth = lit(flank(x,y)).z*s;
    assert.ok(depth > 27.55 && depth < 28, 'upper glass buried in backing or flush with side bays');
  }
  assert.ok(!flank(.81,110.5), 'no infill above crown glazing');

  // The perpendicular wall returns behind the glass, not across it.
  for (const x of [-22.4,-20.6,20.6,22.4]) {
    const lobby = flank(x,4.2);
    assert.ok(lobby?.object.material.name==='Black curtain wall' && Math.abs(lit(lobby).z*s-30.48)<.02,
      'ground-floor glass covered by the solid end cap');
  }
  for (const z of [-28.62,28.62]) {
    const hits = new Raycaster(new Vector3(32*s,101,z),new Vector3(-s,0,0))
      .intersectObject(scene,true);
    const wall = hits.find(h=>h.object.material.name==='Red masonry');
    assert.ok(wall && hits.filter(h=>h.distance<wall.distance).length===1,
      'roof jamb projects through the brick behind a screen rib');
  }

  // The paired handles at the centre of each lobby stand proud of the
  // new door leaves. The striped pilotis and the old deck stay put.
  const floor = s>0 ? 1.94 : .52;
  const front = z => new Raycaster(new Vector3(s*29,floor+1.3,z),new Vector3(-s,0,0))
    .intersectObject(scene,true)[0];
  for (const j of [-1,1]) {
    const x = lit(front(j*.46)).x*s, handle = front(j*.14).point.x*s;
    assert.ok(Math.abs(x-18.06)<.02 && handle-x>.14 && handle-x<.21, 'lobby door or pull missing');
  }
  const name = new Raycaster(new Vector3(s*29,(s>0 ? 1.8 : .25)+3.32,0),new Vector3(-s,0,0))
    .intersectObject(scene,true)[0];
  assert.ok(name?.object.material.name==='Lobby and roof lighting' && name.object.material.emissiveMap
    && Math.abs(name.point.x*s-18.31)<.02,
    'building name missing from lobby transom');
  const deck = new Raycaster(new Vector3(s*21.55,floor+1,0),new Vector3(0,-1,0))
    .intersectObject(scene,true)[0];
  assert.ok(Math.abs(deck.point.y-floor)<.01, 'preserve platform level');
}

// Sample the three door alignments on each side. The terrain uses the
// placement rotation while the local ray tests use the unrotated GLB.
{
  const world = JSON.parse(read('data/world-static.json'));
  const site = world.heroLandmarks.find(m => m.id === tower.id);
  const { origin } = JSON.parse(read('chunks/manifest.json'));
  const x0 = (site.lon-origin.lon)*origin.kx, z0 = (origin.lat-site.lat)*origin.kz;
  const c = Math.cos(tower.ry), s = Math.sin(tower.ry);
  const ground = (x,z) => heightAt(x0+x*c+z*s, z0+z*c-x*s) - world.landmarkDemY[tower.id];
  const cast = (x,y,z,dx=0,dy=-1) => {
    const ray = new Raycaster(new Vector3(x,y,z),new Vector3(dx,dy,0));
    const hit = ray.intersectObject(scene,true)[0];
    assert.ok(hit, 'open entrance at '+[x,y,z].join(','));
    return hit.point;
  };
  for (const side of [-1,1]) {
    const level = side>0 ? 1.94 : .52;
    for (const z of [-4.84,-3.88,-2.48,-.64,0,.64,2.48,3.88,4.84]) {
      // The south flight on Gangnam-daero starts along a contour.
      const [toe,count,going] = side<0 ? [24.4,9,.30] :
        z>2 ? [23.06+(z-2.4)*1.24/2.52,5,.32] : [24.3,3,.36];
      let y = ground(side*toe,z);
      for (let i=0; i<count; i++) {
        const d = toe-i*going;
        const top = cast(side*(d-going/2),level+.6,z).y;
        assert.ok(top-y > .09 && top-y < .20, 'step height at '+[side,d,z,top-y].join(','));
        const riser = cast(side*(d+.08),(top+y)/2,z,-side,0);
        assert.ok(Math.abs(riser.x-side*d)<.008, 'missing stone riser');
        y = top;
      }
      assert.ok(Math.abs(y-level)<.008);
    }
    for (const z of [-1.55,1.55]) {
      assert.ok(Math.abs(cast(side*23.08,level+.6,z).y-level)<.008, 'pier lost its footing');
    }
  }
}
console.log('Sinnonhyeon Kyobo Tower', summary(stats));
