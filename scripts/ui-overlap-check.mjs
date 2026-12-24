// UI 겹침 검사: 빌드된 dist/를 실제 브라우저로 켜서 화면 위 HUD와 UI 상자가 서로 겹치는지 본다.
// 세 화면(PC 1280x720, 가로 폰 844x390, 세로 폰 390x844)을 새 창에서 따로 켜고,
// 시작 뒤 8, 22, 40, 60초와 강제 상태(알림 띄우기, 권능 카드, 폰 열고 닫기, 차 타고 내리기)에서 살핀다.
// 그 사이에도 1초마다 페이지 안에서 겹침을 모아, 잠깐 떴다 사라지는 겹침도 잡는다.
// 상자: position fixed/absolute 이고 보이는 요소(캔버스, 화면 90% 이상 덮는 투명 층, 투명도 0, 숨김은 뺀다).
//   스스로 칠하는 것이 없는 투명 틀은 안에서 실제로 칠해지는 자식들의 합집합을 상자로 쓴다.
// 실패: 고정 핵심 HUD 두 개가 가로세로 모두 4px 넘게 겹치거나, 상자가 화면 밖으로 4px 넘게 잘리면 종료 코드 1.
// 열린 창 안: 메뉴 탭 4개, 폰 홈, 큰 지도에서 창 안의 누르는 것(버튼, 링크, 입력)과 글 조각끼리 겹치면 경고 (스크롤로 가려진 부분은 잘라서 본다).
// 창 둘이 한꺼번에 열려도 실패 (큰 지도 위에서 E를 눌러 본다).
// 경고(실패 아님): HUD 한 줄 글이 말줄임이나 넘침으로 잘리면 (scrollWidth > clientWidth) 글과 함께 적는다.
// 함께 출력: 화면별 HUD 덮개 비율(칠해진 상자 합집합 / 화면 넓이).
// 사용: npm run build 후 npm run ui:overlap
//   node scripts/ui-overlap-check.mjs [--url http://127.0.0.1:4173/] [--vp desk,land,port] [--times 8,22,40,60] [--parallel] [--gpu] [--shots 폴더]
// --gpu uses the local graphics driver for the same viewports, timings and checks.
// --gpu는 같은 화면 크기, 시간 간격, 검사 항목으로 이 PC의 그래픽 드라이버를 사용한다.
// --vp patrol runs the stop and release HUD at six sizes without loading a world.
// npm run ui:verify checks the main journey on desktop and touch in Korean and English.
// npm run ui:quality -- --lang ko|en adds design and interaction checks, including pdesk.
// Node Playwright가 필요하다 (전역 설치도 찾는다). 세 화면을 차례로 돌려 약 8분 걸린다 (--parallel은 빠르지만 4코어 이하에서는 느려지고 메모리가 모자랄 수 있다).
// 폰 화면은 실제 폰처럼 ?touch=1&lowspec=1로 켠다.
// 24차: 깃든 폰 화면(sport, sland)은 걷기 뒤에 차 부르기(걷는 화면의 버튼 한 번), 내린 뒤, 비행, 비행 중 검색 도착에서도 핵심 조작과 카드끼리 잰다 (checkModes).
// 8차: 깃든 상태(시민 빙의) 화면 둘을 더 본다. Safari처럼 주소창과 아래 막대가 화면을 줄인 세로 390x664(sport), 낮은 가로 844x340(sland).
//   navigator.webdriver를 숨겨 실제 사용자처럼 무작위 시민으로 시작하고(카드에서 '이 사람으로 살기'), 안 되면 게임 API로 깃든다.
//   깃든 뒤, 걸은 뒤, 생각 말풍선을 띄운 때, 알림과 함께, 소원 알약을 누른 때, 장소 카드를 누른 때를 잰다 (예전 아래 띠가 이 상태에서만 떴다).
//   PC 깃든 상태(pdesk 1280x720)는 기본 목록에 없고 --vp pdesk로 따로 돌린다. 기본 다섯 화면은 4코어에서 약 10분.
import { prepareCitizen } from '../design-principle/indoor-entry.mjs';
import { checkJourney, checkWalk, checkScreens, checkStation, checkDriving, checkRace, checkHome } from './ui-interaction-check.mjs';
import { reportQuality } from './ui-quality-report.mjs';
import { auditDesign } from './ui-design-check.mjs';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const flag = k => process.argv.includes('--' + k);
const VPS = { patrol: [390, 844, true], desk: [1280, 720, false], land: [844, 390, true], port: [390, 844, true], sport: [390, 664, true, 1], sland: [844, 340, true, 1], pdesk: [1280, 720, false, 1] };
const verify = flag('verify');
const quality = verify || flag('quality');
const vps = arg('vp', verify ? 'pdesk,sport' : 'desk,land,port,sport,sland,patrol' + (quality ? ',pdesk' : '')).split(',');
if (vps.some(v => !Object.hasOwn(VPS, v))) throw Error('Unknown --vp, choose from ' + Object.keys(VPS));
const times = arg('times', '8,22,40,60').split(',').map(Number).filter(n => n > 0).sort((a, b) => a - b);
const languages = verify && !flag('lang') ? ['ko', 'en'] : [arg('lang', 'en')];
if (languages.some(l => !['ko', 'en'].includes(l))) throw Error('Expected --lang ko|en');
function gameUrl(touch, lang) {
  const target = new URL(url);
  if (touch || process.env.GITHUB_ACTIONS === 'true') {
    target.searchParams.set('touch', touch ? '1' : '0');
    target.searchParams.set('lowspec', '1');
  }
  if (quality || flag('lang')) target.searchParams.set('lang', lang);
  return target.href;
}
const shots = arg('shots', '');
const t00 = Date.now();

async function loadPw() {
  try { return await import('playwright'); } catch {}
  const req = createRequire(import.meta.url);
  const roots = [process.env.NODE_PATH, path.join(path.dirname(process.execPath), '..', 'lib', 'node_modules'), '/usr/lib/node_modules', '/usr/local/lib/node_modules'].filter(Boolean);
  for (const r of roots) { try { return req(path.join(r, 'playwright')); } catch {} }
  console.error('[FAIL] ui overlap: Node Playwright를 찾지 못함 (npm i -g playwright)'); process.exit(1);
}

