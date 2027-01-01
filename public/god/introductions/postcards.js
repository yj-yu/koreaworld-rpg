import { forecast } from './contingency.js';
import { bulletins } from './bulletins.js';
import { network, requests } from './neighbours.js';
import { replay, status } from './encounter.js';
import { duets } from './duets.js';
import { assess } from './rendezvous.js';
import { crew, shows } from './crews.js';
import { inspect } from './allocation.js';

// The version identifies the cast, timetables and introduction order.
// Store decisions only. Every time, fare and success flag is recomputed.
const alphabet = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
const categories = ['solo', 'pair', 'crew', 'alerts'];
const version = 'SI1-';
const objectives = ['time', 'walk', 'passes', 'gap', 'reserve', 'maxWalk', 'maxPasses'];
const char = n => alphabet[n];
const value = c => alphabet.indexOf(c);

export const contests = {
  solo: requests,
  pair: duets,
  crew: shows,
  alerts: bulletins,
};

export function criteria(mode) {
  if (mode === 'alerts') return objectives.slice(4);
  return objectives.slice(0, mode === 'pair' ? 4 : 3);
}

// Two check digits catch common transcription errors. These are public
// challenges, with no identity, currency, account or server-side rewards.
function seal(body) {
  let a = 0, b = 0;
  for (const letter of body) {
    a = (a + value(letter)) % alphabet.length;
    b = (b + a) % alphabet.length;
  }
  return version + body + char(a) + char(b);
}

function pack(state) {
  return state.path.map(l => {
    const edge = network[l.from].findIndex(c => c.id === l.to);
    return char(edge * 6 + l.talk * 2 + Number(l.ride));
  }).join('');
}

function unpack(payload) {
  let at = 0;
  const path = [];
  for (const letter of payload) {
    const n = value(letter);
    const edge = network[at]?.[Math.floor(n / 6)];
    if (!edge) return null;
    path.push([edge.id, Math.floor((n % 6) / 2), n % 2].join('.'));
    at = edge.id;
  }
  return path;
}

function traveller(state) {
  return state.path.map(l => ({
    who: l.to, depart: l.leave, arrive: l.time, finish: l.time, ride: l.ride, talk: l.talk,
    metres: l.metres, wait: l.wait, errand: l.errand,
  }));
}

function volunteer(route) {
  return route.visits.map((v, i) => ({
    who: v.id, depart: i ? route.visits[i - 1].end : route.start,
    arrive: v.arrival, finish: v.end, ride: v.ride, talk: null,
    metres: v.metres, wait: v.start - v.arrival, errand: false,
  }));
}

function validHeader(mode, index, goal) {
  return categories.includes(mode) && Number.isInteger(index) && index >= 0 &&
    index < contests[mode].length && criteria(mode).includes(goal);
}

export function advantage(metric, difference) {
  return metric === 'reserve' ? difference : -difference;
}

export function postcard(mode, index, choices, goal = criteria(mode)[0]) {
  if (!validHeader(mode, index, goal) || !Array.isArray(choices)) return null;
  const stage = contests[mode][index];
  const header = char(categories.indexOf(mode)) + char(index) + char(objectives.indexOf(goal));
  let payload, rows, metrics;
  if (mode === 'alerts') {
    if (choices.length !== 2) return null;
    const result = forecast(stage).inspect(choices[0], choices[1]);
    if (result?.margin == null) return null;
    const states = result.branches.map(b => b.state);
    // The checkpoint is encoded once. Both tails are interpreted from
    // the same neighbour with the exact same remaining ticket balance.
    payload = pack(result.start) + states.map(s => pack(s).slice(stage.fork)).join('');
    rows = states.map(traveller);
    metrics = {
      reserve: result.margin,
      maxWalk: Math.max(...states.map(s => s.walk)),
      maxPasses: Math.max(...states.map(s => stage.passes - s.passes)),
    };
  } else if (mode === 'crew') {
    const shift = crew(stage);
    const result = inspect(shift, choices);
    if (!result?.ok) return null;
    payload = choices.map(char).join('');
    rows = shift.jobs.map((job, i) => volunteer(job.menu[choices[i]]));
    metrics = { time: result.finish, walk: result.metres, passes: result.tickets };
  } else if (mode === 'solo') {
    const state = replay(stage, choices);
    if (!state || status(stage, state) !== 'done') return null;
    payload = pack(state);
    rows = [traveller(state)];
    metrics = { time: state.time, walk: state.walk, passes: stage.passes - state.passes };
  } else {
    const result = assess(stage, choices);
    if (!result?.ok) return null;
    payload = result.states.map(pack).join('');
    rows = result.states.map(traveller);
    metrics = {
      time: result.time, gap: result.gap, passes: result.passes,
      walk: result.states.reduce((sum, state) => sum + state.walk, 0),
    };
  }
  const code = seal(header + payload);
  return { mode, index, goal, rows, metrics, code };
}

