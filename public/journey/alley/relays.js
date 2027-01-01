import { blocks } from './blocks.js';
import { floods } from './flood-streets.js';
import { searches } from './search-streets.js';
import { deliveries } from './post-streets.js';

export const destinations = [...blocks, ...floods, ...searches, ...deliveries];

// Each relay tells a different part of the same storm. A change of
// street advances the city's lamp clock, including the time spent resting.
export const relays = [
  {
    id: 'manifest', title: 'manifestTitle', blurb: 'manifestIntro', turns: 62, target: 41,
    streets: [['quay'], ['florist', 'tailor'], ['cinema', 'pressroom']],
    passages: ['manifestClue', 'manifestMail'], ending: 'manifestEnd', quick: 'manifestQuick',
    chapters: {
      quay: 'manifestQuay', florist: 'manifestFlowers', tailor: 'manifestTailor',
      cinema: 'manifestCinema', pressroom: 'manifestPress',
    },
  },
  {
    id: 'radio', title: 'radioTitle', blurb: 'radioIntro', turns: 70, target: 50,
    streets: [['bindery'], ['pressroom', 'cinema'], ['depot', 'embankment']],
    passages: ['radioDispatch', 'radioRescue'], ending: 'radioEnd', quick: 'radioQuick',
    chapters: {
      bindery: 'radioBinder', pressroom: 'radioPress', cinema: 'radioCinema',
      depot: 'radioDepot', embankment: 'radioBank',
    },
  },
  {
    id: 'timetable', title: 'scheduleTitle', blurb: 'scheduleStory', turns: 88, target: 68,
    streets: [['cinema'], ['quay', 'depot'], ['tailor', 'bindery'], ['pierpost']],
    passages: ['scheduleHarbour', 'scheduleSearch', 'scheduleFerry'], ending: 'scheduleEnd', quick: 'scheduleQuick',
    chapters: {
      cinema: 'scheduleCinema', quay: 'scheduleQuay', depot: 'scheduleDepot',
      tailor: 'scheduleTailor', bindery: 'scheduleBinder', pierpost: 'schedulePier',
    },
  },
];

function clueCount(block, state) {
  return block.search.stations.filter((_, i) => state.found & (1 << i)).length;
}

// Benefits last for just the next street, and are fully derived from
// the preceding replay. Never write an earned perk into the save file.
export function relayBonus(previous) {
  if (!previous || previous.state.result !== 'home') return null;
  const { block, state } = previous;
  if (block.flood && state.used) return 'relayPump';
  if (block.search && clueCount(block, state) >= 3) return 'relayMap';
  if (block.post && !state.exposure) return 'relayQuiet';
  return null;
}

export function prepareRelay(block, previous) {
  const { elapsed } = block.leg;
  const bonus = relayBonus(previous);
  block.leg.bonus = bonus;
  if (block.post) {
    const lamps = block.post.lamps.map(lamp => {
      const angles = lamp.angles.map((_, i, all) => all[(elapsed + i) % all.length]);
      return { ...lamp, angles, half: lamp.half - (bonus === 'relayMap' ? 6 : 0) };
    });
    block.post = { ...block.post, lamps };
  }
  if (block.search && bonus === 'relayPump') {
    const stations = block.search.stations.map(s => s.window ?
      { ...s, window: [Math.max(0, s.window[0] - 2), s.window[1] + 2] } : s);
    block.search = { ...block.search, stations };
    block.rain = [];
    block.initialEnergy = Math.min(5, block.initialEnergy + 1);
  }
  if (block.flood && bonus === 'relayQuiet') {
    const animals = block.flood.animals.map(a => ({ ...a, shy: false }));
    block.flood = { ...block.flood, animals };
  }
}

export function relaySummary(log) {
  const total = { rescued: 0, clues: 0, letters: 0, sightings: 0, earned: 0, links: 0 };
  for (const { block, state } of log) {
    if (block.flood) total.rescued += block.flood.animals.filter((_, i) => state.found & (1 << i)).length;
    if (block.search) total.clues += clueCount(block, state);
    if (block.post) {
      if (state.result === 'home') total.letters += block.post.letters.length;
      total.sightings += state.exposure;
    }
    if (block.leg.bonus) total.earned++;
    total.links += block.leg.transfer;
  }
  return total;
}
