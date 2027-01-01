// Shared outdoor HUD. Existing buttons keep their original handlers and keyboard bindings.
import { levelOf } from '../god/levels.js';
import { mountNearby } from './nearby.js';

import { instruments } from './instruments.js';
import { screens } from './screens.js';
import { mapPlace } from './map-place.js';

const draw = {
net:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2c-6 5-6 15 0 20 6-5 6-15 0-20Z',
grid:'M3 3h18v18H3zM9 3v18M15 3v18M3 9h18M3 15h18',
share:'M12 16V2M7 7l5-5 5 5M5 11H3v10h18V11h-2',
dismiss:'M5 5l14 14M5 19L19 5',
book:'M3 4q4-2 9 1 5-3 9-1v16q-4-2-9 1-5-3-9-1ZM12 5v16',
goal:'M20 11a8 8 0 1 1-7-7M16 11a4 4 0 1 1-4-3M12 12l9-9m-4 0v4h4',
pulse:'M2 12h5l3-8 4 16 3-8h5',
spark:'M12 2Q13 11 22 12 13 13 12 22 11 13 2 12 11 11 12 2Z',
drop:'M12 2Q6 10 6 15a6 6 0 0 0 12 0q0-5-6-13Z',
box:'M12 2 3 7v10l9 5 9-5V7ZM3 7l9 5 9-5M12 12v10M7 5l9 5',
pad:'M7 6H17q4 0 5 11-1 5-6-1H8q-5 6-6 1Q3 6 7 6ZM6 11h4m-2-2v4m7-2h.2m2-2h.2',
monitor:'M2 4h20v13H2ZM12 17v4m-5 0h10',
fuel:"M4 21V4q0-1 1-1h8q1 0 1 1v17M2 21h14M4 11h10M17 4l4 4v10q0 3-3 2-1-.5-1-2v-3q0-2-3-2M19 6v4l2 1",
fix:"M21 5.5 17 9l-2.5-2.5L18 2.6a6.4 6.4 0 0 0-8.3 7.8L2.9 17a2.9 2.9 0 0 0 4.1 4.1l6.8-6.9A6.4 6.4 0 0 0 21 5.5Z",
siren:"M3 18H21v3H3ZM6 18v-5a6 6 0 0 1 12 0v5M12 2V4M4 5l1.5 1.5M20 5l-1.5 1.5M1 12h2m18 0h2M9 14v-1q0-2 2-2.5",
brake:"M2 6q-4 6 0 12M22 6q4 6 0 12M20 12a8 8 0 1 1-16 0 8 8 0 0 1 16 0M10 16V8h3a2.5 2.5 0 0 1 0 5h-3",
bolt:"M14 2 4 14h7l-1 8 10-13h-7Z",
out:"M11 3H4v18h7M8 12h14m-5-5 5 5-5 5",
drive:"M2 7a10 10 0 0 1 20 0M12 5a8.5 8.5 0 1 0 .01 0M4 12q8-4 16 0M4 14q7-1 7 8m2 0q1-9 7-8",
radio:"M2 8h20v12H2ZM3 8 18 2M12 14a3 3 0 1 1-6 0 3 3 0 1 1 6 0m3-2h4m-4 4h3",
settings:'M3 7h4m4 0h10M3 17h10m4 0h4M11 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0M17 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
map:'M3 5l6-3 6 3 6-3v17l-6 3-6-3-6 3ZM9 2v17m6-14v17',
talk:'M4 4h16q2 0 2 2v10q0 2-2 2H10l-6 4v-4q-2 0-2-2V6q0-2 2-2ZM7 11h.2m4.8 0h.2m4.8 0h.2',
hand:'M9 13V4a1.5 1.5 0 0 1 3 0v7-3a1.5 1.5 0 0 1 3 0v3-2a1.5 1.5 0 0 1 3 0v3-1a1.5 1.5 0 0 1 3 0v4q0 6-5 6h-5q-2 0-4-3l-4-6q-1-2 1-2l5 4',
seat:'M3 13h18v3H3zM5 16v4m14-4v4M4 9V5h16v4H4Zm3 0v4m10-4v4',
lift:'M4 10V3h16v18H4V10ZM12 3v18M6 11l2-2 2 2m4 2 2 2 2-2',
bus:'M5 17V5q0-2 2-2h10q2 0 2 2v12q0 2-2 2H7q-2 0-2-2ZM5 7h14M5 13h14M8 16h1m6 0h1M7 19v2m10-2v2M2 9v3m20-3v3',
taxi:'M4 11l2-5h12l2 5M3 18v-5q0-2 2-2h14q2 0 2 2v5ZM5 18v2m14-2v2M6 14.5h2m8 0h2M10 3h4',
food:'M4 11h16c-.4 5-3.4 8-8 8s-7.6-3-8-8ZM2 11h20M9 21h6M8 7c1.5-1-.8-2 1-4M12 7c1.5-1-.8-2 1-4M16 7c1.5-1-.8-2 1-4',
cafe:'M3 9h14v5a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5ZM17 10h2a3 3 0 0 1 0 6h-2M7 3v2m4-2v2m4-2v2',
work:'M4 7h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2ZM8 7V4h8v3M2 12q10 4 20 0M12 12v3',
shop:'M5 7h14l2 14H3L5 7Zm4 2V6a3 3 0 0 1 6 0v3',
tree:'M12 2 5 12h3l-4 6h16l-4-6h3L12 2ZM12 18v4',
moon:'M21 14A9 9 0 0 1 10 3a9 9 0 1 0 11 11Z',
umbrella:'M2 13a10 9 0 0 1 20 0H2Zm10-9V2m0 11v6a2 2 0 0 0 4 0',
shirt:'M8 3a4 4 0 0 0 8 0l6 3-2 5-3-1v11H7V10l-3 1-2-5Z',
star:'M12 2.5l3 6.2 6.8 1-4.9 4.8 1.1 6.8-6-3.2-6 3.2 1.1-6.8-4.9-4.8 6.8-1Z',
camera:'M4 6.5h3l2-3h6l2 3h3a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8.5a2 2 0 0 1 2-2ZM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
more:'M4 12h.2M12 12h.2M20 12h.2',
fly:'M14 22.5C8 22.2 6.5 20 5.8 17.6L9.8 18.6C5.9 17 3.8 15.4 3 12.2L8.6 14C4.7 12.2 2.4 10.1 1.8 6.6L10.6 9.4Q14 10.5 14 14.1Z',
// The sky suit: somebody in the air with the wings of the suit spread.
suit:'M14.3 4.6a2.3 2.3 0 1 1-4.6 0 2.3 2.3 0 1 1 4.6 0M9.5 9h5l7.5 4.5-6.5 1 1.5 7-5-4.5-5 4.5 1.5-7-6.5-1Z',
auto:'M21 3 3 11l8 2 2 8Z',
menu:'M4 6h16M4 12h16M4 18h16',
pin:'M19 10q0 5-7 12-7-7-7-12a7 7 0 1 1 14 0ZM14.5 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',
route:'M21 3 3 11l8 2 2 8Z',
directions:'M6 15a3 3 0 1 0 0 6 3 3 0 1 0 0-6ZM18 3a3 3 0 1 0 0 6 3 3 0 1 0 0-6ZM15 6H7a3 3 0 0 0 0 6h10a3 3 0 0 1 0 6H9',
search:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0M16 16l5 5',
phone:'M7 2h10q2 0 2 2v16q0 2-2 2H7q-2 0-2-2V4q0-2 2-2ZM10 18.5h4',
life:'M2 10.5 12 2l10 8.5M5 9v11a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9M9 21v-7h6v7',
people:'M13.5 8a3.8 3.8 0 1 1-7.6 0 3.8 3.8 0 1 1 7.6 0M2.5 20v-1q0-4 7.2-4t7.2 4v1M16.7 5a3.6 3.6 0 0 1 0 6.6M19 15q3 1 3 4v1',
quests:'M9 5H6q-2 0-2 2v13q0 2 2 2h12q2 0 2-2V7q0-2-2-2h-3M9 3h6v4H9ZM8.5 14l2.5 2.5 5-5',
train:'M5 16V6q0-3 7-3t7 3v10q0 2-2 2H7q-2 0-2-2ZM5 11h14M8 14.5h1m6 0h1M8 18l-3 4m11-4 3 4M12 4v7',
jump:'M12 19V4M5 11l7-7 7 7M4 21h16',
rise:'M12 20V4M5 11l7-7 7 7',
sink:'M12 4v16M5 13l7 7 7-7',
land:'M12 3v14M5 10l7 7 7-7M4 21h16',
run:'M17 4a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0M5 11l2-4 5 1 3 4h5M12 8l-3 6 5 2 1 6M9 14l-3 5H2',
car:'M4 10l2-5h12l2 5M3 17v-5q0-2 2-2h14q2 0 2 2v5ZM5 18v2m14-2v2M6 13.5h2m8 0h2',
view:'M2 12q10-15 20 0-10 15-20 0ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
}
const ic=(key,size=20)=>key === 'fly'
  ? '<svg aria-hidden="true" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><g transform="translate(0 1)"><path d="'+draw.fly+'"/><path transform="translate(32 0) scale(-1 1)" d="'+draw.fly+'"/></g></svg>'
  : '<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+draw[key]+'"/></svg>'

