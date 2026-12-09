#!/usr/bin/env node
// [A14] 전체 신규 3D 에셋·히어로 랜드마크 주간/노을/야간 __game.shot() 시각 회귀 + dispose() 메모리 누수 최종 감사
//
// 사용: npm run build && node tests/asset-audit.mjs [--out=<dir>] [--only=lotte-tower,ddp] [--shots]
//
// 검사 항목 (히어로 랜드마크 전체 · SEOUL_TOP15_META 순회)
//   1) 시각 회귀: 랜드마크마다 자동 항공 사선 시점으로 __game.shot() → TOD 0/1/2(주간·노을·야간) 렌더
//      - Near 그룹 로드·가시, Draw Calls < 220, 빈 화면(휘도 표준편차) 금지, 콘솔/페이지 오류 0
//      - 야간 평균 휘도 < 주간, glow 버킷 야간 발광 > 주간 (TOD 연동)
//      - 스크린샷은 저장소 밖(기본 OS 임시 폴더)에만 저장
//   2) 공유 재질: 히어로 메시는 7-PBR 버킷(+heritage 파생 2종)만 사용, 랜드마크당 메시 ≤ 7
//   3) 지반 밀착: demSynced 후 nearGroup.y ≈ heightAt(x,z) (수상 세빛섬 제외), 지오메트리 최저점 ≤ 지반+0.3m
//   4) 누수 감사: 방문한 모든 히어로 지오메트리에 dispose 리스너 부착 → 원격 지점으로 이동 시 LRU 해제로
//      두 순회의 프리페치까지 전부 dispose · nearResident 0 · 재방문 시 재조립 정상
//   5) 최종 해제: landmarks.dispose() 시 공유 재질 전부 dispose + 루트 분리, 가로등·버스정류장 소품 dispose 후 메모리 비증가
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { execFile, spawn } from 'node:child_process';

const DIST = path.resolve('dist');
const MAX_DRAW_CALLS = 220;
const AUDIT_TIMEOUT_MS = 380_000;

