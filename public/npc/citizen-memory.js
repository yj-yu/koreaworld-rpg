import { canWave, nextPromise, promiseState, restorePromise } from './citizen-promise.js';
import { answeredPlan, walkInvitation, walkStage, pendingVisit } from './bond-greeting.js';
import { canStop, sameLevel, introductionTie, tipKind, closeTie } from './citizen-ties.js';
// Transport-independent, one instance per player identity. All times are supplied
// by the caller in epoch milliseconds. No private dialogue enters the relay.
export const MAX_PEOPLE = 192, MAX_HOPS = 3, TTL = 86400000;
// One continuous encounter can include a nod, a wave and a conversation.
// Keep only the strongest of these small gains. The marker belongs to the
// visible person and never leaves the scene in a save or network message.
export function playerMeeting(a, at) {
  const m = a.playerMeeting, id = a.npc.uuid;
  if (m && m.id === id && at - m.at < TTL) return m;
  return a.playerMeeting = { id, at, seen:false, talked:false, gain:0 };
}
// Use the horizontal reach of a wave. The street's weighted 3D distance
// puts a person 8.8 m along a gentle slope outside that radius.
export function leaveMeeting(a, p) {
  const dx = a.x - p.x, dz = a.z - p.z;
  if (dx*dx + dz*dz > 81 || Math.abs(a.y - p.y) > 2) a.playerMeeting = null;
}
export function endMeetings(people) {
  for (const a of people) if (a.playerMeeting) a.playerMeeting = null;
}
export function greetingGain(meeting, amount) {
  const more = Math.max(0, amount - meeting.gain);
  if (more) meeting.gain = amount;
  return more;
}

const brief = s => typeof s === 'string' ? s.slice(0, 64) : '';
const valid = id => typeof id === 'string' && id.length > 0 && id.length <= 128;
// A song is attached to one completed game, never to a name or an avatar.
const tune = notes => Array.isArray(notes) && notes.length === 4 &&
  [0,1,2,3].every(i => Number.isInteger(notes[i]) && notes[i] >= 0 && notes[i] < 5);
const stopKey = v => Number.isSafeInteger(v) && v > 0;
const routeKind = k => k === 'first' || k === 'walk' || k === 'street' || k === 'detour' || k === 'reverse';
const branch = k => k === 'walk' || k === 'street';
// Remember actual pins. A data update can replace the nearest walk or street.
function trail(o) {
  const t = {};
  if (stopKey(o?.walk)) t.walk = o.walk;
  if (stopKey(o?.street)) t.street = o.street;
  if (branch(o?.favorite) && t[o.favorite]) t.favorite = o.favorite;
  const d = o?.detour;
  if (branch(d?.kind) && stopKey(d.pin) && stopKey(d.start) && d.start !== d.pin) {
    t.detour = {kind:d.kind,start:d.start,pin:d.pin};
    if (stopKey(d.ref)) {
      t.detour.ref = d.ref;
      if (d.reached && o[d.kind+'End'] === d.pin) t.detour.reached = true;
    }
  }
  if (stopKey(o?.sent)) t.sent = o.sent;
  for (const kind of ['walk','street']) {
    const pin = o?.[kind+'Shared'];
    if (t[kind] && stopKey(pin) && pin !== t[kind] && pin !== o.origin) t[kind+'Shared'] = pin;
  }
  if (stopKey(o?.walkEnd)) t.walkEnd = o.walkEnd;
  if (stopKey(o?.streetEnd)) t.streetEnd = o.streetEnd;
  if (t.favorite && o.greeted === true) t.greeted = true;
  if (t.favorite && o.retraced === true) t.retraced = true;
  if (o?.returning === true && t.favorite && o.next === t.favorite && t[t.favorite+'Shared']) t.returning = true;
  return t;
}

export function canThankForSeat(seat, at) {
  return !!seat && !seat.thanked && at - seat.at >= 30000 && at - seat.at < 7 * TTL;
}

export function canWelcome(o, at) {
  return !!o?.favorite && !o.greeted && !o.fresh && o.next === o.favorite && at - o.at >= 60000;
}

// One thank-you can reach one neighbour, only after a local reunion.
export function reunion(p, place, at) {
  return !!place && p?.kindness?.place === place && !p.kindness.ready &&
    at - p.last >= 60000 && at >= p.kindness.at && at < p.kindness.until;
}

