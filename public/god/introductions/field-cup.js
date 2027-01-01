import { contactCase, nextContact, replayContact } from './field-contact.js';
import { fingerprint } from './city-chain.js';
import { radioDesk } from './field-radio.js';

export const stages = 5;
export const chips = 3;
export const cups = 45;
const modes = [0,1,2];

// Three survey patterns, each with five heats at each difficulty.
// Each heat visits five districts. Rotate columns so a new edition
// changes the group as well as the photographs on the contact sheet.
export function cupRolls(id) {
  if (!Number.isInteger(id) || id < 0 || id >= cups) return null;
  const edition = Math.floor(id/5)%3, level = Math.floor(id/15), heat = id%5;
  return Array.from({ length:stages },(_,n) => {
    const area = 5*n + (heat + n*(edition+1))%5;
    return area*9 + level*3 + edition;
  });
}

export function cupSchedule(sites,districts,id) {
  const order = cupRolls(id);
  if (!order || districts.length !== 25) return null;
  const films = order.map(n => contactCase(sites,districts,n));
  if (films.some(f => !f)) return null;
  return { id,films,stamp:fingerprint([id,films.map(f => f.stamp)]) };
}

export function airtime(card,mode) {
  // A preset channel transmits any one of its clues in a single beat.
  // On a normal channel, naming a frame takes one beat more than a shift.
  return mode === card.side+1 ? 1 : card.b ? 2 : 3;
}

function preferable(a,b) {
  return !b || a.cost < b.cost || (a.cost === b.cost && a.calls < b.calls);
}

// Compute all three tuning options in one traversal. The shortest
// transcript is not necessarily the cheapest on a preset channel.
export function channelPlans(film) {
  const memo = new Map();
  function solve(pool,side) {
    if (pool.length === 1) return modes.map(() => ({ cost:0,calls:0,ids:[] }));
    const key = side + '/' + pool.join('.');
    if (memo.has(key)) return memo.get(key);
    const turn = nextContact(film,pool,side);
    const best = [];
    for (const { id,left } of turn.options) {
      const tails = solve(left,1-turn.side);
      for (const mode of modes) {
        const tail = tails[mode];
        const cost = airtime(film.cards[id],mode) + tail.cost;
        const calls = 1 + tail.calls;
        if (preferable({ cost,calls },best[mode])) best[mode] = { cost,calls,ids:[id,...tail.ids] };
      }
    }
    memo.set(key,best);
    return best;
  }
  return solve(film.paths.map((_,i) => i),0);
}

export function allocateChannels(rows,budget = chips) {
  if (!Number.isInteger(budget) || budget < 0 || budget > stages) return null;
  let plans = [{ cost:0,calls:0,steps:[] }];
  for (const row of rows) {
    const next = [];
    for (const [used,prev] of plans.entries()) {
      for (const mode of modes) {
        const count = used + Number(mode !== 0);
        if (count > budget) continue;
        const step = row[mode];
        const cost = prev.cost + step.cost, calls = prev.calls + step.calls;
        if (preferable({ cost,calls },next[count])) {
          next[count] = { cost,calls,steps:[...prev.steps,{ mode,...step }] };
        }
      }
    }
    plans = next;
  }
  return plans.reduce((best,p) => preferable(p,best) ? p : best);
}

export function judgeStage(film,mode,ids,answer) {
  if (!modes.includes(mode) || !Array.isArray(answer)) return null;
  const state = replayContact(film,ids);
  if (!state || state.pool.length !== 1) return null;
  const route = film.paths[state.pool[0]];
  if (answer.length !== route.length || !route.every((n,i) => n === answer[i])) return null;
  const cost = ids.reduce((sum,id) => sum + airtime(film.cards[id],mode),0);
  return { mode,ids:ids.slice(),answer:route.slice(),cost,calls:ids.length };
}

