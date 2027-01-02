// Staple foods bought at a neighbourhood mart. One portion goes into one
// shared meal. Serving sizes are game estimates: two eggs, one packet,
// 200 ml, one block, one of five apples, or 100 g of uncooked rice.
// Keep at most one row per kind, not a history of who shopped where.
const pack = new Map([
  ['계란 한 판(30구)', ['eggs', 15]], ['라면 5개 묶음', ['noodles', 5]],
  ['우유 1L', ['milk', 5]], ['두부 한 모', ['tofu', 1]],
  ['사과 한 봉지', ['apple', 5]], ['쌀 10kg', ['rice', 100]]
]);
const kinds = new Map(Array.from(pack, ([name, [kind]]) => [kind, name]));
export const grocery = name => pack.has(name);
const positive = n => Number.isSafeInteger(n) && n > 0;

function stock(state, world, actor) {
  const stored = state?.groceries;
  const rows = new Map();
  if (world && actor && stored?.world === world && stored.actor === actor && Array.isArray(stored.food)) {
    for (const row of stored.food.slice(0, pack.size)) {
      if (!Array.isArray(row) || row.length !== 3) continue;
      const [kind, count, paid] = row;
      if (kinds.has(kind) && positive(count) && positive(paid)) rows.set(kind, [count, paid]);
    }
  }
  return rows;
}

function store(state, world, actor, rows) {
  if (!rows.size) { delete state.groceries; return; }
  state.groceries = { world, actor, food: Array.from(rows, ([kind, rest]) => [kind, ...rest]) };
}

// Use settled line items. A bag fee, a gift or a display price cannot
// become food. A second purchase of the same thing still adds a pack.
export function unpack(state, world, actor, items) {
  if (!state || !world || !actor || !Array.isArray(items)) return false;
  const rows = stock(state, world, actor);
  let changed = false;
  for (const [name, won] of items) {
    const item = pack.get(name);
    if (!item || !positive(won)) continue;
    const [kind, size] = item;
    const [count, paid] = rows.get(kind) || [0, 0];
    if (!positive(count + size) || !positive(paid + won)) continue;
    rows.set(kind, [count + size, paid + won]);
    changed = true;
  }
  if (changed) store(state, world, actor, rows);
  return changed;
}

// Quote only the ingredients still needed for supper. Leave the division
// remainder with the other portions, down to the last won. Rotate kinds
// after use so that a bag of rice does not hide the rest of the basket.
export function supper(state, world, actor, price) {
  const rows = stock(state, world, actor);
  const first = rows.keys().next().value;
  if (!first) return;
  const [count, paid] = rows.get(first);
  const share = Math.floor(paid / count), source = state.groceries;
  return {
    kind: first, name: kinds.get(first), cost: Math.max(0, price - share),
    current: () => state.groceries === source,
    use() {
      if (state.groceries !== source) return;
      rows.delete(first);
      if (count > 1) rows.set(first, [count - 1, paid - share]);
      store(state, world, actor, rows);
    }
  };
}
