// Count actual mutual exchanges once, including a still-fresh visitor who
// was observed on the preceding sample. Never print IDs, profiles or places.
import { createInterface } from 'node:readline';
import { MindService } from '../../seoulsim/society/mind-service.mjs';
import { socialFacts } from '../../seoulsim/society/shared-voice.mjs';
import { preference } from '../../seoulsim/society/shared-work.mjs';
import { relationship } from '../../seoulsim/society/shared-ties.mjs';

const server = new MindService({ personaCorpusPath: null, hot: 64, cold: 10000 });
const pairs = new Map(), friends = new Set(), distance = new Set(), groups = new Map();
const follow = process.argv[2] === 'follow';
const togetherSince = new Map(), lasting = new Set(), metAgain = new Set();
const catchups = new Set();
const rememberedRupture = new Set(), returned = new Set(), resumed = new Set(), friendsAfter = new Set();
let lastSeconds = -1;
const inquiries = new Set(), seekers = new Set(), comparisons = new Set();
const stayed = new Set(), pursuing = new Set();
let visits = 0, exchanges = 0, contacts = 0, gatherings = 0, reunions = 0;
for await (const line of createInterface({ input: process.stdin })) {
  const [seconds, rows] = JSON.parse(line), t = seconds / 3600;
  if (!Number.isSafeInteger(seconds) || seconds <= lastSeconds) throw new Error('Expected increasing sample times');
  lastSeconds = seconds;
  const profiles = Object.fromEntries(rows.map(p => ['nsim:' + p.nsim + ':0', p]));
  await server.tick(t, Object.keys(profiles), profiles);
  // Count only an existing friendship, before speaking can raise trust.
  // Forgetting, decay or a rupture breaks the run. Only the offline
  // observer does this extra pass over the hot cache.
  const before = new Set();
  if (follow) for (const m of server.hot.values()) {
    for (const { peer } of m.bonds || []) {
      if (m.id >= peer) continue;
      const key = m.id + '/' + peer;
      if (!togetherSince.has(key)) continue;
      const other = server.hot.get(peer);
      if (other && relationship(m, peer, t)?.friend && relationship(other, m.id, t)?.friend) before.add(key);
    }
  }
  const round = server.socialTick(t, { seed: 42, maxPairs: 64 });
  visits += rows.length;
  contacts += round.pairs;
  gatherings += round.gatherings || 0;
  reunions += round.reunions || 0;
  for (const m of server.hot.values()) {
    if (m.circle?.at === t) {
      const trio = [m.id, m.circle.one, m.circle.two].sort().join('/'), day = Math.floor(t / 24);
      if (!groups.has(trio)) groups.set(trio, day);
      else if (groups.get(trio) < day) metAgain.add(trio);
    }
    if (m.workChoice?.at === t) (m.workChoice.stage === 'ask' ? inquiries : seekers).add(m.id);
    if (m.workChoice?.check === t) {
      seekers.add(m.id);
      comparisons.add(m.id);
    }
    if (m.workChoice?.check != null) {
      const choice = preference(m, t);
      if (choice) (choice === 'stay' ? stayed : pursuing).add(m.id);
    }
    const other = m.encounter;
    if (other?.at !== t || m.id >= other.peer) continue;
    const peer = server.hot.get(other.peer);
    const a = relationship(m, peer.id, t), b = relationship(peer, m.id, t);
    if (a?.last !== t || b?.last !== t) continue;
    exchanges++;
    // A later conversation between two former participants can matter
    // even when we never see all three together again. Count a trio once
    // if at least one speaker remembers that break during the exchange.
    if (follow) for (const [speaker, listener] of [[m, peer], [peer, m]]) {
      const c = speaker.circle;
      if (c && (c.one === listener.id || c.two === listener.id) &&
          socialFacts(speaker, t, server.hot)?.circleEvent === 'catchup') {
        catchups.add([speaker.id, c.one, c.two].sort().join('/'));
      }
    }
    const key = m.id + '/' + peer.id;
    if (!pairs.has(key)) pairs.set(key, new Set());
    pairs.get(key).add(Math.floor(t / 24));
    const avoiding = a.avoiding || b.avoiding;
    if (avoiding) distance.add(key);
    if (follow) {
      // A pair's all-time totals survive a reset. Evidence linking a
      // later friendship to this conflict ends as soon as either forgets.
      if (Math.min(a.days, b.days) === 1) rememberedRupture.delete(key);
      if (rememberedRupture.has(key)) {
        returned.add(key);
        if (!avoiding) {
          resumed.add(key);
          if (a.friend && b.friend) friendsAfter.add(key);
        }
      }
      if (avoiding) rememberedRupture.add(key);
    }
    if (a.friend && b.friend) {
      friends.add(key);
      if (!before.has(key)) togetherSince.set(key, t);
      if (t - togetherSince.get(key) >= 28 * 24) lasting.add(key);
    } else togetherSince.delete(key);
  }
}
console.log(JSON.stringify({
  seed: Number(process.argv[3]), arm: process.argv[2], visits, contacts, exchanges, distinctPairs: pairs.size,
  repeated: [...pairs.values()].filter(days => days.size > 1).length,
  ...(['wholesale', 'staggered'].includes(process.argv[2]) && {
    beforePairs: [...pairs.values()].filter(days => Math.min(...days) < 28).length,
    across: [...pairs.values()].filter(days => Math.min(...days) < 28 && Math.max(...days) >= 28).length,
  }),
  ...(follow && {
    friendsFourWeeksLater: lasting.size, metAfterAvoidance: returned.size, talkedAfterAvoidance: resumed.size,
    friendsAfterAvoidance: friendsAfter.size, triosOnMultipleDays: metAgain.size, triosWithCatchup: catchups.size,
  }),
  everMutualFriends: friends.size, everAvoided: distance.size, asked: inquiries.size, sought: seekers.size,
  compared: comparisons.size, stayed: stayed.size, pursuing: pursuing.size,
  circles: groups.size, gatherings, reunions,
}));