// One follow-up per promise, even after a save or a newer story arrives.
export function pendingNewsReply(p, place, at) {
  if (!p?.visits || !p.news?.length || !place || at - p.last < 60000) return;
  return p.news?.findLast(r => r.hold?.place === place && !r.hold.reported &&
    at - r.hold.at >= 60000 && at < r.until);
}

// Offer only the story that was discussed in this district. A later
// headline must not inherit permission for an earlier one.
export function privateStory(p,place,at,allowedOnly = false) {
  if (!place || !p?.news?.length) return;
  let candidate;
  for (const r of p.news) {
    const h = r.hold;
    if (!h?.reported || h.place !== place || r.hops >= MAX_HOPS || at >= r.until ||
        at < (h.changedAt ?? h.at + 60000)) continue;
    // An outstanding grant must always be available for cancellation.
    if (h.one === 'allowed') return r;
    if (!allowedOnly && (!h.one || h.one === 'cancelled')) candidate = r;
  }
  return candidate;
}

function restoreNews(r) {
  const {text,origin,hops,until,at,from,via,path} = r;
  const out = {text,origin,hops,until,at};
  if (!hops) return out;
  if (valid(from)) out.from = from;
  if (typeof via === 'string') out.via = brief(via);
  if (path) out.path = path;
  if (closeTie(r.tie)) out.tie = r.tie;
  const h = r.hold;
  if (valid(h?.place) && Number.isSafeInteger(h.at) && h.at >= at && h.at < until)
    out.hold = {place:brief(h.place),at:h.at,reported:h.reported === true};
  if (out.hold?.reported) {
    if (Number.isSafeInteger(h.changedAt) && h.changedAt >= h.at + 60000 && h.changedAt < until)
      out.hold.changedAt = h.changedAt;
    // Unknown or malformed permissions stay closed. Older saves have no grant.
    if (h.one) out.hold.one = out.hold.changedAt && ['allowed','cancelled','sent'].includes(h.one)
      ? h.one : 'received';
  }
  return out;
}

