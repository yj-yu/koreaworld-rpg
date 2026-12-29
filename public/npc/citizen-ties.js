// Waiting for a walk signal and crossing on green are separate movement states.
export const canStop = a => !(a.ab || a.kdT || a.xg || a._crossWalk || a.re?.hot);

// Both census and local cast members can be drawn by the crowd renderer.
// Only an unoccupied adult on a break may pause for a conversation.
const localBreaks = ['park_leisure','social_chat','errand_shop','lunch_local','cafe_break'];
export function canPauseForChat(a, partner) {
  const n = a.npc;
  return canStop(a) && n?.age >= 19 && !n.syntheticChildCompanion && !!n.uuid &&
    (n.uuid.startsWith('census:') || (n.plan?.length && n.anchors?.home)) &&
    !(a.st || a.sit || a._escort || a.cmp || a._cp || a._rd || a.hl ||
      (a.talkT > 0 && (!partner || a.w !== partner)) || a.grT > 0 || a.specT > 0 || a.dgT > 0) &&
    localBreaks.includes(a.activity);
}

// Do not ask either person to wait in traffic, or through the gap between
// two kerbs. Indoor and plaza surfaces need not have a pavement triangle.
export function clearForChat(a, p, coll) {
  return !coll?.kindAt || coll.kindAt(p.x,p.z,true) !== 1 &&
    coll.kindAt(a.x,a.z,true) !== 1 && coll.kindAt((a.x+p.x)/2,(a.z+p.z)/2,true) !== 1;
}

// Only the person who agreed to wait scans for a guest. Don't turn toward
// someone behind a shop or across a lane. Recheck after either moves 25 cm.
export function seeGuest(a,p,coll,refresh=false) {
  if (!sameLevel(a,p) || !clearForChat(a,p,coll)) return false;
  if (!coll?.hits) return true;
  const v = a.sight ||= {};
  if (!refresh && v.point && Math.abs(v.x-p.x)+Math.abs(v.z-p.z)+Math.abs(v.ax-a.x)+Math.abs(v.az-a.z) < .25) return v.ok;
  v.x=p.x; v.z=p.z; v.ax=a.x; v.az=a.z;
  const dx=p.x-a.x, dz=p.z-a.z, steps=Math.ceil(Math.hypot(dx,dz)*2);
  const q = v.point ||= {};
  for (let i=1;i<steps;i++) {
    q.x = a.x + dx*i/steps;
    q.z = a.z + dz*i/steps;
    if (coll.hits(q,.08) || coll.kindAt?.(q.x,q.z,true) === 1) return v.ok=false;
  }
  return v.ok=true;
}

// Glance first, then commit to a short turn. Fix the landing bearing for
// its duration so a moving guest doesn't drag a planted foot around.
export function faceGuest(a,p,now,dt,wet,talking) {
  const q = a.meetTurn ||= { arc:0, end:now, first:true, standing:true };
  const dx=p.x-a.x, dz=p.z-a.z;
  const angle = Math.atan2(dx,dz)-a.yaw;
  const gap = Math.atan2(Math.sin(angle),Math.cos(angle));
  if (!q.arc && now >= q.end && Math.abs(gap) > (q.first ? .17 : .83)) {
    q.start = now + (q.first ? .14 : 0);
    q.swing = q.arc = gap;
    q.landing = a.yaw + gap;
    q.length = .36 + Math.abs(gap)*.31;
    q.first = false;
  }
  if (q.arc) {
    const t = Math.min(1,Math.max(0,(now-q.start)/q.length));
    q.arc = q.swing * (1-t*t*(3-2*t));
    a.yaw = q.landing-q.arc;
    if (!q.arc) q.end=now+.35;
  }
  // One visible acknowledgement, independent of the ordinary friendship
  // greeting. Keep both hands on the umbrella in rain.
  if (!q.ack && dt > 0 && dx*dx+dz*dz < 36 && Math.abs(gap)<.53) {
    q.ack = true;
    if (wet || talking) a.nodAt = now;
    else a.wv = 1.95;
    a.gw = Math.max(a.gw || 0,now + 15);
  }
}

