// During a conducted show the player assigns a lead and an optional
// assistant to each cue. Energy belongs to the current performance.
// Tour fatigue applies once when the curtain falls.
import { contribution } from './ensemble.js';
import { workers, mutual } from './roster.js';
import { lookup, weather } from './venues.js';

export const techniques = [
  { id: 'steady', title: ['정석', 'Steady'], cost: 1, power: 0,
    note: ['기력 1을 씁니다.', 'Spend one energy.'] },
  { id: 'push', title: ['강조', 'Accent'], cost: 2, power: 2,
    note: ['기력 2를 쓰고 힘을 2 더합니다. 다음 장면에는 주역을 바꿔야 합니다.',
      'Spend two energy for two more power. Change leads for the next cue.'] },
  { id: 'hush', title: ['여백', 'Pause'], cost: 0, power: -2,
    note: ['힘이 2 줄지만 주역도 기력을 1 회복합니다.', 'Lose two power. The lead recovers one energy.'] },
];

export const incidents = [
  { id: 'echo', title: ['메아리', 'Echo'],
    note: ['직전 주역이 다시 나서면 힘이 2 늘어납니다.', 'Repeat the lead to gain two power.'] },
  { id: 'draft', title: ['옆바람', 'Crosswind'],
    note: ['보조가 없으면 힘이 2 줄어듭니다.', 'Lose two power without an assistant.'] },
  { id: 'quiet', title: ['숨죽인 객석', 'Silence'],
    note: ['여백이 힘을 4 더합니다. 강조는 힘을 2 잃습니다.', 'Pause gains four power. Accent loses two.'] },
  { id: 'switch', title: ['무대 전환', 'Scene change'],
    note: ['직전 주역이 쉬면 힘이 2 늘어납니다.', 'Gain two power if the previous lead rests.'] },
  { id: 'rush', title: ['빠른 손', 'Quick hands'],
    note: ['강조가 힘을 2 더합니다.', 'Accent gains two power.'] },
  { id: 'pair', title: ['맞잡은 손', 'Joined hands'],
    note: ['보조와 짝꿍이면 힘이 3 늘어납니다.', 'Gain three power with a partner.'] },
  { id: 'solo', title: ['홀로 선 배우', 'Solo'],
    note: ['보조 없이 나서면 힘이 2 늘어납니다.', 'Gain two power with no assistant.'] },
  { id: 'open', title: ['열린 무대', 'Open stage'],
    note: ['역량과 연출만으로 결정됩니다.', 'Only skills and technique count.'] },
];

export function conductor(state, members, call, cast, script) {
  if (!Array.isArray(cast) || cast.length !== call.slots.length || new Set(cast).size !== cast.length) return null;
  const company = cast.map(id => members.find(member => member.id === id));
  if (company.some(member => !member)) return null;
  const castList = company.map((member, i) => ({
    id: member.id,
    assigned: call.slots[i],
    stamina: 4 - Number(member.fatigue >= 3),
    strength: member.skills.map((_, slot) => contribution(member, slot, state.at).rating),
  }));
  const venue = lookup.get(state.at);
  const sky = weather(venue, state.month, state.day);
  const notes = script.map(row => ({
    ...row, event: incidents.find(item => item.id === row.event),
    threshold: row.threshold + Number(row.sky === sky && venue.kind !== 'hall'),
  }));
  if (notes.some(note => !note.event)) return null;
  return { castList, call, notes, sky };
}

export function downbeat(show) {
  return {
    energy: show.castList.map(person => person.stamina),
    points: 0, chain: 0, history: [], previous: -1, barred: -1,
    hits: 0, perfect: 0, cheers: 0,
  };
}

