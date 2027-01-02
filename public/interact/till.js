// What the player does inside a shop with their own hands: takes things off a shelf, lays them on the counter, pays with a card,
// waits for a drink and carries it away. city-interact.js keeps the money, the menus and the prompts and calls in here;
// shop-crew.js moves the person behind the counter. Every step is a wait of the player's own clock, so that a press of E hurries
// it, a step back before the payment calls it off, and nothing goes on when the shop is gone.
import { goodOf, wearable } from '../people/goods.js';
import { productGeometry } from '../people/props.js';
import { grocery } from '../lib/groceries.js';
import { tillOf, faceOf, staffOnly } from './shop-floor.js';

const { sin, cos, atan2, hypot, min, max, abs, PI } = Math, ang = a => atan2(sin(a), cos(a));
const OFF = Symbol('off'), SHOWN = 6, BAG = 100;      // BAG: the price of a paper carrier bag, an estimate
export const KEEP = 120;                              // seconds a drink or bag stays in the hand out in the street

// What the hands hold: one thing in the right hand, two in both, more in a basket (bread on a tray). bag: paid for and packed.
export function handsFor(goods, kind, bag) {
  const n = goods.length, inside = () => goods.map(g => g.id + ':' + g.colour).join(','), one = (g, hand, grip = wearable(g.id)) => {
    const side = grip === 'hang' ? 'L' : grip === 'both' ? 'R' : hand;
    return { key: side + g.id + g.colour, do: grip === 'hang' ? 'bag' : grip === 'both' ? 'carry_tray' : 'cup', side, need: g.id, colour: g.colour, grip, ...(g.packet && { packet: g.packet }) };
  };
  if (!n) return [];
  if (bag) return [one({ id: 'grocery-bag', colour: '#d9c7a4' }, 'L', 'hang')];
  if (kind === 'bakery' && !goods.some(g => wearable(g.id) === 'hang')) return [one({ id: 'bread-tray', colour: inside() }, 'R', 'both')];
  if (n === 1) return [one(goods[0], 'R')];
  if (n === 2 && goods.every(g => wearable(g.id) === 'cup')) return [one(goods[0], 'R'), one(goods[1], 'L')];
  return [one({ id: 'shop-basket', colour: inside() }, 'L', 'hang')];
}

// Only two hands are visible. Keep the previous purchase in the free hand
// while the active item is in use. A wrapped order occupies one hand.
function fillHands(held, next) {
  if (!next?.length) return held || [];
  const last = held?.[0], item = next[0];
  if (!last || next.length > 1 || item.grip === 'both' || last.grip === 'both') return next;
  if (last.side !== item.side) return [item, last];
  const side = item.side === 'R' ? 'L' : 'R';
  return [item, { ...last, side, key: side + last.need + last.colour }];
}

// Outdoor seconds only. Do not extend an earlier purchase when browsing
// or paying elsewhere. Nothing here can replay a payment or a meal.
export function carryHome(st) {
  let owner, time = 0;
  return (dt, goods, buyer) => {
    if (owner && (!st.hands || !owner())) st.hands = owner = null;
    if (goods?.length && buyer?.()) {
      st.hands = fillHands(owner && st.hands, goods.map(h => ({ ...h, until: time + KEEP })));
      owner = buyer;
    }
    if (!owner) return;
    time += dt;
    if (st.mode !== 'walk' || time >= st.hands[0].until) st.hands = owner = null;
    else if (st.hands[1] && time >= st.hands[1].until) st.hands = [st.hands[0]];
  };
}