// A schedule boundary can fall between two lines. Keep only the actual
// person in earshot, never another actor with the same UUID or a phone contact.
export function inConversation(a, p, selected, paved) {
  if (!p || !a.npc?.uuid) return false;
  const manual = a.npc === selected, auto = a.w === p && a.talkT > 0;
  if (!(manual || auto) || !canStop(a) || a.st || a.sit || a.hl || a.cmp || a._escort ||
      a.npc.syntheticChildCompanion || !sameLevel(a,p) ||
      Math.hypot(a.x-p.x,a.z-p.z) > (manual ? 4.5 : 2.6)) return false;
  return !a.isCrowd || canPauseForChat(a,p) && paved(a.x,a.z);
}

// Same slope allowance as the pavement approach. Planar simulations omit y.
export function sameLevel(a,b) {
  if (a.y == null || b.y == null) return true;
  const rise = Math.abs(a.y - b.y);
  return rise <= .45 || rise <= .45 + .15 * Math.hypot(a.x-b.x,a.z-b.z);
}

// IDs are from the synthetic census. A shared building does not identify a household or employer.
export function censusTie(a, b) {
  if (a?.pop !== 'census' || b?.pop !== 'census' || a.agent === b.agent) return 0;
  if (a.household_id > 0 && a.household_id === b.household_id) return 'fam';
  if (a.school_id && a.school_id === b.school_id) return 'sch';
  if (a.workplace_id > 0 && a.workplace_id === b.workplace_id) return 'cow';
  return a.home_building_id > 0 && a.home_building_id === b.home_building_id ? 'nb' : 0;
}

const known = new Set(['fam','sch','cow','colleague','friend']);
export const tipKind = kind => known.has(kind) ? kind : 'nb';

// Sharing a school, workplace or building does not establish personal trust.
export const closeTie = tie => tie === 'fam' || tie === 'friend' || tie === 'colleague';

function namedTie(a,b) {
  return a.rel?.find(r => r[0] === b.uuid)?.[1];
}

// Only the original routine table supplies these links. A visiting player,
// a regional likeness or a generated neighbour is not the person in the table.
const roster = n => n && !n.sim && !n.local && !n.base && typeof n.uuid === 'string' && /^[0-9a-f]{32}$/.test(n.uuid);
export function routineTie(a,b) {
  if (!roster(a) || !roster(b) || a.uuid === b.uuid) return;
  const rel = namedTie(a,b) || namedTie(b,a);
  return rel === 'f' ? 'friend' : rel === 'c' ? 'cow' : rel === 'n' ? 'nb' : undefined;
}

export function introductionTie(a,b) {
  if (a.sim?.pop === 'census' || b.sim?.pop === 'census')
    return censusTie(a.sim,b.sim) || 'nb';
  const tie = namedTie(a,b) || namedTie(b,a);
  return tie === 'c' ? 'colleague' : tie === 'f' ? 'friend' : 'nb';
}

// A short opportunity to check on the person you just bumped into. Both clocks
// are simulation seconds. A streamed replacement must not inherit the button.
export function canApologize(contact, a, p, now) {
  return !!(a && p && contact && a.npc?.uuid === contact.id && a.bkT === contact.hit &&
    now >= contact.hit && now - contact.hit < 7 && a.npc.age >= 19 &&
    !a.hl && !a.sit && (canStop(a) || a.shv?.fall && a.kdT > 1.5 && !a.xg && !a._crossWalk) && sameLevel(a,p) &&
    Math.hypot(a.x - p.x, a.z - p.z) <= 4.5);
}

// A bump isn't a way to make a friend. An apology can undo only this loss.
// Remember it on this exact deed, never over a newer or protected memory.
export function settleBump(contact, deed, affinity) {
  const after = affinity === contact.after ? contact.before : affinity;
  const record = deed?.[0] === 'b' && !deed[1] && deed[2] === contact.stamp
    ? ['b', 'sorry', deed[2]] : null;
  return { affinity:after, record };
}

