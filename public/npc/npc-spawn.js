// 랜덤 시민 빙의 시작 (번들 밖, 첫 시작 기본값일 때만 src/main.js가 시작 버튼을 누른 뒤 불러온다).
// index.html이 시작 화면의 시민 묶음(who-deck.js)에서 고른 시민(u)과 그 사람의 낮 일과 한 순간(h)으로
// 시민으로 살아보기(npc-ui liveAs)를 조용히 시작하고, 누구인지, 지금 무엇을 하러 어디로 가는지 소개 카드를 띄운다.
// 스폰 자리는 역 출구 앞 보도라서 건물 안, 차도, 물 위에 떨어지지 않는다. 카드의 한 번 누르기로 내 모습으로 돌아간다.
import { hashString } from './core.js';
import { introductions } from './citizen-intros.js';
import { nearLeisure, prepareLifeControls } from './life-spawn.js';
const D = document, esc = s => String(s ?? '').replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const AK = {
  commute_transit: '출퇴근길', work_focus: '일하는 중', lunch_local: '점심 먹으러 가는 길', breakfast_local: '아침 먹으러 가는 길', dinner_local: '저녁 먹으러 가는 길', park_leisure: '동네 산책', social_chat: '이웃 만나러 가는 길',
  rain_shelter: '비 피하는 중', errand_shop: '장보기, 볼일', cafe_break: '카페에서 쉬기', dog_walk: '반려견 산책', exercise_run: '운동하러 가는 길', hike: '등산 가는 길', night_fountain: '밤 산책', home_rest: '집에서 쉬는 중', // 13차: 집에서 쉬는데 '외출 중'
};
const meal = (k, h) => k === 'lunch_local' && h < 10 ? 'breakfast_local' : k === 'lunch_local' && h >= 16 ? 'dinner_local' : k; // 식사 칸 이름은 시각으로 (아침 10시 전, 저녁 16시 뒤)
const CSS = `
#koop-bd{
  position:fixed;inset:0;width:100%;height:100%;max-width:none;max-height:none;margin:0;border:0;box-sizing:border-box;
  padding:max(12px,env(safe-area-inset-top)) max(20px,env(safe-area-inset-right)) max(12px,env(safe-area-inset-bottom)) max(20px,env(safe-area-inset-left));
  background:radial-gradient(ellipse at 24% 40%,#193449a6,transparent 59%),linear-gradient(105deg,#0a1422aa,#060c17ec 72%);
  backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);opacity:0;transition:opacity .16s
}
#koop-bd.on{opacity:1;transition:none}
#koop-bd::backdrop{background:transparent}
#koop-bd[open]{display:grid;grid-template:minmax(0,1fr)/minmax(0,1fr);place-items:center}
#koop-me{
  width:min(926px,100%);max-height:calc(100dvh - max(12px,env(safe-area-inset-top)) - max(12px,env(safe-area-inset-bottom)));color:var(--ink,#f8fafc);
  font:500 15px/1.55 "Pretendard Variable",system-ui,-apple-system,sans-serif;word-break:keep-all;overflow-wrap:anywhere;
  opacity:0;transition:opacity .16s ease-out
}
#koop-me.on{opacity:1}
#koop-me .sheet{
  display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);grid-template-areas:"card wish" "card details" "card actions";
  column-gap:clamp(28px,5vw,68px);row-gap:22px;max-height:inherit;overflow:auto;overscroll-behavior:contain;
  scrollbar-width:thin;scroll-padding-block:8px
}
#koop-me .wish{grid-area:wish;align-self:end}
#koop-me .caption{display:flex;align-items:center;gap:8px;color:#ffdc8e;font-weight:750;font-size:14px;letter-spacing:.05em}
#koop-me .caption:after{content:"";width:72px;height:1px;margin-left:4px;background:linear-gradient(90deg,#ffdc8e77,transparent)}
#koop-me .caption svg{width:18px;height:18px;fill:currentColor}
#koop-me h2{margin:8px 0 0;font-size:clamp(24px,2.3vw,31px);font-weight:780;line-height:1.35;letter-spacing:-.035em;text-wrap:balance}
#koop-me .document{grid-area:card;align-self:center;container-type:inline-size;min-width:0}
/* Size the paper, type and portrait together, including on narrow desktop windows. */
#koop-me .id-card{
  position:relative;isolation:isolate;aspect-ratio:85.6/53.98;overflow:hidden;border-radius:3.7cqi;color:#102f45;
  background:#e7f2f3 url("${new URL('./citizen-landscape.svg', import.meta.url)}") center/100% 100%;
  box-shadow:inset 0 0 0 1px #fff8,inset 0 -2px 2px #10314530;font-size:3.6cqi;line-height:1.3
}
#koop-me .issuer{position:absolute;inset:0 5% auto;height:21%;display:flex;align-items:center;gap:1.7cqi;border-bottom:1px solid #224d5d32;font-size:4.1cqi;letter-spacing:.22em;font-weight:850;color:#194e64}
#koop-me .issuer svg{width:6.2cqi;flex:none}
#koop-me .issuer small{margin-left:auto;font-size:2.75cqi;letter-spacing:.17em;font-weight:800}
#koop-me .identity{position:absolute;inset:26% 5% auto;display:grid;grid-template-columns:32% minmax(0,1fr);gap:5cqi;align-items:center}
#koop-me .photo{position:relative;aspect-ratio:4/5;overflow:hidden;border-radius:1.6cqi;background:#bfd3de;box-shadow:0 0 0 .45cqi #fff,0 1cqi 2cqi #26485c2b}
#koop-me .photo>*{position:absolute;inset:0;width:100%;height:100%}
#koop-me h3{font-size:7.1cqi;font-weight:850;line-height:1.14;letter-spacing:.09em;margin:0 0 1cqi}
#koop-me .role{display:flex;gap:2.2cqi;align-items:baseline;font-size:3.7cqi;color:#365462;margin-bottom:3cqi;font-weight:600}
#koop-me .role span:first-child{flex:none}
#koop-me .role span+span{border-left:1px solid #3e687b55;padding-left:2.2cqi}
#koop-me .fact{display:grid;grid-template-columns:13.5cqi 1fr;gap:1.5cqi;align-items:baseline;margin-top:1.3cqi;font-weight:680;font-variant-numeric:tabular-nums}
#koop-me .fact small{font-size:3.2cqi;font-weight:600;color:#40606f}
#koop-me .fact span{text-wrap:pretty}
#koop-me .fact em{font-size:2.9cqi;font-style:normal;font-weight:500;color:#465c6a}
#koop-me:lang(en) .fact{grid-template-columns:10cqi 1fr;font-size:3.2cqi;margin-top:1cqi}
#koop-me:lang(en) h3{font-size:4.9cqi;letter-spacing:0}
#koop-me:lang(en) .role{font-size:3.3cqi;margin-bottom:1.6cqi}
#koop-me .details{grid-area:details;display:grid;align-content:center;gap:20px;min-width:0}
#koop-me .p{margin:0;line-height:1.7;font-size:16px;color:#d4deeb;text-wrap:pretty}
#koop-me .n{display:grid;grid-template-columns:auto minmax(0,1fr);gap:18px;align-items:center;border-top:1px solid #ffffff30;padding-top:18px}
#koop-me time{display:flex;align-items:center;gap:7px;color:#a8deff;font-size:18px;font-weight:720;font-variant-numeric:tabular-nums}
#koop-me time svg{width:19px}
#koop-me .activity{display:grid;gap:2px;border-left:1px solid #ffffff33;padding-left:18px;line-height:1.45}
#koop-me .n small{font-size:13px;color:#b5c6d9}
#koop-me .b{grid-area:actions;align-self:start;display:grid;grid-template-columns:minmax(0,1fr);gap:4px}
#koop-me .b .me{background:none;border:0;color:#b5c6d9;font:600 13px/1.3 inherit;text-decoration:underline;text-underline-offset:3px;padding:6px 12px;min-height:44px;cursor:pointer;justify-self:center}
#koop-me .b .me:hover{color:#e2edf7}
#koop-me .ui-b{justify-content:center;text-align:center;min-height:48px;font-size:15px;padding:9px 6px;border-radius:12px;letter-spacing:-.015em}
#koop-me .ui-b svg{width:17px;height:17px;flex:none}
#koop-me .ui-b:active{filter:brightness(.86)}
#koop-me .ui-b:focus-visible,#koop-me .sheet:focus-visible{outline:2px solid #8fdafa;outline-offset:-3px}
@media(max-width:940px),(max-height:520px){
  #koop-me .sheet{column-gap:28px;row-gap:15px}
  #koop-me h2{font-size:22px;margin-top:6px}
  #koop-me .details{gap:14px}
  #koop-me .p{font-size:14px}
  #koop-me .n{gap:12px;padding-top:14px}
  #koop-me time{font-size:16px}
  #koop-me .activity{padding-left:12px}
  #koop-me .ui-b{font-size:14px}
}
@media(max-width:759px) and (min-height:521px),(max-width:479px){
  #koop-bd{background:radial-gradient(ellipse at 50% 30%,#142e46b3,#070e1bf5 74%)}
  #koop-me{width:min(410px,100%)}
  #koop-me .sheet{grid-template-columns:minmax(0,1fr);grid-template-areas:"wish" "card" "details" "actions";row-gap:22px;scroll-padding-bottom:65px}
  #koop-me .wish{text-align:center}
  #koop-me .caption{justify-content:center}
  #koop-me .caption:before{content:"";width:52px;height:1px;background:linear-gradient(90deg,transparent,#ffdc8e77);margin-right:4px}
  #koop-me .caption:after{width:52px}
  #koop-me .p{font-size:15px}
  #koop-me .details{gap:18px}
}
@media(max-width:759px),(max-height:520px){
  #koop-me .b{position:sticky;bottom:0;z-index:1}
  #koop-me .ui-b:not(.pri){background:#202c3e}
}
@media(max-height:660px),(max-width:359px){
  #koop-me .sheet{row-gap:12px;column-gap:18px}
  #koop-me h2{font-size:19px}
  #koop-me .details{gap:10px}
  #koop-me .n{padding-top:10px;font-size:14px}
  #koop-me .p{font-size:14px;line-height:1.5}
  #koop-me .ui-b{min-height:44px;font-size:13px}
}
@media(max-width:359px),(max-width:720px) and (max-height:520px){
  #koop-me .ui-b svg{display:none}
  #koop-me .b{gap:2px}
  #koop-me .n small{font-size:12px}
}
@media(max-height:520px) and (min-width:480px){
  #koop-me{width:min(786px,100%)}
  #koop-me .sheet{grid-template-columns:1fr 1.1fr}
}
@media(max-height:520px) and (min-width:480px) and (max-width:600px){
  #koop-bd{padding-inline:max(12px,env(safe-area-inset-left)) max(12px,env(safe-area-inset-right))}
  #koop-me .sheet{column-gap:12px;row-gap:9px}
  #koop-me h2{font-size:17px}
  #koop-me .p{font-size:13px}
  #koop-me .n{gap:7px}
  #koop-me time{font-size:14px}
  #koop-me time svg{display:none}
  #koop-me .activity{padding-left:7px}
}
body.photo-mode #koop-me{display:none}
body.mb-touch:not(.photo-mode) :is(#mb-root,#mb-top,#npc-life-btn,#life-pill,#hud,#toast,#npc-prompt){visibility:hidden!important}
@media(prefers-reduced-motion:reduce){#koop-me,#koop-bd,#koop-me .ui-b{transition:none}}
`;

