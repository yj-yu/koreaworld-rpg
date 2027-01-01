import { deliveries } from './post-streets.js';
import { blocks } from './blocks.js';
import { floods } from './flood-streets.js';
import { searches } from './search-streets.js';
import { sequence, firstDifference } from './footprints.js';
import { readPlan } from './plan-code.js';

// PAW1 holds exactly one playable walk. The sender cannot set any of the
// results. We reconstruct them with the same rules that power the street.
// The final two digits catch typing mistakes, not a claim of authorship.
const streets = [...blocks, ...floods, ...searches, ...deliveries];
const modes = ['raceTurns', 'raceEffort', 'raceJumps'];
export const objectives = Object.freeze(modes);
const special = ['watch', 'rest', 'call', 'blink', 'eat', 'beckon',
  'signal', 'drainWater', 'boardBoat', 'investigate', 'reunite', 'takeMail', 'postMail', 'duckLow'];
const digit = n => n.toString(36).toUpperCase();
const MAX_CODE = 110;

function check(text) {
  let sum = 1;
  for (let i = 0; i < text.length; i++) sum = (sum * 37 + text.charCodeAt(i)) % 1296;
  return digit(sum).padStart(2, '0');
}

// Authored streets keep their IDs. A workshop cell keeps its grid index,
// even if another square is removed or the renderer changes draw order.
function alphabet(block) {
  const table = new Map(special.map((action, n) => [digit(20 + n), action]));
  for (const [i, pad] of block.pads.entries()) {
    const n = block.custom ? pad.cell : i;
    if (!Number.isInteger(n) || n < 0 || n >= 20) return null;
    table.set(digit(n), pad.id);
  }
  return table;
}

function sourceFor(block, layout) {
  if (block.leg) return null;
  if (!block.custom) return streets.find(b => b.id === block.id) ?? null;
  return readPlan(layout).block ?? null;
}

export function postcard(block, keys, goal, layout) {
  const index = modes.indexOf(goal);
  if (index < 0 || !Array.isArray(keys)) return null;
  const street = sourceFor(block, layout);
  if (!street || sequence(street, keys)?.at(-1).state.result !== 'home') return null;
  const alphabetMap = alphabet(street);
  if (!alphabetMap) return null;
  const lookup = new Map([...alphabetMap].map(([k, v]) => [v, k]));
  const route = keys.map(key => lookup.get(key)).join('');
  if (route.length !== keys.length) return null;
  const source = street.custom ? layout.trim().toUpperCase() : street.id.toUpperCase();
  const text = ['PAW1', index, source, route].join('.');
  return text + '.' + check(text);
}

export function openPostcard(value) {
  if (typeof value !== 'string' || value.length > MAX_CODE || !/^[A-Za-z0-9.\s-]+$/.test(value)) return null;
  const code = value.trim().toUpperCase();
  const match = /^PAW1\.([012])\.([A-Z0-9-]{1,52})\.([0-9A-X]{1,32})\.([A-Z0-9]{2})$/.exec(code);
  if (!match || check(code.slice(0, -3)) !== match[4]) return null;
  const [, index, source, route] = match;
  const layout = source.startsWith('CAT') ? source : null;
  const block = layout ? readPlan(layout).block : streets.find(b => b.id.toUpperCase() === source);
  if (!block || route.length > block.turns) return null;
  const alphabetMap = alphabet(block);
  if (!alphabetMap) return null;
  const keys = [...route].map(k => alphabetMap.get(k));
  if (keys.includes(undefined)) return null;
  const steps = sequence(block, keys);
  if (steps?.at(-1).state.result !== 'home') return null;
  return { code, layout, block, keys, steps, goal: modes[Number(index)] };
}

export function facts(step) {
  return {
    raceTurns: step.state.turn,
    raceEffort: step.spent,
    raceJumps: step.jumps,
    recovered: step.gained,
    distance: step.travelled,
    waits: step.waits,
  };
}

export function compareWalks(challenge, keys) {
  const steps = sequence(challenge.block, keys);
  if (!steps) return null;
  const me = facts(steps.at(-1)), them = facts(challenge.steps.at(-1));
  const delta = me[challenge.goal] - them[challenge.goal];
  const complete = steps.at(-1).state.result === 'home';
  // A tie stays a tie. Do not introduce a second objective implicitly.
  const outcome = complete ? (delta < 0 ? 'raceWin' : delta > 0 ? 'raceBehind' : 'raceTie') : null;
  return { me, them, complete, delta, outcome, fork: firstDifference(keys, challenge.keys) };
}

// A shared position need not be the same game state. Group overlaps
// only when the cat, passengers and all other state actually agree.
function phase(a, b) {
  if (!a || !b) return 'raceFinished';
  if (a.at !== b.at) return 'raceApart';
  if (a.kitten !== b.kitten || a.found !== b.found || a.trust !== b.trust ||
      a.used !== b.used || a.pump !== b.pump || a.result !== b.result) return 'raceProgress';
  if (a.energy !== b.energy) return 'raceEnergy';
  return 'raceTogether';
}

export function comparisonFrames(block, a, b) {
  const one = sequence(block, a), two = sequence(block, b);
  if (!one || !two) return null;
  const frames = [], groups = [];
  for (let i = 0; i < Math.max(one.length, two.length); i++) {
    const kind = phase(one[i]?.state, two[i]?.state);
    const left = one[Math.min(i, one.length - 1)];
    const right = two[Math.min(i, two.length - 1)];
    frames.push({ turn: i, kind, left, right, leftDone: !one[i], rightDone: !two[i] });
    if (groups.at(-1)?.kind === kind) groups.at(-1).end = i;
    else groups.push({ kind, start: i, end: i });
  }
  return { frames, groups, fork: firstDifference(a, b) };
}
