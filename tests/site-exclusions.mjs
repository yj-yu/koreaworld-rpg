import assert from 'node:assert/strict';
import { siteExclusions } from '../scripts/journey/site-exclusions.mjs';

const grid = siteExclusions();
grid.addRows([['진 주 역',-500,-500,1],['해안 공원',1000,1000,2]]);
assert.equal(grid.blocks(-1,-500,75,'진주역'),true);
assert.equal(grid.blocks(0,-500,75,'진주역'),false);
assert.equal(grid.blocks(-501,-501,50),true);
assert.equal(grid.blocks(-450,-500,50),false);
assert.equal(grid.blocks(-470,-460,50),false);
assert.equal(grid.blocks(-470,-461,50),true);
assert.equal(grid.blocks(955,940,75,'다른 이름'),false);
assert.equal(grid.blocks(955,941,75,'다른 이름'),true);
assert.equal(grid.blocks(700,600,75,'해안공원'),false);
assert.equal(grid.blocks(701,600,75,'해안공원'),true);
assert.equal(grid.blocks(701,600,75),false);

// Compare ordered acceptance, including names repeated across bucket edges.
// Only accepted points become exclusions for subsequent destinations.
let seed = 109;
function pick(n) {
  seed = (Math.imul(seed,1664525)+1013904223)>>>0;
  return seed%n;
}
for (const radius of [50,75]) {
  const sites = siteExclusions(), accepted = [];
  for (let i=0;i<2000;i++) {
    const x = pick(6000)-3000, z = pick(6000)-3000;
    const name = ['군청','군 청','공원','역','시장'][pick(5)];
    const label = i%3===0 ? undefined : name.replace(/\s/g,'');
    const skip = accepted.some(p=>Math.hypot(x-p.x,z-p.z)<(p.name===label?500:radius));
    assert.equal(sites.blocks(x,z,radius,label),skip);
    if (skip) continue;
    sites.add(name,x,z);
    accepted.push({name:name.replace(/\s/g,''),x,z});
  }
}
console.log('Site exclusions match ordered scans across 4000 candidates');
