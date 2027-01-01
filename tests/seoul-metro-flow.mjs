// 서울 지하철 출입구 흐름: app-ext/subway.js scene.userData.mxSeoul(주 출구, 나머지 출구의 계단 입구)을 npc.js가 지방이 아닐 때
// regional-crowd.js createMetroFlow({ k: SEOUL_METRO_K })로 돌린다(서울 1~8호선 출구당 승객이 지방 어림의 약 3배)
import assert from 'node:assert/strict';
import fs from 'node:fs';
const M = await import('../public/npc/regional-crowd.js');
assert.ok(M.SEOUL_METRO_K >= 2 && M.SEOUL_METRO_K <= 4);
// 같은 출구, 같은 시각에 k배 빠르게 사람이 올라옴(빌려 올 시민은 넉넉히)
const run = (k, h = 8, late, n = 600) => {
  const F = M.createMetroFlow(k ? { k, late } : {}); F.env = { h, wkEnd: false, graph: () => null, ok: () => 1, lit: () => true };
  const crowd = Array.from({ length: 400 }, (_, i) => ({ x: 500 + i, z: 500, y: 0, yaw: 0, pts: [500 + i, 500, 501 + i, 500], vi: 0, d: 1 }));
  const mx = [{ x: 0, z: 0, yaw: 0, mx: 0, mz: -2.6, y: 0 }];
  for (let i = 0; i < n; i++) {
    const up = F.stats.up;
    F.frame(0.5, i * 0.5, mx, crowd, { unseen: () => true, px: 0, pz: 0, h, wkEnd: false });
    if (F.stats.up !== up) {
      const a = crowd.find(c => c._rd === 4 && !c.ab);
      assert.ok(a && Math.hypot(a.pts[2*a.vi] - a.x, a.pts[2*a.vi+1] - a.z) > 4,
        'the first step leads out of the stair mouth');
    }
  }
  return F.stats.up;
};
// Even on the smaller roster a shopper may actually enter a station.
// Only a background journey starting at an unrelated exit borrows a slot.
{
  const mouth = { x:0, z:0, yaw:0, mx:0, mz:-2.6, y:0 };
  const ctx = { unseen:()=>true, px:0, pz:0, h:19.5, wkEnd:false };
  const walkers = n=>Array.from({length:n},(_,i)=>({
    x:24+i, z:0, y:0, yaw:0, pts:[24+i,0,44,0], vi:1, d:1,
    marketWalk:true, ch:{c:6},
  }));
  const coming = M.createMetroFlow({ rate:()=>[60,0] }), people = walkers(5);
  for(let i=0;i<5;i++) coming.frame(1,i,[mouth],people,ctx);
  assert.equal(coming.stats.up,2);
  assert.equal(people.filter(a=>!a._rd).length,3);
  const leaving = M.createMetroFlow({ rate:()=>[0,60] }), group = walkers(3);
  group[0].x=.4;
  leaving.frame(1,0,[mouth],group,ctx);
  assert.equal(group[0]._rd,5,'ordinary boarding at the steps');
  const normal = M.createMetroFlow({ rate:()=>[60,0] });
  for (const n of [5,20]) {
    const outside=walkers(n);
    if (n===5) for (const a of outside) a.marketWalk=false;
    for(let i=0;i<5;i++) normal.frame(1,i,[mouth],outside,ctx);
    assert.equal(outside.filter(a=>a._rd===4).length,5);
  }
}
const a = run(0), b = run(M.SEOUL_METRO_K);
assert.ok(a > 5 && b > a * (M.SEOUL_METRO_K - 0.6), a + ' ' + b);
// At 00:54 KST the preceding service date determines whether the
// New Year's Eve extension also applies to the regional model.
{
  const now = Date.now;
  try {
    Date.now = () => Date.UTC(2026, 11, 30, 15, 54); // Dec 31, ordinary previous night
    assert.equal(run(0, 0.9, undefined, 4000), 0);
    assert.ok(run(M.SEOUL_METRO_K, 0.9, M.SEOUL_METRO_LATE, 4000) > 0);
    Date.now = () => Date.UTC(2026, 11, 31, 15, 54); // Jan 1, extended service
    assert.ok(run(0, 0.9, undefined, 4000) > 0);
  } finally {
    Date.now = now;
  }
}
const npc = fs.readFileSync(new URL('../public/npc/npc.js', import.meta.url), 'utf8'), sub = fs.readFileSync(new URL('../public/app-ext/subway.js', import.meta.url), 'utf8');
assert.match(npc, /metS = m\.createMetroFlow\(\{ k: m\.SEOUL_METRO_K, late: m\.SEOUL_METRO_LATE, pulse: 1, real: 1 \}\)/); assert.match(npc, /mxSN = \(scene\.userData\.mxSeoul\?\.\(\) \|\| \[\]\)\.filter/); assert.match(npc, /metS\.frame\(dt, simT, !lastRc \? mxSN : \[\]/);
assert.match(sub, /scene\.userData\.mxSeoul = \(\) => \{/);
console.log('seoul-metro-flow ok', a, b);

// Gwanghwamun, mobile portrait. Looking north put the same pedestrian
// just outside the screen at 8.4 m. A remote exit took them from the
// square to its pavement in a single frame. No actor should be forced in.
{
  const ctx = {px:-110.21,pz:-783.31,h:12.5,wkEnd:false,unseen:x=>x!==-44};
  const exit = {x:-53.4,z:-665.7,mx:-53.48,mz:-668.3,yaw:Math.PI/100,y:37.76};
  const make = (x,z)=>({x,z,pts:[x,z,x,z+3],vi:1,d:1,wt:0,y:38});
  for (const direction of [0,1]) {
    const f=M.createMetroFlow({rate:()=>direction?[0,60]:[60,0]});
    const near=make(-102.8,-779.33), a=make(-145,-820), b=make(-140,-689);
    const seen=make(-44,-655), busy={...make(-140,-659),wt:10};
    const old=b.pts;
    const crowd=[near,seen,busy];
    f.frame(1,1,[exit],crowd,ctx);
    assert.ok(!near._rd && !seen._rd && !busy._rd,'retain nearby, visible and waiting citizens');
    assert.equal(f.walking,0);
    crowd.push(a,b);
    f.frame(1,2,[exit],crowd,ctx);
    assert.equal(b._rd,direction?5:4,'a distant idle pedestrian takes the role');
    assert.ok(!near._rd && !a._rd);
    f.frame(1,3,[],[],ctx);
    assert.ok(!b._rd && !b._rb && b.pts===old && b.x===old[0] && b.z===old[1],'release on departure');
  }
  const walker=make(-102.8,-779.33), f=M.createMetroFlow({rate:()=>[0,60]});
  f.frame(1,1,[{...exit,x:-102,z:-777,mx:-102,mz:-778}],[walker],ctx);
  assert.ok(walker._rd===5 && walker.x===-102.8 && walker.z===-779.33,'a nearby pedestrian can still walk in');
}

// exits come up in waves after each train: mean kept, a burst a little after the arrival, quiet between
{ const m = { mx: 812, mz: -2290 }, H = M.seoulHeadway(12, false) * 60; let s = 0, hi = 0, lo = 9; const N = H * 20;
  for (let t = 0; t < N; t++) { const v = M.metroPulse(m, t, 12, false); s += v; hi = Math.max(hi, v); lo = Math.min(lo, v); }
  console.log(`[metro] pulse mean ${(s / N).toFixed(3)}, ${lo.toFixed(2)} to ${hi.toFixed(2)}, headway ${H / 60} min`);
  assert.ok(Math.abs(s / N - 1) < .02 && hi > 3 && lo <= M.PULSE.steady + 1e-9, 'train waves keep the mean');
  assert.equal(M.seoulHeadway(8, false), 3); assert.equal(M.seoulHeadway(8, true), 7); }

// Each station by its own hours (seoul-metro-hours.json, OA-12252): the day's people stay the model's, their hours and direction
// follow the station. Gangnam (offices) and Sillim (homes) swap at 08:00 and 18:00; weekends drop the direction.
{ const T = JSON.parse(fs.readFileSync(new URL('../public/data/seoul-metro-hours.json', import.meta.url), 'utf8'));
  assert.ok(Object.keys(T.st).length > 250 && /OA-12252/.test(T.src), 'station table');
  M.setMetroHours(T.st);
  const f = (n, h, w, we = false) => M.stationHourF(n, h, we, w);
  const g8 = f('강남', 8.5, 0) / f('강남', 8.5, 1), s8 = f('신림', 8.5, 0) / f('신림', 8.5, 1), g18 = f('강남', 18.5, 0) / f('강남', 18.5, 1), s18 = f('신림', 18.5, 0) / f('신림', 18.5, 1);
  console.log(`[metro] up/down at 08:30 Gangnam ${g8.toFixed(2)} Sillim ${s8.toFixed(2)}, 18:30 Gangnam ${g18.toFixed(2)} Sillim ${s18.toFixed(2)}`);
  assert.ok(g8 > 3 && s8 < .3 && g18 < 1 && s18 > 2, 'office station fills in the morning, home station in the evening');
  assert.equal(f('없는역', 8.5, 0), 1, 'a station missing from the table keeps the generic rate');
  assert.ok(Math.abs(f('강남', 12.5, 0, true) - f('강남', 12.5, 1, true)) < 1e-9, 'weekend: no direction');
  for (const we of [false, true]) for (const n of ['강남', '신림', '서울역', '홍대입구']) { // the day's total stays the model's (both ways, open hours)
    let a = 0, b = 0;
    for (let k = 0; k < 24; k++) { const h = k + .5, u = M.metroUpRate(h, we) * M.metroOpen(h, 'up', M.SEOUL_METRO_LATE.up), d = M.metroRate(h, we) * M.metroOpen(h, 'down', M.SEOUL_METRO_LATE.down); a += u + d; b += u * f(n, h, 0, we) + d * f(n, h, 1, we); }
    assert.ok(b / a > .8 && b / a < 1.05, `${n} ${we ? 'weekend' : 'weekday'} day total ${(b / a).toFixed(2)} of the model's`);
  }
  M.setMetroHours(null); }