const opts = { out: path.join(os.tmpdir(), 'seoulworld-a14'), only: null, shots: false };
for (const arg of process.argv.slice(2)) {
  if (arg.startsWith('--out=')) opts.out = path.resolve(arg.slice(6));
  else if (arg.startsWith('--only=')) opts.only = arg.slice(7).split(',').map(s => s.trim()).filter(Boolean);
  else if (arg === '--shots') opts.shots = true;
  else if (arg === '--no-shots') opts.shots = false;
}
const outRelative = path.relative(path.resolve('.'), opts.out);
if (!outRelative || (!path.isAbsolute(outRelative) && outRelative !== '..' && !outRelative.startsWith('..' + path.sep))) {
  console.error('Error: --out must be outside the repository (screenshots are never committed).');
  process.exit(1);
}
if (!fs.existsSync(path.join(DIST, 'index.html'))) {
  console.error('Error: dist/index.html not found. Run `npm run build` first.');
  process.exit(1);
}
fs.mkdirSync(opts.out, { recursive: true });

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.bin': 'application/octet-stream',
  '.glb': 'model/gltf-binary',
  '.png': 'image/png',
  '.webp': 'image/webp',
};
const server = http.createServer((req, res) => {
  const urlPath = (req.url || '/').split('?')[0];
  const filePath = path.join(DIST, urlPath === '/' ? 'index.html' : urlPath);
  if (!filePath.startsWith(DIST + path.sep) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    res.writeHead(404); res.end('Not found'); return;
  }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(filePath)] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const url = `http://127.0.0.1:${server.address().port}/`;

const cfg = JSON.stringify({ url, outDir: opts.out, only: opts.only, shots: opts.shots });

const pyScript = String.raw`
import json, os, sys
from playwright.sync_api import sync_playwright

cfg = json.loads(sys.argv[1])
errors = []
launch_kwargs = {"headless": True, "args": ["--use-gl=angle", "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--no-sandbox"]}
if os.path.exists("/usr/bin/google-chrome"):
    launch_kwargs["executable_path"] = "/usr/bin/google-chrome"

SETTLE = """
  const settle = async () => {
    const g = window.__game;
    for (let i = 0; i < 120; i++) {
      g.streamer.flushCommits(0);
      let s = g.streamer.stats();
      if (s.inFlight === 0 && s.queued === 0 && s.commitQueueLen === 0 && s.zeroHitch.signQueue === 0) {
        g.streamer.update(g.st.pos, null, true, g.camera);
        s = g.streamer.stats();
        if (s.inFlight === 0 && s.queued === 0 && s.commitQueueLen === 0 && s.zeroHitch.signQueue === 0) break;
      }
      await new Promise(r => setTimeout(r, 40));
    }
  };
"""

VISIT = """async (id) => {
  const g = window.__game;
  const lm = g.landmarks;
""" + SETTLE + """
  const e = lm.get(id);
  const { kz } = g.manifest.origin;
  // 자동 항공 사선 시점: 랜드마크 남측 D m, 북향(heading 0), 높이 eye에서 랜드마크 중간 높이를 내려다본다
  const D = Math.min(e.nearRadius * 0.6, e.boundR * 1.6 + 40);
  const eye = Math.min(160, Math.max(25, e.h * 0.35 + 25));
  const pitch = -Math.atan2(eye - e.h * 0.4, D) * 180 / Math.PI;
  const info = await g.shot(e.lat - D / kz, e.lon, 0, eye, pitch, 62, 0);
  await settle();
  await lm.ensureNear(g.st.pos);
  g.tick(2, 1/60);
  const meshes = [...e.nearGroup.children];
  const shared = new Set(Object.values(lm.mats));
  shared.delete(lm.mats.heritage);
  shared.add(e.heritageMaterial);
  const foreign = meshes.filter(m => !shared.has(m.material)).map(m => m.material.uuid);
  const distinctMaterials = new Set(meshes.map(m => m.material)).size;
  let minY = Infinity, maxY = -Infinity;
  for (const m of meshes) {
    m.geometry.computeBoundingBox();
    minY = Math.min(minY, m.geometry.boundingBox.min.y);
    maxY = Math.max(maxY, m.geometry.boundingBox.max.y);
  }
  const groundAt = g.heightAt(e.x, e.z);
  return {
    id, name: e.name, water: !!e.water, x: Math.round(e.x), z: Math.round(e.z),
    shot: info, D: Math.round(D), eye: +eye.toFixed(1), pitch: +pitch.toFixed(1),
    nearLoaded: e.nearLoaded, meshes: meshes.length, distinctMaterials, foreign,
    demSynced: e.demSynced, groupY: +e.nearGroup.position.y.toFixed(2), groundAt: +groundAt.toFixed(2),
    minY: +minY.toFixed(2), maxY: +maxY.toFixed(2), h: e.h, boundR: e.boundR,
  };
}"""

RENDER = """(tod) => {
  const g = window.__game;
  g.env.applyTod(tod);
  g.tick(2, 1/60);
  const lm = g.landmarks;
  const e = lm.get(window.__a14cur);
  let submitted = 0;
  for (const mesh of e.nearGroup.children) mesh.onBeforeRender = () => { submitted++; };
  g.renderer.render(g.scene, g.camera);
  for (const mesh of e.nearGroup.children) delete mesh.onBeforeRender;
  const gl = g.renderer.getContext();
  const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
  // One readback from the same framebuffer replaces 713 GPU sync points.
  const size = w * h * 4;
  if (window.__a14Pixels?.length !== size) window.__a14Pixels = new Uint8Array(size);
  const px = window.__a14Pixels;
  gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
  if (gl.isContextLost()) throw new Error('WebGL context lost during asset audit');
  let sum = 0, sum2 = 0, n = 0;
  for (let j = 1; j < 24; j++) for (let i = 1; i < 32; i++) {
    const p = 4 * (Math.floor(h * j / 24) * w + Math.floor(w * i / 32));
    const Y = 0.2126 * px[p] + 0.7152 * px[p + 1] + 0.0722 * px[p + 2];
    sum += Y; sum2 += Y * Y; n++;
  }
  const mean = sum / n;
  return {
    tod, drawCalls: g.renderer.info.render.calls, triangles: g.renderer.info.render.triangles,
    visible: e.nearGroup.visible && submitted > 0, lum: +mean.toFixed(1), lumStd: +Math.sqrt(Math.max(0, sum2 / n - mean * mean)).toFixed(1),
    glow: +lm.mats.glow.emissiveIntensity.toFixed(2), lmTod: lm.stats().tod,
  };
}"""

LEAK = """async (ids) => {
  const g = window.__game;
  const lm = g.landmarks;
""" + SETTLE + """
  const { kx, kz } = g.manifest.origin;
  // 원격 지점: 도봉구 창동역 (가장 가까운 히어로까지 거리 확인 후 LRU 해제 반경 밖인지 단언)
  const remote = { lat: 37.65310, lon: 127.04770 };
  const rx = (remote.lon - g.manifest.origin.lon) * kx, rz = -(remote.lat - g.manifest.origin.lat) * kz;
  const minGap = Math.min(...lm.entries.map(e => Math.hypot(e.x - rx, e.z - rz) - (e.nearRadius + 700 + 1500)));
  const goRemote = async () => {
    g.endShot();
    await g.shot(remote.lat, remote.lon, 0, 2.2, 6, 62, 15);
    await settle();
    g.tick(3, 1/60);
    g.renderer.render(g.scene, g.camera);
    await settle();
    g.tick(2, 1/60);
    g.renderer.render(g.scene, g.camera);
    return { ...g.renderer.info.memory };
  };
  const tracked = window.__a14;
  const mem1 = await goRemote();
  const st1 = lm.stats();
  const firstTourCount = tracked.length;
  const undisposed1 = tracked.filter(r => !r.disposed).map(r => r.id);

  // 2회차 순회 (재조립 경로 검증) → 원격 복귀 → 메모리 비증가
  const revisit = [];
  for (const id of ids) {
    const e = lm.get(id);
    const D = Math.min(e.nearRadius * 0.6, e.boundR * 1.6 + 40);
    await g.shot(e.lat - D / kz, e.lon, 0, Math.min(160, Math.max(25, e.h * 0.35 + 25)), -20, 62, 0);
    await lm.ensureNear(g.st.pos);
    g.tick(1, 1/60);
    g.renderer.render(g.scene, g.camera);
    revisit.push({ id, ok: e.nearLoaded && e.nearGroup.children.length > 0 && e.nearGroup.visible });
  }
  const mem2 = await goRemote();
  const st2 = lm.stats();
  const undisposed2 = tracked.filter(r => !r.disposed).map(r => r.id);

  // 최종 dispose 감사: 소품(가로등·버스정류장) → 랜드마크 매니저
  const props = [];
  for (const key of ['streetlights', 'busStops']) {
    const p = g[key];
    if (!p?.dispose) { props.push({ key, present: false }); continue; }
    const before = { ...g.renderer.info.memory };
    p.dispose();
    p.dispose(); // 이중 호출 안전성
    g.renderer.render(g.scene, g.camera);
    const after = { ...g.renderer.info.memory };
    props.push({ key, present: true, before, after });
  }
  const matStatus = new Map();
  const materials = new Set([...Object.values(lm.mats), ...lm.entries.map(e => e.heritageMaterial),
    ...lm.entries.map(e => e.farMesh?.material).filter(Boolean)]);
  for (const m of materials) {
    matStatus.set(m, false);
    m.addEventListener('dispose', () => matStatus.set(m, true));
  }
  const textureDisposals = new Map();
  for (const texture of [lm.mats.glass.map, lm.mats.glass.emissiveMap]) {
    textureDisposals.set(texture, 0);
    texture.addEventListener('dispose', () => textureDisposals.set(texture, textureDisposals.get(texture) + 1));
  }
  const geoBefore = g.renderer.info.memory.geometries;
  const root = lm.root;
  lm.dispose();
  lm.dispose();
  g.renderer.render(g.scene, g.camera);
  return {
    minGap: Math.round(minGap), mem1, mem2, st1, st2,
    firstTourCount, trackedTotal: tracked.length, undisposed1, undisposed2, revisit, props,
    matsDisposed: [...matStatus.values()].every(Boolean),
    texturesDisposedOnce: [...textureDisposals.values()].every(count => count === 1),
    rootDetached: !root.parent,
    geoBefore, geoAfter: g.renderer.info.memory.geometries,
  };
}"""

rows = []
with sync_playwright() as p:
    browser = p.chromium.launch(**launch_kwargs)
    page = browser.new_page(viewport={"width": 1280, "height": 720})
    page.route("https://cdn.jsdelivr.net/**", lambda route: route.fulfill(status=200, body="", content_type="text/css"))
    page.on("pageerror", lambda e: errors.append("pageerror: " + str(e)))
    page.on("console", lambda m: errors.append("console.error: " + m.text) if m.type == "error" else None)
    page.goto(cfg["url"], wait_until="domcontentloaded", timeout=30000)
    page.wait_for_function("() => window.__game && document.getElementById('start').style.display === 'block'", timeout=120000)
    page.evaluate("""() => {
        for (const id of ['loading', 'topbar', 'hud', 'jump', 'credit', 'mini', 'keys', 'toast', 'controls', 'mobile-ui']) {
            const n = document.getElementById(id);
            if (n) n.style.display = 'none';
        }
    }""")
    ids = page.evaluate("""async () => {
        const g = window.__game;
        await g.streamer.ensurePbrTextures?.();
        await g.ensureAll?.();
        await g.ensureLandmarks?.();
        g.tick(3, 1/60);
        const tracked = window.__a14 = [];
        for (const e of g.landmarks.entries) {
            const track = ({ geometry }) => {
                const record = { id: e.id, disposed: false };
                tracked.push(record);
                geometry.addEventListener('dispose', () => { record.disposed = true; });
            };
            e.nearGroup.children.forEach(track);
            e.nearGroup.addEventListener('childadded', event => track(event.child));
        }
        return g.landmarks.entries.map(e => e.id);
    }""")
    if cfg["only"] is not None:
        unknown = set(cfg["only"]) - set(ids)
        if unknown or not cfg["only"]:
            raise ValueError("Expected valid landmark IDs after --only; unknown: " + ", ".join(sorted(unknown)))
        ids = [i for i in ids if i in cfg["only"]]
    if not ids or len(ids) != len(set(ids)):
        raise ValueError("Expected a non-empty landmark inventory with unique IDs")
    for hid in ids:
        print("render: " + hid, file=sys.stderr, flush=True)
        before = len(errors)
        info = page.evaluate(VISIT, hid)
        page.evaluate("(id) => { window.__a14cur = id; }", hid)
        tods = []
        for tod in (0, 1, 2):
            m = page.evaluate(RENDER, tod)
            if cfg["shots"]:
                f = os.path.join(cfg["outDir"], f"{hid}_{['noon', 'sunset', 'night'][tod]}.png")
                page.screenshot(path=f)
                m["file"] = f
            tods.append(m)
        info["tods"] = tods
        info["errors"] = errors[before:]
        rows.append(info)
    page.evaluate("() => window.__game.env.applyTod(0)")
    print("disposal and revisit", file=sys.stderr, flush=True)
    leak = page.evaluate(LEAK, ids)
    browser.close()

print(json.dumps({"rows": rows, "leak": leak, "errors": errors}, ensure_ascii=False))
`;

let report;
try {
  const out = await new Promise((resolve, reject) => {
    const windows = process.platform === 'win32';
    const child = spawn(process.env.PYTHON || (windows ? 'python' : 'python3'), ['-c', pyScript, cfg], {
      detached: !windows, stdio: ['ignore', 'pipe', 'pipe'],
    });
    let stdout = '', stderr = '';
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      if (!child.pid) return;
      if (windows) {
        execFile('taskkill.exe', ['/PID', String(child.pid), '/T', '/F'], error => {
          if (error) child.kill('SIGKILL');
        });
      } else {
        try { process.kill(-child.pid, 'SIGKILL'); } catch (error) {
          if (error.code !== 'ESRCH') child.kill('SIGKILL');
        }
      }
    }, AUDIT_TIMEOUT_MS);
    child.stdout.on('data', d => { stdout += d; });
    child.stderr.on('data', d => { stderr += d; });
    child.on('error', error => { clearTimeout(timer); reject(error); });
    child.on('close', code => {
      clearTimeout(timer);
      if (timedOut) reject(new Error(`Asset audit exceeded ${AUDIT_TIMEOUT_MS / 1000}s: ${stderr.trim()}`));
      else if (code === 0) resolve(stdout);
      else reject(new Error(`playwright exited ${code}: ${stderr || stdout}`));
    });
  });
  report = JSON.parse(out.trim().split('\n').pop());
} finally {
  server.close();
  server.closeAllConnections();
}
fs.writeFileSync(path.join(opts.out, 'a14-summary.json'), JSON.stringify({ generatedAt: new Date().toISOString(), ...report }, null, 2));