export function readCard(input) {
  if (typeof input !== 'string' || input.length > 48) return null;
  const trimmed = input.trim();
  if (!/^[a-zA-Z0-9-]+$/.test(trimmed)) return null;
  const code = trimmed.toUpperCase();
  if (!code.startsWith(version) || code.length > 21) return null;
  const body = code.slice(version.length, -2);
  if (body.length < 5 || [...body].some(c => value(c) < 0) || code !== seal(body)) return null;
  const mode = categories[value(body[0])];
  const index = value(body[1]);
  const goal = objectives[value(body[2])];
  if (!validHeader(mode, index, goal)) return null;
  const payload = body.slice(3);
  let choices;
  if (mode === 'alerts') {
    const { fork } = bulletins[index];
    const shared = payload.slice(0, fork);
    const length = (payload.length - fork) / 2;
    if (!Number.isInteger(length) || length < 1 || length + fork > 6) return null;
    const tails = [payload.slice(fork, fork + length), payload.slice(fork + length)];
    choices = [unpack(shared), tails.map(t => unpack(shared + t)?.slice(fork))];
  } else if (mode === 'solo') choices = unpack(payload);
  else if (mode === 'crew') choices = [...payload].map(value);
  else {
    if (payload.length % 2) return null;
    const mid = payload.length / 2;
    choices = [unpack(payload.slice(0, mid)), unpack(payload.slice(mid))];
  }
  const result = postcard(mode, index, choices, goal);
  return result?.code === code ? result : null;
}

// Let the sender choose a different objective without altering the run.
export function retarget(code, goal) {
  const card = readCard(code);
  if (!card || !criteria(card.mode).includes(goal)) return null;
  const body = card.code.slice(version.length, -2);
  return readCard(seal(body.slice(0, 2) + char(objectives.indexOf(goal)) + body.slice(3)));
}

export function compareCards(local, opponent) {
  if (!local || !opponent || local.mode !== opponent.mode || local.index !== opponent.index) return null;
  const differences = {};
  for (const metric of criteria(local.mode)) {
    differences[metric] = local.metrics[metric] - opponent.metrics[metric];
  }
  const rows = local.rows.map((steps, i) => {
    const other = opponent.rows[i];
    const legs = steps.map((step, j) => {
      const before = other[j];
      const changes = [];
      if (step.who !== before.who) changes.push('contact');
      if (step.ride !== before.ride) changes.push('travel');
      if (step.talk !== before.talk) changes.push('talk');
      if (step.wait !== before.wait) changes.push('wait');
      return { changes, delta: step.finish - before.finish, step, before };
    });
    const fork = legs.findIndex(leg => leg.changes.length);
    return { fork, legs };
  });
  const delta = differences[opponent.goal];
  return { differences, rows, result: delta === 0 ? 'tie' : advantage(opponent.goal, delta) > 0 ? 'win' : 'loss' };
}
