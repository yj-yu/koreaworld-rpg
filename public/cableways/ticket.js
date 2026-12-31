// Tickets of a line: there and back, one way, or in a cabin with a glass floor. They are good for the day, as on the real lines.
const won = n => n.toLocaleString('en-US');

/** K: kit of the visit, day(): the day at the line */
export function createTickets(K, line, day) {
  const [both, one, glassBoth, glassOne] = line.fare;
  const rider = () => {
    const npc = K.G?.()?.npc;
    return (typeof npc === 'function' ? npc() : npc)?.life?.n?.uuid ?? 'me';
  };
  // The visit record stays on the map when the player changes bodies.
  // Keep the last sale in its old slot. Bind a legacy pass on first use.
  function kept() {
    const book = K.kept, who = rider(), last = book.ticket;
    const t = last?.rider == null || last.rider === who ? last : book.returns?.find(t => t.rider === who);
    return t && t.n === day().n && t.left > 0 ? t : null;
  }
  const sale = () => ({ book: K.kept, who: rider(), n: day().n });
  const KINDS = [
    { icon: '🎫', label: '{name} 왕복 표 사기 ({won}원)', price: both, rides: line.ends.length, glass: false }, // a line with a station on the way lets one get off and on again
    { icon: '🎫', label: '{name} 편도 표 사기 ({won}원)', price: one, rides: 1, glass: false },
    { icon: '💎', label: '바닥이 유리인 캐빈 왕복 표 사기 ({won}원)', price: glassBoth, rides: line.ends.length, glass: true },
    { icon: '💎', label: '바닥이 유리인 캐빈 편도 표 사기 ({won}원)', price: glassOne, rides: 1, glass: true },
  ].filter(k => k.price > 0);
  return {
    kinds: KINDS, get now() { return kept(); },
    slots: k => ({ name: K.L(line.name), won: won(k.price) }),
    sale,
    issue(k, { book, who, n } = sale()) {
      const other = t => t?.n === n && t.left > 0 && t.rider !== who;
      const returns = book.returns?.filter(other) || [];
      if (other(book.ticket)) returns.push(book.ticket);
      // At most the player plus the twelve remembered citizens.
      if (returns.length > 12) returns.splice(returns.findIndex(t => t.rider !== 'me'), 1);
      if (returns.length) book.returns = returns;
      else delete book.returns;
      book.ticket = { n, left: k.rides, glass: k.glass, rider: who };
      if (book === K.kept) K.save();
    },
    /** a ride begins */
    use() { const t = kept(); if (!t) return null; t.rider ??= rider(); t.left--; K.save(); return t; },
    /** the line stopped before the cabin left */
    giveBack(t) { if (t && (t === K.kept.ticket || K.kept.returns?.includes(t))) { t.left++; K.save(); } },
  };
}
