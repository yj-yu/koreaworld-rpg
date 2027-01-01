// Nationwide Korean news/bulletins & river/coastal swimming realism unit tests
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  escHtml,
  kstDay,
  pulseAt,
  NATIONWIDE_BULLETINS,
  nationwideBulletins,
} from '../public/news/news.js';
import {
  classifyWaterBody,
  estimateWaterTempC,
  swimTempFactor,
  swimTempAdvisory,
  createSwim,
} from '../public/swim/swim.js';

// 1) News HTML escaping, NaN date guards & 17-sido nationwide simulation bulletins
{
  assert.equal(escHtml(`<script>"a"&'b'</script>`), '&#60;script&#62;&#34;a&#34;&#38;&#39;b&#39;&#60;/script&#62;');
  assert.equal(escHtml(null), '');

  const kNan = kstDay(NaN);
  assert.ok(Number.isFinite(kNan.y) && Number.isFinite(kNan.m) && Number.isFinite(kNan.d), 'kstDay(NaN) falls back to valid date');

  const PU = JSON.parse(fs.readFileSync('public/data/news/pulse.json', 'utf8'));
  const pNan = pulseAt(PU, NaN, false);
  assert.equal(pNan.length, 25);
  assert.ok(pNan.every(g => Number.isFinite(g.sim) && Number.isFinite(g.obs)), 'pulseAt(NaN) stays finite');

  const sidos = Object.keys(NATIONWIDE_BULLETINS);
  assert.equal(sidos.length, 17, 'All 17 Korean sido covered');

  const t1 = Date.parse('2026-08-10T10:00:00+09:00');
  const t2 = Date.parse('2026-08-10T19:00:00+09:00');
  const b1 = nationwideBulletins(t1);
  const b2 = nationwideBulletins(t2);
  assert.equal(b1.length, 17);
  assert.deepEqual(b1, b2, 'Deterministic per KST day');

  for (const item of b1) {
    assert.equal(item.sim, 1);
    assert.equal(item.estimated, true);
    assert.ok(item.n && item.b && item.nEn && item.bEn, `Bilingual fields for ${item.sd}`);
    assert.ok(item.n.includes('시뮬레이션') && item.b.includes('모형 추정'), `Honest simulation label for ${item.sd}`);
    assert.ok(!/[\u2013\u2014\u00B7]/.test(item.n + item.b + item.nEn + item.bEn), `No forbidden punctuation in ${item.sd}`);
    assert.ok(!/(?:대통령|국회의원|(?:서울|부산|대구|인천|광주|대전|울산|세종)시장\s+[가-힣]{2,3})/.test(item.n + item.b), `No real politicians in ${item.sd}`);
  }
  assert.equal(nationwideBulletins(t1, { sido: '부산' }).length, 1);
  assert.equal(nationwideBulletins(t1, { sido: '제주' })[0].sd, '제주');
  console.log('[PASS] Nationwide 17-sido news bulletins, HTML escaping & NaN guards');
}