export function citizenMemory(snapshot, changed = () => {}, claim) {
  const people = new Map();
  // Compact per-body ledger, independent of the eviction order of the people.
  const arrivals = new Set(snapshot?.version === 1 && Array.isArray(snapshot.arrivals) ?
    snapshot.arrivals.slice(0,MAX_PEOPLE).filter(stopKey) : []);
  let visitors;
  function stamp(origin) {
    if (arrivals.has(origin) || arrivals.size >= MAX_PEOPLE) return false;
    arrivals.add(origin);
    return true;
  }
  const waiting = new Set();
  // One chance to appear for each invitation, one more for completing
  // the walk. An offscreen walker cannot claim repeated priority.
  const offered = new WeakMap();
  let latest = null, referral = 0;
  function retain(p) {
    people.delete(p.id);
    people.set(p.id,p);
    if (p.kindness?.ready) waiting.add(p.id);
    else waiting.delete(p.id);
    if (people.size > MAX_PEOPLE) {
      const oldest = people.keys().next().value;
      waiting.delete(oldest);
      people.delete(oldest);
    }
  }
  function ready(id, place, at) {
    const k = people.get(id)?.kindness;
    return k?.ready && k.place === place && k.ready <= at && k.until > at;
  }
  function hasLocal(place, at) {
    for (const id of waiting) {
      if (ready(id, place, at)) return true;
      if (people.get(id).kindness.until <= at) waiting.delete(id);
    }
    return false;
  }
  if (snapshot?.version === 1 && Array.isArray(snapshot.people)) {
    const sent = new Map(), picked = new Map();
    for (const p of snapshot.people.slice(-MAX_PEOPLE)) {
      if (!valid(p?.id) || p.id.startsWith('nsim:') || !Array.isArray(p.news)) continue;
      const news = p.news.filter(r => valid(r?.text) && Number.isFinite(r.until) &&
        valid(r.origin) && Number.isFinite(r.at) &&
        (!r.path || (Array.isArray(r.path) && r.path.length === r.hops && r.path.every(valid))) &&
        Number.isInteger(r.hops) && r.hops >= 0 && r.hops <= MAX_HOPS).slice(-3).map(restoreNews);
      const row = { id:p.id, visits:p.visits >>> 0, place:brief(p.place), previous:brief(p.previous), last:+p.last || 0, news };
      const k = p.kindness, tip = p.tip;
      if (valid(k?.place) && Number.isFinite(k.at) && k.until === k.at + TTL)
        row.kindness = { place:brief(k.place), at:k.at, until:k.until, ready:Number.isFinite(k.ready) ? k.ready : 0 };
      if (valid(tip?.via) && valid(tip.from) && valid(tip.place) && Number.isFinite(tip.at) && Number.isFinite(tip.until))
        row.tip = { place:brief(tip.place), via:brief(tip.via), from:tip.from, at:tip.at, until:tip.until, tie:tipKind(tip.tie), noticed:tip.noticed === true };
      if (valid(p.cheer?.place) && Number.isSafeInteger(p.cheer.at)) {
        row.cheer = witnessed(brief(p.cheer.place),p.cheer.at,p.cheer.tie);
        if (p.cheer.waved === true) row.cheer.waved = true;
      }
      if (Number.isSafeInteger(p.seat?.at) && p.seat.at >= 0) {
        row.seat = {at:p.seat.at, thanked:p.seat.thanked === true};
        if (p.seat.guided === true) row.seat.guided = true;
      }
      if (valid(p.freeze?.place) && Number.isSafeInteger(p.freeze.at) && p.freeze.at >= 0)
        row.freeze = {place:brief(p.freeze.place), at:p.freeze.at};
      if (row.freeze && tune(p.freeze.tune)) row.freeze.tune = p.freeze.tune.slice();
      const promise = restorePromise(p.promise);
      if (promise) row.promise = promise;
      const o = p.outing;
      if (stopKey(o?.origin) && routeKind(o.next) && Number.isSafeInteger(o.at)) {
        const t = trail(o);
        // A friend can give directions before our first outing with them.
        if ((valid(o.visited) || (t.detour && o.visited === '' && !o.fresh)) &&
            (o.next !== 'detour' || t.detour) &&
            (o.next !== 'reverse' || (t.favorite && t[t.favorite+'Shared'])))
          row.outing = {origin:o.origin,visited:brief(o.visited),next:o.next,at:o.at,
            fresh:o.fresh === true,repeat:o.repeat === true,...t};
        if (row.outing) {
          const a = t.sent, b = t.detour?.ref;
          if (a) sent.set(a,(sent.get(a) || 0)+1);
          if (b) picked.set(b,picked.has(b) ? null : t.detour);
          referral = Math.max(referral,a || 0,b || 0);
        }
      }
      retain(row);
      for (const r of news) if (!latest || r.until > latest.until) latest = r;
    }
    // Truncated or inconsistent saves must not link the wrong two guides.
    for (const {outing:o} of people.values()) {
      if (!o?.sent) continue;
      const detour = picked.get(o.sent);
      // An older second referral could block retracing a favorite forever.
      if (sent.get(o.sent) !== 1 || !detour || o[detour.kind+'Shared'] === detour.pin) delete o.sent;
    }
  }
  // A sender can have several friends who know the same next stop.
  // Resolve an active referral only when offering or accepting a walk.
  function pendingStop(o, kind, start, pin) {
    if (!o?.sent) return false;
    for (const {outing} of people.values()) {
      const d = outing?.detour;
      if (d?.ref === o.sent) return outing.origin === o.origin && d.kind === kind && d.start === start && d.pin === pin;
    }
    return false;
  }
  function save(id, patch) {
    const p = { id, visits:0, last:0, place:'', previous:'', news:[], ...people.get(id), ...patch };
    retain(p);
    changed();
  }
  function heard(id, now, text) {
    return people.get(id)?.news.findLast(r => r.at <= now && r.until > now && (!text || r.text === text));
  }
  function apply({ type, id, at, place, text, to, name, comforted, greeting, continuing, deferCheer, tie, action, origin, kind, pin, start, received, ref, here, notes }) {
    if (!valid(id) || !Number.isFinite(at) || !claim && id.startsWith('nsim:')) return null;
    if (typeof to === 'string' && to.startsWith('nsim:') !== !!claim) to = undefined;
    const p = people.get(id);
    if (type === 'stepSong') {
      const win = p?.freeze;
      if (!win || win.tune || win.at !== ref || win.place !== place || !tune(notes) ||
          !Number.isSafeInteger(at) || at < win.at || at < p.last || at - win.at >= 7 * TTL) return null;
      const freeze = {...win,tune:notes.slice()};
      save(id,{freeze});
      return freeze;
    }
    if (type === 'freezeWin') {
      if (!valid(place) || !Number.isSafeInteger(at) || at < 0 || at < p?.last || at <= p?.freeze?.at) return null;
      const freeze = {place:brief(place), at};
      save(id,{freeze});
      return freeze;
    }
    if (type === 'guideSeat') {
      if (!p?.seat || p.seat.at !== ref || p.seat.guided || p.seat.thanked ||
          !Number.isSafeInteger(at) || at < ref || at < p.last) return null;
      const seat = {...p.seat,guided:true};
      save(id,{seat});
      return seat;
    }
    if (type === 'seat' || type === 'thankSeat') {
      if (!Number.isSafeInteger(at) || at < 0 || at < p?.last) return null;
      const thanks = type === 'thankSeat';
      if (thanks ? !canThankForSeat(p?.seat,at) : at <= p?.seat?.at) return null;
      const seat = thanks ? {...p.seat,thanked:true} : {at,thanked:false};
      save(id,{seat});
      return seat;
    }
    if (type === 'rumour') {
      if (!valid(place) || !Number.isSafeInteger(at) || at < p?.last) return null;
      if (action === 'allowOne' || action === 'cancelOne') {
        const r = privateStory(p,place,at);
        if (!r || r.origin !== origin || r.at !== received || (r.hold.one && at <= r.hold.changedAt) ||
            (action === 'cancelOne') !== (r.hold.one === 'allowed')) return null;
        const hold = {...r.hold,one:action === 'allowOne' ? 'allowed' : 'cancelled',changedAt:at};
        save(id,{news:p.news.map(n => n === r ? {...n,hold} : n)});
        return hold;
      }
      const report = action === 'report';
      if (!report && action !== 'hold') return null;
      const r = report ? pendingNewsReply(p,place,at) : heard(id,at);
      if (!r?.hops || r.origin !== origin || r.at !== received || (!report && r.hold)) return null;
      const hold = report ? {...r.hold,reported:true,changedAt:at} : {place:brief(place),at,reported:false};
      save(id,{news:p.news.map(n => n === r ? {...n,hold} : n)});
      return hold;
    }
    if (type === 'outing') {
      if (!stopKey(origin) || !Number.isSafeInteger(at) || at < p?.outing?.at) return null;
      const prior = p?.outing?.origin === origin ? p.outing : null;
      if (action === 'waterway') {
        // Keep the original square, other walk and preference intact.
        const d = prior?.detour;
        if (!prior || prior.at !== ref || prior.favorite !== 'street' || prior.street !== start ||
            !stopKey(pin) || pin === origin || pin === start || prior.sent || prior.returning ||
            d && (d.kind !== 'street' || d.start !== start || d.ref) ||
            !(prior.next === 'street' || prior.next === 'detour' && d && d.pin === prior.streetEnd && d.pin !== pin)) return null;
        const detour = {kind:'street',start,pin};
        save(id,{outing:{...prior,detour,next:'detour',fresh:false,at}});
        return {next:'detour'};
      }
      if (action === 'askFriend') {
        // Verify the claim again after dialogue generation. Keep just the
        // two public pins, never the other contact's messages or identity.
        const other = people.get(to)?.outing;
        if (to === id || !branch(kind) || !stopKey(pin) || !stopKey(start) ||
            !other || other.origin !== origin || other.favorite !== kind || other[kind] !== start ||
            other[kind+'Shared'] === pin || pendingStop(other,kind,start,pin) || at < other.at || prior?.fresh ||
            pin === origin || pin === start || prior?.detour?.pin === pin) return null;
        // Two friends may recommend the same place. Match the introduction
        // across a reload without copying a name, contact ID or chat line.
        if (!Number.isSafeInteger(referral + 1)) return null;
        const detour = {kind,start,pin,ref:++referral};
        const guide = people.get(to);
        retain({...guide,outing:{...other,sent:detour.ref}});
        save(id,{outing:{...prior,origin,visited:prior?.visited || '',next:'detour',at,fresh:false,returning:false,detour}});
        return {next:'detour'};
      }
      if (action === 'share') {
        const other = people.get(to)?.outing, d = other?.detour;
        if (id === to || !branch(kind) || !ref || prior?.sent !== ref || d?.ref !== ref ||
            prior.fresh || prior.favorite !== kind || prior[kind] !== start || prior[kind+'Shared'] === pin ||
            other.origin !== origin || other.at > at || d.kind !== kind || d.start !== start ||
            d.pin !== pin || !d.reached || other[kind+'End'] !== pin) return null;
        const outing = {...prior,[kind+'Shared']:pin,at};
        delete outing.sent;
        delete outing.greeted;
        save(id,{outing});
        return {next:outing.next};
      }
      if (action === 'arrive') {
        if (!valid(place) || !routeKind(kind)) return null;
        if (kind === 'detour' && (prior?.next !== kind || prior.detour?.pin !== pin)) return null;
        if (kind === 'reverse' && (prior?.next !== kind || prior[prior.favorite+'Shared'] !== pin)) return null;
        const first = kind === 'first' && (claim || stamp)(origin);
        const t = trail(prior);
        if (t.returning && (kind !== t.favorite || pin !== t[kind])) delete t.returning;
        const key = kind === 'detour' ? t.detour.kind+'End' : kind;
        const repeat = kind === 'first' ? !!prior?.visited : stopKey(pin) && t[key] === pin;
        if (kind === 'detour') {
          t[key] = pin;
          if (t.detour.ref) t.detour.reached = true;
        }
        if (branch(kind) && stopKey(pin)) {
          if (!repeat) delete t[kind+'Shared'];
          if (!repeat && t.favorite === kind) { delete t.favorite; delete t.greeted; delete t.retraced; }
          t[kind] = pin;
        }
        save(id,{outing:{origin,visited:brief(place),next:kind,at,fresh:true,repeat,...t}});
        return {first};
      }
      if (action === 'retrace') {
        if (p?.promise?.phase === 'declined' || p?.promise?.style === 'quiet') return null;
        if (!prior || prior.retraced || prior.fresh || prior.at !== ref || prior.sent ||
            prior.returning || !branch(kind) || prior.next !== kind || prior.favorite !== kind ||
            !stopKey(pin) || prior[kind] !== pin || at - ref < 60000 || at - ref >= 7*TTL) return null;
        // A few steps toward the place are neither an arrival nor a new visit.
        save(id,{outing:{...prior,retraced:true}});
        return true;
      }
      if (action === 'prefer' || action === 'welcome') {
        const o = p?.outing;
        if (o?.origin !== origin || !branch(kind) || !stopKey(pin) || o[kind] !== pin) return null;
        if (action === 'welcome') {
          if (!canWelcome(o,at) || o.favorite !== kind) return null;
          // Seeing the guide again does not redirect a trip or reorder recent guides.
          save(id,{outing:{...o,greeted:true}});
          return {greeted:true};
        }
        const outing = {...o,favorite:kind,next:kind,at,fresh:false};
        delete outing.returning;
        if (o.favorite !== kind) { delete outing.greeted; delete outing.retraced; }
        save(id,{outing});
        return {next:kind};
      }
      if (p?.outing?.origin !== origin || (action !== 'notice' && !routeKind(action))) return null;
      if (action === 'detour' && (!prior.detour || prior.detour.pin !== pin)) return null;
      if (action === 'reverse' && (prior.returning || prior.next === action || !branch(kind) || prior.favorite !== kind ||
          !stopKey(pin) || prior[kind+'Shared'] !== pin || prior[kind] !== start)) return null;
      let next = action === 'notice' ? p.outing.next : action;
      const returning = (action === 'reverse' && here === true) ||
        (action === 'notice' && next === 'reverse' && prior.fresh && prior.favorite === kind && prior[kind] === pin);
      if (returning) next = kind;
      if (action === 'notice' && next === 'first' && branch(kind) &&
          p.outing.favorite === kind && p.outing[kind] === pin) next = kind;
      save(id,{outing:{...p.outing,next,at,fresh:false,returning}});
      return {next};
    }
    if (type === 'promise') {
      const promise = nextPromise(p,action,place,at);
      if (!promise) return null;
      // Only the successful answer can mark an onlooker. Replays cannot add another.
      if (action === 'answer' && valid(to) && to !== id && canWitness(people.get(to),at)) {
        retain({...p,promise});
        save(to,{cheer:witnessed(place,at,tie)});
      } else save(id,{promise});
      return promise;
    }
    if (type === 'talk') {
      if (p?.last >= at) return null;
      const visit = !p?.last || (!continuing && at-p.last >= 60000);
      const previous = visit ? p?.place : p?.previous;
      const patch = {};
      if (p?.cheer && (!deferCheer || at >= p.cheer.at + TTL)) patch.cheer = undefined;
      if (comforted && valid(place))
        patch.kindness = { place:brief(place), at, until:at+TTL, ready:0 };
      else if (greeting && reunion(p,place,at))
        patch.kindness = { ...p.kindness, ready:at };
      save(id,{ ...patch, previous:previous || '', visits:(p?.visits || 0) + Number(visit), last:at, place:brief(place) });
      // Credit the encounter once, even if replies finish out of order.
      return visit;
    }
    if (type === 'waveBack') {
      if (!canWaveBack(p,place,at)) return null;
      const cheer = {...p.cheer,waved:true};
      save(id,{cheer});
      return cheer;
    }
    if (type === 'notice') {
      const tip = p?.tip;
      if (!tip || p.visits || tip.noticed || tip.place !== place || at < tip.at || at >= tip.until) return null;
      save(id,{tip:{...tip,noticed:true}});
      return tip;
    }
    if (type === 'introduce') {
      if (!valid(to) || id === to || !valid(name) || !ready(id,place,at)) return null;
      const listener = people.get(to);
      if (!canWitness(listener,at)) return null;
      const tip = { place, via:brief(name), from:id, at, until:p.kindness.until, tie:tipKind(tie), noticed:false };
      const {kindness, ...source} = p;
      retain(source);
      save(to,{ tip });
      return tip;
    }
    let r, confidential;
    if (type === 'seed') {
      text = brief(text).trim();
      if (!text || heard(id,at,text)) return null;
      r = { text, origin:id, hops:0, until:at+TTL, at };
    } else if (type === 'share' || type === 'confide') {
      if (!valid(to) || id === to) return null;
      if (type === 'confide') {
        confidential = privateStory(p,place,at,true);
        if (!confidential || !closeTie(tie) || !Number.isSafeInteger(at) ||
            confidential.origin !== origin || confidential.at !== received) return null;
      }
      const src = confidential || heard(id,at,text);
      if (!src || (!confidential && src.hold) || src.hops >= MAX_HOPS || src.origin === to ||
          src.path?.includes(to) || heard(to,at,src.text)) return null;
      r = {text:src.text,origin:src.origin,until:src.until,from:id,via:brief(name),at,
        hops:src.hops+1,path:[...(src.path || []),id]};
      if (confidential) r.hold = {place,at,reported:true,one:'received'};
      if (closeTie(tie)) r.tie = tie;
      id = to;
    } else return null;
    const previous = people.get(id)?.news.filter(x => x.until > at) || [];
    // Do not evict an unexpired promise and then pass on the same story again.
    // If all three slots are protected, decline new stories until one expires.
    if (previous.length === 3) {
      const free = previous.findIndex(n => !n.hold);
      if (free < 0) return null;
      previous.splice(free,1);
    }
    if (type === 'seed') latest = r;
    // Spend a grant only after checking the listener's capacity and path.
    // Retain the sender first so a full journal cannot evict the promise.
    if (confidential) {
      const hold = {...confidential.hold,one:'sent',changedAt:at};
      retain({...p,news:p.news.map(n => n === confidential ? {...n,hold} : n)});
    }
    previous.push(r);
    save(id,{news:previous});
    return r;
  }
  const book = {
    // The guide is known only in this world. The anonymous first-visit
    // stamp belongs to the body, including after reconnecting or reloading.
    forCitizen(n) {
      if (!n?.sim?.nsim || claim) return book;
      if (!visitors) {
        const current = citizenMemory(null, undefined, origin => {
          if (visitors !== current || !stamp(origin)) return false;
          changed();
          return true;
        });
        visitors = current;
      }
      return visitors;
    },
    get visiting() { return visitors; },
    leaveCommunity() { visitors = null; },
    apply, heard, hasLocal, ready, pendingStop, recall:id => people.get(id), active:now => latest?.until > now ? latest.text : null,
    lastGuide(find) {
      let last = -Infinity, guide;
      for (const p of people.values()) if (p.outing?.at >= last) {
        const n = find(p.id);
        if (n) { last = p.outing.at; guide = n; }
      }
      return guide;
    },
    reunionPicker:(place,at,weekend,book) => reunionPicker(people,place,at,weekend,book,offered),
    snapshot:() => ({ version:1, people:[...people.values()],arrivals:[...arrivals] }),
  };
  return book;
}

