// Tickets of a line: there and back, one way, or in a cabin with a glass floor. They are good for the day, as on the real lines.
const won = n => n.toLocaleString('en-US');

/** K: kit of the visit, day(): the day at the line */
export function createTickets(K, line, day) {
  const [both, one, glassBoth, glassOne] = line.fare, kept = () => { const t = K.kept.ticket; return t && t.n === day().n && t.left > 0 ? t : null; };
  const KINDS = [
    { icon: '🎫', label: '{name} 왕복 표 사기 ({won}원)', price: both, rides: line.ends.length, glass: false }, // a line with a station on the way lets one get off and on again
    { icon: '🎫', label: '{name} 편도 표 사기 ({won}원)', price: one, rides: 1, glass: false },
    { icon: '💎', label: '바닥이 유리인 캐빈 왕복 표 사기 ({won}원)', price: glassBoth, rides: line.ends.length, glass: true },
    { icon: '💎', label: '바닥이 유리인 캐빈 편도 표 사기 ({won}원)', price: glassOne, rides: 1, glass: true },
  ].filter(k => k.price > 0);
  return {
    kinds: KINDS, get now() { return kept(); },
    slots: k => ({ name: K.L(line.name), won: won(k.price) }),
    async buy(k) {
      if (!await K.pay(k.price)) { K.say('💸 돈이 모자랍니다'); return false; }
      K.kept.ticket = { n: day().n, left: k.rides, glass: k.glass }; K.save(); return true;
    },
    /** a ride begins */
    use() { const t = kept(); if (!t) return null; t.left--; K.save(); return t; },
    /** the line stopped before the cabin left */
    giveBack() { const t = K.kept.ticket; if (t) { t.left++; K.save(); } },
  };
}
