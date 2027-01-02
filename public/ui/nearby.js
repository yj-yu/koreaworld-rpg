// Outdoor action picker. Each system still decides whether its action is in range
// and handles activation. Never forward a delayed tap to a different target.
import { visitOffer, visitor } from '../lib/visitor.js';

const $ = id => document.getElementById(id);
const local = s => globalThis.__i18n?.tr?.(s) ?? s;
const active = el => el?.style.display === 'block' && !el.disabled;
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// Source labels have already been localized. Drop the old shortcut and emoji,
// and keep secondary information such as the citizen's job in the tooltip.
// 29차 비평: 안내가 아직 한국어일 때와 옮긴 뒤 읽기가 달라 같은 가게가 1분 사이 두 이름으로 바뀌었다. 이름은 원래 글(data-n)에서, 나머지는 사전으로
function caption(el) {
  const I = globalThis.__i18n;
  return [...el.childNodes].filter(n => n.nodeName !== 'KBD' && !n.classList?.contains('np-sub'))
    .map(n => n.dataset?.n && I?.on && I.name ? I.name(n.dataset.n, 'ps' in n.dataset ? 'shop' : 'place') : local(n.textContent.trim())).join(' ').replace(/^F\s+/, '')
    .replace(/^[\p{Extended_Pictographic}\uFE0F\u200D\s]+/u, '').trim();
}

const symbols = { subway: 'train', taxi: 'taxi', shop: 'shop', home: 'life', bus: 'bus', lift: 'lift', bench: 'seat' };

export function nearbyActions(game, doc = document) {
  const p = game.st.pos, out = [];
  const flight=game.st.airRide;
  if(flight?.canExit)out.push({id:'airliner',target:flight,d:0,icon:'hand',text:local('비행기에서 내리기'),run:()=>flight.leave()});
  if (game.st.metro || flight) return out;
  if (game.interact?.checkingOffer || game.st.activityTrip?.pending?.() || game.visit?.settling) return out;
  const gate=game.streamer?.collider?.airport;
  if (gate?.inside) {
    const target=gate.cabin(game.st);
    // Only flights within the country can be flown by hand: the game has no airport abroad.
    if (target && !gate.occupied && !gate.booking?.dest.abroad) out.push({id:'airliner',target,d:0,icon:'hand',text:local(gate.manual?'승객으로 전환':'직접 조종 예약'),
      run:()=>{if(gate.cabin(game.st)===target)game.toggleCar();}});
    if (gate.hub && !target && game.st.airTrip?.flight && !gate.hub.walker?.handingIn) out.push({id:'airpass',target:game.st.airTrip,d:0,icon:'book',text:local('탑승권 보기'),run:()=>gate.hub?.pass()});
    return out;
  }
  const city = doc.querySelector('.ci-prompt'), npc = doc.getElementById('npc-prompt');
  const car = doc.getElementById('cj-prompt'), metro = doc.getElementById('seoul-metro-prompt');
  const c = game.interact?.current, person = game.npc?.nearest;
  if (active(city) && c) {
    // Subway, cab and crossing coordinates follow the player as they walk.
    const target = c.quick ? game.st.activityTrip : c.homeId ?? c.s ?? c.L ?? (c.kind === 'taxi' || c.kind === 'down'
      ? c.kind : [c.kind, c.x, c.z, c.label].join('|'));
    out.push({ id: 'city', target, d: c.activity ? 0 : c.d ?? 0,
      icon: symbols[c.kind] || 'hand', text: caption(city), run: () => city.click() });
    // The primary action stays on the door. Its free board is a second
    // choice whether we walked here or used the activity list.
    if (c.board?.run && distance(p, c) <= c.r) {
      const trip = game.st.activityTrip, same = visitor({ G: () => game });
      const here = () => same() && game.st.activityTrip === trip && !trip?.pending?.() &&
        game.st.mode === 'walk' && !game.st.seat && distance(game.st.pos, c) <= c.r &&
        game.interact?.current?.board?.name === c.board.name;
      out.push({ id: 'board', d: c.activity ? 0 : c.d, icon: 'book', target: trip || target,
        text: c.board.label, run: () => { if (here()) return c.board.run(here); } });
    }
  }
  if (active(npc) && person) {
    out.push({ id: 'npc', target: person, d: distance(p, person), icon: 'talk',
      text: caption(npc), detail: npc.textContent.replace(/^E/, ''), run: () => npc.click() });
  }
  const near = game.cj?.nearCar;
  if (active(car) && near) {
    out.push({ id: 'vehicle', target: near, d: Math.hypot(p.x - near.motion[4], p.z - near.motion[6]),
      icon: 'car', text: caption(car), run: () => { if (game.cj.nearest() === near) car.click(); } });
  } else if (game.fleet?.currentSpec && !game.st.seat && !game.cj?.busy &&
      !game.traffic?.wanted?.held && p.distanceTo(game.st.car.pos) <= 4) {
    out.push({ id: 'own', d: p.distanceTo(game.st.car.pos), icon: 'car', text: local('차 타기'),
      run: () => { if (!game.cj?.nearest()) game.toggleCar(); } });
  }
  const station = game.subway?.nearestStation;
  if (!game.subway?.walkable && active(metro) && station && game.subway.nearestDist < 45) {
    const platform = metro.querySelector('button');
    out.push({ id: 'metro', target: station, d: game.subway.nearestDist, icon: 'train',
      text: c?.kind === 'subway' ? local('노선도') : platform?.textContent || station.labelName,
      run: () => game.subway.toggleModal(true) });
  }
  return out.sort((a, b) => a.d - b.d);
}