const fails = [];
const warns = [];
const check = (ok, msg) => { if (!ok) fails.push(msg); };
const TOD = ['noon', 'sunset', 'night'];
console.log('\n[A14] Hero landmark visual regression (noon / sunset / night)');
console.log('id                    | mesh | ground Δ | minY  | DC n/s/n      | lum n/s/n         | std n/s/n');
for (const r of report.rows) {
  const t = r.tods;
  const dY = r.water ? 'water' : (r.groupY - r.groundAt).toFixed(2);
  console.log(
    `${r.id.padEnd(21)} | ${String(r.meshes).padStart(4)} | ${String(dY).padStart(8)} | ${String(r.minY).padStart(5)} | ` +
    `${t.map(x => String(x.drawCalls).padStart(3)).join('/')}   | ${t.map(x => String(x.lum).padStart(5)).join('/')} | ${t.map(x => String(x.lumStd).padStart(4)).join('/')}`
  );
  check(r.nearLoaded && r.meshes > 0, `${r.id}: near meshes not loaded`);
  check(r.meshes <= 7, `${r.id}: ${r.meshes} meshes (> 7 PBR buckets)`);
  check(r.foreign.length === 0, `${r.id}: non-shared materials ${r.foreign.join(',')}`);
  check(r.distinctMaterials === r.meshes, `${r.id}: duplicate meshes in a shared material bucket`);
  if (!r.water) {
    check(r.demSynced, `${r.id}: terrain not synced`);
    check(Math.abs(r.groupY - r.groundAt) < 0.6, `${r.id}: group y ${r.groupY} vs heightAt ${r.groundAt}`);
    check(r.minY <= 0.3, `${r.id}: geometry floats (minY ${r.minY})`);
  }
  // 최고점의 Y 범위를 검사한다. 구와 전체 모델의 교차 여부는 이 검사로 판정하지 않는다.
  check(r.maxY <= r.h * 0.5 + r.boundR, `${r.id}: geometry maxY ${r.maxY} exceeds vertical culling bound (h ${r.h}, boundR ${r.boundR})`);
  // 등록 높이(h) 대비 초과는 실측 근거 없이 데이터를 바꾸지 않고 경고로만 보고 (첨탑·기단 포함 여부 차이)
  if (r.maxY > r.h * 1.05 + 1) warns.push(`${r.id}: model top ${r.maxY} m > registered h ${r.h} m (registry height unverified)`);
  for (const x of t) {
    check(x.visible, `${r.id} ${TOD[x.tod]}: hero not visible in shot`);
    check(x.drawCalls < MAX_DRAW_CALLS, `${r.id} ${TOD[x.tod]}: draw calls ${x.drawCalls} >= ${MAX_DRAW_CALLS}`);
    check(x.lumStd > 2, `${r.id} ${TOD[x.tod]}: blank frame (lum std ${x.lumStd})`);
    check(x.lmTod === ['noon', 'sunset', 'night'][x.tod], `${r.id} ${TOD[x.tod]}: landmark TOD not synced (${x.lmTod})`);
  }
  check(t[2].lum < t[0].lum, `${r.id}: night frame not darker than noon (${t[2].lum} >= ${t[0].lum})`);
  check(t[2].glow > t[0].glow, `${r.id}: glow bucket not brighter at night`);
  check(r.errors.length === 0, `${r.id}: runtime errors ${r.errors.join('; ')}`);
}

