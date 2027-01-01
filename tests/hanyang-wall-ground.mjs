// Gwanghwamun Square looking toward Bukaksan. The distant city wall is
// rendered against both a 10 m surface and a lower 100 m overview.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { decodeTerrainOverview, decodeTerrainTile } from '../src/chunk-format.js';
import { Scene } from 'three';
import { buildOvMesh, sampleTri } from '../src/streamer.js';

const read = path => readFileSync(new URL('../public/' + path, import.meta.url));
const { origin, terrain } = JSON.parse(read('chunks/manifest.json'));
const { heroLandmarks, landmarkDemY } = JSON.parse(read('data/world-static.json'));
const { meta, farShapes } = JSON.parse(read('data/landmarks-meta.json'));
const overview = decodeTerrainOverview(new Uint8Array(read(terrain.overview)).buffer);
// Read the actual overview vertex elevations. Repeating the bake's fixed
// offset here would miss a renderer that started lowering the terrain more.
const {mesh} = buildOvMesh(new Scene(), overview, {name:'test', hook(){}});
const drawn = Float32Array.from(overview.heights, (_, i) => mesh.geometry.attributes.position.getY(i));
const tiles = new Map();
const luma = c => .2126*(c >> 16) + .7152*((c >> 8) & 255) + .0722*(c & 255);
function ground(x, z) {
  const file = terrain.template.replace('{tx}', Math.floor(x/terrain.tileSize)).replace('{tz}', Math.floor(z/terrain.tileSize));
  if (!tiles.has(file)) tiles.set(file, decodeTerrainTile(new Uint8Array(read(file)).buffer, 1));
  const d = tiles.get(file), o = overview;
  const near = sampleTri(d.heights, d.n, d.n, d.x0, d.z0, d.cell, x, z, d.cover);
  const far = sampleTri(drawn, o.nx, o.nz, o.x0, o.z0, o.cell, x, z, o.cover);
  return { near, far };
}

let low = 255, high = 0;
let walls = 0, slopes = 0, caps = 0, projected = 0, tested = 0;
for (const {id, lon, lat} of heroLandmarks) {
  if (!id.startsWith('hanyang-wall-')) continue;
  const { coll } = meta.find(m => m.id === id);
  const X = (lon-origin.lon)*origin.kx, Z = (origin.lat-lat)*origin.kz, Y = landmarkDemY[id];
  const boxes = farShapes[id].filter(row => row[0] === 'b');
  const banks = new Set(farShapes[id].filter(row => row[0] === 'f'));
  for (const [,x,y,z,width,h,depth,angle,color] of boxes) {
    const c = Math.cos(angle), s = Math.sin(angle);
    const at = (u,v) => ground(X+x+u*c+v*s, Z+z-u*s+v*c);
    const bank = [...banks].find(b => b[1] === x && b[3] === z && b[10] === angle);
    const base = Y + (bank?.[2] ?? y);
    const where = id+' at '+x+', '+z;
    ++walls;
    low = Math.min(low, luma(color));
    high = Math.max(high, luma(color));
    // The generator omits very short sections from its box list. Where a
    // matching wall exists, its top still sits 65 cm below the crenellations.
    const matched = coll.find(o => {
      const cx = o.pts.reduce((n,p)=>n+p[0],0)/o.pts.length;
      const cz = o.pts.reduce((n,p)=>n+p[1],0)/o.pts.length;
      return Math.hypot(cx-x,cz-z)<.1;
    });
    if (matched) {
      ++caps;
      assert.ok(Math.abs(matched.h-(y+h)-.65)<.025, 'crest moved, '+where);
    }
    for (let i=0;i<=8;i++) {
      const {near,far} = at(width*(i/8-.5),0);
      assert.ok(base<=Math.min(near,far)+.15, 'daylight under the wall, '+where);
      if (id==='hanyang-wall-13' || id==='hanyang-wall-16') ++projected;
    }
    if (!bank) continue;
    ++slopes;
    banks.delete(bank);
    assert.equal(bank[9],4);
    assert.equal(bank[14],false);
    assert.ok(luma(bank[11])<luma(color) && bank[4]*Math.SQRT2<=width && bank[6]*Math.SQRT2<=width, 'clear ends, '+where);
    assert.ok(Math.abs(bank[2]+bank[8]-y)<.1, 'seam at hilltop, '+where);
    // Every sampled point on the taper outside the 2.4 m strip must be
    // buried in the detailed ground, even when both models are in view.
    for(let j=1;j<=10;j++){
      const t=j/10, side=(bank[7]+(bank[5]-bank[7])*t)/Math.SQRT2;
      if (side<=depth/2+.15) continue;
      for(let i=0;i<=8;i++) for(const v of [-side,side]){
        const {near} = at(width*(i/8-.5),v);
        assert.ok(base+bank[8]*(1-t)<=near, 'exposed bank outside the wall, '+where);
        ++tested;
      }
    }
  }
  assert.equal(banks.size,0,'orphaned hill under '+id);
}
assert.ok(low > 75 && high < 155,'distant stone contrast');
assert.ok(projected>=360 && caps>=walls*.99 && tested>18000);
assert.ok(slopes*8 <= walls*4, 'bank triangle budget');
console.log('[PASS] Hanyang crest and both elevations,',walls,'boxes,',slopes,'tapers,',tested,'off-wall checks');