let server, url = arg('url', '');
if (!url) {
  const DIST = path.resolve('dist');
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.error('[FAIL] ui overlap: dist/index.html 없음, 먼저 npm run build'); process.exit(1); }
  const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.mjs': 'application/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm' };
  server = http.createServer((req, res) => {
    const u = decodeURIComponent((req.url || '/').split('?')[0]);
    const f = path.join(DIST, u === '/' ? 'index.html' : u);
    if (!f.startsWith(DIST) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end('Not found'); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' });
    fs.createReadStream(f).pipe(res);
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  url = `http://127.0.0.1:${server.address().port}/`;
}

// 페이지 안에서 돈다: 상자 모으기, 겹침, 화면 밖, 덮개 비율
const PAGE = (fixedOnly = false) => {
  const W = window, D = document;
  const paints = (e, cs) => {
    const bg = cs.backgroundColor.match(/[\d.]+/g), a = bg ? (bg.length > 3 ? +bg[3] : 1) : 0;
    return a > .05 || cs.backgroundImage !== 'none' || (cs.backdropFilter && cs.backdropFilter !== 'none') || (parseFloat(cs.borderTopWidth) > 0 && !/rgba\(.*, 0\)/.test(cs.borderTopColor)) || /^(IMG|SVG|CANVAS|VIDEO|svg)$/.test(e.tagName);
  };
  const vis = e => e.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  const shown = selector => {
    const el = D.querySelector(selector);
    if (!el || !vis(el)) throw Error('missing or hidden ' + selector);
    return el;
  };
  // A script can still .click() a button behind an unfinished introduction.
  const press = selector => {
    const el = shown(selector), r = el.getBoundingClientRect();
    if (!el.contains(D.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))) throw Error('covered ' + selector);
    el.click();
  };
  const name = e => (e.id ? '#' + e.id : e.tagName.toLowerCase() + (typeof e.className === 'string' && e.className ? '.' + e.className.trim().split(/\s+/)[0] : ''));
  // 투명 틀 안에서 실제로 칠해지는 부분(배경, 테두리, 글자, 그림)의 합집합
  const paintRect = (root, measureFixed) => {
    let L = 1e9, T = 1e9, R = -1e9, B = -1e9;
    const parts = [];
    const add = r => {
      if (r.width < 1 || r.height < 1) return;
      parts.push([r.left, r.top, r.right, r.bottom]);
      L = Math.min(L, r.left); T = Math.min(T, r.top); R = Math.max(R, r.right); B = Math.max(B, r.bottom);
    };
    const walk = (e, depth) => {
      if (depth > 12 || !vis(e)) return;
      const cs = getComputedStyle(e);
      if (cs.display === 'none') return;
      // A fixed child can be on the opposite side of the screen (e.g. the
      // movement hints and shortcuts menu). Check both rectangles separately.
      if (depth && cs.position === 'fixed') return measureFixed(e);
      if (paints(e, cs)) { add(e.getBoundingClientRect()); return; }
      for (const n of e.childNodes) {
        if (n.nodeType === 3 && n.textContent.trim()) { const rg = D.createRange(); rg.selectNodeContents(n); for (const r of rg.getClientRects()) add(r); }
        else if (n.nodeType === 1) walk(n, depth + 1);
      }
    };
    walk(root, 0);
    return R > L ? { left: L, top: T, right: R, bottom: B, parts } : null;
  };
  const boxes = () => {
    const out = [], vw = innerWidth, vh = innerHeight;
    const walk = (e) => {
      const cs = getComputedStyle(e);
      if (cs.display === 'none') return;
      const tag = e.tagName;
      if (tag === 'CANVAS' || tag === 'SCRIPT' || tag === 'STYLE' || tag === 'LINK') return;
      const pos = cs.position === 'fixed' || cs.position === 'absolute' || cs.position === 'sticky';
      if (pos) {
        const r = e.getBoundingClientRect();
        const full = r.width >= vw * .9 && r.height >= vh * .9;
        if (!full) {
          if (!vis(e) || parseFloat(cs.opacity) < .05) return;
          if (r.right <= 0 || r.bottom <= 0 || r.left >= vw || r.top >= vh || r.width < 4 || r.height < 4) return;
          const pr = paints(e, cs) ? r : paintRect(e, walk);
          if (!pr || pr.right - pr.left < 4 || pr.bottom - pr.top < 4) return;
          out.push({ k: name(e), el: e, parts: pr.parts, r: [Math.round(pr.left), Math.round(pr.top), Math.round(pr.right), Math.round(pr.bottom)], txt: (e.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 40) });
          return;
        }
        // 화면을 다 덮는 층: 스스로 칠하면 창(모달)으로 보고 하나의 상자, 투명하면 안으로 들어간다
        if (paints(e, cs) && vis(e) && parseFloat(cs.opacity) >= .05 && cs.pointerEvents !== 'none') { out.push({ k: name(e), r: [0, 0, vw, vh], txt: 'FULL', full: 1 }); return; }
      }
      for (const c of e.children) walk(c);
    };
    for (const c of D.body.children) walk(c);
    return out;
  };
  // Only stable, essential HUD slots compete for reserved screen space.
  // Keep world labels, bubbles, notifications and temporary cards in coverage only.
  const fixed = new Set([
    '#mini', '#hud-time', '#ui-clock', '#nw-pill', '#topbar', '#mb-top', '#explore-plan',
    '#life-pill', '#wanted', '#speed', '#rc-hud', '#mb-stick', '#mb-actions', '#mb-ctx',
    '#mb-drive-mode', '#mb-gas', '#mb-btn-jump', '#keys',
  ]);
  const core = b => fixed.has(b.k) && !b.full;
  const overlaps = (bs) => {
    bs = bs.filter(core);
    const o = [];
    for (let i = 0; i < bs.length; i++) for (let j = i + 1; j < bs.length; j++) {
      const a = bs[i].r, b = bs[j].r;
      const w = Math.min(a[2], b[2]) - Math.max(a[0], b[0]), h = Math.min(a[3], b[3]) - Math.max(a[1], b[1]);
      if (w <= 4 || h <= 4) continue;
      // A long place name can extend over the empty space beside a short
      // distance on the next row. Verify actual painted rectangles as well.
      for (const x of bs[i].parts || [a]) for (const y of bs[j].parts || [b]) {
        const dw = Math.min(x[2], y[2]) - Math.max(x[0], y[0]), dh = Math.min(x[3], y[3]) - Math.max(x[1], y[1]);
        if (dw > 4 && dh > 4) o.push({ a: bs[i].k, b: bs[j].k, w: Math.round(dw), h: Math.round(dh), ar: x.map(Math.round), br: y.map(Math.round), at: bs[i].txt, bt: bs[j].txt });
      }
    }
    return o;
  };
  const offscreen = (bs) => bs.filter(b => core(b) && (b.r[0] < -4 || b.r[1] < -4 || b.r[2] > innerWidth + 4 || b.r[3] > innerHeight + 4)).map(b => ({ k: b.k, r: b.r, txt: b.txt }));
  const cover = (bs) => {
    const g = 4, w = Math.ceil(innerWidth / g), h = Math.ceil(innerHeight / g), m = new Uint8Array(w * h);
    for (const b of bs) { if (b.full) continue; for (let y = Math.max(0, b.r[1] / g | 0); y < Math.min(h, Math.ceil(b.r[3] / g)); y++) for (let x = Math.max(0, b.r[0] / g | 0); x < Math.min(w, Math.ceil(b.r[2] / g)); x++) m[y * w + x] = 1; }
    let s = 0; for (const v of m) s += v; return +(s / (w * h) * 100).toFixed(1);
  };
  // 창 안 겹침: 누르는 것과 글 조각(자식 요소 없는 글)의 보이는 사각형(스크롤 틀로 자름)끼리. 조상, 자손 관계는 뺀다
  const WINS = ['#ui-menu.open .ui-card', '#ph.on .ph-s', '#bigmap', '.ci-panel .ci-card', '#ui-coach.open', '#koop-me.on', '#hm-ui', '#rc-act[open]'];
  const clipR = (e, root) => {
    const r = e.getBoundingClientRect(); let L = r.left, T = r.top, R = r.right, B = r.bottom;
    for (let a = e.parentElement; a && a !== D.body; a = a.parentElement) {
      const cs = getComputedStyle(a);
      if (cs.overflow !== 'visible' || cs.overflowX !== 'visible' || cs.overflowY !== 'visible') { const q = a.getBoundingClientRect(); L = Math.max(L, q.left); T = Math.max(T, q.top); R = Math.min(R, q.right); B = Math.min(B, q.bottom); }
      if (a === root) break;
    }
    L = Math.max(L, 0); T = Math.max(T, 0); R = Math.min(R, innerWidth); B = Math.min(B, innerHeight);
    return R - L > 2 && B - T > 2 ? [L, T, R, B] : null;
  };
  const wins = () => WINS.map(q => D.querySelector(q)).filter(e => e && vis(e) && getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().width > 20);
  const inner = () => {
    const o = [];
    for (const root of wins()) {
      const items = [];
      for (const e of root.querySelectorAll('*')) {
        if (!vis(e)) continue;
        const act = e.matches('button, a[href], input, select, textarea, [role=button], [data-k]');
        const txt = !e.children.length && e.textContent.trim();
        if (!act && !txt) continue;
        const r = clipR(e, root); if (r) items.push({ e, r, act, k: name(e), t: (e.innerText || e.value || '').replace(/\s+/g, ' ').trim().slice(0, 30) });
      }
      for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) {
        const a = items[i], b = items[j];
        if (!a.act && !b.act) continue;
        if (a.e.contains(b.e) || b.e.contains(a.e)) continue;
        const w = Math.min(a.r[2], b.r[2]) - Math.max(a.r[0], b.r[0]), h = Math.min(a.r[3], b.r[3]) - Math.max(a.r[1], b.r[1]);
        if (w > 4 && h > 4) o.push({ a: name(root) + ' ' + a.k, b: b.k, w: Math.round(w), h: Math.round(h), ar: a.r.map(Math.round), br: b.r.map(Math.round), at: a.t, bt: b.t });
      }
    }
    const ws = wins().filter(e => !e.matches('#ui-coach.open'));
    if (ws.length > 1) o.push({ windows: true, a: name(ws[0]), b: name(ws[1]), w: 0, h: 0, ar: [], br: [], at: 'window', bt: 'window (two windows open at once)' });
    return o;
  };
  // 잘린 HUD 글: 창이 아닌 상자 안에서 한 줄 글(nowrap)이 넘치면
  const clipped = bs => {
    const o = [];
    for (const b of bs) {
      if (b.full) continue;
      const root = b.el; if (!root) continue;
      for (const e of [root, ...root.querySelectorAll('*')]) {
        if (!vis(e) || !e.textContent.trim()) continue;
        const cs = getComputedStyle(e);
        if (cs.whiteSpace !== 'nowrap' || cs.overflowX === 'visible') continue;
        if (e.scrollWidth > e.clientWidth + 1) o.push({ k: name(e), txt: e.textContent.replace(/\s+/g, ' ').trim().slice(0, 50), sw: e.scrollWidth, cw: e.clientWidth });
      }
    }
    return o;
  };
  // 28차 비평: 큰 창 머리의 제목, 지금 장소 글(배경 없는 글)이 가운데 아이콘 줄 위에 그려졌다. 글 상자와 머리의 누르는 것(button, kbd, details)이
  //   2 px 넘게 겹치면, 아이콘 가운데를 다른 것이 덮으면, 한 창에 지금 장소 글이 둘이면 실패
  const heads = () => {
    const o = [], on = e => e.checkVisibility({ visibilityProperty: true }) && e.getClientRects().length;
    for (const h of D.querySelectorAll('.world-head')) {
      if (!on(h)) continue;
      const win = name(h.closest('[id]') || h), R = e => e.getBoundingClientRect(), rr = q => [q.left, q.top, q.right, q.bottom].map(Math.round);
      const txt = [...h.querySelectorAll('.wh-here, .map-here, strong, details')].filter(e => on(e) && e.textContent.trim()); // details: 퀘스트의 진행 상황 (가로 폰에서 아이콘 위에 겹쳤다)
      const ctl = [...new Set([...h.querySelectorAll('button, kbd, details'), ...(h.closest('.world') || h).querySelectorAll('.lf-x, #ni-close, .qclose, #sw-x, .ui-x, .map-x')])].filter(on); // 메뉴의 닫기는 머리 밖에 따로 있다
      for (const a of txt) for (const c of ctl) {
        if (c.contains(a) || a.contains(c)) continue;
        const r = R(a), q = R(c), w = Math.min(r.right, q.right) - Math.max(r.left, q.left), hh = Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top);
        if (w > 2 && hh > 2) o.push({ a: win + ' ' + name(a), b: name(c) + (c.title ? ' ' + c.title : ''), w: Math.round(w), h: Math.round(hh), ar: rr(r), br: rr(q), at: a.textContent.trim().slice(0, 30), bt: c.title || c.textContent.trim().slice(0, 20) });
      }
      const pl = [...(h.closest('.world') || h).querySelectorAll('.wh-here, .map-here')].filter(e => on(e) && e.textContent.trim());
      if (pl.length > 1) o.push({ a: win + ' place label', b: 'second place label', w: 0, h: 0, ar: [], br: [], at: pl[0].textContent.trim().slice(0, 30), bt: pl[1].textContent.trim().slice(0, 30) });
      for (const c of h.querySelectorAll('[role=navigation] button')) {
        if (!on(c)) continue;
        const q = R(c), e = D.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2);
        if (e && !c.contains(e)) o.push({ a: win + ' ' + (c.title || 'icon'), b: 'covered by ' + name(e), w: 0, h: 0, ar: rr(q), br: rr(R(e)), at: c.title, bt: e.textContent.trim().slice(0, 20) });
      }
    }
    return o;
  };
  W.__uo = { boxes, overlaps, offscreen, cover, inner, clipped, heads, shown, press, seen: new Map(), notes: new Map(), off: new Map(), cut: new Map(), t0: performance.now(), tag: 'boot' };
  W.__uo.scan = () => {
    const bs = boxes(), t = Math.round((performance.now() - W.__uo.t0) / 100) / 10;
    for (const o of overlaps(bs)) { const k = [o.a, o.b].sort().join(' x '); if (!W.__uo.seen.has(k)) W.__uo.seen.set(k, { ...o, t, tag: W.__uo.tag }); }
    for (const o of offscreen(bs)) if (!W.__uo.off.has(o.k)) W.__uo.off.set(o.k, { ...o, t, tag: W.__uo.tag });
    for (const o of fixedOnly ? [] : inner()) {
      const k = 'in ' + [o.a, o.b].sort().join(' x ');
      if (o.windows) W.__uo.seen.set(k, { ...o, t, tag: W.__uo.tag });
      else if (!W.__uo.notes.has(k)) W.__uo.notes.set(k, { ...o, t, tag: W.__uo.tag });
    }
    for (const o of clipped(bs)) { const k = o.k + ' ' + o.txt; if (!W.__uo.cut.has(k)) W.__uo.cut.set(k, { ...o, t, tag: W.__uo.tag }); }
    // 창 머리는 창이 다 열린 뒤 checkHeads가 잴 때만 (여는 동안의 한 프레임은 세지 않는다)
    if (W.__uo.headNow) for (const o of heads()) { const k = 'head ' + o.a + ' x ' + o.b; if (!W.__uo.seen.has(k)) W.__uo.seen.set(k, { ...o, t, tag: W.__uo.tag }); }
    return bs.map(({ el, ...b }) => b);
  };
  if (!fixedOnly) W.__uo.iv = setInterval(W.__uo.scan, 1000);
};

