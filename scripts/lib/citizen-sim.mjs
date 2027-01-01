// The citizen life model now lives in public/npc/citizen-sim.js so the game can load it at run time (outside the
// Vite bundle). Node scripts and the research engine keep importing it from here.
export * from '../../public/npc/citizen-sim.js';
