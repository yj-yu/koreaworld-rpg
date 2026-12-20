import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import sharp from 'sharp';
import { scans } from '../scripts/patches/surface-scans.mjs';

const read = name => readFileSync(new URL('../public/' + name, import.meta.url));
const { wall, road, terrain, ui } = JSON.parse(read('data/streamer-shaders.json'));
for (const src of [wall[0][1],road[0][1],terrain[0]]) {
  assert.equal(src.split('struct SurfaceSample').length,2);
  assert.ok(src.includes(scans.trim().replace(/^ +/gm,'')) || src.includes(scans.trim()));
}
for (const name of ['scan_tint','scan_relief']) {
  assert.equal(ui.pbr.filter(k => k === name).length,1);
  const { data,info } = await sharp(read('textures/'+name+'.webp')).raw().toBuffer({resolveWithObject:true});
  assert.deepEqual([info.width,info.height,info.channels],[2048,2048,3]);
  // The guard must wrap its own material even where the next tile is brighter.
  // Compare the inner 16 pixels to avoid lossy WebP filtering at block edges.
  for (const x0 of [0,1024]) for (const y0 of [0,1024]) {
    const sample = (x,y,c) => data[((y+y0)*2048+x+x0)*3+c];
    for (let c=0;c<3;c++) {
      let gap=0, mean=0, n=0;
      for(let i=32;i<992;i+=3) for(let j=8;j<24;j++) {
        gap+=Math.abs(sample(i,j,c)-sample(i,j+960,c))+Math.abs(sample(j,i,c)-sample(j+960,i,c));
        gap+=Math.abs(sample(i,960+32+j,c)-sample(i,32+j,c))+Math.abs(sample(960+32+j,i,c)-sample(32+j,i,c));
        mean+=sample(i,32+j*37,c);
        n++;
      }
      assert.ok(gap/(4*n)<8, name+' wrap');
      assert.ok(Math.abs(mean/n-128)<12, name+' neutral mip');
    }
  }
}
const wallMap=await sharp(read('textures/wall_rough.webp')).raw().toBuffer();
const glassMap=await sharp(read('textures/glass_rough.webp')).raw().toBuffer();
for (let y=0;y<512;y++) for (let x=0;x<512;x++) {
  const i=(y*512+x)*3, j=((y>>1)*512+x)*3;
  assert.equal(wallMap[i],glassMap[j]);
  assert.equal(wallMap[i+2],glassMap[j+2]);
}
assert.ok(wall[1][1].includes('r03(vR01L.xz,wT.xz,112.)'));
assert.ok(road[1][1].includes('uScans*stRoad*rdAsp*(1.-rdSn)'));
assert.ok(terrain[1].includes('uScans*tG*(1.-tW)'));
console.log('[PASS] Scan pairs, texel borders, mip averages, local glass projection and surface exclusions');