function checkHudPolicy() {
  const box = k => ({ k, r: [10, 10, 62, 44] });
  const { overlaps } = window.__uo;
  if (overlaps([box('#mini'), box('#topbar')]).length !== 1 ||
      overlaps([box('#mini'), box('button.npc-bub'), box('#toast'), box('#god-wake')]).length)
    throw Error('Core HUD overlap policy failed');
}

// The random spawn need not be near a station. Exercise the long label
// with the wish, arrival card and both touch control columns present.
async function checkLandscapeStation(ctx) {
  const p = await ctx.newPage();
  try {
    await p.setContent(`<meta name="viewport" content="width=device-width,initial-scale=1">
      <body class="mb-touch mb-land"><div id="god-wish" class="min" style="position:fixed;left:8px;bottom:224px;width:74px;height:47px"></div>
      <div id="god-vg" style="position:fixed;right:274px;top:10px;width:206px;height:155px"></div>
      <button id="seoul-metro-prompt" style="display:block">🚇 Digital Media City Stn. (Line 6) tap to ride</button>`);
    await p.addStyleTag({ path: 'src/subway.css' });
    await p.addStyleTag({ path: 'src/mobile-touch.css' });
    for (const [width, height] of [[844,340], [844,390], [568,320]]) {
      await p.setViewportSize({width, height});
      const clear = await p.evaluate(() => {
        const el = document.getElementById('seoul-metro-prompt'), r = el.getBoundingClientRect();
        return r.left > 130 && r.right < innerWidth - 266 && r.top > innerHeight - 84 &&
          r.bottom <= innerHeight && el.scrollWidth <= el.clientWidth &&
          document.elementFromPoint(r.x + r.width/2, r.y + r.height/2) === el;
      });
      if (!clear) throw new Error('station control obscured on landscape phone at ' + width);
    }
  } finally { await p.close(); }
}

// A fixed transit prompt also exercises the controls when a random spawn is far from a station.
async function checkTransitPrompt(ctx) {
  const p = await ctx.newPage();
  try {
    await p.setContent(`<meta name="viewport" content="width=device-width,initial-scale=1">
      <body class="mb-touch mb-port"><div id="mb-root" class="active"><div id="mb-actions">
      ${['car', 'fly', 'boost', 'jump'].map(k => '<button class="mb-act-btn" id="mb-btn-' + k + '">' + k + '</button>').join('')}
      </div></div><button class="ci-prompt" style="display:block">🚇 Tap transit card: Hoegi Stn.</button>`);
    await p.addStyleTag({ path: 'src/mobile-touch.css' });
    await p.addStyleTag({ path: 'public/interact/city-interact.css' });
    for (const [width, height] of [[390, 664], [320, 568], [430, 932]]) {
      await p.setViewportSize({ width, height });
      const gap = await p.evaluate(() => {
        const top = Math.min(...Array.from(document.querySelectorAll('.mb-act-btn'), b => b.getBoundingClientRect().top));
        return top - document.querySelector('.ci-prompt').getBoundingClientRect().bottom;
      });
      if (gap < 6) throw new Error(`transit prompt at ${width}px leaves ${gap}px above actions`);
    }
  } finally { await p.close(); }
}

// 무작위 시민과 별개로 긴 영어 소원을 고정해 좁은 폰에서 내용과 조작을 확인한다.
async function checkWish(ctx) {
  const p = await ctx.newPage();
  try {
    const testUrl = new URL('wish-layout-check', url).href;
    await p.route(testUrl, r => r.fulfill({ contentType: 'text/html', body: '<meta name="viewport" content="width=device-width,initial-scale=1"><style>*{box-sizing:border-box}</style>' }));
    await p.route('**/data/god/wishes.json*', async r => {
      const j = await (await r.fetch()).json();
      j.w.test = j.w.fine.filter(w => w.fx?.length === 1 && w.fx[0] === 'flash');
      await r.fulfill({ json: j });
    });
    await p.goto(testUrl);
    const title = await p.evaluate(async () => {
      // Use the runtime dictionary reader, including hashed keys in the production build.
      await import('./i18n/i18n.js');
      await window.__i18n.enable();
      document.body.className = 'mb-touch mb-port';
      (await import('./ui/side-dock.js')).start();
      const n = { uuid: 'test', age: 20, anchors: {} };
      return (await import('./god/wish.js')).start({ sit: 'test', n, npc: { life: { n } }, v: { n: 'Soyeon' }, fill: s => s.replace('{n}', 'Soyeon') });
    });
    if (!title || !/[a-z]/i.test(title)) throw new Error('missing English photo wish');
    const chip = p.locator('#god-wish .chip'), hide = p.locator('#god-wish .hd');
    for (const [width, height] of [[390, 664], [320, 568], [568, 320]]) {
      await p.setViewportSize({ width, height });
      await p.evaluate(() => { document.body.className = 'mb-touch ' + (innerWidth > innerHeight ? 'mb-land' : 'mb-port'); });
      const fits = await chip.evaluate((e, t) => {
        const r = e.getBoundingClientRect();
        return e.matches('button[aria-expanded=false]') && e.textContent.includes(t) && r.height >= 24 &&
          r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight &&
          e.scrollWidth <= e.clientWidth + 1 && e.scrollHeight <= e.clientHeight + 1;
      }, title);
      if (!fits) throw new Error('unreadable wish button at ' + width);
      await chip.tap();
      if (!await hide.isVisible() || !await p.locator('#god-wish .wm').evaluate((e, t) =>
        e.textContent.includes(t) && e.querySelector('span[translate=no]').getBoundingClientRect().top >= document.querySelector('#god-wish .hd').getBoundingClientRect().bottom, title))
        throw new Error('obscured wish at ' + width);
      await hide.tap();
      await chip.press('Enter');
      if (!await hide.evaluate(e => document.activeElement === e)) throw new Error('wish lost focus on open');
      await p.keyboard.press('Escape');
      if (!await chip.evaluate(e => document.activeElement === e)) throw new Error('wish lost focus on close');
    }
    await checkTwoViews(p);
  } finally { await p.close(); }
}

// 같은 사진 소원으로 첫 촬영, 시점 전환, 선택, 주민별 복원까지. 색이 다른 두 프레임으로 빈 캔버스도 잡는다.
async function checkTwoViews(p) {
  await p.evaluate(() => {
    const c = document.createElement('canvas'); c.width = 180; c.height = 320;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#f00'; ctx.fillRect(0, 0, c.width, c.height);
    const g = window.__game = { st: { pos: { x: 0, z: 0 }, camYaw: 0, mode: 'walk' }, renderer: { domElement: c }, worldFrames: 0, flashes: 0 };
    addEventListener('koop:act', e => { if (e.detail.fx === 'flash') g.flashes++; });
    const frame = () => { g.worldFrames++; requestAnimationFrame(frame); }; frame();
  });
  const launch = p.locator('#god-wish .duo'), snap = p.locator('.film [data-do=snap]');
  await launch.tap(); await snap.tap();
  await p.waitForSelector('#god-wish.ok .film .thumb');
  await snap.tap();
  await p.waitForFunction(() => document.querySelector('.film .note')?.textContent.includes('angle'));
  if (await p.evaluate(() => window.__game.flashes !== 1)) throw new Error('duplicate photo counted');
  await p.evaluate(() => {
    const g = window.__game, ctx = g.renderer.domElement.getContext('2d');
    g.st.camYaw = Math.PI; ctx.fillStyle = '#00f'; ctx.fillRect(0, 0, 180, 320);
  });
  await snap.tap(); await p.locator('.film [data-do="1"]').tap();
  await p.waitForFunction(() => document.querySelector('.film .note')?.textContent.includes('8'));
  for (const [width, height] of [[390, 664], [320, 568], [568, 320], [844, 340], [1280, 720]]) {
    await p.setViewportSize({ width, height });
    const fits = await p.evaluate(() => {
      document.body.className = innerWidth > 900 ? '' : 'mb-touch ' + (innerWidth > innerHeight ? 'mb-land' : 'mb-port');
      return [...document.querySelectorAll('#god-wish .hd,.film button,.film canvas')].every(e => {
        const r = e.getBoundingClientRect();
        const box = document.getElementById('god-wish').getBoundingClientRect();
        return r.width > 0 && r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth &&
          r.top >= box.top && r.bottom <= box.bottom;
      });
    });
    if (!fits) throw new Error('two views clipped at ' + width);
  }
  for (const id of ['other', 'test']) {
    await p.evaluate(async uuid => {
      const n = { uuid, age: 20, anchors: {} };
      await (await import('./god/wish.js')).start({ sit: 'test', n, npc: { life: { n } }, v: {}, fill: s => s });
    }, id);
    await launch.tap();
    if (id === 'other') await snap.waitFor();
    else {
      await p.waitForSelector('.film .fav canvas');
      const ok = await p.evaluate(() => {
        const images = [...document.querySelectorAll('.film canvas')];
        const pixel = c => c.getContext('2d').getImageData(100, 100, 1, 1).data;
        return window.__game.flashes === 2 && images.length === 2 && pixel(images[0])[0] > 240 &&
          pixel(images[1])[2] > 240 && images[1].parentNode.classList.contains('fav');
      });
      if (!ok) throw new Error('lost photo pair or pick');
      await p.locator('.film [data-do=past]').tap();
      await p.evaluate(() => {
        const ctx = window.__game.renderer.domElement.getContext('2d');
        ctx.fillStyle = '#0f0'; ctx.fillRect(0, 0, 180, 320);
      });
      await snap.tap();
      await p.locator('.film [data-do="0"]').tap();
      await p.waitForFunction(() => document.querySelector('.film .note')?.textContent.includes('8'));
      if (!await p.evaluate(() => {
        const [old, fresh] = [...document.querySelectorAll('.film canvas')].map(c => c.getContext('2d').getImageData(120, 120, 1, 1).data);
        return old[2] > 240 && fresh[1] > 240 && window.__game.flashes === 3;
      })) throw new Error('reunion did not keep the chosen frame');
    }
  }
}

