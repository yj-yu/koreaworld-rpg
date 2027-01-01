// A shared offline scenario for clean test processes. Modules are supplied
// by each runtime. Never run this against a player's account or save.
export async function shift({ resident, now, menu, openingWon, root }) {
  const load = file => import(new URL(file, root).href);
  const [pay, { createWill }, { beginOrder }, { recordOrder, resumeOrders }, { isOpenAt },
    { mealBoard }, { recentSpend }] = await Promise.all(['npc/life-pay.js', 'npc/will.js',
    'npc/npc-life.js', 'npc/npc-ui.js', 'lib/shop-hours.js', 'lib/meal-options.js', 'lib/spend-log.js'].map(load));
  const ls = globalThis.localStorage;
  if (!ls || ls.length) throw Error('Requires an empty test profile');
  const person = resident, work = person.plan.find(b => b[2] === 'work_focus');
  const lunch = person.plan.find(b => b[2] === 'lunch_local' && b[0] >= work?.[1]);
  if (!work || !lunch) throw Error('Choose a resident with morning work and lunch');
  const after = Math.min(work[1], work[0] + 1);
  const key = person.uuid + '/' + work[0];
  function attend() {
    const time = { hrs: 0, pd: pay.paidIv(key, ls) };
    pay.accrue(time, work[0], work[1]-work[0]);
    return pay.accrue(time, after, work[1]-work[0]);
  }
  const time = attend();
  const { won, xp, rate } = pay.workPay(person, time.hrs, time.iv, undefined, pay.dayPaidH(ls), now);
  pay.noteAdvance(won, ls, key, time.iv);
  const repeat = attend();
  const state = { won: openingWon + won, xp };
  const wallet = { state, addWon(amount) {
    if (state.won + amount < 0) return false;
    state.won += amount;
    return true;
  } };
  const who = () => ({ n: person, done: new Set() });
  const life = who(), h = (lunch[0] + lunch[1])/2;
  // Simulated counter at the entrance. Physical navigation is tested in
  // the packaged game. Keep menu, clock, order ownership and debit real.
  const g = { st: { mode: 'walk', pos: { x: 10, y: 2, z: -5 } },
    life: { state: { n: { hun: 5 } } }, weather: { mode: 'clear', feelsC: 18 }, manifest: { worldId: 'seoul-world' } };
  const seller = await createWill({ g, n: person, ci: menu });
  const shop = { key: '10,-5', x: 10, z: -5, k: 'food', icon: '🍚', name: '모형 식당' };
  shop.item = seller.priceOf(shop.k, 'eat', { won: state.won, h }, mealBoard(menu, shop.k, shop.name));
  const effects = [];
  const context = { n: person, b: lunch, h,
    paid: (item, planned) => recordOrder(life, g, lunch, h, item, planned, now) };
  const open = (s, hour) => isOpenAt(s.k, hour, menu, now, s.key);
  if (!open(shop, h) || !shop.item) throw Error('No affordable lunch during opening hours');
  const order = () => beginOrder(g, wallet, { open, seen: seller.seen }, shop, context, true,
    effect => effects.push(effect));
  resumeOrders(life, g, h, now);
  const abandoned = order();
  abandoned.release();
  if (abandoned.finish(context) || order().finish({ ...context, n: { uuid: 'other' } }) ||
      state.won !== openingWon + won || recentSpend().length) throw Error('premature payment');
  const pending = order();
  const paid = pending.finish(context);
  if (!paid || pending.finish(context) || effects.length !== 1) throw Error('order must settle once');
  const saved = JSON.stringify(g.life.state);
  const restored = who();
  g.life.state = JSON.parse(saved);
  resumeOrders(restored, g, h, now);
  const receipts = recentSpend().map(([_time, icon, name, price]) => [icon, name, price]);
  return { id: person.uuid, hours: time.hrs, wage: won, rate, xp, duplicateHours: repeat.hrs,
    openingWon, item: shop.item, closingWon: state.won, receipts, effects,
    completed: restored.done.has(lunch[0] + lunch[2]), orders: g.life.state.autoOrders };
}
