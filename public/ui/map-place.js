// The choices under the large map for the pressed place: set it as the destination, call a taxi there, or jump there at once.
// The jump (#mp-warp) is a god power the owner wants kept in reach: do not remove or hide it (tests/god-powers-kept.mjs).
// The markup is in index.html (#map-place), the pin in app-ext/large-map.js (map.aim), the way over the streets in nav/street-route.js.
const { hypot } = Math;
const $ = id => document.getElementById(id);

export function mapPlace(game, ic) {
  const { map, st } = game, card = $('map-place'), action = card.parentElement, set = $('mp-set'), taxi = $('mp-taxi'), warp = $('mp-warp');
  let aim = null, phone = null, quests = null, timer = 0, ticket = 0;
  const pos = () => st.mode === 'drive' && st.car?.pos || st.pos;
  const nav = () => phone?.nav || null;
  const text = (el, s) => { if (el.textContent !== s) el.textContent = s; };
  set.insertAdjacentHTML('afterbegin', ic('pin', 20));
  taxi.insertAdjacentHTML('afterbegin', ic('taxi', 22));
  warp.insertAdjacentHTML('afterbegin', ic('spark', 20));

  // Bare streets have no name of their own: say what is close by.
  function nameAt(x, z) {
    let best = null, bd = 1000;
    for (const p of map.pool) { const d = hypot(p.x - x, p.z - z); if (d < bd) { bd = d; best = p; } }
    const name = best?.n || map.nameNear(x, z, 1000);
    return name ? name + ' 근처' : '지도에서 선택한 위치';
  }
  function draw() {
    const place = aim || nav();
    card.hidden = !place;
    action.classList.toggle('chosen', !!place);
    if (!place) return;
    text(set.querySelector('span'), aim ? '목적지 찍기' : '목적지 지우기');
    // An accepted meeting is a promise to somebody: say that this ends it.
    text(set.querySelector('small'), nav()?.near ? '약속이 취소돼요' : '');
    const p = pos(), walks = st.mode === 'walk', close = hypot(place.x - p.x, place.z - p.z) < 300, busy = !!phone?.trip;
    const fare = phone ? phone.taxiFare(place) : 0, poor = !!quests && quests.state.won < fare;
    taxi.disabled = !phone || !walks || close || busy || poor;
    text(taxi.querySelector('small'), busy ? '이미 불렀어요' : !walks ? '내린 뒤에 가능' : close ? '걸어갈 거리예요' : poor ? '돈이 모자라요' : fare ? fare.toLocaleString() + '원' : '');
  }
  function point(p) { aim = map.aim = p; draw(); map.drawBig(undefined, true); }
  function open() {
    clearInterval(timer);
    aim = map.aim = null;
    ticket++;
    draw();
    game.phone().then(p => { phone = p; if (map.bigOpen) draw(); }).catch(() => {});
    timer = setInterval(() => { if (map.bigOpen) draw(); else { clearInterval(timer); aim = map.aim = null; } }, 500);
  }
  function choose(x, z, label = '') {
    if (nav() && hypot(nav().x - x, nav().z - z) < 8) return point(null);
    ticket++;
    point({ x, z, name: label.replace(/^[^\p{L}\p{N}]+/u, '') || nameAt(x, z) });
    game.screens.reveal(x, z, card);
    // The wallet: whether there is enough for the taxi.
    if (!quests) game.ensureQuests().then(q => { quests = q; if (map.bigOpen) draw(); }).catch(() => {});
  }
  const go = p => phone.setNav({ name: p.name, x: p.x, z: p.z, route: true });
  set.onclick = async () => {
    const p = aim, mine = ++ticket;
    try { phone ||= await game.phone(); } catch { return text(set.querySelector('small'), '다시 눌러 주세요'); }
    if (mine !== ticket || !map.bigOpen) return;
    if (p) go(p); else phone.setNav(null);
    point(null);
  };
  taxi.onclick = async () => {
    const p = aim || nav(), mine = ++ticket;
    taxi.disabled = true;
    quests ||= await game.ensureQuests().catch(() => null);
    if (mine !== ticket || !map.bigOpen) return;
    if (!quests) return text(taxi.querySelector('small'), '다시 눌러 주세요');
    if (aim && !nav()?.near) go(p);
    map.toggleBig();
    phone.callTaxi({ name: p.name, x: p.x, z: p.z }, { q: quests });
  };
  // Straight there (src/main.js safeTeleport). The destination has been reached, so the way to it is cleared.
  warp.onclick = async () => {
    const p = aim || nav();
    if (!p) return;
    ticket++;
    map.toggleBig();
    try {
      if (await game.safeTeleport(p.x, p.z, p.name) === false) return;
      if (nav() && hypot(nav().x - p.x, nav().z - p.z) < 1) phone.setNav(null);
      game.ensureSearch?.().then(s => s.rememberPoint(p.x, p.z, p.name)).catch(() => {});
    } catch { game.toast?.('순간이동에 실패했어요. 다시 시도해 주세요.', true); }
  };
  return { choose, open };
}