// 깃든 상태 검사 (8차): 짧게, 깃든 화면만
const renderer = flag('gpu')
  ? ['--enable-gpu', ...(process.platform === 'win32' ? ['--use-gl=angle', '--use-angle=d3d11'] : [])]
  : ['--use-gl=angle', process.env.SWIFTSHADER_WEBGL_ONLY === '1' ? '--use-angle=swiftshader-webgl' : '--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
const browserArgs = [...renderer, '--ignore-gpu-blocklist', '--no-sandbox'];

async function startGame(p, touch) {
  if (process.env.GITHUB_ACTIONS === 'true') {
    const ok = await p.evaluate(t => __game.env.quality === 'low' && !__game.renderer.shadowMap.enabled &&
      document.body.classList.contains('mb-touch') === t, !!touch);
    if (!ok) throw Error('Expected low graphics with the requested input mode');
  }
  // A DOM click also succeeds below a non-scrollable viewport.
  const start = p.locator('#start');
  await start.waitFor({ state: 'visible' });
  await start.scrollIntoViewIfNeeded();
  const visible = await start.evaluate(el => {
    const r = el.getBoundingClientRect();
    return r.top >= 0 && r.left >= 0 && r.bottom <= innerHeight && r.right <= innerWidth &&
      el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
  });
  if (!visible) throw Error('Start button is clipped or covered');
  if (touch) await start.tap(); else await start.click();
  // Only reduce the WebGL buffer on software runners. CSS sizes and DPR stay intact.
  if (quality && process.env.CI) await p.evaluate(() => window.__game.renderer.setPixelRatio(.5));
}

async function runPoss(pw, vp, lang) {
  const [w, h, touch] = VPS[vp];
  const log = (...a) => console.log(`[${vp}]`, ...a);
  const b = await pw.chromium.launch({ args: browserArgs, executablePath: process.env.CHROMIUM_PATH });
  const ctx = await b.newContext({ reducedMotion: verify ? 'reduce' : 'no-preference', locale: lang === 'ko' ? 'ko-KR' : 'en-US', viewport: { width: w, height: h }, isMobile: touch, hasTouch: touch, deviceScaleFactor: touch ? 2 : 1 });
  await ctx.addInitScript(() => Object.defineProperty(navigator, 'webdriver', { get: () => false }));
  const p = await ctx.newPage();
  p.setDefaultTimeout(120000);
  await p.route('https://cdn.jsdelivr.net/**', r => r.fulfill({ status: 200, body: '', contentType: 'text/css' }));
  if (process.env.BOOT_TRACE) {
    p.on('pageerror', error => log('pageerror', error.message));
    p.on('console', m => { if (/^\[(spawn|citizen|npc-ui|named citizen)\]/.test(m.text())) log(m.text()); });
  }
  const res = { vp, samples: [] };
  try {
    if (verify) await prepareCitizen(p);
    if (vp === 'sland') await checkLandscapeStation(ctx);
    if (!verify && vp === 'sport') { await checkTransitPrompt(ctx); await checkWish(ctx); }
    await p.goto(gameUrl(touch, lang), { waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => window.__game && document.getElementById('start')?.style.display === 'block', null, { timeout: 120000 });
    if (!verify && vp === 'sport') {
      // 입력 도중 시민 카드를 다시 고르면 미완성 이름이 시작을 가로채지 않아야 한다.
      await p.locator('#ld-who [data-a="me"]').click();
      await p.locator('#ld-who input').fill('초안');
      await p.locator('#ld-who .wh-c').first().click();
      if (await p.locator('#ld-who input').isVisible()) throw new Error('Name input still active after picking a citizen');
    }
    // Landscape also has a real selection. A slow introduction is not
    // permission to switch to the first adult in the population.
    const selected = await p.evaluate(() => window.__bootSpawn?.u);
    if (!selected) throw new Error('no citizen selected');
    if (quality && await p.locator('html').getAttribute('lang') !== lang) throw Error('wrong page language');
    if (verify) {
      log(lang, 'start', selected);
      // Exercise DOM layout, game ticks and HUD input. WebGL rendering has
      // its own boot and performance checks against this same build.
      await p.evaluate(() => {
        const g = window.__game;
        g.renderer.render = (_scene, camera) => camera.updateMatrixWorld();
        // The layout suite never draws the 3D scene. Avoid compiling its
        // shaders a second time after the real WebGL boot check.
        g.renderer.compileAsync = async () => {};
        g.renderer.compile = () => new Set();
      });
    }
    await startGame(p, touch);
    await p.evaluate(PAGE, verify);
    if (verify) await p.evaluate(checkHudPolicy);
    const setTag = tg => p.evaluate(x => { window.__uo.tag = x; }, tg);
    const sample = async tag => {
      if (verify) {
        log(lang, tag, Math.round((Date.now() - t00) / 1000) + 's');
        await p.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
      }
      const bs = await p.evaluate(tg => { window.__uo.tag = tg; return window.__uo.scan(); }, tag);
      const cov = await p.evaluate(bs => window.__uo.cover(bs), bs);
      res.samples.push({ tag, n: bs.length, cov });
      if (quality && !await p.locator('#loading').isVisible()) await auditDesign(p, tag, touch, res);
      if (shots) await p.screenshot({ path: path.join(shots, `${vp}_${tag}.png`) }).catch(() => {});
    };
    // 소개 카드가 늦더라도 시작할 때 골랐던 시민을 그대로 확인한다.
    await setTag('poss-card');
    const choose = '#koop-me.on button.y';
    const card = await p.waitForFunction(sel => document.querySelector(sel), choose, { timeout: 90000, polling: 250 }).then(() => true, () => false);
    // liveAs installs controls before the introduction. Even when the card arrives
    // in the second window we must confirm it before sampling the walking HUD.
    const ok = await p.waitForFunction(([id, sel]) => {
      const n = window.__game?.npc?.life?.n;
      const btn = document.getElementById('npc-life-btn');
      return n?.uuid === id && !!btn?.onclick && !!btn.textContent && !!document.querySelector(sel);
    }, [selected, choose], { timeout: 30000, polling: 250 }).then(() => true, () => false);
    if (!ok) {
      const state = await p.evaluate(id => ({
        same: window.__game.npc?.life?.n?.uuid === id,
        control: !!document.getElementById('npc-life-btn')?.onclick,
        frames: window.__game.worldFrames, card: !!document.querySelector('#koop-me.on'),
        loading: document.getElementById('loading')?.style.display,
        loaded: !!window.__game.npc, possessed: !!window.__game.npc?.life?.n,
      }), selected);
      throw new Error('possession did not start for selected citizen ' + JSON.stringify(state));
    }
    await p.waitForFunction(sel => {
      const button = document.querySelector(sel);
      return button?.checkVisibility({ visibilityProperty: true, opacityProperty: true }) &&
        getComputedStyle(button.closest('#koop-me')).opacity === '1' &&
        getComputedStyle(button.closest('dialog')).opacity === '1';
    }, choose, { timeout: 30000 });
    await sample('poss-card');
    await p.keyboard.press('/');
    await p.keyboard.press('Tab');
    if (!await p.evaluate(() => document.activeElement === document.querySelector('#koop-me button:last-child') &&
      !document.querySelector('#sw-srch.open'))) throw Error('intro lost keyboard focus');
    await p.keyboard.press('Shift+Tab');
    const frame = await p.evaluate(([id, sel]) => {
      if (window.__game.npc.life?.n?.uuid !== id) throw Error('citizen changed before confirmation');
      window.__uo.press(sel);
      return window.__game.worldFrames;
    }, [selected, choose]);
    res.how = (card ? 'card' : 'late card') + ' at frame ' + frame;
    if (verify) {
      // The UI checks wait for live controls and world frames. Limit background
      // simulation while Playwright drives the DOM on CPU-only runners.
      if (process.env.CI) await p.evaluate(() => { window.__game.st.fpsCap = 8; });
      await checkJourney(p, touch, sample);
      if (!touch) await checkClockAndNews(p);
    } else { await walkWithCitizen(p, touch, sample, setTag, selected, res, log); await checkHeads(p, sample); }
    const r = await p.evaluate(() => ({ ov: [...window.__uo.seen.values()], off: [...window.__uo.off.values()], notes: [...window.__uo.notes.values()], cut: [...window.__uo.cut.values()] }));
    res.overlaps = r.ov; res.off = r.off; res.cut = r.cut; res.notes = r.notes;
  } catch (e) { res.error = String(e.stack || e).slice(0, 620); }
  await b.close();
  res.sec = Math.round((Date.now() - t00) / 1000);
  log(`done in ${res.sec} s`, res.error || '');
  return res;
}

async function walkWithCitizen(p, touch, sample, setTag, selected, res, log = console.log) {
    await p.waitForTimeout(6000);
    await p.evaluate(() => { window.__uo.shown('#npc-life-btn'); window.__uo.shown('#hud'); });
    await sample('poss');
    await setTag('poss-walk'); await p.keyboard.down('KeyW');
    try {
      // Software rendering can take the entire key hold to draw a single frame.
      const f = await p.evaluate(() => window.__game.worldFrames);
      await Promise.all([p.waitForTimeout(3000), p.waitForFunction(start =>
        window.__game.worldFrames > start && window.__game.keys.has('KeyW'), f, { polling: 250, timeout: 30000 })]);
      console.log('[walk] frames', f, await p.evaluate(() => window.__game.worldFrames));
    } finally { await p.keyboard.up('KeyW'); }
    await sample('poss-walk');
    // Exercise both the first-play guide and the wish that follows it.
    if (await p.locator('#god-vg').count()) throw Error('story started over the guide');
    const skip = p.locator('#ui-coach.open #uc-skip');
    // An arrival banner hides the guide while it is up. It must come back.
    await skip.waitFor({ state: 'visible', timeout: 60000 });
    if (touch) await skip.tap(); else await skip.click();
    await p.locator('#god-wish.min .chip').waitFor({ state: 'visible', timeout: 60000 });
    if (touch) {
      await p.locator('#mb-menu').tap();
      await p.locator('#ui-menu [data-t=quick]').tap();
      await p.locator('#ui-travel summary').tap();
      await p.locator('#ui-travel [data-k=KeyZ]').tap();
      await p.locator('#bigmap').waitFor({ state: 'visible' });
      if (await p.locator('#god-wish').isVisible()) throw Error('wish covers destination map');
      await p.locator('#bigmap .map-x').tap();
      await p.locator('#god-wish.min .chip').waitFor({ state: 'visible' });
    }
    // 생각 말풍선을 붙잡아 둔다 (긴 글로)
    await setTag('poss-think');
    // 말풍선이 스스로 자리를 고르면(box.say, 8차) 그 길로 띄우고, 없으면(예전 판) 글과 투명도를 직접 붙잡는다
    await p.evaluate(() => { const T = '부모님께 전화 한 통 드려야겠다.', box = document.getElementById('npc-life'); const f = () => { if (box?.say) box.say(T); else { const t = box?.querySelector('.th'); if (t) { t.textContent = '💭 ' + T; t.style.opacity = 1; } } }; f(); window.__uoTh = setInterval(f, box?.say ? 2000 : 100); });
    await p.waitForTimeout(1500); res.think = await p.evaluate(() => { const t = document.querySelector('#npc-life .th'), r = t?.getBoundingClientRect(); return t ? `${getComputedStyle(t).opacity === '0' || getComputedStyle(document.getElementById('npc-life')).visibility === 'hidden' ? 'hidden' : 'shown'} [${[r.left, r.top, r.right, r.bottom].map(Math.round)}]` : 'none'; });
    await sample('poss-think');
    await setTag('poss-think+toast'); await p.evaluate(() => { const t = document.getElementById('toast'); if (t) { t.textContent = 'UI overlap check toast message while possessed'; t.style.opacity = 1; } });
    await p.waitForTimeout(700); await sample('poss-think+toast');
    await p.evaluate(() => { const t = document.getElementById('toast'); if (t) t.style.opacity = 0; }); await p.waitForTimeout(500);
    // 소원 알약 누르기 (펼침)
    await setTag('poss-wish');
    // The returning HUD can still be fading in after the toast. Use the
    // same visibility rule as press(), then check coverage at the tap.
    await p.waitForFunction(() => document.querySelector('#god-wish.min .chip')
      ?.checkVisibility({ opacityProperty: true, visibilityProperty: true }),
      null, { timeout: 15000 });
    res.wish = await p.evaluate(() => {
      window.__uo.press('#god-wish.min .chip');
      return document.querySelector('#god-wish .chip').getAttribute('aria-expanded') === 'true';
    });
    if (!res.wish) throw Error('wish panel did not expand');
    await p.waitForTimeout(1000); await sample('poss-wish');
    await p.evaluate(() => window.__uo.press('#god-wish:not(.min) .hd')); await p.waitForTimeout(600); // 접기 단추
    // 장소 카드 누르기 (자세히)
    await setTag('poss-hud');
    res.hudTxt = await p.evaluate(touch => {
      const u = window.__uo;
      if (touch) {
        u.press('#where');
        // The floating thought yields to other cards. It must still be readable
        // inside the place card, even if the next frame misses its auto-close.
        if (!u.shown('#hud.xp #hud-th').textContent.trim()) throw Error('empty thought in place card');
        u.scan();
      }
      return u.shown('#hud').innerText.replace(/\s+/g, ' ').slice(0, 300);
    }, touch);
    await p.waitForTimeout(800); await sample('poss-hud');
    await setTag('poss-hud+toast'); await p.evaluate(() => { const t = document.getElementById('toast'); if (t) { t.textContent = 'UI overlap check toast message with the place card open'; t.style.opacity = 1; } });
    await p.waitForTimeout(700); await sample('poss-hud+toast');
    await p.evaluate(() => { const t = document.getElementById('toast'); if (t) t.style.opacity = 0; });
    const same = await p.evaluate(id => window.__game.npc.life?.n?.uuid === id, selected);
    if (!same) throw new Error('the selected citizen changed during the walk');
    await p.evaluate(() => clearInterval(window.__uoTh));
    if (touch) await checkModes(p, sample, setTag, res, log);
    if (quality) await checkHome(p, touch, sample);
}

// 24차 비평: 걷기 화면만 재서 차, 내린 뒤, 비행, 비행 중 검색 도착의 겹침(소원 칩과 자동 운전, Follow와 장소 줄,
// 도착 배너와 장소 줄, 장면 카드와 날기 버튼, 화면 밖 알림)을 놓쳤다. 폰에서 그 모드마다 핵심 조작과 카드의 상자를 하나씩 잰다.
// 차는 걷는 화면에서 보이는 버튼 한 번으로 불러 탄다.
const MODE_BOXES = '#god-wish.min .chip,#god-wish.min .duo,#god-vg,#npc-life-btn,#spd-w,#city-banner,#nw-pill,#ui-clock,#toast,#mb-root button,#mb-ctx > *,#mb-drive-mode,#use-more,#use-action,#where,#mini,#mb-top button';
const modeScan = sel => {
  const W = innerWidth, H = innerHeight, bs = [], u = window.__uo, t = Math.round((performance.now() - u.t0) / 100) / 10;
  for (const e of document.querySelectorAll(sel)) {
    if (!e.getClientRects().length || !e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) || +getComputedStyle(e).opacity < .05) continue;
    const r = e.getBoundingClientRect(); if (r.width < 4 || r.height < 4) continue;
    bs.push({ e, k: e.id ? '#' + e.id : e.tagName.toLowerCase() + '.' + String(e.className).split(' ')[0], r: [r.left, r.top, r.right, r.bottom].map(Math.round), txt: (e.innerText || e.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim().slice(0, 30) });
  }
  let n = 0;
  for (const b of bs) if (b.r[0] < -4 || b.r[1] < -4 || b.r[2] > W + 4 || b.r[3] > H + 4) { n++; if (!u.off.has('mode ' + b.k)) u.off.set('mode ' + b.k, { k: b.k, r: b.r, txt: b.txt, t, tag: u.tag }); }
  for (let i = 0; i < bs.length; i++) for (let j = i + 1; j < bs.length; j++) {
    const a = bs[i], b = bs[j]; if (a.e.contains(b.e) || b.e.contains(a.e)) continue;
    const w = Math.min(a.r[2], b.r[2]) - Math.max(a.r[0], b.r[0]), h = Math.min(a.r[3], b.r[3]) - Math.max(a.r[1], b.r[1]);
    if (w <= 4 || h <= 4) continue;
    n++;
    const k = 'mode ' + [a.k, b.k].sort().join(' x ');
    if (!u.seen.has(k)) u.seen.set(k, { a: a.k, b: b.k, w, h, ar: a.r, br: b.r, at: a.txt, bt: b.txt, t, tag: u.tag });
  }
  return n;
};
async function checkModes(p, sample, setTag, res, log) {
  const mode = () => p.evaluate(() => window.__game.st.mode);
  const until = (m, timeout = 40000) => p.waitForFunction(x => window.__game.st.mode === x, m, { timeout, polling: 250 });
  const scan = async tag => { await setTag(tag); const n = await p.evaluate(modeScan, MODE_BOXES); await sample(tag); return n; };
  await p.evaluate(() => { const t = document.getElementById('toast'); if (t) t.style.opacity = 0; });
  // 26차 비평: 근처 행동 모드(body.nearby-mode, 밖에서 걸을 때)의 정리 규칙이 차 버튼을 숨겼다 (24차 고친 것이 되돌아감).
  //   근처 행동 줄(#use-action)이 떠 있는 걷기 화면에서도 차 버튼이 44px 이상, 맨 위, 다른 핵심 조작과 겹치지 않는지 본다
  await setTag('car-call');
  await p.waitForFunction(() => document.body.classList.contains('nearby-mode') && document.getElementById('explore-use'), null, { timeout: 30000, polling: 250 })
    .catch(() => { throw Error('nearby mode never started on foot'); });
  const carOk = () => p.evaluate(() => {
    const u = window.__uo, el = u.shown('#mb-btn-car'), r = el.getBoundingClientRect();
    if (r.width < 44 || r.height < 44) throw Error('car button smaller than 44 px on foot: ' + Math.round(r.width) + 'x' + Math.round(r.height));
    if (!el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))) throw Error('car button covered on foot');
  });
  await carOk();
  const fake = await p.evaluate(() => {
    const root = document.getElementById('explore-use'), b = document.getElementById('use-action');
    if (!root.hidden) return false; // a real nearby action is already on screen
    root.hidden = false; b.querySelector('span').textContent = 'Go into my home'; return true;
  });
  await p.waitForTimeout(300);
  await setTag('car-call+use'); await carOk();
  await p.evaluate(modeScan, MODE_BOXES); await sample('car-call+use');
  if (fake) await p.evaluate(() => { document.getElementById('explore-use').hidden = true; });
  await setTag('car-call');
  const t0 = Date.now();
  await p.locator('#mb-btn-car').tap();
  await until('drive');
  res.carMs = Date.now() - t0;
  await p.waitForTimeout(5000); await scan('car');
  if (!await p.locator('#spd-w').isVisible()) throw Error('no place line while driving');
  await p.locator('#mb-btn-car').tap(); await until('walk');
  await p.waitForTimeout(5000); await scan('after-exit');
  await p.locator('#mb-btn-fly').tap(); await until('fly');
  await p.waitForTimeout(5000); await scan('fly');
  // 비행 중 검색으로 다른 도시에 내린 뒤 0 ~ 10초 (도착 배너, 도착 알림)
  await p.evaluate(() => window.__game.searchTeleport('Busan Station'));
  for (let i = 0; i <= 4; i++) { await p.waitForTimeout(2500); await scan('search-landing'); }
  log('modes ok, car in', res.carMs, 'ms, mode', await mode());
}

