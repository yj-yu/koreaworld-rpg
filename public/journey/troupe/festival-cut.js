import { ticket, resumeTour } from './circuit.js';
import { lookup, weather } from './venues.js';
import { festivalById } from './festival-stories.js';

export function rushes(state) {
  const seen = new Set([state.origin]);
  return state.log.map((row, index) => {
    const tags = new Set();
    const sky = weather(lookup.get(row.from), state.month, row.day);
    if (sky === 'rain' || sky === 'frost' || sky === 'wind') tags.add('weather');
    if (row.to) {
      tags.add('journey');
      tags.add(row.mode);
      if (seen.has(row.to)) tags.add('welcome');
      seen.add(row.to);
    }
    if (row.guests >= 20) tags.add('crowd');
    if (row.guests > 0 && row.guests <= 12) tags.add('intimate');
    if (row.fame > 0) tags.add('applause');
    if (row.income >= 10) tags.add('profit');
    if (row.action === 'street') tags.add('street');
    if (row.action === 'mend') tags.add('quiet');
    if (row.item) tags.add('trade');
    if (row.letter) tags.add('letter');
    if (row.crew) tags.add('team');
    if (row.crew?.cast) tags.add('cast');
    if (row.show) tags.add('stage');
    if (row.show || row.gallery || row.textile || row.crew?.cast) tags.add('work');
    if (row.gallery) tags.add('display');
    if (row.gallery || row.textile) tags.add('makers');
    if (row.textile) {
      tags.add('cloth');
      if (row.textile.slip) tags.add('flags');
      if (row.textile.weave) tags.add('woven');
      if (row.textile.quilt) tags.add('curtain');
      if (row.textile.both) tags.add('full');
    }
    return { row, index, sky, tags, town: row.to || row.from };
  });
}

export function critique(call, clips, chosen) {
  if (!Array.isArray(chosen) || chosen.length > call.parts.length) return { error: 'length' };
  const rows = [], places = new Set();
  let previous = -1, guests = 0, award = false;
  for (const [i, id] of chosen.entries()) {
    if (!Number.isInteger(id) || !clips[id]) return { error: 'missing', i };
    if (id <= previous) return { error: 'sequence', i };
    const clip = clips[id];
    if (!clip.tags.has(call.parts[i])) return { error: 'part', i };
    if (call.id === 'return' && clip.tags.has('welcome') && clip.town !== rows[0].town) return { error: 'home', i };
    if (call.id === 'return' && i === call.parts.length - 1 && clip.town !== rows[0].town) return { error: 'home', i };
    if (call.id === 'mail' && i === call.parts.length - 1 && clip.row.letter.id !== rows[0].row.letter.id) return { error: 'letter', i };
    places.add(clip.town);
    guests += clip.row.guests;
    award ||= clip.tags.has(call.bonus);
    previous = id;
    rows.push(clip);
  }
  const span = rows.length ? rows.at(-1).row.day + rows.at(-1).row.days - rows[0].row.day : 0;
  const missing = Math.max(0, call.cities - places.size);
  const full = rows.length === call.parts.length;
  const complete = full && !missing;
  const compact = span <= call.span;
  const stars = complete ? 1 + Number(compact) + Number(award) : 0;
  return { rows, places, guests, span, missing, full, complete, award, compact, stars, previous };
}

export function nextShots(call, clips, chosen) {
  const report = critique(call, clips, chosen);
  if (report.error || report.full) return [];
  const part = call.parts[chosen.length];
  return clips.filter(clip => clip.index > report.previous && clip.tags.has(part) &&
    !critique(call, clips, chosen.concat(clip.index)).error);
}

export function stronger(candidate, prior) {
  if (!prior) return true;
  if (candidate.stars !== prior.stars) return candidate.stars > prior.stars;
  if (candidate.guests !== prior.guests) return candidate.guests > prior.guests;
  if (candidate.span !== prior.span) return candidate.span < prior.span;
  return candidate.rows[0].row.day < prior.rows[0].row.day;
}

// Enumerate cuts in timeline order, keeping the current prefix on
// request. A partial scan has no authority to reject an edit.
export function cuttingGuide(call, clips, pinned = [], budget = 2600) {
  if (!Number.isInteger(budget) || budget < 1 || critique(call, clips, pinned).error) return null;
  let best = null, found = 0, checked = 0, longest = pinned;
  const stack = [pinned];
  while (stack.length && checked < budget) {
    const chosen = stack.pop();
    checked++;
    const review = critique(call, clips, chosen);
    if (review.complete) {
      found++;
      if (stronger(review, best)) best = review;
      continue;
    }
    if (review.full) continue;
    if (chosen.length > longest.length) longest = chosen;
    const left = call.parts.length - chosen.length;
    if (review.missing > left) continue;
    const options = nextShots(call, clips, chosen);
    for (let i = options.length - 1; i >= 0; i--) stack.push(chosen.concat(options[i].index));
  }
  return { best, found, checked, longest, limited: stack.length > 0 };
}

// Only save the portion of the tour up to the last chosen day.
// The selected events still replay in full, including inventory,
// movement, membership, costumes and the time it took to earn them.
export function festivalTicket(state, id, chosen) {
  const call = festivalById.get(id);
  if (!call || !critique(call, rushes(state), chosen).complete) return null;
  const prefix = ticket({ ...state, log: state.log.slice(0, chosen.at(-1) + 1) });
  const slots = chosen.map(n => n.toString(36)).join('');
  return 'STP1:' + id + ':' + slots + ':' + prefix;
}

export function openFestival(text) {
  if (typeof text !== 'string' || text.length > 38100) return null;
  const match = /^STP1:([a-z]{1,14}):([0-9a-n]{3,6}):/.exec(text);
  if (!match) return null;
  const call = festivalById.get(match[1]);
  if (!call) return null;
  const chosen = [...match[2]].map(c => parseInt(c, 36));
  const state = resumeTour(text.slice(match[0].length));
  if (!state || festivalTicket(state, call.id, chosen) !== text) return null;
  const clips = rushes(state);
  return { state, clips, call, chosen, review: critique(call, clips, chosen) };
}