function incidentBonus(id, session, lead, helper, style, partners) {
  switch (id) {
    case 'echo': return lead === session.previous ? 2 : 0;
    case 'draft': return helper < 0 ? -2 : 0;
    case 'quiet': return style === 2 ? 4 : style === 1 ? -2 : 0;
    case 'switch': return session.previous >= 0 && ![lead, helper].includes(session.previous) ? 2 : 0;
    case 'rush': return style === 1 ? 2 : 0;
    case 'pair': return partners ? 3 : 0;
    case 'solo': return helper < 0 ? 2 : 0;
    default: return 0;
  }
}

export function beatPreview(show, session, move) {
  const note = show.notes[session.history.length];
  if (!note || !move) return { error: 'finished' };
  const { castList } = show;
  const { lead, helper, style } = move;
  if (!Number.isInteger(lead) || !castList[lead] || !Number.isInteger(helper) ||
      helper < -1 || helper >= castList.length || lead === helper ||
      !Number.isInteger(style) || !techniques[style]) return { error: 'invalid' };
  if (session.barred === lead) return { error: 'barred' };
  const method = techniques[style];
  if (session.energy[lead] < method.cost || (helper !== -1 && session.energy[helper] < 1)) return { error: 'spent' };
  const principal = castList[lead];
  const assistant = castList[helper];
  const partners = mutual(workers.get(principal.id), workers.get(assistant?.id));
  const primary = principal.strength[note.trade];
  const role = Number(principal.assigned === note.trade);
  const secondary = assistant ? Math.ceil(assistant.strength[note.support] / 2) : 0;
  const rapport = partners ? 1 : 0;
  const surprise = incidentBonus(note.event.id, session, lead, helper, style, partners);
  const power = primary + role + secondary + rapport + method.power + surprise;
  const difference = power - note.threshold;
  const hit = difference >= 0;
  const perfect = difference === 0;
  const chain = hit ? session.chain + 1 : 0;
  // Precision beats brute force. Every third success keeps one
  // audience cheer for the next scene.
  const cheer = session.cheers > 0 && difference === -1;
  const nextChain = cheer ? session.chain + 1 : chain;
  const bonus = nextChain && nextChain % 3 === 0 ? 1 : 0;
  const value = perfect ? 5 : hit ? 3 : cheer ? 2 : 0;
  const points = value + Math.min(2, Math.max(0, nextChain - 1));
  const energy = session.energy.map((remaining, i) => {
    if (i === helper) return remaining - 1;
    if (i === lead && style !== 2) return remaining - method.cost;
    return Math.min(castList[i].stamina, remaining + 1);
  });
  return {
    primary, role, secondary, rapport, surprise, technique: method.power, power, difference,
    hit: hit || cheer, perfect, points, energy, chain: nextChain, cheer,
    cheers: session.cheers - Number(cheer) + bonus,
  };
}

export function conduct(show, session, move) {
  const result = beatPreview(show, session, move);
  if (result.error) return null;
  const { lead, helper, style } = move;
  return {
    previous: lead, barred: style === 1 ? lead : -1,
    energy: result.energy, chain: result.chain, cheers: result.cheers,
    points: session.points + result.points,
    hits: session.hits + Number(result.hit),
    perfect: session.perfect + Number(result.perfect),
    history: [...session.history, { lead, helper, style, result }],
  };
}

export function reviewBeats(show, session) {
  const total = show.notes.length;
  const complete = session.history.length === total;
  const stars = session.hits === total && session.perfect >= Math.ceil(total / 2) ? 3 :
    session.hits >= Math.ceil(total * .7) ? 2 : 1;
  return {
    complete, total, stars: complete ? stars : 0, hits: session.hits, perfect: session.perfect,
    points: session.points, extra: complete ? Math.floor(session.points / 4) : 0,
  };
}

export function beatMoves(show, session) {
  const moves = [];
  for (let lead = 0; lead < show.castList.length; lead++) {
    for (let helper = -1; helper < show.castList.length; helper++) {
      if (lead === helper) continue;
      for (let style = 0; style < techniques.length; style++) {
        const move = { lead, helper, style };
        const result = beatPreview(show, session, move);
        if (!result.error) moves.push({ move, result });
      }
    }
  }
  return moves;
}
