#!/usr/bin/env node
// 에이전트 순찰: 에이전트가 시민처럼 눈높이로 걸어 다니며 세상을 직접 보고, 고칠 곳을 적어 두는 채널.
// 헤드리스 브라우저에 게임을 한 번 켜 두고(데몬), 명령마다 한 걸음씩 움직인 뒤 그 자리의 화면(JPEG)과 상태(JSON)를 돌려준다.
// 걷기는 게임의 실제 걷기(updateWalk, 충돌, 1.4 m/s)를 그대로 쓴다. 벽에 막히면 막혔다고 알려 주고, 그것도 살펴볼 거리다.
// 화면과 기록은 저장소 밖으로 나가지 않는 out/agent-walk/ (gitignore) 에 쌓인다.
//
// 사용 (게임 저장소에서 node <이 파일> <명령>, 게임에 npm script 가 있으면 npm run agent:walk -- <명령>):
//   start [--lat 37.5663 --lon 126.9779] [--heading 0] [--tod 0] [--dist] [--width 960 --height 540] [--gl hw|sw]
//   state                                지금 자리, 방향, 동네, 그리기 통계, 새 콘솔 에러
//   look [--heading 도 | --turn 도] [--pitch 도] [--fov 도] [--hud]   고개만 돌려 한 장
//   pano [--pitch 도]                    앞, 오른쪽, 뒤, 왼쪽 네 장
//   walk <m> [--heading 도 | --turn 도] [--run] [--every m] [--speed 4] [--norec]   보는 쪽으로 걷기. 걷는 동안 videos/ 에 webm 녹화
//   follow <m> [--side right|left] [--every m]   가까운 길의 길가를 따라 걷기 (시민처럼)
//   goto --lat .. --lon ..               순간이동 (편의)
//   tod <0..3>                           0 낮, 1 해질녘, 2 밤, 3 아침
//   report --sev high|mid|low --cat <분류> --title <한 줄> [--note <설명>] [--shot <이번 순찰에서 찍은 파일>]   본 것을 기록
//   findings                             기록 목록과 out/agent-walk/REPORT.md 다시 쓰기
//   show <id>                            기록 한 건을 조사, 수정 내용과 함께 보기
//   evidence <id> --file <json>          조사 결과 붙이기: { verdict: confirmed|rejected|unclear, confidence: high|medium|low, summary, real, cause, sources: [{ url, title, shows, license, accessed }], fix_hint, blocked?: 관리자가 정할 일 }
//   replay <id> [--as before|after]      기록의 시점으로 돌아가 한 장 (fixes/<id>-before.jpg, -after.jpg)
//   fix <id> [--pr 주소] [--branch 이름] [--summary 한 줄]   전후 화면이 둘 다 있으면 고침으로 닫기
//   replay <id> --as recheck             지금 commit 의 세상에서 같은 시점을 다시 찍기 (rechecks/<id>-<sha>.jpg), 본 뒤 seen 으로 판정
//   seen <id> --still | --gone [--note]  다시 본 결과: 아직 있다, 또는 다른 commit 으로 사라졌다
//   reopen <id> --note <이유>            닫힌 기록 다시 열기: 고친 것이 의심스럽거나(doubted), 사라졌던 것이 다시 보임
//   upstream [--mark]                    original repo main 의 새 commit, 바뀐 곳, 우리 PR 상태, 다시 볼 기록. --mark: 여기까지 확인함
//   site                                 기록과 영상을 out/agent-walk/site/ 한 장짜리 보고 페이지로 묶기 (아티팩트로 올리는 폴더)
//   eval '<js 식>'                        페이지에서 식 하나를 계산 (살펴보기용, 예: "__game.streamer.stats()")
//   stop
// 방향은 __game.shot 과 같다: 북쪽이 0, 시계 방향 도.
// 추정: 눈높이 1.6 m, 길가 걷기는 길 가운데에서 너비 절반 + 2.5 m 바깥(--off). 걷기는 화면보다 빨리 감아(기본 4배) 시간을 줄인다. 세상 전체가 같이 감기므로 물리는 같다.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { spawn, execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