// Forced status transitions are too short to sample reliably while driving.
// Reuse the shipping markup, panel CSS, renderer and overlap scanner.
async function checkPatrol(pw) {
  const b = await pw.chromium.launch({ args: browserArgs, executablePath: process.env.CHROMIUM_PATH });
  try {
    const page = await b.newPage();
    const html = fs.readFileSync('index.html', 'utf8');
    const module = 'data:text/javascript;base64,' + fs.readFileSync('src/traffic/wanted-hud.js').toString('base64');
    const labels = JSON.parse(fs.readFileSync('public/data/traffic-meta.json')).toast;
    const en = JSON.parse(fs.readFileSync('public/i18n/en.json'));
    await page.setContent(html.match(/<style>[\s\S]*?<\/style>/)[0] +
      html.slice(html.indexOf('<div id="hud"'), html.indexOf('<div id="hud-time"')) +
      '<div id="toast" class="glass" style="opacity: 1">Traffic notification</div>');
    await page.addStyleTag({ path: 'src/ui/map.css' });
    await page.addStyleTag({ path: 'src/mobile-touch.css' });
    await page.evaluate(PAGE);
    await page.evaluate(checkHudPolicy);
    const samples = [];
    for (const [width, height, touch] of [VPS.desk, VPS.land, VPS.port, VPS.sport, VPS.sland, [320, 568, true]]) {
      await page.setViewportSize({ width, height });
      const cov = await page.evaluate(async ({ module, touch, labels, en }) => {
        const { showWanted } = await import(module), u = window.__uo;
        const q = id => document.getElementById(id);
        document.body.className = touch ? 'mb-touch ' + (innerWidth > innerHeight ? 'mb-land' : 'mb-port') : '';
        q('spd-w').querySelector('.dn').textContent = 'Jongno';
        let hud = q('wanted'), max = 0;
        for (const drive of [false, true]) for (const english of [false, true]) {
          q('where').textContent = english && innerWidth === 390 && innerHeight === 664 ? 'Seongsu-dong, Seongdong-gu' : 'Jongno, Seoul';
          q('speed').style.display = drive ? 'block' : 'none';
          for (const state of ['wanted', 'stopOrder', 'processing', 'settled']) {
            const label = state === 'wanted' ? '' : labels[state];
            hud = showWanted(hud, state === 'settled' ? '' : '★★★★★', english ? en[label] : label, state === 'settled' ? 0 : 2);
            u.tag = [innerWidth, drive, english, state].join('/');
            const bs = u.scan();
            if (!bs.some(x => x.k === '#wanted') || !bs.some(x => x.k === '#toast')) throw Error('Missing status or notification');
            max = Math.max(max, u.cover(bs));
          }
          if (!showWanted(hud, '', '', 0).hidden) throw Error('stale wanted HUD');
        }
        return max;
      }, { module, touch, labels, en });
      samples.push({ tag: width + 'x' + height, cov });
    }
    const checks = await page.evaluate(() => ({ overlaps: [...window.__uo.seen.values()], off: [...window.__uo.off.values()], notes: [...window.__uo.notes.values()], cut: [...window.__uo.cut.values()] }));
    return { vp: 'patrol', samples, ...checks };
  } finally { await b.close(); }
}