// Remember a social connection, never the speaker's name, ID or words.
function witnessed(place,at,tie) {
  return closeTie(tie) ? {place,at,tie} : {place,at};
}

function canWitness(p,at) {
  return !p?.visits && !(p?.tip?.until > at) && (!p?.cheer || p.cheer.at + TTL <= at);
}

export function sawGreeting(p,place,at) {
  const w = p?.cheer;
  return !!w && !(p.tip?.until > at) && w.place === place && at >= w.at && at < w.at + TTL;
}

// Give the bystander a turn on a later visit. A chat can still explain
// the wave, even after the player has saved and returned.
export function canWaveBack(p,place,at) {
  return sawGreeting(p,place,at) && !p.cheer.waved && at - p.cheer.at >= 60000;
}

// One choice per street refresh, made only after a sidewalk position is free.
// The worker has already checked the hour, activity, chunk and population cap.
// Neither the worker nor the network needs access to a player's memories.
function reunionPicker(people, place, at, weekend, book, offered) {
  if (!place) return null;
  let ranks;
  function nominate(key,rank,bond) {
    if (typeof key !== 'string' || !key.startsWith('census:')) return;
    const id = Number(key.slice(7));
    if (!stopKey(id) || key !== 'census:'+id || ranks?.get(id)?.rank <= rank) return;
    if (bond) {
      const q = people.get(key)?.promise;
      if (bond.greeted || offered.get(bond.walk || bond) === walkStage(bond) || q?.style === 'quiet' && q.place === place) return;
    }
    (ranks ||= new Map()).set(id,{rank,bond});
  }
  for (const p of people.values()) {
    if (!p.id.startsWith('census:')) continue;
    const q = p.promise, tip = p.tip;
    let rank;
    if (canWave(q,place,at)) rank = q.phase === 'agreed' ? 0 : 3;
    // Seeing the wave and answering it are separate turns. On a later visit
    // keep a missed reply reachable behind fresh invitations, without waving again.
    else if (q?.place === place && q.wave && at - q.wave >= 60000 && promiseState(q,at) === 'due') rank = 1;
    else if (reunion(p,place,at)) rank = 1;
    else if (pendingNewsReply(p,place,at)) rank = 2;
    else if ((!p.cheer?.waved && sawGreeting(p,place,at)) || (tip && !tip.noticed && !p.visits &&
        tip.place === place && tip.at <= at && at < tip.until)) rank = 2;
    else continue;
    nominate(p.id,rank);
  }
  // The drawer has a separate, bounded book. A returned greeting is more
  // urgent than a walk, but an agreed meeting still comes first.
  for (const key in book) {
    const b = book[key]?.bond;
    if (!b) continue;
    const r = b.receipt, host = r && book[r.from]?.bond;
    if (r && key !== r.from && answeredPlan(r,host?.plan,place,at)) nominate(r.from,1,host);
    const w = b.walk || b;
    if (w.place === place && pendingVisit(b,at) && stopKey(b.at) && at - b.at >= 60000 &&
        (b.walked === true || walkInvitation(b)))
      nominate(key,2,b);
  }
  if (!ranks) return null;
  const checked = new Set();
  let chosen, household;
  return (rows, reserved) => {
    if (chosen) {
      // Preserve the weekend family outing within the same chunk. No extra slots.
      if (rows === chosen && household) {
        const relative = rows.find(r => r.household === household && !reserved.has(r.id));
        if (relative) return relative;
        household = null;
      }
      return;
    }
    if (checked.has(rows)) return;
    checked.add(rows);
    let best, score = Infinity;
    for (const r of rows) {
      const rank = ranks.get(r.id)?.rank;
      if (rank < score && !reserved.has(r.id)) {
        best = r;
        score = rank;
        if (!score) break;
      }
    }
    if (best) {
      const turn = ranks.get(best.id).bond;
      if (turn) offered.set(turn.walk || turn,walkStage(turn));
      chosen = rows;
      if (weekend) household = best.household;
    }
    return best;
  };
}

