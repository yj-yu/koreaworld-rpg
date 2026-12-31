import assert from 'node:assert/strict';
import { setImmediate as next } from 'node:timers/promises';
import { _q, cellOf, los, plan, routeCost, walker, warm } from '../public/nav/nav.js';

globalThis.requestAnimationFrame = f => setImmediate(f);
function building(...pts) {
  const x = pts.filter((_,i) => i%2 === 0), z = pts.filter((_,i) => i%2 === 1);
  return { pts, x0:Math.min(...x), x1:Math.max(...x), z0:Math.min(...z), z1:Math.max(...z), top:20 };
}
const wall = building(499.5,250.18, 497,255, 502,255);
const post = building(465.18,262.5, 469,260, 469,265);
const fin = building(480.5,262.5, 484,262.46, 484,262.54);
const near = building(519.5,250.46, 517,255, 522,255);
const collider = {
  byChunk:new Map([['0,0',[wall,post,fin]],['1,0',[near]]]), extra:[], _p:new Map(),
  hits(p,r) {
    const q = wall.pts;
    for (let i=0, j=q.length-2; i<q.length; j=i, i+=2) {
      const x=q[i]-q[j], z=q[i+1]-q[j+1], dx=p.x-q[j], dz=p.z-q[j+1];
      const f=Math.max(0,Math.min(1,(x*dx+z*dz)/(x*x+z*z)));
      if (Math.hypot(dx-x*f,dz-z*f)<r) return true;
    }
    return false;
  }
};
const st={mode:'walk', pos:{x:450,z:250}, camYaw:0};
const g={streamer:{collider}, heightAt:()=>0, coverAt:()=>0, st, keys:new Set()};

async function verify(cached) {
  for (const [sx,tx] of [[450,550],[550,450]]) {
    const r=await plan(g,sx,250,tx,250,{cache:cached});
    assert.ok(r.ok && !r.part);
    const q=r.grid;
    assert.equal(!!q.tiles,cached);
    // The same signed step may start on either side of a tile boundary.
    for (const [from,to] of [
      [[499,250],[500,250]], [[465,262],[465,263]],
      [[480,262],[481,263]], [[480,263],[481,262]]
    ]) for (const [u,v] of [[from,to],[to,from]]) {
      const a=cellOf(q,...u), b=cellOf(q,...v);
      assert.ok(!q.blk[a] && !q.blk[b]);
      assert.equal(los(q,a,b),false,'LOS '+u+' '+v+' mask '+q.cuts?.get(a));
      assert.equal(routeCost(q,[u,v]),Infinity);
      const detour=await plan(g,...u,...v,{grid:q});
      assert.ok(detour.ok && detour.pts.length>2);
    }
    assert.ok(los(q,cellOf(q,499,249),cellOf(q,499,250)), 'side approach stays open');
    assert.ok(los(q,cellOf(q,519,250),cellOf(q,520,250)), '46 cm clears a corner');
    for (let j=1;j<r.pts.length;j++) {
      const [x,z]=r.pts[j-1], dx=r.pts[j][0]-x, dz=r.pts[j][1]-z;
      const n=Math.ceil(Math.hypot(dx,dz)/.05);
      for(let i=0;i<=n;i++) assert.ok(!collider.hits({x:x+dx*i/n,z:z+dz*i/n},.4));
    }
  }
}
// An unloaded neighbouring district still has a valid empty grid.
const empty=await plan(g,-4020,250,-4000,250);
assert.ok(empty.ok && empty.grid.tiles && empty.pts.length===2);
await verify(false);
warm(g,395,195,605,305);
while (_q().p || _q().n) await next();
await verify(true);

// The actual turn controller must keep the body clear at a building bend.
for (const dt of [1/30,.1]) for (const [sx,tx] of [[450,550],[550,450]]) {
  st.pos={x:sx,z:250};
  const w=walker(g,{budget:1e6});
  const done=w.go(tx,250,{r:1});
  for(let i=0;w.on && i<6000;i++) {
    if(w.job.busy){await next();continue;}
    w.step(dt);
    if(g.keys.has('KeyW')) {
      st.pos.x+=Math.sin(st.camYaw+Math.PI)*dt*1.4;
      st.pos.z+=Math.cos(st.camYaw+Math.PI)*dt*1.4;
      assert.ok(!collider.hits(st.pos,.35));
    }
  }
  assert.ok(!w.on && !g.keys.has('KeyW'));
  assert.equal(await done,'arrived');
  assert.ok(Math.hypot(st.pos.x-tx,st.pos.z-250)<1.5);
}
console.log('[PASS] Corner clearance in both directions, across cached tiles and while steering.');
