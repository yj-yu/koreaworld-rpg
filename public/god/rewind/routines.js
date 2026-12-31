// Use another resident's day as a time reference. Repeated activities may
// occupy disjoint periods, so keep all matching slots, not a start/end pair.
// A one-hour activity would simply give away a time. An all-day activity
// cannot rule anything out. Neither belongs in the clue pool.
export function routineClues(people, start, truth) {
  const n = people.length;
  const clues = [];
  for (const [witness, actor] of people.entries()) {
    if (!actor.name) continue;
    const periods = new Map();
    for (let slot = 0; slot < n; slot++) {
      const activity = actor.day[start + slot];
      if (!activity || activity === 'unknown') continue;
      if (!periods.has(activity)) periods.set(activity, []);
      periods.get(activity).push(slot);
    }
    for (const [activity, times] of periods) {
      if (times.length === n || times.length < 2) continue;
      for (let a = 0; a < n; a++) {
        if (a !== witness && times.includes(truth[a])) {
          clues.push({ op: 'during', a, witness, activity, times });
        }
      }
    }
  }
  return clues;
}
