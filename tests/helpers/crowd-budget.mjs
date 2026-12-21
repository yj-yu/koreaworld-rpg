// Frame budget for the near citizens (public/npc/npc.js update, the far crowd taken out) in the crowd tests.
// Wall-clock on shared machines: the same commit and the same street measured 0.5 to 1.6 ms from one run to the
// next on a 4-core container, with every citizen in the same place (fixed clock and random, December 2026), and
// 0.6 to 1.12 ms on the Full regression runner. A 1 ms gate failed on machine speed, not on code, so the gate is
// 2 ms: it still catches a doubled cost. The far crowd keeps its own .7 ms budget.
export const CITIZEN_MS = 2;
