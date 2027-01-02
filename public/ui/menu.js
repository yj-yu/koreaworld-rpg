// 공용 게임 메뉴(Esc), 설정, 도움말, 내 장소, 첫 방문 가이드. 마크업은 index.html(#ui-menu, #ui-coach), 스타일은 ui.css.
// 다른 기능 연결: __game.ui.addHelp(제목, [[설명, 키]]), __game.ui.addBusy(() => 내 창 열림 여부)
import { frameGuard, frameMeter } from '../lib/frame-guard.js';
import { weakChip } from '../lib/weak-chip.js';
import { levelInfo } from '../god/levels.js';
import { nextStreak, alive, streakWon, WARP, GO } from '../lib/streak.js';
import { reopen, LEAST, PIXELS } from '../lib/lite.js';
import { graphicsChoice } from '../lib/graphics-choice.js';
const LS = 'seoulworld.ui.v1', LP = 'seoulworld.lastpos.v1', D = document, $ = id => D.getElementById(id);
const ld = k => { try { return JSON.parse(localStorage.getItem(k)); } catch {} };
const sv = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const esc = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const DEF = { q: '', sens: 1, inv: 0, zoom: 100, mini: 1, mup: 0, dock: 1, tips: 1, guide: 0, snd: 0, fx: 1, bus: 0, oss: 'all', places: [] };
const MAXP = 12, MV = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];

