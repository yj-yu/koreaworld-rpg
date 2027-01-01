import { blocks } from './blocks.js';
import { floods } from './flood-streets.js';
import { searches } from './search-streets.js';
import { suspects } from './tracking.js';
import { heatMark, replay } from './day.js';

// Checkpoints are legal histories, never hand-edited game states. Short
// drills use a local budget while the real street clock keeps running.
const streets = [...blocks, ...floods, ...searches];
const lesson = (id, street, lead, budget, reach, actions) => ({
  id, block: streets.find(b => b.id === street), prefix: lead ? lead.split(' ') : [],
  budget, reach, actions: actions.split(' '),
});
const home = ({ state }) => state.result === 'home';
const warm = name => ({ state, block }) => !!(state.found & heatMark(block, block.byId.get(name)));
const together = at => ({ state }) => state.at === at && state.kitten === at;
const helped = name => ({ state, block }) => !!(state.found & (1 << block.flood.animals.findIndex(a => a.at === name)));
const dinner = 'rail rest fan quilt rest cart bonnet rest';
const bakery = 'drain beckon paving rest watch beckon';
const depot = 'soap signal porch rest rest watch';
const quay = 'box signal paving soap gate';
const garden = 'box investigate';

export const classes = [
  { id: 'schoolDay', lessons: [
    lesson('sunspot', 'laundry', '', 3, warm('rail'), 'rest watch'),
    lesson('showers', 'greenhouse', 'bonnet rest box', 4, warm('fan'), 'rest watch'),
    lesson('greeting', 'laundry', dinner + ' bowl', 4, home, 'call blink eat watch'),
    lesson('eveningMeal', 'laundry', 'rail rest fan quilt rest', 8, home, 'rest watch call blink eat'),
  ] },
  { id: 'schoolNight', lessons: [
    lesson('sideBySide', 'bakery', '', 3, together('drain'), 'beckon watch'),
    lesson('lamps', 'bakery', 'drain beckon paving', 4, together('paving'), 'watch rest beckon'),
    lesson('tinyPaws', 'bakery', bakery, 5, together('step'), 'beckon rest watch'),
    lesson('lastLight', 'tide', 'rail rest watch step beckon', 8, home, 'rest watch beckon'),
  ] },
  { id: 'schoolWater', lessons: [
    lesson('firstRescue', 'quay', '', 3, helped('box'), 'signal watch'),
    lesson('calmDown', 'quay', quay, 3, helped('gate'), 'signal rest watch'),
    lesson('lowerWater', 'depot', depot, 6, helped('stool'), 'drainWater signal rest watch'),
    lesson('castOff', 'quay', quay + ' signal signal', 7, home, 'boardBoat rest watch'),
  ] },
  { id: 'schoolCase', lessons: [
    lesson('lookClose', 'florist', '', 3, ({ state }) => !!(state.found & 1), 'investigate watch'),
    lesson('twoClues', 'florist', garden, 5, ({ state, block }) =>
      suspects(block, state.found).length === 1, 'investigate rest watch'),
    lesson('sunWindow', 'bindery', 'stool quilt rest rest investigate', 6,
      ({ state }) => !!(state.found & 1), 'investigate rest watch'),
    lesson('findGinger', 'tailor', 'watch cart investigate', 8, home, 'investigate reunite rest watch'),
  ] },
];

export const lessons = classes.flatMap(c => c.lessons);
export function checkpoint(lesson) {
  const played = replay(lesson.block, lesson.prefix);
  if (!played || played.state.result || lesson.reach({ state: played.state, block: lesson.block })) {
    throw Error('Invalid practice checkpoint: ' + lesson.id);
  }
  return played.state;
}