// The outer HUD scan sees one group. Check its individual click targets while
// resizing with mouse input, including the breakpoints and the reported width.
async function checkClockAndNews(p) {
  const viewport = p.viewportSize();
  await p.locator('#hud-time #nw-pill').waitFor({ state: 'attached', timeout: 10000 });
  try {
    for (const width of [320, 390, 430, 431, 540, 641, 660, 661, 820, 1280]) {
      await p.setViewportSize({ width, height: 729 });
      await p.evaluate(() => {
        const news = document.getElementById('nw-pill'), wasHidden = news.hidden;
        // The news feed may be empty at the time of the check.
        news.hidden = false;
        try {
          const targets = ['#ui-clock', '#nw-pill', '#mini', '#topbar', '#life-pill'];
          const rects = targets.map(id => document.querySelector(id)?.getBoundingClientRect());
          for (let i = 0; i < 2; i++) {
            const a = rects[i];
            if (!a?.width || !a.height || a.left < 0 || a.right > innerWidth) throw Error(targets[i] + ' missing at ' + innerWidth);
            for (let j = i + 1; j < rects.length; j++) {
              const b = rects[j];
              if (b && a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom)
                throw Error(targets[i] + ' covers ' + targets[j] + ' at ' + innerWidth);
            }
          }
        } finally { news.hidden = wasHidden; }
      });
    }
  } finally { await p.setViewportSize(viewport); }
}

async function checkDesktopBars(p, sample) {
  await p.evaluate(() => document.exitPointerLock());
  const more = p.locator('#more-btn'), keys = p.locator('#keys-toggle');
  // Seven shared tools, the desktop car button (25차) and the More button. Secondary shortcuts stay collapsed.
  if (await p.locator('#topbar > .explore-tool:visible').count() !== 9 ||
      !await p.locator('#topbar > #net-btn').isVisible() || !await p.locator('#topbar > #car-btn').isVisible() ||
      await p.locator('#top-extra').isVisible() ||
      await p.locator('#keys .k-hint:visible').count() !== 1 ||
      await p.locator('#ui-tips').isVisible()) throw Error('desktop bars are not collapsed');
  await more.click();
  for (const id of ['fleet', 'race', 'quest', 'hub', 'oss']) {
    if (!await p.locator('#top-extra #' + id + '-btn').isVisible()) throw Error('missing shortcut ' + id);
  }
  await sample('desktop-more');
  await keys.click();
  if (await p.locator('#top-extra').isVisible()) throw Error('both desktop panels are open');
  for (const cat of ['move', 'fly', 'env', 'ctrl', 'world']) {
    const tab = p.locator('#keys-pop [data-cat="' + cat + '"]');
    await tab.click();
    if (await tab.getAttribute('aria-pressed') !== 'true' || !await p.locator('#keys-list .kp-item').first().isVisible())
      throw Error('missing key bindings for ' + cat);
  }
  await sample('desktop-keys');
  await p.keyboard.press('Escape');
  if (await p.locator('#ui-menu').isVisible() || await p.locator('#keys-pop').isVisible())
    throw Error('Escape did not dismiss just the shortcuts');
}

// A programmatic click can pass even when the cursor is captured or the HUD
// covers the minimap. Exercise both live hit areas before leaving Seoul.
async function checkMapTravel(p, touch) {
  const activate = selector => touch ? p.locator(selector).tap() : p.locator(selector).click();
  const from = await p.evaluate(() => {
    if (document.pointerLockElement) throw Error('Cursor captured without a request');
    const {x, z} = window.__game.st.pos;
    return {x, z};
  });
  await activate('#mini');
  await p.locator('#bigmap[open] #bigc').waitFor({state: 'visible'});
  if (!await p.locator('#map-fast').isChecked()) throw Error('Minimap should open in teleport mode');
  if (quality) {
    await activate('label:has(#map-details)');
    await activate('#bigmap .map-shortcuts');
    await activate('#map-chips button:first-child');
    await p.locator('#ui-place[open] #up-route').waitFor();
    const modes = p.locator('#bigmap .map-action');
    if (await modes.isVisible()) throw Error('Map instructions under the place card');
    await activate('#up-close');
    if (!await modes.isVisible() || !await p.locator('#map-details').isChecked())
      throw Error('Lost the directions and save mode');
    await activate('#bigmap .map-x');
    await activate('#mini');
    if (!await p.locator('#map-fast').isChecked()) throw Error('Reopening should reset to teleport');
  }
  // The new map centres on the player. Pick an unobscured spot away from that marker.
  const pt = await p.locator('#bigc').evaluate(canvas => {
    for (const a of [.64, .36, .55]) {
      const x = Math.round(innerWidth * a), y = Math.round(innerHeight * .55);
      if (document.elementFromPoint(x,y) === canvas) return {x,y};
    }
  });
  if (!pt) throw Error('No reachable destination on the map');
  // Hold only the first destination's terrain. A real click on a second
  // location must not wait for it or jump back when its tiles finally arrive.
  const previous = quality && await p.evaluateHandle(() => {
    const {streamer, safeTeleport, manifest: {origin}} = window.__game;
    const load = streamer.ensureInitial;
    let release;
    streamer.ensureInitial = () => new Promise(done => { release = done; });
    try {
      const trip = safeTeleport((129.0596 - origin.lon) * origin.kx, (origin.lat - 35.1577) * origin.kz);
      if (!release) throw Error('Expected to load terrain outside Seoul');
      return async () => { release(); return trip; };
    } finally {
      streamer.ensureInitial = load;
    }
  });
  if (touch) await p.touchscreen.tap(pt.x, pt.y);
  else await p.mouse.click(pt.x, pt.y);
  await p.waitForFunction(({x, z}) => {
    const {st, map} = window.__game;
    return !map.bigOpen && !document.pointerLockElement && !document.getElementById('ui-place').open &&
      Math.hypot(st.pos.x - x, st.pos.z - z) > 1;
  }, from, {timeout: 30000});
  if (previous) {
    const kept = await previous.evaluate(async finish => {
      const {st} = window.__game, arrival = st.tpFrom;
      return await finish() === false && st.tpFrom === arrival;
    });
    await previous.dispose();
    if (!kept) throw Error('Late terrain replaced the last map choice');
  }
}

