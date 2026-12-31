// Each unit is the prepared amount for one portion. Clock ticks compress work,
// not real cooking times. Prices here are puzzle rules, never store quotes.
export const pantry = {
  rice: { name: '밥', cost: 600 },
  greens: { name: '채소', cost: 500 },
  egg: { name: '달걀', cost: 400 },
  stock: { name: '육수', cost: 800 },
  dough: { name: '부침 반죽', cost: 700 },
  noodles: { name: '국수 사리', cost: 600 }
};

export const stations = {
  board: '조리대',
  pot: '냄비',
  pan: '프라이팬'
};

export const recipes = {
  roll: {
    name: '채소김밥', station: 'board', time: 1, capacity: 1, hold: 3,
    uses: ['rice','greens'], price: 3500
  },
  bibim: {
    name: '비빔밥', station: 'board', time: 1, capacity: 1, hold: 2,
    uses: ['rice','greens','egg'], price: 5500
  },
  soup: {
    name: '달걀국', station: 'pot', time: 2, capacity: 2, hold: 3,
    uses: ['stock','egg'], price: 3000
  },
  noodle: {
    name: '잔치국수', station: 'pot', time: 2, capacity: 2, hold: 0,
    uses: ['stock','noodles'], price: 4500
  },
  pancake: {
    name: '부추전', station: 'pan', time: 3, capacity: 2, hold: 1,
    uses: ['dough','greens'], price: 4000
  },
  omelet: {
    name: '달걀말이', station: 'pan', time: 2, capacity: 2, hold: 2,
    uses: ['egg','greens'], price: 3000
  }
};

export function quantities(items) {
  const amounts = {};
  for (const id of items) amounts[id] = (amounts[id] || 0) + 1;
  return amounts;
}

export function requirements(meals) {
  return quantities(meals.flatMap(id => recipes[id].uses));
}

// Every district contributes exactly its own listed prices. A robust reference
// keeps a large platter or a small side dish from setting the whole menu.
export function tariffs(rows) {
  if (!rows.length || rows.some(r => !Number.isSafeInteger(r.price) || r.price < 500 || r.price > 160000)) {
    throw new RangeError('Invalid kitchen reference');
  }
  const prices = rows.map(r => r.price).sort((a,b) => a-b);
  const mid = Math.floor(prices.length / 2);
  const reference = prices.length % 2 ? prices[mid] : (prices[mid-1] + prices[mid]) / 2;
  const factor = Math.max(0.75,Math.min(1.25,reference / 8000));
  const selling = Object.fromEntries(Object.entries(recipes).map(([id,r]) =>
    [id,Math.round(r.price * factor / 100) * 100]));
  return { reference, selling };
}

export function bill(items) {
  return items.reduce((sum,id) => sum + pantry[id].cost,0);
}

// A mixed basket takes one action. The runner charges a flat fee per trip.
// Bulk orders cost less per unit but unused supplies count against the record.
export function baskets(shift) {
  const required = requirements(shift.orders.flatMap(order => order.meals));
  const result = [];
  const offer = items => result.push({ items, cost: bill(items) + 500 });
  for (const id of Object.keys(required)) {
    offer([id]);
    if (required[id] > 1) offer([id,id]);
  }
  for (const items of shift.bundles || []) offer(items);
  return result;
}