// 게임 저장소는 이렇게 찾는다:
//   HOME: 기록(out/agent-walk)이 쌓이는 checkout. AGENT_WALK_HOME, 없으면 지금 폴더의 git 저장소 (수정용 worktree 에서도 기록은 원래 checkout 에 두려면 AGENT_WALK_HOME 을 준다).
//   ROOT: 켜서 걸어 다닐 세상. AGENT_WALK_ROOT(예: 수정 branch 의 git worktree), 없으면 HOME.
const HERE = path.dirname(fileURLToPath(import.meta.url));
const git = (args, cwd) => { try { return execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { return ''; } };
const HOME = path.resolve(process.env.AGENT_WALK_HOME || git(['rev-parse', '--show-toplevel'], process.cwd()) || process.cwd());
const ROOT = path.resolve(process.env.AGENT_WALK_ROOT || HOME);
const OUT = path.resolve(process.env.AGENT_WALK_OUT || path.join(HOME, 'out', 'agent-walk'));
// AGENT_WALK_SESSION: 이름이 다르면 같은 기록 폴더를 쓰는 patrol 을 여러 개 동시에 켤 수 있다 (예: 수정 agent 여럿이 각자 worktree 의 세상을 볼 때)
const SESSION = path.join(OUT, (process.env.AGENT_WALK_SESSION || 'session').replace(/[^\w-]/g, '') + '.json'), FINDINGS = path.join(OUT, 'findings.jsonl'), REPORT = path.join(OUT, 'REPORT.md');
const SEVS = ['high', 'mid', 'low'];
// 기록 번호의 머리글자. 여러 기계가 같은 fork 로 순찰하면 번호가 F001 부터 겹쳐 patrol-shots 에 올린 화면이 서로 덮어쓰인다.
// 기계마다 다르게 준다: AGENT_WALK_ID, 또는 그 checkout 에 한 번 `git config world-patrol.id M`. 없으면 F.
const ID_PREFIX = String(process.env.AGENT_WALK_ID || git(['config', '--get', 'world-patrol.id'], HOME) || 'F').toUpperCase();
export const nextId = (L, prefix = ID_PREFIX) => prefix + String(L.filter(f => new RegExp(`^${prefix}\\d+$`).test(f.id)).length + 1).padStart(3, '0');

function parse(argv) {
  const o = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith('--')) { o._.push(a); continue; }
    const [k, v] = a.slice(2).split('=');
    o[k] = v ?? (argv[i + 1] !== undefined && !/^--[a-z]/.test(argv[i + 1]) ? argv[++i] : true);
  }
  return o;
}
const num = (v, d) => (v === undefined || v === true || !Number.isFinite(+v) ? d : +v);
// 기록 한 건의 흐름: open(순찰이 봄) -> confirmed | rejected | needs-info(조사가 실제 자료로 판정) -> fixed(고친 뒤 같은 시점에서 다시 찍음).
// findings.jsonl 은 덧붙이기만 하고, 조사는 evidence/<id>.json, 수정은 fixes/<id>.json 에 따로 둔다. 상태는 그 둘에서 나온다.
const VERDICTS = { confirmed: 'confirmed', rejected: 'rejected', unclear: 'needs-info' };
const side = (dir, id) => { try { return JSON.parse(fs.readFileSync(path.join(OUT, dir, id + '.json'), 'utf8')); } catch { return null; } };
export const readFindings = () => (fs.existsSync(FINDINGS) ? fs.readFileSync(FINDINGS, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l)) : []).map(f => {
  const evidence = side('evidence', f.id), fix = side('fixes', f.id);
  const rechecks = side('rechecks', f.id) || [], gone = rechecks.at(-1)?.result === 'gone';
  // gone: 우리가 고치지 않았는데 다른 commit 으로 사라짐. 다시 보이면(still) 앞 상태로 돌아간다.
  // reopen: 닫힌 기록을 다시 연다. 고친 뒤의 reopen 은 그 수정이 의심스럽다는 뜻(doubted), 사라짐 뒤의 reopen 은 다시 보였다는 뜻.
  const reopen = side('reopen', f.id), after = t => reopen && (!t || reopen.at > t);
  // needs-decision: 오류는 확인됐지만 어느 쪽으로 고칠지 관리자가 정해야 함 (evidence.blocked 에 이유). fixer 는 손대지 않는다.
  const base = evidence ? (evidence.verdict === 'confirmed' && evidence.blocked ? 'needs-decision' : VERDICTS[evidence.verdict]) : 'open';
  // 고친 뒤의 상태는 PR 을 따른다: fixed(전후 화면은 있으나 PR 없음) -> pr-draft | pr(열림) -> pr-merged(끝) | pr-closed(merge 없이 닫힘, 다시 할 일).
  // PR 상태는 fix --pr 와 upstream 명령이 GitHub 에서 읽어 fixes/<id>.json 에 적어 둔다. doubted: 고친 뒤 다시 열림(수정이 의심스러움).
  const prStatus = !fix?.pr ? 'fixed' : fix.prState === 'MERGED' ? 'pr-merged' : fix.prState === 'CLOSED' ? 'pr-closed' : fix.prDraft ? 'pr-draft' : 'pr';
  return { ...f, evidence, fix, rechecks, reopen, doubted: !!(fix?.after && after(fix.at)), status: fix?.after ? prStatus : gone && !after(rechecks.at(-1).at) ? 'gone' : base };
});
// 세상의 판(版): 어느 commit 의 세상을 보고 적었는지. main 에 commit 이 계속 올라오므로 기록, 다시 보기, 영상마다 남긴다.
const sh = (args, cwd = ROOT) => { try { return execFileSync(args[0], args.slice(1), { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { return ''; } };
const worldRev = () => ({ sha: sh(['git', 'rev-parse', '--short=9', 'HEAD']) || null, branch: sh(['git', 'rev-parse', '--abbrev-ref', 'HEAD']) || null, dirty: !!sh(['git', 'status', '--porcelain', '--untracked-files=no']) });
const prState = url => { try { const j = JSON.parse(sh(['gh', 'pr', 'view', url, '--json', 'state,isDraft,mergeable,mergeStateStatus,reviewDecision'], HOME) || 'null'); return j && { prState: j.state, prDraft: !!j.isDraft, prMergeable: j.mergeable, prReview: j.reviewDecision || null, prAt: new Date().toISOString() }; } catch { return null; } };
// 조사 결과 검사: 근거 없는 판정을 받지 않는다. 출처마다 주소, 무엇을 확인했는지, 이용 조건이 있어야 한다.
function checkEvidence(e) {
  const bad = [];
  if (!VERDICTS[e.verdict]) bad.push('verdict 는 confirmed, rejected, unclear 중 하나');
  if (!e.summary || String(e.summary).length < 20) bad.push('summary: 무엇이 실제와 어떻게 다른지(또는 같은지) 한두 문장');
  if (!Array.isArray(e.sources)) bad.push('sources 배열');
  else {
    if (e.verdict !== 'unclear' && !e.sources.length) bad.push('confirmed, rejected 는 출처가 하나 이상');
    e.sources.forEach((x, i) => { for (const k of ['url', 'title', 'shows', 'license', 'accessed']) if (!x?.[k]) bad.push(`sources[${i}].${k}`); if (x?.url && !/^https?:\/\//.test(x.url)) bad.push(`sources[${i}].url 은 http 주소`); });
  }
  if (e.verdict === 'confirmed' && !e.fix_hint) bad.push('confirmed 는 fix_hint(어느 자료나 코드를 어떻게 고칠지)');
  if (e.verdict !== 'unclear' && !['high', 'medium', 'low'].includes(e.confidence)) bad.push('confidence 는 high(잰 값이나 자료가 직접 보여 줌), medium, low(오래되거나 간접적인 출처) 중 하나');
  if (e.verdict !== 'unclear' && !e.cause) bad.push('cause: 저장소 어디에서 생긴 일인지(파일 경로), 못 찾았으면 not found');
  if (/[\u2014\u2013\u00B7]/.test(JSON.stringify(e))) bad.push('U+2014, U+2013, U+00B7 문장부호는 쓰지 않습니다');
  return bad;
}

function writeReport() {
  const L = readFindings();
  const md = ['# 에이전트 순찰 기록', '', `모두 ${L.length}건. 같은 시점 다시 보기: 콘솔에서 \`__game.shot(lat, lon, heading, eye, pitch, fov, 0)\`, 끝나면 \`__game.endShot()\`.`, ''];
  for (const sev of SEVS) {
    const S = L.filter(f => f.sev === sev);
    if (!S.length) continue;
    md.push(`## ${sev} (${S.length})`, '');
    for (const f of S) {
      const p = f.pose;
      md.push(`### ${f.id} [${f.cat}] ${f.title}`, '', `- 상태: ${f.status}${f.evidence ? ` (조사: ${f.evidence.summary})` : ''}${f.fix?.pr ? `, PR ${f.fix.pr}` : ''}`, `- 곳: ${f.place || '?'} (${p.lat}, ${p.lon})`,
        `- 다시 보기: \`__game.shot(${p.lat}, ${p.lon}, ${p.heading}, ${p.eye}, ${p.pitch}, ${p.fov}, 0)\` (시간대 ${p.tod})`,
        ...(f.shot ? [`- 화면: ${path.relative(OUT, f.shot)}`] : []), ...(f.note ? ['', f.note] : []), '');
    }
  }
  fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(REPORT, md.join('\n'));
  return L;
}

// ---------------------------------------------------------------- 페이지 안에서 도는 쪽
// window.__walk: 시점(pose)을 들고 있다가 매 프레임 플레이어 자리에 사진 시점(__game.setView)을 맞춘다.
function pageInit(cfg) {
  const g = window.__game, st = g.st, P = st.pos, { sin, cos, atan2, hypot, PI, round } = Math;
  const rad = d => d * PI / 180, deg = r => ((r * 180 / PI) % 360 + 360) % 360;
  const W = window.__walk = { h: rad(cfg.heading), p: 0, eye: cfg.eye, fov: cfg.fov, ph: { x: P.x, z: P.z, h: 0, eye: cfg.eye, p: 0 }, on: false };
  const raf = () => new Promise(r => requestAnimationFrame(r));
  W.sync = () => {
    const ph = W.ph; ph.x = P.x; ph.z = P.z; ph.h = W.h; ph.p = W.p;
    ph.eye = P.y - g.heightAt(P.x, P.z) + W.eye; // 다리나 육교 위에서는 발밑이 지형보다 높다
    st.camYaw = -W.h;
    if (Math.abs(g.camera.fov - W.fov) > 1e-3) { g.camera.fov = W.fov; g.camera.updateProjectionMatrix(); }  };
  W.attach = () => { W.sync(); g.setView(W.ph); W.on = true; };
  (function loop() { if (W.on) W.sync(); requestAnimationFrame(loop); })();
  W.settle = async (ms = 6000) => {
    const idle = () => { const s = g.streamer.stats(), z = s.zeroHitch || {}; return !(s.inFlight + s.queued + s.commitQueueLen + (z.signQueue || 0) + (z.signFetching || 0)); };
    let ok = 0;
    for (const t0 = performance.now(); ok < 3 && performance.now() - t0 < ms;) {
      g.streamer.update(P, null, true, g.camera); g.streamer.flushCommits(0);
      ok = idle() ? ok + 1 : 0;
      await new Promise(r => setTimeout(r, 60));
    }
    for (let i = 0; i < 3; i++) await raf();
    return ok >= 3;
  };
  W.state = () => {
    const o = g.manifest.origin, r = g.streamer.nearestRoad(P.x, P.z, 80), ri = g.renderer.info.render;
    let road = null;
    if (r) road = { dist: +hypot(r.x - P.x, r.z - P.z).toFixed(1), bearing: round(deg(atan2(r.dx, -r.dz))), width: +(+r.w || 0).toFixed(1) };
    return {
      lat: +(o.lat - P.z / o.kz).toFixed(6), lon: +(o.lon + P.x / o.kx).toFixed(6), heading: round(deg(W.h)), pitch: round(W.p * 180 / PI), eye: W.eye, fov: W.fov,
      place: (g.place?.() || []).filter(Boolean).join(' '), mode: st.mode, onGround: !!st.onGround,
      ground: +g.heightAt(P.x, P.z).toFixed(1), feet: +P.y.toFixed(1), tod: g.env.tod, weather: g.weather?.mode || null,
      road, draw: { calls: ri.calls, triangles: ri.triangles }, heapMB: performance.memory ? round(performance.memory.usedJSHeapSize / 1048576) : null,
    };
  };
  W.look = ({ heading, turn, pitch, fov }) => {
    if (heading != null) W.h = rad(heading); if (turn != null) W.h += rad(turn);
    if (pitch != null) W.p = rad(Math.max(-80, Math.min(80, pitch))); if (fov != null) W.fov = fov;
    W.sync();
  };
  // 걷기: 이동 키를 누른 채 세상을 speed 배로 감는다. 1.5초(세상 시간) 동안 거의 못 나아가면 막힌 것으로 본다.
  W.walk = async ({ m, run, speed = 4, follow = null, off = 2.5 }) => {
    const v = run ? 5 : 1.4, limit = m / v * 2.5 + 4, step = speed / 60;
    let d = 0, t = 0, stall = 0, lx = P.x, lz = P.z, blocked = false, lost = false, detours = 0, side = 0, tries = 0, base = W.h, dAt = 0, mid = -1;
    g.keys.add('KeyW'); if (run) g.keys.add('ShiftLeft');
    try {
      while (d < m && t < limit) {
        if (follow && side > 0) side -= step; // 비켜 가는 중에는 길을 따라 방향을 고치지 않는다
        else if (follow) {
          const r = g.streamer.nearestRoad(P.x, P.z, 200); // 길에서 멀면(광장, 해변) 가까운 길 쪽으로 걸어간다
          if (!r) { lost = true; break; }
          let dx = r.dx, dz = r.dz; const fx = sin(W.h), fz = -cos(W.h);
          if (dx * fx + dz * fz < 0) { dx = -dx; dz = -dz; }
          // 막혀서 비켜 간 뒤 20 m 는 길 가운데를 걷는다: 좁은 골목은 길가 자리가 건물 안이라 다시 벽으로 들어간다
          const k = d < mid ? 0 : (follow === 'left' ? -1 : 1) * ((+r.w || 6) / 2 + off), tx = r.x + dx * 8 - dz * k, tz = r.z + dz * 8 + dx * k;
          const want = atan2(tx - P.x, -(tz - P.z)), dh = atan2(sin(want - W.h), cos(want - W.h));
          W.h += Math.max(-.12, Math.min(.12, dh)); base = W.h;
        }
        W.sync(); g.tick(speed); t += step;
        const s = hypot(P.x - lx, P.z - lz); d += s; lx = P.x; lz = P.z;
        stall = s < v * step * .15 ? stall + step : 0;
        if (stall > 1.5) {
          // 길가를 따라 걷다 막히면 사람처럼 비켜 간다. 길이 뻗은 쪽(base)을 기준으로 차도 쪽 70도, 건물 쪽 70도, 더 크게 115도씩,
          // 그래도 안 되면 돌아서서 길을 반대로 따라간다. 비켜 간 뒤 4 m 넘게 나아갔으면 다시 처음부터 센다 (골목에서 일찍 멈추던 문제).
          if (follow) {
            if (d - dAt > 4) tries = 0;
            const k = follow === 'left' ? 1 : -1, A = [k * 1.2, -k * 1.2, k * 2, -k * 2, PI];
            if (tries < A.length) {
              if (A[tries] === PI) base += PI;
              W.h = base + (A[tries] === PI ? 0 : A[tries]); tries++; detours++; dAt = d; mid = d + 20; side = A[tries - 1] === PI ? 0 : 3; stall = 0; continue;
            }
          }
          blocked = true; break;
        }
        W.sync(); await raf();
      }
    } finally { g.keys.delete('KeyW'); g.keys.delete('ShiftLeft'); }
    if (follow) { // 비켜 가다 멈추면 벽을 보고 서 있을 수 있다: 찍기 전에 길이 뻗은 쪽을 다시 본다
      const r = g.streamer.nearestRoad(P.x, P.z, 60);
      if (r) { const fx = sin(W.h), fz = -cos(W.h), k = r.dx * fx + r.dz * fz < 0 ? -1 : 1; W.h = atan2(r.dx * k, -r.dz * k); W.sync(); }
    }
    return { walked: +d.toFixed(1), detours, blocked, lost, timeout: !blocked && !lost && d < m };
  };
  // 녹화: 캔버스(세상만, HUD 없음)를 그대로 webm 으로. 걷는 동안 세상을 빨리 감으므로 영상도 그만큼 빠르다.
  W.recStart = () => {
    if (W.rec || !window.MediaRecorder) return !!W.rec;
    const mime = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'].find(m => MediaRecorder.isTypeSupported(m));
    if (!mime) return false;
    const r = new MediaRecorder(g.renderer.domElement.captureStream(30), { mimeType: mime, videoBitsPerSecond: 1.8e6 }), chunks = [];
    r.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
    r.start(1000); W.rec = { r, chunks, t0: performance.now() };
    return true;
  };
  W.recStop = async () => {
    const c = W.rec; if (!c) return null; W.rec = null;
    await new Promise(res => { c.r.onstop = res; c.r.stop(); });
    const buf = new Uint8Array(await new Blob(c.chunks).arrayBuffer()); let b = '';
    for (let i = 0; i < buf.length; i += 32768) b += String.fromCharCode.apply(null, buf.subarray(i, i + 32768));
    return { b64: btoa(b), seconds: +((performance.now() - c.t0) / 1e3).toFixed(1) };
  };
  W.goto = async (lat, lon) => { const o = g.manifest.origin, x = (lon - o.lon) * o.kx, z = (o.lat - lat) * o.kz; await g.streamer.ensureInitial(x, z); await g.teleport(x, z); W.attach(); };
  W.attach();
  return W.state();
}

// ---------------------------------------------------------------- 데몬
async function loadPw() {
  try { return await import('playwright'); } catch {}
  const req = createRequire(import.meta.url);
  for (const r of [process.env.NODE_PATH, path.join(path.dirname(process.execPath), '..', 'lib', 'node_modules'), '/usr/lib/node_modules', '/usr/local/lib/node_modules', '/opt/homebrew/lib/node_modules'].filter(Boolean)) { try { return req(path.join(r, 'playwright')); } catch {} }
  throw Error('Node Playwright 를 찾지 못함 (npm i -g playwright && npx playwright install chromium)');
}
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm' };
async function serveGame(useDist) {
  if (!useDist) {
    // vite 는 게임 저장소의 것을 쓴다 (이 도구에는 node_modules 가 없다)
    const { createServer } = await import(pathToFileURL(createRequire(path.join(ROOT, 'package.json')).resolve('vite')).href);
    // 사진 시점을 바깥에서 넣는 hook(__game.setView)이 없는 commit 의 세상도 걸을 수 있게, 내보낼 때만 한 줄을 끼운다 (파일은 그대로)
    const hook = { name: 'agent-walk-set-view', enforce: 'pre', transform(code, id) {
      if (!/\/src\/main\.js(\?|$)/.test(id) || /setView\s*:/.test(code) || !code.includes('window.__game = G;')) return;
      return { code: code.replace('window.__game = G;', 'G.setView = p => { photo = p; }; window.__game = G;'), map: null };
    } };
    const vs = await createServer({ root: ROOT, logLevel: 'error', plugins: [hook], server: { port: 0, host: '127.0.0.1', strictPort: false, open: false } });
    await vs.listen();
    return { url: `http://127.0.0.1:${vs.httpServer.address().port}/`, close: () => vs.close(), kind: ROOT === HOME ? 'vite (작업 트리)' : `vite (${path.basename(ROOT)})` };
  }
  const DIST = path.join(ROOT, 'dist');
  if (!fs.existsSync(path.join(DIST, 'index.html'))) throw Error('dist/index.html 없음, 먼저 npm run build');
  const s = http.createServer((req, res) => {
    const u = decodeURIComponent((req.url || '/').split('?')[0]), f = path.join(DIST, u === '/' ? 'index.html' : u);
    if (!f.startsWith(DIST) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end('Not found'); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
  });
  await new Promise(r => s.listen(0, '127.0.0.1', r));
  return { url: `http://127.0.0.1:${s.address().port}/`, close: () => s.close(), kind: 'dist (빌드본)' };
}
// GPU 로 그리게 하는 플래그는 OS 마다 다르다. macOS 의 Chromium 은 ANGLE Metal 만 받는다: Vulkan 을 주면 headless shell 이 말없이 SwiftShader 로 그린다.
const GL = {
  hw: ['--use-angle=vulkan', '--enable-features=Vulkan', '--ignore-gpu-blocklist', '--enable-gpu', '--no-sandbox'],
  'hw-darwin': ['--use-angle=metal', '--ignore-gpu-blocklist', '--enable-gpu'],
  sw: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'],
};
export const glArgs = (mode, platform = process.platform) => GL[`${mode}-${platform}`] || GL[mode];
// renderer 이름이 이렇게 나오면 GPU 가 아니라 소프트웨어로 그리는 중이다
export const softwareGl = name => /swiftshader|llvmpipe|lavapipe|software/i.test(String(name));
// 화면을 찍을 때는 캔버스(세상)만 남기고 HUD 를 가린다. --hud 를 주면 사람이 보는 화면 그대로 찍는다.
const CLEAN_CSS = 'body.aw-clean > :not(canvas){display:none!important}';

async function serve(o) {
  fs.mkdirSync(path.join(OUT, 'shots'), { recursive: true });
  const log = (...a) => console.log(new Date().toISOString(), ...a);
  const W = num(o.width, 960), H = num(o.height, 540), RUN = new Date().toISOString().slice(5, 19).replace(/[-:]/g, '').replace('T', '-'); // 순찰마다 다른 머리말: 앞선 순찰의 화면을 덮어쓰지 않는다
  const game = await serveGame(!!o.dist), { chromium } = await loadPw();
  const errors = []; let errSeen = 0, shotN = 0, vidN = 0, last = null, lastVideo = null, browser, page, gl = '';
  // --gl 또는 AGENT_WALK_GL: sw(소프트웨어만), hw(GPU 만: 안 되면 켜지 않는다. 소프트웨어로 본 것은 기록으로 믿기 어렵고 걷기가 매우 느리다), 없으면 GPU 먼저
  const glWant = o.gl && o.gl !== true ? o.gl : process.env.AGENT_WALK_GL;
  for (const mode of glWant === 'sw' ? ['sw'] : glWant === 'hw' ? ['hw'] : ['hw', 'sw']) {
    try {
      browser = await chromium.launch({ headless: true, args: glArgs(mode) });
      page = await browser.newPage({ viewport: { width: W, height: H } });
      // 글꼴 CDN(Pretendard)은 막지 않는다: 이 기계에 한글 글꼴이 없으면 간판이 네모로 찍혀 헛지적이 된다
      page.on('pageerror', e => errors.push('pageerror: ' + e.message));
      page.on('console', m => { if (m.type() === 'error') errors.push('console.error: ' + m.text().slice(0, 400)); });
      await page.goto(game.url, { waitUntil: 'domcontentloaded', timeout: 60000 });
      await page.waitForFunction(() => window.__game && document.getElementById('start').style.display === 'block', null, { timeout: 180000 });
      gl = await page.evaluate(() => { const c = window.__game.renderer.getContext(), e = c.getExtension('WEBGL_debug_renderer_info'); return e ? c.getParameter(e.UNMASKED_RENDERER_WEBGL) : 'unknown'; });
      // GPU 만 쓰라고 했으면 이름까지 확인한다: 플래그가 맞지 않는 기계에서는 GPU 모드로 켜져도 소프트웨어로 그린다
      if (glWant === 'hw' && softwareGl(gl)) throw Error('GPU 만 쓰라고 했지만 소프트웨어로 그리는 중: ' + gl);
      log('boot', mode, gl); break;
    } catch (e) { log('boot failed', mode, String(e).slice(0, 300)); errors.length = 0; await browser?.close().catch(() => {}); browser = page = null; }
  }
  if (!page) { await game.close(); throw Error('게임을 켜지 못함, out/agent-walk/daemon.log 확인'); }
  await page.click('#start');
  await page.addStyleTag({ content: CLEAN_CSS });
  await page.evaluate(async () => { const g = window.__game; await g.streamer.ensurePbrTextures?.(); await g.ensureAll?.(); g.tick(3, 1 / 60); });
  const ev = (fn, arg) => page.evaluate(fn, arg);
  if (o.tod !== undefined && o.tod !== 'keep') await ev(t => window.__game.env.applyTod(t), num(o.tod, 0));
  if (o.lat !== undefined) await ev(async ([lat, lon]) => { const g = window.__game, m = g.manifest.origin, x = (lon - m.lon) * m.kx, z = (m.lat - lat) * m.kz; await g.streamer.ensureInitial(x, z); await g.teleport(x, z); }, [num(o.lat), num(o.lon)]);
  if (!await ev(() => typeof window.__game.setView === 'function')) throw Error('이 세상에는 __game.setView 가 없습니다 (--dist 빌드본이면 vite 로 켜세요)');
  await ev(pageInit, { heading: num(o.heading, 0), eye: num(o.eye, 1.6), fov: num(o.fov, 70) });

  const poses = new Map(); // 화면마다 찍은 자리: report --shot <파일> 이 지나온 장면을 그 자리로 기록한다
  const shoot = async (tag, hud) => {
    const settled = await ev(() => window.__walk.settle());
    await ev(h => document.body.classList.toggle('aw-clean', !h), !!hud);
    const f = path.join(OUT, 'shots', `${RUN}-${String(++shotN).padStart(3, '0')}-${tag}.jpg`);
    await page.screenshot({ path: f, type: 'jpeg', quality: 82, timeout: 90000 });
    last = f; poses.set(f, await ev(() => window.__walk.state()));
    return { file: f, settled };
  };
  const result = async (extra = {}) => { const errs = errors.slice(errSeen); errSeen = errors.length; return { ...extra, state: await ev(() => window.__walk.state()), ...(errs.length ? { newErrors: errs.slice(0, 20) } : {}) }; };
  const legs = async (a, follow) => {
    const total = num(a._[0] ?? a.m, 20), every = num(a.every, 0), shots = [], out = { walked: 0, detours: 0, blocked: false, lost: false, timeout: false };
    if (a.heading !== undefined || a.turn !== undefined) await ev(v => window.__walk.look(v), { heading: a.heading === undefined ? null : num(a.heading), turn: a.turn === undefined ? null : num(a.turn) });
    const rec = !a.norec && await ev(() => window.__walk.recStart()), from = await ev(() => window.__walk.state());
    while (out.walked < total - .05 && !out.blocked && !out.lost && !out.timeout) {
      const m = every > 0 ? Math.min(every, total - out.walked) : total - out.walked;
      const r = await ev(v => window.__walk.walk(v), { m, run: !!a.run, speed: num(a.speed, 4), follow, off: num(a.off, 2.5) });
      out.walked = +(out.walked + r.walked).toFixed(1); out.detours += r.detours || 0;
      out.blocked = r.blocked; out.lost = r.lost; out.timeout = r.timeout;
      shots.push((await shoot(follow ? 'follow' : 'walk', a.hud)).file);
    }
    if (rec) {
      const v = await ev(() => window.__walk.recStop());
      if (v && out.walked >= 2) { // 한 걸음도 못 간 녹화는 버린다
        const d = new Date(), stamp = d.toISOString().slice(0, 19).replace(/[-:]/g, '').replace('T', '-');
        const f = path.join(OUT, 'videos', `${stamp}-${String(++vidN).padStart(2, '0')}-${(from.place || 'walk').replace(/[^\p{L}\p{N}]+/gu, '_')}.webm`);
        fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, Buffer.from(v.b64, 'base64')); lastVideo = f;
        const to = await ev(() => window.__walk.state());
        fs.appendFileSync(path.join(OUT, 'videos', 'index.jsonl'), JSON.stringify({ file: path.basename(f), at: d.toISOString(), seconds: v.seconds, walked: out.walked, speed: num(a.speed, 4), tod: from.tod, place: from.place, from: [from.lat, from.lon], to: [to.lat, to.lon], shots: shots.map(x => path.basename(x)) }) + '\n');
        out.video = f;
      }
    }
    return result({ ...out, shots });
  };
  const H_ = {
    state: () => result(),
    look: async a => { await ev(v => window.__walk.look(v), { heading: a.heading === undefined ? null : num(a.heading), turn: a.turn === undefined ? null : num(a.turn), pitch: a.pitch === undefined ? null : num(a.pitch), fov: a.fov === undefined ? null : num(a.fov) }); return result({ shot: (await shoot('look', a.hud)).file }); },
    pano: async a => {
      const shots = {};
      if (a.pitch !== undefined) await ev(v => window.__walk.look(v), { pitch: num(a.pitch) });
      for (const k of ['front', 'right', 'back', 'left']) { shots[k] = (await shoot('pano-' + k, a.hud)).file; await ev(() => window.__walk.look({ turn: 90 })); }
      return result({ shots });
    },
    // 기록의 시점으로 정확히 돌아가 한 장: 고치기 전(before)과 고친 뒤(after)를 같은 자리에서 찍는다
    replay: async a => {
      const f = readFindings().find(x => x.id === String(a._[0] || '').toUpperCase());
      if (!f) throw Error('없는 기록: ' + a._[0]);
      const p = f.pose, T = ['noon', 'sunset', 'night', 'morning'].indexOf(p.tod);
      if (T >= 0) await ev(t => window.__game.env.applyTod(t), T);
      await ev(([lat, lon]) => window.__walk.goto(lat, lon), [p.lat, p.lon]);
      await ev(v => window.__walk.look(v), { heading: p.heading, pitch: p.pitch, fov: p.fov });
      const tag = ['after', 'recheck'].includes(a.as) ? a.as : 'before', shot = (await shoot(`${f.id}-${tag}`)).file, world = worldRev();
      if (tag === 'before' && fs.existsSync(path.join(OUT, 'fixes', `${f.id}-before.jpg`)) && !a.force) throw Error(`${f.id} 의 before 화면이 이미 있습니다. 고친 뒤라면 --as after, 다시 찍으려면 --force`);
      const keep = tag === 'recheck' ? path.join(OUT, 'rechecks', `${f.id}-${world.sha}.jpg`) : path.join(OUT, 'fixes', `${f.id}-${tag}.jpg`);
      fs.mkdirSync(path.dirname(keep), { recursive: true }); fs.copyFileSync(shot, keep);
      return result({ id: f.id, as: tag, shot: keep, world, was: f.shot });
    },
    walk: a => legs(a, null),
    follow: a => legs(a, a.side === 'left' ? 'left' : 'right'),
    goto: async a => { await ev(([lat, lon]) => window.__walk.goto(lat, lon), [num(a.lat), num(a.lon)]); if (a.heading !== undefined) await ev(v => window.__walk.look(v), { heading: num(a.heading) }); return result({ shot: (await shoot('goto', a.hud)).file }); },
    tod: async a => { await ev(t => window.__game.env.applyTod(t), num(a._[0], 0)); return result({ shot: (await shoot('tod', a.hud)).file }); },
    report: async a => {
      const sev = SEVS.includes(a.sev) ? a.sev : 'mid', title = String(a.title === true || !a.title ? '' : a.title).trim();
      if (!title) throw Error('--title 이 필요합니다');
      // --shot 은 명령을 친 곳 기준 경로로 올 수 있다 (데몬의 cwd 는 다른 worktree 일 수 있음): 이름으로 shots/ 에서 찾는다
      let shot = a.noshot ? null : (a.shot && a.shot !== true ? [path.resolve(a.shot), path.join(OUT, 'shots', path.basename(String(a.shot)))].find(f => fs.existsSync(f)) : last || (await shoot('report')).file);
      if (a.shot && a.shot !== true && !shot) throw Error('--shot 파일을 찾지 못함: ' + a.shot);
      const s = poses.get(shot) || await ev(() => window.__walk.state()), L = readFindings(), id = nextId(L);
      if (shot && fs.existsSync(shot)) { const keep = path.join(OUT, 'findings', `${id}${path.extname(shot)}`); fs.mkdirSync(path.dirname(keep), { recursive: true }); fs.copyFileSync(shot, keep); shot = keep; }
      const f = { id, at: new Date().toISOString(), sev, cat: a.cat && a.cat !== true ? String(a.cat) : 'other', title, note: a.note && a.note !== true ? String(a.note) : '', status: 'open', place: s.place,
        pose: { lat: s.lat, lon: s.lon, heading: s.heading, eye: s.eye, pitch: s.pitch, fov: s.fov, tod: s.tod }, shot, video: lastVideo ? path.basename(lastVideo) : null, source: game.kind, world: worldRev() };
      fs.appendFileSync(FINDINGS, JSON.stringify(f) + '\n'); writeReport();
      return { recorded: f, report: REPORT };
    },
    eval: async a => ({ value: await page.evaluate(String(a._[0] ?? a.js)) }),
    stop: async () => { setTimeout(async () => { await browser.close().catch(() => {}); await game.close(); fs.rmSync(SESSION, { force: true }); process.exit(0); }, 50); return { stopped: true }; },
  };
  let busy = Promise.resolve();
  const ctl = http.createServer((req, res) => {
    let body = ''; req.on('data', d => { body += d; });
    req.on('end', () => {
      busy = busy.then(async () => {
        let out;
        try { const { cmd, args } = JSON.parse(body || '{}'); if (!H_[cmd]) throw Error('모르는 명령: ' + cmd); log('cmd', cmd, JSON.stringify(args)); out = { ok: true, ...(await H_[cmd](args || { _: [] })) }; }
        catch (e) { log('error', String(e?.stack || e).slice(0, 600)); out = { ok: false, error: String(e?.message || e).slice(0, 600) }; }
        res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(out));
      });
    });
  });
  await new Promise(r => ctl.listen(0, '127.0.0.1', r));
  const first = await result({ shot: (await shoot('start')).file });
  fs.writeFileSync(SESSION, JSON.stringify({ port: ctl.address().port, pid: process.pid, gl, source: game.kind, size: [W, H], first }));
  log('ready', ctl.address().port);
}

// ---------------------------------------------------------------- 명령 줄
// kill(pid, 0) 은 살아 있는지만 묻는다. EPERM 은 살아 있지만 신호를 보낼 수 없다는 뜻이다: sandbox 안의 agent 가 바깥에서 켠 순찰을 쓸 때 그렇다.
const session = () => { try { const s = JSON.parse(fs.readFileSync(SESSION, 'utf8')); try { process.kill(s.pid, 0); } catch (e) { if (e.code !== 'EPERM') throw e; } return s; } catch { return null; } };
const call = (s, cmd, args) => new Promise((resolve, reject) => {
  const req = http.request({ host: '127.0.0.1', port: s.port, method: 'POST', path: '/', timeout: 0 }, res => { let b = ''; res.on('data', d => { b += d; }); res.on('end', () => { try { resolve(JSON.parse(b)); } catch (e) { reject(e); } }); });
  req.on('error', reject); req.end(JSON.stringify({ cmd, args }));
});
const print = o => console.log(JSON.stringify(o, null, 1));

async function main() {
  const [cmd, ...rest] = process.argv.slice(2), a = parse(rest);
  if (!cmd || cmd === 'help' || a.help) { console.log(fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(1, 30).map(l => l.replace(/^\/\/ ?/, '')).join('\n')); return; }
  if (!/^[A-Z]{1,8}$/.test(ID_PREFIX)) { console.error('[FAIL] agent-walk: 기록 번호 머리글자(AGENT_WALK_ID 또는 git config world-patrol.id)는 영문 1~8자: ' + ID_PREFIX); process.exit(1); }
  if (cmd === 'serve') return serve(a);
  if (cmd === 'findings') { const L = writeReport(); print({ ok: true, count: L.length, report: REPORT, findings: L.map(f => ({ id: f.id, sev: f.sev, cat: f.cat, status: f.status, title: f.title, place: f.place })) }); return; }
  if (cmd === 'show') { const f = readFindings().find(x => x.id === String(a._[0] || '').toUpperCase()); if (!f) { console.error('[FAIL] 없는 기록'); process.exit(1); } print(f); return; }
  if (cmd === 'evidence') {
    const id = String(a._[0] || '').toUpperCase(), f = readFindings().find(x => x.id === id);
    if (!f || !a.file || a.file === true) { console.error('[FAIL] agent-walk: evidence <id> --file <json>'); process.exit(1); }
    const e = JSON.parse(fs.readFileSync(path.resolve(a.file), 'utf8')), bad = checkEvidence(e);
    if (bad.length) { console.error('[FAIL] agent-walk: 조사 결과가 모자랍니다\n  ' + bad.join('\n  ')); process.exit(1); }
    fs.mkdirSync(path.join(OUT, 'evidence'), { recursive: true });
    const prev = side('evidence', id); // 다시 붙이면 앞선 조사는 지우지 않고 history 로 남긴다
    const { history = [], ...old } = prev || {};
    fs.writeFileSync(path.join(OUT, 'evidence', id + '.json'), JSON.stringify({ ...e, at: new Date().toISOString(), history: prev ? [...history, old] : [] }, null, 1));
    writeReport(); print({ ok: true, id, status: readFindings().find(x => x.id === id).status }); return;
  }
  if (cmd === 'fix') {
    const id = String(a._[0] || '').toUpperCase(), f = readFindings().find(x => x.id === id);
    if (!f) { console.error('[FAIL] agent-walk: fix <id> [--pr 주소] [--branch 이름] [--summary 한 줄]'); process.exit(1); }
    const D = path.join(OUT, 'fixes'), shot = t => (fs.existsSync(path.join(D, `${id}-${t}.jpg`)) ? path.join(D, `${id}-${t}.jpg`) : null), str = v => (v && v !== true ? String(v) : undefined);
    if (!shot('before') || !shot('after')) { console.error(`[FAIL] agent-walk: 먼저 고치기 전에 replay ${id} --as before, 고친 뒤 replay ${id} --as after`); process.exit(1); }
    const cur = side('fixes', id) || {}, fx = { ...cur, before: shot('before'), after: shot('after'), pr: str(a.pr) ?? cur.pr, branch: str(a.branch) ?? cur.branch, summary: str(a.summary) ?? cur.summary, at: cur.at || new Date().toISOString() };
    if (fx.pr) Object.assign(fx, prState(fx.pr) || {});
    fs.writeFileSync(path.join(D, id + '.json'), JSON.stringify(fx, null, 1)); writeReport(); print({ ok: true, id, status: readFindings().find(x => x.id === id).status, ...fx }); return;
  }
  if (cmd === 'seen') { // 다시 보기(replay --as recheck)의 판정: 아직 있다(still) 또는 사라졌다(gone)
    const id = String(a._[0] || '').toUpperCase(), f = readFindings().find(x => x.id === id), result = a.gone ? 'gone' : a.still ? 'still' : null, world = worldRev();
    const shot = path.join(OUT, 'rechecks', `${id}-${world.sha}.jpg`);
    if (!f || !result) { console.error('[FAIL] agent-walk: seen <id> --still | --gone [--note 한 줄]'); process.exit(1); }
    if (!fs.existsSync(shot)) { console.error(`[FAIL] agent-walk: 이 commit(${world.sha})에서 찍은 화면이 없습니다. 먼저 replay ${id} --as recheck 로 찍고 직접 보세요`); process.exit(1); }
    const L = [...f.rechecks, { at: new Date().toISOString(), world, result, shot, note: a.note && a.note !== true ? String(a.note) : '' }];
    fs.writeFileSync(path.join(OUT, 'rechecks', id + '.json'), JSON.stringify(L, null, 1)); writeReport(); print({ ok: true, id, result, world: world.sha }); return;
  }
  if (cmd === 'reopen') {
    const id = String(a._[0] || '').toUpperCase(), f = readFindings().find(x => x.id === id), note = a.note && a.note !== true ? String(a.note) : '';
    if (!f || note.length < 10) { console.error('[FAIL] agent-walk: reopen <id> --note "<왜 다시 여는지>"'); process.exit(1); }
    fs.mkdirSync(path.join(OUT, 'reopen'), { recursive: true }); fs.writeFileSync(path.join(OUT, 'reopen', id + '.json'), JSON.stringify({ at: new Date().toISOString(), note, world: worldRev() }, null, 1));
    writeReport(); print({ ok: true, id, status: readFindings().find(x => x.id === id).status }); return;
  }
  if (cmd === 'upstream') { // original repo 의 main 에 새로 올라온 commit 과, 우리가 연 PR 의 상태. 로컬 git 상태는 건드리지 않는다 (gh api 만 씀)
    const gh = args => sh(['gh', ...args], HOME), F = path.join(OUT, 'upstream.json');
    const up = process.env.AGENT_WALK_UPSTREAM || gh(['repo', 'view', '--json', 'parent,nameWithOwner', '-q', 'if .parent then .parent.owner.login + "/" + .parent.name else .nameWithOwner end']);
    const head = gh(['api', `repos/${up}/commits/main`, '-q', '.sha']);
    if (!up || !head) { console.error('[FAIL] agent-walk: original repo 를 읽지 못함 (gh 로그인, AGENT_WALK_UPSTREAM=owner/name)'); process.exit(1); }
    const st = (() => { try { return JSON.parse(fs.readFileSync(F, 'utf8')); } catch { return {}; } })(), out = { ok: true, repo: up, head: head.slice(0, 9), checked: st.sha?.slice(0, 9) || null };
    if (st.sha && st.sha !== head) {
      const c = JSON.parse(gh(['api', `repos/${up}/compare/${st.sha}...${head}`, '-q', '{n: .total_commits, commits: [.commits[] | {sha: .sha[0:9], by: (.author.login // .commit.author.name), title: (.commit.message | split("\n")[0])}], files: [.files[].filename]}']) || '{}');
      const dirs = {}; for (const f of c.files || []) { const k = f.split('/').slice(0, 2).join('/'); dirs[k] = (dirs[k] || 0) + 1; }
      Object.assign(out, { newCommits: c.n ?? null, commits: (c.commits || []).slice(-30), changed: dirs, worldChanged: (c.files || []).length >= 300 ? 'unknown (GitHub 가 바뀐 파일을 300개까지만 알려 줌, 차이가 큼)' : (c.files || []).some(f => /^(public\/(chunks|korea|data|zones|textures)|src|scripts\/(build|bake))/.test(f)) });
    } else out.newCommits = st.sha ? 0 : null;
    out.prs = readFindings().filter(f => f.fix?.pr).map(f => { // PR 상태를 읽어 기록에도 적는다 (상태가 여기서 나온다)
      const st2 = prState(f.fix.pr), file = path.join(OUT, 'fixes', f.id + '.json');
      if (st2) fs.writeFileSync(file, JSON.stringify({ ...side('fixes', f.id), ...st2 }, null, 1));
      return { id: f.id, pr: f.fix.pr, ...(st2 || { error: 'PR 상태를 읽지 못함' }), status: readFindings().find(x => x.id === f.id).status };
    });
    out.toRecheck = readFindings().filter(f => !['pr-merged', 'rejected', 'gone'].includes(f.status)).map(f => f.id);
    if (a.mark) { fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(F, JSON.stringify({ sha: head, at: new Date().toISOString() })); out.marked = head.slice(0, 9); }
    print(out); return;
  }
  if (cmd === 'site') { const { buildSite } = await import('./agent-walk-site.mjs'); print({ ok: true, ...buildSite(OUT) }); return; }
  if (cmd === 'start') {
    const cur = session();
    if (cur) { print({ ok: true, already: true, gl: cur.gl, source: cur.source, ...(await call(cur, 'state', {})) }); return; }
    fs.mkdirSync(OUT, { recursive: true }); fs.rmSync(SESSION, { force: true });
    const logFd = fs.openSync(path.join(OUT, 'daemon.log'), 'a');
    const ch = spawn(process.execPath, [fileURLToPath(import.meta.url), 'serve', ...rest], { cwd: ROOT, detached: true, stdio: ['ignore', logFd, logFd], env: { ...process.env, AGENT_WALK_HOME: HOME, AGENT_WALK_OUT: OUT } } /* 데몬은 다른 worktree 에서 돌아도 같은 기록 폴더를 쓴다 */);
    ch.unref();
    let dead = false; ch.on('exit', () => { dead = true; });
    for (const t0 = Date.now(); Date.now() - t0 < 420000;) {
      await new Promise(r => setTimeout(r, 500));
      if (fs.existsSync(SESSION)) { const s = JSON.parse(fs.readFileSync(SESSION, 'utf8')); print({ ok: true, gl: s.gl, source: s.source, size: s.size, out: OUT, ...s.first }); return; }
      if (dead) break;
    }
    console.error('[FAIL] agent-walk: 데몬이 준비되지 않음\n' + fs.readFileSync(path.join(OUT, 'daemon.log'), 'utf8').slice(-2000)); process.exit(1);
  }
  const s = session();
  if (!s && cmd === 'stop') { print({ ok: true, stopped: false, note: '켜진 순찰이 없습니다' }); return; } // 시작 전에 stop 부터 하라는 지침과 맞춘다
  if (!s) { console.error('[FAIL] agent-walk: 켜진 순찰이 없습니다. 먼저 start'); process.exit(1); }
  const r = await call(s, cmd, a);
  if (cmd === 'stop') for (let i = 0; i < 100 && session(); i++) await new Promise(res => setTimeout(res, 100)); // 다음 start 가 닫히는 데몬에 붙지 않게
  print(r); if (!r.ok) process.exit(1);
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main().catch(e => { console.error('[FAIL] agent-walk:', e?.message || e); process.exit(1); });
