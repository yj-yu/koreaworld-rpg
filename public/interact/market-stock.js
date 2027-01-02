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