export function createUi({ st, keys, env, map, toast, safeTeleport, nearestRoad, toLL, toXZ, anyOpen, P, snap, getPerson }) {
  const touch = D.body.classList.contains('mb-touch'), desktop = window.__koopApp === 'desktop';
  const defaultFps = touch && !desktop ? 30 : 60;
  const s = { ...DEF, ...ld(LS) }, busy = [anyOpen], hosted = [], extra = [], root = $('ui-menu'), coach = $('ui-coach');
  // Older saves always wrote bat, even when the player never touched it.
  if (s.fps !== 30 && s.fps !== 60) s.fps = s.bat ? 30 : defaultFps;
  delete s.bat;
  const save = () => sv(LS, s), where = () => $('where')?.textContent.trim() || '';
  const here = () => { const [a, o] = toLL(P.x, P.z); return { lat: +a.toFixed(5), lon: +o.toFixed(5) }; };
  const press = (code, shiftKey) => { for (const t of ['keydown', 'keyup']) dispatchEvent(new KeyboardEvent(t, { code, shiftKey, key: code === 'Slash' ? '/' : code, bubbles: true })); };
  const active = f => { try { return !!f(); } catch { return false; } };
  const isBusy = () => busy.some(active) || hosted.some(item => active(item.fn));
  let tab = 'quick', isOpen = false, sndP = null, fxP = null;

  function apply() {
    st.sens = s.sens; st.invY = !!s.inv; st.fpsCap = s.fps;
    D.body.classList.toggle('ui-z', s.zoom !== 100); D.body.style.setProperty('--uiz', s.zoom / 100);
    st.miniUp = s.mup; st.busReal = !!s.bus;
    $('mini')?.classList.toggle('map-off', !s.mini);
    if ($('keys')) $('keys').style.display = s.dock ? '' : 'none';
    // 도시 거리 소리(journey/city-sounds.js, 합성음): 켤 때만 불러옴, 기본 꺼짐
    if (s.snd || sndP) (sndP ||= import('../journey/city-sounds.js').then(m => m.createCitySounds({ P, st, toXZ }))).then(c => c.set(!!s.snd)).catch(() => {});
    // 효과음(sfx/sfx.js: 발소리, 비, 엔진, 충돌): 기본 켜짐, 켤 때만 불러옴
    if (s.fx || fxP) (fxP ||= import('../sfx/sfx.js').then(m => m.createSfx())).then(c => c.set(!!s.fx)).catch(() => {});
  }
  // 맥/PC 앱은 따로 고르지 않았으면 최고화질로 시작하고, 끊기면 아래 자동 규칙이 한 단계씩 낮춘다
  const levels = ['high', 'med', 'low'];
  if (desktop) levels.push('ultra');
  if (!touch) levels.push('cinematic');
  // A weak integrated chip (Intel HD or UHD, not Iris or Arc) opens on Low: on one (UHD 770, 1886 x 1020) High ran at
  // 5 to 8 fps and Low at 11 (graphics judge, 2026-12-23). The guard then lowers resolution further if needed;
  // the menu still offers every preset, and a chosen one is kept.
  const weakGpu = !touch && weakChip(window.__game?.renderer);
  const defaultQuality = touch || weakGpu ? 'low' : desktop ? 'ultra' : 'high';
  // The lowest preset (lib/lite.js) is Low with a cap on pixels, plain shaders and a small city, fixed when the page opens.
  const lite = !!globalThis.__koopLite;
  if (lite) s.q = 'lite'; else if (!levels.includes(s.q)) s.q = '';
  if (s.q || desktop || weakGpu) env.setQuality(lite ? 'low' : s.q || defaultQuality);
  // 끊김 보호 (lib/frame-guard.js): 몇 초 동안 느리면 CPU와 GPU 중 어느 쪽이 막혔는지 보고 한 단계씩 낮추고,
  // 한동안 여유가 있으면 거꾸로 되돌린다. 화질을 직접 고른 경우에는 반사 갱신만 늦춘다.
  let slowSaid = 0;
  const qDown = { ultra: 'high', high: 'med', med: 'low' }, aim = touch ? 28 : 33; // PC: a steady 37 to 45 fps keeps the chosen look; only clearly uneven play steps down
  const guard = frameGuard({ aim: lite ? 28 : aim, grace: 20, deep: lite, actions: {
    dpr(f) {
      const r = G()?.renderer; if (s.q && !lite && !touch || !r) return null; // a phone may blur a chosen preset a little, never leave it
      if (lite) {
        const was = r.getPixelRatio(), now = Math.max(Math.min(was, globalThis.__koopLite.cap?.() * Math.sqrt(LEAST / PIXELS) || .4), was * f); if (now >= was - .01) return null;
        r.setPixelRatio(now);
        return () => { if (Math.abs(r.getPixelRatio() - now) < .01) r.setPixelRatio(was); };
      }
      // The WebGPU renderer lowers the world's resolution itself. Far behind even so, the canvas shrinks too:
      // rebuilding and sharpening the full picture costs a fifth of the frame on a UHD 770.
      if (r.ownsPace) {
        const p = r.picture, was = p?.pixelRatio, now = Math.max(.8, was * f); if (!guard.far || !(now < was - .01)) return null;
        const before = p.limit; p.limit = now;
        return () => { if (p.limit === now) p.limit = before; };
      }
      // With the world drawn into its own targets only those shrink (app-ext/street-ao.js). Changing the canvas itself stops the Mac for 300 ms.
      if (r.worldPass) {
        const floor = guard.far || guard.half ? .6 : .75; // far behind (a weak integrated chip): a softer picture beats 5 fps. At half the screen's rate: it beats 30 where 60 is in reach, and is undone if not
        const full = r.getPixelRatio(), was = r.viewScale || 1, now = Math.max(floor / full, was * f); if (now >= was - .01) return null;
        r.viewScale = now;
        return () => { if (Math.abs(r.viewScale - now) < .001) r.viewScale = was; };
      }
      const was = r.getPixelRatio(), now = Math.max(guard.far || guard.half ? .6 : .75, was * f); if (now >= was - .01) return null;
      r.setPixelRatio(now);
      return () => { if (Math.abs(r.getPixelRatio() - now) < .01) r.setPixelRatio(was); };
    },
    reflect() {
      if (!['ultra', 'high', 'cinematic'].includes(env.quality)) return null;
      globalThis.__koopReflectSlow = 3;
      return () => { globalThis.__koopReflectSlow = 1; };
    },
    quality() {
      // Desktop never steps the preset by itself: on the reference Mac it stalled 1.4 s (shader rebuilds), took away shop
      // signs and shadows, and fps stayed the same because the CPU was the limit (graphics judge, 2026-12-22). Phones still may.
      // Exception: far behind with the GPU as the limit (an integrated chip at 5 fps on High): then the preset steps too.
      const was = env.quality, to = qDown[was]; if (s.q || !to || !touch && !guard.far) return null;
      // CPU bound: a lower preset still helps (shadows, detail ranges), its smaller resolution does not.
      const r = G()?.renderer, px = r?.getPixelRatio();
      env.setQuality(to, true); if (guard.cpuBound && px && r.getPixelRatio() < px) r.setPixelRatio(px);
      if (!slowSaid++) toast('⚙️ 화면이 끊겨 화질을 한 단계 낮췄습니다 (메뉴, 설정)'); // 알림은 한 번만
      return () => { if (env.quality === to && !s.q) env.setQuality(was); }; // not automatic: its resolution comes back too
    },
  } });
  if (globalThis.__koopLeaner) toast('📱 휴대폰 메모리가 모자라 먼 곳의 건물을 줄였습니다 (메뉴, 설정에서 화질을 고르면 되돌아갑니다)');
  // The guard judges the typical frame of each second (median gap and work), so a few loading or streaming
  // hitches do not count as a slow device. Those have their own fixes (zero-hitch, sliced jobs).
  // Still under 18 fps for 20 seconds after the guard had its turn: offer the lowest preset, once a visit. Never switched unasked,
  // because the page has to open again. Not for who chose a preset above Low.
  let crawl = 0, age = 0, lastSlow = 0;
  if (lite && s.lited === 1) { s.lited = 2; save(); if (!globalThis.__koopBack) toast('🪶 최저 화질로 열었습니다. 메뉴, 설정에서 언제든 바꿀 수 있습니다', true); }
  function offerLite(fps) {
    if (lite || crawl < 0 || !fps || navigator.webdriver && !/[?&]offer=1/.test(location.search)) return;
    // seconds by the clock: at one frame a second or less not every tick has a frame to judge
    const now = performance.now() / 1e3, dt = Math.min(5, now - (lastSlow || now)); lastSlow = now;
    if ((age += dt) < 45) return;
    if (s.q && s.q !== 'low') { crawl = 0; return; }
    if ((crawl = fps < 18 ? crawl + dt : 0) < 20 || isOpen || isBusy()) return;
    crawl = -1;
    showLite();
  }
  // 30차 비평: 폰에서 이 창이 첫 안내(#ui-coach)와 가로 폰 위 막대, 사람 알약을 덮었다. 폰에서는 작게 하고,
  //   위 막대, 사람 알약, 첫 안내, 장소 묶음, 장소 카드와 겹치지 않는 첫 자리(위에서 아래로, 가로 폰은 오른쪽 자리도)에 둔다.
  //   빈 자리가 없으면(장소 카드를 크게 펼친 때) 잠시 숨겼다가 자리가 나면 다시 보인다 (안내를 버리지 않음). 1초 점검(아래 setInterval)과 화면 돌림에 다시 잰다
  const LITE_AVOID = ['mb-top', 'life-pill', 'ui-coach', 'explore-plan', 'hud', 'god-wish', 'mb-actions', 'mb-stick']; // god-wish, mb-actions, mb-stick: 소원 판 머리(접기 단추)와 폰 오른쪽 단추, 스틱을 누르는 손을 막지 않게
  const liteRO = typeof ResizeObserver === 'function' ? new ResizeObserver(() => $('ui-lite') && placeLite()) : null;
  function placeLite() {
    const box = $('ui-lite'); if (!box || !D.body.classList.contains('mb-touch')) return;
    box.classList.add('lite-m'); box.style.visibility = 'hidden'; box.style.top = box.style.left = ''; box.style.transform = '';
    const R = e => e.getBoundingClientRect(), W = innerWidth, H = innerHeight, b0 = R(box), w = b0.width, h = b0.height;
    const els = LITE_AVOID.map($).filter(Boolean); els.forEach(e => liteRO?.observe(e)); // 장소 카드를 펼치는 등 크기가 바뀌면 1초를 기다리지 않고 다시 잰다
    const obs = els.filter(e => e.getClientRects().length && getComputedStyle(e).display !== 'none') /* 31차: 첫 안내가 막 열려 아직 투명한 동안에도 피한다. 32차: 소개 카드 동안 잠시 숨은 위 막대, 사람 알약도 (카드가 닫히면 바로 겹쳤다) */
      .flatMap(e => [e, ...[...e.querySelectorAll('*')].slice(0, 160).filter(c => c.offsetParent !== null || getComputedStyle(c).position === 'fixed')]).map(R).filter(r => r.width > 4 && r.height > 4); // 상자 밖으로 넘치는 자식 글(펼친 장소 카드의 일정 줄)도 피한다
    const hit = (x, y) => obs.some(r => Math.min(r.right, x + w) - Math.max(r.left, x) > 2 && Math.min(r.bottom, y + h) - Math.max(r.top, y) > 2);
    const sa = D.createElement('i'); sa.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;inset:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)'; D.body.append(sa);
    const q = R(sa), [sl, sr, stp, sb] = [q.left, W - q.right, q.top, H - q.bottom].map(v => Math.max(0, v || 0)); sa.remove(); // 32차: 안전 영역(섬, 노치, 홈 막대) 안쪽에서만 고른다
    const xs = [...new Set([b0.left, W - w - 8 - Math.max(sr, parseFloat(getComputedStyle(D.body).getPropertyValue('--mb-r')) || 0), 12 + sl].map(Math.round))].filter(x => x >= sl && x + w <= W - sr);
    for (const x of xs) for (let y = 8 + stp; y + h <= H - 8 - sb; y += 4) if (!hit(x, y)) { Object.assign(box.style, { left: x + 'px', top: y + 'px', transform: 'none', visibility: '' }); return; }
  }
  addEventListener('resize', () => setTimeout(placeLite, 120));
  // 33차: 가로 폰에서 소개 카드가 닫힌 뒤 첫 안내가 열리거나 자리를 옮기면 1초 점검 전 잠깐 겹쳤다. 첫 안내와 몸(body) 클래스가 바뀌는 순간 다시 잰다 (창이 떠 있을 때만)
  if (typeof MutationObserver === 'function') { const mo = new MutationObserver(() => $('ui-lite') && placeLite()); if (coach) mo.observe(coach, { attributes: true, attributeFilter: ['class', 'style'] }); mo.observe(D.body, { attributes: true, attributeFilter: ['class'] }); }
  addEventListener('click', () => $('ui-lite') && placeLite()); // 누름으로 카드가 펼쳐지면 같은 순간에 다시 잰다 (펼친 첫 프레임에도 겹치지 않게)
  function showLite() {
    $('ui-lite')?.remove();
    const box = D.createElement('div'); box.id = 'ui-lite'; box.setAttribute('role', 'alertdialog'); box.setAttribute('aria-label', '최저 화질');
    box.innerHTML = '<p>화면이 많이 끊기네요. 최저 화질로 다시 열면 훨씬 가볍습니다. 있던 자리에서 이어집니다.</p><div><button type="button" class="ui-b pri">최저 화질로 열기</button><button type="button" class="ui-b">그대로 하기</button></div>';
    const [yes, no] = box.querySelectorAll('button');
    yes.onclick = () => { yes.disabled = true; pickLite('lite'); }; no.onclick = () => box.remove();
    D.body.append(box); placeLite();
  }
  function pickLite(q) { save(); if (q !== 'lite') globalThis.__koopFull?.(); if (!reopen(q)) toast('이 브라우저가 설정을 저장하지 못해 화질을 바꿀 수 없습니다', true); else toast('🖥️ 있던 자리에서 다시 엽니다', true); }
  const applyQuality = () => {
    const q = s.q || defaultQuality;
    env.setQuality(q);
    G()?.mobile?.followPick?.(q);
  };
  // What is really drawn now. The buttons only show the choice, and a slow device draws fewer pixels than the choice asks for.
  const NAMES = { low: '낮음', med: '보통', high: '높음', ultra: '최고', cinematic: '시네마틱' };
  function nowDrawn() {
    const el = $('pref-now'), r = G()?.renderer; if (!el || !r) return;
    const p = r.ownsPace && r.picture, share = r.getPixelRatio() * (p ? p.scale : r.viewScale || 1) / (window.devicePixelRatio || 1);
    el.textContent = `지금 화면: ${lite ? '최저' : NAMES[env.quality]}, 해상도 ${Math.round(Math.min(1, share) * 100)}%`;
    el.nextElementSibling.hidden = !(p ? p.eased : guard.steps.length);
  }
  // Pictures are counted by the world frames the game drew, not by the browser's callbacks: those also come for a refresh the
  // game let pass while the graphics card was busy, and then said 60 where 33 were shown (lib/frame-guard.js frameMeter).
  const choice = graphicsChoice(), meter = frameMeter();
  // The fastest the screen itself has refreshed in the last three minutes, times a second. The guard needs it to tell a graphics
  // card that takes two refreshes for a picture (30 on a 60 Hz screen, main thread idle) from a screen held at 30 Hz, which never refreshes faster.
  let peak = 0, peakAt = 0;
  const watch = t => {
    requestAnimationFrame(watch);
    const g = G();
    meter.tick(t, window.__loopHook ? null : g?.worldFrames ?? 0, g?.workLast || 0);
  };
  requestAnimationFrame(watch);
  setInterval(() => {
    const g = G(); if (g) { g.frameGuard = guard; g.offerLite ||= showLite; } // offerLite: 겹침 검사(scripts/ui-overlap-check.mjs)가 같은 창을 띄워 잰다
    placeLite();
    if (isOpen && tab === 'set') nowDrawn();
    // Pictures really shown a second, the usual gap between two, and what the screen itself can show.
    const { gap, mean, work, screen: quick } = meter.take();
    if (quick >= peak || performance.now() - peakAt > 18e4) { peak = quick; peakAt = performance.now(); }
    // Seconds that say nothing about the device: the tab is hidden, another window is in use, the map covers the picture
    // (st.away, st.covered, src/main.js), or a loading screen is up, where the world frames build the street and a picture comes once a second.
    const idle = D.hidden || st.away || st.covered || !(g?.worldFrames > 0) || !!$('loading')?.getClientRects?.().length;
    if (choice.second(idle || st.fpsCap === 30 ? 0 : gap)) toast('🖥️ 새 그래픽이 이 기기에서 더 느려 다음부터 지금 그래픽으로 엽니다. 메뉴, 설정에서 바로 바꿀 수 있습니다', true);
    // The WebGPU renderer keeps the pace by resolution (src/webgpu/light/tiers.js). Once that is used up the guard helps.
    const r = g?.renderer; if (r?.ownsPace && !r.picture?.spent && !guard.steps.length) return;
    // A slow first download must not spend the grace period or lower the city resolution.
    const fps = idle || !gap ? 0 : 1000 / gap;
    guard.sample(fps, work, st.fpsCap || 0, peak, fps && mean);
    offerLite(fps);
  }, 1e3);
  apply();

  // 접속을 시작하면 바로 자동으로 돌아간다. 잠금은 이번 세션에만 적용한다.
  const sky = $('ui-sky');
  // 메시지 받는 정도와 지난 메시지 (ui/messages.js)
  const MSG_NOTE = { all: '소식과 구경거리 안내까지 모두 띄웁니다', normal: '하는 일과 보상을 띄우고, 소식과 구경거리는 지난 메시지에 모읍니다', min: '내가 누른 일의 답과 경찰, 부상, 사고, 연료만 띄웁니다. 길에서 뜨는 놀이 권유도 쉽니다' };
  function showMsg() {
    const M = globalThis.__koopMsg; if (!M) return;
    $('msg-note').textContent = MSG_NOTE[M.level];
    for (const b of root.querySelectorAll('[data-msg]')) { const on = b.dataset.msg === M.level; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); }
    const clock = t => new Date(t).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
    $('msg-past').querySelector('ol').innerHTML = M.log.map(q => `<li><time>${clock(q.at)}</time><span>${esc(q.msg)}</span></li>`).join('') || '<li><span>아직 메시지가 없어요</span></li>';
  }
  function showSky() {
    const solo = G()?.online?.status().state === 'offline';
    sky.hidden = !solo;
    if (!solo && env.pinnedTod) env.pinTod('');
    if (solo) for (const b of sky.querySelectorAll('button')) {
      const chosen = b.dataset.sky === env.pinnedTod;
      b.classList.toggle('on', chosen); b.setAttribute('aria-pressed', chosen);
    }
  }
  new MutationObserver(showSky).observe($('net-btn'), { childList: true, attributeFilter: ['data-st'] });

  const helpFind = $('ui-help-find'), helpSwitch = $('ui-help-switch');
  let keyboard = false, things = null; const jumps = [];
  // Keep all keyboard bindings available on devices with both touch and a keyboard.
  const touchHelp = [
    ['기본 조작', [
      ['이동', '왼쪽 아래를 누른 채 원하는 방향으로 끌어요.'],
      ['시점과 거리', '오른쪽 화면을 끌어 둘러보고 두 손가락으로 거리를 조절해요. 메뉴의 이동과 여행에서 시점을 전환해요.'],
      ['달리기, 점프', '이동 중 달리기를 누르거나 점프를 탭하세요. 낮은 담이나 난간 앞에서 점프하면 손으로 짚고 넘어가요.'],
      ['상호작용', '가까운 대상을 눌러요. 행동이 여러 개면 길게 누르거나 더보기를 눌러 선택해요.'],
      ['위치와 이동 정보', '현재 위치를 누르면 가까운 역과 높이가 보여요.'],
      ['몰입 모드', '설정에서 화면 숨기기를 선택하고 한 번 탭하면 돌아와요.'],
    ]],
    ['지도와 길 찾기', [
      ['장소 검색', '돋보기를 눌러 이름이나 초성을 입력하고 결과를 선택해요.'],
      ['목적지 정하기', '미니맵을 열고 갈 곳을 누른 뒤 목적지 찍기를 누르면 그곳까지 길이 나와요. 택시 부르기를 누르면 택시가 와요.'],
      ['순간이동', '권능 단추를 누르고 순간이동을 고르거나 미니맵을 열어요. 갈 곳을 누른 뒤 바로 이동을 누르면 순간이동해요. 장소 검색에서도 바로 이동을 고를 수 있어요.'],
      ['길 안내', '목적지까지 가는 길이 미니맵과 큰 지도에 파란 선으로 보여요. 지도에서 목적지 지우기를 누르면 안내가 끝나요.'],
      ['내 장소', '장소를 선택한 뒤 별이나 저장을 눌러요. 메뉴의 내 장소에서 다시 찾을 수 있어요.'],
      ['자동 비행, 자동 운전', '지도에서 목적지를 찍고 화면의 자동 이동을 눌러요. 가까우면 걷고, 운전 중에는 차로, 멀면 날아서 가요.'],
    ]],
    ['이동 / 탈것', [
      ['운전', '내 차 옆에서 차 타기를 누르거나 메뉴의 이동과 여행에서 차를 불러요. 멈춘 뒤 내리기를 눌러요.'],
      ['슈트 비행', '권능 단추를 누른 채 변신까지 끌었다 떼면 비행해요. 메뉴의 이동과 여행이나 스마트폰의 스카이 슈트로도 돼요. 상승과 하강으로 높이를 조절하고 착지를 눌러 내려와요.'],
      ['지하철', '스마트폰에서 교통을 열고 노선도에서 역을 선택해요.'],
      ['버스, 택시, 따릉이', '스마트폰의 교통에서 탈것을 고르면 근처 정류장과 요금을 확인할 수 있어요.'],
    ]],
    ['탐험 / 시민', [
      ['주변 활동', '공원이나 광장에서 주변 활동을 열고 원하는 놀이를 골라요.'],
      ['오늘의 목적지', '메뉴 홈에서 목적지 보기를 눌러요. 숨긴 목표는 나의 하루에서 복원해요.'],
      ['퀘스트, 도감', '메뉴에서 나의 하루를 펼쳐 퀘스트를 열어요.'],
      ['내 집, 알바', '스마트폰의 생활에서 내 집이나 알바를 선택해요.'],
      ['동네 시민', '스마트폰에서 소셜을 열고 AI 시민을 선택해요.'],
      ['사진 모드', '메뉴에서 꾸미기와 함께하기를 펼쳐 사진 모드를 선택해요.'],
    ]],
  ];
  function showHelp() {
    const mobile = D.body.classList.contains('mb-touch'), touch = mobile && !keyboard;
    const { ctrl, ...bindings } = window.__keyHelp || {};
    // what one can do and where comes first (ui/things-to-do.js, fetched the first time help is shown)
    if (!things) { things = []; import('./things-to-do.js').then(m => { things = m.THINGS.map(g => [...g, true]); if (isOpen && tab === 'help') { $('ui-help').replaceChildren(); showHelp(); } }).catch(() => {}); }
    const groups = [...things, ...(touch ? touchHelp : [...[ctrl, ...Object.values(bindings)].filter(Boolean).map(([title, , rows]) => [title, rows]), ...extra])];
    const norm = s => s.toLowerCase().replace(/\s/g, '').replace(/짚라인/g, '집라인').replace(/zip[-‐‑]line/g, 'zipline');
    const query = norm(helpFind.value), tr = s => window.__i18n?.tr(s) || s;
    const match = s => norm(s).includes(query) || norm(tr(s)).includes(query);
    const list = $('ui-help'), opened = new Set([...list.querySelectorAll('details[open]')].map(d => d.dataset.group));
    list.classList.toggle('touch', touch);
    jumps.length = 0;
    list.innerHTML = groups.map(([title, rows, doing], i) => {
      const found = !query || match(title) ? rows : rows.flatMap(row => {
        const [label, description, places] = row;
        if (match(label) || match(description)) return [row];
        // A place can appear only on its button. Keep the original target
        // with each result so filtering cannot redirect a click to a sibling.
        const hits = doing && places?.filter(([name]) => name && match(name));
        return hits?.length ? [[label, description, hits]] : [];
      });
      if (!found.length) return '';
      const items = found.map(([l, k, to]) => {
        // a thing to do with a place: the row (one place) or its chips (several) jump there
        if (doing && to?.length) {
          const first = jumps.length, one = to.length === 1; for (const t of to) jumps.push([l, t]);
          const chips = to.map((t, n) => `<button type="button" class="ui-go" data-jump="${first + n}">${esc(t[0] || '바로 이동')}</button>`).join('');
          return `<div class="ui-binding ui-do${one ? ' ui-jump" role="button" tabindex="0" data-jump="' + first : ''}"><span>${esc(l)}</span><small>${esc(k)}</small><span class="ui-go-list">${chips}</span></div>`;
        }
        return `<div class="ui-binding${doing ? ' ui-do' : ''}"><span>${esc(l)}</span>${touch || doing ? `<small>${esc(k)}</small>` : `<kbd>${esc(k)}</kbd>`}</div>`;
      }).join('');
      if (!mobile) return `<section data-group="${esc(title)}"><h3>${esc(title)}</h3>${items}</section>`;
      const open = query || opened.has(title) || (!opened.size && i === 0);
      return `<details class="ui-group" data-group="${esc(title)}" ${open ? 'open' : ''}><summary><b>${esc(title)}</b></summary><div>${items}</div></details>`;
    }).join('');
    $('ui-help-empty').hidden = !!list.childElementCount;
    helpSwitch.setAttribute('aria-pressed', String(keyboard));
    helpSwitch.textContent = keyboard ? '터치' : '키보드';
  }
  /** A press on a thing to do: straight to its place (things-to-do.js, shared with the phone and the quest book) */
  const jumpTo = (what, target) => import('./things-to-do.js').then(m => m.goThing(G(), what, target, { toast, leave: close }));
  const pressJump = e => { const b = e.target.closest?.('[data-jump]'), j = b && jumps[+b.dataset.jump]; if (!j) return; e.preventDefault(); b.classList.add('going'); jumpTo(...j).finally(() => b.classList.remove('going')); };
  $('ui-help').addEventListener('click', pressJump);
  $('ui-help').addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('.ui-jump')) pressJump(e); });
  helpFind.oninput = showHelp;
  helpSwitch.onclick = () => {
    keyboard = !keyboard;
    helpFind.value = ''; $('ui-help').replaceChildren(); showHelp();
  };
  for (const group of root.querySelectorAll('[data-p="quick"] .ui-sections > details')) {
    group.ontoggle = () => { if (group.open) group.scrollIntoView({ block: 'nearest' }); };
  }

  function render(t = tab) {
    tab = t;
    const travel = $('ui-travel');
    const indoor = D.body.matches('.ci-inside,.hm-in');
    travel.querySelector('[data-a=vehicle]').hidden = indoor;
    travel.querySelector('[data-a=vehicle] b').textContent = st.mode === 'drive' ? '내리기' : '차 타기';
    travel.querySelector('[data-k=KeyG]').hidden = indoor || !['walk', 'fly'].includes(st.mode);
    travel.querySelector('[data-k=KeyG] b').textContent = st.mode === 'fly' ? '착지' : '스카이 슈트';
    travel.querySelector('[data-k=KeyZ]').hidden = indoor || st.mode !== 'walk';
    const suit=st.mode==='fly',viewButton=travel.querySelector('[data-view]'),garage=travel.querySelector('[data-garage]');
    viewButton.dataset.k=suit?'KeyV':'KeyC';viewButton.querySelector('kbd').textContent=suit?'V':'C';
    garage.dataset.sh=suit||st.airRide?1:'';garage.querySelector('kbd').textContent=suit||st.airRide?'Shift+V':'V';
    for (const b of root.querySelectorAll('.ui-tabs button')) { const on = b.dataset.t === t; b.classList.toggle('on', on); b.setAttribute('aria-selected', String(on)); }
    for (const b of root.querySelectorAll('.ui-body')) b.hidden = b.dataset.p !== t;
    const p = here();
    $('ui-where').textContent = where() || '알 수 없는 곳'; $('ui-ll').textContent = `${p.lat}, ${p.lon}`;
    $('ui-place-name').textContent = $('ui-where').textContent;
    $('ui-place-coords').textContent = $('ui-ll').textContent;
    $('ui-pn').textContent = s.places.length;
    $('ui-pl').innerHTML = s.places.map((q, i) => `<div class="ui-li"><div><b>${esc(q.n)}</b><small>${q.lat.toFixed(4)}, ${q.lon.toFixed(4)}</small></div><button type="button" class="ui-b pri" data-go="${i}">이동</button><button type="button" class="ui-b" data-rn="${i}">이름</button><button type="button" class="ui-b" data-del="${i}">삭제</button></div>`).join('');
    root.querySelector('.ui-empty').hidden = !!s.places.length;
    for (const g of root.querySelectorAll('.ui-seg[data-s]')) for (const b of g.children) { const on = b.dataset.v === String(s[g.dataset.s]); b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); }
    const hint = $('cinema-hint');
    hint.hidden = s.q !== 'cinematic';
    $('lite-hint').hidden = !lite;
    hint.previousElementSibling.hidden = !hint.hidden;
    $('pref-1').nextElementSibling.hidden = lite;
    $('ui-favs').innerHTML = s.places.slice(0, 6).map((q, i) => `<button type="button" class="ui-b" data-go="${i}">⭐ ${esc(q.n)}</button>`).join('');
    for (const b of root.querySelectorAll('[data-g]')) { b.classList.toggle('on', !!s[b.dataset.g]); b.setAttribute('aria-pressed', !!s[b.dataset.g]); }
    const r = root.querySelector('[data-r]'); r.value = s.sens; r.nextElementSibling.textContent = s.sens.toFixed(1);
    G()?.screens?.header(root.querySelector('.ui-card'), 4);
    root.classList.toggle('settings-open', t === 'set');
    if (t === 'set') {
      showSky(); showMsg(); nowDrawn();
      const next = $('ui-next'), on = choice.isNew(), b = next.querySelector('button');
      next.hidden = lite || !choice.offered(); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on);
      G()?.screens?.settings(root, snap);
    }
    if (t === 'quick') hub();
    if (t === 'help') showHelp();
  }

  // 홈: 내 기록 카드, 오늘의 목적지(날마다 바뀜, 도착하면 보상), 무작위 여행(무작위 명소), 세계 시뮬레이션 창 바로 열기
  const G = () => window.__game, day = (o = 0) => new Date(Date.now() + 324e5 - o * 864e5).toISOString().slice(0, 10);
  // 전국: 오늘의 목적지는 예전 바로 가기 26곳(서울 16, 전국 10, 잘 그려지는 곳만), 무작위 여행은 여기에 전국 지도 명소와 공원(korea-atlas l, p)까지
  const spots = () => window.__jumpSpots || [];
  const doorSpots = () => [...spots(), ...(G()?.streamer?.korea?.places || []).filter(p => p.kind === 'l' || p.kind === 'p').map(p => [p.name.split(',')[0], p.x, p.z])];
  // 전국 시군구 도감: 서울 25구(퀘스트 도감)와 서울 밖 시군구(korea-atlas regions)를 위치판 이름으로 센다
  const regs = () => G()?.streamer?.korea?.regions || [], RTOT = () => 25 + (regs().length || 134);
  s.rg ||= {};
  setInterval(() => {
    const w = where(); if (!w || w.startsWith('서울') || D.hidden) return;
    const r = regs().find(r => w.startsWith(r.sido + ' ' + r.sigungu)); if (!r) return;
    const k = r.sido + ' ' + r.sigungu; if (s.rg[k]) return;
    s.rg[k] = day(); save(); G()?.ensureQuests?.().then(q => { q.addWon(2e3); toast(`🗺️ 새 지역 발견: ${k} (${(q.stats().visitedDistricts || 0) + Object.keys(s.rg).length}/${RTOT()}), 2,000원`); }).catch(() => {});
  }, 3e3);
  // 23차 비평: Lv.1 새내기의 오늘의 목적지가 193 ~ 314 km 밖(보성)이었다. 그날 처음 본 자리와 레벨을 하루 동안 고정해, Lv.3까지는 그 자리 25 km 안에서 고른다 (전국 명소는 그 뒤)
  const goal = () => {
    const l = spots(), d = day(); if (!l.length) return null;
    let h = 0; for (const c of d) h = h * 31 + c.charCodeAt(0) | 0;
    if (s.ga?.d !== d && Number.isFinite(P?.x)) { const xp = G()?.quests?.stats?.()?.xp; s.ga = { d, x: Math.round(P.x), z: Math.round(P.z), low: !(xp > 150 * 9) }; save(); }
    const near = s.ga?.d === d && s.ga.low ? l.filter(p => Math.hypot(p[1] - s.ga.x, p[2] - s.ga.z) < 25e3) : [];
    const L = near.length ? near : l;
    return L[Math.abs(h) % L.length];
  };
  const km = (x, z) => { const m = Math.hypot(x - P.x, z - P.z); return m < 1e3 ? Math.round(m) + 'm' : (m / 1e3).toFixed(1) + 'km'; };
  if (s.pt?.d !== day()) s.pt = { d: day(), m: 0 };
  setInterval(() => { if (!D.hidden) { if (s.pt.d !== day()) s.pt = { d: day(), m: 0 }; s.pt.m++; save(); } }, 6e4);
  function daily() {
    const g = goal();
    return g && { label: g[0], x: g[1], z: g[2], distance: km(g[1], g[2]), done: s.dd === day(), hidden: !!s.hideGoal };
  }
  function showGoal() {
    const g = daily(), card = $('ui-today');
    if (!g) return;
    $(g.hidden ? 'ui-goal-shelf' : 'ui-goal-slot').append(card);
    const list = window.__koopDay?.html(g, s); if (list) { card.innerHTML = list; return; } // 오늘 할 일 한 장 (god/day.js). 아직 못 받았으면 목적지만
    const line = g.done ? '다녀왔어요' : (window.__i18n?.tr?.('직접 가면 {a}원, 순간이동은 {b}원') ?? '직접 가면 {a}원, 순간이동은 {b}원').replace('{a}', GO.toLocaleString()).replace('{b}', WARP.toLocaleString());
    card.innerHTML = `<div><small>오늘의 목적지${alive(s.dd, s.ds, day()) > 1 ? ` <em>🔥 ${s.ds}일 연속</em>` : ''}</small>
      <b><span translate="no">${esc(window.__i18n?.place?.(g.label.replace(/,(?=\S)/g, ', ')) ?? g.label)}</span>${g.done ? '' : ` <span>${g.distance}</span>`}</b><small>${line}</small></div>
      <div class="ui-acts">${g.done ? '<button type="button" class="ui-b pri" data-k="KeyJ">다음 퀘스트</button>'
        : '<button type="button" class="ui-b pri" data-a="mark">목적지 보기</button>'}
        <button type="button" class="ui-b" data-a="goal">${g.hidden ? '홈에 표시' : '목표 숨기기'}</button></div>`;
  }
  function hub() {
    G()?.streamer?.enableKorea?.();
    showGoal(); globalThis.__koopOwn?.box($('own-box'));
    const me = (q = {}) => {
      const xp = q.xp || 0, { lv, to, pct, title } = levelInfo(xp);
      $('ui-me').innerHTML = `<div class="ui-mi">
        <b>Lv.${lv} <span>${title}</span></b><small>XP ${xp.toLocaleString()} / ${to.toLocaleString()}</small>
        <i><u style="width:${pct}%"></u></i></div>`
        + `<div class="ui-st"><span><b>${(q.won || 0).toLocaleString()}원</b>지갑</span><span><b>${(q.visitedDistricts || 0) + Object.keys(s.rg).length}/${RTOT()}</b>지역 도감</span><span><b>${s.places.length}</b>내 장소</span><span><b>${s.pt.m}분</b>오늘</span></div>`;
    };
    me(); G()?.ensureQuests?.().then(q => { if (isOpen) { me(q.stats()); import('../god/gift-ui.js').then(m => m.menu($('ui-me'))).catch(() => {}); } }).catch(() => {});
    oss();
  }
  // Open source leaderboard (public/data/credits.json, made by scripts/credits.mjs from merged git history)
  let ossP = null;
  const TIER = { pillar: '기둥', core: '핵심 기여자', thanks: '감사 명단' };
  function oss() {
    const box = $('ui-oss-list'); if (!box) return;
    ossP ||= fetch(new URL('../data/credits.json', import.meta.url)).then(r => r.json()).catch(() => (ossP = null));
    ossP.then(d => {
      if (!d?.rows) { box.innerHTML = '<li class="ui-oss-e">리더보드를 불러오지 못했어요</li>'; return; }
      $('ui-oss-sum').textContent = `${d.people}명이 함께 만들어요, ${d.asOf} 기준`;
      const wk = s.oss === 'week', rows = (wk ? d.week : d.rows).slice(0, 5);
      box.innerHTML = rows.length ? rows.map(r => `<li><b>${r.rank}</b><span><p><b translate="no">${esc(r.name)}</b>${!wk && TIER[r.tier] ? `<small>${TIER[r.tier]}</small>` : ''}</p>`
        + `<i><u style="width:${Math.max(2, Math.min(100, r.share))}%"></u></i></span><em>${r.share.toFixed(1)}%<small>${r.pts.toFixed(0)}점</small></em></li>`).join('')
        : '<li class="ui-oss-e">이번 주에는 아직 머지된 기여가 없어요. 첫 기여의 주인공이 되어 보세요</li>';
    });
  }
  let awarding = false;
  setInterval(async () => {
    window.__koopDay?.tick(); globalThis.__koopOwn?.tick();
    const g = goal(), today = day();
    if (!g || awarding || s.dd === today || Math.hypot(g[1] - P.x, g[2] - P.z) > 80) return;
    awarding = true;
    try {
      const q = await G().ensureQuests();
      const n = nextStreak(s.dd, s.ds, today), pay = (window.__koopDay?.arrive(g[1], g[2]) ?? GO) + streakWon(n);
      if (day() !== today || !q.addWon(pay)) return;
      s.ds = n; s.dd = today; save();
      if (map.dest?.daily) G().phone().then(p => { if (p.nav?.daily) p.setNav(null); });
      if (isOpen && tab === 'quick') hub();
      toast(`🎉 오늘의 목적지 ${g[0]} 도착! ${pay.toLocaleString()}원${s.ds > 1 ? `, ${s.ds}일 연속` : ''}`, true);
      if (!s.hideGoal) toast('메뉴에서 다음 퀘스트를 확인하세요', true);
    } catch { /* Retry on the next tick if the quest module is still unavailable. */ }
    finally { awarding = false; }
  }, 2e3);
  const appOpen = id => G()?.phone?.().then(p => { if (!p.open) p.toggle(); p.go(id); });
  const SIM = {
    gov: () => G()?.governance?.open(), social: () => G()?.social?.open(), pop: () => G()?.population?.open(),
    econ: () => G()?.economy?.().then(() => appOpen('econ')), news: () => appOpen('news'),
  };

  const place = $('ui-place');
  const samePlace = (x, z) => s.places.some(p => {
    const [a, b] = toXZ(p.lat, p.lon);
    return Math.hypot(a - x, b - z) < 5;
  });
  let removed, undoTimer;
  // Saved coordinates use five decimals. Keep the exact game pin for a
  // checked walking start so rounding cannot move the landing off its grid.
  function walkingPin(q, x, z, detail, arrival) {
    if (!arrival || !Number.isSafeInteger(x) || !Number.isSafeInteger(z) ||
        typeof detail !== 'string' || !detail || detail.length > 100 ||
        typeof q.n !== 'string' || !q.n || q.n.length > 100 || /[<>\p{Cc}\p{Cf}]/u.test(q.n + detail)) return;
    const key = arrival.gate ? 'gate' : arrival.shore ? 'shore' : 'island', offset = arrival[key];
    if (!Array.isArray(offset) || offset.length !== 2 || !offset.every(Number.isSafeInteger)) return;
    const distance = Math.hypot(...offset);
    if (!distance || distance > (key === 'gate' ? 3 : key === 'shore' ? 50 : 120) ||
        (key !== 'gate' && ((x + offset[0]) % 10 || (z + offset[1]) % 10))) return;
    const [lat, lon] = toLL(x, z);
    if (+lat.toFixed(5) !== q.lat || +lon.toFixed(5) !== q.lon) return;
    return [q.n, detail, 'p', x, z, '', { [key]: offset.slice() }];
  }
  function storePlace(x, z, name, detail, arrival) {
    if (samePlace(x, z)) return '이미 저장한 장소예요';
    if (s.places.length >= MAXP) return `내 장소는 ${MAXP}곳까지 저장됩니다`;
    const [lat, lon] = toLL(x, z);
    const q = { n: name, lat: +lat.toFixed(5), lon: +lon.toFixed(5) };
    const pin = walkingPin(q, x, z, detail, arrival);
    if (pin) q.pin = pin;
    s.places.unshift(q);
    save();
    return '내 장소에 저장했습니다';
  }
  function savePlace() {
    toast(storePlace(P.x, P.z, where() || '현재 위치'));
    render('places');
  }

  // The taxi takes the place as its destination. Everything is loaded first, so that a failure leaves the card open.
  async function callTaxi(p) {
    const [phone, q] = await Promise.all([G().phone(), G().ensureQuests()]);
    return () => phone.callTaxi(p, { q });
  }

  // Keep the originating map, phone or search query intact until the player leaves it.
  function preview({ x, z, label, detail, note, arrival, daily = false }, leave, travel) {
    if (place.open || !Number.isFinite(x) || !Number.isFinite(z)) return;
    keys.clear(); D.exitPointerLock?.();
    const coords = toLL(x, z).map(v => v.toFixed(4)).join(', ');
    const name = label || coords;
    $('up-name').textContent = label || '지도에서 선택한 위치';
    $('up-detail').replaceChildren(detail || coords, ' / ', km(x, z));
    if (note) $('up-detail').append(note);
    $('up-status').textContent = '';
    const star = $('up-save');
    const update = () => {
      star.disabled = samePlace(x, z);
      star.textContent = star.disabled ? '저장됨' : '저장';
    };
    update();
    star.onclick = () => {
      $('up-status').textContent = storePlace(x, z, name, detail, arrival);
      if (isOpen) render();
      update();
    };
    $('up-route').onclick = async () => {
      const btn = $('up-route');
      btn.disabled = true;
      try {
        const phone = await G().phone();
        if (!place.open || star.onclick !== current) return;
        place.close(); leave();
        phone.setNav({ name, x, z, route: true, daily });
      } catch { $('up-status').textContent = '길 안내를 시작하지 못했어요. 다시 시도하세요.'; }
      finally { btn.disabled = false; }
    };
    const current = star.onclick;
    const flight = $('up-auto');
    flight.hidden = st.mode !== 'walk' || D.body.matches('.ci-inside,.hm-in') || !!G().traffic?.riding;
    flight.onclick = () => {
      place.close(); leave();
      G().flyTo({ x, z, label: name });
    };
    $('up-taxi').onclick = async () => {
      const ride = await callTaxi({ name, x, z }).catch(() => null);
      if (!ride) { $('up-status').textContent = '택시를 부르지 못했어요. 다시 시도하세요.'; return; }
      if (!place.open || star.onclick !== current) return;
      place.close(); leave();
      ride();
    };
    $('up-go').onclick = () => {
      place.close(); leave();
      if (travel) travel();
      else G().ensureSearch().then(search => search.visit([name, daily ? '' : detail || '', 'p', x, z]));
    };
    place.showModal();
    G()?.screens?.markPlace(x,z);
  }
  $('up-close').onclick = () => place.close();
  place.onclick = e => {
    if (e.target !== place) return;
    const r = place.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) place.close();
  };
  busy.push(() => place.open);
  const ACT = {
    freeGarage() { close(); G()?.fleet?.toggleGarage(true, true); },
    vehicle() {
      close();
      const game = G();
      if (D.body.matches('.ci-inside,.hm-in') || game.cj?.busy || game.traffic?.wanted?.held) return;
      game.toggleCar(st.mode === 'walk' && !!game.cj?.nearest());
    },
    save: savePlace,
    undo() {
      if (!removed) return;
      if (s.places.length >= MAXP) return toast(`내 장소는 ${MAXP}곳까지 저장됩니다`);
      const { i, item } = removed;
      if (!samePlace(...toXZ(item.lat, item.lon))) s.places.splice(i, 0, item);
      removed = null; $('ui-undo').hidden = true; save(); render();
    },
    link() {
      const p = here(), u = `${location.origin}${location.pathname}?lat=${p.lat}&lon=${p.lon}&label=${encodeURIComponent(where())}`;
      const fb = () => { history.replaceState(null, '', u); toast('🔗 주소창에 위치 링크를 넣었습니다. 복사해 공유하세요'); };
      navigator.clipboard ? navigator.clipboard.writeText(u).then(() => toast('🔗 위치 링크를 복사했습니다. 열면 같은 곳에서 시작합니다'), fb) : fb();
    },
    unstuck() { const r = nearestRoad(P.x, P.z, 400); close(); r ? safeTeleport(r.x, r.z, '가까운 길') : toast('가까운 길을 찾지 못했습니다. 지도(M)에서 이동해 보세요'); },
    guide() { close(); startGuide(); },
    mark() {
      const g = daily();
      if (g && !g.done) preview({ ...g, detail: '오늘의 목적지', daily: true }, close);
      else showGoal();
    },
    goal() {
      s.hideGoal = !s.hideGoal;
      if (s.hideGoal) {
        if (map.dest?.daily) G().phone().then(p => { if (p.nav?.daily) p.setNav(null); });
        toast('나의 하루에서 목표를 다시 볼 수 있어요');
      }
      save(); showGoal();
    },
    door() { const l = doorSpots().filter(([, x, z]) => Math.hypot(x - P.x, z - P.z) > 300), r = l[Math.random() * l.length | 0]; if (!r) return; close(); toast('🎲 무작위 여행을 떠납니다...'); safeTeleport(r[1], r[2], r[0]); },
    photo() { close(); photo(1); },
    immerse() { close(); immersive(true); },
    next() { $('ui-next').querySelector('button').classList.toggle('on', !choice.isNew()); if (choice.change()) toast('🖥️ 있던 자리에서 다시 엽니다', true); },
    ossJoin() { window.open('https://github.com/yj-yu/koreaworld-rpg/blob/main/docs/OPEN-SOURCE-CREDITS.md', '_blank', 'noopener'); },
    ossAll() { window.open(new URL('../project/#leaderboard', import.meta.url).href, '_blank', 'noopener'); },
    reset() { env.pinTod(''); globalThis.__koopMsg?.setLevel('normal'); Object.assign(s, { ...DEF, fps: defaultFps, places: s.places, guide: 1, hideGoal: false }); if (lite) { s.q = 'lite'; return pickLite(''); } save(); applyQuality(); apply(); render(); },
  };

  root.addEventListener('click', e => {
    if (e.target === root) return close();
    const b = e.target.closest('button'); if (!b) return;
    const d = b.dataset, g = b.parentElement.dataset.s;
    if (b.classList.contains('ui-x')) return close();
    if (d.t) return render(d.t);
    if (d.sky != null) { env.pinTod(d.sky); return showSky(); }
    if (d.msg) { globalThis.__koopMsg?.setLevel(d.msg); return showMsg(); }
    if (d.k) {
      close();
      return press(d.k, !!d.sh || !!st.airRide && d.k==='KeyV');
    }
    if (d.c) { close(); return $(d.c)?.click(); }
    if (d.a) return ACT[d.a]();
    if (d.sim) { close(); return SIM[d.sim]?.(); }
    if (d.go) {
      const q = s.places[+d.go], p = q.pin;
      if (Array.isArray(p) && p[0] === q.n && p[2] === 'p') {
        const pin = walkingPin(q, p[3], p[4], p[1], p[6]);
        if (pin) return preview({ x: pin[3], z: pin[4], label: q.n }, close,
          () => G().ensureSearch().then(search => search.visit(pin)));
      }
      const [x, z] = toXZ(q.lat, q.lon);
      return preview({ x, z, label: q.n }, close);
    }
    if (d.del) {
      removed = { i: +d.del, item: s.places.splice(+d.del, 1)[0] };
      $('ui-undo').hidden = false;
      clearTimeout(undoTimer);
      undoTimer = setTimeout(() => { removed = null; $('ui-undo').hidden = true; }, 8000);
      save(); render();
      $('ui-undo').scrollIntoView({ block: 'nearest' });
      return;
    }
    if (d.g) { s[d.g] = s[d.g] ? 0 : 1; save(); apply(); return render(); }
    if (g === 'q' && (lite || d.v === 'lite')) return d.v !== s.q && pickLite(d.v);
    if (g) { s[g] = g === 'zoom' || g === 'fps' ? +d.v : d.v; save(); if (g === 'q') { globalThis.__koopFull?.(); applyQuality(); } apply(); return render(); }
    if (d.rn) {
      const q = s.places[+d.rn], inp = D.createElement('input'); inp.className = 'ui-in'; inp.value = q.n; inp.maxLength = 30;
      b.parentElement.firstElementChild.replaceWith(inp); inp.focus(); inp.select();
      const done = ok => {
        if (ok && inp.value.trim() && q.n !== inp.value.trim()) {
          q.n = inp.value.trim();
          delete q.pin;
          save();
        }
        inp.onblur = null;
        render();
      };
      inp.onkeydown = ev => { if (ev.key === 'Enter') done(1); else if (ev.key === 'Escape') { ev.stopPropagation(); done(0); } };
      inp.onblur = () => done(1);
    }
  });
  root.addEventListener('input', e => { if (e.target.dataset.r) { s.sens = +e.target.value; save(); apply(); render(); } });

  let prevFocus = null;
  function open(t) {
    if (isOpen && (!t || t === tab)) return close();
    if (!pausedGuide && coach.classList.contains('open') && guideStep === 2) { finishGuide(); t ||= 'quick'; }
    if ($('ui-nearby')) $('ui-nearby').open = false;
    if (!isOpen) {
      prevFocus = D.activeElement;
      helpFind.value = ''; keyboard = false; $('ui-help').replaceChildren();
    }
    isOpen = true; keys.clear(); D.exitPointerLock?.(); root.classList.add('open'); root.setAttribute('aria-hidden', 'false'); coach.classList.add('dim'); render(t || tab);
    root.querySelector('.ui-tabs button.on, .ui-x')?.focus?.();
  }
  function close() {
    isOpen = false; root.classList.remove('open'); root.setAttribute('aria-hidden', 'true'); coach.classList.remove('dim');
    if (prevFocus && prevFocus.isConnected) prevFocus.focus?.();
    prevFocus = null;
  }

  let quiet = false, tap;
  function immersive(on) {
    if (on && (pm() || isBusy() || coach.classList.contains('open'))) return;
    quiet = on;
    D.body.classList.toggle('ui-quiet', on);
    tap = null;
  }
  addEventListener('pointerdown', e => {
    if (quiet && e.pointerType !== 'mouse') tap = [e.pointerId, e.clientX, e.clientY, e.timeStamp];
  }, true);
  addEventListener('pointerup', e => {
    if (tap && tap[0] === e.pointerId && e.timeStamp - tap[3] < 400 &&
        Math.hypot(e.clientX - tap[1], e.clientY - tap[2]) < 10) immersive(false);
  }, true);
  // F1은 도움말. Esc는 마우스가 풀려 있고 다른 창이 없을 때 메뉴를 연다. 메뉴가 열린 동안 게임 키는 막는다.
  addEventListener('keydown', e => {
    // The ballpark owns Escape, including its roster and scorecard.
    // Opening the pause menu behind it would also hide the exit target.
    if (D.body.classList.contains('kb-playing') || $('crossing')?.open || e.target?.closest?.('#journey-code')) return;
    if (!isOpen && e.code === 'Escape' && $('mp-panel')?.hidden === false) {
      e.preventDefault(); e.stopImmediatePropagation(); $('mp-panel').querySelector('.x').click(); return;
    }
    if (place.open) {
      // Let a dialog opened from the preview receive its own keys and Esc.
      const top = e.target?.closest?.('dialog[open]');
      if (top && top !== place) return;
      e.stopImmediatePropagation();
      if (e.code === 'Escape') { e.preventDefault(); place.close(); }
      return;
    }
    if ($('room-transition') || $('koop-me') || e.code === 'Escape' && $('ui-nearby')?.open && !isOpen) return;
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(D.activeElement?.tagName);
    if (typing && !root.contains(D.activeElement)) return;
    if (e.code === 'F4' && !(e.altKey || e.metaKey || e.ctrlKey)) {
      e.preventDefault(); e.stopImmediatePropagation();
      if (!e.repeat) { if (isOpen) close(); immersive(!quiet); }
      return;
    }
    if (quiet && e.code === 'Escape') { e.stopImmediatePropagation(); return immersive(false); }
    if (quiet && /^F[12]$/.test(e.code)) immersive(false);
    if (e.code === 'F1') { e.preventDefault(); e.stopImmediatePropagation(); return open('help'); }
    if (e.code === 'F2' || pm() && e.code === 'Escape' && !D.pointerLockElement) { e.preventDefault(); e.stopImmediatePropagation(); if (isOpen) close(); return photo(!pm()); }
    if (pm() && e.code === 'Enter') { e.preventDefault(); return shoot(); }
    if (e.code === 'Escape') {
      if ($('ph')?.classList.contains('pending')) {
        e.stopImmediatePropagation(); $('ph').classList.remove('pending'); return;
      }
      if (isOpen && tab === 'help' && helpFind.value) {
        e.preventDefault(); e.stopImmediatePropagation(); helpFind.value = ''; showHelp(); helpFind.focus(); return;
      }
      if (isOpen) { e.stopImmediatePropagation(); return close(); }
      // 23차 비평: 펼친 소원 카드(옆 패널)에서 Esc를 누르면 패널만 접혀야 하는데 전체 메뉴가 열렸다 (이 듣기가 먼저 받음)
      const side = D.querySelector('#god-wish:not(.min) > .hd');
      if (side && !e.repeat) { e.preventDefault(); e.stopImmediatePropagation(); side.click(); return; }
      if (!e.repeat && !D.pointerLockElement && !G()?.racing?.active && !isBusy()) { e.stopImmediatePropagation(); open(); }
    } else if (isOpen && !e.code.startsWith('F')) e.stopImmediatePropagation();
  }, true);

  // 사진 모드: UI를 모두 숨기고 화면을 PNG로 저장 (F2 켜고 끄기, Enter 찍기). 폰은 공유 시트로 사진첩에 저장
  const pb = $('ui-photo'), pm = () => D.body.classList.contains('photo-mode');
  function photo(on) {
    D.body.classList.toggle('photo-mode', on);
    const me = getPerson?.(); if (me && !on) me.visible = st.mode !== 'drive';
    pb.querySelector('[data-p=me]').setAttribute('aria-pressed',String(!!me?.visible));
    if (on && !D.body.classList.contains('mb-touch')) toast('사진 모드　Enter 촬영　F2 또는 Esc 나가기');
  }
  function shoot() {
    const c = snap(), d = new Date(), p2 = n => String(n).padStart(2, '0');
    const name = `KO-OP_${d.getFullYear()}${p2(d.getMonth() + 1)}${p2(d.getDate())}_${p2(d.getHours())}${p2(d.getMinutes())}${p2(d.getSeconds())}.png`;
    pb.classList.remove('flash'); void pb.offsetWidth; pb.classList.add('flash');
    dispatchEvent(new CustomEvent('koop:act', { detail: { fx: 'flash', icon: '📸' } })); // 사진 소원(fx flash)은 어디서든 사진 한 장으로 이룬다
    c.toBlob(b => {
      if (!b) return toast('사진을 만들지 못했습니다');
      const f = new File([b], name, { type: 'image/png' });
      if (D.body.classList.contains('mb-touch') && navigator.canShare?.({ files: [f] })) return navigator.share({ files: [f] }).catch(() => {});
      const a = D.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4e3);
      toast('📸 ' + name + ' 저장');
    }, 'image/png');
  }
  // 공유 카드: 지금 화면을 바로 복사해 두고(다음 프레임이면 지워진다) 번들 밖 share 모듈을 읽어 후기와 함께 연다
  // review: 장면 한 줄을 미리 채운다 (소원, 집 찾아가기 같은 순간에서 부를 때, public/god/visit.js)
  function share(review) {
    const c = snap(), cp = D.createElement('canvas'); cp.width = c.width; cp.height = c.height; cp.getContext('2d').drawImage(c, 0, 0);
    import(/* @vite-ignore */ new URL('share/share.js', D.baseURI).href).then(m => m.openShare({ shot: cp, where: where(), toast, review: typeof review === 'string' ? review : '' })).catch(() => toast('공유 창을 열지 못했습니다'));
  }
  pb.addEventListener('click', e => {
    const a = e.target.closest('button')?.dataset.p; if (!a) return;
    if (a === 'shot') shoot(); else if (a === 'share') share(); else if (a === 'x') photo(0); else if (a === 'grid') {
      const b = pb.querySelector('[data-p=grid]');
      b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true'));
    } else if (a === 'me') {
      const me = getPerson?.();
      if (me) {
        me.visible = !me.visible;
        pb.querySelector('[data-p=me]').setAttribute('aria-pressed', String(me.visible));
      }
    }
  });

  // 9차: 깃든 시민이 75세 이상이거나 다음 목적지가 1 km 안이면 차를 권하지 않고 걷기와 대중교통을 안내한다 (94세에게 운전 안내)
  const npcOf = () => { const g = G(); return typeof g?.npc === 'function' ? g.npc() : g?.npc; };
  const noCar = () => { const l = npcOf()?.life; return !!l && (+l.n?.age >= 75 || Number.isFinite(l.goalD) && l.goalD < 1000); };
  // 접힌 막대에는 지금 바로 쓸 수 있는 동작 하나, 펼치면 나머지도 안내한다.
  const quickTip = $('key-suggestion');
  const showMap = ['M', '전국 지도', 'KeyM'];
  const tipEl = $('ui-tips'), TIPS = {
    walk: [['C', '1인칭 시점', 'KeyC'], ['/', '장소 검색', 'Slash'], ['R', '내 차 부르기', 'KeyR'], ['F', '상호작용', 'KeyF']],
    walkN: [['C', '1인칭 시점', 'KeyC'], ['I', '지하철, 버스 앱', 'KeyI'], ['/', '장소 검색', 'Slash']],
    st: [['U', '지하철 노선도', 'KeyU'], ['F', '상호작용', 'KeyF']],
    talk: [['F', '말 걸기', 'KeyF'], ['/', '장소 검색', 'Slash'], showMap],
    drive: [['C', '1인칭 시점', 'KeyC'], ['Z', '자동 주행', 'KeyZ'], ['Shift', '부스트'], ['F', '내리기', 'KeyF']],
    air: [showMap, ['Space', '상승'], ['Shift', '하강'], ['F', '내리기', 'KeyF']],
    boat: [showMap, ['Shift', '부스트'], ['F', '내리기', 'KeyF']],
    ride: [showMap, ['B', '내리기', 'KeyB']],
    fly: [['V', 'AI 보조 화면', 'KeyV'], ['Z', '자동 비행', 'KeyZ'], ['Shift', '최고 1000km/h'], ['G', '착지', 'KeyG']],
  };
  let tipK = '';
  function currentTip() {
    if (!s.tips || !s.guide || isOpen || pm() || coach.classList.contains('open') ||
        D.body.matches('.mb-touch,.hm-in,.ci-inside') || st.car?.raceMode || map.bigOpen || isBusy()) return '';
    const mode = $('keys').dataset.mode;
    if (mode !== 'walk') return TIPS[mode] ? mode : '';
    if ($('seoul-metro-prompt')?.style.display === 'block') return 'st';
    // F handles a nearby vehicle first, even when the nearest action is a citizen.
    if ($('use-action')?.dataset?.action === 'npc' && !G()?.cj?.nearCar) return 'talk';
    return noCar() ? 'walkN' : 'walk';
  }
  setInterval(() => {
    const k = currentTip();
    if (k === tipK) return;
    tipK = k;
    tipEl.hidden = quickTip.hidden = !k;
    if (!k) return;
    const [key, label] = TIPS[k][0];
    quickTip.innerHTML = `<b>${key}</b>${label}`;
    tipEl.innerHTML = '<span>추천</span>' + TIPS[k].map(([kb, t, c]) => `<button type="button"${c ? ` data-k="${c}"` : ' disabled'}><kbd>${kb}</kbd>${t}</button>`).join('') + '<button type="button" class="x" aria-label="추천 단축키 끄기">✕</button>';
  }, 400);
  quickTip.addEventListener('click', () => {
    quickTip.blur();
    if (tipK && currentTip() === tipK) press(TIPS[tipK][0][2]);
  });
  tipEl.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; b.blur();
    if (b.classList.contains('x')) { s.tips = 0; tipK = ''; tipEl.hidden = quickTip.hidden = true; save(); render(); return toast('추천 단축키를 껐습니다. 메뉴, 설정에서 다시 켤 수 있어요'); }
    if (b.dataset.k) press(b.dataset.k);
  });

  // 미니맵 옆 작은 시계: 시민으로 살기 중이면 그 사람의 일과 시계, 아니면 지금 시간대(T)의 대표 시각부터 90초에 1시간씩 흐르다 시간대 끝에서 멈춘다. 누르면 시간대를 바꾼다
  const clk = $('ui-clock'), TH = { morning: [8.3, 10], noon: [12.5, 17], sunset: [18.4, 19.5], night: [20.2, 30.5] }, TI = { morning: '🌅', noon: '☀️', sunset: '🌇', night: '🌙' };
  let cT = '', cH = 0, cL = 0, soloTitle;
  // 하나의 게임 시계: 폰 상태 표시줄, 작은 소원, 생활 일기, 평년 기온, 택시가 모두 이 시각을 쓴다 (실제 날짜는 달력과 공휴일에만)
  //   순서: 디버그 __game.hour, 깃든 시민의 일과 시계(npc.simH), 이 미니맵 시계(하늘 시간대에서 흐르는 시각)
  // 9차: __game.npc는 함수라 예전엔 늘 비어 시민 시계를 못 읽었다 (npcOf)
  const clockH = () => { const g = G(), o = +g?.hour, sm = npcOf()?.simH; return o >= 0 ? o % 24 : Number.isFinite(sm) ? sm % 24 : (cT ? cH : (TH[env.tod] || TH.noon)[0]) % 24; };
  setInterval(() => {
    const t = env.tod, b = TH[t] || TH.noon, now = performance.now(); if (G() && !G().clockH) { G().clockH = clockH; G().setClockH = h => { if (!(h >= 0)) return; const tb = TH[env.tod] || TH.noon; h %= 24; if (h + 12 < tb[0]) h += 24; cT = env.tod; cH = h; cL = performance.now(); }; } // 19차 비평: 나로 돌아오면 시민의 시각을 그대로 이어 간다 (앞으로 1 ~ 2시간 뛰던 것)
    const online = G()?.online?.hour != null;
    if (online && soloTitle == null) { soloTitle = clk.title; clk.title = '함께하기에서는 한국 시간과 같은 속도로 흘러요'; }
    if (!online && soloTitle != null) { clk.title = soloTitle; soloTitle = undefined; }
    if (!online) { cH = t !== cT ? b[0] : cH >= b[1] - .02 || D.body.classList.contains('ui-modal') ? cH : Math.min(b[1] - .02, cH + (now - cL) / 9e4); cT = t; } // 창(폰, 메뉴)이 열린 동안은 멈춤: 깃든 시민의 시계와 같은 규칙 (19차)
    cL = now;
    const h = clockH(), tx = `<i>${online || env.pinnedTod ? '🔒' : TI[t] || '🕐'} </i>${String(~~h).padStart(2, '0')}:${String(Math.floor(h * 60 + 1e-8) % 60).padStart(2, '0')}`;
    if (clk.dataset.t !== tx) clk.innerHTML = clk.dataset.t = tx; clk.hidden = false; // 그림은 <i> (세로 폰은 좁아 숫자만)
  }, 1e3);
  clk.onclick = () => { clk.blur(); env.cycleTod(); };

  // 창(메뉴, 지도, 폰, 검색 등)이 열려 있으면 body.ui-modal: 떠 있는 안내, 뉴스 띠, 기분 알약을 숨긴다 (ui.css)
  function updateModal() {
    // An inline choice blocks the world just like a window. Only its
    // own controls stay reachable, and an unrelated window takes priority.
    let m = !!(isOpen || map.bigOpen || busy.some(active) || D.querySelector('#ph.on'));
    for (const { fn, host } of hosted) {
      const owns = !m && active(fn);
      host.classList.toggle('ui-modal-owner', owns);
      if (owns) m = true;
    }
    if (m && quiet) immersive(false);
    D.body.classList.toggle('ui-modal', m);
  }
  setInterval(updateModal, 300); // 창이 열린 마지막 시각: 성격 질문 카드는 닫고 20초 쉰다 (god/me.js)

  // 시작 화면의 이어하기용 지난 위치
  setInterval(() => { if (!D.hidden) sv(LP, { ...here(), n: where() }); }, 15e3);

  // 가이드를 덮은 창이나 자동 카메라가 연습을 대신하지 않게 한다.
  let tm, guideStep = 0, pausedGuide = false;
  function finishGuide() {
    clearInterval(tm);
    coach.classList.remove('open');
    pausedGuide = false;
    coach.style.display = '';
    s.guide = 1;
    save();
  }
  function startGuide() {
    clearInterval(tm);
    if (D.pointerLockElement) D.exitPointerLock();
    const steps = [...$('uc-steps').children], dots = coach.querySelectorAll('.uc-dots i');
    let yaw, pitch, last, held = 0, px, pz;
    const reset = () => { yaw = st.camYaw; pitch = st.camPitch; last = performance.now(); held = 0; px = st.pos?.x; pz = st.pos?.z; };
    const show = () => {
      reset();
      steps.forEach((el, i) => {
        el.hidden = i !== guideStep;
        dots[i].className = i < guideStep ? 'ok' : i === guideStep ? 'on' : '';
      });
      $('uc-n').textContent = `${guideStep + 1}/${steps.length}`;
      $('uc-next').hidden = guideStep === steps.length - 1;
    };
    function next() {
      if (guideStep >= steps.length - 1) return;
      // 깃든 몸이면 걷기와 둘러보기 뒤에 바로 끝낸다: 첫 이야기와 오늘의 소원(시작 카드가 약속한 것)은 안내가 닫혀야 시작되고,
      //   마지막 단계에서 지도로 이동하면 시민의 시작 위치를 벗어날 수 있다.
      if (guideStep === 1 && G()?.npc?.life?.n) return finishGuide();
      guideStep++;
      show();
      coach.classList.add('pass');
      setTimeout(() => coach.classList.remove('pass'), 450);
    }
    $('uc-next').onclick = next;
    $('uc-skip').onclick = finishGuide;
    guideStep = 0;
    show();
    // Keep the same lesson while the activity explains its controls.
    // Ignore the follow camera, the ride distance and the paddle keys.
    const inActivity = () => !!(st.seat?.jump || st.activityTrip?.close?.() ||
      (st.activityTrip && G()?.interact?.current?.activity));
    pausedGuide = inActivity();
    coach.style.display = pausedGuide ? 'none' : '';
    coach.classList.add('open');
    tm = setInterval(() => {
      const pause = inActivity();
      if (pause !== pausedGuide) {
        pausedGuide = pause;
        coach.style.display = pause ? 'none' : '';
        return reset();
      }
      if (pause) return;
      if (D.hidden || isOpen || isBusy() || pm() || $('god-dn') || $('koop-me') ||
          D.body.matches('.hm-in, .ci-inside, .ui-modal') || getComputedStyle(coach).visibility === 'hidden' && !D.querySelector('#city-quiz.on, #journey-radio.on, #city-banner.on')) return reset(); // 23차: 도착 카드에 잠깐 숨은 동안에도 걸으면 다음 단계로
      // 29차 비평: 가로 폰에서 운전, 비행 중에도 '왼쪽 스틱을 밀어 걸어 보세요'가 가운데에 남았다. 차나 날개로 움직였으면 걷기, 둘러보기 연습은 지난 것으로
      if (guideStep < steps.length - 1 && /^(?:drive|fly|boat)$/.test(st.mode || '')) {
        if (G()?.npc?.life?.n) return finishGuide();
        guideStep = steps.length - 1;
        return show();
      }
      const now = performance.now(), dt = Math.min(250, now - last);
      last = now;
      // 15차 비평: 폰 조이스틱과 '일과 따라가기'는 키 입력이 없어 1/3에서 7분 넘게 멈췄다. 몸이 3 m 걸어가도 다음으로 (순간이동은 빼고)
      const mv = Math.hypot((st.pos?.x ?? px) - px, (st.pos?.z ?? pz) - pz);
      if (guideStep === 0 && mv > 25) reset();
      else if (guideStep === 0 && mv > 3) next();
      else if (guideStep === 0 && MV.some(k => keys.has(k))) {
        held += dt;
        if (held >= 450) next();
      } else if (guideStep === 1 && mv > 60) reset();
      // 16차 비평: '일과 따라가기' 동안 2/3(둘러보기)에서 120초 넘게 멈춰 HUD 아래를 가렸다. 몸이 12 m 걸어가며 둘레가 바뀌었으면 넘어간다
      else if (guideStep === 1 && (Math.hypot(st.camYaw - yaw, st.camPitch - pitch) > .28 || mv > 12)) next();
    }, 150);
  }
  // 브라우저가 숨긴 탭이나 소개창에서는 첫 안내를 시작하지 않는다.
  if (!s.guide) {
    const ready = setInterval(() => {
      if (s.guide || coach.classList.contains('open')) return clearInterval(ready);
      if (D.hidden || $('loading')?.getClientRects().length ||
          $('koop-me') || $('god-dn') || isOpen || isBusy()) return;
      clearInterval(ready);
      startGuide();
    }, 400);
  }

  const ui = {
    cycleQuality() { if (lite) return toast('최저 화질입니다. 메뉴, 설정에서 바꿀 수 있습니다', true); s.q = env.cycleQuality(levels); save(); G()?.mobile?.followPick?.(); },
    open, close, startGuide, settings: s, photo, preview, daily, share, callTaxi, storePlace, samePlace,
    onMapOpen() { if (!pausedGuide && guideStep === 2 && coach.classList.contains('open')) finishGuide(); },
    get isOpen() { return isOpen; },
    addHelp(title, rows) { extra.push([title, rows]); if (isOpen && tab === 'help') render(); },
    addBusy(fn, host, signal) {
      if (signal?.aborted) return;
      const list = host ? hosted : busy, entry = host ? { fn, host } : fn;
      list.push(entry);
      if (!signal) return;
      // Transient dialogs must unhide their touch opener before restoring focus.
      signal.addEventListener('abort', () => {
        const at = list.indexOf(entry);
        if (at >= 0) list.splice(at, 1);
        host?.classList.remove('ui-modal-owner');
        updateModal();
      }, { once: true });
      updateModal();
    },
  };
  // 게임패드(pad/pad.js): 단추를 누르거나 이미 연결되어 있을 때만 불러온다
  const pad = () => import('../pad/pad.js').then(m => m.startPad(ui, toast)).catch(() => {});
  let plugged = false; try { plugged = [...(navigator.getGamepads?.() || [])].some(Boolean); } catch {}
  if (plugged) pad(); else addEventListener('gamepadconnected', pad, { once: true });
  return ui;
}