export function mountNearby(game) {
  const root = document.createElement('div');
  root.id = 'explore-use';
  root.hidden = true;
  root.innerHTML = '<button id="use-action" type="button"><kbd>F</kbd><i></i><span></span></button>' +
    '<button id="use-more" type="button" aria-expanded="false" aria-controls="use-list"><i></i></button>' +
    '<div id="use-list" hidden></div>';
  document.body.append(root);
  const button = $('use-action'), more = $('use-more'), list = $('use-list');
  more.setAttribute('aria-label', local('다른 행동 보기'));
  let actions = [], timer, pressed, held = false, elapsed = 1, lastMode;
  const context = { G: () => game };
  const walking = () => game.st.mode === 'walk' && !game.traffic?.riding &&
    !document.body.matches('.hm-in,.ci-inside');
  const blocked = () => game.st.seat?.reservesKey || game.map.bigOpen || game.subway?.modalOpen || game.cj?.busy ||
    game.interact?.open || game.npc?.open || document.body.matches('.ui-modal,.ui-quiet,.photo-mode,.map-open') ||
    $('hud')?.classList.contains('xp') || $('ui-menu')?.classList.contains('open') ||
    $('koop-me') || $('god-wish')?.matches(':not(.min)');
  const close = () => {
    list.hidden = true;
    more.setAttribute('aria-expanded', 'false');
  };
  function activate(action) {
    close();
    if (!walking() || blocked() || !action?.current()) { refresh(); return; }
    const match = nearbyActions(game).find(a => a.id === action.id && a.target === action.target && a.text === action.text);
    if (match) match.run();
    refresh();
  }
  function paint(b, action) {
    b.style.setProperty('--action-icon', 'var(--icon-' + action.icon + ')');
    b.querySelector('span').textContent = action.text;
    b.title = action.detail || action.text;
    b.dataset.action = action.id;
  }
  function expand() {
    if (actions.length < 2 || blocked()) return;
    document.exitPointerLock?.();
    list.replaceChildren(...actions.map(action => {
      const b = document.createElement('button');
      b.type = 'button';
      b.innerHTML = '<i></i><span></span>';
      paint(b, action);
      b.onclick = () => activate(action);
      return b;
    }));
    more.setAttribute('aria-expanded', 'true');
    list.hidden = false;
    list.firstChild.focus({ preventScroll: true });
  }
  function refresh() {
    lastMode = game.st.mode;
    const outdoor = walking();
    document.body.classList.toggle('nearby-mode', outdoor);
    const next = !outdoor || blocked() ? [] : nearbyActions(game);
    if (next.length === actions.length && (!actions.length || actions[0].current()) && next.every((a, i) => {
      const b = actions[i];
      return a.id === b.id && a.target === b.target && a.text === b.text;
    })) return;
    close();
    // A second visitor can see the identical caption at the same counter.
    // Keep the original owner on pointerdown and expanded list items.
    if (next.length) {
      const current = visitor(context);
      for (const a of next) a.current = current;
    }
    actions = next;
    root.hidden = !next.length;
    more.hidden = next.length < 2;
    if (next.length) paint(button, next[0]);
    else delete button.dataset.action;
  }
  function cancel() { clearTimeout(timer); pressed = null; }
  button.onpointerdown = e => {
    if (e.button !== 0) return;
    pressed = actions[0];
    held = false;
    if (actions.length > 1) timer = setTimeout(() => { held = true; expand(); }, 420);
  };
  button.onpointerup = () => clearTimeout(timer);
  // Touch sends pointerleave between pointerup and the synthesized click.
  button.onpointercancel = cancel;
  button.onpointerleave = e => { if (e.buttons) cancel(); };
  button.oncontextmenu = e => e.preventDefault();
  button.onclick = e => {
    if (!held || !e.detail) activate(e.detail ? pressed : actions[0]);
    held = false;
    cancel();
  };
  more.onclick = () => list.hidden ? expand() : close();
  document.addEventListener('pointerdown', e => { if (!list.hidden && !root.contains(e.target)) close(); }, true);
  window.addEventListener('keydown', e => {
    if (e.code !== 'Escape' || list.hidden) return;
    e.stopImmediatePropagation();
    close();
    button.focus({ preventScroll: true });
  }, true);
  refresh();
  return {
    update(dt) {
      elapsed += dt;
      if (elapsed < .1 && lastMode === game.st.mode) return;
      elapsed = 0;
      refresh();
    },
    use() {
      if (!walking()) return false;
      if (blocked() || game.interact?.checkingOffer || game.visit?.settling) return true;
      if (game.streamer?.collider?.airport?.inside) refresh();
      // Only accept the offer already shown. When the site loads between
      // scans, show it first instead of acting on the earlier passer-by.
      const offer = game.interact?.current;
      if ((visitOffer(offer) || offer?.kind === 'home' && !offer.inRoom) && actions[0]?.id !== 'city') {
        const shown = actions[0];
        refresh();
        // A genuinely closer action can still win on foot. If anything
        // changed, let the player see the new price before accepting it.
        if (!shown || shown !== actions[0] || offer.activity) return true;
      }
      // While riding, even an empty prompt between reel-in taps belongs
      // to the ride. Returning false binds the same F to call a vehicle.
      if (!actions.length) return game.st.seat?.jump === true || !!game.visit?.reservesKey || !!game.st.activityTrip?.preparing?.();
      activate(actions[0]);
      return true;
    },
  };
}
