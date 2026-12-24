// In place of public/people/walkers.js in a test without a screen: the far crowd (public/npc/ambient-crowd.js) walks as in the game
// and nobody is drawn. createNpcManager takes it as its last argument.
export const farWalkers = async () => ({ createWalkers: async () => ({
  person: (k, seed, id) => ({ m: { age: 34, female: false }, seed, id }), phase: (w, p, d) => p + d,
  begin() {}, add: () => null, end() {}, hide() {}, thing: () => false, stats: () => ({ seen: 0 }), dispose() {},
}) });
