// 학교 운동장 지반 범위 완화(public/props/school-yards.js STEP 1 → 2.5m + 옹벽) 검사: gpu-a가 전주 운동장(35.824766,127.141000)에서 운동장 없이 회색 바닥만 봄.
//   런타임 지형은 외부 DEM 타일(노드에선 못 받음)이라 평지 도시에서도 60 × 40m 안 기복이 1m를 넘을 수 있었음.
//  합성 판상 학교 동(k=4, 60 × 14m, 12m) 남쪽 빈 땅, 길 없음:
//   0.3m 기복 → 운동장, 옹벽 없음 / 1.8m 기복(전엔 빠짐) → 운동장 + 옹벽 4, 옹벽 윗면 = 판 윗면 + 0.1, 밑면 = 최저 지반 − 0.26, 판 밖 0.3m 안 / 기울기 0.1(가장 얕은 28m 깊이도 3.1m) → 운동장 없음
import assert from 'node:assert/strict';
import * as THREE from 'three';
const sp = await import('../src/street-props.js');
const { make } = await import('../public/props/school-yards.js');
const SY = make({ THREE, createStreetProps: sp.createStreetProps, pip: sp.pip, run: sp.run, mergeParts: sp.mergeParts, warm: sp.warm, isBldg: sp.isBldg });
const near = (a, b, e = 1e-6) => Math.abs(a - b) < e;
const pts = [-30, -7, 30, -7, 30, 7, -30, 7];
const run = slope => {
  const H = (x, z) => slope * z, g = Math.min(...[0, 1, 2, 3].map(i => H(pts[i * 2], pts[i * 2 + 1])));
  const b = { k: 4, top: g + 12, pts, x0: -30, z0: -7, x1: 30, z1: 7 };
  assert.ok(sp.isBldg(b), 'synthetic building counts as a building');
  const items = SY.place({ coll: [b], H, rd: () => false, bAt: () => [b] });
  return { items, yards: SY.placeSteps.yards, H };
};
const flat = run(0.3 / 43); // 기복은 운동장 깊이 쪽(z): 깊이 40m + 여유 3m
assert.equal(flat.yards.length, 1, '0.3 m range: yard');
assert.equal(flat.items.filter(i => near(i.s[2], 0.3) || near(i.s[0], 0.3) && i.s[1] > 0.5).length, 0, 'no retaining wall on near-flat ground');
const mid = run(1.8 / 43);
assert.equal(mid.yards.length, 1, '1.8 m range (dropped by the old 1 m rule): yard');
const y = mid.yards[0], plate = mid.items.find(i => i.s[0] >= 50 && i.s[2] >= 28), top = plate.y + plate.s[1] / 2, lo = plate.y - plate.s[1] / 2 + 0.26;
const walls = mid.items.filter(i => (near(i.s[2], 0.3) && near(i.s[0], y.Lx + 0.6)) || (near(i.s[0], 0.3) && near(i.s[2], y.D)));
assert.equal(walls.length, 4, 'four retaining walls');
for (const w of walls) {
  assert.ok(near(w.y + w.s[1] / 2, top + 0.1) && near(w.y - w.s[1] / 2, lo - 0.26), 'wall from lowest ground - 0.26 to plate top + 0.1');
  const dx = w.x - y.cx, dz = w.z - y.cz, p = Math.abs(dx * y.ux + dz * y.uz), q = Math.abs(dz * y.ux - dx * y.uz);
  assert.ok(near(p, y.Lx / 2 + 0.15, 1e-6) || near(q, y.D / 2 + 0.15, 1e-6), 'wall just outside the plate edge');
}
assert.equal(run(0.1).yards.length, 0, "steep (0.1, even the 28 m deep yard spans 3.1 m): no yard");
// A replacement across the corner of the tile still blocks the south
// field. Keep the old north field including its markings and clock.
{
  const school = { k: 4, top: 12, x0: 456, x1: 516, z0: 473, z1: 487,
    pts: pts.map((v, i) => v + (i % 2 ? 480 : 486)) };
  const old = { top: 17, x0: 501, x1: 540, z0: 502, z1: 539,
    pts: [501, 502, 540, 502, 540, 539, 501, 539] };
  const former = { tx: 1, tz: 1, pts: new Float32Array(old.pts) };
  const field = (nearby, formerBuildings = []) => {
    const items = SY.place({ tx: 0, tz: 0, coll: [school], bAt: () => nearby, rd: () => false, H: () => 0, formerBuildings });
    assert.equal(SY.placeSteps.yards.length, 1);
    return { side: SY.placeSteps.yards[0].sd, items };
  };
  const before = field([school, old]), open = field([school]);
  assert.equal(before.side, -1);
  assert.equal(open.side, 1);
  const saved = field([school], [former]);
  assert.equal(saved.side, before.side, 'a former building across the tile corner still blocks the field');
  assert.deepEqual(saved.items, before.items);
  assert.deepEqual(field([school], [{ ...former, tx: 2 }]), open, 'only consult the surrounding nine tiles');
}
console.log(`[PASS] regional-school-yard-steps 0.3 m yard without walls | 1.8 m yard ${y.Lx.toFixed(0)}x${y.D} + 4 walls | steep none`);
