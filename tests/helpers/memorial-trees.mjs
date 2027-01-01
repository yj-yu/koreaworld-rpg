import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {toWorld} from '../../scripts/lib/modern-kit.mjs';

// The two Busan museums share a wooded hill. Protect the paths down
// the slope without cutting a disc through the trees on the other side.
export function checkMemorialTrees(id,{count,walk,hillside}){
  const read=path=>JSON.parse(readFileSync('public/'+path+'.json'));
  const {origin}=read('chunks/manifest');
  const site=read('data/world-static').heroLandmarks.find(e=>e.id===id);
  const {ry,coll,plat}=read('data/landmarks-meta').meta.find(e=>e.id===id);
  const main='지방 랜드마크 '+site.name;
  const circles=read('data/landmark-tree-clear').circles
    .filter(c=>c[3]===main||c[3]?.startsWith(site.name+' '))
    .map(([lat,lon,r,name])=>[(lon-site.lon)*origin.kx,(site.lat-lat)*origin.kz,r,name]);
  assert.equal(circles.filter(c=>c[3]===main).length,1);
  function covers(x,z,gap){
    return circles.some(([a,b,r])=>Math.hypot(a-x,b-z)+gap<Math.min(r,60));
  }
  const covered=(u,v,gap=0)=>covers(...toWorld(u,v,ry),gap);
  for(const p of hillside)assert.ok(!covered(...p),'preserve hillside at '+p);
  assert.equal(circles.length,count);
  assert.ok(circles.every(c=>c[2]<=60),'all paths also fit within the yard layer clearance');
  assert.equal(new Set(circles.map(c=>c[3])).size,count);
  for(const [u,v] of walk)assert.ok(covered(u,v,2),'tree clearance at '+[u,v]);

  // The collider follows the model rotation. Walking planes already
  // use world axes. Include the edges between distant corner samples.
  function check(points){
    for(let i=0;i<points.length;i++){
      const [a,b]=points[i],[x,z]=points[(i+1)%points.length];
      const n=Math.max(1,Math.ceil(Math.hypot(x-a,z-b)));
      for(let j=0;j<n;j++){
        const u=a+(x-a)*j/n,v=b+(z-b)*j/n;
        assert.ok(covers(u,v,2),'unprotected edge at '+[u,v]);
      }
    }
  }
  for(const {pts} of coll)check(pts.map(([u,v])=>toWorld(u,v,ry)));
  for(const {pts} of plat)check(pts);
  return covered;
}