export function judgeCup(schedule,steps) {
  if (!schedule || !Array.isArray(steps) || steps.length !== stages) return null;
  const verified = [];
  let used = 0, cost = 0, calls = 0;
  for (const [i,film] of schedule.films.entries()) {
    const s = steps[i];
    const step = s && judgeStage(film,s.mode,s.ids,s.answer);
    if (!step) return null;
    if (step.mode && ++used > chips) return null;
    verified.push(step);
    cost += step.cost;
    calls += step.calls;
  }
  return { id:schedule.id,stamp:schedule.stamp,steps:verified,cost,calls,used };
}

// A finished challenge carries only the preset, public calls and route.
// Recalculate both totals in the recipient's copy of the game.
export function cupCode(schedule,steps) {
  const result = judgeCup(schedule,steps);
  if (!result) return null;
  const parts = result.steps.map(s => s.mode + s.ids.map(n => n.toString(36)).join('') +
    '-' + s.answer.slice(1).join(''));
  const body = [result.id.toString(36),result.stamp.toString(36),...parts].join('.');
  return 'CUP1/' + body + '/' + fingerprint(body).toString(36);
}

export function readCup(sites,districts,code) {
  if (typeof code !== 'string' || code.length > 150 ||
      !/^CUP1\/[0-9a-z]{1,2}\.[0-9a-z]{1,7}(?:\.[012][0-9a-d]{1,14}-[1-5]{2,4}){5}\/[0-9a-z]{1,7}$/.test(code)) return null;
  const [,body,sum] = code.split('/');
  if (fingerprint(body).toString(36) !== sum) return null;
  const [raw,stamp,...parts] = body.split('.');
  const schedule = cupSchedule(sites,districts,parseInt(raw,36));
  if (!schedule || schedule.stamp.toString(36) !== stamp) return null;
  const steps = parts.map(part => {
    const [prefix,route] = part.split('-');
    return { mode:Number(prefix[0]),ids:[...prefix.slice(1)].map(c => parseInt(c,36)),
      answer:[0,...route.split('').map(Number)] };
  });
  if (cupCode(schedule,steps) !== code) return null;
  return judgeCup(schedule,steps);
}

export function radioCup(schedule) {
  const steps = [];
  let available = chips, entry = null, result = null;
  function tune(mode) {
    if (entry || result || !modes.includes(mode) || (mode && !available)) return false;
    const film = schedule.films[steps.length];
    const desk = radioDesk(film);
    // No hint, restart or receive methods during a competitive hand.
    const { view,reveal,cover,send,place,erase,verify } = desk;
    entry = { film,mode,desk:{ view,reveal,cover,send,place,erase,verify } };
    if (mode) available--;
    return true;
  }
  function advance() {
    const v = entry?.desk.view();
    if (!v?.done) return false;
    const step = judgeStage(entry.film,entry.mode,v.publicCards.map(c => c.id),v.draft);
    if (!step) return false;
    steps.push(step);
    entry = null;
    if (steps.length === stages) result = judgeCup(schedule,steps);
    return true;
  }
  function view() {
    const totals = steps.map(s => ({ cost:s.cost,calls:s.calls,mode:s.mode }));
    const sent = entry?.desk.view().publicCards ?? [];
    const cost = sent.reduce((sum,c) => sum + airtime(c.card,entry.mode),0);
    return { available,entry,totals,result,spent:cost + totals.reduce((sum,s) => sum+s.cost,0) };
  }
  return { tune,advance,view };
}

export function cupDebrief(schedule,result) {
  const verified = judgeCup(schedule,result?.steps);
  if (!verified || result.id !== schedule.id || result.stamp !== schedule.stamp) return null;
  const options = schedule.films.map(channelPlans);
  const optimal = allocateChannels(options);
  const same = verified.steps.map((s,i) => options[i][s.mode]);
  const fixed = same.reduce((sum,s) => sum+s.cost,0);
  return { optimal,same,callLoss:verified.cost-fixed,tuningLoss:fixed-optimal.cost };
}

export const betterCup = preferable;
