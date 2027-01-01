import { seasons, residencies } from './residencies.js';
import { roster } from './ensemble.js';
import { bills } from './revues.js';

export function standing(state, story) {
  const entries = [];
  let start = 0;
  for (const [i, row] of state.log.entries()) {
    if (row.stamp?.id !== story.id) continue;
    entries.push(row.stamp);
    start = i + 1;
  }
  const index = entries.length;
  const stop = story.stops[index];
  const previous = entries.at(-1);
  const large = entries.filter(row => row.large).length;
  const acclaim = entries.reduce((sum, row) => sum + row.merit, 0);
  const complete = index === story.stops.length;
  const ending = complete ? (acclaim >= 10 ? 2 : acclaim >= 9 ? 1 : 0) : null;
  const inTown = state.at === stop?.town;
  const group = roster(state);
  const missing = story.leads.filter(id => !group.members.some(member => member.id === id));
  const released = missing.some(id => group.signed.has(id));
  const required = previous?.large ? 2 : 1;
  const choices = [];
  if (!complete) {
    for (let i = start; i < state.log.length; i++) {
      const row = state.log[i];
      const cast = row.crew?.cast;
      if (row.from !== stop.town || !cast || !story.leads.every(id => cast.includes(id))) continue;
      const full = row.crew.id === stop.large;
      if (!full && row.crew.id !== stop.small) continue;
      const stars = row.crew.stars;
      const bonus = Number(full) + Number(!!row.crew.concert?.perfect);
      choices.push({
        logIndex: i, day: row.day, full, stars, meets: stars >= required,
        merit: stars + bonus, call: bills.get(row.crew.id),
      });
    }
  }
  return {
    index, entries, stop, previous, large, acclaim, complete, ending,
    inTown, missing, released, required, choices,
  };
}

export function stampAction(story, choice) {
  return 'stamp:' + story.id + '.' + choice.logIndex;
}

export function collectStamp(state, text) {
  if (typeof text !== 'string') return { error: 'unknown' };
  const [id, logIndex, extra] = text.split('.');
  const story = seasons.get(id);
  if (!story || extra !== undefined) return { error: 'unknown' };
  const status = standing(state, story);
  if (status.complete || !status.inTown) return { error: 'wrongTown' };
  if (status.missing.length) return { error: 'absent' };
  const show = status.choices.find(row => String(row.logIndex) === logIndex);
  if (!show?.meets) return { error: 'unfinished' };
  const stamp = {
    id, index: status.index, large: show.full, merit: show.merit,
    logIndex: show.logIndex, stars: show.stars,
  };
  // A small gallery sends a repair crew. A full house pays travel
  // costs but raises the star requirement at the next destination.
  const last = status.index === story.stops.length - 1;
  return {
    stamp, income: (show.full ? 18 : 8) + (last ? 12 : 0),
    wear: show.full ? 0 : -Math.min(3, state.wear),
    fame: last ? show.merit : 1,
  };
}

export function residencyBadges(state) {
  const stamps = state.log.filter(row => row.stamp).map(row => row.stamp);
  return [
    { title: ['세 도시 동행', 'Three-city journey'], value: stamps.filter(row => row.index === 2).length, target: 1 },
    { title: ['큰 무대 초청', 'Large productions'], value: stamps.filter(row => row.large).length, target: 2 },
  ];
}

export function souvenir(state, story) {
  const status = standing(state, story);
  if (!status.complete) return null;
  return {
    id: story.id, date: state.month, origin: state.origin,
    score: status.acclaim, ending: status.ending,
    stops: status.entries.map(entry => {
      const row = state.log[entry.logIndex];
      return {
        at: row.from, day: row.day, call: row.crew.id,
        stars: entry.stars, cast: row.crew.cast.slice(), guests: row.guests,
        large: entry.large, perfect: row.crew.concert?.perfect || 0,
      };
    }),
  };
}

export function souvenirs(state) {
  return residencies.map(story => souvenir(state, story)).filter(Boolean);
}