// 28차 비평: 큰 창 여섯(My life, Friends, Quests, Search, 메뉴, 큰 지도)을 차례로 열고, 서울 밖처럼 긴 지금 장소 글을 넣어 머리 줄을 잰다 (__uo.heads)
const LONG_HERE = 'Sujin 1-dong, Sujeong-gu, Seongnam-si, Gyeonggi (수진1동 수정구 성남시 경기)';
async function checkHeads(p, sample) {
  // 검색 창은 목록 첫 줄을 미리 볼 때 큰 창이 된다 (public/app-ext/search.js previewRow)
  const tool = i => `() => document.getElementById('topbar').querySelectorAll('.explore-tool')[${i}]?.click()`;
  const open = [
    ['life', tool(0), '#life-win.world', '#life-win .lf-x'],
    ['people', tool(1), '#npc-drawer .npc-shell.world', '#npc-drawer #ni-close'],
    ['quests', tool(2), '#quest-modal .qpanel.world', '#quest-modal .qclose'],
    ['search', tool(3), '#sw-srch .sw-card.world', '#sw-srch #sw-x'],
    ['menu', '() => window.__game.ensureUi().then(ui => ui.open(\'set\'))', '#ui-menu .ui-card.world', '#ui-menu .ui-x'],
    ['map', '() => window.__game.map.toggleBig()', '#bigmap .map-panel.world', '#bigmap .map-x'],
  ];
  const shut = x => p.evaluate(x => { const b = document.querySelector(x); if (b?.checkVisibility()) b.click(); }, x);
  for (const [tag, fn, sel, x] of open) {
    await p.evaluate(`(${fn})()`);
    const full = t => p.waitForFunction(s => document.querySelector(s + ' .world-head')?.checkVisibility(), sel, { timeout: t }).then(() => true, () => false);
    let ok = await full(tag === 'search' ? 15000 : 45000);
    if (!ok && tag === 'search') { await p.locator('#sw-srch input').first().fill('서울역').catch(() => {}); ok = await full(45000); } // 목록 첫 줄을 미리 보면 큰 창이 된다
    if (!ok) { console.log('[heads] ' + tag + ' did not open as a full window'); await shut(x); await p.waitForTimeout(600); continue; }
    // 장소판 글을 길게 두고 창 틀 속성을 바꿔 머리 장소 글을 다시 채우게 한다 (screens.js fillHere)
    await p.evaluate(([s, t]) => { const w = document.getElementById('where'); if (w) w.textContent = t; const box = document.querySelector(s).closest('dialog,[id]'); box.classList.toggle('uo-here'); box.classList.toggle('uo-here'); }, [sel, LONG_HERE]);
    await p.waitForTimeout(300); await p.evaluate(() => { window.__uo.headNow = 1; }); await sample('head-' + tag); await p.evaluate(() => { window.__uo.headNow = 0; });
    await shut(x);
    await p.waitForFunction(s => !document.querySelector(s + ' .world-head')?.checkVisibility({ visibilityProperty: true, opacityProperty: true }), sel, { timeout: 15000 }).catch(() => console.log('[heads] ' + tag + ' did not close'));
    await p.waitForTimeout(600);
  }
}

async function runVp(pw, vp, lang) {
  if (vp === 'patrol') return checkPatrol(pw);
  if (VPS[vp][3]) return runPoss(pw, vp, lang);
  const [w, h, touch] = VPS[vp];
  const log = (...a) => console.log(`[${vp}]`, ...a);
  const b = await pw.chromium.launch({ args: browserArgs, executablePath: process.env.CHROMIUM_PATH });
  const ctx = await b.newContext({ locale: lang === 'ko' ? 'ko-KR' : 'en-US', viewport: { width: w, height: h }, isMobile: touch, hasTouch: touch, deviceScaleFactor: touch ? 2 : 1 });
  const p = await ctx.newPage();
  p.setDefaultTimeout(120000);
  await p.route('https://cdn.jsdelivr.net/**', r => r.fulfill({ status: 200, body: '', contentType: 'text/css' }));
  const res = { vp, samples: [] };
  try {
    await p.goto(gameUrl(touch, lang), { waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => window.__game && document.getElementById('start')?.style.display === 'block', null, { timeout: 120000 });
    if (quality && await p.locator('html').getAttribute('lang') !== lang) throw Error('wrong page language');
    await startGame(p, touch);
    await p.evaluate(PAGE);
    const t0 = Date.now();
    const at = async s => { const d = s * 1000 - (Date.now() - t0); if (d > 0) await p.waitForTimeout(d); };
    const sample = async tag => {
      const bs = await p.evaluate(tg => { window.__uo.tag = tg; return window.__uo.scan(); }, tag);
      const cov = await p.evaluate(bs => window.__uo.cover(bs), bs);
      res.samples.push({ tag, n: bs.length, cov });
      if (quality && !await p.locator('#loading').isVisible()) await auditDesign(p, tag, touch, res);
      if (shots) await p.screenshot({ path: path.join(shots, `${vp}_${tag}.png`) }).catch(() => {});
    };
    const setTag = tg => p.evaluate(x => { window.__uo.tag = x; }, tg);
    for (const s of times) {
      // 40초 전후로 3초 걷기 (앞으로 W)
      if (s >= 40 && !res.walked) { await at(s - 4); await setTag('walk'); await p.keyboard.down('KeyW'); await p.waitForTimeout(3000); await p.keyboard.up('KeyW'); res.walked = 1; }
      await at(s); await setTag(s + 's'); await sample(s + 's');
    }
    // 강제 상태: 알림 (__game에 toast가 없어 #toast를 main.js처럼 직접 띄운다)
    await setTag('toast'); await p.evaluate(() => { const t = document.getElementById('toast'); if (t) { t.textContent = 'UI overlap check toast message'; t.style.opacity = 1; } });
    await p.waitForTimeout(500); await sample('toast');
    await p.evaluate(() => { const t = document.getElementById('toast'); if (t) t.style.opacity = 0; }); await p.waitForTimeout(800);
    // 권능 카드: 느린 화면에서도 검사하는 동안 떠 있게 붙잡아 둔다
    await setTag('power');
    await p.evaluate(() => import(new URL('god/god.js', document.baseURI).href).then(m => { m.wake('fix', 1); window.__uoHold = setInterval(() => document.getElementById('god-wake')?.classList.add('on'), 100); }).catch(() => {}));
    await p.waitForTimeout(900); await sample('power');
    await p.evaluate(() => { clearInterval(window.__uoHold); document.getElementById('god-wake')?.remove(); }); await p.waitForTimeout(800);
    if (quality) {
      await checkWalk(p, touch);
      await checkStation(p, false);
    }
    // 폰 열기, 닫기
    await setTag('phone');
    await p.evaluate(() => document.getElementById(document.body.classList.contains('mb-touch') ? 'mb-phone' : 'phone-btn')?.click());
    /* 폰 모듈은 처음 누를 때 불러온다: 소프트웨어 렌더러에서는 몇 초 걸려서, 열릴 때까지 기다린 뒤 잰다 */
    /* 5차: 폰이 열린 것을 확인한 뒤 재고, 📱 단추로 닫아 닫힌 것을 확인한 뒤 잰다 (늦게 열린 폰을 '닫힌 뒤'로 재던 것) */
    const phOn = () => p.evaluate(() => !!document.getElementById('ph')?.classList.contains('on'));
    const phOpened = await p.waitForFunction(() => document.getElementById('ph')?.classList.contains('on'), null, { timeout: 15000 }).then(() => true, () => false);
    await p.waitForTimeout(1000); await sample(phOpened ? 'phone' : 'phone-not-opened');
    for (let i = 0; i < 3 && await phOn(); i++) {
      await p.evaluate(() => document.getElementById(document.body.classList.contains('mb-touch') ? 'mb-phone' : 'phone-btn')?.click());
      await p.waitForFunction(() => !document.getElementById('ph')?.classList.contains('on'), null, { timeout: 4000 }).catch(() => {});
    }
    const phStuck = await phOn(); if (phStuck) res.phoneStuck = 1;
    if (quality) await p.locator('#ph:is(.pending,.stowing)').waitFor({ state: 'detached', timeout: 15000 });
    await p.waitForTimeout(1200); await setTag('phone-closed'); await sample(phStuck ? 'phone-still-open' : 'phone-closed');
    if (quality) {
      if (!phOpened || phStuck) throw Error('phone did not open and close');
      await checkWalk(p, touch);
    }
    // 메뉴 탭 4개 (창 안 겹침), 큰 지도, 지도 위에서 E (창 둘 금지)
    await p.evaluate(() => document.getElementById(document.body.classList.contains('mb-touch') ? 'mb-menu' : 'menu-btn')?.click());
    await p.waitForTimeout(800);
    for (const t of ['quick', 'places', 'set', 'help']) {
      await setTag('menu-' + t); await p.evaluate(x => document.querySelector(`#ui-menu .ui-tabs [data-t="${x}"]`)?.click(), t);
      await p.waitForTimeout(700);
      if (quality) await p.locator('#ui-menu.open [data-p="' + t + '"]:not([hidden])').waitFor({ timeout: 10000 });
      await sample('menu-' + t);
    }
    await p.evaluate(() => document.querySelector('#ui-menu .ui-x')?.click()); await p.waitForTimeout(600);
    if (quality) await checkWalk(p, touch);
    if (!touch) await checkDesktopBars(p, sample);
    await setTag('map');
    if (touch) await p.evaluate(() => document.getElementById('mini')?.click()); else { await p.evaluate(() => document.getElementById('c')?.focus()); await p.keyboard.press('KeyM'); }
    if (quality) await p.locator('#bigmap').waitFor({ timeout: 10000 });
    await p.waitForTimeout(1500); await sample('map');
    if (!touch) { await setTag('map+E'); await p.keyboard.press('KeyE'); await p.waitForTimeout(800); await sample('map+E'); }
    if (await p.evaluate(() => document.getElementById('bigmap')?.style.display === 'flex')) { if (touch) await p.evaluate(() => document.getElementById('mini')?.click()); else await p.keyboard.press('KeyM'); }
    await p.waitForTimeout(800);
    if (quality) await checkWalk(p, touch);
    if (quality) await checkScreens(p, touch, sample);
    // 차 타고 내리기
    await setTag('car');
    // F can now select a different nearby action. Use the explicit vehicle command.
    // 25차 비평: 데스크톱은 위 막대의 차 단추 한 번 (가려지지 않았는지, 몇 ms에 운전이 되는지도 본다)
    if (touch) {
      await p.locator('#mb-menu').click();
      await p.locator('#ui-menu [data-t=quick]').click();
      if (!await p.locator('#ui-travel').evaluate(e => e.open)) await p.locator('#ui-travel summary').click();
      await p.locator('#ui-travel [data-a=vehicle]').click();
    } else {
      res.carMs = await p.evaluate(() => new Promise((ok, no) => {
        const el = document.getElementById('car-btn'), r = el?.getBoundingClientRect();
        if (!r?.width || !el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))) return no(Error('desktop car button hidden or covered'));
        const t0 = performance.now(); el.click();
        const tick = () => window.__game.st.mode === 'drive' ? ok(Math.round(performance.now() - t0)) : performance.now() - t0 > 15000 ? no(Error('car button did not start driving')) : setTimeout(tick, 100);
        tick();
      }));
      console.log(`[${vp}] desktop car button: driving in ${res.carMs} ms`);
    }
    await p.waitForFunction(() => window.__game.st.mode === 'drive');
    await p.waitForTimeout(3000); await sample('car');
    if (quality) {
      await checkDriving(p, touch, false);
      await checkStation(p, true);
    }
    // 5차: 운전 중 위치 한 줄(#spd-w)과 알림이 함께 뜬 때
    await setTag('car+toast'); await p.evaluate(() => { const t = document.getElementById('toast'); if (t) { t.textContent = 'UI overlap check toast message while driving'; t.style.opacity = 1; } });
    await p.waitForTimeout(500); await sample('car+toast');
    await p.evaluate(() => { const t = document.getElementById('toast'); if (t) t.style.opacity = 0; });
    if (quality) await checkRace(p, touch, sample);
    if (touch) await p.evaluate(() => document.getElementById('mb-btn-car')?.click()); else await p.keyboard.press('KeyF');
    await p.waitForTimeout(2000); await setTag('car-out'); await sample('car-out');
    if (quality) await checkWalk(p, touch);
    await setTag('map-travel'); await checkMapTravel(p, touch);
    // 18차 비평: 부산으로 옮기면 도시 퀴즈 카드가 PC 미니맵을 덮고, 폰에서는 지역 라디오 카드와 겹쳤다. 부산에서 두 카드를 띄워 잰다
    await setTag('busan');
    const inBusan = await p.evaluate(async () => { const g = window.__game, O = g.manifest.origin, x = (129.0596 - O.lon) * O.kx, z = -(35.1577 - O.lat) * O.kz; await g.safeTeleport(x, z, '부산'); return Math.hypot(g.st.pos.x - x, g.st.pos.z - z) < 3000; }).catch(() => false);
    await p.waitForFunction(() => document.getElementById('city-quiz') && document.getElementById('journey-radio'), null, { timeout: 40000 }).catch(() => {});
    // 첫 방문 장면(#city-cine)과 도착 배너(#city-banner, 5초)는 잠깐 화면 전체를 쓰는 연출이라 끝난 뒤에 잰다
    await p.waitForTimeout(1500);
    // 배너는 장면이 끝나고 0.65초 뒤에 뜨므로 2초 동안 둘 다 없을 때까지 기다린다
    await p.waitForFunction(() => { const w = window; if (document.querySelector('#city-cine.on, #city-banner.on')) w.__uoCalm = 0; else w.__uoCalm = (w.__uoCalm || 0) + 1; return w.__uoCalm >= 7; }, null, { timeout: 30000, polling: 300 }).catch(() => {});
    await p.waitForTimeout(800);
    await p.evaluate(() => { const t = document.getElementById('toast'); if (t) t.style.opacity = 0; });
    await p.evaluate(() => { const q = document.getElementById('city-quiz'), r = document.getElementById('journey-radio'); window.__uoHold2 = setInterval(() => {
      // A distance reward can arrive while the first city question is open.
      if (q && document.body.classList.contains('mb-land')) {
        const t = document.getElementById('toast');
        if (t) { t.textContent = 'Weekly challenge done. Travel 50 km to earn the weekly reward.'; t.style.opacity = 1; }
      }
      if (q && !q.classList.contains('on')) { if (!q.textContent.trim()) q.innerHTML = '<div class="qz-k">Busan quiz</div><div class="qz-q">Which of these markets or food alleys is in this city?</div><div class="qz-o"><button><kbd>1</kbd>Daein Market</button><button><kbd>2</kbd>Gupo Market</button><button><kbd>3</kbd>Yuseong Market</button></div><div class="qz-f">Answer with 1, 2, 3</div>'; q.classList.add('on'); }
      if (r && !r.classList.contains('on')) { if (!r.textContent.trim()) r.innerHTML = '<b>Busan local radio</b>Roads around here are quiet.<br>The weather is clear and chilly.'; r.classList.add('on'); } }, 100); });
    await p.waitForTimeout(900); await sample(inBusan ? 'busan' : 'busan-not-reached');
    await p.evaluate(() => { clearInterval(window.__uoHold2);
      const t = document.getElementById('toast');
      if (t && document.body.classList.contains('mb-land')) t.style.opacity = 0;
      document.getElementById('city-quiz')?.classList.remove('on'); document.getElementById('journey-radio')?.classList.remove('on'); });
    // 19차 비평: 제주(서귀포)에서 부산 라디오 카드가 남고, 길고양이 카드와 알림이 '일정 따라가기' 단추와 기분 알약을 덮었다. 제주로 옮겨 실제 카드 그대로 잰다
    await setTag('jeju');
    const inJeju = await p.evaluate(async () => { const g = window.__game, O = g.manifest.origin, x = (126.9425 - O.lon) * O.kx, z = -(33.4589 - O.lat) * O.kz; await g.safeTeleport(x, z, '제주'); return Math.hypot(g.st.pos.x - x, g.st.pos.z - z) < 3000; }).catch(() => false);
    await p.waitForTimeout(1500);
    await p.waitForFunction(() => { const w = window; if (document.querySelector('#city-cine.on, #city-banner.on')) w.__uoCalm = 0; else w.__uoCalm = (w.__uoCalm || 0) + 1; return w.__uoCalm >= 7; }, null, { timeout: 30000, polling: 300 }).catch(() => {});
    await p.waitForTimeout(800); await sample(inJeju ? 'jeju' : 'jeju-not-reached');
    await p.waitForTimeout(4000); await sample(inJeju ? 'jeju' : 'jeju-not-reached');
    // 5차: 비행 (변신 장면은 건너뛴다)
    await setTag('fly');
    if (touch) await p.evaluate(() => document.getElementById('mb-btn-fly')?.click()); else await p.keyboard.press('KeyG');
    await p.waitForTimeout(600); if (touch) await p.evaluate(() => dispatchEvent(new PointerEvent('pointerdown'))); else await p.keyboard.press('KeyX');
    await p.waitForFunction(() => window.__game?.st?.mode === 'fly', null, { timeout: 8000 }).catch(() => {});
    await p.waitForTimeout(2500); await sample('fly');
    // 28차: 큰 창 머리 (친구 창이 가까운 시민과 대화를 열므로 다른 단계 뒤 마지막에)
    if (!verify) await checkHeads(p, sample);
    const r = await p.evaluate(() => ({ ov: [...window.__uo.seen.values()], off: [...window.__uo.off.values()], notes: [...window.__uo.notes.values()], cut: [...window.__uo.cut.values()] }));
    res.overlaps = r.ov; res.off = r.off; res.cut = r.cut; res.notes = r.notes;
    if (!touch) await checkClockAndNews(p);
  } catch (e) { res.error = String(e.stack || e).slice(0, 620); }
  await b.close();
  res.sec = Math.round((Date.now() - t00) / 1000);
  log(`done in ${res.sec} s`, res.error || '');
  return res;
}