// 2) Korean coastal & river water temperature model across latitude and season
{
  assert.equal(classifyWaterBody({ lat: 33.49, lon: 126.53 }), 'jeju');
  assert.equal(classifyWaterBody({ lat: 35.158, lon: 129.16 }), 'south_sea'); // Busan Haeundae
  assert.equal(classifyWaterBody({ lat: 37.79, lon: 128.91 }), 'east_sea');   // Gangneung East Sea
  assert.equal(classifyWaterBody({ lat: 37.45, lon: 126.40 }), 'west_sea');   // Incheon West Sea
  assert.equal(classifyWaterBody({ lat: 37.53, lon: 126.97, isHanRiver: true }), 'river');

  const febJeju = estimateWaterTempC({ lat: 33.49, lon: 126.53, month: 2 });
  const febBusan = estimateWaterTempC({ lat: 35.158, lon: 129.16, month: 2 });
  const febEast = estimateWaterTempC({ lat: 37.79, lon: 128.91, month: 2 });
  const febWest = estimateWaterTempC({ lat: 37.45, lon: 126.40, month: 2 });
  const febHan = estimateWaterTempC({ lat: 37.53, lon: 126.97, month: 2, isHanRiver: true });

  assert.ok(febJeju.tempC > febBusan.tempC, `Feb Jeju (${febJeju.tempC}) > Busan (${febBusan.tempC})`);
  assert.ok(febBusan.tempC > febEast.tempC, `Feb Busan (${febBusan.tempC}) > East Sea (${febEast.tempC})`);
  assert.ok(febEast.tempC > febWest.tempC, `Feb East Sea (${febEast.tempC}) > West Sea (${febWest.tempC})`);
  assert.ok(febWest.tempC > febHan.tempC, `Feb West Sea (${febWest.tempC}) > Han River (${febHan.tempC})`);

  const augBusan = estimateWaterTempC({ lat: 35.158, lon: 129.16, month: 8 });
  const augEast = estimateWaterTempC({ lat: 37.79, lon: 128.91, month: 8 });
  assert.ok(augBusan.tempC > 24 && augBusan.tempC > febBusan.tempC + 10, `Aug Busan warm (${augBusan.tempC})`);
  assert.ok(augEast.tempC > 21 && augEast.tempC < augBusan.tempC, `Aug East Sea (${augEast.tempC}) cooler than South Sea (${augBusan.tempC})`);
  assert.equal(augBusan.estimated, true);

  assert.ok(swimTempFactor(febHan.tempC) < swimTempFactor(augBusan.tempC), 'Cold winter river slows swimming vs summer beach');
  assert.equal(swimTempAdvisory(febHan.tempC).level, 'cold');
  assert.equal(swimTempAdvisory(augBusan.tempC).level, 'mild');
  console.log('[PASS] Korean seasonal/latitude coastal & river water temperature physics');
}

// 3) Swim entry, dt clamping, shore exit transition & clean dispose()
{
  class Vec3 {
    constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; }
    set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }
    copy(v) { this.x = v.x; this.y = v.y; this.z = v.z; return this; }
  }
  class Raycaster { set() {} intersectObjects() { return []; } }
  const THREE = { Vector3: Vec3, Raycaster };

  // Busan Haeundae coast: water for x < 20, sandy beach shore for x >= 20
  const st = { mode: 'walk', pos: new Vec3(0, 0, 0), yaw: 0, camYaw: -Math.PI / 2, vy: 0, onGround: false };
  const G = {
    st,
    origin: { lat: 35.158, lon: 129.16, kx: 91000, kz: 111000 },
    season: { month: 8 },
    velVec: new Vec3(),
    scene: { traverse() {} },
    coverAt: (x) => (x < 20 ? 3 : 0),
    heightAt: (x) => (x < 20 ? 0 : 0.6),
  };
  const swim = createSwim({ G, toast: () => {}, THREE });

  // Enter water
  assert.equal(st.swim(1 / 60, 1, 0, false), true);
  assert.equal(swim.on, true);
  assert.equal(st.swimP.body, 'south_sea');
  assert.ok(st.swimP.tempC > 24, `Summer Busan water temp ${st.swimP.tempC}`);

  // Huge tab-switch dt and NaN dt must not destabilize position
  st.swim(10, 1, 0, true);
  st.swim(NaN, 1, 0, false);
  assert.ok(Number.isFinite(st.pos.x) && Number.isFinite(st.pos.y) && Number.isFinite(st.pos.z), 'Position stays finite after huge/NaN dt');
  assert.ok(Math.abs(st.pos.y) < 3, `Vertical position bounded (${st.pos.y})`);

  // Move to shore edge and climb out cleanly
  st.pos.set(19.6, -0.4, 0);
  st.yaw = Math.PI / 2;
  st.camYaw = -Math.PI / 2;
  for (let i = 0; i < 40 && swim.on; i++) st.swim(1 / 30, 1, 0, false);
  assert.equal(swim.on, false, 'Climbed out onto shore');
  assert.equal(st.onGround, true);
  assert.equal(st.swimP, null);

  // Clean dispose
  swim.dispose();
  assert.equal(swim.disposed, true);
  assert.equal(st.swim, null);
  assert.equal(G.swim, null);
  console.log('[PASS] Swim entry, dt clamping, shore climb-out & clean dispose()');
}

console.log('\nALL kr-news-swim-realism unit tests PASSED!');
