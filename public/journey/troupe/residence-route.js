import { advance, preview, maxWear } from './circuit.js';
import { connections, lookup, days, opens } from './venues.js';
import { roster, recommend } from './ensemble.js';
import { bills, revueCommand } from './revues.js';
import { people } from './roster.js';
import { standing, stampAction } from './residence-book.js';

// The guide projects a route to one stamp, leaving every choice to
// the player. Fares and venue availability always use the tour reducer.
export function travelLeg(from, target, preference) {
  if (!lookup.has(from) || !lookup.has(target)) return null;
  if (!['time', 'fare'].includes(preference)) return null;
  const open = [{ at: from, time: 0, fare: 0, path: [] }];
  const settled = new Set();
  while (open.length) {
    open.sort((a, b) => a[preference] - b[preference] || a.fare - b.fare || a.time - b.time);
    const current = open.shift();
    if (settled.has(current.at)) continue;
    settled.add(current.at);
    if (current.at === target) return current;
    for (const edge of connections(current.at)) {
      if (settled.has(edge.to)) continue;
      open.push({
        at: edge.to, time: current.time + edge.days, fare: current.fare + edge.cost,
        path: [...current.path, edge.to],
      });
    }
  }
  return null;
}

function staffFor(group, story, call, town) {
  const ids = group.members.map(member => member.id);
  const hires = story.leads.filter(id => !ids.includes(id));
  if (hires.some(id => group.signed.has(id))) return null;
  if (ids.length + hires.length > 4) return null;
  const options = people.filter(person => !group.signed.has(person.id) && !hires.includes(person.id));
  function weight(person) {
    const match = Math.max(...call.slots.map(slot => person.skills[slot]));
    const affinity = ids.includes(person.partner) || hires.includes(person.partner);
    return match + Number(affinity) * 2 + Number(person.home === town);
  }
  while (ids.length + hires.length < call.slots.length) {
    options.sort((a, b) => weight(b) - weight(a));
    if (!options.length) return null;
    hires.push(options.shift().id);
  }
  return hires;
}

export function planStamp(start, story, large = false, preference = 'time') {
  const status = standing(start, story);
  if (status.complete) return { error: 'finished', steps: [] };
  const { stop } = status;
  const call = bills.get(large ? stop.large : stop.small);
  const travel = travelLeg(start.at, stop.town, preference);
  const hires = staffFor(roster(start), story, call, stop.town);
  if (!travel || !hires) return { error: 'cast', steps: [] };
  const steps = [];
  let state = start;
  function result(error) {
    return { steps, state, error, call };
  }
  function add(command) {
    const next = advance(state, command);
    if (!next) return false;
    steps.push(next.log.at(-1));
    state = next;
    return true;
  }
  function prepare(command) {
    while (state.day <= days) {
      const quote = preview(state, command);
      if (!quote.error) return add(command);
      if (quote.error === 'wear') {
        if (!add('mend')) return false;
      } else if (quote.error === 'funds') {
        if (!add(state.wear + 2 > maxWear ? 'mend' : 'street')) return false;
      } else return false;
    }
    return false;
  }
  for (const town of travel.path) if (!prepare('go:' + town)) return result('late');
  for (const id of hires) if (!prepare('crew:join.' + id)) return result('late');
  while (state.day <= days) {
    const here = standing(state, story);
    const completed = here.choices.find(choice => choice.meets && choice.full === large);
    if (completed) {
      if (!add(stampAction(story, completed))) return result('late');
      return result(null);
    }
    const candidates = recommend(state, roster(state), call)
      .filter(row => story.leads.every(id => row.cast.includes(id)));
    if (!candidates.length) {
      if (!roster(state).members.some(member => member.fatigue > 0)) return result('cast');
      if (!add('mend')) return result('late');
      continue;
    }
    const { cast, test } = candidates[0];
    if (test.stars < here.required) {
      const part = test.parts.filter(item => item.base < 5).sort((a, b) => a.base - b.base)[0];
      if (!part) return result('quality');
      if (!prepare('crew:lesson.' + part.id + '.' + part.slot)) return result('quality');
      continue;
    }
    if (!opens(lookup.get(state.at), state.day) || state.wear + (cast.length > 2 ? 3 : 2) > maxWear) {
      if (!add('mend')) return result('late');
      continue;
    }
    const command = revueCommand(call, cast);
    if (preview(state, command).error === 'funds') {
      if (!add('street') && !add('mend')) return result('late');
      continue;
    }
    if (!add(command)) return result('late');
  }
  return result('late');
}

export function traceResidency(state, story, choices, preference) {
  if (!Array.isArray(choices) || choices.length !== story.stops.length ||
      choices.some(value => typeof value !== 'boolean')) return null;
  const first = standing(state, story).index;
  const segments = [];
  let current = state;
  for (let index = first; index < choices.length; index++) {
    const leg = planStamp(current, story, choices[index], preference);
    segments.push(leg);
    if (leg.error) return { segments, error: leg.error, index };
    current = leg.state;
  }
  return { segments, state: current, index: choices.length, error: null };
}