const pw = await loadPw();
for (const lang of languages) {
  const results = [];
  if (!flag('parallel')) { for (const v of vps) results.push(await runVp(pw, v, lang)); }
  else results.push(...await Promise.all(vps.map(v => runVp(pw, v, lang))));
  summarize(results, lang);
}
server?.close();

function summarize(results, lang) {
  if (quality) {
    for (const r of results) {
      if (!r.error && r.vp !== 'patrol' && !r.controls) r.error = 'No controls measured';
    }
    reportQuality(results, lang);
  }
  let fail = 0;
  const suite = quality ? 'UI quality (' + lang + ')' : 'ui overlap';
  console.log('\n== ' + suite + ' check ==');
  for (const r of results) {
    const [w, h] = VPS[r.vp];
    if (r.error) { fail++; console.log(`[${r.vp} ${w}x${h}] ERROR ${r.error.split('\n')[0]}`); continue; }
    const cov = r.samples.map(s => `${s.tag}:${s.cov}%`).join(' ');
    const covMax = Math.max(...r.samples.filter(s => !/phone(-not-opened|-still-open)?$/.test(s.tag)).map(s => s.cov));
    if (r.phoneStuck) console.log(`[${r.vp}] warn: the phone did not close with its button, the phone-closed sample was skipped`);
    if (!verify && r.how) console.log(`[${r.vp}] possessed via ${r.how}, wish pill ${r.wish ? 'yes' : 'no'}, thought bubble ${r.think}, place card: ${r.hudTxt || ''}`);
    console.log(`[${r.vp} ${w}x${h}] overlaps ${r.overlaps.length}, off-screen ${r.off.length}, cut text ${(r.cut || []).length} (warn), HUD coverage max ${covMax}% (${cov})`);
    for (const o of r.overlaps) console.log(`  OVERLAP @${o.t}s (${o.tag}) ${o.a} [${o.ar}] "${o.at}" x ${o.b} [${o.br}] "${o.bt}" by ${o.w}x${o.h}px`);
    for (const o of r.notes || []) console.log(`  warn PANEL (${o.tag}) ${o.a} x ${o.b} by ${o.w}x${o.h}px`);
    for (const o of r.off) console.log(`  OFFSCREEN @${o.t}s (${o.tag}) ${o.k} [${o.r}] "${o.txt}"`);
    for (const o of r.cut || []) console.log(`  warn CUT @${o.t}s (${o.tag}) ${o.k} "${o.txt}" ${o.sw}px in ${o.cw}px`);
    // 20차 비평: 폰 시작 화면 장소 카드의 목적지(.hm-p)가 13/297 px('0m ↑,...'), 일과 이름(.hm-t)이 73/87 px. 목적지가 반 넘게, 이름이 30% 넘게 잘리면 실패
    const hard = (r.cut || []).filter(o => o.k === 'span.hm-p' && (o.cw < 48 || o.cw < o.sw * .5) || o.k === 'span.hm-t' && o.cw < o.sw * .7);
    for (const o of hard) console.log(`  CUT (fail) @${o.t}s (${o.tag}) ${o.k} "${o.txt}" ${o.sw}px in ${o.cw}px`);
    fail += r.overlaps.length + r.off.length + hard.length;
  }
  console.log(`total ${Math.round((Date.now() - t00) / 1000)} s`);
  if (flag('json')) console.log(JSON.stringify(results));
  if (fail) { console.log(`[FAIL] ${suite}: ${fail}건`); process.exitCode = 1; return; }
  console.log(quality ? '[PASS] ' + suite + ': no blocking failures' : '[PASS] ui overlap: 0건');
}
