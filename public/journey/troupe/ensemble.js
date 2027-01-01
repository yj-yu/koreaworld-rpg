import { people, workers, specialty, mutual } from './roster.js';
import { lookup, weather } from './venues.js';

export const maxFatigue = 5;
export const maxTeam = 4;
export const contractPrice = 8;
export const sessionPrice = 4;
export const maxRank = 5;

function sign(person) {
  return {
    id: person.id, skills: [...person.skills], fatigue: 0, shows: 0,
    lessons: 0, memory: null, applause: 0,
  };
}

function afterShift(member, event) {
  const copy = { ...member, skills: member.skills.slice() };
  if (event?.kind === 'lesson' && event.id === member.id) {
    copy.skills[event.skill]++;
    copy.fatigue++;
    copy.lessons++;
  } else if (event?.kind === 'revue' && event.cast.includes(member.id)) {
    const position = event.cast.indexOf(member.id);
    copy.fatigue += event.costs[position];
    copy.shows++;
    copy.applause += event.stars;
  } else if (event?.kind === 'talk' && event.id === member.id) {
    copy.memory = event.choice;
    copy.fatigue = Math.max(0, copy.fatigue - 2);
  }
  return copy;
}

// Derive the troupe from the existing, append-only itinerary. Older
// tickets have no staff events. Rest and travel then have no new effects.
export function roster(state) {
  let members = [];
  const scores = new Map();
  const history = [];
  for (const row of state.log) {
    const event = row.crew;
    if (event?.kind === 'join') members.push(sign(workers.get(event.id)));
    if (event?.kind === 'release') members = members.filter(m => m.id !== event.id);
    if (event?.kind === 'revue') {
      history.push({ ...event, day: row.day, at: row.from });
      if (!scores.has(event.id) || scores.get(event.id) < event.stars) scores.set(event.id, event.stars);
    }
    members = members.map(member => {
      const next = afterShift(member, event);
      if (row.action === 'mend') next.fatigue = Math.max(0, next.fatigue - 3);
      else if (row.to && row.days > 1) next.fatigue = Math.max(0, next.fatigue - 1);
      return next;
    });
  }
  const signed = new Set(state.log.filter(r => r.crew?.kind === 'join').map(r => r.crew.id));
  const memories = state.log.filter(r => r.crew?.kind === 'talk').map(r => r.crew);
  return { members, signed, scores, history, memories };
}

export function recruitCost(state, person) {
  return person.home === state.at ? 3 : contractPrice;
}

export function storyUnlocked(member) {
  return member && member.memory === null && member.shows >= 1 && member.lessons >= 1;
}

export function practice(state, token) {
  if (typeof token !== 'string') return { error: 'unknown' };
  const [kind, id, arg, extra] = token.split('.');
  const person = workers.get(id);
  if (!person || extra !== undefined) return { error: 'unknown' };
  const group = roster(state);
  const member = group.members.find(row => row.id === id);
  const crew = { kind, id };
  if (kind === 'join' && arg === undefined) {
    if (group.signed.has(id)) return { error: 'signed' };
    if (group.members.length >= maxTeam) return { error: 'fullTeam' };
    return { crew, income: -recruitCost(state, person) };
  }
  if (!member) return { error: 'absent' };
  if (kind === 'release' && arg === undefined) return { crew };
  if (kind === 'lesson' && /^[0-3]$/.test(arg)) {
    const skill = Number(arg);
    if (member.fatigue >= maxFatigue) return { error: 'tired' };
    if (member.skills[skill] >= maxRank) return { error: 'master' };
    const local = person.home === state.at;
    return { crew: { ...crew, skill }, income: local ? -2 : -sessionPrice };
  }
  if (kind === 'talk' && /^[01]$/.test(arg)) {
    if (!storyUnlocked(member)) return { error: 'quiet' };
    return { crew: { ...crew, choice: Number(arg) }, fame: 1 };
  }
  return { error: 'unknown' };
}

export function casting(members, size) {
  if (!Number.isInteger(size) || size < 1 || size > members.length) return [];
  const result = [];
  function assign(used) {
    if (used.length === size) {
      result.push(used);
      return;
    }
    for (const member of members) {
      if (!used.includes(member.id)) assign([...used, member.id]);
    }
  }
  assign([]);
  return result;
}

export function contribution(member, slot, local) {
  const person = workers.get(member.id);
  const base = member.skills[slot];
  const memory = member.memory === null ? 0 :
    member.memory === 0 ? Number(specialty(person) === slot) * 2 : Number(specialty(person) !== slot) * 2;
  const home = Number(person.home === local);
  const confidence = Number(member.shows >= 2);
  const tired = member.fatigue >= 4 ? 2 : member.fatigue >= 3 ? 1 : 0;
  const rating = Math.max(0, base + memory + home + confidence - tired);
  const cost = base >= 3 ? 1 : 2;
  return { id: member.id, slot, base, memory, home, confidence, tired, rating, cost };
}

export function audition(state, group, call, cast) {
  if (!Array.isArray(cast) || cast.length !== call.slots.length ||
      new Set(cast).size !== cast.length) return { error: 'duplicate' };
  const assigned = cast.map(id => group.members.find(row => row.id === id));
  if (assigned.some(member => !member)) return { error: 'absent' };
  const parts = assigned.map((member, i) => contribution(member, call.slots[i], state.at));
  if (parts.some((part, i) => part.cost + assigned[i].fatigue > maxFatigue)) return { parts, error: 'tired' };
  const harmony = assigned.filter(member => cast.includes(workers.get(member.id).partner)).length;
  const local = Number(call.towns.includes(state.at)) * 2;
  const setting = lookup.get(state.at);
  const forecast = weather(setting, state.month, state.day);
  const weatherBonus = Number(forecast === call.sky);
  const skill = parts.reduce((sum, part) => sum + part.rating, 0);
  const rating = harmony + local + weatherBonus + skill;
  const stars = rating >= call.target + 3 ? 3 : rating >= call.target ? 2 : 1;
  const repeats = group.history.filter(show => show.id === call.id && show.at === state.at).length;
  const guests = Math.min(setting.seats, Math.max(2,
    6 + rating * 2 + stars * 2 - 9 * repeats + Math.min(state.fame, 6)));
  const wages = 3 + 3 * parts.length;
  return {
    parts, harmony, local, weatherBonus, skill, rating, wages, repeats,
    stars, guests, income: guests - wages,
  };
}

export function recommend(state, group, call) {
  const possible = [];
  for (const cast of casting(group.members, call.slots.length)) {
    const test = audition(state, group, call, cast);
    if (test.error) continue;
    possible.push({
      cast, test, cost: test.parts.reduce((sum, part) => sum + part.cost, 0),
    });
  }
  return possible.sort((a, b) => b.test.rating - a.test.rating || a.cost - b.cost);
}

export function partners(group) {
  const result = [];
  for (let i = 0; i < people.length; i++) {
    if (!group.members.some(member => member.id === people[i].id)) continue;
    for (const other of people.slice(i + 1)) {
      if (mutual(people[i], other) && group.members.some(member => member.id === other.id)) {
        result.push([people[i], other]);
      }
    }
  }
  return result;
}
