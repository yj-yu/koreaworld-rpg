import { planForDay } from '../../npc/work-day.js';
import { gameDay, gameNow } from '../../lib/game-day.js';
import { isRestDay } from '../../lib/kr-holidays.js';

// Use only a short-lived projection of the active actors. The story is a
// fictional reenactment, not a record of where a simulated person has been.
export function activity(plan, hour) {
  const row = plan?.find(r => Array.isArray(r) && r[0] <= hour && hour < r[1]);
  switch (row?.[2]) {
    case 'commute_transit':
    case 'commute_walk':
    case 'commute_car': return 'commute';
    case 'work_focus': return 'work';
    case 'breakfast_local':
    case 'lunch_local':
    case 'dinner_local': return 'meal';
    case 'cafe_break': return 'cafe';
    case 'errand_shop': return 'shop';
    case 'social_chat': return 'chat';
    case 'dog_walk':
    case 'park_leisure':
    case 'exercise_run': return 'walk';
    case 'home_rest': return 'rest';
    default: return 'unknown';
  }
}

export function schedule(actor, day, hours, time) {
  let plan = actor.plan;
  if (actor.planW?.length) {
    // Some holiday plans memoize their result. Never write to a live NPC.
    const copy = { ...actor };
    plan = planForDay(copy, isRestDay(time), day, undefined, time);
  }
  return hours.map(h => activity(plan, h));
}

export function neighbourhood(game, time = Date.now()) {
  const origin = game?.st?.pos;
  const npc = typeof game?.npc === 'function' ? game.npc() : game?.npc;
  const nearby = [];
  for (const actor of npc?.active || []) {
    const n = actor?.npc;
    if (!n?.uuid || n.uuid === npc.life?.n?.uuid || typeof n.displayName !== 'string') continue;
    const name = n.displayName.trim();
    if (!name || name.length > 40) continue;
    const d = Math.hypot(actor.x - origin?.x, actor.z - origin?.z);
    if (!(d <= 120)) continue;
    nearby.push({ d, n, name });
  }
  nearby.sort((a, b) => a.d - b.d || String(a.n.uuid).localeCompare(String(b.n.uuid)));
  const ids = new Set(), names = new Set();
  const cast = [];
  const day = gameDay(time);
  const local = gameNow(time);
  const hours = Array.from({ length: 24 }, (_, i) => i);
  for (const { n, name } of nearby) {
    if (ids.has(n.uuid) || names.has(name)) continue;
    ids.add(n.uuid);
    names.add(name);
    cast.push({ name, day: schedule(n, day, hours, local) });
    if (cast.length === 5) break;
  }
  const area = game?.place?.()?.slice(0, 2).filter(Boolean).join(' ') || '';
  return { day, area, cast };
}