// Only on an answered greeting. Both people must be close to the bystander.
// The roster is the currently rendered set. There is no population lookup.
export function greetingWitness(memory, actors, speaker, player, at) {
  if (!canStop(speaker) || !sameLevel(speaker,player)) return;
  let closest, best = 4.5 ** 2;
  const dist = (a,b) => (a.x-b.x)**2 + (a.z-b.z)**2 + ((a.y ?? 0)-(b.y ?? 0))**2;
  for (const a of actors) {
    const n = a.npc;
    if (!n?.uuid || n.uuid === speaker.npc.uuid || !(n.age >= 19) || !canStop(a) ||
        a.talkT > 0 || a.activity === 'home_rest') continue;
    const d = Math.max(dist(a,speaker),dist(a,player));
    if (d < best && sameLevel(a,speaker) && sameLevel(a,player) && canWitness(memory.recall(n.uuid),at)) {
      best = d;
      closest = n.uuid;
    }
  }
  return closest;
}

// Only invoked at an actual meeting. Prefer a new story, never repeat it on a loop.
export function exchangeNews(memory, a, b, at) {
  if (!memory.active(at)) return null;
  for (const [speaker,listener] of [[a,b],[b,a]]) {
    const r = memory.apply({type:'share',id:speaker.uuid,to:listener.uuid,name:speaker.displayName,at,
      tie:introductionTie(speaker,listener)});
    if (r) return {speaker,listener,r};
  }
  return null;
}