// 시민 자료에는 나이만 있다. 같은 시민의 가상 생일은 해가 바뀌어도 유지한다.
function birthday(n) {
  const day = hashString(n.uuid) % 365;
  const birth = new Date(Date.UTC(2025, 0, 1 + day)).toISOString().slice(5, 10);
  const today = new Date(Date.now() + 9 * 3600000).toISOString();
  const year = Number(today.slice(0, 4)) - n.age - Number(today.slice(5, 10) < birth);
  return year + '.' + birth.replace('-', '.');
}

// While the player reads the start screen: get ready what run() waits for, one thing at a time and in the order it asks.
// Nobody is chosen or moved here. A press of Start (stop) ends it, and run() shares whatever is under way.
export async function ahead(G, bs, { avatar, places }, stop) {
  const rest = () => new Promise(r => globalThis.requestIdleCallback ? requestIdleCallback(r, { timeout: 400 }) : setTimeout(r, 60));
  const steps = [
    () => G.ensureNpc(),
    () => import(new URL('npc/npc-ui.js', D.baseURI).href),
    () => Promise.all([import(new URL('god/body.js', D.baseURI).href), import(new URL('god/descend.js', D.baseURI).href), prepareLifeControls()]),
    async () => {
      if (bs.u?.startsWith('nsim:')) return; // Contact a server only after the player chooses to resume.
      const [m, { citizenAvatar }, n] = await Promise.all([avatar(), import('./citizen-avatar.js'), G.npc?.resolveCitizen(bs.u, bs)]);
      if (n?.uuid === bs.u && !stop()) await m.preload(n.profile ?? citizenAvatar(n));
    },
    ...places,
  ];
  // No frame is drawn yet, so nothing else hands the queued shaders and pictures to the graphics card before the first one.
  // A flush alone may be put off by the driver. A fence is not. It goes on until the press.
  const gl = G.renderer?.getContext?.();
  const send = gl?.fenceSync && setInterval(() => {
    if (stop() || gl.isContextLost()) return clearInterval(send);
    gl.deleteSync(gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0));
    gl.flush();
  }, 400);
  for (const step of steps) {
    await rest();
    if (stop()) return;
    try { await step(); } catch (e) { console.warn('[start]', e); }
  }
}

