// Original silhouettes in the game, independent of the exhibits on display.
export const galleries = [
  { name: '안동소주박물관', title: '안동 그릇 짝맞추기', pairs: 3 },
  { name: '전주전통술박물관', title: '전주 그릇 짝맞추기', pairs: 4 },
  { name: '대한민국술테마박물관', title: '완주 그릇 짝맞추기', pairs: 6 },
];
export const galleryFor = place => place.crafts.includes('soju') && galleries.find(g => g.name === place.name);

export function deal(gallery, random = Math.random) {
  const cards = Array.from({ length: gallery.pairs * 2 }, (_, i) => i % gallery.pairs);
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return { cards, attempts: 0, matched: 0, first: -1, second: -1 };
}

export const complete = game => game.matched === (1 << game.cards.length) - 1;

// A miss stays visible until another card is chosen. No timer outlives a visit.
export function reveal(game, i) {
  if (!Number.isInteger(i) || i < 0 || i >= game.cards.length || (game.matched & (1 << i))) return;
  if (game.second >= 0) {
    game.first = game.second = -1;
  }
  if (game.first === i) return;
  if (game.first < 0) {
    game.first = i;
    return;
  }
  game.attempts++;
  if (game.cards[game.first] === game.cards[i]) {
    game.matched |= (1 << game.first) | (1 << i);
    game.first = -1;
  } else game.second = i;
}

export function bestAt(kept, gallery) {
  const n = kept[gallery.name]?.pairs;
  return Number.isSafeInteger(n) && n >= gallery.pairs ? n : null;
}

export function recordPairs(kept, gallery, game) {
  if (!complete(game) || game.cards.length !== gallery.pairs * 2 || game.attempts < gallery.pairs) return false;
  const best = bestAt(kept, gallery);
  if (best && best <= game.attempts) return false;
  (kept[gallery.name] ||= {}).pairs = game.attempts;
  return true;
}