const $ = id => document.getElementById(id);
const label = (el, text) => {
  el.title = text;
  el.setAttribute('aria-label', text);
};

// A tap still opens the travel map. While held, show the live canvas clear
// of the player's thumb. A pointer release must not turn into a teleport tap.
function mapPreview(button) {
  let timer, pointer, consumed = false;
  function end() {
    clearTimeout(timer);
    pointer = null;
    button.classList.remove('map-preview');
  }
  button.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0 || pointer != null) return;
    consumed = false;
    pointer = e.pointerId;
    button.setPointerCapture(pointer);
    timer = setTimeout(() => {
      consumed = true;
      button.classList.add('map-preview');
    }, 330);
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    button.addEventListener(type, e => { if (e.pointerId === pointer) end(); });
  }
  button.addEventListener('contextmenu', e => { if (pointer != null || consumed) e.preventDefault(); });
  button.addEventListener('click', e => {
    if (consumed && e.detail) {
      consumed = false;
      e.preventDefault();
      e.stopImmediatePropagation();
    }
  }, true);
  window.addEventListener('blur', end);
  document.addEventListener('visibilitychange', end);
}

export function mount(game, ensureLife) {
  const body = document.body;
  // Handle Tab only inside the active window. Quests and native dialogs manage their own focus.
  document.addEventListener('keydown', e => {
    if (e.key !== 'Tab' || e.defaultPrevented) return;
    const pane = e.target.closest?.('#life-win.on,#npc-drawer.open,#sw-srch.open,#ui-menu.open,#bigmap,#garage,#rc-modal,#seoul-metro-modal,#oss-modal,#koop-share');
    if (!pane) return;
    const controls = [...pane.querySelectorAll('button,select,input,textarea,summary,a[href],[tabindex]')]
      .filter(b => b.tabIndex >= 0 && !b.disabled && b.getClientRects().length && getComputedStyle(b).visibility !== 'hidden');
    const first = controls[0], last = controls.at(-1);
    if (!first || e.target !== (e.shiftKey ? first : last)) return;
    e.preventDefault();
    (e.shiftKey ? last : first).focus();
  });
  const actions = [
    ['life', '나의 생활', '⇧ J', () => ensureLife().then(l => l.toggle())],
    ['people', '동네 시민', '⇧ N', () => game.ensureNpc().then(n => n.openDrawer())],
    ['quests', '퀘스트, 도감', 'J', () => $('quest-btn').click()],
    // 25차 비평: 데스크톱에는 내 차를 부르는 보이는 단추가 없었고, F는 근처 행동(택시, 교통카드, 벤치)이 먼저였다.
    //   폰의 차 버튼(#mb-btn-car)과 같은 toggleCar 길. 차에 탄 동안은 같은 단추가 내리기 (폰은 #mb-btn-car가 맡아 데스크톱만)
    ['car', '내 차 부르기', 'R', () => {
      if (body.matches('.ci-inside,.hm-in') || game.cj?.busy || game.traffic?.wanted?.held) return game.toast('밖으로 나가면 차를 부를 수 있어요');
      game.toggleCar(game.st.mode === 'walk' && !!game.cj?.nearest());
    }],
    ['search', '장소 검색', '/'],
    ['phone', '스마트폰', 'I'],
    ['net', '함께하기', ''],
    ['menu', '메뉴', 'Esc'],
    ['more', '더보기', ''],
  ];
  const counters = [];
  for (const touch of [false, true]) {
    const bar = $(touch ? 'mb-top' : 'topbar');
    const buttons = document.createDocumentFragment();
    for (const [icon, name, key, activate] of actions) {
      if (touch && (icon === 'more' || icon === 'car')) continue;
      const mobileNet = touch && icon === 'net';
      const b = mobileNet || activate ? document.createElement('button') : $(touch ? 'mb-' + icon : icon + '-btn');
      if (mobileNet) {
        b.id = 'mb-net';
        b.onclick = () => { b.blur(); $('net-btn').click(); };
        const net = $('net-btn');
        if (net.dataset.st) b.dataset.st = net.dataset.st;
        if (net.dataset.n) b.dataset.n = net.dataset.n;
      }
      if (icon === 'car') b.id = 'car-btn';
      b.type = 'button';
      b.classList.add('explore-tool');
      b.setAttribute('aria-label', name);
      b.title ||= name;
      b.innerHTML = ic(icon, touch ? 22 : 24) + (key && !touch ? '<kbd>' + key + '</kbd>' : '');
      if (icon === 'people') {
        // 21차 비평: 폰의 친구 아이콘은 숫자 배지만 있어 무엇인지 몰랐다. 아이콘 아래 작은 이름 (깃들기, 대화가 여기서 열린다)
        if (touch) { b.classList.add('et-lbl'); b.insertAdjacentHTML('beforeend', '<small>사람들</small>'); }
        const badge = document.createElement('span');
        badge.className = 'citizen-count';
        b.append(badge);
        counters.push(badge);
      }
      if (activate) b.onclick = async () => {
        if (b.getAttribute('aria-busy') === 'true') return;
        b.setAttribute('aria-busy', 'true');
        try { await activate(); }
        catch (err) { console.warn('[HUD]', err); game.toast('잠시 후 다시 시도해 주세요.'); }
        finally { b.removeAttribute('aria-busy'); }
      };
      buttons.append(b);
    }
    bar.prepend(buttons);
  }

  for (const name of ['controls', 'instruments', 'screens', 'menus', 'transport']) {
    document.head.append(Object.assign(document.createElement('link'), {
      rel: 'stylesheet', href: new URL(name + '.css', import.meta.url).href,
    }));
  }
  const gauge = instruments(game, ic);
  game.screens = screens(game, ic);
  game.screens.place = mapPlace(game, ic);
  for (const key of Object.keys(draw)) {
    let svg = ic(key, 24).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ');
    if (key === 'star' || key === 'route') svg = svg.replace('fill="none"', 'fill="currentColor"');
    body.style.setProperty('--icon-' + key, 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")');
  }
  body.classList.add('explore');
  mapPreview($('mini'));
  const hud = $('hud');
  // Keep the place card and Follow in one layout, with independent focus targets.
  const plan = document.createElement('div');
  plan.id = 'explore-plan';
  hud.before(plan);
  plan.append(hud);
  if ($('npc-life-btn')) plan.append($('npc-life-btn'));
  const icons = {
    breakfast_local: 'food', lunch_local: 'food', dinner_local: 'food', cafe_break: 'cafe',
    work_focus: 'work', home_rest: 'life', commute_transit: 'train', social_chat: 'people',
    errand_shop: 'shop', exercise_run: 'run', hike: 'tree', park_leisure: 'tree',
    night_fountain: 'moon', rain_shelter: 'umbrella', dog_walk: 'run',
  };
  // The same pictogram identifies the activity in the schedule and in the street.
  const syncActivity = () => {
    const name = icons[$('hud-me')?.dataset.activity] || 'pin';
    const icon = 'var(--icon-' + name + ')';
    if (body.style.getPropertyValue('--activity') !== icon) body.style.setProperty('--activity', icon);
  };
  new MutationObserver(syncActivity).observe(hud, { subtree: true, attributeFilter: ['data-activity'] });
  syncActivity();
  new ResizeObserver(() => {
    if (hud.offsetHeight && !hud.classList.contains('xp')) {
      body.style.setProperty('--follow-y', 'calc(var(--hud-top) + ' + hud.getBoundingClientRect().height + 'px)');
    }
  }).observe(hud);
  // 29차 비평: 폰 왼쪽 줄 카드(주변 활동, 도착 라디오, 도시 퀴즈)가 장소 카드 글, 목표 줄, Follow, 펼친 카드 위에 겹쳤다.
  //   장소 묶음의 아래 끝을 --plan-b로 알리고(public/ui/side-dock.js CSS가 그 아래에 둔다), 화면 55%를 넘게 덮으면 plan-tall
  const planB = () => {
    let b = 0, r = 0;
    for (const e of [hud, $('npc-life-btn')]) if (e?.offsetHeight && e.checkVisibility?.({ visibilityProperty: true }) !== false) {
      // 높이를 고정한 카드에서 넘친 글(overflow visible)도 덮지 않게 내용 끝까지 잰다
      let q = e.getBoundingClientRect();
      if (getComputedStyle(e).overflowY === 'visible') { const g = document.createRange(); g.selectNodeContents(e); const c = g.getBoundingClientRect(); if (c.height) q = { bottom: Math.max(q.bottom, c.bottom), right: Math.max(q.right, c.right) }; }
      b = Math.max(b, q.bottom); r = Math.max(r, q.right);
    }
    const v = Math.ceil(b) + 'px', w = Math.ceil(r) + 'px';
    if (body.style.getPropertyValue('--plan-b') !== v) body.style.setProperty('--plan-b', v);
    if (body.style.getPropertyValue('--plan-r') !== w) body.style.setProperty('--plan-r', w);
    body.classList.toggle('plan-tall', b > innerHeight * .55);
  };
  const planRo = new ResizeObserver(planB);
  planRo.observe(hud); planRo.observe(plan);
  new MutationObserver(() => { const f = $('npc-life-btn'); if (f) planRo.observe(f); planB(); }).observe(plan, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'hidden'] });
  addEventListener('resize', planB);
  planB();
  // 29차 비평: 부산 세로 폰 장소판이 'Choryang 2- / dong'처럼 번호 동의 하이픈에서 두 줄로 갈렸다. 보이는 글만 끊기지 않는 하이픈(U+2011)으로 (Jungnang-gu도)
  const wh = $('where');
  if (wh) new MutationObserver(() => {
    for (const n of wh.childNodes) if (n.nodeType === 3 && /[\da-z]-(?:dong|ga|ri|gu|si|gun|eup|myeon|do)\b/.test(n.data)) n.data = n.data.replace(/([\da-z])-(?=(?:dong|ga|ri|gu|si|gun|eup|myeon|do)\b)/g, '$1\u2011');
  }).observe(wh, { childList: true, characterData: true, subtree: true });

  let lastCount, lastFace, lastName, lastLevel;
  const canvas = document.createElement('canvas');
  canvas.width = 240;
  canvas.height = 300;
  canvas.hidden = true;
  const profile = document.createElement('span');
  profile.className = 'explore-name';
  profile.innerHTML = '<span data-pn></span><b translate="no"></b>';
  function refresh() {
    planB(); // 보이기만 바뀌거나 자리만 옮긴 카드는 크기 관찰에 잡히지 않는다
    if (document.hidden) return;
    const count = $('npc-pill')?.dataset.count || '';
    if (count !== lastCount) {
      for (const badge of counters) {
        badge.textContent = count;
        label(badge.parentElement, (window.__i18n?.tr?.('동네 시민') || '동네 시민') + ' ' + count);
      }
      lastCount = count;
    }
    const pill = $('life-pill');
    if (!pill) return;
    if (!profile.isConnected) pill.append(profile, canvas);
    const name = game.npc?.life?.n?.displayName || '';
    if (name !== lastName) {
      profile.firstChild.textContent = name;
      lastName = name;
    }
    const xp = game.quests?.stats?.()?.xp || 0;
    const lv = levelOf(xp);
    if (lv !== lastLevel) profile.lastChild.textContent = 'Lv.' + (lastLevel = lv);
    const avatar = game.avatar;
    if (avatar?.ready && !avatar.wardrobeOpen && (canvas.hidden || !avatar.portraitImage || avatar.portraitImage !== lastFace)) {
      canvas.hidden = true;
      avatar.drawIdPhoto(canvas, game.renderer, true);
      lastFace = avatar.portraitImage;
    }
  }
  setInterval(refresh, 1000);
  refresh();
  const nearby = mountNearby(game), waypoint = createWaypoint(game);
  return { frame(dt) { nearby.update(dt); waypoint(); gauge(); }, useNearby: nearby.use };
}

