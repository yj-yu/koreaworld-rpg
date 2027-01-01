// Worked schedules for a clean shift. These are suggestions, never a win
// check. Unlisted paths are scored by the same workshop engine.
export const examples = [
  'take3 fix1 take2 make-pad make-cushion give0 fix0 give1',
  'take2 fix0 take3 make-pad make-case give0 take5 fix1 take4 make-frame make-cover make-screen give1',
  'take2 fix0 take3 take4 make-frame make-planter give0 make-socket make-lamp take7 fix6 give1 fix1 take5 give2',
  'take4 fix0 make-pad take5 make-case give0 take7 fix1 fix2 give1 take6 fix3 give2',
  'take3 fix1 take6 take5 make-frame make-pad make-stool give0 take4 fix7 make-pad make-cushion give1 fix0 fix2 give2',
  'take5 fix0 take7 make-frame make-cover make-screen give0 take6 fix1 fix4 give1 take8 fix2 fix3 give2',
  'take1 take3 fix0 take2 make-frame make-frame make-rack give0 take7 fix5 take8 fix6 give1 fix4 make-frame charge make-socket charge make-sign give2',
  'take7 fix0 take1 make-pad make-case give0 take9 fix8 fix4 fix6 give1 take3 fix2 fix5 make-frame charge make-socket charge make-sign give2'
].map(line => line.split(' '));