export async function run(G, bs, toast, onReady) {
  // The Start button committed to a citizen. Fetch navigation alongside
  // the citizen models, then let liveAs bind it to the verified identity.
  const starting = bs.u && !G.npc?.life;
  if (starting) {
    void prepareLifeControls().catch(() => {});
    // Load the storage module with the controls. Only liveAs can switch
    // wallets, and only after the selected identity is actually resolved.
    void import(new URL('god/body.js', D.baseURI).href).catch(() => {});
  }
  const descent = starting && import(new URL('god/descend.js', D.baseURI).href).catch(() => null);
  const npc = await G.ensureNpc();
  await npc.readyPromise;
  // 시작이 늦어져 먼저 열린 도시에서 이미 다른 생활을 시작했다면 기존 요청을 취소한다.
  if (npc.life) return;
  // 일정 파일과 시작 명단의 버전이 달라도 다른 사람의 지갑과 기억을 열지 않는다.
  const national = bs.u?.startsWith('national:');
  const remote = national || /^(kr|census|nsim):/.test(bs.u);
  const n = remote ? await npc.resolveCitizen(bs.u, bs) : npc.who(bs.u);
  if (npc.life) return;
  if (!bs.u || n?.uuid !== bs.u || !n.plan?.length) {
    toast?.('선택한 시민의 일과를 불러오지 못했어요.');
    return;
  }
  // 12차 비평: 몸은 역 출구가 아니라 그 시각 일과의 자리 둘레 보도에서 시작한다. liveAs가 옮긴다 (public/npc/life-spawn.js)
  //   (부팅은 그 자리에서 가까운 역 출구 앞에서 하므로 옮기는 거리는 1.2 km 안팎)
  if (npc.life) return;
  // 20차: 이어서 살기(bs.cont)는 저장한 자리(부팅 자리)와 시각 그대로. 일과 자리로 옮기지 않고 소개 카드와 강림도 건너뛴다
  const arrival = { keep: bs.cont ? { lat: bs.lat, lon: bs.lon } : null }, st = G.st;
  await npc.liveAs(n, 1, bs.h, arrival);
  const life = 'life' in arrival ? arrival.life : npc.life;
  const current = () => npc.life === life;
  if (life?.n !== n || !current()) return;
  // 첫 장면은 계속 선택한 코디를 기다린다. 느린 기기에서 도시가 먼저
  // 열리면 강림과 확인을 옷이 다 만들어질 때까지 늦추지 않는다.
  const ready = () => { if (current()) onReady?.(); };
  if (arrival.appearance?.then) arrival.appearance.then(ready, e => { console.warn('[avatar]', e); ready(); });
  else ready();
  if (bs.cont) { const tr = globalThis.__i18n?.tr?.('▶ {0} 씨의 하루를 이어서 살아요') ?? '▶ {0} 씨의 하루를 이어서 살아요'; toast?.(tr.replace('{0}', globalThis.__i18n?.person?.(n.displayName) ?? n.displayName)); return; }
  const busy = () => st.mode && st.mode !== 'walk' || D.body.classList.contains('ui-modal') ||
    D.body.classList.contains('photo-mode') || G.map?.bigOpen || G.ui?.isOpen ||
    npc.open || G.avatar?.wardrobeOpen || D.getElementById?.('ph')?.classList.contains('on');
  const x = st.pos.x, z = st.pos.z;
  // 로딩 화면 뒤에서 몸이 저절로 밀린 거리(좁은 틈에서 빠져나오기, 강물)는 플레이어가 걸은 것이 아니다. 화면이 열릴 때의 자리부터 잰다
  const loading = D.getElementById?.('loading'), covered = () => loading?.isConnected && loading.style.display !== 'none', from = { x, z };
  const settle = () => {
    // Never absorb an input or teleport on the first uncovered frame.
    if (!current() || !covered()) return;
    from.x = st.pos.x; from.z = st.pos.z;
    requestAnimationFrame(settle);
  };
  settle();
  const left = () => (!covered() && Math.hypot(st.pos.x - from.x, st.pos.z - from.z) > 30) ||
    D.body.classList.contains('hm-in') || D.body.classList.contains('ci-inside');
  const b = n.plan.find(r => bs.h >= r[0] && bs.h < r[1]) || n.plan[0], an0 = n.anchors[b[3]] || n.anchors.home;
  // 카드의 거리는 HUD(npc-ui lifeStep)와 같은 목표(여가면 nearLeisure 대체 자리)에서, 옮긴 뒤의 자리로 잰다
  const O = G.manifest.origin, here = { lat: O.lat - z / O.kz, lon: O.lon + x / O.kx };
  const an = nearLeisure(n, b[2], an0, here, null) || an0;
  const ax = (an.lon - O.lon) * O.kx, az = (O.lat - an.lat) * O.kz, d = Math.round(Math.hypot(ax - st.pos.x, az - st.pos.z));
  const hh = `${Math.floor(bs.h)}:${String(Math.floor((bs.h % 1) * 60)).padStart(2, '0')}`;

  // Reuse the descent time. A slow or offline story module must never hold up the choice.
  let wishText = '';
  const preview = import(new URL('god/vignette.js', D.baseURI).href)
    .then(m => m.previewWish(n, npc, bs.h)).then(text => { wishText = text?.replace(/^(wants|Want) /, 'I want '); }).catch(() => {});

  // 강림 연출 (public/god/descend.js): 하늘에서 빛이 내려와 이 사람에게 깃든 뒤에 소개 카드를 띄운다
  const active = () => current() && !left() && !busy();
  if (descent) await descent.then(m => {
    if (!m || !active()) return;
    st.camYaw = Math.atan2(ax - st.pos.x, az - st.pos.z) - Math.PI;
    return m.play(G, n.displayName, active);
  }).catch(() => {});
  // 27차 비평: 시작이 느리면 카드가 이미 걷기 시작한 사람 앞에 30초 뒤에 떠서 걸음을 끊었다.
  //   카드를 기다리는 동안 움직이면(이동 키, 폰 조이스틱, 3 m 넘게) 카드를 띄우지 않고 짧은 알림만 남긴다
  let acted = false;
  const MOVE = /^(?:Key[WASD]|Arrow(?:Up|Down|Left|Right))$/, onKey = e => { if (MOVE.test(e.code)) acted = true; };
  const onPad = e => { if (e.target?.closest?.('#mb-stickzone,#mb-stick')) acted = true; };
  addEventListener('keydown', onKey, true); addEventListener('pointerdown', onPad, true);
  const moved = () => acted || Math.hypot(st.pos.x - from.x, st.pos.z - from.z) > 3;
  // 연출 모듈이 오프라인이어도 로딩을 먼저 끝내거나 사용자가 연 창을 덮지 않는다.
  while (current() && !left() && (busy() || D.hidden || covered()))
    await new Promise(requestAnimationFrame);
  removeEventListener('keydown', onKey, true); removeEventListener('pointerdown', onPad, true);
  if (!current() || left()) return;
  // 그 사람으로 사는 것을 받아들인 뒤: 한 번만 보이는 안내, 몇 초 뒤 첫 이야기
  const begin = () => {
    if (!globalThis.__tipOnce) globalThis.__tipOnce = 1, toast?.('💡 할 일은 왼쪽 위 장소 카드 아래 줄에 늘 보여요. 카드를 누르면(PC는 마우스를 올리면) 장소와 이 사람 정보가 펼쳐져요'); // 19차 비평: 깃들 때마다 같은 안내가 떴다. 한 세션에 한 번
    // 선택 시간이 있는 첫 이야기는 안내와 메뉴가 끝난 뒤 시작한다.
    const story = () => {
      if (!current()) return;
      if (D.hidden || busy() || D.getElementById?.('god-wake') || D.getElementById?.('ui-coach')?.classList.contains('open')) {
        setTimeout(story, 1000);
        return;
      }
      import(new URL('god/vignette.js', D.baseURI).href).then(m => current() && m.start(n, bs.h)).catch(() => {});
    };
    setTimeout(story, 4000);
  };
  if (moved()) {
    const tr = globalThis.__i18n?.tr?.('▶ 오늘은 {0} 씨의 하루를 살아요') ?? '▶ 오늘은 {0} 씨의 하루를 살아요';
    toast?.(tr.replace('{0}', globalThis.__i18n?.person?.(n.displayName) ?? n.displayName));
    return begin();
  }
  const s = D.createElement('style'); s.textContent = CSS; D.head.appendChild(s);
  const el = D.createElement('div'); el.id = 'koop-me';
  // 처음 한 번만 프롤로그 (docs/STORY.md): 당신은 바깥에서 온 신이고, 시민에게 깃들어야 세상을 만질 수 있다
  const god = window.__god, pro = god && !god.s.i;
  if (pro) { god.s.i = 1; god.sv(); }
  const home = n.anchors.home?.label || n.districtShort || n.region;
  const address = [n.province && !home?.startsWith(n.province) ? n.province : '', home].filter(Boolean).join(' ');
  const role = !n.occupation || n.occupation === '무직' ? '동네 주민' : n.occupation;
  const intro = introductions[n.uuid] || (national ? n.hobbies_and_interests : n.persona);
  // 27차 비평: 일과에서 만든 몸의 persona는 '이름 (나이) 주소 / 직업' 자료 한 줄이라 카드 위 이름, 나이, 거주지와 겹친다. 소개 줄로 쓰지 않는다
  const hasIntro = intro && !/…|\.\.\./.test(intro) && !/^\S+ \(\d+\) .+ \/ /.test(intro);
  const fallback = pro && god.s.q !== 0 ? '이 사람의 소원 하나를 이뤄 주세요' : '오늘은 이 사람의 하루를 살아요'; // 27차: 시작 화면에서 이미 고른 사람이라 다시 묻지 않는다
  const wishHeading = () => `<div class="caption">
      <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 1.5 15.3 8l7.2 1-5.2 5.1 1.3 7.3-6.6-3.5-6.6 3.5 1.3-7.3L1.5 9l7.2-1Z"/></svg>
      <span>${wishText ? '오늘의 소원' : '오늘의 시민'}</span></div>
    <h2 id="koop-wish"${wishText ? ' translate="no"' : ''}>${wishText ? esc(wishText) : fallback}</h2>`;
  el.innerHTML = `<div class="sheet" tabindex="0">
    <div class="wish">${wishHeading()}</div>
    <div class="document"><div class="id-card">
      <div class="issuer"><svg viewBox="0 0 32 32" fill="currentColor" aria-hidden="true">
        ${[0,72,144,216,288].map(a => `<path d="M16 14C13 12 8 7 12 3Q14 1 16 3Q18 1 20 3C24 7 19 12 16 14Z" transform="rotate(${a} 16 16)"/>`).join('')}
        <circle cx="16" cy="16" r="2.9" fill="#c68f45"/>
      </svg><span>시민증</span><small translate="no">KO-OP KOREA</small></div>
      <div class="identity">
        <div class="photo" aria-hidden="true"><svg viewBox="0 0 80 100" fill="#85a3b9"><circle cx="40" cy="36" r="19"/><path d="M0 100Q1 63 40 63T80 100Z"/></svg><canvas hidden width="240" height="300"></canvas></div>
        <div><h3 id="koop-name" data-pn>${esc(n.displayName)}</h3>
          <div class="role"><span>${esc(n.age)}세</span><span>${esc(role)}</span></div>
          <div class="fact"><small>생년월일</small><span>${birthday(n)} <em>(가상)</em></span></div>
          ${address ? `<div class="fact"><small>거주지</small><span data-pl>${esc(address)}</span></div>` : ''}
        </div>
      </div>
    </div>
    </div>
    <div class="details">
    ${hasIntro ? `<p class="p">${national ? '<b>관심사</b> ' : ''}${esc(intro)}</p>` : ''}
    <div class="n"><time><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="9.5"/><path d="M12 6v6l4 2"/></svg>${hh}</time>
      <div class="activity"><b>${esc(AK[meal(b[2], bs.h)] || '외출 중')}</b><small><span data-pl>${esc(an.label)}</span> <span>${d < 120 ? '바로 이 근처' : d.toLocaleString() + 'm 앞'}</span></small></div>
    </div></div>
    <div class="b"><button type="button" class="ui-b pri y" autofocus><span>하루 시작</span><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h16m-6-6 6 6-6 6"/></svg></button><button type="button" class="me">내 모습으로 하기</button></div></div>`;
  // 27차 비평: 시작 화면에서 '이 사람의 하루 살기'를 누른 사람에게 '이 사람으로 살기 / 내 모습으로 시작'을 한 번 더 물었다.
  //   이제 카드는 소개이고 버튼 하나(하루 시작, 바깥 누르기, Esc, 움직이기 모두 같음). 내 모습으로 하기는 작은 글자 버튼으로 남긴다
  // 8차: 카드는 고를 때까지 기다리는 창이라 뒤를 살짝 어둡게 덮는다 (폰에서 카드가 조이스틱, 버튼과 겹쳐 보이던 것). 바깥을 누르면 이 사람으로 산다
  const bd = D.createElement('dialog'); bd.id = 'koop-bd'; bd.setAttribute('aria-labelledby', 'koop-name');
  bd.setAttribute('aria-describedby', 'koop-wish');
  bd.append(el); D.body.appendChild(bd);
  G.keys?.clear();
  G.mobile?.clearVirtualInputs?.();
  bd.showModal?.();
  // Autofocus can scroll a short viewport past the wish and ID.
  el.querySelector?.('.sheet')?.scrollTo?.(0, 0);
  let open = true;
  if (!wishText) preview.then(() => {
    if (wishText && open && current()) el.querySelector('.wish').innerHTML = wishHeading();
  });
  Promise.resolve(arrival.appearance).then(applied => {
    if (applied !== false && open && current() && G.avatar?.drawIdPhoto)
      G.avatar.drawIdPhoto(el.querySelector('canvas'), G.renderer);
  }).catch(e => console.warn('[avatar photo]', e));
  G.ensureUi?.().then(u => u?.addBusy?.(() => open)).catch(() => {});
  D.exitPointerLock?.();
  requestAnimationFrame(() => {
    if (!open) return;
    if (!current()) return close(true);
    el.classList.add('on'); bd.classList.add('on');
  });
  const close = keep => {
    if (!open) return; open = false; el.classList.remove('on'); setTimeout(() => { bd.remove(); s.remove(); }, 300); // 카드가 사라지는 0.3초 동안도 뒤를 덮어 둔다 (반쯤 보이는 카드가 버튼과 겹쳐 보이지 않게)
    removeEventListener('keydown', kd, true);
    clearInterval(mv);
    if (!current()) return;
    if (!keep) void npc.liveAs(void 0);
    else begin();
  };
  // 고르지 않고 움직이거나(30 m) 순간이동, 집,가게에 들어가면 이미 깃든 상태 그대로 받아들인 것으로 보고 닫는다. 예전엔 카드가 수영, 비행, 집 안까지 화면 아래를 계속 가렸다
  const mv = setInterval(() => { if (!current() || left() || G.map?.bigOpen || G.ui?.isOpen || D.getElementById?.('ph')?.classList.contains('on')) close(true); }, 500); // 27차: 큰 지도, 메뉴, 폰 위에 카드를 남기지 않는다
  const [yes, no] = el.querySelectorAll('button');
  // 모달 아래의 검색, 이동, 메뉴 단축키를 막는다. 시민을 떠나는 선택은 두 번째 버튼뿐이다.
  const kd = e => {
    e.stopImmediatePropagation();
    if (e.key === 'Escape' || /^(?:Key[WASD]|Arrow(?:Up|Down|Left|Right))$/.test(e.code)) { e.preventDefault(); close(true); }
    if (e.key === 'Tab') {
      const sheet = el.querySelector('.sheet');
      const order = sheet.scrollHeight > sheet.clientHeight ? [sheet, yes, no] : [yes, no];
      e.preventDefault();
      order[(order.indexOf(D.activeElement) + (e.shiftKey ? -1 : 1) + order.length) % order.length].focus();
    }
  };
  addEventListener('keydown', kd, true);
  bd.oncancel = e => { e.preventDefault(); close(true); };
  yes.onclick = () => close(true); no.onclick = () => close(false);
  bd.onclick = e => { if (e.target === bd) close(true); };
}
