import { addDays, gameDay } from '../lib/game-day.js';

// A regular can pick up the same thing from the small stand by the till.
// The stand offers a choice. Only a new checkout can move money or goods.
const trades = new Set(['stat', 'mart']);
const rows = sv => Array.isArray(sv?.shopPicks) ? sv.shopPicks.slice(0, 8).filter(r =>
  Array.isArray(r) && r.length === 2 && r.every(x => typeof x === 'string')) : [];

// A display quotes today's menu. Never save prices, menu positions or geometry.
export function marketShelves(J) {
  for (const [kind, items] of Object.entries(J.display || {})) {
    if (!trades.has(kind) || !Array.isArray(items)) continue;
    J.shelf ||= {};
    J.shelf[kind] = items.map(item => {
      const row = J.menu[kind]?.find(([name]) => name === item);
      return [item, row ? [row] : []];
    });
  }
}

export function regularAt(G, owner, shop, J) {
  const kind = shop?.sk;
  if (!trades.has(kind)) return;
  const sv = G?.life?.state, world = G?.manifest?.worldId;
  const body = () => owner ? owner.n?.uuid : 'me', actor = body();
  if (!sv || !world || !actor || !Number.isFinite(shop.x) || !Number.isFinite(shop.z)) return;
  const key = JSON.stringify([world, actor, kind, shop.name, Math.round(shop.x * 10), Math.round(shop.z * 10)]);
  const choices = J.shelf?.[kind];
  if (!choices?.length) return;
  const shelf = item => choices.findIndex(([, items]) => items.some(([name]) => name === item));
  return {
    pick: shelf(rows(sv).find(([at]) => at === key)?.[1]),
    paid(items) {
      if (G.life?.state !== sv || G.manifest?.worldId !== world || body() !== actor) return;
      const item = items.find(name => shelf(name) >= 0);
      if (!item) return;
      const recent = rows(sv);
      if (recent[0]?.[0] === key && recent[0][1] === item) return;
      sv.shopPicks = [[key, item], ...recent.filter(([at]) => at !== key).slice(0, 7)];
      G.life.save?.();
      return true;
    }
  };
}

// A sealed packet travels with the buyer. Once opened it waits at the
// machine in this branch, even if the buyer steps out or reloads.
export function hotShelf(state, world, actor, shop, menu, now = Date.now) {
  const branch = JSON.stringify([shop.clockId ?? [shop.name, Math.round(shop.x * 10), Math.round(shop.z * 10)],
    shop.groundFloor ? 'ground' : Math.round(shop.floorY ?? shop.signY ?? 0)]);
  const row = name => menu.find(item => item[4] === name);
  const stock = () => {
    const s = state.snacks;
    return s?.world === world && s.actor === actor ? s : {};
  };
  const left = name => {
    const n = stock().cold?.[name];
    return row(name) && Number.isSafeInteger(n) && n > 0 ? n : 0;
  };
  // Cooking takes elapsed seconds, even across midnight. Allow a late
  // supper into the following game day, up to 24 real hours (game rule).
  function fresh(dish, t) {
    return dish && row(dish.name) && Number.isSafeInteger(dish.at) && dish.at <= t &&
      t - dish.at < 86400000 && gameDay(t) <= dish.until;
  }
  const sealed = () => {
    const cold = {};
    for (const [,,,,name] of menu) if (left(name)) cold[name] = left(name);
    return cold;
  };
  function store(cold, dish) {
    const warm = {}, t = now();
    for (const [at, other] of Object.entries(stock().warm || {})) {
      if (fresh(other, t) && (at !== branch || dish === undefined)) warm[at] = other;
    }
    if (dish) warm[branch] = dish;
    if (!Object.keys(cold).length && !Object.keys(warm).length) delete state.snacks;
    else state.snacks = { world, actor, cold, warm };
  }
  function current() {
    const dish = stock().warm?.[branch];
    if (!dish) return;
    const t = now();
    if (!fresh(dish, t)) return;
    const [,,seconds, icon] = row(dish.name);
    return { dish, icon, ready: t - dish.at >= seconds * 1000 };
  }
  return {
    left, current,
    paid(items) {
      const cold = sealed();
      for (const name of items) if (row(name)) cold[name] = (cold[name] || 0) + 1;
      store(cold);
    },
    prepare(name) {
      if (!left(name) || current()) return false;
      const cold = sealed();
      if (--cold[name] === 0) delete cold[name];
      const at = now();
      store(cold, { name, at, until: addDays(gameDay(at), 1) });
      return true;
    },
    eat(dish, save) {
      const meal = current();
      if (!meal?.ready || meal.dish !== dish) return false;
      const before = state.snacks;
      store(sealed(), null);
      if (save?.() === false) { state.snacks = before; return false; }
      return true;
    }
  };
}
