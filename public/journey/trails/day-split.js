import { minutes } from './effort.js';
import { sections } from './day-route.js';
import { rest } from './guidance.js';

export const choices = {
  pace: ['steady', 'gentle', 'quick', 'bike'],
  budget: [45, 60, 90, 120, 180, 240, 360],
  climb: [0, 100, 200, 400, 800],
  pause: [0, 10, 20],
  priority: ['stage', 'rest', 'view'],
};
export const defaults = cycling => ({
  pace: cycling ? 'bike' : 'steady', budget: 120, climb: 0, pause: 10, priority: 'stage'
});
export function validSettings(settings, cycling) {
  return !!settings && (cycling || settings.pace !== 'bike') &&
    Object.entries(choices).every(([k, list]) => list.includes(settings[k]));
}

// Use the same pace range as the route's elevation panel. The regular and
// cycling options use the midpoint. Pauses reserve minutes once per day.
function journey(a, b, settings) {
  const length = b.at - a.at, up = b.up - a.up, down = b.down - a.down;
  const [fast, slow] = minutes({ length, up, down }, settings.pace === 'bike');
  const travel = settings.pace === 'gentle' ? slow : settings.pace === 'quick' ? fast :
    Math.ceil((fast + slow) / 2);
  return { length, up, down, travel, duration: travel + settings.pause };
}

function preference(node, priority) {
  if (node.stop && (priority === 'rest' && rest(node.stop) ||
      priority === 'view' && node.stop.kind === 'viewpoint')) return 0;
  if (node.boundary) return priority === 'stage' ? 0 : .065;
  return .14;
}

// Minimise unavoidable overruns first, then days. Among schedules of equal
// length, avoid a very short final day and favour the requested stop type.
// The backwards scan ends once either monotone budget is exhausted.
export function divide(route, settings) {
  if (!validSettings(settings, route.cycling)) throw new RangeError('Invalid settings');
  const { nodes } = route;
  const best = [{ excess: 0, days: 0, cost: 0 }];
  for (let b = 1; b < nodes.length; b++) {
    let pick;
    for (let a = b - 1; a >= 0; a--) {
      const part = journey(nodes[a], nodes[b], settings);
      const over = part.duration > settings.budget || !!settings.climb && part.up > settings.climb;
      if (over && a < b - 1) break;
      const excess = best[a].excess + Number(over), days = best[a].days + 1;
      if (pick && (excess > pick.excess || excess === pick.excess && days > pick.days)) continue;
      const slack = (settings.budget - part.duration) / settings.budget;
      const cost = best[a].cost + slack * slack + preference(nodes[b], settings.priority);
      if (!pick || excess < pick.excess || days < pick.days || cost < pick.cost) {
        pick = { excess, days, cost, a, over, part };
      }
    }
    best.push(pick);
  }
  const days = [];
  for (let b = nodes.length - 1; b > 0;) {
    const { a, over, part } = best[b];
    const from = nodes[a].at, to = nodes[b].at;
    days.push({ ...part, from, to, over, end: nodes[b], legs: sections(route, from, to),
      rests: 0, views: 0, breakAt: null, lookout: null });
    b = a;
  }
  days.reverse();
  let day = 0;
  for (const spot of route.spots) {
    while (day + 1 < days.length && spot.at > days[day].to) day++;
    const d = days[day];
    if (rest(spot)) {
      d.rests++;
      // Prefer a stop near the midpoint, with a small penalty for detours.
      const score = s => Math.abs(s.at - (d.from + d.to) / 2) + s.gap * 2;
      if (!d.breakAt || score(spot) < score(d.breakAt)) d.breakAt = spot;
    } else {
      d.views++;
      if (!d.lookout || spot.gap < d.lookout.gap) d.lookout = spot;
    }
  }
  return days;
}
