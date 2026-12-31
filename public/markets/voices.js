// Speech over the head of a street guest of a market (merchants.js, ../visit/market-table.js): the bubble of ../street/encounters.js.
export function speaker(L) {
  let E = null; const on = new Set();
  import('../street/encounters.js').then(m => { E = m; }).catch(() => {});
  return {
    say(who, text, s = 4.5) { if (!E || !who) return; const A = who.voice ||= { x: who.x, z: who.z }; A.y = who.floor ?? who.y; A.height = who.mode === 'sit' ? 1.2 : 1.6; E.speak(A, L(text), s); on.add(A); },
    step(dt) { for (const A of on) { E.bubble(A, dt); if (!A.el) on.delete(A); } },
    clear() { for (const A of on) A.el?.remove(); on.clear(); },
  };
}
