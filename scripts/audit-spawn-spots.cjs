// 랜덤 시민 스폰 자리 검사: 스폰 표의 역 출구 앞 자리마다 순간 이동해 실제 청크의 바닥(보도 2, 차도 1, 그 밖 0),
// 건물 충돌, 6 m 둘레 8방향 바닥을 재서 audit/spawn-spots.tsv에 쓴다. 보도 위이거나 둘레에 보도가 있고,
// 차도가 아니고, 건물에 0.3 m 넘게 걸리지 않으면 ok(1). scripts/build-spawn-pool.mjs가 이 파일로 자리를 거른다.
// 쓰기: npm run build, npx vite preview --port 4173 --host 127.0.0.1, node scripts/audit-spawn-spots.cjs [spawn-pool json] [--append] (클라우드 swiftshader에서 약 25분)
const fs = require('fs');
(async () => {
  const args = process.argv.slice(2), append = args.includes('--append');
  const files = args.filter(arg => arg !== '--append');
  if (files.length > 1 || files[0]?.startsWith('--')) throw Error('Usage: node scripts/audit-spawn-spots.cjs [pool.json] [--append]');
  const pool = JSON.parse(fs.readFileSync(files[0] || 'public/data/npc/spawn-pool.json'));
  let out = ['# 랜덤 시민 스폰 자리 검사 (scripts/audit-spawn-spots.cjs): lat, lon, 역, 바닥(2 보도, 1 차도, 0 그 밖), 건물 겹침 m, 6 m 둘레 8방향 바닥, ok'];
  // --append: 이미 검사한 줄은 그대로 두고 표에 없는 출구만 더 검사한다 (가장 가까운 출구가 떨어진 시민에게 다음 출구를 찾아 줄 때)
  const have = new Set();
  if (append && fs.existsSync('audit/spawn-spots.tsv')) { out = fs.readFileSync('audit/spawn-spots.tsv', 'utf8').split('\n').filter(Boolean); for (const l of out) { const c = l.split('\t'); if (c.length > 6) have.add(c[0] + ',' + c[1]); } }
  const pending = [];
  for (const e of pool.exits) {
    const key = e[0] + ',' + e[1];
    if (have.has(key)) continue;
    have.add(key);
    pending.push(e);
  }
  if (append && !pending.length) return;
  const { chromium } = require('playwright');
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ viewport: { width: 640, height: 360 } })).newPage();
  await p.route(/jsdelivr/, r => r.fulfill({ body: '' }));
  await p.addInitScript(() => localStorage.setItem('seoulworld.ui.v1', JSON.stringify({ guide: 1 })));
  await p.goto('http://127.0.0.1:4173/?npc=0&lang=ko', { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => document.getElementById('start').style.display === 'block', null, { timeout: 500000 });
  await p.evaluate(() => document.getElementById('start').click()); await p.waitForTimeout(5000);
  for (const e of pending) {
    const r = await p.evaluate(async e => {
      const g = __game, O = g.manifest.origin, y = e[2] * Math.PI / 180, C = g.streamer.collider;
      const x = (e[1] - O.lon) * O.kx - Math.sin(y) * 3.2, z = (O.lat - e[0]) * O.kz - Math.cos(y) * 3.2;
      await g.teleport(x, z);
      for (let k = 0; k < 40 && !C.hasRoad(Math.floor(x / 500), Math.floor(z / 500)); k++) await new Promise(r => setTimeout(r, 100));
      await new Promise(r => setTimeout(r, 300));
      const q = { x, z }, inB = !!C.push(q, .4), k = C.kindAt(x, z), mv = Math.hypot(q.x - x, q.z - z);
      const ring = [0, 1, 2, 3, 4, 5, 6, 7].map(a => C.kindAt(x + Math.sin(a * .785) * 6, z + Math.cos(a * .785) * 6)).join('');
      return { k, mv: inB ? +mv.toFixed(1) : 0, ring };
    }, e);
    const ok = r.k !== 1 && (r.k === 2 || r.ring.includes('2')) && r.mv <= .3;
    out.push([e[0], e[1], e[3], r.k, r.mv, r.ring, ok ? 1 : 0].join('\t'));
    if (out.length % 20 === 0) console.log(out.length - 1, out[out.length - 1]);
  }
  fs.writeFileSync('audit/spawn-spots.tsv', out.join('\n') + '\n'); await b.close();
  console.log('ok', out.filter(l => l.endsWith('\t1')).length, 'of', out.length - 1);
})();
