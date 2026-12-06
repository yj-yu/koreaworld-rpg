// Seoul World RPG 자동 성능 예산 · 스트리밍 · 거리뷰 회귀 테스트
// 사용: node tests/perf-budget.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { encodeChunk, decodeChunk, encodeHLOD, decodeHLOD } from '../src/chunk-format.js';

const BUDGET = {
  maxInitial3x3MB: 8,
  maxDrawCalls: 220,
  maxBootMs: 15000,
};

// 1) 바이너리 청크 · HLOD 코덱 단위 검증
{
  const buf = encodeChunk(2, -3, [
    { h: 24.5, k: 3, flags: 0, pts: [1250.2, -1249.8, 1260.4, -1249.8, 1260.4, -1239.2, 1250.2, -1239.2] },
  ], [
    { c: 1, w: 16.0, flags: 6, pts: [1240, -1250, 1270, -1250] },
  ]);
  const dec = decodeChunk(buf);
  assert.equal(dec.tx, 2);
  assert.equal(dec.tz, -3);
  assert.equal(dec.buildings.length, 1);
  assert.ok(Math.abs(dec.buildings[0].h - 24.5) < 0.05);
  assert.equal(dec.roads.length, 1);
  assert.equal(dec.roads[0].flags, 6);

  const hb = encodeHLOD([{ cx: 100, cz: -200, w: 30, d: 20, h: 65, r: 180, g: 190, b: 200, kind: 3 }]);
  const hd = decodeHLOD(hb);
  assert.equal(hd.length, 1);
  assert.equal(hd[0].h, 65);
  console.log('[PASS] Binary chunk & HLOD codec roundtrip');
}

// 2) 청크 매니페스트 & 예산 검증
const manifestPath = 'public/chunks/manifest.json';
assert.ok(fs.existsSync(manifestPath), 'Missing public/chunks/manifest.json — run npm run build-chunks');
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
const initMB = (manifest.stats.initial3x3Bytes || 0) / 1e6;
assert.ok(initMB < BUDGET.maxInitial3x3MB, `Initial 3x3 chunk size ${initMB.toFixed(2)}MB exceeds ${BUDGET.maxInitial3x3MB}MB`);
assert.ok(manifest.stats.chunkCount > 0, 'chunkCount must be > 0');

for (const meta of Object.values(manifest.chunks).slice(0, 10)) {
  const f = path.join('public/chunks', meta.file);
  assert.ok(fs.existsSync(f), 'Missing chunk file ' + f);
  const raw = fs.readFileSync(f);
  const ab = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength);
  const dec = decodeChunk(ab);
  assert.equal(dec.buildings.length, meta.b);
  assert.equal(dec.roads.length, meta.r);
}
console.log(`[PASS] Manifest & chunk integrity (${manifest.stats.chunkCount} chunks, initial 3x3 = ${(manifest.stats.initial3x3Bytes / 1024).toFixed(1)} KB)`);

// 3) dist/ 실브라우저 WebGL + Web Worker 스트리밍 검증
const DIST = path.resolve('dist');
assert.ok(fs.existsSync(path.join(DIST, 'index.html')), 'Missing dist/index.html — run npm run build');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.bin': 'application/octet-stream',
  '.glb': 'model/gltf-binary',
  '.png': 'image/png',
};

const server = http.createServer((req, res) => {
  const urlPath = (req.url || '/').split('?')[0];
  let filePath = path.join(DIST, urlPath === '/' ? 'index.html' : urlPath);
  if (!filePath.startsWith(DIST) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    res.writeHead(404); res.end('Not found'); return;
  }
  const ext = path.extname(filePath);
  res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
});

await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const port = server.address().port;
const url = `http://127.0.0.1:${port}/`;

