// Every item is a countable workshop lot. A unit of power or a tick
// represents a puzzle cost, not an estimate of real repair work.
export const materials = {
  wood: ['판재', 'Wood'],
  metal: ['철물', 'Metal'],
  fabric: ['천', 'Cloth'],
  glass: ['유리', 'Glass'],
  wire: ['전선', 'Wire'],
  foam: ['충전재', 'Filling']
};

// Components occupy less shelf space than the parts used to make them.
// Finished products can be made from scratch or restored from a donation.
export const recipes = {
  frame: {
    name: ['골조', 'Frame'], input: { wood: 1, metal: 1 }, power: 1
  },
  pad: {
    name: ['누빔 안감', 'Lining'], input: { fabric: 1, foam: 1 }, power: 0
  },
  socket: {
    name: ['조명 부품', 'Fitting'], input: { metal: 1, wire: 1 }, power: 1
  },
  cover: {
    name: ['덮개', 'Cover'], input: { fabric: 2 }, power: 0
  },
  stool: {
    name: ['의자', 'Stool'], input: { frame: 1, pad: 1 }, power: 1,
    donor: ['다리가 흔들리는 의자', 'Wobbly stool'], repair: { fabric: 1 }, salvage: { wood: 1, metal: 1, foam: 1 }
  },
  rack: {
    name: ['진열장', 'Shelving'], input: { frame: 2 }, power: 1,
    donor: ['문이 빠진 진열장', 'Doorless cabinet'], repair: { metal: 1 }, salvage: { wood: 2, metal: 1 }
  },
  table: {
    name: ['유리 탁자', 'Glass table'], input: { frame: 1, glass: 1 }, power: 1,
    donor: ['다리가 빠진 탁자', 'Three-legged table'], repair: { wood: 1 }, salvage: { wood: 1, metal: 1, glass: 1 }
  },
  lamp: {
    name: ['독서등', 'Reading lamp'], input: { socket: 1, glass: 1 }, power: 1,
    donor: ['꺼진 독서등', 'Flickering lamp'], repair: { wire: 1 }, salvage: { glass: 1, wire: 2 }
  },
  cushion: {
    name: ['방석', 'Cushion'], input: { pad: 1, fabric: 1 }, power: 0,
    donor: ['해진 방석', 'Worn cushion'], repair: { fabric: 1 }, salvage: { fabric: 2, foam: 1 }
  },
  bag: {
    name: ['보온 가방', 'Insulated bag'], input: { pad: 1, cover: 1 }, power: 1,
    donor: ['찢어진 보온 가방', 'Torn lunch bag'], repair: { fabric: 1 }, salvage: { fabric: 2, metal: 1 }
  },
  planter: {
    name: ['화분 받침', 'Plant stand'], input: { frame: 1, metal: 1 }, power: 1,
    donor: ['기울어진 화분 받침', 'Leaning plant stand'], repair: { wood: 1 }, salvage: { wood: 1, metal: 2 }
  },
  screen: {
    name: ['가림막', 'Screen'], input: { frame: 1, cover: 1 }, power: 1,
    donor: ['틀이 휜 가림막', 'Bent screen'], repair: { wood: 1 }, salvage: { wood: 1, fabric: 2 }
  },
  board: {
    name: ['게시판', 'Noticeboard'], input: { frame: 1, pad: 1, fabric: 1 }, power: 1,
    donor: ['못이 빠진 게시판', 'Loose noticeboard'], repair: { metal: 1 }, salvage: { wood: 1, foam: 1, fabric: 1 }
  },
  sign: {
    name: ['조명 간판', 'Lit sign'], input: { frame: 1, socket: 1 }, power: 2,
    donor: ['불이 나간 간판', 'Unlit sign'], repair: { wire: 1, metal: 1 }, salvage: { metal: 1, wire: 2 }
  },
  case: {
    name: ['유리 진열함', 'Display case'], input: { pad: 1, glass: 1 }, power: 0,
    donor: ['안감이 낡은 진열함', 'Unlined display case'], repair: { fabric: 1 }, salvage: { glass: 1, foam: 1, fabric: 1 }
  },
  crate: {
    name: ['수납함', 'Storage box'], input: { frame: 1, wood: 1 }, power: 1,
    donor: ['경첩이 빠진 수납함', 'Box with a loose lid'], repair: { metal: 1 }, salvage: { wood: 3 }
  }
};

export function itemName(id) {
  return materials[id] || recipes[id].name;
}

export function quantity(items) {
  return Object.values(items).reduce((sum, n) => sum + n, 0);
}

export function missing(stock, needed) {
  const shortages = {};
  for (const [id, n] of Object.entries(needed)) {
    const short = n - (stock[id] || 0);
    if (short > 0) shortages[id] = short;
  }
  return shortages;
}

export function combine(stock, changes, factor = 1) {
  const result = { ...stock };
  for (const [id, n] of Object.entries(changes)) {
    const count = (result[id] || 0) + factor * n;
    if (!count) delete result[id];
    else result[id] = count;
  }
  return result;
}

// Traverse the ingredient graph from the requested products. Only those
// recipes are shown, so the bench does not invite irrelevant purchases.
export function recipeBook(orders) {
  const book = new Set();
  function visit(id) {
    if (materials[id] || book.has(id)) return;
    for (const part of Object.keys(recipes[id].input)) visit(part);
    book.add(id);
  }
  for (const order of orders) Object.keys(order.items).forEach(visit);
  return [...book];
}
