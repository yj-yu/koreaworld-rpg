// Regional game entry point for the 봉양 심야 journey.
// The regional UI can lazy-import this small bridge without pulling the 3D world.
export { openBongyangLateNight } from '../../../journey/bongyang-late-night/index.js';
export { start, step, options, alternativesFor, timetable, outcome } from '../../../journey/bongyang-late-night/engine.js';
