// The card of the place pressed on the large map: it becomes the destination at once, and here one picks how to get there.
// The markup is in index.html (#map-place), the way over the streets in nav/street-route.js.
const { hypot, round } = Math;
const $ = id => document.getElementById(id);
const far = m => m < 1000 ? round(m / 10) * 10 + 'm' : (m / 1000).toFixed(m < 1e5 ? 1 : 0) + 'km';

export function mapPlace(game, ic) {
  const { map, st } = game, card = $('map-place'), action = card.parentElement;
  let shown = null, phone = null, quests = null, timer = 0, ticket = 0;
  const pos = () => st.mode === 'drive' && st.car?.pos || st.pos;
  const nav = () => phone?.nav || null;
  // An accepted meeting is a promise to somebody. A press on the map must not break it without a word.
  const promised = () => !!nav()?.near && !same(nav());
  const same = g => !!shown && !!g && hypot(g.x - shown.x, g.z - shown.z) < 1;
  for (const [id, icon] of [['mp-self', 'directions'], ['mp-taxi', 'taxi'], ['mp-auto', 'auto'], ['mp-warp', 'pin'], ['mp-save', 'star'], ['mp-clear', 'dismiss']])
    $(id).insertAdjacentHTML('afterbegin', ic(icon, id === 'mp-save' || id === 'mp-clear' ? 18 : 22));
  const text = (el, s) => { if (el.textContent !== s) el.textContent = s; };

  // Bare streets have no name of their own: say what is close by.
  function nameAt(x, z) {
    let best = null, bd = 1000;
    for (const p of map.pool) { const d = hypot(p.x - x, p.z - z); if (d < bd) { bd = d; best = p; } }
    const name = best?.n || map.nameNear(x, z, 1000);
    return name ? name + ' 근처' : '지도에서 선택한 위치';
  }
  function draw() {
    const set = shown && same(nav());
    if (shown && !set && !shown.waiting && !promised()) shown = null; // arrived, or ended somewhere else
    if (!shown && nav()) shown = { x: nav().x, z: nav().z, name: nav().name };
    card.hidden = !shown;
    action.classList.toggle('chosen', !!shown);
    if (!shown) return;
    const p = pos(), d = hypot(shown.x - p.x, shown.z - p.z), way = map.street(map.phoneGoal), on = same(nav());
    text($('mp-name'), shown.name);
    text($('mp-way'), promised() ? '약속을 취소하고 이곳으로 바꿀 수 있어요' : '');
    $('mp-set').hidden = !promised();
    $('mp-clear').hidden = promised();
    card.querySelector('.mp-go').hidden = promised();
    const go = on && way ? way.left : d;
    text($('mp-self').querySelector('small'), far(go));
    const taxi = $('mp-taxi'), walks = st.mode === 'walk', close = d < 300, busy = !!phone?.trip;
    const fare = phone ? phone.taxiFare(shown) : 0, poor = !!quests && quests.state.won < fare;
    taxi.disabled = !on || !walks || close || busy || poor;
    text(taxi.querySelector('small'), busy ? '이미 불렀어요' : !walks ? '내린 뒤에 가능' : close ? '걸어갈 거리예요' : poor ? '돈이 모자라요' : fare ? fare.toLocaleString() + '원' : '');
    const auto = $('mp-auto');
    auto.disabled = !on;
    const drives = st.mode === 'drive' && !game.fleet?.isAircraft;
    text(auto.querySelector('span'), map.moving(map.phoneGoal) ? '이동 중지' : '자동 이동');
    text(auto.querySelector('small'), drives ? '차로' : walks && d <= 600 ? '걸어서' : '날아서');
    const star = $('mp-save'), stored = !!game.ui?.samePlace?.(shown.x, shown.z);
    star.disabled = stored;
    star.setAttribute('aria-label', stored ? '저장됨' : '저장');
    star.title = star.getAttribute('aria-label');
  }
  function open() {
    clearInterval(timer);
    shown = null;
    draw();
    game.phone().then(p => { phone = p; if (map.bigOpen) draw(); }).catch(() => {});
    game.map.preview && game.ensureUi?.().then(() => map.bigOpen && draw());
    timer = setInterval(() => { if (map.bigOpen) draw(); else clearInterval(timer); }, 500);
  }
  function begin(p) { phone.setNav({ name: p.name, x: p.x, z: p.z, route: true }); map.drawBig(undefined, true); }

  async function choose(x, z, label = '') {
    if (nav() && hypot(nav().x - x, nav().z - z) < 8) return;
    const mine = ++ticket, name = label.replace(/^[^\p{L}\p{N}]+/u, '') || nameAt(x, z);
    shown = { x, z, name, waiting: true };
    draw();
    try { phone = await game.phone(); } catch { if (mine === ticket) { shown = null; draw(); text(action.querySelector('.map-tip'), '목적지를 정하지 못했어요. 다시 눌러 보세요.'); } return; }
    if (mine !== ticket || !map.bigOpen) return;
    if (!promised()) begin(shown);
    shown.waiting = false;
    draw();
    // The wallet: whether there is enough for the taxi.
    if (!quests) game.ensureQuests().then(q => { quests = q; if (map.bigOpen) draw(); }).catch(() => {});
    game.screens.reveal(x, z, card);
  }
  $('mp-set').onclick = () => { if (shown) { begin(shown); draw(); } };
  $('mp-clear').onclick = () => { ticket++; phone?.setNav(null); shown = null; draw(); map.drawBig(undefined, true); };
  $('mp-self').onclick = () => map.toggleBig();
  $('mp-auto').onclick = () => { const goal = map.phoneGoal; map.toggleBig(); map.travel(goal); };
  // Straight there (src/main.js safeTeleport). The destination has been reached, so the way to it is cleared.
  $('mp-warp').onclick = async () => {
    const p = shown;
    if (!p) return;
    ticket++;
    map.toggleBig();
    try {
      if (await game.safeTeleport(p.x, p.z, p.name) === false) return;
      if (nav() && hypot(nav().x - p.x, nav().z - p.z) < 1) phone.setNav(null);
      game.ensureSearch?.().then(s => s.rememberPoint(p.x, p.z, p.name)).catch(() => {});
    } catch { game.toast?.('순간이동에 실패했어요. 다시 시도해 주세요.', true); }
  };
  $('mp-taxi').onclick = async () => {
    const p = shown, b = $('mp-taxi');
    b.disabled = true;
    quests ||= await game.ensureQuests().catch(() => null);
    if (p !== shown || !map.bigOpen) return;
    if (!quests) return text(b.querySelector('small'), '다시 눌러 주세요');
    map.toggleBig();
    phone.callTaxi({ name: p.name, x: p.x, z: p.z }, { q: quests });
  };
  $('mp-save').onclick = async () => {
    const p = shown, ui = await game.ensureUi();
    text($('mp-way'), ui.storePlace(p.x, p.z, p.name));
    draw();
  };
  return { choose, open };
}
