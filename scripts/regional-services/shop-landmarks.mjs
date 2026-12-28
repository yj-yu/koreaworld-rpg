// Keep the SEMAS tile scan single-pass. Leave the complete sign stream
// available to community() and retain only small candidate sets.
export const groceryEnding = /[슈수]퍼(?:마[켓켙])?$/;
export function* collectLandmarks(signs, mills, fuel, groceries) {
  for (const sign of signs) {
    const { name, category } = sign;
    if (typeof name === 'string') {
      if ((category === 0 && name.endsWith('떡방앗간')) ||
          (category === 1 && name.endsWith('정미소'))) mills.push(sign);
      if (groceries && category === 1 && groceryEnding.test(name)) groceries.push(sign);
      // Keep potential competing signs too. A charging station next to a
      // gas station can make the matching forecourt ambiguous.
      if (name.includes('주유소') || name.endsWith('충전소')) fuel.push(sign);
    }
    yield sign;
  }
}

// Index candidates, not the entire national catalog. A nearby destination
// can be on the other side of a slot or tile boundary.
const occupied = (sign, [, x, z]) => Math.hypot(x - sign.x, z - sign.z) <= 15;
export function* standaloneSigns(kind, signs, groups, conflicts = occupied, reach = 15) {
  const cell = n => Math.floor(n / reach);
  const cells = new Map();
  for (const sign of signs) {
    for (let i = cell(sign.x) - 1; i <= cell(sign.x) + 1; i++) {
      for (let j = cell(sign.z) - 1; j <= cell(sign.z) + 1; j++) {
        const key = i + ',' + j;
        if (!cells.has(key)) cells.set(key, []);
        cells.get(key).push(sign);
      }
    }
  }
  for (const rows of groups.values()) {
    for (const row of rows) {
      const [, x, z] = row;
      const near = cells.get(cell(x) + ',' + cell(z));
      if (!near) continue;
      for (const sign of near) if (conflicts(sign, row)) sign.blocked = true;
    }
  }
  const emitted = new Map();
  for (const { name, key, x, z, blocked } of signs) {
    if (blocked) continue;
    const prior = emitted.get(key) ?? [];
    if (prior.some(p => Math.hypot(p.x - x, p.z - z) <= 80)) continue;
    prior.push({ x, z });
    emitted.set(key, prior);
    yield { name, x, z, kind, source: 'semas' };
  }
}