const pyScript = `
import json, os, sys, time
from playwright.sync_api import sync_playwright

url = sys.argv[1]
errors = []

launch_kwargs = {
    "headless": True,
    "args": [
        "--use-gl=angle",
        "--use-angle=swiftshader",
        "--enable-unsafe-swiftshader",
        "--ignore-gpu-blocklist",
        "--no-sandbox",
    ],
}
if os.path.exists("/usr/bin/google-chrome"):
    launch_kwargs["executable_path"] = "/usr/bin/google-chrome"

with sync_playwright() as p:
    browser = p.chromium.launch(**launch_kwargs)
    page = browser.new_page(viewport={"width": 960, "height": 540})
    page.route("https://cdn.jsdelivr.net/**", lambda route: route.fulfill(status=200, body="", content_type="text/css"))
    page.on("pageerror", lambda e: errors.append("pageerror: " + str(e)))
    page.on("console", lambda m: errors.append("console.error: " + m.text) if m.type == "error" else None)

    t0 = time.time()
    page.goto(url, wait_until="domcontentloaded", timeout=15000)
    page.wait_for_function("() => window.__game && document.getElementById('start').style.display === 'block'", timeout=25000)
    boot_ms = round((time.time() - t0) * 1000)

    page.evaluate("() => { document.getElementById('loading').style.display = 'none'; }")
    page.wait_for_timeout(800)

    res = page.evaluate("""async () => {
        const g = window.__game;
        g.tick(5, 1/60);
        g.renderer.render(g.scene, g.camera);
        const s0 = g.streamer.stats();
        const calls0 = g.renderer.info.render.calls;
        const tris0 = g.renderer.info.render.triangles;
        let signMeshes = 0;
        g.streamer.root.traverse(o => { if (o.isMesh && o.userData.isSign) signMeshes++; });
        const prewarm = g.zeroHitch.info;

        // S-Map 환경 기능 점검 (노을 -> 야경 -> 투명화 -> 중화질 -> 고화질)
        const tod1 = g.env.cycleTod().id;
        const tod2 = g.env.cycleTod().id;
        const cutOn = g.env.toggleCutaway(true);
        const cutOff = g.env.toggleCutaway(false);
        const qMed = g.env.setQuality('med');
        const qHigh = g.env.setQuality('high');

        // T22 차량 · 항공 플릿 17종 반복 교체 GPU 무누수 검증 (청크 스트리밍 간섭 분리)
        const allIds = g.fleet.order.slice();
        for (const id of allIds) g.fleet.selectVehicle(id, true);
        g.fleet.deployParachute(g.scene.getObjectByName('player') || g.fleet.root, true);
        g.fleet.stowParachute(true);
        g.fleet.selectVehicle('avante', true);
        g.renderer.render(g.scene, g.camera);
        const memSwap1 = { ...g.renderer.info.memory };

        for (const id of allIds) g.fleet.selectVehicle(id, true);
        g.fleet.selectVehicle('avante', true);
        g.renderer.render(g.scene, g.camera);
        const memSwap2 = { ...g.renderer.info.memory };

        // 경찰 경광등 토글 · 헬기 상승 · 공중 탈출 낙하산 · 세스나 이륙
        g.fleet.selectVehicle('ioniq5police', true);
        const sirenOn = g.fleet.toggleSiren();
        g.tick(3, 1/60);
        const sirenOff = !g.fleet.toggleSiren();

        g.fleet.selectVehicle('heli', true);
        g.setMode('drive');
        const heliStartY = g.st.car.pos.y;
        g.keys.add('Space');
        g.tick(45, 1/60);
        g.keys.delete('Space');
        const heliClimbY = g.st.car.pos.y;

        g.setMode('walk');
        const paraOpened = g.fleet.paraOpen;
        g.tick(15, 1/60);
        g.fleet.stowParachute(true);

        g.fleet.selectVehicle('cessna', true);
        const shotTakeoff = await g.shot(37.4793, 126.9527, 189);
        g.endShot();
        g.st.car.pos.copy(g.st.pos);
        g.st.car.pos.y = shotTakeoff.ground;
        g.setMode('drive');
        const gStart = g.st.car.pos.y;
        g.keys.add('KeyW');
        g.keys.add('Space');
        g.tick(105, 1/60);
        g.keys.delete('KeyW');
        g.keys.delete('Space');
        const planeClimbY = g.st.car.pos.y;
        const planeSpd = g.st.car.speed;
        g.setMode('walk');
        g.fleet.selectVehicle('avante', true);

        // 청크 텔레포트/LRU 해제 2회 왕복 순환 시 GPU 지오메트리·텍스처 무누수 검증
        const sx = g.st.pos.x, sz = g.st.pos.z;
        const drainChunkCycle = async (tx, tz) => {
          g.teleport(tx, tz);
          await g.streamer.ensureInitial(tx, tz);
          for (let i = 0; i < 100; i++) {
            g.tick(2, 1/60);
            let s = g.streamer.stats();
            if (!s.inFlight && !s.queued && !s.zeroHitch.commitQueue) {
              g.streamer.update(g.st.pos, null, true, g.camera);
              s = g.streamer.stats();
              if (!s.inFlight && !s.queued && !s.zeroHitch.commitQueue) break;
            }
            await new Promise(r => setTimeout(r, 60));
          }
          g.streamer.flushCommits(Infinity);
          g.renderer.render(g.scene, g.camera);
        };
        await drainChunkCycle(-2600, -2600);
        await drainChunkCycle(sx, sz);
        const memChunk1 = { ...g.renderer.info.memory };

        await drainChunkCycle(-2600, -2600);
        await drainChunkCycle(sx, sz);
        const memChunk2 = { ...g.renderer.info.memory };

        // 거리뷰 시점 __game.shot 점검 (서울대입구역 사거리 관악로 남쪽)
        const shotInfo = await g.shot(37.4793, 126.9527, 189);
        g.tick(2, 1/60);
        g.renderer.render(g.scene, g.camera);
        const callsShot = g.renderer.info.render.calls;
        g.endShot();

        // T21 Quaternius 모듈러 아바타 프리셋·부품·헤어·표정 교체 & GPU 무누수 검증
        g.setSkinMode('avatar', true);
        await g.avatar.ensureReady();
        const avatarPresets = g.avatar.presets.length;
        const avatarParts = g.avatar.parts.length;
        await g.avatar.apply({ preset: 'casual-f', face: 8, brow: 2, mouth: 3, cheek: 1, hair: 'f-soldier-head', colors: { top: '#1a5fb4', hair: '#1d1b1a' } }, false);
        await g.avatar.apply({ preset: 'office', face: 1, brow: 1, mouth: 1, cheek: 0 }, false);
        await g.avatar.apply({ preset: 'punk-f', face: 12, brow: 4, mouth: 5, cheek: 2 }, false);
        await g.avatar.apply({ preset: 'hoodie', face: 2, brow: 0, mouth: 1, cheek: 1 }, false);
        g.tick(4, 1/60);
        g.renderer.render(g.scene, g.camera);
        const callsAvatar = g.renderer.info.render.calls;
        const memAvatar1 = { ...g.renderer.info.memory };

        await g.avatar.apply({ preset: 'casual-f', face: 8, brow: 2, mouth: 3, cheek: 1, hair: 'f-soldier-head', colors: { top: '#1a5fb4', hair: '#1d1b1a' } }, false);
        await g.avatar.apply({ preset: 'office', face: 1, brow: 1, mouth: 1, cheek: 0 }, false);
        await g.avatar.apply({ preset: 'punk-f', face: 12, brow: 4, mouth: 5, cheek: 2 }, false);
        await g.avatar.apply({ preset: 'hoodie', face: 2, brow: 0, mouth: 1, cheek: 1 }, false);
        g.tick(4, 1/60);
        g.renderer.render(g.scene, g.camera);
        const memAvatar2 = { ...g.renderer.info.memory };

        g.keys.add('KeyW');
        g.tick(8, 1/60);
        const avatarWalkClip = g.avatar.clip;
        g.keys.delete('KeyW');

        const wardrobeOpened = await g.avatar.toggleWardrobe(true);
        const wardrobeClosed = !(await g.avatar.toggleWardrobe(false));
        g.setSkinMode('suit', true);

        // T23 서울시내버스 + 도로 그래프 AI 차량 + 신호등 연동 & 버스 탑승 검증
        const trafficStats = g.traffic.stats();
        const posBefore = g.traffic.agents.map(a => [a.x, a.z]);
        g.tick(45, 1/60);
        let maxTrafficMove = 0;
        for (let i = 0; i < g.traffic.agents.length; i++) {
          const a = g.traffic.agents[i];
          if (!a.active) continue;
          const d = Math.hypot(a.x - posBefore[i][0], a.z - posBefore[i][1]);
          if (d > maxTrafficMove) maxTrafficMove = d;
        }
        const busSample = g.traffic.agents.find(a => a.active && a.isBus);
        let busBoarded = false, busAlighted = false;
        if (busSample) {
          g.st.pos.set(busSample.x + 2, busSample.y, busSample.z + 2);
          busBoarded = g.traffic.toggleBusRide();
          g.tick(20, 1/60);
          busAlighted = !g.traffic.toggleBusRide();
        }

        // T17 서울 4대 캠퍼스(서울대·과기대·시립대·한체대) 원격 스트리밍·지형·충돌·2회 왕복 무누수 검증
        g.renderer.render(g.scene, g.camera);
        const memBeforeT17 = { ...g.renderer.info.memory };
        const countSceneGeos = () => {
          const s = new Set();
          g.scene.traverse(o => { if (o.geometry) s.add(o.geometry.uuid); });
          return s.size;
        };
        const zoneResults = {};
        const visitCampuses = async collect => {
          for (const zid of ['seoultech', 'uos', 'knsu']) {
            const ze = g.zones.get(zid);
            if (!ze) continue;
            await g.teleport(ze.center.x, ze.center.z);
            g.tick(3, 1/60);
            g.renderer.render(g.scene, g.camera);
            if (collect) {
              const zh = g.zones.heightAt(ze.center.x, ze.center.z);
              zoneResults[zid] = {
                active: !!ze.active,
                ground: zh != null ? +zh.toFixed(1) : null,
                posX: Math.round(g.st.pos.x),
                calls: g.renderer.info.render.calls,
              };
            }
          }
          return { mem: { ...g.renderer.info.memory }, sceneGeos: countSceneGeos() };
        };
        const zCyc1 = await visitCampuses(true);
        const zCyc2 = await visitCampuses(false);
        await drainChunkCycle(sx, sz);
        g.zones.update(g.st.pos);
        g.tick(2, 1/60);
        g.renderer.render(g.scene, g.camera);
        const memZone = { ...g.renderer.info.memory };
        const zoneUnloaded = ['seoultech', 'uos', 'knsu'].every(id => !g.zones.get(id)?.active);

        // T25 RPG 핵심 루프 (25구 도감 · 택시/배달/버스 퀘스트 · 사진 미션 · 한양 타임머신) 검증
        const qModalOpen = g.quests.toggle(true);
        const qModalClosed = !g.quests.toggle(false);
        const taxiM = await g.quests.startJob('taxi');
        g.st.pos.set(taxiM.x, g.st.pos.y, taxiM.z);
        g.tick(20, 1/60);
        const taxiPicked = g.quests.activeMission?.phase === 'dropoff';
        g.st.pos.set(g.quests.activeMission.x, g.st.pos.y, g.quests.activeMission.z);
        g.tick(20, 1/60);
        const taxiDone = !g.quests.activeMission && g.quests.stats().jobsDone.taxi >= 1;

        await g.quests.startJob('delivery');
        const deliveryStarted = g.quests.activeMission?.kind === 'delivery';
        await g.quests.startJob('bus');
        const busQuestStarted = g.quests.activeMission?.kind === 'bus';

        const pm = g.quests.startPhoto('snu-stn');
        g.st.pos.set(pm.x, g.st.pos.y, pm.z);
        const photoCaptured = g.quests.capturePhoto();

        const tm = g.quests.startTimeMachine('yukjo');
        g.st.pos.set(tm.x + 12, g.st.pos.y, tm.z + 24);
        g.tick(2, 1/60);
        g.renderer.render(g.scene, g.camera);
        const callsQuest = g.renderer.info.render.calls;
        const tmActive = g.quests.timeMachineOn && tm?.kind === 'timemachine';
        g.quests.toggleTimeMachineEra(false);
        g.st.pos.set(sx, g.st.pos.y, sz);
        g.tick(2, 1/60);
        g.renderer.render(g.scene, g.camera);
        const memQuest1 = { ...g.renderer.info.memory };

        g.quests.startTimeMachine('sungnyemun');
        g.quests.toggleTimeMachineEra(false);
        g.renderer.render(g.scene, g.camera);
        const memQuest2 = { ...g.renderer.info.memory };
        const questStats = g.quests.stats();

        return {
            stats: s0,
            prewarm,
            calls: calls0,
            callsShot,
            callsAvatar,
            callsQuest,
            tris: tris0,
            signMeshes,
            tod1, tod2, cutOn, cutOff, qMed, qHigh,
            sirenOn, sirenOff,
            heliClimb: +(heliClimbY - heliStartY).toFixed(2),
            paraOpened,
            planeClimb: +(planeClimbY - gStart).toFixed(2),
            planeSpd: +planeSpd.toFixed(1),
            memSwap1, memSwap2,
            memChunk1, memChunk2,
            memBeforeT17, zCyc1, zCyc2, memZone, zoneResults, zoneUnloaded,
            avatarPresets, avatarParts, avatarWalkClip,
            wardrobeOpened, wardrobeClosed,
            memAvatar1, memAvatar2,
            trafficStats, busBoarded, busAlighted, maxTrafficMove: +maxTrafficMove.toFixed(2),
            qModalOpen, qModalClosed, taxiPicked, taxiDone, deliveryStarted, busQuestStarted, photoCaptured, tmActive,
            memQuest1, memQuest2, questStats,
            shotInfo,
        };
    }""")

    browser.close()
    print(json.dumps({"bootMs": boot_ms, "errors": errors, **res}))
`;

