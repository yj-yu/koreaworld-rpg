import { words } from './words.js';
import { lightAt } from './lamplight.js';

// One extra marker fits the tile alphabet used by the earlier editors.
// The goal tile doubles as the mailbox. It has no visiting neighbour.
export const LETTER = 34;
export const postMark = n => [0, 1, 2, 9, LETTER].includes(n);
export const postDefaults = { night: false, post: true, tower: 0, span: 1, pace: 1, offset: 0 };
export const beamWidths = [24, 42, 60];
const bearings = [
  { x: 0, z: -3.57, aim: 90 },
  { x: 5.05, z: .12, aim: 180 },
  { x: 0, z: 3.81, aim: 270 },
  { x: -5.05, z: .12, aim: 0 },
];
export const postSettings = {
  tower: ['lampNorth', 'lampEast', 'lampSouth', 'lampWest', 'lampNS', 'lampEW', 'lampSN', 'lampWE'],
  span: beamWidths.map(n => n + '°'),
  pace: ['lampSlow', 'lampMedium', 'lampQuick'],
  offset: Array.from({ length: 12 }, (_, i) => String(i + 1)),
};

export function postProblem(plan, counts) {
  for (const [key, values] of Object.entries(postSettings)) {
    if (!Number.isInteger(plan[key]) || plan[key] < 0 || plan[key] >= values.length) return 'badBlueprint';
  }
  if (counts[1] !== 1 || counts[2] !== 1) return 'postEndpoints';
  if (counts[LETTER] < 1 || counts[LETTER] > 3) return 'needLetters';
  return null;
}

// Keep the second lamp a quarter of a swing ahead of the first one.
// Opposite phases are exact reflections, including at the end stops.
const swing = [-60, -40, -20, 0, 20, 40, 60, 40, 20, 0, -20, -40];
export function mirrorLights(plan, horizontal) {
  const side = plan.tower % 4;
  const flip = horizontal ? [0, 3, 2, 1] : [2, 1, 0, 3];
  plan.tower = flip[side] + (plan.tower >= 4 ? 4 : 0);
  plan.offset = (plan.offset + 6) % swing.length;
}

export function routeLights(plan) {
  const count = plan.tower >= 4 ? 2 : 1;
  return Array.from({ length: count }, (_, i) => {
    const { x, z, aim } = bearings[(plan.tower + i * 2) % 4];
    const angles = swing.map((_, t) => aim + swing[(plan.offset + i * 3 + t * (plan.pace + 1)) % swing.length]);
    return { x, z, y: 1.48, angles, half: beamWidths[plan.span] / 2, range: 9.6 };
  });
}

export function postCourse(plan, pads) {
  const mail = pads.filter(p => plan.cells[p.cell][1] === LETTER);
  const letters = mail.map((p, i) => ({ at: p.id, text: words['workshopNote' + i] }));
  return { letters, lamps: routeLights(plan), limit: 2 };
}

// Track exposure at the destination of each actual action. A protected
// turn on a lit tile is useful to a designer even if no alarm was raised.
export function deliveryReport(block, played) {
  const route = played.events.map(({ key, next }) => ({
    turn: next.turn, cell: block.byId.get(next.at).cell, key, energy: next.energy,
    light: lightAt(block, next.at, next.turn), exposure: next.exposure,
  }));
  return {
    route,
    hidden: route.filter(s => s.key === 'duckLow').length,
    sightings: played.state.exposure,
    spare: block.turns - played.state.turn,
  };
}