const L = report.leak;
console.log('\n[A14] dispose() leak audit');
console.log(`  remote gap beyond evict radius: ${L.minGap} m`);
console.log(`  tracked hero geometries: ${L.firstTourCount} → ${L.trackedTotal}, undisposed after LRU eviction: ${L.undisposed1.length} / ${L.undisposed2.length}`);
console.log(`  stats after tour 1: resident=${L.st1.nearResident} evictions=${L.st1.evictions} · after tour 2: resident=${L.st2.nearResident} evictions=${L.st2.evictions}`);
console.log(`  renderer memory @remote: tour1 geo=${L.mem1.geometries} tex=${L.mem1.textures} · tour2 geo=${L.mem2.geometries} tex=${L.mem2.textures}`);
for (const p of L.props) {
  console.log(`  ${p.key}: ${p.present ? `geo ${p.before.geometries}→${p.after.geometries}, tex ${p.before.textures}→${p.after.textures}` : 'not present'}`);
}
console.log(`  landmarks.dispose(): mats disposed=${L.matsDisposed}, root detached=${L.rootDetached}, geo ${L.geoBefore}→${L.geoAfter}`);
check(L.minGap > 0, `remote audit point is inside an eviction radius (${L.minGap} m)`);
check(L.firstTourCount >= report.rows.length && L.trackedTotal > L.firstTourCount, 'missing hero geometry allocation events');
check(L.undisposed1.length === 0 && L.undisposed2.length === 0,
  `hero geometries not disposed after leaving: ${[...new Set([...L.undisposed1, ...L.undisposed2])].join(', ')}`);
