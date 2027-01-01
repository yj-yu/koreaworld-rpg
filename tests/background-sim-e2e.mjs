#!/usr/bin/env node
// Live 3-service closed-loop E2E test for KO-OP Background Simulation Engine v2:
//   1) research/seoulsim/macro-service.mjs (Seoul 25-gu + Korea 17-sido/228-sigungu macro engine)
//   2) research/seoulsim/society/mind-service.mjs (citizen psyche, social encounters, world brief, checkpoints)
//   3) research/nationsim/backbone.py (GPU/CPU mobility engine + MacroCoupler + RealityAuditor + HTTP/WS)
//
// Verifies closed-loop micro <-> meso <-> macro <-> auditor coupling, policy/shock propagation,
// RFC 6455 WebSocket commands, AI Oracle context enrichment, and atomic checkpoint persistence on shutdown.

import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function getFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.once('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
  });
}

async function waitForHttp(url, timeoutMs = 15000) {
  const deadline = Date.now() + timeoutMs;
  let lastErr = null;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(url);
      if (res.ok) return res;
      lastErr = new Error(`HTTP ${res.status}`);
    } catch (err) {
      lastErr = err;
    }
    await new Promise(r => setTimeout(r, 150));
  }
  throw new Error(`Timed out waiting for ${url}: ${lastErr?.message || 'unknown'}`);
}

async function reqJson(url, opts = {}) {
  const res = await fetch(url, opts);
  const data = await res.json();
  return { status: res.status, data };
}

function wsConnectAndExchange(port, token, messages) {
  return new Promise((resolve, reject) => {
    const sock = net.createConnection({ host: '127.0.0.1', port });
    const key = crypto.randomBytes(16).toString('base64');
    let buf = Buffer.alloc(0);
    let upgraded = false;
    const replies = [];
    const timer = setTimeout(() => {
      sock.destroy();
      reject(new Error(`WS timeout (got ${replies.length}/${messages.length} replies)`));
    }, 10000);

    function encodeClientText(text) {
      const payload = Buffer.from(text, 'utf8');
      const mask = crypto.randomBytes(4);
      let hdr;
      if (payload.length < 126) {
        hdr = Buffer.from([0x81, 0x80 | payload.length]);
      } else {
        hdr = Buffer.alloc(4);
        hdr[0] = 0x81;
        hdr[1] = 0x80 | 126;
        hdr.writeUInt16BE(payload.length, 2);
      }
      const masked = Buffer.alloc(payload.length);
      for (let i = 0; i < payload.length; i++) masked[i] = payload[i] ^ mask[i & 3];
      return Buffer.concat([hdr, mask, masked]);
    }

    function drainFrames() {
      while (buf.length >= 2) {
        const b0 = buf[0];
        const b1 = buf[1];
        const opcode = b0 & 0x0f;
        let len = b1 & 0x7f;
        let offset = 2;
        if (len === 126) {
          if (buf.length < 4) return;
          len = buf.readUInt16BE(2);
          offset = 4;
        } else if (len === 127) {
          if (buf.length < 10) return;
          len = Number(buf.readBigUInt64BE(2));
          offset = 10;
        }
        if (buf.length < offset + len) return;
        const payload = buf.subarray(offset, offset + len);
        buf = buf.subarray(offset + len);
        if (opcode === 0x1) {
          try {
            const parsed = JSON.parse(payload.toString('utf8'));
            if (parsed.rid !== undefined) {
              replies.push(parsed);
              if (replies.length >= messages.length) {
                clearTimeout(timer);
                sock.end();
                resolve(replies);
                return;
              }
            }
          } catch {
            // ignore non-json frames
          }
        }
      }
    }

    sock.on('connect', () => {
      const qp = token ? `?token=${encodeURIComponent(token)}` : '';
      sock.write(
        `GET /ws${qp} HTTP/1.1\r\n` +
        `Host: 127.0.0.1:${port}\r\n` +
        `Upgrade: websocket\r\n` +
        `Connection: Upgrade\r\n` +
        `Sec-WebSocket-Key: ${key}\r\n` +
        `Sec-WebSocket-Version: 13\r\n\r\n`,
      );
    });

    sock.on('data', chunk => {
      buf = Buffer.concat([buf, chunk]);
      if (!upgraded) {
        const idx = buf.indexOf('\r\n\r\n');
        if (idx < 0) return;
        const head = buf.subarray(0, idx).toString('ascii');
        if (!head.startsWith('HTTP/1.1 101')) {
          clearTimeout(timer);
          sock.destroy();
          reject(new Error(`WS handshake failed: ${head.split('\r\n')[0]}`));
          return;
        }
        upgraded = true;
        buf = buf.subarray(idx + 4);
        for (const msg of messages) {
          sock.write(encodeClientText(JSON.stringify(msg)));
        }
      }
      drainFrames();
    });

    sock.on('error', err => {
      clearTimeout(timer);
      reject(err);
    });
  });
}

function stopChildGracefully(child, timeoutMs = 5000) {
  return new Promise(resolve => {
    if (!child || child.exitCode !== null) {
      resolve(child?.exitCode ?? 0);
      return;
    }
    const timer = setTimeout(() => {
      try { child.kill('SIGKILL'); } catch {}
      resolve(-1);
    }, timeoutMs);
    child.once('exit', code => {
      clearTimeout(timer);
      resolve(code ?? 0);
    });
    try {
      if (child.stdin && !child.stdin.destroyed) child.stdin.end();
    } catch {}
    setTimeout(() => {
      if (child.exitCode === null) {
        try { child.kill('SIGTERM'); } catch {}
      }
    }, 800);
  });
}