// Called only for a real encounter. No extra pairing pass, public line or feed entry.
export function confideOnce(memory,a,b,place,at) {
  if (!place || !(a.npc?.age >= 19 && b.npc?.age >= 19) || !canStop(a) || !canStop(b) ||
      !sameLevel(a,b) || !((a.x-b.x)**2 + (a.z-b.z)**2 < 4.5**2)) return;
  for (const speaker of [a.npc,b.npc]) {
    const story = privateStory(memory.recall(speaker.uuid),place,at,true);
    if (!story) continue;
    const listener = speaker === a.npc ? b.npc : a.npc;
    const tie = introductionTie(speaker,listener);
    if (!closeTie(tie)) continue;
    const sent = memory.apply({type:'confide',id:speaker.uuid,to:listener.uuid,name:speaker.displayName,
      tie,at,place,origin:story.origin,received:story.at});
    if (sent) return sent;
  }
}

// Called only for an established conversation in the player's current district.
export function introduceNeighbour(memory, a, b, place, at) {
  if (!place || !a || !b) return;
  const speaker = memory.ready(a.uuid,place,at) ? a : memory.ready(b.uuid,place,at) ? b : null;
  if (!speaker) return;
  const listener = speaker === a ? b : a;
  return memory.apply({type:'introduce',id:speaker.uuid,to:listener.uuid,
    name:speaker.displayName,place,at,tie:introductionTie(speaker,listener)});
}