check(L.st1.nearResident === 0 && L.st2.nearResident === 0, 'hero near meshes still resident at remote point');
check(L.revisit.every(r => r.ok), `hero rebuild after eviction failed: ${L.revisit.filter(r => !r.ok).map(r => r.id).join(', ')}`);
// 전체 지오메트리 카운터에는 월드 스트리밍 결과가 포함된다. Near 소유권은 두 순회의 개별 해제 이벤트로 검증한다.
check(L.mem2.textures <= L.mem1.textures, `texture growth across tours: ${L.mem1.textures} -> ${L.mem2.textures}`);
for (const p of L.props) {
  check(p.present, `${p.key}.dispose() is unavailable`);
  if (p.present) {
    check(p.after.geometries < p.before.geometries, `${p.key}.dispose() did not release geometries`);
    check(p.after.textures <= p.before.textures, `${p.key}.dispose() grew textures`);
  }
}
check(L.matsDisposed && L.texturesDisposedOnce && L.rootDetached && L.geoAfter < L.geoBefore, 'landmarks.dispose() incomplete');
check(report.errors.length === 0, `browser errors: ${report.errors.join('; ')}`);

if (warns.length) {
  console.log('\n[WARN] registry height review (non-blocking):');
  for (const w of warns) console.log(' -', w);
}
console.log(`\n${opts.shots ? 'Screenshots + summary' : 'Summary'}: ${opts.out}`);
if (fails.length) {
  console.error(`\n[FAIL] A14 asset audit: ${fails.length} issue(s)`);
  for (const f of fails) console.error(' -', f);
  process.exit(1);
}
console.log(`[PASS] A14 asset audit: ${report.rows.length} heroes × 3 TOD, render and disposal checks passed`);