async function main() {
  const t0 = Date.now();
  const stateDir = fs.mkdtempSync(path.join(os.tmpdir(), 'koop-bg-sim-e2e-'));
  const token = 'e2e-test-secret-token';
  const macroPort = await getFreePort();
  const mindPort = await getFreePort();
  const backbonePort = await getFreePort();

  const macroUrl = `http://127.0.0.1:${macroPort}`;
  const mindUrl = `http://127.0.0.1:${mindPort}`;
  const backboneUrl = `http://127.0.0.1:${backbonePort}`;
  const authHeaders = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };

  const procs = [];
  const stderrLogs = [];

  function spawnTracked(label, cmd, args, extraEnv = {}) {
    const p = spawn(cmd, args, {
      cwd: ROOT,
      stdio: ['pipe', 'pipe', 'pipe'],
      env: { ...process.env, ...extraEnv },
    });
    p.stderr.on('data', d => stderrLogs.push(`[${label}] ${d.toString('utf8').trim()}`));
    procs.push(p);
    return p;
  }

  try {
    const tmpAnchorsPath = path.join(stateDir, 'kr-calibration-anchors.json');
    fs.copyFileSync(
      path.join(ROOT, 'research/seoulsim/data/kr-calibration-anchors.json'),
      tmpAnchorsPath,
    );

    // 1. Start macro-service.mjs
    const macroProc = spawnTracked(
      'macro',
      process.execPath,
      [
        'research/seoulsim/macro-service.mjs',
        '--host', '127.0.0.1',
        '--port', String(macroPort),
        '--seed', '2026',
        '--token', token,
        '--state-dir', stateDir,
        '--anchors', tmpAnchorsPath,
        '--checkpoint-every', '60',
        '--stop-on-stdin-close',
      ],
    );
    await waitForHttp(`${macroUrl}/healthz`, 10000);

    // 2. Start mind-service.mjs
    const mindStateFile = path.join(stateDir, 'minds-cold.jsonl');
    const mindProc = spawnTracked(
      'mind',
      process.execPath,
      [
        'research/seoulsim/society/mind-service.mjs',
        '--port', String(mindPort),
        '--brain', 'rule',
        '--state-file', mindStateFile,
        '--checkpoint-every', '60',
        '--stop-on-stdin-close',
      ],
    );
    await waitForHttp(`${mindUrl}/healthz`, 10000);

    // Seed 6 hot citizens in mind-service so social rounds and sentiment aggregation have real samples
    const seedTick = await reqJson(`${mindUrl}/tick`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        t: 12,
        ids: ['m0', 'm1', 'm2', 'm3', 'm4', 'm5'],
        profiles: {
          m0: { name: '김민준', age: 31, job: '회사원', region: '서울/강남구', home: '서울/강남구', fz: 1 },
          m1: { name: '이서연', age: 29, job: '간호사', region: '서울/강남구', home: '서울/강남구', fz: 2 },
          m2: { name: '박도윤', age: 44, job: '자영업', region: '서울/종로구', home: '서울/종로구', fz: 3 },
          m3: { name: '최지우', age: 68, job: '은퇴', region: '서울/종로구', home: '서울/종로구', fz: 1 },
          m4: { name: '정하준', age: 22, job: '학생', region: '서울/마포구', home: '서울/마포구', fz: 2 },
          m5: { name: '강서윤', age: 37, job: '교사', region: '서울/마포구', home: '서울/마포구', fz: 3 },
        },
      }),
    });
    assert.equal(seedTick.status, 200);

    // 3. Start backbone.py coupled to both macro-service and mind-service
    const backboneProc = spawnTracked(
      'backbone',
      'python3',
      [
        'research/nationsim/backbone.py',
        '--profile', 'rtx5080-dev',
        '--backend', 'numpy',
        '--synthetic', '4x4',
        '--agents', '4000',
        '--host', '127.0.0.1',
        '--port', String(backbonePort),
        '--token', token,
        '--minds', mindUrl,
        '--macro', macroUrl,
        '--anchors', tmpAnchorsPath,
        '--macro-every', '1',
        '--social-every', '1',
        '--audit-every', '2',
        '--calibrate-every', '2',
        '--panel-every', '2',
        '--state-dir', stateDir,
        '--checkpoint-every', '60',
        '--stop-on-stdin-close',
      ],
    );
    await waitForHttp(`${backboneUrl}/healthz`, 15000);

    // Wait briefly for initial _macro_sync_loop cycle to finish
    let macroReady = false;
    for (let i = 0; i < 30; i++) {
      const h = await reqJson(`${backboneUrl}/healthz`);
      if (h.data.macro_connected && h.data.audit_status) {
        macroReady = true;
        break;
      }
      await new Promise(r => setTimeout(r, 150));
    }
    assert.equal(macroReady, true, 'backbone should sync with macro-service and run initial audit');

    // 4. Verify token protection on new endpoints
    const unauthMacro = await reqJson(`${backboneUrl}/api/macro`);
    assert.equal(unauthMacro.status, 401);
    const unauthAudit = await reqJson(`${backboneUrl}/api/audit`);
    assert.equal(unauthAudit.status, 401);
    const unauthCal = await reqJson(`${backboneUrl}/api/calibration`);
    assert.equal(unauthCal.status, 401);
    const unauthCalReload = await reqJson(`${backboneUrl}/api/calibration/reload`, { method: 'POST', body: '{}' });
    assert.equal(unauthCalReload.status, 401);
    const unauthPanel = await reqJson(`${backboneUrl}/api/panel`);
    assert.equal(unauthPanel.status, 401);
    const unauthBh = await reqJson(`${backboneUrl}/api/behavioral-history`);
    assert.equal(unauthBh.status, 401);
    const unauthPersonas = await reqJson(`${backboneUrl}/api/personas/stats`);
    assert.equal(unauthPersonas.status, 401);
    const unauthPersonaSample = await reqJson(`${backboneUrl}/api/personas/sample`);
    assert.equal(unauthPersonaSample.status, 401);
    const unauthDs = await reqJson(`${backboneUrl}/api/decision-studio`, { method: 'POST', body: '{}' });
    assert.equal(unauthDs.status, 401);
    const unauthPpi = await reqJson(`${backboneUrl}/api/ppi-calibrate`, { method: 'POST', body: '{}' });
    assert.equal(unauthPpi.status, 401);
    const unauthTa = await reqJson(`${backboneUrl}/api/twin-audit`);
    assert.equal(unauthTa.status, 401);
    const unauthPaper = await reqJson(`${backboneUrl}/api/paper-protocol`);
    assert.equal(unauthPaper.status, 401);
    const unauthPaperPost = await reqJson(`${backboneUrl}/api/paper-experiments`, { method: 'POST', body: '{}' });
    assert.equal(unauthPaperPost.status, 401);

    // 5. Verify GET /api/macro, /api/news, /api/audit, /api/world, /api/context, /api/stats
    const macroRes = await reqJson(`${backboneUrl}/api/macro`, { headers: authHeaders });
    assert.equal(macroRes.status, 200);
    assert.equal(macroRes.data.ok, true);
    assert.equal(macroRes.data.estimated, true);
    assert.equal(macroRes.data.state.city.guCount, 25);
    assert.equal(macroRes.data.state.nation.sidoCount, 17);
    assert.equal(macroRes.data.state.nation.sigunguCount, 228);
    assert.ok(macroRes.data.status.briefs_pushed >= 1, 'worldBrief should be pushed to mind-service');
    assert.ok(macroRes.data.status.social_ticks >= 1, 'social tick should run on mind-service');

    // 5b. Verify Simile citizen grounding & KOSIS-weighted citizen panel survey + behavioral games
    const groundRes = await reqJson(`${backboneUrl}/api/grounding?id=m0`, { headers: authHeaders });
    assert.equal(groundRes.status, 200);
    assert.equal(groundRes.data.estimated, true);
    assert.ok(Array.isArray(groundRes.data.transcript) && groundRes.data.transcript.length >= 9);
    assert.ok(groundRes.data.expertReflections?.psychologist);
    assert.ok(groundRes.data.expertReflections?.economist);
    assert.ok(groundRes.data.expertReflections?.sociologist);

    const panelPost = await reqJson(`${backboneUrl}/api/panel`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ maxSample: 50 }),
    });
    assert.equal(panelPost.status, 200);
    assert.equal(panelPost.data.ok, true);
    assert.equal(panelPost.data.weighting, 'kosis_age_poststrat');
    assert.ok(panelPost.data.sampleCount >= 6);
    assert.ok(Number.isFinite(panelPost.data.diversity?.sdRatioVsRef));
    assert.ok(Number.isFinite(panelPost.data.behavioralGames?.dictatorShareMean));

    const panelGet = await reqJson(`${backboneUrl}/api/panel`, { headers: authHeaders });
    assert.equal(panelGet.status, 200);
    assert.ok(panelGet.data.sampleCount >= 6);

    // 5c. Verify periodic + on-demand Korean-statistics calibration cycle
    const calRun = await reqJson(`${backboneUrl}/api/calibration/run`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ force: false }),
    });
    assert.equal(calRun.status, 200);
    assert.equal(calRun.data.ok, true);
    assert.equal(calRun.data.estimated, true);
    assert.ok(calRun.data.ledger?.cycles >= 1);
    assert.equal(calRun.data.ledger?.anchors_measured?.measured, true);

    const calGet = await reqJson(`${backboneUrl}/api/calibration`, { headers: authHeaders });
    assert.equal(calGet.status, 200);
    assert.equal(calGet.data.ok, true);
    assert.ok(calGet.data.cycles >= 1);

    // 5d. Verify live anchor hot-reload across backbone calibrator, auditor, and macro-service
    const updatedAnchors = JSON.parse(fs.readFileSync(tmpAnchorsPath, 'utf8'));
    updatedAnchors.updatedAt = '2026-12-23';
    updatedAnchors.economy.cpiYoYPct = 2.9;
    updatedAnchors.psycheAndSocial.lonelinessRate = 0.222;
    const tmpWrite = `${tmpAnchorsPath}.e2e.tmp`;
    fs.writeFileSync(tmpWrite, JSON.stringify(updatedAnchors, null, 2), 'utf8');
    fs.renameSync(tmpWrite, tmpAnchorsPath);

    const reloadRes = await reqJson(`${backboneUrl}/api/calibration/reload`, {
      method: 'POST',
      headers: authHeaders,
      body: '{}',
    });
    assert.equal(reloadRes.status, 200);
    assert.equal(reloadRes.data.ok, true);
    assert.equal(reloadRes.data.reloaded, true);
    assert.equal(reloadRes.data.degraded, false);
    assert.equal(reloadRes.data.macro?.ok, true);

    const calAfterReload = await reqJson(`${backboneUrl}/api/calibration`, { headers: authHeaders });
    assert.equal(calAfterReload.status, 200);
    assert.equal(calAfterReload.data.anchors_measured.cpi_yoy_pct, 2.9);
    assert.equal(calAfterReload.data.anchors_measured.lonely_rate, 0.222);

    const macroCalAfterReload = await reqJson(`${macroUrl}/calibration`, { headers: authHeaders });
    assert.equal(macroCalAfterReload.status, 200);
    assert.equal(macroCalAfterReload.data.anchorsReloadCount, 1);
    assert.equal(macroCalAfterReload.data.anchors.economy.cpiYoYPct, 2.9);
    assert.equal(macroCalAfterReload.data.anchors.psycheAndSocial.lonelinessRate, 0.222);
    assert.equal(macroCalAfterReload.data.anchors.updatedAt, '2026-12-23');

    const worldRes = await reqJson(`${backboneUrl}/api/world`, { headers: authHeaders });
    assert.equal(worldRes.status, 200);
    assert.equal(worldRes.data.macro_connected, true);
    assert.ok(worldRes.data.macro_summary?.seoul, 'world snapshot should include compact macro_summary');
    assert.ok(worldRes.data.audit_summary?.status, 'world snapshot should include audit_summary');
    assert.ok(worldRes.data.sentiment?.sampleCount >= 6, 'world snapshot should include citizen sentiment');
    assert.ok(worldRes.data.panel_summary?.sampleCount >= 6, 'world snapshot should include panel_summary');

    const auditRes = await reqJson(`${backboneUrl}/api/audit?refresh=1`, { headers: authHeaders });
    assert.equal(auditRes.status, 200);
    assert.equal(auditRes.data.ok, true);
    assert.equal(auditRes.data.estimated, true);
    assert.ok(['ok', 'drift', 'alert'].includes(auditRes.data.status));
    assert.ok(Array.isArray(auditRes.data.checks) && auditRes.data.checks.length >= 6);
    assert.ok(
      auditRes.data.checks.some(c => c.domain === 'panel_diversity'),
      'audit report should include panel_diversity checks once panel survey has run',
    );
    const cpiCheck = auditRes.data.checks.find(c => c.id === 'macro_cpi_yoy');
    assert.ok(cpiCheck, 'audit report should include macro_cpi_yoy check');
    assert.equal(cpiCheck.measured.reference_pct, 2.9);
    const lonelyCheck = auditRes.data.checks.find(c => c.id === 'sentiment_loneliness_rate');
    assert.ok(lonelyCheck, 'audit report should include sentiment_loneliness_rate check');
    assert.equal(lonelyCheck.measured.reference_rate, 0.222);
    assert.ok(
      auditRes.data.checks.some(c => c.id === 'social_daily_contacts_total'),
      'audit report should include social_daily_contacts_total check',
    );
    assert.ok(
      auditRes.data.checks.some(c => c.id === 'social_contacts_5layer_balance'),
      'audit report should include social_contacts_5layer_balance check',
    );
    assert.ok(
      auditRes.data.checks.some(c => c.id === 'macro_demography_seoul_tfr'),
      'audit report should include macro_demography_seoul_tfr check',
    );
    assert.ok(
      auditRes.data.checks.some(c => c.id === 'macro_demography_extinction_risk'),
      'audit report should include macro_demography_extinction_risk check',
    );
    assert.ok(
      auditRes.data.checks.some(c => c.domain === 'social_problems' && c.id === 'social_ems_survival'),
      'audit report should include social_ems_survival check',
    );
    assert.ok(
      auditRes.data.checks.some(c => c.domain === 'social_problems' && c.id === 'social_senior_isolation_reconciled'),
      'audit report should include social_senior_isolation_reconciled check',
    );
    assert.ok(
      auditRes.data.checks.some(c => c.domain === 'social_problems' && c.id === 'social_commute_mean_min'),
      'audit report should include social_commute_mean_min check',
    );
    assert.ok(
      auditRes.data.checks.some(c => c.domain === 'social_problems' && c.id === 'social_vulnerability_bounds'),
      'audit report should include social_vulnerability_bounds check',
    );

    // 6. Verify POST /api/policy closed-loop update
    const polRes = await reqJson(`${backboneUrl}/api/policy`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        seoul: { wfh: 0.25, fare: 0.9 },
        nation: { local: 0.12 },
        economy: { baseRate: 2.75 },
        autoStep: true,
        steps: 1,
      }),
    });
    assert.equal(polRes.status, 200);
    assert.equal(polRes.data.ok, true);
    assert.equal(polRes.data.brief_pushed, true);
    assert.equal(polRes.data.macro_state.policies.seoul.wfh, 0.25);
    assert.equal(polRes.data.macro_state.policies.economy.baseRate, 2.75);

    // 7. Verify POST /api/shock -> DaySchedule override + news + mind-service worldBrief
    const shockRes = await reqJson(`${backboneUrl}/api/shock`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        kind: 'weather',
        region: 'all',
        severity: 0.8,
        durationDays: 5,
        label: '집중호우 경보',
      }),
    });
    assert.equal(shockRes.status, 200);
    assert.equal(shockRes.data.ok, true);
    assert.equal(shockRes.data.brief_pushed, true);
    assert.ok(shockRes.data.schedule_applied >= 1, 'weather shock should apply DaySchedule override');

    const newsRes = await reqJson(`${backboneUrl}/api/news?limit=10`, { headers: authHeaders });
    assert.equal(newsRes.status, 200);
    assert.ok(newsRes.data.count >= 1);
    assert.ok(newsRes.data.items.some(item => String(item.headlineKo || '').includes('집중호우')));

    // Confirm mind-service received the rain weather worldBrief and mentions it in chat
    const chatRes = await reqJson(`${backboneUrl}/api/chat`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ id: 'm0', text: '오늘 밖은 어떤가요?' }),
    });
    assert.equal(chatRes.status, 200);
    assert.equal(chatRes.data.ok, true);
    assert.ok(chatRes.data.reply.includes('비'), `expected weather-aware reply, got: ${chatRes.data.reply}`);

    // 8. Verify /api/cognition (401, 200 aggregate, 200 per-citizen, 400 banned punct), /api/context, and /api/oracle
    const cogUnauth = await reqJson(`${backboneUrl}/api/cognition`);
    assert.equal(cogUnauth.status, 401, 'GET /api/cognition must require auth');

    const cogAgg = await reqJson(`${backboneUrl}/api/cognition`, { headers: authHeaders });
    assert.equal(cogAgg.status, 200);
    assert.equal(cogAgg.data.ok, true);
    assert.equal(cogAgg.data.estimated, true);
    assert.ok(cogAgg.data.sampleCount >= 6, 'GET /api/cognition aggregate should cover promoted minds');
    assert.ok(cogAgg.data.roleShares && typeof cogAgg.data.roleShares.neighbor_helper === 'number');
    assert.ok(cogAgg.data.norms && typeof cogAgg.data.norms.mutual_aid === 'number');
    assert.ok(cogAgg.data.replanCountTotal >= 1, 'weather shock should trigger dynamic replans');

    const cogOne = await reqJson(`${backboneUrl}/api/cognition?id=m0`, { headers: authHeaders });
    assert.equal(cogOne.status, 200);
    assert.equal(cogOne.data.ok, true);
    assert.equal(cogOne.data.id, 'm0');
    assert.ok(typeof cogOne.data.role === 'string' && cogOne.data.role.length > 0);
    assert.ok(typeof cogOne.data.activeGoal === 'string' && cogOne.data.activeGoal.length > 0);
    assert.ok(Array.isArray(cogOne.data.plan) && cogOne.data.plan.length > 0);

    const cogBad = await reqJson(`${backboneUrl}/api/cognition?id=` + encodeURIComponent('bad\u2014id'), {
      headers: authHeaders,
    });
    assert.equal(cogBad.status, 400, 'banned punctuation id on /api/cognition must return 400');

    const ctxRes = await reqJson(`${backboneUrl}/api/context`, { headers: authHeaders });
    assert.equal(ctxRes.status, 200);
    assert.ok(ctxRes.data.macro?.summary);
    assert.ok(ctxRes.data.audit?.status);
    assert.ok(ctxRes.data.panel?.sampleCount >= 6);
    assert.ok(ctxRes.data.cognition?.sampleCount >= 6, '/api/context should expose cognition summary');
    assert.ok(ctxRes.data.calibration?.cycles >= 1);
    assert.ok(Array.isArray(ctxRes.data.news) && ctxRes.data.news.length >= 1);

    const oracleRes = await reqJson(`${backboneUrl}/api/oracle`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ prompt: '현재 도시와 국가 시뮬레이션 상태를 진단해 주세요', scope: 'nation' }),
    });
    assert.equal(oracleRes.status, 200);
    assert.equal(oracleRes.data.ok, true);
    assert.ok(oracleRes.data.reply.includes('거시 지표'), 'local oracle should cite live macro metrics');
    assert.ok(oracleRes.data.reply.includes('소멸위험 [모형 추정]'), 'local oracle should cite live [모형 추정] demography and extinction risk');
    assert.ok(oracleRes.data.reply.includes('5개 층위 일일 접촉 [모형 추정]'), 'local oracle should cite live [모형 추정] 5-layer daily contacts');
    assert.ok(oracleRes.data.reply.includes('현실 격차 감사'), 'local oracle should cite RealityAuditor');
    assert.ok(oracleRes.data.reply.includes('KOSIS 가중 시민 패널'), 'local oracle should cite Simile panel summary');
    assert.ok(oracleRes.data.reply.includes('시민 인지 및 역할, 동적 재계획 [모형 추정'), 'local oracle should cite PIANO citizen cognition');
    assert.ok(!/[\u2013\u2014\u00B7]/.test(oracleRes.data.reply), 'oracle reply must not contain banned punctuation');

    // 9. Verify Wave 2 & Wave 3: /api/macro demography, POST /api/experiment (401, 400, 200 + live /api/macro untouched) and GET /api/reflections
    const macroBeforeExp = await reqJson(`${backboneUrl}/api/macro`, { headers: authHeaders });
    assert.equal(macroBeforeExp.status, 200);
    assert.equal(macroBeforeExp.data.state.demography?.extinctionRisk?.units, 228, '/api/macro must expose live 228-sigungu demography extinctionRisk');
    assert.equal(macroBeforeExp.data.state.demography?.estimated, true);
    const liveWeekBeforeExp = macroBeforeExp.data.state.week;
    const liveWfhBeforeExp = macroBeforeExp.data.state.policies.seoul.wfh;

    const expUnauth = await reqJson(`${backboneUrl}/api/experiment`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ weeks: 4 }),
    });
    assert.equal(expUnauth.status, 401);

    const expBad = await reqJson(`${backboneUrl}/api/experiment`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ weeks: 999 }),
    });
    assert.equal(expBad.status, 400);
    assert.equal(expBad.data.ok, false);

    const expOk = await reqJson(`${backboneUrl}/api/experiment`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        name: 'E2E WFH Counterfactual',
        weeks: 6,
        treatment: { policy: { seoul: { wfh: 0.4 } } },
      }),
    });
    assert.equal(expOk.status, 200);
    assert.equal(expOk.data.ok, true);
    assert.equal(expOk.data.available, true);
    assert.equal(expOk.data.liveMutated, false);
    assert.equal(expOk.data.estimated, true);
    assert.equal(expOk.data.seoulGuAte.length, 25);
    assert.equal(expOk.data.sidoAte.length, 17);
    assert.ok(expOk.data.ate.seoul.commuteMin < 0, 'WFH counterfactual should reduce commute time');
    assert.ok(!/[\u2013\u2014\u00B7]/.test(JSON.stringify(expOk.data)), 'experiment JSON must have zero banned punctuation');

    // Confirm live macro state was NOT mutated by counterfactual experiment
    const macroAfterExp = await reqJson(`${backboneUrl}/api/macro`, { headers: authHeaders });
    assert.equal(macroAfterExp.status, 200);
    assert.equal(macroAfterExp.data.state.week, liveWeekBeforeExp);
    assert.equal(macroAfterExp.data.state.policies.seoul.wfh, liveWfhBeforeExp);

    // 9b. Verify Round 11 Wave 2: GET /api/social-problems, POST /api/policy/advise (401/400/200), and Oracle Pareto enrichment
    const spUnauth = await reqJson(`${backboneUrl}/api/social-problems`);
    assert.equal(spUnauth.status, 401);
    const spGet = await reqJson(`${backboneUrl}/api/social-problems`, { headers: authHeaders });
    assert.equal(spGet.status, 200);
    assert.equal(spGet.data.ok, true);
    assert.equal(spGet.data.guCount, 25);
    assert.equal(spGet.data.estimated, true);
    assert.equal(spGet.data.domains.lonely.measuredSurveyIsolation60Plus, 0.407);
    assert.equal(spGet.data.domains.kids.incompleteOpenMapData, true);
    assert.ok(!/[\u2013\u2014\u00B7]/.test(JSON.stringify(spGet.data)), 'social-problems JSON must have zero banned punctuation');

    const paUnauth = await reqJson(`${backboneUrl}/api/policy/advise`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ objective: 'balanced', weeks: 4 }),
    });
    assert.equal(paUnauth.status, 401);

    const paBad = await reqJson(`${backboneUrl}/api/policy/advise`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        weeks: 4,
        customCandidates: [{ id: 'bad', policy: { seoul: { share: { welfare: 0.3 } } } }],
      }),
    });
    assert.equal(paBad.status, 400);
    assert.equal(paBad.data.ok, false);

    const paOk = await reqJson(`${backboneUrl}/api/policy/advise`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ objective: 'fertility', weeks: 6, maxCandidates: 5 }),
    });
    assert.equal(paOk.status, 200);
    assert.equal(paOk.data.ok, true);
    assert.equal(paOk.data.liveMutated, false);
    assert.equal(paOk.data.estimated, true);
    assert.ok(Array.isArray(paOk.data.paretoFrontier) && paOk.data.paretoFrontier.length >= 1);
    assert.equal(paOk.data.recommended.id, paOk.data.paretoFrontier[0].id);
    assert.ok(!/[\u2013\u2014\u00B7]/.test(JSON.stringify(paOk.data)), 'policy advise JSON must have zero banned punctuation');

    const macroAfterAdv = await reqJson(`${backboneUrl}/api/macro`, { headers: authHeaders });
    assert.equal(macroAfterAdv.data.state.week, liveWeekBeforeExp, 'policy advise must not mutate live week');
    assert.equal(macroAfterAdv.data.state.policies.seoul.wfh, liveWfhBeforeExp, 'policy advise must not mutate live policy');

    const oraclePolicy = await reqJson(`${backboneUrl}/api/oracle`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ prompt: '독거노인 고립과 출산율 문제를 완화할 정책 대안을 비교해 주세요', scope: 'city' }),
    });
    assert.equal(oraclePolicy.status, 200);
    assert.equal(oraclePolicy.data.ok, true);
    assert.ok(oraclePolicy.data.reply.includes('[모형 추정 / 반사실 정책 비교]'), 'policy oracle reply must include Pareto comparison block');
    assert.ok(oraclePolicy.data.reply.includes('서울 7대 사회문제 [모형 추정]'), 'policy oracle reply must include 7-domain social problems summary');
    assert.ok(oraclePolicy.data.policy_advice?.recommended?.id, 'policy oracle reply must include structured policy_advice summary');
    assert.ok(!/[\u2013\u2014\u00B7]/.test(oraclePolicy.data.reply), 'policy oracle reply must have zero banned punctuation');

    // 9c. Verify Round 12 Wave 1: GET /api/epidemiology (401/200), audit epidemiology checks, influenza_surge shock, and flu Oracle enrichment
    const epiUnauth = await reqJson(`${backboneUrl}/api/epidemiology`);
    assert.equal(epiUnauth.status, 401);
    const epiGet = await reqJson(`${backboneUrl}/api/epidemiology`, { headers: authHeaders });
    assert.equal(epiGet.status, 200);
    assert.equal(epiGet.data.ok, true);
    assert.equal(epiGet.data.schema, 'koop-epidemiology-live-v1');
    assert.equal(epiGet.data.guCount, 25);
    assert.equal(epiGet.data.sidoCount, 17);
    assert.equal(epiGet.data.estimated, true);
    assert.equal(epiGet.data.seoul.epidemicThresholdPer1000, 8.6);
    assert.equal(epiGet.data.seoul.epidemicThresholdMeasured, true);
    assert.equal(epiGet.data.measuredBaseline.contactSurvey2025.dailyContactsMean, 4.81);
    assert.equal(epiGet.data.measuredBaseline.contactSurvey2025.measured, true);
    assert.equal(epiGet.data.measuredBaseline.contactSurvey2025.layerTargetsMeasured, false);
    assert.ok(!/[\u2013\u2014\u00B7]/.test(JSON.stringify(epiGet.data)), 'epidemiology JSON must have zero banned punctuation');

    const auditEpi = await reqJson(`${backboneUrl}/api/audit?refresh=1`, { headers: authHeaders });
    assert.equal(auditEpi.status, 200);
    const epiChecks = (auditEpi.data.checks || []).filter(c => c.domain === 'epidemiology');
    assert.equal(epiChecks.length, 4, `expected 4 epidemiology audit checks, got ${epiChecks.length}`);

    const fluShockBad = await reqJson(`${backboneUrl}/api/shock`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ kind: 'bogus_epidemic', severity: 0.5 }),
    });
    assert.equal(fluShockBad.status, 400);
    assert.equal(fluShockBad.data.error, 'bad_request');

    const fluShockOk = await reqJson(`${backboneUrl}/api/shock`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ kind: 'influenza_surge', region: '서울', severity: 0.65, durationDays: 14 }),
    });
    assert.equal(fluShockOk.status, 200);
    assert.equal(fluShockOk.data.ok, true);

    const oracleFlu = await reqJson(`${backboneUrl}/api/oracle`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ prompt: '서울 독감 유행과 응급실 병상 과밀 대응 방안을 분석해 주세요', scope: 'city' }),
    });
    assert.equal(oracleFlu.status, 200);
    assert.equal(oracleFlu.data.ok, true);
    assert.ok(oracleFlu.data.reply.includes('공중보건, 역학 [모형 추정]'), 'flu oracle reply must include epidemiology summary');
    assert.ok(oracleFlu.data.reply.includes('[모형 추정 / 반사실 정책 비교]'), 'flu oracle reply must include Pareto comparison');
    assert.equal(oracleFlu.data.policy_advice?.objective, 'social_resilience');
    assert.ok(!/[\u2013\u2014\u00B7]/.test(oracleFlu.data.reply), 'flu oracle reply must have zero banned punctuation');

    // 9d. Wave 2 Climate, UHI, PM2.5 & National Power-Grid closed loop
    const ceUnauth = await reqJson(`${backboneUrl}/api/climate-energy`);
    assert.equal(ceUnauth.status, 401);

    const ceGet = await reqJson(`${backboneUrl}/api/climate-energy`, { headers: authHeaders });
    assert.equal(ceGet.status, 200);
    assert.equal(ceGet.data.ok, true);
    assert.equal(ceGet.data.schema, 'koop-climate-energy-live-v1');
    assert.equal(ceGet.data.guCount, 25);
    assert.equal(ceGet.data.sidoCount, 17);
    assert.equal(ceGet.data.estimated, true);
    assert.equal(ceGet.data.measuredBaseline?.airKoreaPm25?.measured, true);
    assert.equal(ceGet.data.measuredBaseline?.kpxGrid?.measured, true);
    assert.equal(ceGet.data.measuredBaseline?.uhiSpatialProxy?.measured, false);
    assert.ok(!/[\u2013\u2014\u00B7]/.test(JSON.stringify(ceGet.data)), 'GET /api/climate-energy must have zero banned punctuation');

    const auditCe = await reqJson(`${backboneUrl}/api/audit?refresh=1`, { headers: authHeaders });
    assert.equal(auditCe.status, 200);
    const ceChecks = (auditCe.data.checks || []).filter(c => c.domain === 'climate_energy');
    assert.equal(ceChecks.length, 4, `expected 4 climate_energy audit checks, got ${ceChecks.length}`);

    // Clear prior weather (rain) shock so weather.rain does not shadow weather_dust in PIANO cognitive-controller
    const clearRain = await reqJson(`${backboneUrl}/api/shock`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ action: 'clear', kind: 'weather' }),
    });
    assert.equal(clearRain.status, 200);

    const dustShockOk = await reqJson(`${backboneUrl}/api/shock`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ kind: 'fine_dust', region: '서울', severity: 0.85, durationDays: 14 }),
    });
    assert.equal(dustShockOk.status, 200);
    assert.equal(dustShockOk.data.ok, true);

    // Advance one week on macro-service so climateEnergy PM2.5 reflects fine_dust, then sync backbone
    const macroTickDust = await reqJson(`${macroUrl}/tick`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ weeks: 1 }),
    });
    assert.equal(macroTickDust.status, 200);
    const ceAfterDust = await reqJson(`${macroUrl}/climate-energy`, { headers: authHeaders });
    assert.equal(ceAfterDust.status, 200);
    assert.ok(ceAfterDust.data.seoul.pm25UgM3 > 35.0, `fine_dust must lift Seoul PM2.5 > 35, got ${ceAfterDust.data.seoul.pm25UgM3}`);
    assert.ok(ceAfterDust.data.seoul.outdoorActivityModifier < 0.95, 'fine_dust must lower outdoorActivityModifier');

    // Verify PIANO weather_dust dynamic replanning propagated to mind-service
    const cogAggDust = await reqJson(`${backboneUrl}/api/cognition`, { headers: authHeaders });
    assert.equal(cogAggDust.status, 200);
    assert.ok(cogAggDust.data.replanCountTotal >= 1, 'PIANO dynamic replan count should increment under fine_dust');
    const cogDust = await reqJson(`${backboneUrl}/api/cognition?id=m0`, { headers: authHeaders });
    assert.equal(cogDust.status, 200);
    assert.equal(cogDust.data.recentReplanReason, 'weather_dust', `m0 recentReplanReason must become weather_dust, got ${cogDust.data.recentReplanReason}`);

    const coldShockOk = await reqJson(`${backboneUrl}/api/shock`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ kind: 'cold_wave', region: 'all', severity: 0.75, durationDays: 14 }),
    });
    assert.equal(coldShockOk.status, 200);
    assert.equal(coldShockOk.data.ok, true);

    const paCe = await reqJson(`${backboneUrl}/api/policy/advise`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ objective: 'climate_energy', weeks: 6, maxCandidates: 5 }),
    });
    assert.equal(paCe.status, 200);
    assert.equal(paCe.data.ok, true);
    assert.equal(paCe.data.objective, 'climate_energy');
    assert.equal(paCe.data.liveMutated, false);
    assert.equal(paCe.data.estimated, true);
    assert.ok(Array.isArray(paCe.data.paretoFrontier) && paCe.data.paretoFrontier.length >= 1);
    assert.ok(!/[\u2013\u2014\u00B7]/.test(JSON.stringify(paCe.data)), 'policy advise climate_energy must have zero banned punctuation');

    const oracleCe = await reqJson(`${backboneUrl}/api/oracle`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ prompt: '서울 도시 열섬과 초미세먼지, 여름철 전력예비율 대응 정책을 분석해 주세요', scope: 'city' }),
    });
    assert.equal(oracleCe.status, 200);
    assert.equal(oracleCe.data.ok, true);
    assert.ok(oracleCe.data.reply.includes('기후, 대기질, 전력망 [모형 추정]'), 'climate oracle reply must include climate/grid summary');
    assert.ok(oracleCe.data.reply.includes('[모형 추정 / 반사실 정책 비교]'), 'climate oracle reply must include Pareto comparison');
    assert.equal(oracleCe.data.policy_advice?.objective, 'climate_energy');
    assert.ok(!/[\u2013\u2014\u00B7]/.test(oracleCe.data.reply), 'climate oracle reply must have zero banned punctuation');

    // 9e. Wave 3 housing-credit & transit-logistics live HTTP, audit, port_disruption shock, rate-hike experiment & Oracle
    const unauthHc = await reqJson(`${backboneUrl}/api/housing-credit`);
    assert.equal(unauthHc.status, 401);
    const unauthTl = await reqJson(`${backboneUrl}/api/transit-logistics`);
    assert.equal(unauthTl.status, 401);

    const hcGet = await reqJson(`${backboneUrl}/api/housing-credit`, { headers: authHeaders });
    assert.equal(hcGet.status, 200);
    assert.equal(hcGet.data.ok, true);
    assert.equal(hcGet.data.schema, 'koop-housing-credit-live-v1');
    assert.equal(hcGet.data.guCount, 25);
    assert.equal(hcGet.data.sidoCount, 17);
    assert.equal(hcGet.data.estimated, true);
    assert.equal(hcGet.data.measuredBaseline?.tenure2025?.measured, true);
    assert.equal(hcGet.data.measuredBaseline?.modelParameters?.measured, false);
    assert.ok(!/[\u2013\u2014\u00B7]/.test(JSON.stringify(hcGet.data)), 'housing-credit must have zero banned punctuation');

    const tlGet = await reqJson(`${backboneUrl}/api/transit-logistics`, { headers: authHeaders });
    assert.equal(tlGet.status, 200);
    assert.equal(tlGet.data.ok, true);
    assert.equal(tlGet.data.schema, 'koop-transit-logistics-live-v1');
    assert.equal(tlGet.data.hubCount, 12);
    assert.equal(tlGet.data.estimated, true);
    assert.equal(tlGet.data.dataSources?.seoulMetroLoaded, true);
    assert.equal(tlGet.data.dataSources?.portFreightLoaded, true);
    assert.equal(tlGet.data.dataSources?.regionalRailLoaded, true);
    assert.equal(tlGet.data.measuredBaseline?.seoulMetroTaps?.measured, true);
    assert.equal(tlGet.data.measuredBaseline?.busanPortFootprints?.measured, false);
    assert.ok(!/[\u2013\u2014\u00B7]/.test(JSON.stringify(tlGet.data)), 'transit-logistics must have zero banned punctuation');

    const auditW3 = await reqJson(`${backboneUrl}/api/audit?refresh=1`, { headers: authHeaders });
    assert.equal(auditW3.status, 200);
    const hcChecks = (auditW3.data.checks || []).filter(c => c.domain === 'housing_credit');
    const tlChecks = (auditW3.data.checks || []).filter(c => c.domain === 'transit_logistics');
    assert.equal(hcChecks.length, 4, `expected 4 housing_credit audit checks, got ${hcChecks.length}`);
    assert.equal(tlChecks.length, 4, `expected 4 transit_logistics audit checks, got ${tlChecks.length}`);

    const prePortTl = await reqJson(`${macroUrl}/transit-logistics`, { headers: authHeaders });
    assert.equal(prePortTl.status, 200);
    const portShock = await reqJson(`${backboneUrl}/api/shock`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ kind: 'port_disruption', region: 'all', severity: 0.8, durationDays: 14 }),
    });
    assert.equal(portShock.status, 200);
    const tickPort = await reqJson(`${macroUrl}/tick`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ weeks: 1 }),
    });
    assert.equal(tickPort.status, 200);
    const postPortTl = await reqJson(`${macroUrl}/transit-logistics`, { headers: authHeaders });
    assert.equal(postPortTl.status, 200);
    assert.ok(
      postPortTl.data.supplyChain.resilienceIndex < prePortTl.data.supplyChain.resilienceIndex,
      'port_disruption shock must lower supplyChain.resilienceIndex',
    );

    const rateExp = await reqJson(`${backboneUrl}/api/experiment`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        name: 'e2e-bok-rate-hike',
        weeks: 8,
        control: { policy: { economy: { autoRate: false, baseRate: 3.25 } } },
        treatment: { policy: { economy: { autoRate: false, baseRate: 4.75 } } },
      }),
    });
    assert.equal(rateExp.status, 200);
    assert.equal(rateExp.data.liveMutated, false);
    assert.ok(rateExp.data.ate.housingCredit.seoulJeonseIdx < 0, 'BOK +1.5pp hike must lower Seoul Jeonse');
    assert.ok(rateExp.data.ate.housingCredit.seoulWolseIdx > 0, 'BOK +1.5pp hike must raise Seoul Wolse');
    assert.ok(rateExp.data.ate.housingCredit.seoulDsrStressPct > 0, 'BOK +1.5pp hike must raise Seoul DSR stress');
    assert.ok(!/[\u2013\u2014\u00B7]/.test(JSON.stringify(rateExp.data)), 'rate experiment must have zero banned punctuation');

    const oracleHc = await reqJson(`${backboneUrl}/api/oracle`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ prompt: '서울 전월세 전환율과 가계 DSR 부담 완화 방안을 알려주세요', scope: 'city' }),
    });
    assert.equal(oracleHc.status, 200);
    assert.ok(oracleHc.data.reply.includes('주거, 가계부채 [모형 추정]'), 'oracle reply must include housingCredit summary');
    assert.ok(oracleHc.data.reply.includes('교통, 국가물류 [모형 추정]'), 'oracle reply must include transitLogistics summary');
    assert.ok(!/[\u2013\u2014\u00B7]/.test(oracleHc.data.reply), 'housing oracle reply must have zero banned punctuation');

    // Trigger reflection on mind-service and inspect via backbone GET /api/reflections?id=m0
    const reflPost = await reqJson(`${mindUrl}/reflect`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ id: 'm0', t: 20, force: true }),
    });
    assert.equal(reflPost.status, 200);
    assert.equal(reflPost.data.ok, true);

    const reflGet = await reqJson(`${backboneUrl}/api/reflections?id=m0`, { headers: authHeaders });
    assert.equal(reflGet.status, 200);
    assert.equal(reflGet.data.owner, 'm0');
    assert.equal(reflGet.data.estimated, true);
    assert.ok(reflGet.data.levels.l1Count >= 1, 'GET /api/reflections should return L1 reflections');

    // 9f. Verify live GET /api/behavioral-history (aggregate, per-citizen, and hostile 400 parity)
    const bhAgg = await reqJson(`${backboneUrl}/api/behavioral-history`, { headers: authHeaders });
    assert.equal(bhAgg.status, 200);
    assert.equal(bhAgg.data.ok, true);
    assert.equal(bhAgg.data.estimated, true);
    assert.ok(bhAgg.data.sampleCount >= 6, 'behavioral-history aggregate must cover seeded hot citizens');
    assert.ok(
      bhAgg.data.boundedRationality?.lambdaMean >= 1.4 && bhAgg.data.boundedRationality?.lambdaMean <= 3.2,
      'boundedRationality.lambdaMean must stay inside [1.4, 3.2]',
    );
    assert.ok(!/[\u2013\u2014\u00B7]/.test(JSON.stringify(bhAgg.data)), 'behavioral-history aggregate must have zero banned punctuation');

    const bhOne = await reqJson(`${backboneUrl}/api/behavioral-history?id=m0`, { headers: authHeaders });
    assert.equal(bhOne.status, 200);
    assert.equal(bhOne.data.ok, true);
    assert.equal(bhOne.data.id, 'm0');
    assert.equal(bhOne.data.estimated, true);
    assert.ok(Array.isArray(bhOne.data.history) && bhOne.data.history.length <= 24, 'history must be capped at 24');
    assert.ok(
      bhOne.data.boundedRationality?.lossAversionLambda >= 1.4 && bhOne.data.boundedRationality?.lossAversionLambda <= 3.2,
      'citizen lossAversionLambda must be in [1.4, 3.2]',
    );
    assert.ok(bhOne.data.boundedRationality?.presentBiasBeta >= 0.55 && bhOne.data.boundedRationality?.presentBiasBeta <= 0.98);
    assert.ok(bhOne.data.boundedRationality?.longRunDiscountDelta >= 0.88 && bhOne.data.boundedRationality?.longRunDiscountDelta <= 0.995);

    const bhEmpty = await reqJson(`${backboneUrl}/api/behavioral-history?id=`, { headers: authHeaders });
    assert.equal(bhEmpty.status, 400);
    assert.equal(bhEmpty.data.ok, false);
    const bhPunct = await reqJson(`${backboneUrl}/api/behavioral-history?id=bad%E2%80%94id`, { headers: authHeaders });
    assert.equal(bhPunct.status, 400);
    assert.equal(bhPunct.data.ok, false);
    const bhDup = await reqJson(`${backboneUrl}/api/behavioral-history?id=m0&id=m1`, { headers: authHeaders });
    assert.equal(bhDup.status, 400);
    assert.equal(bhDup.data.ok, false);

    // 9g. Verify Wave 2 & Round 14 live GET /api/personas/stats, GET /api/personas/sample, POST /api/decision-studio, POST /api/ppi-calibrate, and Oracle Decision Studio enrichment
    const personasRes = await reqJson(`${backboneUrl}/api/personas/stats`, { headers: authHeaders });
    assert.equal(personasRes.status, 200);
    assert.equal(personasRes.data.ok, true);
    assert.equal(personasRes.data.count, 360);
    assert.equal(personasRes.data.sidoCount, 17);
    assert.equal(personasRes.data.seoulGuCount, 25);
    assert.equal(personasRes.data.schemaVersion, 2);
    assert.ok(personasRes.data.diskBytes > 0 && personasRes.data.diskBytes <= 450000);
    assert.equal(personasRes.data.hasProseNarratives, true);
    assert.equal(personasRes.data.modules?.length, 7);

    const psDefault = await reqJson(`${backboneUrl}/api/personas/sample`, { headers: authHeaders });
    assert.equal(psDefault.status, 200);
    assert.equal(psDefault.data.ok, true);
    assert.equal(psDefault.data.available, true);
    assert.equal(psDefault.data.id, 'kr-p-001');
    assert.equal(psDefault.data.format, 'prose');
    assert.equal(psDefault.data.liveMutated, false);
    assert.ok(!/[\u2013\u2014\u00B7]/.test(JSON.stringify(psDefault.data)));

    const psNem = await reqJson(`${backboneUrl}/api/personas/sample?id=kr-p-002&format=nemotron`, { headers: authHeaders });
    assert.equal(psNem.status, 200);
    assert.equal(psNem.data.format, 'nemotron');
    assert.equal(psNem.data.persona?.uuid, 'kr-p-002');
    assert.ok(!/[\u2013\u2014\u00B7]/.test(JSON.stringify(psNem.data)));

    const psFull = await reqJson(`${backboneUrl}/api/personas/sample?id=kr-p-003&format=full`, { headers: authHeaders });
    assert.equal(psFull.status, 200);
    assert.equal(psFull.data.format, 'full');
    assert.equal(psFull.data.persona?.interview?.questions?.length, 10);
    assert.ok(!/[\u2013\u2014\u00B7]/.test(JSON.stringify(psFull.data)));

    const ps404 = await reqJson(`${backboneUrl}/api/personas/sample?id=kr-p-999`, { headers: authHeaders });
    assert.equal(ps404.status, 404);
    assert.equal(ps404.data.error, 'not_found');

    for (const badSampleQ of [
      '?format=bad',
      '?id=bad%E2%80%94id',
      '?id=__proto__',
      '?id=kr-p-001&extra=1',
      '?id=kr-p-001&id=kr-p-002',
    ]) {
      const psBad = await reqJson(`${backboneUrl}/api/personas/sample${badSampleQ}`, { headers: authHeaders });
      assert.equal(psBad.status, 400, `expected 400 for /api/personas/sample${badSampleQ}, got ${psBad.status}`);
      assert.equal(psBad.data.error, 'bad_request');
    }

    const dsRes = await reqJson(`${backboneUrl}/api/decision-studio`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        templateId: 'seoul_transit_climate_card',
        cohort: { sido: '서울' },
        waves: 4,
        seeds: [2026],
        maxCitizens: 45,
      }),
    });
    assert.equal(dsRes.status, 200);
    assert.equal(dsRes.data.ok, true);
    assert.equal(dsRes.data.liveMutated, false);
    assert.equal(dsRes.data.estimated, true);
    assert.ok(!/[\u2013\u2014\u00B7]/.test(JSON.stringify(dsRes.data)), 'decision-studio response must have zero banned punctuation');

    const dsBad = await reqJson(`${backboneUrl}/api/decision-studio`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ waves: 99 }),
    });
    assert.equal(dsBad.status, 400);
    assert.equal(dsBad.data.ok, false);

    const ppiRes = await reqJson(`${backboneUrl}/api/ppi-calibrate`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ benchmarkCellId: 'kmp_generative_ai_use', n: 40, N: 200 }),
    });
    assert.equal(ppiRes.status, 200);
    assert.equal(ppiRes.data.ok, true);
    assert.equal(ppiRes.data.temporalDrift?.shiftPp, 17.9);
    assert.equal(ppiRes.data.temporalDrift?.driftSeverity, 'high');
    assert.equal(ppiRes.data.temporalDrift?.temporalDriftWarning, true);

    const ppiBad = await reqJson(`${backboneUrl}/api/ppi-calibrate`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ alpha: 0.9 }),
    });
    assert.equal(ppiBad.status, 400);
    assert.equal(ppiBad.data.ok, false);

    const oracleDs = await reqJson(`${backboneUrl}/api/oracle`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ prompt: '외식 가격 인상 10% 소비자 반응과 프로모션 탄력성을 분석해 주세요', scope: 'city' }),
    });
    assert.equal(oracleDs.status, 200);
    assert.equal(oracleDs.data.ok, true);
    assert.ok(oracleDs.data.reply.includes('[모형 추정 / 의사결정 스튜디오]'), 'oracle reply must include Decision Studio enrichment block');
    assert.equal(oracleDs.data.decision_studio?.templateId, 'retail_dining_price_promo');
    assert.equal(oracleDs.data.decision_studio?.liveMutated, false);
    assert.ok(!/[\u2013\u2014\u00B7]/.test(oracleDs.data.reply), 'oracle Decision Studio reply must have zero banned punctuation');

    // 9h. Verify Wave 3 Twin Distortion Audit, RealityAuditor twin_distortion domain, and Paper Protocol E1..E4
    const twinAuditRes = await reqJson(`${backboneUrl}/api/twin-audit`, { headers: authHeaders });
    assert.equal(twinAuditRes.status, 200);
    assert.equal(twinAuditRes.data.ok, true);
    assert.equal(twinAuditRes.data.estimated, true);
    assert.equal(twinAuditRes.data.liveMutated, false);
    assert.ok(twinAuditRes.data.individuation?.sdRatio >= 0.75 && twinAuditRes.data.individuation?.sdRatio <= 1.20);
    assert.equal(twinAuditRes.data.antiStereotyping?.beatsDemographicBaseline, true);
    assert.ok(twinAuditRes.data.representationEquity?.pdpFlatnessScore <= 0.35);
    assert.ok(twinAuditRes.data.socialDesirabilitySkew?.absDesirabilityGap <= 0.25);
    assert.equal(twinAuditRes.data.boundedRationality?.verifiedEffectsCount, 3);
    assert.ok(twinAuditRes.data.psychometric?.meanCronbachAlpha >= 0.70);
    assert.ok(!/[\u2013\u2014\u00B7]/.test(JSON.stringify(twinAuditRes.data)));

    const auditAfterTwin = await reqJson(`${backboneUrl}/api/audit?refresh=1`, { headers: authHeaders });
    assert.equal(auditAfterTwin.status, 200);
    assert.ok(
      auditAfterTwin.data.checks.some(c => c.domain === 'twin_distortion'),
      'GET /api/audit?refresh=1 must include twin_distortion checks after /api/twin-audit',
    );

    const macroBeforePaper = await reqJson(`${backboneUrl}/api/macro`, { headers: authHeaders });
    const weekBeforePaper = macroBeforePaper.data.state.week;
    const wfhBeforePaper = macroBeforePaper.data.state.policies.seoul.wfh;

    const badPaperRes = await reqJson(`${macroUrl}/paper-experiments`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ weeks: 999 }),
    });
    assert.equal(badPaperRes.status, 400);
    assert.equal(badPaperRes.data.ok, false);

    const okPaperRes = await reqJson(`${macroUrl}/paper-experiments`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ experiments: ['E1_seoul_mobility_climate'], seeds: [2026], weeks: 4 }),
    });
    assert.equal(okPaperRes.status, 200);
    assert.equal(okPaperRes.data.ok, true);
    assert.equal(okPaperRes.data.liveMutated, false);
    assert.equal(okPaperRes.data.estimated, true);
    assert.ok(Array.isArray(okPaperRes.data.spilloverMatrix) && okPaperRes.data.spilloverMatrix.length >= 8);
    assert.ok(!/[\u2013\u2014\u00B7]/.test(JSON.stringify(okPaperRes.data)));

    const macroAfterPaper = await reqJson(`${backboneUrl}/api/macro`, { headers: authHeaders });
    assert.equal(macroAfterPaper.data.state.week, weekBeforePaper);
    assert.equal(macroAfterPaper.data.state.policies.seoul.wfh, wfhBeforePaper);

    const paperProtoRes = await reqJson(`${backboneUrl}/api/paper-protocol`, { headers: authHeaders });
    assert.equal(paperProtoRes.status, 200);
    assert.equal(paperProtoRes.data.ok, true);
    assert.equal(paperProtoRes.data.estimated, true);
    assert.equal(paperProtoRes.data.experiments?.length, 4);
    assert.ok(!/[\u2013\u2014\u00B7]/.test(JSON.stringify(paperProtoRes.data)));

    // 10. Verify WebSocket commands (macro, audit, news, calibration, policy, panel, experiment, social_problems, epidemiology, climate_energy, policy_advise)
    const wsReplies = await wsConnectAndExchange(backbonePort, token, [
      { macro: 1, rid: 101 },
      { audit: 1, rid: 102 },
      { news: 1, limit: 5, rid: 103 },
      { calibration: 1, rid: 104 },
      { policy: { seoul: { wfh: 0.15 } }, rid: 105 },
      { panel: { maxSample: 20 }, rid: 106 },
      { experiment: { weeks: 4, treatment: { policy: { seoul: { wfh: 0.35 } } } }, rid: 107 },
      { social_problems: 1, rid: 108 },
      { policy_advise: { objective: 'balanced', weeks: 4, maxCandidates: 4 }, rid: 109 },
      { epidemiology: 1, rid: 110 },
      { climate_energy: 1, rid: 111 },
      { housing_credit: 1, rid: 112 },
      { transit_logistics: 1, rid: 113 },
    ]);
    const byRid = new Map(wsReplies.map(r => [r.rid, r]));
    assert.equal(byRid.get(101)?.macro?.ok, true);
    assert.equal(byRid.get(102)?.audit?.ok, true);
    assert.equal(byRid.get(103)?.news?.ok, true);
    assert.equal(byRid.get(104)?.calibration?.ok, true);
    assert.equal(byRid.get(105)?.policy?.ok, true);
    assert.equal(byRid.get(106)?.panel?.ok, true);
    assert.equal(byRid.get(107)?.experiment?.ok, true);
    assert.equal(byRid.get(107)?.experiment?.seoulGuAte?.length, 25);
    assert.equal(byRid.get(108)?.social_problems?.ok, true);
    assert.equal(byRid.get(108)?.social_problems?.guCount, 25);
    assert.equal(byRid.get(109)?.policy_advise?.ok, true);
    assert.ok(byRid.get(109)?.policy_advise?.paretoFrontier?.length >= 1);
    assert.equal(byRid.get(110)?.epidemiology?.ok, true);
    assert.equal(byRid.get(110)?.epidemiology?.guCount, 25);
    assert.equal(byRid.get(110)?.epidemiology?.sidoCount, 17);
    assert.equal(byRid.get(111)?.climate_energy?.ok, true);
    assert.equal(byRid.get(111)?.climate_energy?.guCount, 25);
    assert.equal(byRid.get(111)?.climate_energy?.sidoCount, 17);
    assert.equal(byRid.get(112)?.housing_credit?.ok, true);
    assert.equal(byRid.get(112)?.housing_credit?.guCount, 25);
    assert.equal(byRid.get(112)?.housing_credit?.sidoCount, 17);
    assert.equal(byRid.get(113)?.transit_logistics?.ok, true);
    assert.equal(byRid.get(113)?.transit_logistics?.hubCount, 12);

    // 11. Graceful shutdown and atomic checkpoint verification
    await stopChildGracefully(backboneProc);
    await stopChildGracefully(mindProc);
    await stopChildGracefully(macroProc);

    const backboneCkpt = path.join(stateDir, 'backbone-state.json');
    const macroCkpt = path.join(stateDir, 'macro-state.json');
    assert.ok(fs.existsSync(backboneCkpt), 'backbone-state.json checkpoint should exist');
    assert.ok(fs.existsSync(macroCkpt), 'macro-state.json checkpoint should exist');
    assert.ok(fs.existsSync(mindStateFile), 'minds-cold.jsonl checkpoint should exist');

    const bJson = JSON.parse(fs.readFileSync(backboneCkpt, 'utf8'));
    const mJson = JSON.parse(fs.readFileSync(macroCkpt, 'utf8'));
    assert.ok(bJson.macro?.seoul, 'backbone checkpoint should record macro summary');
    assert.ok(bJson.audit?.status, 'backbone checkpoint should record audit summary');
    assert.equal(mJson.schema, 'koop-macro-checkpoint-v1');
    assert.ok(mJson.week >= 1);
    assert.ok(mJson.calibration?.cycles >= 1, 'macro checkpoint should persist calibration cycles');
    assert.equal(mJson.demographyState?.schema, 'koop-demography-live-v1', 'macro checkpoint should persist demographyState');
    assert.equal(mJson.socialProblemsState?.schema, 'koop-social-problems-live-v1', 'macro checkpoint should persist socialProblemsState');
    assert.equal(mJson.epidemiologyState?.schema, 'koop-epidemiology-live-v1', 'macro checkpoint should persist epidemiologyState');
    assert.equal(mJson.climateEnergyState?.schema, 'koop-climate-energy-live-v1', 'macro checkpoint should persist climateEnergyState');
    assert.equal(mJson.housingCreditState?.schema, 'koop-housing-credit-live-v1', 'macro checkpoint should persist housingCreditState');
    assert.equal(mJson.transitLogisticsState?.schema, 'koop-transit-logistics-live-v1', 'macro checkpoint should persist transitLogisticsState');

    const mindLines = fs.readFileSync(mindStateFile, 'utf8').trim().split('\n').filter(Boolean);
    assert.ok(mindLines.length >= 6, 'minds-cold.jsonl should persist promoted citizens');
    const parsedMinds = mindLines.map(l => JSON.parse(l));
    const [, sampleMindRec] = parsedMinds[0];
    assert.ok(sampleMindRec.cog && typeof sampleMindRec.cog.role === 'string', 'minds-cold.jsonl must persist compact cog');
    assert.equal(sampleMindRec.cog.dailyPlan, undefined, 'cold cog must not bloat JSONL with full dailyPlan');
    const anyBh = parsedMinds.find(([, rec]) => rec.bh && Array.isArray(rec.bh.e) && rec.bh.e.length >= 1);
    assert.ok(anyBh, 'minds-cold.jsonl must persist compact behavioral history bh');
    assert.ok(anyBh[1].bh.e.length <= 24, 'persisted bh ring buffer must stay <= 24');
    assert.ok(!/[\u2013\u2014\u00B7]/.test(JSON.stringify(anyBh[1].bh)), 'persisted bh must have zero banned punctuation');

    const ms = Date.now() - t0;
    console.log(`[PASS] background-sim-e2e: 3-service closed loop (macro + mind + Simile panel + KR calibration + backbone + auditor + WS + checkpoints) in ${ms} ms`);
  } catch (err) {
    console.error('[FAIL] background-sim-e2e:', err);
    if (stderrLogs.length) {
      console.error('Child stderr tail:\n' + stderrLogs.slice(-20).join('\n'));
    }
    process.exitCode = 1;
  } finally {
    for (const p of procs) {
      await stopChildGracefully(p, 2000);
    }
    try {
      fs.rmSync(stateDir, { recursive: true, force: true });
    } catch {}
  }
}

await main();
