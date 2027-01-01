// A short packed meal at the spot where a street conversation just ended.
// Same 14 s as the stall snack in npc.js. No shop, sale or path is invented.
const duration = 14;
const capacity = 4;

function available(a) {
  return a.npc?.uuid && Number.isFinite(a.x) && Number.isFinite(a.y) &&
    Number.isFinite(a.z) && !a.st && !a.sit && !a.stall && !a.snack &&
    !a.strl && !a.trl && !a.smk && !(a.wt > 0) && !a._rush && !a._jog &&
    !a.npc.walkTo && !(a._hurryLeft > 0) && a.activity !== 'commute_transit';
}

function takePlace(actor, other, meal, second) {
  // Keep the event clock intact. Only the time along the 4.6 second
  // hand movement varies. Both people finish three bites and have
  // time to lower the food before the place is released.
  const seed = (Math.imul(actor.hs0 | 0, 2654435761) >>> 24) / 256;
  const wait = (second ? 1.75 : .08) + .2 * seed;
  const pace = 1 + .013 * seed;
  const diner = {
    actor, person: actor.npc, id: actor.npc.uuid, activity: actor.activity,
    other, ready: false, snack: 0, foodTime: 0,
    bite(free) {
      // npc.js calls this only when the actor is actually updated. If a
      // crowd slot goes idle, time alone cannot finish the pair's meal.
      this.ready = !!free;
      this.snack = free ? Math.max(.001, meal.elapsed) : 0;
      this.foodTime = Math.max(0, this.snack - wait) * pace;
      return this.snack;
    }
  };
  // A peer marks a talking pose and would prevent the right hand eating.
  actor.st = diner.place = {
    x: actor.x, y: actor.y, z: actor.z, s: 1,
    yaw: Math.atan2(other.x - actor.x, other.z - actor.z), sharedMeal: diner
  };
  actor.wt = duration + 1;
  return diner;
}

function stillEating(d, all, canListen) {
  const a = d.actor;
  return d.ready && a.st === d.place && a.npc === d.person && a.npc.uuid === d.id &&
    a.activity === d.activity && a.wt > 0 && !a.npc.walkTo && !a._rush &&
    !(a._hurryLeft > 0) && canListen(a) && all.includes(a) &&
    (a.x - d.place.x) ** 2 + (a.z - d.place.z) ** 2 < .09 && Math.abs(a.y - d.place.y) < .5;
}

function release(d) {
  const a = d.actor;
  if (a.st === d.place) {
    a.st = 0;
    a.wt = 0;
  }
  if (a.npc === d.person && a.npc.uuid === d.id && a.snack === d.snack) a.snack = 0;
}

export function createSharedMeals() {
  const pairs = [];
  function start(a, b, done) {
    if (pairs.length >= capacity || !available(a) || !available(b) ||
        a.npc.uuid === b.npc.uuid || Math.abs(a.y - b.y) >= 1) return false;
    const distance = Math.hypot(a.x - b.x, a.z - b.z);
    if (distance < .65 || distance > 2) return false;
    const meal = { elapsed: 0, done };
    const first = a.hs0 >>> 0, next = b.hs0 >>> 0;
    const later = first === next ? a.npc.uuid > b.npc.uuid : first > next;
    meal.left = takePlace(a, b, meal, later);
    meal.right = takePlace(b, a, meal, !later);
    pairs.push(meal);
    return true;
  }
  function tick(all, dt, canListen) {
    for (let i = pairs.length - 1; i >= 0; i--) {
      const meal = pairs[i], { left, right } = meal;
      // Neither a tab resume nor a wall-clock jump counts as eating.
      const valid = dt >= 0 && dt <= .5 && stillEating(left, all, canListen) &&
        stillEating(right, all, canListen);
      if (valid) {
        left.ready = right.ready = false;
        meal.elapsed += dt;
        if (meal.elapsed + 1e-8 < duration) continue;
      }
      pairs.splice(i, 1);
      release(left);
      release(right);
      if (valid) meal.done?.();
    }
  }
  function clear() {
    for (const pair of pairs) {
      release(pair.left);
      release(pair.right);
    }
    pairs.length = 0;
  }
  return { start, tick, clear, get active() { return pairs.length > 0; } };
}