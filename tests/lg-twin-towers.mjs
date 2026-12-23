// Measure the loaded LG Twin Towers. The arcade has its own outer glazing,
// but it must stop at the projecting entrance on the fountain side.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster, Vector3 } from 'three';
import { landmarkMeshes } from './helpers/landmark-meshes.mjs';

const read = path => readFileSync(new URL('../public/' + path, import.meta.url));
const site = JSON.parse(read('data/landmarks-meta.json')).meta.find(m => m.id === 'lg-twin-towers');
const meshes = await landmarkMeshes(site);
const tris = meshes.reduce((n,m) => n + m.geometry.index.count/3, 0);
assert.equal(meshes.length, 4);
assert.ok(tris <= 26500 && read(site.glb).length <= 420000);
const axis = new Vector3(0,1,0);
const yaw = (x,y,z) => new Vector3(x,y,z).applyAxisAngle(axis,site.ry);
const near = (a,b) => assert.ok(Math.abs(a-b) < .01, a + ' vs ' + b);
const C = -2.85, Z = 11.76, floor = .248;
function first(x,y,z,dir = [0,0,-1]) {
  const [hit] = new Raycaster(yaw(C+x,y,z),yaw(...dir)).intersectObjects(meshes);
  assert.ok(hit, 'missing surface at ' + [x,y,z]);
  const p = hit.point.applyAxisAngle(axis,-site.ry);
  return { x:p.x-C, d:p.z-Z, y:p.y, mat:hit.object.material };
}
const front = (x,y) => first(x,y,Z+6);

for (const s of [-1,1]) {
  // The pair of flat doors can be seen directly below the canopy.
  for (const y of [.74,1.91,2.83]) {
    const pane = front(s*.65,y);
    near(pane.d,.395);
    assert.equal(pane.mat.name,'Yeouido_rooms_glow');
    assert.ok(pane.mat.emissiveMap);
  }
  // Both ends of the brass pull meet the backing. Probe across its depth.
  near(front(s*.196,1.33).d,.618);
  for (const offset of [.805,1.465]) {
    for (const depth of [.412,.536]) {
      near(first(s*.38,floor+offset,Z+depth,[-s,0,0]).x,s*.217);
    }
  }
  const rail = front(s*.81,floor+1.265);
  near(rail.d,.488);
  const back = first(s*.196,floor+.91,Z+.41,[0,0,1]);
  assert.ok(back.d-rail.d > .067, 'pull meets the cross rail');

  const u = s*2.87;
  // The fixed toe rail and curved screen must not seal the entire drum.
  for (const x of [-.58,-.2,.2,.58]) {
    for (const h of [.07,1.5,2.76]) {
      assert.ok(front(u+x,floor+h).d < 1.87, 'blocked revolving door ' + [u,x,h]);
    }
  }
  near(front(u,floor+2.93).d,2.065);
  near(front(u,floor+3.14).d,2.065);
  for (const a of [-1,1]) {
    const side = first(u+a*1.34,1.71,Z+.66,[-a,0,0]);
    near(side.x,u+a*1.174);
    assert.ok(side.mat.transparent);
    const wing = front(u+a*.96,1.66);
    assert.ok(wing.mat.transparent && wing.d > 1.55 && wing.d < 1.6);
  }

  // The surrounding curtain and the upper transom remain glazed.
  near(front(s*5.52,2.33).d,.75);
  near(front(s*1.34,8.2).d,.66);
  near(front(s*1.34,11.81).d,.75);
}

// Four original risers on the Yeoui-daero side.
for (let i=0; i<4; i++) {
  near(first(.65,1.5,-16.85-1.96-.34*i,[0,-1,0]).y,.135-.125*i);
}
console.log('LG Twin Towers OK, four draws and ' + tris + ' triangles');