// One linear pass for a speaker and one for a listener, only on a social tick.
// Proximity proposes a pair. The normal encounter rules still decide if they talk.
export function localPair(memory, actors, place, at, range) {
  const free = a => canStop(a) && a.npc && !(a.talkT > 0) && a.activity !== 'home_rest';
  const speaker = actors.find(a => free(a) && memory.ready(a.npc.uuid,place,at));
  if (!speaker) return null;
  let best, priority = -1, distance = Infinity;
  const limit = range * range;
  for (const a of actors) {
    if (!free(a) || a.npc.uuid === speaker.npc.uuid) continue;
    const d = (speaker.x-a.x)**2 + (speaker.z-a.z)**2;
    if (!(d <= limit) || !sameLevel(a,speaker)) continue;
    const p = memory.recall(a.npc.uuid);
    if (!canWitness(p,at)) continue;
    // Only compare ties after the distance check. A close connection beats a
    // stranger, but never extends the meeting radius or overrides a cooldown.
    const tie = introductionTie(speaker.npc,a.npc);
    const score = tie === 'fam' ? 3 : tie === 'colleague' || tie === 'friend' ? 2 : tie === 'nb' ? 0 : 1;
    if (score < priority || (score === priority && d >= distance)) continue;
    best = a;
    priority = score;
    distance = d;
  }
  return best ? [speaker,best] : null;
}