// Completed street encounters between two simulated citizens. The caller
// verifies presence and completion. No spoken words or player state enter.
// Model choices: remember three separate days per activity for one week.
const HOUR = 3600000, WEEK = 168 * HOUR, LIMIT = 128;
const time = t => Number.isSafeInteger(t) && t >= 0;
const tile = n => Number.isInteger(n) && n >= 0 && n <= 0xffffffff;
// Keep the population namespace and regional roster tag, including signed
// grid indices. A slot, a display name and a player profile are not IDs.
const citizen = id => typeof id === 'string' && id.length <= 64 &&
  /^(?:cast:[0-9a-f]{32}|census:[1-9]\d*|nsim:\d+:\d+|sim:(?:(?:seoul|r-?\d+,-?\d+):)?\d+(?::\d+)?|\d+:\d+)$/.test(id);
const pair = (a,b) => a < b ? a + '|' + b : b + '|' + a;

export function sharedHistory(saved, now, utcOffset = 9) {
  const day = t => Math.floor((t / HOUR + utcOffset) / 24);
  const pairs = new Map();
  function record(a,b,at,place,kind,topic) {
    if (kind !== 'talk' && kind !== 'walk' || !time(at) || !tile(place) ||
        a === b || !citizen(a) || !citizen(b)) return false;
    const key = pair(a,b), past = pairs.get(key) || [];
    if (past.length && past.at(-1)[0] > at) return false;
    const last = past.findLast(e => e[2] === kind);
    // Keep only the latest neighbour topic index, never the dialogue.
    // Older v1 saves have three fields and simply omit this hint.
    const subject = kind === 'talk' && Number.isInteger(topic) && topic >= 0 && topic < 256;
    // Walking away together after a conversation can count on the same
    // outing. Repeatedly crossing the same person, even at midnight, cannot.
    if (last && (day(at) === day(last[0]) || at - last[0] < 6 * HOUR)) {
      if (subject) last[3] = topic;
      return false;
    }
    const next = past.filter(e => at - e[0] < WEEK);
    if (next.filter(e => e[2] === kind).length === 3) next.splice(next.findIndex(e => e[2] === kind), 1);
    if (last?.length === 4) last.pop();
    next.push(subject ? [at,place,kind,topic] : [at,place,kind]);
    pairs.delete(key);
    pairs.set(key,next);
    if (pairs.size > LIMIT) pairs.delete(pairs.keys().next().value);
    return true;
  }
  function recall(a,b,at,place) {
    if (!pairs.size || !time(at) || !tile(place) || a === b || !citizen(a) || !citizen(b)) return null;
    const past = pairs.get(pair(a,b));
    if (!past) return null;
    const ageMs = at - past.at(-1)[0];
    if (ageMs < 0 || ageMs >= WEEK) return null;
    const result = {talks:0,walks:0,familiar:false,ageMs};
    for (const [t,p,k,topic] of past) {
      if (at - t >= WEEK) continue;
      if (k === 'walk') result.walks++; else result.talks++;
      if (p === place) result.familiar = true;
      if (topic !== undefined) result.topic = topic;
    }
    return result;
  }
  function save(at) {
    const rows = [];
    if (time(at)) for (const [key,past] of pairs) {
      const live = past.filter(e => at >= e[0] && at - e[0] < WEEK);
      if (live.length) rows.push([...key.split('|'), live.map(e => e.slice())]);
    }
    return {version:1,rows};
  }
  if (time(now) && saved?.version === 1 && Array.isArray(saved.rows)) {
    for (const row of saved.rows.slice(-LIMIT)) {
      if (!Array.isArray(row) || !Array.isArray(row[2])) continue;
      for (const e of row[2].slice(-6)) {
        if (Array.isArray(e) && time(e[0]) && now >= e[0] && now - e[0] < WEEK)
          record(row[0], row[1], e[0], e[1], e[2], e[3]);
      }
    }
  }
  return {record,recall,save,clear:() => pairs.clear()};
}