try {
  const out = await new Promise((resolve, reject) => {
    const child = spawn('python3', ['-c', pyScript, url], { stdio: ['ignore', 'pipe', 'pipe'] });
    let stdout = '', stderr = '';
    child.stdout.on('data', d => { stdout += d; });
    child.stderr.on('data', d => { stderr += d; });
    child.on('error', reject);
    child.on('close', code => resolve({ code, stdout, stderr }));
  });
  if (out.code !== 0) {
    console.error('Playwright stderr:', out.stderr);
    console.error('Playwright stdout:', out.stdout);
    process.exit(1);
  }
  const report = JSON.parse(out.stdout.trim().split('\n').pop());
  assert.equal(report.errors.length, 0, 'Browser runtime errors: ' + report.errors.join('; '));
  assert.ok(report.stats.near >= 4, `Expected >=4 near chunks loaded, got ${report.stats.near}`);
  assert.ok(report.prewarm?.prewarmed, 'Expected shader pre-warming at boot');
  assert.ok(report.calls <= BUDGET.maxDrawCalls, `Draw calls ${report.calls} exceeded budget ${BUDGET.maxDrawCalls}`);
  assert.ok(report.callsShot <= BUDGET.maxDrawCalls, `Shot draw calls ${report.callsShot} exceeded budget ${BUDGET.maxDrawCalls}`);
  assert.ok(report.callsAvatar <= BUDGET.maxDrawCalls, `Avatar draw calls ${report.callsAvatar} exceeded budget ${BUDGET.maxDrawCalls}`);
  assert.ok(report.callsQuest <= BUDGET.maxDrawCalls, `Quest/TimeMachine draw calls ${report.callsQuest} exceeded budget ${BUDGET.maxDrawCalls}`);
  assert.equal(report.tod1, 'sunset');
  assert.equal(report.tod2, 'night');
  assert.equal(report.cutOn, true);
  assert.equal(report.cutOff, false);
  assert.ok(report.sirenOn && report.sirenOff, 'Police siren toggle failed');
  assert.ok(report.heliClimb > 2, `Heli failed to climb: ${report.heliClimb}m`);
  assert.ok(report.paraOpened, 'Parachute failed to auto-deploy on airborne aircraft bailout');
  assert.ok(report.planeSpd > 20 && report.planeClimb > 1, `Cessna failed takeoff: spd=${report.planeSpd}, climb=${report.planeClimb}m`);
  assert.equal(report.memSwap2.geometries, report.memSwap1.geometries, `Fleet geometry leak: ${report.memSwap1.geometries} -> ${report.memSwap2.geometries}`);
  assert.equal(report.memSwap2.textures, report.memSwap1.textures, `Fleet texture leak: ${report.memSwap1.textures} -> ${report.memSwap2.textures}`);
  assert.ok(report.memChunk2.geometries <= report.memChunk1.geometries, `Chunk geometry leak: ${report.memChunk1.geometries} -> ${report.memChunk2.geometries}`);
  assert.ok(report.memChunk2.textures <= report.memChunk1.textures, `Chunk texture leak: ${report.memChunk1.textures} -> ${report.memChunk2.textures}`);
  for (const zid of ['seoultech', 'uos', 'knsu']) {
    const zr = report.zoneResults[zid];
    assert.ok(zr && zr.active && zr.ground !== null && zr.calls <= BUDGET.maxDrawCalls, `T17 campus ${zid} failed: ${JSON.stringify(zr)}`);
  }
  assert.ok(report.zoneUnloaded, 'T17 remote campuses failed to unload on return');
  assert.equal(report.zCyc2.sceneGeos, report.zCyc1.sceneGeos, `T17 sceneGeo leak: ${report.zCyc1.sceneGeos} -> ${report.zCyc2.sceneGeos}`);
  assert.equal(report.zCyc2.mem.geometries, report.zCyc1.mem.geometries, `T17 zone geometry leak: ${report.zCyc1.mem.geometries} -> ${report.zCyc2.mem.geometries}`);
  assert.equal(report.zCyc2.mem.textures, report.zCyc1.mem.textures, `T17 zone texture leak: ${report.zCyc1.mem.textures} -> ${report.zCyc2.mem.textures}`);
  assert.ok(report.memZone.textures <= report.memBeforeT17.textures, `T17 return texture leak: ${report.memBeforeT17.textures} -> ${report.memZone.textures}`);
  assert.ok(report.avatarPresets >= 8 && report.avatarParts >= 80, `Expected >=8 presets and >=80 parts, got ${report.avatarPresets}/${report.avatarParts}`);
  assert.ok(report.avatarWalkClip === 'walk' || report.avatarWalkClip === 'run', `Expected walk/run clip, got ${report.avatarWalkClip}`);
  assert.ok(report.wardrobeOpened && report.wardrobeClosed, 'Avatar wardrobe toggle failed');
  assert.equal(report.memAvatar2.geometries, report.memAvatar1.geometries, `Avatar geometry leak: ${report.memAvatar1.geometries} -> ${report.memAvatar2.geometries}`);
  assert.equal(report.memAvatar2.textures, report.memAvatar1.textures, `Avatar texture leak: ${report.memAvatar1.textures} -> ${report.memAvatar2.textures}`);
  assert.ok(report.trafficStats.activeBuses >= 6 && report.trafficStats.activeCars >= 10 && report.trafficStats.lights >= 10, `T23 traffic insufficient: ${JSON.stringify(report.trafficStats)}`);
  assert.ok(report.maxTrafficMove > 2, `T23 traffic vehicles did not move: max=${report.maxTrafficMove}m`);
  assert.ok(report.busBoarded && report.busAlighted, 'T23 Seoul city bus boarding/alighting failed');
  assert.ok(report.qModalOpen && report.qModalClosed, 'T25 quest modal toggle failed');
  assert.ok(report.taxiPicked && report.taxiDone, 'T25 taxi quest loop failed');
  assert.ok(report.deliveryStarted && report.busQuestStarted, 'T25 delivery/bus quest start failed');
  assert.ok(report.photoCaptured, 'T25 photo mission capture failed');
  assert.ok(report.tmActive, 'T25 Hanyangdoseong Time Machine failed');
  assert.ok(report.questStats.visitedDistricts >= 4 && report.questStats.xp >= 600, `T25 codex/XP check failed: ${JSON.stringify(report.questStats)}`);
  assert.equal(report.memQuest2.geometries, report.memQuest1.geometries, `T25 quest geometry leak: ${report.memQuest1.geometries} -> ${report.memQuest2.geometries}`);
  assert.equal(report.memQuest2.textures, report.memQuest1.textures, `T25 quest texture leak: ${report.memQuest1.textures} -> ${report.memQuest2.textures}`);
  assert.ok(typeof report.shotInfo.ground === 'number');

  console.log('[PASS] Headless Chromium WebGL + Web Worker Streaming:');
  console.log(`  bootMs:      ${report.bootMs} ms (shader prewarm: ${report.prewarm.prewarmMs} ms)`);
  console.log(`  drawCalls:   ${report.calls} (shot: ${report.callsShot}, avatar: ${report.callsAvatar}, quest: ${report.callsQuest}) / budget ${BUDGET.maxDrawCalls} (target <=130)`);
  console.log(`  triangles:   ${report.tris.toLocaleString()}`);
  console.log(`  chunks:      near=${report.stats.near}, mid=${report.stats.mid}, total=${report.stats.totalLoaded}/${report.stats.totalChunks} (workers=${report.stats.workers}, signChunks=${report.signMeshes})`);
  console.log(`  streamedKB:  ${(report.stats.bytesFetched / 1024).toFixed(1)} KB (HLOD blocks: ${report.stats.hlodBlocks})`);
  console.log(`  zero-hitch:  geometries=${report.memQuest2.geometries}, textures=${report.memQuest2.textures} (0 leaks across fleet, chunk, zone, avatar & quest cycles)`);
  console.log(`  T17 zones:   seoultech(${report.zoneResults.seoultech.ground}m/${report.zoneResults.seoultech.calls}dc), uos(${report.zoneResults.uos.ground}m/${report.zoneResults.uos.calls}dc), knsu(${report.zoneResults.knsu.ground}m/${report.zoneResults.knsu.calls}dc) OK`);
  console.log(`  T21 avatar:  ${report.avatarPresets} presets / ${report.avatarParts} parts OK (clip=${report.avatarWalkClip}, wardrobe OK, 0 GPU leaks)`);
  console.log(`  T22 fleet:   17 vehicles/aircraft OK (heli +${report.heliClimb}m, cessna +${report.planeClimb}m @ ${report.planeSpd}m/s, parachute OK)`);
  console.log(`  T23 traffic: ${report.trafficStats.activeBuses} buses + ${report.trafficStats.activeCars} cars + ${report.trafficStats.lights} signal intersections (${report.trafficStats.busStops} stops, maxMove=${report.maxTrafficMove}m, bus ride OK)`);
  console.log(`  T25 quests:  codex ${report.questStats.visitedDistricts}/25, taxi/delivery/bus OK, photo OK, Hanyang TimeMachine OK (${report.questStats.xp} XP, ₩${report.questStats.won})`);
  console.log(`  S-Map env:   sunset/night/cutaway/quality OK, __game.shot OK (ground=${report.shotInfo.ground}m)`);
} finally {
  server.close();
}
