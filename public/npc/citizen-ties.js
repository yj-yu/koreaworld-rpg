// Waiting for a walk signal and crossing on green are separate movement states.
export const canWalk = a => !(a.ab || a.kdT || a.re?.hot);
export const canStop = a => canWalk(a) && !a.xg && !a._crossWalk;

// Both census and local cast members can be drawn by the crowd renderer.
// Only an unoccupied adult on a break may pause for a conversation.
const localBreaks = ['park_leisure','social_chat','errand_shop','lunch_local','cafe_break'];
// A pair finishing its last reply may still hold its own two standing
// spots for a guest. Never exempt an unrelated stop, seat or task.
export function canPauseForChat(a, partner, standing) {
  const n = a.npc;
  return canStop(a) && n?.age >= 19 && !n.syntheticChildCompanion && !!n.uuid &&
    (n.uuid.startsWith('census:') || (n.plan?.length && n.anchors?.home)) &&
    !((a.st && a.st !== standing) || a.sit || a._escort || a.cmp || a._cp || a._rd || a.hl ||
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

// Skip pairs without a shared census ID or a common server household.
// Each column links a citizen to the next matching ID in street order.
// Consume rows from left to right so each column is merged in that same
// order, even for people who share several IDs. Retain only array offsets.
const censusKeys = ['household_id','school_id','workplace_id','home_building_id'];
const serverKeys = ['agent'];
export function tieCandidates(actors) {
  const n = actors.length;
  // Small groups cost less to compare directly.
  if (n < 64 || n > 1024) return;
  const a = actors[0].npc.sim, census = a.pop === 'census';
  if (!census && !a.nsim) return;
  const fields = census ? censusKeys : serverKeys;
  const next = new Uint16Array(n*fields.length).fill(n);
  const heads = new Map();
  for (let k = 0; k < fields.length; k++) {
    heads.clear();
    const key = fields[k];
    let links = 0;
    for (let i = n-1; i >= 0; i--) {
      const p = actors[i].npc.sim;
      if (!k && (census ? p.pop !== 'census' : !p.nsim || p.pop === 'census')) return;
      const id = p[key];
      if (census && (key === 'school_id' ? !id : !(id > 0))) continue;
      const j = heads.get(id);
      if (j !== undefined) {
        // The ordinary pass also handles a densely shared site.
        if (++links * 4 > 3*n) return;
        next[k*n+i] = j;
      }
      heads.set(id,i);
    }
  }
  return i => {
    const j = census ? Math.min(next[i],next[n+i],next[2*n+i],next[3*n+i]) : next[i];
    if (j < n) for (let k = i; k < next.length; k += n)
      if (next[k] === j) next[k] = next[k-i+j];
    return j;
  };
}

const known = new Set(['fam','sch','cow','colleague','friend']);
export const tipKind = kind => known.has(kind) ? kind : 'nb';

// Sharing a school, workplace or building does not establish personal trust.
export const closeTie = tie => tie === 'fam' || tie === 'friend' || tie === 'colleague';

function namedTie(a,b) {
  return a.rel?.find(r => r[0] === b.uuid)?.[1];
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

// A server assigns its own numbers. Keep incidents with those people in
// this visit only, even if an older save still has an entry for that ID.
// Other residents retain their usual body-specific, 200-person history.
export function streetDeeds(read, write) {
  let local, visit;
  function reload() {
    visit = null;
    local = Object.create(null);
    for (const [id, row] of Object.entries(read() || {})) {
      if (!id.startsWith('nsim:') && Array.isArray(row)) local[id] = row;
    }
  }
  reload();
  const get = id => visit?.[id] || local[id];
  function set(id, row) {
    const records = id.startsWith('nsim:') ? visit ??= Object.create(null) : local;
    const fresh = !records[id];
    records[id] = row;
    if (fresh) {
      const keys = Object.keys(records);
      if (keys.length > 200) {
        keys.sort((a,b) => records[a][2] - records[b][2]);
        for (let i = 0; i < keys.length - 200; i++) delete records[keys[i]];
      }
    }
    if (records === local) write(local);
  }
  function note(id, kind, detail = '') {
    if (!id || typeof id !== 'string') return;
    const old = get(id), now = Date.now();
    if (kind === 'b' && old && old[0] !== 'b' && now - old[2] < 6e8) return;
    set(id,[kind, detail, now]);
    return now;
  }
  return { get, set, note, reload, leaveCommunity() { visit = null; } };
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
// Model choices: three days per activity in one week. After personal
// conversations on two days, keep recognition alone for four weeks.
const HOUR = 3600000, WEEK = 168 * HOUR, LIMIT = 128;
const time = t => Number.isSafeInteger(t) && t >= 0;
const tile = n => Number.isInteger(n) && n >= 0 && n <= 0xffffffff;
// Keep the population namespace and regional roster tag, including signed
// grid indices. A slot, a display name and a player profile are not IDs.
const citizen = id => typeof id === 'string' && id.length <= 64 &&
  /^(?:census:[1-9]\d*|nsim:\d+:\d+|sim:(?:(?:seoul|r-?\d+,-?\d+):)?\d+(?::\d+)?|\d+:\d+)$/.test(id);
const pair = (a,b) => a < b ? a + '|' + b : b + '|' + a;

export function sharedHistory(saved, now, utcOffset = 9) {
  const day = t => Math.floor((t / HOUR + utcOffset) / 24);
  const pairs = new Map(), contacts = new Map();
  // An upper bound avoids building a visible roster after every link
  // has expired. Individual lookups still check their actual dates.
  let latestExpiry = 0;
  // One optional v1 row field [last encounter, square, depth]. A group
  // greeting (0) is recognition, not a private conversation (1 or 2).
  const live = (link,at) => link && at >= link[0] && at - link[0] < (link[2] === 2 ? 4*WEEK : WEEK);
  // Index only the first ID in canonical order. Each pair is tried once,
  // without testing the memory of every possible pair in a crowd.
  function index(key,add) {
    const [id,peer] = key.split('|'), set = contacts.get(id);
    if (add) {
      if (set) set.add(peer); else contacts.set(id,new Set([peer]));
    } else {
      set.delete(peer);
      if (!set.size) contacts.delete(id);
    }
  }
  function put(key,events,link) {
    if (link) latestExpiry = Math.max(latestExpiry,link[0] + (link[2] === 2 ? 4*WEEK : WEEK));
    if (!!link !== !!pairs.get(key)?.link) index(key,!!link);
    pairs.delete(key);
    pairs.set(key,{events,link});
    if (pairs.size > LIMIT) {
      const first = pairs.keys().next().value;
      if (pairs.get(first).link) index(first,false);
      pairs.delete(first);
    }
  }
  function introduce(a,b,at,place) {
    if (!time(at) || !tile(place) || a === b || !citizen(a) || !citizen(b)) return false;
    const key = pair(a,b), row = pairs.get(key);
    if (row && (live(row.link,at) || row.link?.[0] > at || row.events.at(-1)?.[0] > at)) return false;
    put(key,row?.events || [],[at,place,0]);
    return true;
  }
  function recognize(a,b,at,place) {
    if (!time(at) || !tile(place) || a === b || !citizen(a) || !citizen(b)) return;
    const row = pairs.get(pair(a,b)), link = row?.link;
    if (!live(link,at) || row.events.at(-1)?.[0] > at) return;
    if (link[2] === 2) return at - link[0] < WEEK ? 'friend' : 'old';
    if (link[1] === place) return link[2] ? 'regular' : 'face';
  }
  function record(a,b,at,place,kind,topic,personal=false) {
    if (kind !== 'talk' && kind !== 'walk' || !time(at) || !tile(place) ||
        a === b || !citizen(a) || !citizen(b)) return false;
    const key = pair(a,b), row = pairs.get(key), past = row?.events || [];
    if (past.at(-1)?.[0] > at || row?.link?.[0] > at) return false;
    const last = past.findLast(e => e[2] === kind);
    // Keep only the latest neighbour topic index, never the dialogue.
    // Older v1 saves have three fields and simply omit this hint.
    const subject = kind === 'talk' && Number.isInteger(topic) && topic >= 0 && topic < 256;
    // Walking away together after a conversation can count on the same
    // outing. Repeatedly crossing the same person, even at midnight, cannot.
    const today = last && day(at) === day(last[0]);
    // Let the first personal exchange replace a commute chat in today's
    // slot. A second break or a short gap across midnight earns no day.
    // A walk can also refresh the link. Only the matching talk proves
    // that this slot already holds a personal exchange.
    const replace = today && kind === 'talk' && personal &&
      (!row.link?.[2] || row.link[0] !== last[0] || row.link[1] !== last[1]);
    if (last && !replace && (today || at - last[0] < 6 * HOUR)) {
      if (subject) last[3] = topic;
      return false;
    }
    const next = past.filter(e => at - e[0] < WEEK && !(replace && e === last));
    let link = live(row?.link,at) ? row.link : undefined;
    if (kind === 'talk' && personal) link = [at,place,link?.[2] ? 2 : 1];
    // A real walk can maintain a friendship. It cannot create one.
    if (kind === 'walk' && link?.[2] === 2 && at - link[0] < WEEK &&
        at - link[0] >= 6*HOUR && day(at) !== day(link[0]))
      link = [at,place,2];
    if (next.filter(e => e[2] === kind).length === 3) {
      // Keep the event that proves a recent link on reload. A chat on
      // the way to work can neither renew that link nor erase its proof.
      const proof = link?.[2] ? link[0] : undefined;
      next.splice(next.findIndex(e => e[2] === kind && e[0] !== proof), 1);
    }
    if (last?.length === 4) last.pop();
    next.push(subject ? [at,place,kind,topic] : [at,place,kind]);
    put(key,next,link);
    return replace ? 'replaced' : true;
  }
  function recall(a,b,at,place,greeting=false) {
    if (!pairs.size || !time(at) || !tile(place) || a === b || !citizen(a) || !citizen(b)) return null;
    const row = pairs.get(pair(a,b)), past = row?.events;
    if (!past?.length) return null;
    const last = past.at(-1), ageMs = at - last[0];
    if (ageMs < 0 || ageMs >= WEEK) return null;
    const result = {talks:0,walks:0,familiar:false,ageMs};
    if (greeting) {
      // Today's passing chat elsewhere can occupy the slot for a later
      // break. Look back just one event when returning to a personal tie.
      const passing = last[2] === 'talk' && last[1] !== place && day(at) === day(last[0]) &&
        row.link?.[2] && row.link[1] === place && day(at) !== day(row.link[0]);
      const outing = passing ? past.at(-2) : last;
      if (outing?.[1] === place && at - outing[0] >= 6*HOUR && at - outing[0] < WEEK && day(at) !== day(outing[0]))
        result.lastHere = outing[2];
    }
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
    if (time(at)) for (const [key,{events,link}] of pairs) {
      const recent = events.filter(e => at >= e[0] && at - e[0] < WEEK);
      const keep = live(link,at);
      if (!recent.length && !keep) continue;
      const row = [...key.split('|'), recent.map(e => e.slice())];
      if (keep) row.push(link.slice());
      rows.push(row);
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
      const [a,b,,link] = row;
      if (!Array.isArray(link) || link.length !== 3 || !time(link[0]) || !tile(link[1]) ||
          ![0,1,2].includes(link[2]) || !live(link,now) || a === b || !citizen(a) || !citizen(b)) continue;
      const key = pair(a,b), previous = pairs.get(key);
      if (previous?.link || link[2] && now - link[0] < WEEK &&
          !previous?.events.some(e => e[0] === link[0] && e[1] === link[1] && (link[2] === 2 || e[2] === 'talk'))) continue;
      put(key,previous?.events || [],link.slice());
    }
  }
  // Only when the person is asked. No persistent reverse index or name.
  function hasFriend(id,at,accept) {
    if (!citizen(id) || !time(at)) return false;
    for (const [key,row] of pairs) {
      if (row.link?.[2] !== 2 || !live(row.link,at) || row.events.at(-1)?.[0] > at) continue;
      const other = key.startsWith(id+'|') ? key.slice(id.length+1) :
        key.endsWith('|'+id) ? key.slice(0,-id.length-1) : null;
      if (other && (!accept || accept(other))) return true;
    }
    return false;
  }
  return {record,recall,save,introduce,recognize,hasFriend,
    get hasContacts() { return contacts.size > 0; }, activeAt:at => at < latestExpiry,
    peers:id => contacts.get(id)?.values(),
    clear() { pairs.clear(); contacts.clear(); latestExpiry = 0; }};
}