// io: { THREE, layer, room, kind, st, crew(), basket(), T, fmt, tr, won, sfx, toast, buzz, poke, serve }
export function createTill(io) {
  const { THREE, room, kind, st, T, fmt, tr, sfx } = io, F = tillOf(room), O = room.group.position, say = (text, sec) => io.crew()?.say(text, sec);
  const world = (x, y, z) => ({ x: O.x + x, y: O.y + y, z: O.z + z }), wait0 = { t: 0, done: null };
  let run = null, prompt = null, reach = null, extra = null, carried = [], bagged = false, basketN = -1, hands = null, dirty = true, order = null, cup = null, sipT = 0, sipping = false, warned = false, number = 100 + Math.floor(Math.random() * 60), outT = 0, over = false;
  const meshes = [], shapes = new Map(); let mat = null, screen = null, total = 0;

  // Keep only the visible prop from an older purchase. Its receipt and
  // seated callback belong to that transaction alone.
  let earlier = [];
  const paidHands = () => {
    const next = handsFor(carried, '', bagged);
    if (kind === 'mart' && carried.every(g => grocery(g.name))) for (const h of next) h.grocery = true;
    return fillHands(earlier, next);
  };
  function accept(goods, bag) {
    earlier = paidHands().slice(0, 1);
    carried = goods; bagged = bag; sipping = false; sipT = goods[0]?.use === 'sip' ? 4 : 0; dirty = true;
  }

  // ---- goods on the counter
  function shape(g) {
    const key = g.id + g.colour;
    if (!shapes.has(key)) shapes.set(key, productGeometry(THREE, g));
    return shapes.get(key);
  }
  function put(g, [x, z], yaw = F.yaw + .3) {
    mat ||= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55, side: THREE.DoubleSide }); const geo = shape(g), m = new THREE.Mesh(geo, mat), b = geo.boundingBox;
    m.position.set(x, F.y - b.min.y + .002, z); m.rotation.y = yaw; m.layers.set(io.layer); m.userData.to = null; room.group.add(m); meshes.push(m); return m;
  }
  function clear(m) { const i = meshes.indexOf(m); if (i >= 0) meshes.splice(i, 1); room.group.remove(m); }
  // The same counter serves a person ahead of us, including when we
  // arrive mid-scan. Their purchase never joins the player's basket.
  let other = null;
  function counter() {
    const clerk = io.crew(), item = clerk?.counterGood;
    if (other && item !== other.item) { clear(other.mesh); other = null; }
    if (!item || !F) return;
    const spot = clerk.scanning ? F.scan : F.give;
    if (!other) other = { item, mesh: put(item, spot) };
    other.mesh.userData.to = spot;
  }

  function show(n) { // the small customer display beside the till
    total = n; if (!globalThis.document?.createElement) return;
    if (!screen) {
      const c = document.createElement('canvas'); c.width = 256; c.height = 128; const map = new THREE.CanvasTexture(c); if (THREE.SRGBColorSpace) map.colorSpace = THREE.SRGBColorSpace;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(.20, .10), new THREE.MeshBasicMaterial({ map, toneMapped: false })); m.position.set(F.screen[0] + sin(F.screenYaw) * .03, F.screenY, F.screen[1] + cos(F.screenYaw) * .03); m.rotation.set(-.18, F.screenYaw, 0, 'YXZ'); m.layers.set(io.layer); room.group.add(m);
      const back = new THREE.Mesh(new THREE.BoxGeometry(.22, .12, .02), new THREE.MeshStandardMaterial({ color: 0x24272c, roughness: .6 })); back.position.z = -.012; back.layers.set(io.layer); m.add(back); screen = { c, map, m, back };
    }
    screen.m.visible = true; const x = screen.c.getContext('2d'); if (!x) return; x.fillStyle = '#10202c'; x.fillRect(0, 0, 256, 128); x.fillStyle = '#9fd8ff'; x.font = '600 26px sans-serif'; x.textAlign = 'left'; x.fillText('합계', 16, 40); x.fillStyle = '#ffffff'; x.font = '700 52px sans-serif'; x.textAlign = 'right'; x.fillText(n.toLocaleString(), 240, 100); screen.map.needsUpdate = true;
  }

  // The two new materials are made ready while the player still looks around, so that the first sale does not stop the picture.
  if (io.warm && F) try { show(0); const m = put(goodOf('감자칩'), F.scan); io.warm(room.group); clear(m); screen.m.visible = false; } catch {}

  // ---- the clock of one errand
  const wait = sec => new Promise((done, stop) => { if (!run || run.off) return stop(OFF); run.wait = { t: sec, done, stop }; });
  const ask = (icon, label, onPress) => { prompt = label ? { icon, label } : null; if (run) run.press = onPress || null; io.poke(); };
  const quick = () => run?.fast ? .35 : 1;
  function cancel() { const r = run; if (!r || r.paid || r.off) return; r.off = true; const w = r.wait; r.wait = null; w?.stop(OFF); }
  function press() { const r = run; if (!r) return; if (r.press) { const f = r.press; r.press = null; f(); } else r.fast = true; if (r.wait) r.wait.t = min(r.wait.t, .05); }
  // true: it went through. false: called off, or not enough money
  async function errand(body) {
    if (run || !F) return false; const r = run = { wait: null, fast: false, off: false, paid: false, press: null, drive: true, look: 1.1, t: 0 }; let ok = false;
    try { ok = await body(r); } catch (e) { if (e === OFF) ok = !!r.delivered; else console.warn('[till]', e); }
    if (run === r) run = null; for (const m of [...meshes]) if (m !== cup?.mesh && m !== other?.mesh) clear(m); if (screen) screen.m.visible = false; reach = extra = null; dirty = true; ask(); const c = io.crew(); c?.quit?.(); if (c && !order?.serving) c.cmd = null; return ok;
  }
  // Who came later stands behind the others and moves up with them. E asks the clerk to be quick.
  async function inLine(r) {
    const c = io.crew(); if (!c?.join?.()) return; let was = -1;
    for (let i = 0; i < 450 && c.ahead; i++) { if (c.ahead !== was) { was = c.ahead; r.goal = c.spot; r.drive = true; r.press = null; } if (!r.press) ask('🧍', fmt(T.lineNow, { n: was }), () => { c.hurry = true; }); await wait(.1); }
    r.goal = null; r.look = .8; ask();
  }
  async function toTill(r) { await inLine(r); const c = io.crew(); if (c) c.cmd = { to: F.post, look: [F.x, F.z] }; r.drive = true; for (let i = 0; i < 24 && (r.drive || c?.busy); i++) { if (c?.busy) c.hurry = true; await wait(.06); } r.drive = false; }
  const clerk = cmd => { const c = io.crew(); if (c) c.cmd = { to: F.post, look: [F.x, F.z], ...cmd }; };
  const at = ([x, z], up = .10) => world(x, F.y + up, z);
  // Keep the original timing in the shop. At the door, finish an approved handoff once.
  function handoff(r) {
    if (!r.give || r.delivered) return;
    r.delivered = true;
    r.give();
  }
  async function card(r, sum, confirm, give) {
    clerk({ task: 'till' }); say(tr(T.cardIn), 1.8); show(sum); let now = false; ask('💳', fmt(T.payNow, { n: sum.toLocaleString() }), () => { now = true; }); hold([F.screen[0], F.screen[1]], { key: 'card', side: 'R', need: 'card', how: 'card', up: F.screenY - F.y - .03, lean: .06 });
    await wait(.55 * quick()); if (!now) await wait(.8 * quick()); if (r.off) throw OFF;
    // The wallet may still be loading. Until it accepts, walking away
    // cancels the sale. Arm the handoff in the same turn as the debit
    // so leaving before the confirmation promise resumes is safe.
    ask();
    const current = () => run === r && !r.off;
    const approved = () => { r.paid = true; r.give = give; };
    if (!await confirm(current, approved)) return false;
    if (!r.paid) approved(); // Settling an existing tab has no new receipt.
    await wait(.35 * quick()); extra = null; dirty = true; return true;
  }
  function hold(p, o) { extra = { key: o.key + o.side, do: 'hold_at', side: o.side, need: o.need, at: at(p, o.up ?? .10), how: o.how || 'reach', lean: o.lean ?? .08 }; dirty = true; }

  // The things in the basket, or asked for at the counter (fetch), pass over it. confirm(bag, current, approved) checks the visit and reports payment
  const sale = ({ items, sum, fetch, confirm, bagless }) => errand(async r => {
    const goods = items.map(([name, price]) => {
      const item = { ...goodOf(name), name, price };
      if (kind === 'conv' && io.heatable?.(name)) { item.packet = name; item.use = null; }
      return item;
    });
    const n = goods.length, list = []; let bag = false, left = sum ?? goods.reduce((a, g) => a + g.price, 0);
    r.fetch = fetch; await toTill(r);
    if (fetch) { clerk({ yaw: F.yaw, task: 'shelve' }); await wait(.8 * quick()); }
    const step = min(.24, .9 / max(1, n));
    for (let i = 0; i < n; i++) {
      if (i < SHOWN) { if (fetch) clerk({ task: 'hand', handAt: at(F.in(i)) }); else hold(F.in(i), { key: 'lay', side: 'R' }); list.push(put(goods[i], F.in(i), F.yaw + .2 * (i % 3 - 1))); }
      run.laid = i + 1; dirty = true; await wait(step * quick());
    }
    extra = null; dirty = true;
    if (n) {
      const each = min(.5, 2.1 / n), spot = at(F.scan, .08), gun = at(F.scan, .12); let s = 0; clerk({ task: 'scan', handAt: spot, scanAt: gun });
      for (let i = 0; i < n; i++) { const m = list[i]; if (m) m.userData.to = F.scan; await wait(each * .55 * quick()); s += goods[i].price; sfx('beep'); show(s); ask('🧾', fmt(T.sumNow, { n: s.toLocaleString() })); if (m) m.userData.to = F.out(i); await wait(each * .45 * quick()); }
    }
    if (n > 1 && kind === 'conv' && !bagless) { // no answer means no
      if (!r.fast) { say(tr(T.bagAsk), 1.8); clerk({}); ask('🛍️', fmt(T.bagYes, { n: BAG }), () => { bag = true; }); await wait(1.3); if (bag) { left += BAG; show(left); } }
    } else bag = n > 1 && !bagless;
    const give = n ? () => accept(goods, bag || n > 2) : null;
    if (!await card(r, left, (current, approved) => confirm(bag && kind === 'conv' ? BAG : 0, current, approved), give)) return false;
    if (n) {
      clerk({ task: 'hand', handAt: at(F.give, .14) }); say(tr(T.thanks), 1.8); hold(F.give, { key: 'take', side: 'R', up: .14 }); await wait(.55 * quick());
      handoff(r); for (const m of list) clear(m); extra = null; dirty = true; outT = 0; clerk({}); await wait(.35 * quick());
    } else { say(tr(T.thanks), 1.8); clerk({}); await wait(.3 * quick()); }
    return true;
  });
  // A drink: paid first, made while the player waits with a buzzer, called out and put on the counter.
  const cafe = ({ name, price, confirm, taken, seated, dessert, good }) => errand(async r => {
    if (order) return false; await toTill(r); clerk({ task: 'till' }); say(fmt(tr(T.orderSay), { s: tr(name) }), 1.6); await wait(.7 * quick());
    if (!await card(r, price, confirm, () => {
      number++; order = { name, taken, seated, n: number, t: dessert ? 4 : 7, ready: false, good: good || dessert ? good || goodOf(name) : { id: /아이스|에이드|스무디/.test(name) ? 'cup-iced' : 'cup', colour: null } };
    })) return false;
    handoff(r);
    hold(F.give, { key: 'pager', side: 'R' }); say(tr(T.pagerSay), 2.2); await wait(.6 * quick()); extra = null; dirty = true; io.crew()?.brew(order.t); return true;
  });
  function ready() {
    const o = order; o.ready = true; o.serving = 1.3; clerk({ task: 'hand', handAt: at(F.give, .10) }); sfx('buzz'); io.buzz(); say(fmt(tr(T.callSay), { n: o.n, s: tr(o.name) }), 3.2); cup = { mesh: put({ colour: o.good.colour, id: o.good.id }, F.give, F.yaw) }; io.poke();
  }
  const pickup = () => order?.ready ? errand(async r => { r.drive = true; for (let i = 0; i < 14 && r.drive; i++) await wait(.06); r.drive = false; r.paid = true; hold(F.give, { key: 'cup', side: 'R', up: .06 }); await wait(.45); receive(); await wait(.15); return true; }) : false;
  function receive() {
    const o = order; if (!o) return; order = null;
    if (cup) { const m = cup.mesh; cup = null; clear(m); }
    accept([{ ...o.good, name: o.name, use: 'sip', seated: over ? null : o.seated }], false);
    extra = null; outT = 0; o.taken?.();
  }

  // Off the shelf: the hand goes out, then it is in the basket. false when it cannot be shown.
  function pick(x, z) { const f = faceOf(room, x, z); if (!f) return; reach = { t: .75, yaw: f.yaw }; extra = { key: 'reachR', do: 'hold_at', side: 'R', at: world(x + sin(f.yaw) * (f.d + .06), 1.15 + .25 * Math.random(), z + cos(f.yaw) * (f.d + .06)), how: 'reach', lean: .07 }; dirty = true; }

  function compose() {
    const b = io.basket(), laid = run?.laid || 0;
    if (b.length) hands = handsFor(b.slice(run && !run.fetch ? laid : 0).map(([name]) => goodOf(name)), kind);
    else {
      hands = fillHands(st.hands, paidHands());
      if (order) hands = fillHands(hands, [{ key: 'pager' + order.ready, do: 'cup', side: 'L', need: 'pager', colour: order.ready ? [6, .3, .2] : null, grip: 'cup' }]);
      const item = hands[0];
      if (sipping && carried.length && !order && item?.grip === 'cup' && !extra) hands[0] = { ...item, key: 'sip' + item.key, do: 'sip' };
    }
    if (extra) { hands = hands.filter(h => h.grip !== 'both' && h.side !== extra.side); hands.push(extra); } if (!hands.length) hands = null;
  }
  const slide = dt => { for (const m of meshes) { const t = m.userData.to; if (!t) continue; const k = 1 - Math.exp(-dt * 14); m.position.x += (t[0] - m.position.x) * k; m.position.z += (t[1] - m.position.z) * k; } };

  // Every frame inside the shop. Returns the heading to walk, or null when the player is free.
  function update(dt, x, z, seated) {
    // A second basket hides paid goods until it is put back or paid for.
    const b = io.basket().length; if (b !== basketN) { basketN = b; dirty = true; }
    if (reach) { st.yaw += ang(reach.yaw - st.yaw) * min(1, dt * 10); if ((reach.t -= dt) <= 0) { reach = null; if (!run) extra = null; dirty = true; } }
    if (order) { if (!order.ready) { const o = order.t; order.t -= dt; if (o > 3.6 && order.t <= 3.6) sfx('steam'); if (order.t <= 0 && !run) ready(); } else if (order.serving > 0 && (order.serving -= dt) <= 0) { order.serving = 0; const c = io.crew(); if (c && !run) c.cmd = null; } }
    if (!b && carried.length === 1 && carried[0].use && !run && !seated) { sipT -= dt; const on = sipT < 0; if (on !== sipping) { sipping = on; dirty = true; } if (sipT < -4) { sipT = 14; if (carried[0].use === 'snack' && (carried[0].bites = (carried[0].bites || 0) + 1) > 1) { carried = []; } dirty = true; } } else if (sipping) { sipping = false; dirty = true; }
    if (!b && seated && cup == null && carried.length === 1 && carried[0].use === 'sip') { const c = carried[0]; carried = []; dirty = true; io.serve(c.name); c.seated?.(); }
    counter(); slide(dt); if (dirty) { dirty = false; compose(); }
    const r = run; if (!r) return null; r.t += dt; let go = null;
    const G = r.goal || F; if (r.drive) { const dx = G.x - x, dz = G.z - z, d = hypot(dx, dz), stuck = r.last != null && r.last - d < dt * .4; r.stuck = stuck ? (r.stuck || 0) + dt : 0; r.last = d; if (d < .06 || r.stuck > .3) r.drive = false; else go = { yaw: atan2(dx, dz), d }; }
    if (!go) st.yaw += ang(G.yaw - st.yaw) * min(1, dt * 9);
    // the camera looks over the shoulder on the open side of the room
    if (r.look > 0) { r.look -= dt; const side = (F.x * F.r[0] + F.z * F.r[1]) > 0 ? -1 : 1; st.camYaw += ang(F.yaw + PI + .72 * side - st.camYaw) * min(1, dt * 3.4); }
    const w = r.wait; if (w && (w.t -= dt) <= 0) { r.wait = null; w.done(); } return go;
  }
  let toldAt = -9;
  return {
    behind: (x, z) => staffOnly(F, x, z), told() { const t = performance.now() / 1000; if (t - toldAt > 6) { toldAt = t; say(tr(T.staffSay), 2.6); } },
    F, sale, cafe, pickup, pick, press, update, handsFor,
    opened(name) {
      // Take one sealed item, including one brought in from the street.
      const i = carried.findIndex(g => g.packet === name);
      if (i >= 0) carried.splice(i, 1);
      else if (earlier[0]?.packet === name) earlier = [];
      else {
        const j = st.hands?.findIndex(h => h.packet === name);
        if (!(j >= 0)) return;
        st.hands = st.hands.length === 1 ? null : st.hands.filter((_, index) => index !== j);
      }
      sipping = false; dirty = true;
    },
    carry(goods) { earlier = []; carried = goods; bagged = false; dirty = true; }, // hired gear, handed over another counter
    get busy() { return !!run; }, get prompt() { return prompt; }, get hands() { return hands; }, get pending() { return !!order; }, get order() { return order; }, get carried() { return carried; }, get total() { return total; }, meshes,
    moved() { const r = run; if (!r) return; if (r.paid) { r.fast = true; if (r.wait) r.wait.t = min(r.wait.t, .05); } else cancel(); },
    unpaid() { if (warned || !io.basket().length) return; warned = true; say(tr(T.unpaidSay), 3); }, again() { warned = false; },
    // The shop is gone. What was paid for goes along: returns what the hands hold out in the street, or null.
    leave() { if (over) return null; over = true; if (run) { run.off = true; const w = run.wait; run.wait = null; w?.stop(OFF); handoff(run); } receive(); sipping = false; const out = paidHands(); for (const m of [...meshes]) clear(m); for (const g of shapes.values()) g.dispose(); mat?.dispose(); if (screen) { room.group.remove(screen.m); screen.map.dispose(); screen.m.geometry.dispose(); screen.m.material.dispose(); screen.back.geometry.dispose(); screen.back.material.dispose(); } return out.length ? out : null; },
  };
}