// Project after the world render, when the camera matrices match the on-screen frame.
function createWaypoint(game) {
  const el = document.createElement('div');
  el.id = 'explore-marker';
  el.hidden = true;
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = '<i></i><b translate="no"></b>';
  document.body.append(el);
  const point = new game.THREE.Vector3();
  const { st, camera } = game;
  let prevX, prevY, prevKind, prevSide, prevMeters;
  return () => {
    const target = st.activityTrip?.waypoint || game.npc?.life?.waypoint;
    if (!target || st.mode !== 'walk' || !Number.isFinite(target.x) || !Number.isFinite(target.z)) {
      if (!el.hidden) el.hidden = true;
      return;
    }
    const { x, z, kind } = target;
    const meters = Math.round(Math.hypot(st.pos.x - x, st.pos.z - z));
    point.set(x, game.heightAt(x, z) + 1, z).applyMatrix4(camera.matrixWorldInverse);
    const behind = point.z >= -camera.near;
    const right = point.x >= 0;
    if (!behind) point.applyMatrix4(camera.projectionMatrix);
    const w = innerWidth, h = innerHeight;
    const sx = (1 + point.x) * w / 2, sy = (1 - point.y) * h / 2;
    const side = behind || sx < 38 || sx > w - 38 ? (right ? 'right' : 'left') : '';
    const left = side ? (right ? w - 38 : 38) : Math.round(sx);
    // Keep the left arrow below the minimap and the stop button.
    const edgeY = Math.max(h * .46 + (h < 500 ? 60 : 0), right ? 0 : Math.min(380, h * .76));
    const top = Math.round(side ? edgeY :
      Math.max(Math.min(225, h * .44), Math.min(h * .69, sy)));
    if (left !== prevX || top !== prevY) {
      el.style.transform = 'translate3d(' + left + 'px,' + top + 'px,0)';
      prevX = left; prevY = top;
    }
    if (kind !== prevKind) el.dataset.kind = prevKind = kind;
    if (side !== prevSide) el.dataset.side = prevSide = side;
    if (meters !== prevMeters) {
      el.lastChild.textContent = meters < 1000 ? meters + ' m' : (meters / 1000).toFixed(1) + ' km';
      prevMeters = meters;
    }
    if (el.hidden) el.hidden = false;
  };
}
