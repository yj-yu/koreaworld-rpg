import { describe, interest } from './neighbor-voice.js';
import { bondStatus, needsSpace, conversationMood, seoulDay, sharedOrder, orderStop } from './bond-greeting.js';
import { greetingWitness, sawGreeting, privateStory, playerMeeting, greetingGain } from './citizen-memory.js';
import { promiseState } from './citizen-promise.js';
import { clearForChat, canStop, canPauseForChat, sameLevel, introductionTie, seeGuest } from './citizen-ties.js';
import { destinations, walkingPoint, selectedStop, outingReplies, outingTurn, friendWalk, askFriend, directionLabel,
  walkStory, reverseStart, reverseWalk, familiarStep, nextWaterway } from './outing.js';
import { previousCheckIn, checkInLines, homeWords, memoryLine, recallLine, promiseTurn, promiseHint, promiseReplies, rumourTurn, rumourReplies, discretionChoice } from './memory-lines.js';
// 시민 서랍(대화, 소문, 관계도), 브라우저 AI 선택, 시민으로 살아보기. 메인 번들 밖 모듈이라 JS 예산에 들지 않는다.
// src/npc/index.js가 템플릿을 읽은 뒤 불러오며, 필요한 함수와 상태(S, 게터와 세터)를 X로 넘긴다.
import { sayAt } from './speech-bubble.js';
import { isMeal } from '../lib/meal-options.js';
import { walletHolder, watchBody, STORE as BODY_STORE } from '../god/body-selection.js';
import { cityRules } from '../lib/city-rules.js';
import { trTpl, commuteAnchor, censusWorkplace } from './life-text.js';
import { slotReward, workPay, hourly, accrue, noteAdvance, paidIv, newWageDay, dayPaidH, NEAR_WORK } from './life-pay.js';
import { spotAt, placeAt, nearLeisure, prepareLifeControls } from './life-spawn.js';
import { resumeRecord } from './resume-spot.js';
export { nearLeisure, prepareLifeControls };
import { createLifeGoals, SHOP_KINDS } from './life-goal.js';
import { dailyNeeds, homeMealSlot, plannedMeal, sleepPeriod, syncDay, dayTurn, onlineHour, hourSeconds, lifeHour, lifeTravel, storedLifeHour, advanceLife } from './daily-life.js';
import { dialectHtml, DIALECT_CSS } from './dialect.js';
import { regionText, GIVEN, SUR } from './regional-citizen.js';
import { citizenAvatar } from './citizen-avatar.js';
import { canResume } from './named-citizen.js';
import { sunPhase } from '../lib/sun-times.js';
import { PARK_ACT, parksReady, loadParks, parkFor, parkOk, parkWx, parkDice, PARK_WHY } from './leisure-places.js';
import { skipStop, atWork } from './skip-stop.js';
import { isAway, skipCredits, awayNote, awayActs, awayPlanned, awayTask, lowNeed, LOW_TIP, goHome, homeNote, homeBound, durText } from './skip-away.js';
import { setGameDay, nextGameDay, gameDay, dayLabel, gameNow, realKey, carryDay, addDays } from '../lib/game-day.js';
import { planForDay } from './work-day.js';
import { enAsk, qEcho } from './en-intent.js';
import { isRestDay } from '../lib/kr-holidays.js';
const bondNames = {
  friendly:'반가운 이웃', trusted:'마음을 터놓는 사이',
  close:'서로 아끼는 친구', hurt:'마음이 상한 사이', cooling:'잠시 거리를 두는 중',
};
const meal = (k, h) => k === 'lunch_local' && h < 10 ? 'breakfast_local' : k === 'lunch_local' && h >= 16 ? 'dinner_local' : k; // 식사 칸 이름은 시각으로 (아침 10시 전, 저녁 16시 뒤)
const { round, max, atan2 } = Math, D = globalThis.document, pn = s => globalThis.__i18n?.person?.(s) ?? s; // 사람 이름은 이름표와 같은 로마자 (19차)
// A reply may finish after another one. Only a live, ordered exchange
// claims the encounter. The journal owns time and the actor owns proximity.
function rememberTalk(pAff, journal, actor, event) {
  if (!journal) return;
  const meeting = actor && playerMeeting(actor, event.at);
  const first = journal.apply({ type:'talk', ...event, continuing:meeting?.talked });
  if (first == null) return;
  if (meeting) meeting.talked = true;
  const gain = meeting ? greetingGain(meeting, .04) : .04;
  if (first) pAff.set(event.id, Math.min(1, (pAff.get(event.id) || 0) + gain));
}

// 직접 말을 건 때와 같은 몸의 관계, 기억 저장소를 쓴다. 들은 말과 실제 위치만 남긴다.
export function rememberGreeting({ pAff, getMem, addMem, saveMem, toLL, st, social, S, findAg }, me, peer, line) {
  const memory = getMem(peer), [lat, lon] = toLL(st.pos.x, st.pos.z);
  const at = Date.now();
  addMem(memory, `${peer.displayName} → ${me.displayName} “${line}”`, at, .65, lat, lon, ['p', 'greeting']);
  // A completed conversation counts as a meeting, never as a reply to
  // an invitation, a private confidence, or the player's promised words.
  rememberTalk(pAff, social?.journal.forCitizen(peer), findAg?.(peer.uuid),
    {id:peer.uuid, at, place:S.curGu, deferCheer:true});
  saveMem(peer);
}

// Consider known neighbours even when the population renderer changes.
// The same short-lived, in-person greeting can continue in the drawer
// or in an ordinary sidewalk exchange. Never send it as a phone reply.
function walkedHere(a,record,history,now) {
  const r = a?.walkBack;
  if (r && record && r.at <= now && r.at === record.walkHello && r.revision === record.bond?.revision &&
      bondStatus(record.bond,now) === 'close' && !(history?.last >= r.at) &&
      history?.promise?.style !== 'quiet' && history?.promise?.phase !== 'declined') return r;
}
const walkLine = r => `지난번에 ${r.place}에서 같이 걸었잖아요. 이쯤에서 발이 딱 맞았죠.`;

// Only scan the crowd at a decision. During a chat, recheck the chosen
// actor alone so a drawer interaction or a missed crossing takes priority.
export function autoContacts({ S, st, coll, social, bondBook, toX, toZ }, life) {
  const available = (a, crowd, now, partner) => {
    const id = a.npc?.uuid, p = st.pos;
    if (!id || S.open || S.ride?.ag || st.inCar || st.bike || st.onGround === false ||
        globalThis.__game?.traffic?.riding || !canStop(a) || !sameLevel(a,p) ||
        a.sit || a.cmp || a._escort || a._cp || a._rd || a.npc.syntheticChildCompanion ||
        Math.abs(a.x-p.x) > 2.6 || Math.abs(a.z-p.z) > 2.6 || !clearForChat(a,p,coll)) return false;
    const bond = bondBook?.[id]?.bond, history = social.journal.recall(id);
    if (needsSpace(bond,now) || history?.promise?.style === 'quiet' && history.promise.place === S.curGu ||
        history?.last && now - history.last < 60000 && !bond?.listened) return false;
    if (!crowd) return true;
    return !!(history?.visits || bond?.trust) && canPauseForChat(a,partner) &&
      (!coll?.kindAt || coll.kindAt(a.x,a.z) === 2);
  };
  return {
    retrace(c) {
      const guide = S.outingHost;
      if (!guide || !life || c.n !== life.n || guide.uuid === c.n.uuid ||
          !c.done || !['lunch_local','cafe_break','park_leisure'].includes(c.b[2]) ||
          c.rain || !(c.h >= 6 && c.h < 21) || S.open || S.ride || S.disposed ||
          st.mode !== 'walk' || st.bike || st.inCar || st.seat || !st.onGround) return;
      const id = guide.uuid, journal = social.journal.forCitizen(guide), person = journal.recall(id);
      const o = person?.outing, at = Date.now(), q = person?.promise;
      if (!person?.visits || !person.place || person.place !== S.curGu || !o?.favorite ||
          o.retraced || o.fresh || o.sent || o.returning || o.next !== o.favorite ||
          at - o.at < 60000 || at - o.at >= 7*86400000 || needsSpace(bondBook?.[id]?.bond,at) ||
          q?.style === 'quiet' || q?.phase === 'declined') return;
      // Social dates follow KST. A solo citizen can also have slept through
      // a simulated midnight since choosing the walk in this very body.
      const then = life.liked, day = life.done;
      const soloNight = !c.online && then?.at === o.at && then.id === id && then.day !== day;
      if (!soloNight && seoulDay(o.at) === seoulDay(at)) return;
      const t = familiarStep(destinations(guide),o,st.pos,coll,toX,toZ);
      if (!t) return;
      return {...t,name:guide.displayName,finish() {
        if (S.open || S.ride || S.disposed || S.outingHost !== guide || journal !== social.journal.forCitizen(guide) ||
            day !== life.done || st.mode !== 'walk' || st.seat || st.inCar || st.bike || !st.onGround ||
            needsSpace(bondBook?.[id]?.bond,Date.now()) ||
            !(Math.hypot(st.pos.x-t.x,st.pos.z-t.z) <= 3) || !(Math.abs(st.pos.y-t.y) < .8)) return;
        journal.apply({type:'outing',id,action:'retrace',at:Date.now(),ref:o.at,
          origin:o.origin,kind:o.favorite,pin:t.pin.key});
      }};
    },

    exchange(a, c) {
      const id = a.npc.uuid, b = bondBook?.[id]?.bond, h = social.journal.recall(id);
      const now = Date.now(), lapse = now - h?.last;
      const back = walkedHere(a,bondBook?.[id],h,now);
      if (back && !back.spoken) return ['여기 오니까 지난번 생각 안 나세요?',walkLine(back)];
      const week = 7 * 86400000, night = c.h >= 21 || c.h < 5;
      // Never assume a first-time passer knows us or that today's skies are clear.
      let opening;
      if (h?.visits && lapse > week) opening = '오랜만이에요!';
      else if (h?.visits && lapse < 60000) opening = '참, 한 가지 더요.';
      else if (b?.friends && c.rain) opening = '어, 비 맞고 오셨어요?';
      else if (b?.friends && night) opening = '이 시간에도 마주치네요. 집에 가는 길이에요?';
      else if (b?.friends) opening = '어, 반가워요! 잠깐 얘기할 시간 있어요?';
      else if (h?.visits) opening = h.place === S.curGu ? '이 길에서 또 뵙네요!' : '여기서도 뵙네요!';
      else opening = c.h >= 5 && c.h < 10 ? '안녕하세요. 일찍 나오셨네요.' : '안녕하세요. 잠깐 괜찮으세요?';
      // A completed face-to-face exchange advances the journal. Merely
      // opening a drawer or starting a conversation cannot spend a memory.
      const fresh = b && !b.greeted && now >= b.at && now-b.at < week && !(h?.last > b.at);
      const asked = fresh && b.friends && !b.walked && b.last;
      let reply;
      if (asked === 'askQuiet') reply = '옆에 있을게요. 말 안 하고 잠깐 쉬어도 돼요.';
      else if (asked === 'askCheer') reply = '지금도 잘하고 있어요. 우리 한 걸음씩 가요.';
      else if (asked === 'askJoke') reply = '저도 절전 모드예요. 웃을 힘만 남겨 뒀어요.';
      else if (fresh && b.last === 'cheer') reply = '그때 해 주신 말, 힘이 됐어요.';
      else if (fresh && b.last === 'quiet') reply = '가만히 들어 주는 사람이 있어서 다행이에요.';
      else if (fresh && b.last === 'joke') reply = '그 농담, 집에 가서도 생각날 것 같아요.';
      else if (fresh && b.walked) reply = '그날 같이 걸은 길, 혼자 걸으니까 더 길더라고요.';
      else if (c.rain && a.activity === 'cafe_break') reply = '저는 비 오는 날엔 창가 자리가 좋더라고요.';
      else if (c.rain) reply = '빗소리에 묻혀서요. 조금만 더 크게 말해 주실래요?';
      else if (a.activity === 'lunch_local' && c.h >= 10 && c.h < 16 &&
          (c.done && c.b?.[2] === 'lunch_local' || h?.visits && !(h.visits % 2)))
        reply = '점심 먹고 잠깐 걷는 게 제 낙이에요.';
      else if (a.activity === 'lunch_local') reply = c.h < 10 ? '아침엔 따끈한 국물이 제일이죠.' :
        c.h < 16 ? '이따가 어디서 점심 드실 거예요?' : '저녁은 드셨어요?';
      else if (night) reply = '밤에 걸으니까 같은 길도 달라 보여요.';
      else if (a.activity === 'cafe_break') reply = '이 근처에 조용히 앉을 만한 카페 아세요?';
      else if (a.activity === 'park_leisure' && h?.visits) reply = '걷다가 아는 얼굴을 만나면 괜히 반갑더라고요.';
      else if (h?.visits) reply = '요즘 어떻게 지내세요?';
      else reply = '이 근처 맛집 아세요?';
      return [opening, reply];
    },
    nearby() {
      const now = Date.now();
      const list = S.active.filter(a => available(a,false,now));
      for (const a of S.crowd) if (available(a,true,now)) list.push(a);
      return list;
    },
    includes(a) {
      const crowd = !S.active.includes(a);
      return (!crowd || S.crowd.includes(a)) && available(a,crowd,Date.now(),st.pos);
    },
  };
}

// 영수증은 욕구와 같은 몸의 저장 칸에만 둔다. 다시 접속해도 이미 끝낸 주문에는 보상을 다시 주지 않는다.
const activityName = {
  breakfast_local:'아침 식사', lunch_local:'점심 식사', dinner_local:'저녁 식사',
  cafe_break:'카페에서 휴식', social_chat:'이웃과 담소', errand_shop:'장보기',
};
const HM_ICON = { breakfast_local: '🍳', lunch_local: '🍜', dinner_local: '🍜', cafe_break: '☕', social_chat: '💬', errand_shop: '🛒', work_focus: '💼', commute_transit: '🚶', home_rest: '🏠', park_leisure: '🌳', rain_shelter: '☂', dog_walk: '🐕', exercise_run: '🏃', hike: '⛰', night_fountain: '🌙' };
// 장소 카드 한 줄의 짧은 일과 이름 (public/npc/npc-spawn.js 소개 카드와 같은 말)
// 18차 비평: 폰 장소 카드에서 일과 이름이 'Nei...'로 잘렸다. 카드 한 줄에는 짧은 이름 (이웃 수다 Chat, 장 보기 Groceries, 카페 Cafe)
const HM_NAME = { social_chat: '이웃 수다', errand_shop: '장 보기', cafe_break: '카페', commute_transit: '출퇴근길', work_focus: '일하는 중', home_rest: '귀가,쉬는 중', park_leisure: '산책', rain_shelter: '비 피하는 중', dog_walk: '반려견 산책', exercise_run: '운동', hike: '등산 가는 길', night_fountain: '밤 산책' };
// 지금 일과가 정해진 시각에 가야 하는 일인가: 일하는 중, 또는 일터로 가는 출근길 (퇴근길과 여가는 아님)
export const dutyNow = (n, b) => !!b && (b[2] === 'work_focus' || (b[2] === 'commute_transit' && b[3] !== 'home' && !(n?.plan || []).some(r => r[2] === 'work_focus' && r[1] <= b[0])));
// 18차 비평: 출퇴근 칸의 목표 역 (public/npc/life-text.js commuteAnchor). 역 목록은 처음 쓸 때 받는다
let STNS = null, stnP = null;
const loadStn = () => void (stnP ||= fetch(new URL('data/subway-stations.json', D.baseURI)).then(r => r.json()).then(j => { STNS = j.stations.map(s => ({ lat: s.lat, lon: s.lon, label: /역$/.test(s.name) ? s.name : s.name + '역' })); }, () => { stnP = null; }));
const commuteAt = (n, b) => (STNS || loadStn(), commuteAnchor(n, b, STNS));
const suggestions = {
  lunch_local:'{0} {1} 시간이에요. 근처에서 한 끼 먹을까요?',
  cafe_break:'{0} 잠깐 카페에 들를까요?',
  social_chat:'{0} 근처에 이야기 나눌 이웃이 있을까요?',
  errand_shop:'{0} 필요한 게 있으면 장을 볼까요?',
};
// A priced or social activity needs a receipt or a voluntary encounter.
// Other appointments, e.g. going to work, still finish on arrival.
export function meetsPlan(act, kind, items = []) {
  switch (act) {
    case 'social_chat': return kind === 'conversation';
    case 'cafe_break': return kind === 'cafe' && items.length > 0;
    case 'errand_shop': return ['conv','bakery','flower','book','mart','grocer','butcher','side'].includes(kind) && items.length > 0;
    case 'lunch_local': return items.some(name => isMeal(kind,name));
    default: return !kind;
  }
}
const LIFE_KEY = 'seoulworld-rpg.life.v1';
// An errand, a meal or a chat may happen nowhere near the default place
// on the schedule. Look around where it finished. After a manual trip or
// a reload, start where the player is, without travelling back for a reward.
export function localStay(life, b, x, z, place) {
  const k = b[0] + b[2];
  if (!life.done.has(k) || meetsPlan(b[2]) || homeMealSlot(b)) return;
  const last = life.rest;
  if (last?.day === life.done && last.k === k && Math.hypot(last.x-x,last.z-z) <= 55) return last;
  return life.rest = {day:life.done,k,x,z,label:place || '바로 이 근처'};
}
const orderSlot = b => JSON.stringify(b.slice(0, 4));
// 장보기 한 번인 휴일에 시각과 장소가 함께 바뀌어도 이미 결제하거나 중단한 한 건을 이어 쓴다.
// 저장을 불러올 때만, 대상이 분명할 때만 변환한다. 두 번 장보는 일과는 짐작해 합치지 않는다.
function restOrder(n, saved) {
  const shop = r => r[2] === 'errand_shop';
  const trips = n.plan.filter(shop);
  if (trips.length !== 1 || trips[0][3] !== 'shelter') return saved;
  const b = trips[0], base = n.planR?.filter(shop);
  if (base?.length !== 1 || base[0][3] !== 'home' || base[0][0] !== b[0] || base[0][1] !== b[1]) return saved;
  const slot = orderSlot(b);
  const previous = key => {
    if (typeof key !== 'string') return false;
    try {
      const r = JSON.parse(key);
      return Array.isArray(r) && r.length === 4 && shop(r) && r[3] === 'home' &&
        Number.isFinite(r[0]) && Number.isFinite(r[1]) && r[0] >= 0 && r[0] < r[1] && r[1] <= 24;
    } catch { return false; }
  };
  const matches = saved.slots.filter(previous), pending = previous(saved.pending?.slot);
  if (matches.length + Number(pending) !== 1 || saved.slots.includes(slot) || saved.pending?.slot === slot) return saved;
  return pending ? { ...saved, pending: { ...saved.pending, slot } }
    : { ...saved, slots: saved.slots.map(k => k === matches[0] ? slot : k) };
}
const orderWorld = g => g?.manifest?.worldId || 'seoulworld-rpg';
const orderDay = now => Math.floor((now + 9 * 36e5) / 864e5);
// Preserve the real KST day for older readers. Resuming an activity
// depends on the game date, even across a real midnight. Older saves
// kept the advanced date on the enclosing life record only.
function savedOrders(state) {
  const r = state?.autoOrders;
  return r && r.gd == null && state.gd ? { ...r, gd: state.gd } : r;
}
function sameOrderDay(r, now) {
  return Number.isInteger(r.day) && (r.gd == null ? r.day === orderDay(gameNow(now)) : r.gd === gameDay(now));
}
// 혼자 하기를 미래 날짜에 멈추고 함께하기로 돌아오면 두 날짜가 다를 수 있다.
// 같은 날짜는 한 번만 결제한다. 다른 날짜는 두 시계의 기록을 한 개씩만 남긴다.
function clockOrders(r, now, h, newDay = false) {
  if (!r || !newDay && sameOrderDay(r, now)) return r;
  const { otherClock, ...prior } = r;
  const other = otherClock?.uuid === r.uuid && otherClock?.world === r.world &&
    Array.isArray(otherClock?.slots) ? otherClock : null;
  const online = onlineHour() != null;
  const keep = [prior, other].find(o => o?.online === !online &&
    Number.isInteger(o.day) && Array.isArray(o.slots) && o.gd >= realKey(now));
  if (other && sameOrderDay(other, now)) return { ...other, otherClock: keep === prior ? prior : undefined };
  // 자정을 넘어도 잠시 멈춘 쪽의 결제는 지우지 않는다.
  if (keep) return { uuid: r.uuid, world: r.world, h, online, gd: gameDay(now),
    day: orderDay(now), slots: [], otherClock: keep };
  return null;
}
export function resumeOrders(life, g, h, now = Date.now()) {
  const state = g?.life?.state, newDay = !!life.orderSet && life.orderSet !== life.done;
  const saved = clockOrders(savedOrders(state) ?? life.beforeLifeLoad, now, h, newDay);
  life.orderSet = life.done; life.orders = life.beforeLifeLoad = null;
  if (newDay && state) delete state.autoOrders;
  // 함께하기에서 돌아오면 멈춰 있던 혼자 시계가 열두 시간 이상 이를 수 있다.
  // 날짜는 항상 확인하되 시각의 역행은 같은 시계에서만 자정으로 본다.
  const switched = typeof saved?.online === 'boolean' && saved.online !== (onlineHour() != null);
  if (!saved || saved.uuid !== life.n.uuid || saved.world !== orderWorld(g) || !sameOrderDay(saved, now) ||
      !Number.isFinite(saved.h) || !Number.isFinite(saved.clock ?? saved.h) ||
      (!switched && (saved.clock ?? saved.h) - h > 12) || !Array.isArray(saved.slots)) return;
  life.orders = restOrder(life.n, saved);
  if (newDay && state) state.autoOrders = life.orders;
  for (const row of life.n.plan) {
    // 종전 평일 휴무의 집 저녁은 식당 주문으로 저장했다. 같은 시각에 이미 낸 식비는 다시 받지 않는다.
    const paid = life.orders.slots.includes(orderSlot(row));
    if (paid || row[2] === 'dinner_local' && homeMealSlot(row) &&
        life.orders.slots.includes(orderSlot([row[0], row[1], 'lunch_local', 'home']))) life.done.add(row[0] + row[2]);
  }
}
// 구매와 주문 중단, 도착 완료를 같은 시민의 하루 일정에 기록한다.
// 주문 대기 중에는 구매나 완료를 기록하지 않는다. 다른 일정의 완료가 마지막 식사 시각을 바꾸지도 않는다.
export function markSlot(life, g, b, h, fx, now = Date.now()) {
  const slot = orderSlot(b);
  const orders = life.orders = clockOrders(life.orders, now, h) || {
    uuid: life.n.uuid, world: orderWorld(g), day: orderDay(now), h, slots: [],
  };
  if (orders.slots.includes(slot)) return false;
  if (fx) {
    if (orders.pending?.slot === slot && orders.pending.fx === fx) return false;
    orders.pending = { slot, fx };
  } else {
    orders.slots.push(slot);
    delete orders.pending;
  }
  orders.day = orderDay(now);
  orders.gd = gameDay(now);
  orders.clock = h;
  orders.online = onlineHour() != null;
  if (g?.life?.state) g.life.state.autoOrders = orders;
  return true;
}
export function recordOrder(life, g, b, h, shop, planned, now = Date.now()) {
  if (planned) markSlot(life, g, b, h, null, now);
  // 이어지는 koop:act가 욕구 변화와 함께 저장한다. 새로 시작하거나 저장을 불러오면 같은 칸이 함께 바뀐다.
  const orders = planned ? life.orders : clockOrders(life.orders, now, h);
  life.orders = g.life.state.autoOrders = {
    uuid: life.n.uuid, world: orderWorld(g), day: orderDay(now), gd: gameDay(now), h, online: onlineHour() != null, slots: orders?.slots || [],
    otherClock: orders?.otherClock, pending: orders?.pending, key: shop?.key, k: shop?.k, item: shop?.item[0],
  };
}

export function create(X) {
  const {
    S, T, ui, social, hvr, esc, cls, d2, f, H, el, fmtTpl, fmtClk, fmtA, HONORIFIC_REGISTERS, NemotronBridge, selectHonorificRegister,
    hashString, addMem, mkO, isKid, npkTrait, spkTp, planAt, cl, rd, ldJ, svJ, mkEl, NID, NK, NT, KEY, getKey, getMem, saveMem, chatMap,
    pAff, actIds, findAg, findNpc, noOcc, occOf, todOf, effW, effH, destFor, swFor, setNav, track, closeDrawer, setOpen, bump,
    stepSocialNow, refreshActive, poolFor, toLL, toX, toZ, atWalkingStop = d => d <= 38, drawerEl, tickerEl, promptEl, bub, st, env, onToast, show, dia,
  } = X;
  // 지방 말씨 줄 모양(npc/dialect.js)
  if (D?.head?.appendChild && !D.getElementById?.('npc-dia-css')) { const s = D.createElement('style'); s.id = 'npc-dia-css'; s.textContent = DIALECT_CSS + 'body.mb-touch #hud:not(.xp) #hud-me .hm-rl{display:none}'; /* 19차 비평: 폰 접힌 장소 카드에서 목적지가 \'6m → E, Me...\'로 잘렸다. 방향은 화살표만 두고 글자 칸을 목적지에 준다 */ D.head.appendChild(s); }
  let cfg = { ...ui.dc }, relIdx;
  const statTxt = () => { const t = hvr[0] + social._s[1], v = hvr[1] + social._s[2]; return f(15, [t, rd(100 - (t ? v / t * 100 : 0), 1)]); };
  const encV = e => [esc(e.aName), esc(e.bName), e.expectedRegister, HONORIFIC_REGISTERS[e.expectedRegister]?.nameKo || '', fmtA(e.affinity), e.diffused ? ui.f[2] : '', esc(e.reply)];
  // While indoors the street cast is frozen, often only a wall away.
  const present = id => S.room ? S.room.find(a => a.npc?.uuid === id && a.y > -1000) : findAg(id);
  const ctxFor = n => {
    const h = effH(), w = effW(), ag = present(n.uuid), sw = ag || swFor(n, h, w), tg = sw.target || n.anchors[planAt(n,h)?.[3]] || n.anchors.home;
    return mkO(14, [todOf(), h, w, ag?.guestScene ? meal(ag.activity,h) : ag?.activity || sw.activity || T?.sp.ra[sw.regime] || NID[2], tg.label, n.anchors.shelter.label || tg.label, sw.spawnTag, sw.weight, ...(ag ? toLL(ag.x, ag.z) : [rd(tg.lat, 4), rd(tg.lon, 4)])]);
  };
  const interFor = n => {
    // Default to this resident's real friends until the player chooses a voice.
    const friend = life?.n?.rel?.some(([id,k]) => id === n.uuid && k === 'f');
    const p = ui.ir[relIdx] || (friend && ui.ir.find(i => i.id === 'peer')) || ui.ir[0], b = pAff.get(n.uuid) || 0;
    const me = life?.n, nb = me && me.districtShort === n.districtShort ? .25 : 0;
    return { ...p, friend, age: me ? me.age : p.age ?? n.age, familiarity: cl((p.familiarity ?? .15) + b + nb, 0, 1), relation: b >= .5 && p.relation === NT[6] ? NT[7] : p.relation };
  };

  const exportJsonl = () => {
    const rows = [...social.feed, { type: T.soc.ev[3], ...social.diffusionReach(social.activeTopic, actIds()), edges: [...social.edges.values()] }];
    const u = URL.createObjectURL(new Blob(rows.map(r => JSON.stringify(r) + '\n')));
    mkEl('a', { href: u, download: ui.f[18] }).click(); setTimeout(() => URL.revokeObjectURL(u), 999); onToast?.(f(3, [rows.length]));
  };

  const inEarshot = actor => actor && canStop(actor) && st?.pos && sameLevel(actor,st.pos) &&
    (S.room ? S.room.includes(actor) && Math.hypot(actor.x-st.pos.x,actor.z-st.pos.z) < 2.1 :
      Math.hypot(actor.x-st.pos.x,actor.z-st.pos.z,actor.y-st.pos.y) < 4.5 && clearForChat(actor,st.pos,X.coll));
  function nearbyAdult(n) {
    const actor = n.age >= 19 && present(n.uuid);
    return inEarshot(actor) ? actor : null;
  }
  // Only the optional face-to-face choices load the social rules. Neither
  // the NPC's answer nor the player's words enter the relay or AI history.
  const personal = { book:X.bondBook || Object.create(null), get journal() { return social.journal; } };
  let visit;
  // A server can reuse another world's numeric agent IDs. Keep introductions,
  // promises and face-to-face choices together for this visit and body only.
  function memoriesFor(n) {
    if (!n?.sim?.nsim) return personal;
    if (!visit || visit.owner !== social.journal)
      visit = { owner:social.journal, journal:social.journal.forCitizen(n), book:Object.create(null) };
    return visit;
  }
  function leaveCommunity() {
    visit = null;
    for (const list of [S.active,S.crowd,S.room])
      for (const a of list || []) if (a.playerMeeting && a.npc?.sim?.nsim) a.playerMeeting = null;
    social.leaveCommunity();
    if (waiting?.id?.startsWith('nsim:')) waiting.release();
    if (S.outingHost?.sim?.nsim) S.outingHost = null;
    if (S.sel?.sim?.nsim) {
      if (S.open) closeDrawer();
      S.sel = session = tableReply = null;
    }
    if (S.ride?.n?.sim?.nsim) setNav(0);
    for (const map of [chatMap,pAff,saidF,goneTo])
      for (const id of map.keys()) if (id.startsWith('nsim:')) map.delete(id);
  }
  const localSelf = id => !!life?.n?.streetId && (id === life.n.streetId || id === life.n.uuid);
  const canContact = id => {
    if (!life?.n || life.n.uuid === id || localSelf(id) || S.disposed) return false;
    const n = findNpc(id);
    return n?.age >= 19 && !needsSpace(memoriesFor(n).book[id]?.bond,Date.now());
  };
  const checkIn = (n,now) => G()?.wishTalk?.(n.uuid) || previousCheckIn(getMem(n).entries,now);
  let lastCheckIn;
  let session, lastSession, hadBondButton, lastSpace, waiting, tableReply;
  // A walking guide can have an active agent too. Passengers cannot
  // meet pedestrians, but following directions still leaves us on foot.
  const onFoot = () => !S.ride?.boarded && !S.ride?.ag?.ab && !globalThis.__game?.traffic?.riding &&
    !st?.inCar && !st?.bike && (!st?.mode || st.mode === 'walk') && st?.onGround !== false;
  const onFootWith = (n,a) => !!a && n.uuid !== life?.n?.uuid && !localSelf(n.uuid) && onFoot();
  const canChat = (n,a) => !S.ride?.ag && onFootWith(n,a);
  // Offer a call only from the public stop this person actually occupies.
  // Leave time for a detour on foot and finding one another after arrival.
  function meetingSpot(id,until=24) {
    if (S.room) return;
    const a = findAg(id), n = a?.npc, h = effH(), row = planAt(n,h);
    const { book } = memoriesFor(n);
    if (!row || row[5] || row[3] !== 'leisure' || !['park_leisure','social_chat'].includes(row[2]) ||
        a.isCrowd || a.rehearsal || a.wt > 0 || X.coll?.kindAt?.(a.x,a.z,true) === 1 ||
        !canPauseForChat(a) || !canChat(n,a) || needsSpace(book[id]?.bond,Date.now())) return;
    const p = swFor(n,h,effW(),NK[27],n.districtShort).target;
    if (!p?.label || p !== n.anchors.leisure && p !== n.anchors.shelter) return;
    const x = toX(p.lon), z = toZ(p.lat);
    if (!(Math.hypot(a.x-x,a.z-z) < 25) || !st?.pos) return;
    const rate = hourSeconds()/(S.speedMult || 1);
    const end = Math.min(until,row[1],h+75/rate), seconds = (end-h)*rate;
    const walk = Math.hypot(st.pos.x-a.x,st.pos.z-a.z)/(1.4*(st.walkMul || 1));
    if (!(seconds >= 20 + 1.25*walk) || inEarshot(a)) return;
    // Keep this private to the current body and peer, in the ordinary
    // ten-memory window. Neither ringing nor accepting earns a memory.
    const entries = getMem(n).entries;
    const visits = entries.filter(e => e.tags?.[1] === 'meet');
    const last = visits.at(-1), again = last?.tags[2] === p.label;
    if (last && Date.now()-last.timestamp < 75000) return;
    const walked = again && entries.some(e => e.tags?.[1] === 'meetWalk' && e.tags[2] === p.label &&
      Date.now() >= e.timestamp && Date.now() - e.timestamp < 7*864e5);
    // Keep the same 75-second cap as a street invitation. Only accepting
    // the call pauses this actor; do not extend the original offer.
    return {name:p.label,x,z,start:row[0],end,again,wait(question,reply) {
      lx?.prioritize();
      a.wt = seconds;
      a.meetUntil = end;
      if (question) {
        const messages = chatMap.get(id) || [];
        // Keep the invitation visible, but never recall it as a topic of conversation.
        messages.push({r:3,t:question},{t:reply});
        chatMap.set(id,messages);
        saveMem(n);
      }
      const self = life, body = self?.n?.uuid;
      const canWalk = (now,b) => again && life === self && (row[1]-effH())*rate > 10 &&
        effW() !== NK[26] && bondStatus(b,now) === 'close' && !b.plan &&
        !(b.need && seoulDay(b.at) === seoulDay(now)) &&
        !(b.walk?.kind?.startsWith('ask') && !b.walked && now-b.walk.at < 7*864e5);
      const visit = {
        // The signed shop can close or stream out before the answer.
        order:() => again && life === self && bondStatus(book[id]?.bond,Date.now())==='close' &&
          sharedOrder(G(),body,id),
        onWay() {
          if (!canWalk(Date.now(),book[id]?.bond)) return false;
          const s = orderStop(visit.receipt,G()?.interact?.mealStops?.(a.x,a.z));
          return s && (s.x-a.x)*(a._tx-a.x)+(s.z-a.z)*(a._tz-a.z)>0 &&
            (row[1]-effH())*rate > 10+s.d/a.spd;
        },
        // Until both sides agree only the public landmark is shown. Guide
        // the last few metres on foot to the waiting person, not the pin.
        id,name:p.label,x:a.x,z:a.z,start:row[0],end,again,
        walked, regular:again && visits.at(-2)?.tags[2] === p.label,
        justNow:() => seconds - a.wt < 15,
        secondsLeft:() => Math.min(a.wt, (end-effH())*hourSeconds()/(S.speedMult || 1)),
        near:() => canChat(n,a) && nearbyAdult(n) === a && seeGuest(a,st.pos,X.coll),
        here:() => !S.disposed && findAg(id) === a && a.wt > 0 && canStop(a) && Math.hypot(a.x-x,a.z-z) < 25 &&
          effH() >= row[0] && effH() < end,
        met() {
          const now = Date.now(), b = book[id]?.bond;
          // Only an in-person answer at a repeat appointment, never a call,
          // preview, opening line or goodbye. Leave time for the next stop.
          if (visit.answered && waiting === visit && visit.here() && visit.near() && canWalk(now,b)) {
            const revision = b.revision, wave = a.meetTurn?.ack, tp = st.tpFrom;
            const offer = () => {
              a.afterMeet = {id,body,place:p.label,start:row[0],end:row[1],revision,request:visit.request,wave};
            };
            if (!visit.receipt) {
              if (!walked && now-last.timestamp < 7*864e5) offer();
            } else if (visit.request) {
              if (visit.order()?.row === visit.request.row && visit.onWay()) offer();
            } else if (visit.named) {
              // One more line in this same conversation. The phone has
              // already credited the meeting and released its navigation.
              tableReply = function follow(peer,text) {
                if (peer !== a || S.room || st.tpFrom !== tp || !visit.near() || !canPauseForChat(a) ||
                    book[id]?.bond?.revision !== revision || effH() < row[0] || effH() >= end ||
                    Date.now() < now || Date.now() - now > 75000) return;
                const named = visit.named, line = atSign(visit,text);
                if (visit.request) offer();
                else if (line && named === 'shop' && visit.named === 'dish') tableReply = follow;
                return line;
              };
            }
          }
          addMem(getMem(n), `${p.label}에서 약속을 지켰다.`, now, .8, p.lat, p.lon, ['p','meet',p.label]);
          saveMem(n);
          G()?.nationsim?.observe?.('meet');
        },
        release() {
          if (waiting !== visit) return;
          waiting = undefined;
          lx?.endMeeting();
          a.meetUntil = undefined;
          a.meetTurn = undefined;
          a.sight = undefined;
          // One beat for the goodbye, even if a bystander has just arrived.
          // This holds only automatic conversations, never the pedestrian.
          if (Math.hypot(st.pos.x-a.x,st.pos.z-a.z)<4.5) a.chatGap = 1.2;
          if (a.wt > 0 && a.wt <= seconds && canStop(a) && !a.st && !a.dgT) a.wt = Math.min(a.wt,.5);
          if (!S.disposed && S.open && S.sel === n) render();
        },
      };
      return waiting = visit;
    }};
  }
  const faceTalk = n => dispatchEvent(new CustomEvent('koop:face-talk',{detail:n.uuid}));
  const atMeeting = n => waiting?.id === n.uuid && waiting.here() && waiting.near();
  // Recognise the arrival before suggesting another plan. A reply from the
  // player still has to happen in person to complete the meeting.
  const menuLine = order => `${order.name}에서 ${order.dish} 드셨잖아요. 같이 앉았던 자리도 기억나요.`;
  const declineTable = '그럼 오늘은 여기서 얘기해요.';
  const compact = t => t.normalize('NFKC').trim().replace(/[.!?~。 ]+$/,'').replace(/\s/g,'').toLowerCase();
  function orderWhen(text) {
    const t = compact(text);
    const ko = /^(?:우리|내가|제가)?((?:지난|저)번(?:에|엔)?|오늘은?|지금은?|방금|이번엔?)(?:우리|내가|제가)?(?:[뭐뭘](?:먹었|시켰|마셨|주문했)|메뉴(?:가|는)?뭐였)(?:죠|지|어|어요|나요|더라)$/.exec(t);
    if (ko) return /^(?:지난|저)번/.test(ko[1]) ? 'last' : 'served';
    if (/^whatdid(?:we|i)(?:have|get|order|eat|drink)(?:lasttime|today)?$/.test(t)) return t.endsWith('lasttime') ? 'last' : 'served';
  }
  function noTable(text,order) {
    const t = compact(text).replace(/[,，]/g,''), place = compact(order.name).replace(/[,，]/g,'');
    return /^(?:아니(?:요|야)?|아뇨|취소|(?:오늘은)?안갈래요?|(?:괜찮아요|아니요)?다음에(?:요|가요|갈게요)?|no(?:thanks)?|maybenexttime|nottoday|nevermind)$/.test(t) ||
      (place && t.startsWith(place) && /^(?:말고|말구|대신)/.test(t.slice(place.length))) ||
      /^(?:다른(?:가게|카페|식당|데)|let['’]sgosomewhereelse)/.test(t);
  }
  function atSign(v,text) {
    const o = v.receipt;
    if (!o || v.order()?.row !== o.row) return;
    if (v.named && noTable(text,o)) return declineTable;
    if (orderWhen(text) === 'last') {
      v.named = 'dish';
      return menuLine(o);
    }
    // Match the whole invitation. A different shop or a negative
    // sentence containing this sign is not consent to go there.
    const q = compact(text).replace(/^그럼/,''), shop = compact(o.name);
    const back = v.named && (q.match(/^(?:거기|그곳|그가게)/)?.[0] ||
      q.match(o.sk==='cafe' ? /^(?:그때|지난번에)?(?:그|갔던)카페/ : /^(?:그식당|그밥집)/)?.[0]);
    const place = q.startsWith(shop) ? shop : back;
    const go = place && /^(?:에|로|으로)?(?:또|다시|같이|함께){0,2}(?:갈까요|갈래요?|가실래요|가볼까요|가자|가요|가죠)$/.test(q.slice(place.length));
    const there = v.named && (/^(?:(?:shallwe|canwe|let['’]s)go(?:back)?there(?:again)?|backthere)$/.test(q) ||
      o.sk === 'cafe' && /^(?:shallwe|canwe|let['’]s)go(?:back)?tothatcaf[eé](?:again)?$/.test(q));
    const label = o.name+' 다시 갈까요?';
    if (!go && !there && text !== v.ask && q !== 'backto'+shop &&
        q !== compact(globalThis.__i18n?.tr?.(label) || label)) return;
    if (!v.returning || !v.onWay()) return '지금은 거기까지 같이 걷기 어려워요.';
    v.request = o;
    if (v.named === 'dish') return '좋아요. 지난번처럼 나란히 걸어가요.';
    return `지난번엔 ${o.dish} 드셨죠? 같이 걸으면서 입구를 찾아봐요.`;
  }
  function welcome(text) {
    const rain = effW() === NK[26];
    if (text === ui.gr) {
      if (waiting.greeted) return;
      waiting.greeted = true;
      const receipt = waiting.receipt = waiting.order();
      if (receipt) {
        waiting.returning = waiting.onWay();
        waiting.ask = waiting.returning ? receipt.name+' 다시 갈까요?' : '지난번에 뭐 먹었죠?';
      }
      if (waiting.walked && !rain) return '지난번 산책 생각났어요. 저 금방 찾으셨어요?';
      if (waiting.regular) return rain ? '비가 와서 잘 안 보이던데, 저 금방 찾으셨어요?' :
        waiting.justNow() ? '벌써 오셨네요! 저 금방 찾으셨어요?' : '여기예요! 오늘은 저 찾기 쉬웠어요?';
      return waiting.again ? '이번엔 멀리서도 바로 알아봤어요! 또 여기서 만나네요.' :
        rain ? '여기예요! 오다가 비 많이 맞았어요?' : '여기예요! 오는 길은 괜찮았어요?';
    }
    const t = text.trim().replace(/[.!?~。！？ ]+$/, '');
    const meal = atSign(waiting,text);
    if (meal) return meal;
    if (waiting.returning && /^(?:안녕(?:하세요)?|또\s*왔어요|금방\s*찾았어요|hi|hello|I spotted you right away)$/i.test(t) &&
        waiting.order()?.row === waiting.receipt.row && waiting.onWay()) {
      waiting.named = 'shop';
      return `여기 오니까 같이 갔던 ${waiting.receipt.name} 생각이 나네요.`;
    }
    if (/^(?:요즘\s*|그동안\s*)?(?:잘\s*지냈(?:어요|어|죠)|어떻게\s*지내(?:세요|요)|how (?:are you|have you been))$/i.test(t))
      return rain ? '잘 지냈어요. 비 오는 날 이렇게 만나니까 더 반갑네요.' : '네, 잠깐 바람 쐬러 나왔어요. 그동안 어떻게 지냈어요?';
    if (/^(?:(?:(?:많이|오래)\s*)?기다렸(?:어요|어|죠)|did you wait long)$/i.test(t))
      return waiting.justNow() ? '저도 방금 자리 잡았어요.' : '지나가는 사람들 구경하다 보니 금방이던데요.';
    if (/^(?:(?:저|나|또|다시)\s*)?(?:왔(?:어요|어)|도착했(?:어요|어)|안녕(?:하세요)?|here I am|hi|hello|I['’]m here)$/i.test(t))
      return waiting.again ? '여기가 우리 단골 약속 장소가 되겠는데요?' : '와 줘서 고마워요. 얼굴 보니까 좋네요.';
    if (waiting.regular && /^(?:금방\s*찾았어요|I spotted you right away)$/i.test(t))
      return '저도요. 이젠 여기만 오면 저절로 두리번거리게 돼요.';
    if (/^(?:괜찮(?:아요|았어요)|잘\s*찾아왔어요|응|네|yes|yeah|I found my way|I['’]m okay)$/i.test(t))
      return '다행이네요. 이렇게 얼굴 보고 얘기하니까 좋죠?';
  }
  const button = (action,label) => `<button type="button" data-bond="${action}">${esc(label)}</button>`;
  async function chooseBond(target) {
    tableReply = null;
    const n = S.sel, { journal, book } = memoriesFor(n), action = target.dataset.bond;
    if (!n || S.disposed || !S.open || !el('st').contains(target)) return;
    if (action === 'back') { session = null; render(); return; }
    if (action !== 'open' && (session?.n !== n || session.journal !== journal)) { session = null; render(); return; }
    let rules = session?.rules;
    if (action === 'open') {
      target.disabled = true;
      target.textContent = '잠시만요…';
      try { rules = await import('./social-life.js'); }
      catch {
        target.disabled = false;
        target.textContent = '다시 말 걸기';
        return;
      }
    }
    if (!rules || S.disposed || !S.open || S.sel !== n || journal !== memoriesFor(n).journal || !el('st').contains(target)) return;
    const actor = nearbyAdult(n);
    if (!canChat(n,actor)) {
      session = null;
      onToast?.('가까이에서 다시 이야기해요.');
      render();
      return;
    }
    const hostId = action === 'pass' ? session.view.link?.from : book[n.uuid]?.bond?.receipt?.from;
    const host = hostId && present(hostId);
    const c = {id:n.uuid, age:n.age, support:session?.support, hostHere:!!host && !host.ab, self:life?.n?.uuid, near:true, place:S.curGu, at:Date.now(),
      outgoing:actor.b5?.[2] || 0, ...conversationMood(actor), raining:effW() === NK[26]};
    let response;
    if (action !== 'open') {
      const {ref,revision,link,resume} = session.view;
      response = rules.bondTurn(book,c,{id:c.id,action,ref,revision,resume,from:link?.from,planAt:link?.ref});
      if (response?.pin && host?.npc.uuid === response.pin) {
        const map = globalThis.__game?.map;
        if (map) {
          map.dest = {x:host.x,z:host.z,label:host.npc.displayName};
          closeDrawer();
          onToast?.('안부를 기다리는 분의 현재 위치를 지도에 표시했어요.');
          return;
        }
      }
      if (response?.note) {
        getMem(n);
        const source = book[response.from];
        book[response.from] = {...source,bond:response.note,t:c.at};
        saveMem(n);
      }
      if (response?.bond) {
        actor.bondLeave = true;
        if (actor.bondUntil && actor.gm === actor.bondUntil) actor.gm = actor.wv = actor.strollUntil = 0;
        if (action === 'invite' && rules.canWaitHere(actor)) actor.wt = 75;
        getMem(n);
        book[c.id] = {...book[c.id],bond:response.bond};
        if (response.affinity) pAff.set(c.id,cl((pAff.get(c.id) || 0)+response.affinity,0,1));
        saveMem(n);
        if (response.affinity > 0 || response.received) {
          life?.manual?.('conversation',[],n.displayName);
          faceTalk(n);
        }
        if (response.received) dispatchEvent(new CustomEvent('koop:act', {detail:{fx:'jeong',u:n.uuid,n:n.displayName,received:true}}));
      }
    }
    c.support = response?.support;
    const view = rules.bondMenu(book,c);
    session = view ? {n,journal,rules,view,support:c.support,line:response?.line || view.greeting,
      ask:response?.bond?.ask, name:view.link?.other === n.uuid && host?.npc.displayName} : null;
    if (!view) { hadBondButton = false; onToast?.('잠시 뒤에 다시 이야기해요.'); }
    render();
  }
  // Keep the ordinary conversation starters and their scroll position between ticks.
  let replies, lastOuting, lastWay, lastRoute, lastRumour, lastJournal, lastHeldStory, lastGreeting;
  const distanceTo = stop => {
    const end = stop?.via?.at(-1);
    if (end && st?.pos) return Math.hypot(end[0]-st.pos.x,end[1]-st.pos.z);
    const p = walkingPoint(stop);
    return p && st?.pos && toX && toZ ? Math.hypot(toX(p.lon)-st.pos.x,toZ(p.lat)-st.pos.z) : Infinity;
  };
  const atStop = (stop,route,o) => !!stop && o?.origin === route.first.key &&
    o.visited === stop.label && atWalkingStop(distanceTo(stop),undefined,undefined,stop.via?.at(-1));
  function render(q = '', ctxIn) {
    if (!ui || !S.open) return;
    const RD = ui.rd, at = social.activeTopic;
    if (S.sel) {
      const n = S.sel, c = ctxIn || ctxFor(n), ir = interFor(n), r = selectHonorificRegister(n, ir, ir), pf = pAff.get(n.uuid) || 0, rb = el(NK[2]), sb = el(NK[3]), kd = isKid(n);
      const { journal, book } = memoriesFor(n);
      if (relIdx == null) el(NK[8]).selectedIndex = ui.ir.findIndex(i => i.id === ir.id);
      const om = globalThis.__i18n?.on ? globalThis.__i18n.tr(occOf(n)) : occOf(n), hb = /* 21차: 구 이름과 한 글자 덩이라 'neighborhood Residents'로 조각 번역됐다 */ npkTrait(n).join(', '), ll = n.anchors.leisure?.label || c.placeLabel;
      const now = Date.now(), status = bondStatus(book[n.uuid]?.bond,now), relationship = bondNames[status];
      const space = status === 'hurt' || status === 'cooling';
      const D2 = { ...n, ...c, ...r, om, hb, ll, rb: kd ? T.ch.tag : relationship || (ir.friend ? ui.rn.f : RD.rel[pf >= .5 ? 2 : pf > .08 ? 1 : 0]), ...homeWords(n), rn: c.weather === NK[26] ? '☔ ' : '', ak: ui.ak[c.activity] || c.activity, rl: n.rel?.map(([u, k]) => ui.rn[k] + ' ' + findNpc(u)?.displayName).join(', ') || '-', hv: hvr[1] ? `⚠ ${rd(hvr[1] / hvr[0] * 100, 1)}%` : ui.f[20], tr: ui.tr[cfg.tier], st: statTxt() };
      // 하루 일과: 생활 시뮬레이션 시민은 집, 직장 이야기(persona)와 일정표를, 이름 있는 시민은 구운 일정표(plan)를 보여준다
      // 생활 시뮬 시민: 근처에 보이는 아는 사람(가족, 동료, 학교 친구, 이웃)과 오늘 만난 횟수 (npc-sim.js tick)
      D2.ties = [...new Set([...(n.ties || []).map(([m, k]) => m + '(' + (ui.tie?.[k] || k) + ')'), ...Object.entries(n.met || {}).map(([m, v]) => m + ' ' + v + '회 만남')])].slice(0, 4).join(', ') || '-';
      D2.routine = (n.plan || []).filter(p => p[2] !== 'home_rest').slice(0, 6).map(p => fmtClk(p[0]) + ' ' + (ui.ak[meal(p[2], p[0])] || p[2])).join(', ') || '-';
      D2.bio = n.sim ? n.persona : trTpl(ui.bio[kd ? 0 : noOcc(n) ? 2 : 1], D2, ['hl', 'll', 'housing_type', 'districtShort', 'workplace']); // 18차: 영어 화면에서 칸을 따로 옮김 (합친 소개 글이 통째로 남았다)
      { const D3 = globalThis.__i18n?.on ? { ...D2, displayName: pn(n.displayName) } : D2; for (const [k, t] of ui.tx) el(k).textContent = fmtTpl(t, D3); } /* 21차: 영어 화면에서 사람 이름이 지명 규칙으로 읽혀 '구재구'가 'Gujae-gu'가 됐다. 이름표와 같은 로마자 */
      el(NK[15]).className = NID[7] + (hvr[1] ? 'warn' : 'ok');
      const visit = atMeeting(n) ? waiting : null;
      const onR = S.ride?.n.uuid === n.uuid && !S.ride.m, onS = S.ride?.n.uuid === n.uuid && S.ride.m === 1;
      rb.style.display = kd || visit || S.room || !onR && (space || S.canBoard && !S.canBoard(findAg(n.uuid))) ? 'none' : '';
      const person = journal.recall(n.uuid), route = destinations(n), stop = selectedStop(route,person?.outing);
      cls(rb, 'on', onR); rb.textContent = fmtTpl(onR ? RD.btnOn : RD.btn, [(onR ? S.ride : findAg(n.uuid)?.rd || destFor(n)).l]);
      sb.hidden = !onS && !stop;
      sb.disabled = !onS && atStop(stop,route,person?.outing);
      cls(sb, 'on', onS); sb.textContent = sb.disabled ? `📍 ${stop.label} 도착` :
        fmtTpl(onS ? RD.sOn : RD.sBtn, [onS ? S.ride.l : stop?.label || '']);
      const lb = el('live'); if (lb) { lb.style.display = kd ? 'none' : ''; cls(lb, 'on', life?.n === n); lb.textContent = fmtTpl(LV[+(life?.n === n)], [globalThis.__i18n?.on ? pn(n.displayName) : n.displayName]); /* 23차: 'Live as Bangjae-myeon' 대신 이름표와 같은 사람 이름 로마자 */ }
      for (const action of [rb, sb, lb]) if (action) action.textContent = action.textContent.replace(/^[\p{Extended_Pictographic}\uFE0F\s]+/u, '');
      H(NK[21], ui.kv.map(([k, t]) => f(6, [k, esc(fmtTpl(t, D2))])).join(''));
      const news = journal.heard(n.uuid,Date.now());
      const memories = getMem(n).retrieve(mkO(31, [q || news?.text || c.placeLabel, Date.now(), c.lat, c.lon, 3]));
      const lines = memories.filter(x => !x.memory.tags?.includes('topic')).map(x => x.memory.text);
      if (news) lines.unshift(memoryLine(news));
      const promise = person?.promise;
      const hint = !space && promiseHint(promise,now);
      const near = nearbyAdult(n), here = onFootWith(n,near), offerBond = here && !S.ride?.ag;
      cls(drawerEl, 'at-table', !!(S.room && near?.table));
      const note = offerBond && !space && !visit && checkIn(n,now);
      if (session && (!offerBond || session.n !== n || session.journal !== journal)) session = null;
      const heldStory = here && privateStory(person,S.curGu,now);
      const options = promise && here ? promiseReplies(promise,now,S.curGu) : undefined;
      const rumour = rumourReplies(news,here && S.curGu);
      const outing = onS ? null : person?.outing;
      const way = stop && !onS && nextWaterway(route,outing,st?.pos || null);
      if (session) {
        if (session !== lastSession) {
          H('st', session.view.choices.map(v => button(v.action,v.label)).join('') + button('back','일상 대화'));
          el('st').scrollLeft = 0;
        }
      } else if (space) {
        if (lastSession || !lastSpace || hadBondButton !== offerBond)
          H('st', offerBond ? button('open','마음 나누기') : '');
      } else if (lastSession || lastSpace || hadBondButton !== offerBond || options !== replies || outing !== lastOuting || way !== lastWay || route !== lastRoute || rumour !== lastRumour ||
          heldStory !== lastHeldStory || lastJournal !== journal || visit !== lastGreeting || note !== lastCheckIn) {
        lastJournal = journal; lastHeldStory = heldStory;
        replies = options; lastOuting = outing; lastRoute = route; lastRumour = rumour;
        const away = outingReplies(route,outing);
        const invite = !onS && friendWalk(n,lastJournal,findNpc,true);
        const offer = !onS && friendWalk(n,lastJournal,findNpc);
        if (offer && !away.includes(offer.question)) away.unshift(offer.question);
        const ask = invite && `${invite.friend.displayName} 씨에게 묻기`;
        if (ask) away.unshift(ask);
        const story = !onS && walkStory(n,lastJournal,findNpc);
        const back = !outing?.returning && outing?.next !== 'reverse' && reverseStart(route,outing);
        const reverse = back && `${back.name}부터 걸을래요`;
        if (reverse) away.unshift(reverse);
        if (story) away.unshift(story.label);
        lastWay = way;
        if (way) away.unshift(way.ask);
        const starters = options && (promiseState(promise,now) !== 'kept' || promise.at >= outing?.at)
          ? [...options, ...away] : [...away, ...(options || [])];
        if (rumour) starters.push(...rumour);
        if (heldStory) starters.unshift(heldStory);
        if (stop && !onS && !way) { starters.push(RD.sAsk); loadLG(); if (!parksReady()) loadParks(); } // 25차: 대답할 때 둘레 식당, 공원 자료가 있게
        starters.push(...ui.st);
        const buttons = starters.map(s => {
          if (s === story?.label) return `<button type="button" data-walk-story="${story.ref}">${esc(s)}</button>`;
          if (s === reverse) return `<button type="button" data-walk-back="${back.key}">${esc(s)}</button>`;
          if (heldStory && s === heldStory) return `<button type="button" data-confide>${esc(discretionChoice(heldStory).label)}</button>`;
          if (s === ask) return `<button type="button" data-walk-friend>${esc(s)}</button>`;
          if (s === offer?.question) return `<button type="button" data-walk-here>${esc(s)}</button>`;
          const label = s === way?.ask ? s : directionLabel(route,outing,s);
          return label ? `<button type="button" data-walk-to="${esc(s)}">${esc(label)}</button>` : f(14,[esc(s)]);
        });
        if (offerBond) buttons.splice(1,0,button('open','마음 나누기'));
        if (note) buttons.unshift(`<button type="button" data-check-in>${esc(checkInLines(note)[0])}</button>`);
        lastCheckIn = note;
        if (visit) {
          const answer = visit.regular ? '금방 찾았어요!' : visit.again ? '또 왔어요!' :
            effW() === NK[26] ? '괜찮아요.' : '잘 찾아왔어요!';
          buttons.unshift(...[answer, visit.ask || '오래 기다렸어요?'].map(s => `<button type="button" data-meet="${esc(s)}">${esc(s)}</button>`));
        }
        H('st', buttons.join(''));
        el('st').scrollLeft = 0;
      }
      hadBondButton = offerBond; lastSession = session; lastSpace = space; lastGreeting = visit;
      if (hint) lines.unshift(hint);
      H(NK[20], lines.slice(0,3).map(line => f(7,[0,esc(line)])).join(''));
      const ec = el(NK[19]);
      const messages = (chatMap.get(n.uuid) || []).map(m => f(10, [(m.r ? ' user' : '') + (m.o ? ' old' : ''), (m.d || '') + esc(m.t), '']));
      if (session) {
        const tag = session.name ? `${session.name} 씨에게 돌아가기` : D2.rb;
        const line = esc(session.line) + (session.ask ? '<br>' + esc(session.view.greeting) : '');
        messages.push(f(10,['',line,f(11,[esc(tag)])]));
      }
      ec.innerHTML = '<div class="npc-transcript">' + messages.join('') + '</div>'; ec.scrollTop = ec.scrollHeight;
    }
    const r = social.diffusionReach(at, actIds()), sp = el(NK[6]), svg = el(NK[18]), pos = new Map(), C = ui.zc;
    H(NK[16], f(23, [S.modeLbl, fmtClk(effH()), S.active.length + S.crowd.length, social.edges.size, r.reached, r.total || S.active.length, S.curGu || S.active[0]?.npc.districtShort || T.pr.d.dist]));
    H(NK[17], social.feed.length ? social.feed.slice(0, 6).map(e => f(8, encV(e))).join('') : ui.f[9]);
    cls(el(NK[5]), 'on', S.rainShock); sp.disabled = onlineHour() != null; sp.textContent = fmtTpl(NT[1], [S.speedMult]); cls(sp, 'on', S.speedMult > 1);
    if (!svg) return;
    let out = ui.f[26];
    for (const a of S.active) pos.set(a.npc.uuid, [rd(90 + cl((a.x - S.lastPX) * .72, -76, 76), 1), rd(48 + cl((a.z - S.lastPZ) * .36, -36, 36), 1), a]);
    for (const e of social.edges.values()) { const p = pos.get(e.a), q2 = pos.get(e.b); if (p && q2) out += f(27, [p[0], p[1], q2[0], q2[1], e.sharedTopics?.length ? C.tp : C.e, rd(.7 + cl((e.affinity + 1) * .9, 0, 1.8), 1)]); }
    for (const [u, [px, py, a]] of pos) {
      const s = S.sel?.uuid === u, c = a.talkT > 0 ? C.t : a.specT > 0 ? C.r : at && social.hasTopic(u, at) ? C.tp : (C[a.zone] || C[NT[4]]);
      out += f(28, [px, py, s ? 4.4 : 3.2, c, s ? C.s : C.d, s ? 1.4 : .8, esc(a.npc.displayName), esc(u)]);
    }
    svg.innerHTML = out;
  }

  const injectTopic = (raw, quiet, source) => {
    const n = source || S.sel || S.nearest?.npc || S.active[0]?.npc, txt = (raw || T?.soc.tp[0] || '').trim(), c = n && txt && ctxFor(n);
    const ev = c && social.injectTopic(n, txt, mkO(32, [getMem(n), c.lat, c.lon, c.placeLabel]));
    if (!ev) return null;
    !quiet && onToast?.(f(4, [n.displayName, spkTp(ev.topic)])); stepSocialNow(8, 10); render(ev.topic); return ev;
  };

  const actF = [closeDrawer, exportJsonl, () => S.sel && el(NK[2]).style.display !== 'none' && setNav(S.sel), () => S.sel && setNav(S.sel, 1), () => injectTopic(el(NK[22])?.value),
    () => { S.rainShock = !S.rainShock; st?.pos && refreshActive(st.pos.x, st.pos.z, todOf(), effW()); onToast?.(f(5, [S.rainShock ? 'ON' : 'OFF'])); render(); },
    () => { if (onlineHour() != null) return; S.speedMult = S.speedMult < 10 ? 10 : S.speedMult < 60 ? 60 : 1; S.simClockH = S.speedMult > 1 ? effH() : null; render(); }];
  drawerEl.onclick = ({ target: t }) => {
    if (t.dataset?.checkIn != null) {
      const n = S.sel;
      if (S.open && n && canContact(n.uuid) && lastCheckIn && lastCheckIn === checkIn(n,Date.now()) &&
          !atMeeting(n) && canChat(n,nearbyAdult(n))) void sendUtterance(checkInLines(lastCheckIn)[0]);
      else render();
      return;
    }
    if (t.dataset?.meet) {
      const v = waiting;
      if (!S.open || !S.sel || !el('st').contains(t) || !atMeeting(S.sel) || v.sending) return;
      if (t.dataset.meet === v.ask && v.order()?.row !== v.receipt.row) {
        lastGreeting = v.ask = v.receipt = null;
        return render();
      }
      v.sending = true;
      void sendUtterance(t.dataset.meet).finally(()=>v.sending=false);
      return;
    }
    if (t.dataset?.bond) return void chooseBond(t);
    if (t.dataset?.walkStory && S.sel) {
      const story = walkStory(S.sel,memoriesFor(S.sel).journal,findNpc);
      if (story && story.ref === Number(t.dataset.walkStory)) openDrawer(story.friend.uuid,story);
      return;
    }
    if (t.dataset?.walkBack && S.sel) {
      const back = reverseStart(destinations(S.sel),memoriesFor(S.sel).journal.recall(S.sel.uuid)?.outing);
      if (back && back.key === Number(t.dataset.walkBack)) void sendUtterance(`${back.name}부터 걸을래요`);
      return;
    }
    if (t.hasAttribute?.('data-confide') && S.sel && lastHeldStory) {
      const choice = discretionChoice(lastHeldStory);
      return void sendUtterance(choice.label,false,null,choice);
    }
    if (t.dataset?.walkTo) return void sendUtterance(t.dataset.walkTo);
    if (t.hasAttribute?.('data-walk-here') && S.sel) {
      const offer = friendWalk(S.sel,memoriesFor(S.sel).journal,findNpc);
      if (offer) void sendUtterance(offer.request,false,offer);
      return;
    }
    if (t.hasAttribute?.('data-walk-friend') && S.sel) {
      const invite = friendWalk(S.sel,memoriesFor(S.sel).journal,findNpc,true);
      if (invite) openDrawer(invite.friend.uuid,invite);
      return;
    }
    const nd = t.closest?.(NID[9]); if (nd) return void selectCitizen(findNpc(nd.dataset.u));
    const idx = NK.indexOf(t.id?.slice(3));
    if (t === drawerEl) closeDrawer(); else if (t.id === 'ni-live') liveAs(S.sel); else if (idx >= 0 && idx < 7) actF[idx](); else if (t.tagName === 'BUTTON' && t.closest(NID[8])) void sendUtterance(t.textContent);
  };
  drawerEl.onchange = ({ target: { id, value: v } }) => {
    const k = id.slice(3), tv = v.trim();
    if (k === NK[7] && v === '@all') {
      // Expanding the roster must not start a second conversation or clear the draft.
      if (S.open && S.sel) {
        citizenList(S.sel, true);
        el(NK[7]).value = S.sel.uuid;
        el(NK[7]).focus?.();
      }
    } else if (k === NK[7]) selectCitizen(S.outingHost?.uuid === v ? S.outingHost : findNpc(v));
    else if (k === NK[8]) { relIdx = +v; render(); }
    else if (k === NID[6]) try { tv ? (sessionStorage[KEY] = tv) : sessionStorage.removeItem(KEY); } catch {}
    else { cfg[k.slice(2)] = tv || cfg[k.slice(2)]; if (k === NK[9]) { if (v > NID[3]) el(NID[5]).value = cfg.endpoint = ui.dc[NK[v === NID[4] ? 10 : 11]]; el('c-model').value = cfg.model = ui.dc[v === LM ? 'wm' : 'model']; lmPick(v === LM); render(); } else if (k === 'c-model' && cfg.tier === LM) lmPick(1); }
  };
  drawerEl.onsubmit = e => { e.preventDefault(); const i = el(NK[23]), v = i?.value.trim(); if (v) { i.value = ''; void sendUtterance(v); } };

  // 시민으로 살아보기: 고른 시민의 모습, 나이, 동네로 바꾸고 그 사람의 하루 계획(routines.json)을 따라 산다.
  // 게임 시계는 실제 90초에 1시간씩 흐르고, 계획 블록의 장소에 닿으면 보상을 받는다. 다른 시민은 그 나이에 맞춰 말을 건다.
  let life = null, LV, chosen = false;
  const lifeKey = KEY + '.life', G = () => globalThis.__game, todIdx = (h, la, lo) => SKY_I[sunPhase(h, la, lo)]; // 그 날, 그 자리의 실제 해 뜨고 지는 시각으로 하늘 (겨울 17시면 노을, 여름 19시도 낮)
  const SKY_I = { noon: 0, sunset: 1, night: 2, morning: 3 };
  let lx = null, lxP = null;
  const WT = '💳 자리 비운 사이 {n} 씨의 통장: 월급 +{i}, 저축 -{s}, 생활비 -{o} (추정)', WTD = '💳 자리 비운 사이 {n} 씨의 통장: 월급 +{i}, 저축에서 꺼낸 돈 +{s}, 생활비 -{o} (추정)', WT0 = '💳 자리 비운 사이 {n} 씨가 생활비로 {o}를 썼어요 (추정)', WA = '(깃들어 사는 동안 먼저 받은 {v} 뺌)';
  // 신과 몸 (public/god/body.js): 깃들면 욕구, 지갑, 연락처, 집, 관계가 그 시민의 것으로 바뀌고, 돌아오면 나의 캐릭터('me') 것으로 돌아온다
  watchBody();
  const BP = import(/* @vite-ignore */ new URL('god/body.js', D.baseURI).href).catch(() => null);
  let request = 0;
  const playable = n => n?.uuid && !isKid(n) && n.plan?.length && n.anchors?.home && !String(n.uuid).includes(':fam:');
  // 20차 비평: 다시 불러오면 깃든 사람, 자리, 시각을 다 잃었다. 깃든 동안 5초마다, 탭을 숨기거나 닫을 때 이어하기 칸을 적는다
  //   (index.html이 12시간 안의 칸이면 첫 단추를 '이어서 살기'로 바꾸고 npc-spawn.js가 그 시각, 그 자리로 다시 깃든다)
  const CONT_KEY = 'seoulworld-rpg.cont.v1', NEED_KEY = 'seoulworld-rpg.needs.v1';
  setGameDay(ldJ(LIFE_KEY, {})?.gd, 1); // 31차: 지금 몸의 게임 날짜 (생활 모듈이 오기 전에도 일과와 요일이 그 날짜를 따른다)
  const hereGu = () => (S.curGu === life.leftGu ? '' : S.curGu); // 옮긴 직후에는 앞 자리의 동네 이름이 남아 있다
  // 26차 비평: 옮기는 동안(길게는 45초) 아무것도 적지 않았다. 옮기는 중에는 가는 자리를 적는다 (resume-spot.js)
  const contRec = () => !life || S.disposed ? null : resumeRecord(life, G()?.st?.pos, { toLL, gu: hereGu(), h: storedLifeHour(S.simClockH ?? effH()) });
  const saveCont = () => { try { const r = contRec(); if (r && walletHolder()) svJ(CONT_KEY, r); } catch {} };
  // 시작 화면의 '이전 인물' (who-deck.js): 깃들 때, 떠날 때, 탭을 닫을 때 그 사람을 적는다
  let deck = null;
  const deckP = import(/* @vite-ignore */ new URL('npc/who-deck.js', D.baseURI).href).then(m => (deck = m)).catch(() => null);
  const keepLife = () => { try {
    const n = life?.n, r = deck && n && walletHolder() && contRec();
    if (!r) return;
    const bs = globalThis.__bootSpawn, home = n.anchors.home?.label || n.districtShort || n.region || '';
    deck.remember({ a: n.age, s: +/여/.test(n.sex), o: n.occupation || '', p: [n.province && !home.startsWith(n.province) ? n.province : '', home].filter(Boolean).join(' '), ...(bs?.u === n.uuid && bs.who), ...r });
  } catch {} };
  // 미리 찍어 둔 얼굴이 없는 사람(길에서 깃든 사람, 내 이름의 시민)은 게임이 한가할 때 작은 사진을 한 장 남긴다
  const keepFace = async mine => {
    await new Promise(r => setTimeout(r, 12e3)); await deckP;
    const row = deck?.past().find(p => p.u === mine.n.uuid), a = G()?.avatar;
    if (life !== mine || !row || row.deck || !mine.n.local && row.img || !a?.realistic || D.hidden) return;
    const big = mkEl('canvas'), small = mkEl('canvas'); big.width = 240; big.height = 300; big.hidden = true; small.width = 120; small.height = 150;
    a.drawIdPhoto(big, G().renderer);
    for (let i = 0; i < 40 && big.hidden; i++) await new Promise(r => setTimeout(r, 250));
    if (life !== mine || big.hidden) return;
    small.getContext('2d').drawImage(big, 0, 0, 120, 150); deck.remember({ u: mine.n.uuid, img: small.toDataURL('image/webp', .8) });
  };
  // T 키, 시계 누르기, 하늘 바꾸기 메뉴는 모두 env.cycleTod 를 부른다: 깃든 동안은 그 사람의 시계를 앞당긴다 (skipBand)
  if (env && !env.__skipT) { const c0 = env.cycleTod; env.__skipT = 1; env.cycleTod = (...a) => skipBand() ?? c0.apply(env, a); }
  let contT = 0; // lifeStep이 5초마다 부른다 (따로 타이머를 두지 않음)
  const saveLeave = () => { saveCont(); keepLife(); };
  globalThis.addEventListener?.('pagehide', saveLeave); D.addEventListener?.('visibilitychange', () => { if (D.hidden) saveLeave(); else void catchUp(); });
  // A second tab switched citizens and came back to the one shown here,
  // or was closed. Read its save in place: this page is never reloaded and
  // a stale tab would otherwise refuse wages, purchases and saving for good.
  // A different citizen is adopted only when the player picks one (liveAs).
  async function catchUp() {
    if (S.disposed || D.hidden || walletHolder()) return;
    const body = await BP;
    if (!body || S.disposed || walletHolder()) return;
    try {
      const id = body.current();
      if (life) { if (id === life.n.uuid) await liveAs(life.n, 1); }
      else if (id === 'me') body.switchTo('me', null, {});
    } catch {}
  }
  globalThis.addEventListener?.('storage', event => { if (event.key === BODY_STORE) void catchUp(); });
  async function liveAs(n, quiet, hr, arrival) {
    if (arrival) arrival.life = null;
    if (n && !playable(n)) return;
    // Server A and server B can both have citizen 44. Slot ownership
    // includes the world instance, even while waiting for a bill to close.
    const visitor = n?.sim?.nsim && n;
    if (visitor) {
      const uuid = X.visitingId?.(visitor);
      if (!uuid) return;
      if (uuid !== n.uuid) n = { ...visitor, streetId:visitor.uuid, uuid };
    }
    chosen = true;
    tableReply = null;
    const ticket = ++request, L = ui.lv, g = G(), h0 = S.simClockH ?? effH(); // 18차 비평: 피드, 서랍에서 깃들면 시계가 09:18에서 05:45로 되감겼다. 지금 세상 시각을 그대로 쓴다
    const body = await BP;
    // Re-selecting after another tab left and returned must reload this
    // citizen. Tapping twice in a current tab still leaves the citizen.
    if (life && n?.uuid === life.n.uuid && (walletHolder() || body?.current() !== n.uuid)) {
      if (quiet) return;
      n = null;
    }
    // 모듈을 기다리는 동안 다시 고르면 마지막 요청만 저장소와 화면을 바꾼다.
    const stale = () => ticket !== request || S.disposed || (visitor && n && X.visitingId(visitor) !== n.uuid);
    let cell;
    if (n?.sim?.pop === 'census') {
      const { homeCell } = await import('./population-clock.js');
      cell = homeCell(n.anchors.home,toX,toZ);
    }
    if (stale()) return;
    const checkout = g?.interact?.beforeBody?.();
    if (checkout != null) {
      const ready = await checkout;
      if (stale()) return;
      // 터치에서는 서랍을 닫아야 결제 실패나 서빙 대기 안내가 보인다.
      if (!ready) { if (!quiet && S.open) closeDrawer(); return; }
    }
    keepLife(); // 몸을 바꾸기 전의 자리와 시각
    // 13차 비평: 근무 중에 몸을 떠나면 그 몫이 나의 지갑과 나의 임금 칸으로 갔다. 저장소가 바뀌기 전에 이전 몸 몫으로 넣는다
    const q0 = life?.wk ? await g?.ensureQuests?.()?.catch?.(() => null) : null;
    if (stale()) return;
    if (life?.wk) { payWork(life, life.wk, q0); life.wk = null; }
    if (life && walletHolder()) { const nn = g?.life?.state?.n; if (nn) try { const m = ldJ(NEED_KEY, {}) || {}, t = Date.now(); m[life.n.uuid] = { t, n: { soc: nn.soc, ene: nn.ene, fun: nn.fun, hun: nn.hun, hyg: nn.hyg } }; for (const k of Object.keys(m)) if (!(t - m[k].t < 864e5)) delete m[k]; svJ(NEED_KEY, m); } catch {} }
    let r;
    const day0 = gameDay(); // 33차: 바꾸기 전 세상 날짜 (새 몸의 첫 밤은 그 다음 날)
    try {
      // Another tab changed citizens and has finished. Adopt its save
      // first: the rejoin reloads life, phone and wallet and flushes
      // nothing held here. Then this choice is an ordinary switch.
      const to = n?.uuid || 'me';
      if (!walletHolder() && body.current() !== to) body.switchTo(body.current(), null, {});
      r = body.switchTo(to, n, { lifeKey, contKey: CONT_KEY, find: findNpc, toXZ: (la, lo) => [toX(lo), toZ(la)] });
    } catch (error) {
      if (!quiet && S.open && g?.interact?.inside) closeDrawer();
      onToast?.(/^Body changed/.test(error?.message) ? '다른 탭에서 시민이 바뀌었어요. 다시 골라 주세요.' : '시민을 저장하지 못했어요. 이 기기의 저장 공간을 확인해 주세요.');
      return;
    }
    setGameDay(ldJ(LIFE_KEY, {})?.gd); // 31차: 몸마다 게임 날짜 (저장에 없으면 실제 날짜)
    carryDay(day0);
    // 실내 보행 제어가 새 몸의 집으로 간 위치를 이전 가게 문 앞으로 되돌리지 않게 한다.
    if (!r.same && g?.interact?.inside) g.interact.exitRoom?.();
    // 지갑, 집, 인간관계가 함께 전환된 뒤에만 이전 시민의 생활을 끝낸다.
    if (life) {
      const was = life, wasH = S.simClockH;
      life = null; S.simClockH = null; if (!n) g?.setClockH?.(wasH); globalThis.__ffQuiet = false; cls(tickerEl, 'show', 0); hudMe(1);
      lx?.end(); lx = null;
      if (!n) {
        g?.avatar?.apply(ldJ(L.ak) || { face: 1, mouth: 1 }, false);
        g?.setSkinMode?.(g?.st?.mode === 'fly' ? 'suit' : 'avatar', true);
        onToast?.(fmtTpl(L.end, [pn(was.n.displayName)])); render(); return;
      }
    }
    if (!n) return;
    g?.setSkinMode?.('avatar', true);
    // 길에서 보던 그 시민의 몸: 거리 NPC와 같은 부품, 같은 피부, 머리색, 옷 색, 안경 (public/avatar/look.js)
    const model = visitor || n;
    const streetId = visitor?.streetId || model.uuid;
    const appearance = g?.avatar?.apply(model.profile ?? findAg(streetId)?.avatar ?? S.crowd?.find(a => a.npc?.uuid === streetId)?.avatar ?? citizenAvatar(model), false);
    { const me0 = D.getElementById?.('hud-me'); if (me0) { me0.dataset.h = ''; me0.innerHTML = ''; } } // 19차 비평: 몸을 바꾼 뒤 몇 초 동안 앞 사람의 목표가 HUD에 남았다
    life = { n, cell, workplace: censusWorkplace(n, X.detectDistrict), done: new Set(), k: '', dest: () => lx?.dest?.() || null,
      get waypoint() { return lx?.waypoint || null; } }; loadLG(); replan(life); // dest: 자동 생활이 걸어가는 곳 (경유 역 포함, 탐침과 HUD)
    pinP ||= import(/* @vite-ignore */ new URL('npc/goal-pin.js', D.baseURI).href).then(m => m.install(G()), () => { pinP = null; }); // 16차: 지금 할 일 핀과 걷는 길 (미니맵, 큰 지도)
    if (S.open && localSelf(S.sel?.uuid)) closeDrawer();
    // 생활 모듈은 부팅 9초 뒤에 도착할 수 있다. 그 사이에도 자동 완료 판정보다 먼저 복구한다.
    if (!g?.life?.state) life.beforeLifeLoad = savedOrders(ldJ(LIFE_KEY, {}));
    // The controls are attached only after the body and wallet have switched.
    if (!lx && !lxP) {
      lxP = prepareLifeControls().then(([module, nav, data]) => {
        if (!life || S.disposed) return;
        lx = module.create({ g, nav, data, ui, coll: X.coll, toast: onToast, find: findNpc, affinity: pAff,
          remember: (me, peer, line) => rememberGreeting(X, me, peer, line),
          contacts: autoContacts(X, life), active: () => S.active });
      }).catch(() => {}).finally(() => { lxP = null; });
    }
    S.simClockH = hr ?? h0;
    import(/* @vite-ignore */ new URL('home/famout.js', D.baseURI).href).then(m => m.start(g)).catch(() => {}); /* 가족의 출근, 등교 길 (집 근처에서만 계산) */
    // 빙의: 그 시민의 마음 상태가 나의 생활 욕구의 시작값이 된다 (외로우면 친구, 스트레스면 에너지와 재미가 낮게)
    //   처음 깃든 몸이나 오래(AWAY_H) 떠나 있던 몸만 맞춘다. 금방 돌아온 몸은 떠날 때 그대로 (조용한 이어하기도 같은 규칙)
    const active = life;
    void Promise.resolve().then(() => {
      if (active !== life) return;
      const seed = r.fresh || r.away > 6, x = r.settle;
      // 떠나 있던 사이 이 사람이 스스로 산 몫: 월급이 들어오고 생활비가 나갔다 (body.js settleWallet, 단순화)
      if (x && !quiet && (x.inc || x.out)) { const w = v => v.toLocaleString() + (window.__i18n?.on ? ' won' : '원'), W = x.pay ? x.save < 0 ? WTD : WT : WT0; setTimeout(() => active === life && onToast?.((window.__i18n?.tr?.(W) ?? W).replace('{n}', n.displayName).replace('{i}', w(x.inc)).replace('{s}', w(Math.abs(x.save))).replace('{o}', w(x.out)) + (x.ad > 0 ? ' ' + (window.__i18n?.tr?.(WA) ?? WA).replace('{v}', w(x.ad)) : '')), 4200); } if (quiet && !seed) return; return syP().then(() => { if (life !== active) return; const s = PY?.state(n), p = s?.p, U = SJ?.ui || {};
      const hh = onlineHour() ?? S.simClockH ?? effH(), v = seed && n.plan?.length && dailyNeeds(n, hh); // 21차 비평: 새 몸이 늘 80/80/80/80/80 '신나요'였다 (n.sim이 없는 몸은 하루 일정을 건너뛰었다)
      // 20차 비평: 같은 사람에게 다시 깃들면 욕구가 늘 같은 70/40/60/70/80으로 돌아갔다 (몸 저장이 밀려나면 새 몸). 떠날 때 적어 둔 그 사람의 욕구(하루 안)를 먼저 쓴다
      const rem = seed && (ldJ(NEED_KEY, {}) || {})[n.uuid], remN = rem && Date.now() - rem.t < 864e5 ? rem.n : null;
      const need = remN ? { ...remN } : seed && p ? { soc: p.lonely && !s.r.friend ? 25 : p.iso ? 45 : 70, ene: p.stress ? 40 : p.timePoor ? 50 : 75, fun: p.ls <= 5 ? 35 : p.ls >= 8 ? 80 : 60, hun: 70, hyg: 80 } : seed ? { soc: 60, ene: 70, fun: 60, hun: 70, hyg: 80 } : void 0; // 22차 비평: 마음 모형이 없는 몸(고르기 카드 길)도 기본 80 대신 일정과 시각으로
      // 초기 몸에만 오늘의 식사와 수면, 만남을 반영한다. 저장된 몸으로 돌아오면 그대로 이어 간다.
      if (need && v && !remN) {
        need.hun = round(v.hun * 100);
        for (const k of ['ene', 'soc', 'fun']) need[k] = round(need[k] * .35 + v[k] * 65);
        need.hyg = round(cl(96 - ((hh - 7 + 24) % 24) * 4, 35, 96)); if (n.age >= 75) need.ene = round(need.ene * .85); for (const k in need) need[k] = Math.max(30, need[k]); // 갓 깃든 몸이 바로 바닥(알림)에서 시작하지 않게. 아침에 씻은 뒤 줄어드는 청결, 나이 든 몸의 기운 (단순화)
      }
      // 20차 비평: 같은 사람에게 다시 깃들 때마다 같은 '🧠 마음' 알림이 5번 떴고, '돈 걱정이 큽니다'가 삶의 만족 7.7/10과 맞지 않았다.
      //   만족이 7 이상이면 '걱정은 있지만 대체로 만족'으로, 알림은 사람마다 하루 한 번 (mind.v1)
      // A missing optional psychology bundle must not cancel the body handoff.
      let tx = '';
      if (p) {
        const sk = s.r.friend ? 'relief' : s.t.sit;
        const sk2 = p.ls >= 7 && SJ.sitT?.[sk + '_ok'] ? sk + '_ok' : sk;
        tx = fmtTpl(U.live, [pn(n.displayName), SJ.sitT?.[sk2] || '', p.ls]);
      }
      const mk = 'seoulworld-rpg.mind.v1', mm = ldJ(mk, {}) || {}, dk = new Date(Date.now() + 324e5).toISOString().slice(0, 10), seenMind = mm[n.uuid] === dk;
      if (tx && !quiet && !seenMind) { mm[n.uuid] = dk; for (const k of Object.keys(mm)) if (mm[k] !== dk) delete mm[k]; svJ(mk, mm); }
      if (need && !G()?.life && walletHolder()) try { const lv = ldJ(LIFE_KEY, {}) || {}; lv.n = { ...lv.n, ...need }; svJ(LIFE_KEY, lv); } catch {} // 생활 모듈이 오기 전에 탭을 닫아도 이 몸의 욕구가 남는다 (26차)
      { const go = (k = 0) => active === life && (G()?.life || k > 30 ? dispatchEvent(new CustomEvent('koop:act', { detail: { fx: 'possess', need, t: tx, quiet: !!quiet } })) : setTimeout(go, 1e3, k + 1)); go(); } /* 시작 때는 생활 모듈이 아직 없어 욕구가 기본값 80에 머물렀다 */ quiet || !tx || seenMind || setTimeout(() => active === life && onToast?.(tx), 2600); }); });
    // 12차 비평: 깃든 몸은 그 시각 일과의 자리(일터, 집, 가게, 출퇴근길이면 그 비율만큼 간 곳) 둘레 보도에서 시작한다 (public/npc/life-spawn.js).
    //   시각을 정해 깃들 때와 서랍에서 고를 때만 옮기고, 조용한 이어하기는 지금 자리 그대로
    const hm = n.anchors.home, sp = (!quiet || hr != null) && !arrival?.keep && g?.teleport && spotAt(n, S.simClockH, nearLeisure);
    if (!quiet) { if (!sp || sp.b[3] === 'home' && sp.f >= 1 || sp.f === 0 && sp.b[2] === 'commute_transit') onToast?.(goneTo.has(n.uuid) ? trTpl('다시 {0} 씨의 하루로 돌아왔어요.', [pn(n.displayName)]) : trTpl(L.go, [pn(n.displayName), enPlace(hm.label)], [1])); goneTo.add(n.uuid); closeDrawer(); } /* 21차: 같은 사람에게 다시 깃들면 첫 안내를 되풀이하지 않는다 */
    render();
    // 이전 인물을 이어서 살 때: 부팅한 자리와 다르면 떠난 자리로 옮긴다
    const back = arrival?.keep && Number.isFinite(arrival.keep.lat) && g?.safeTeleport && [toX(arrival.keep.lon), toZ(arrival.keep.lat)];
    const away = back && Math.hypot(back[0] - g.st.pos.x, back[1] - g.st.pos.z) > 30;
    // 깃들자마자 이 사람을 적는다: 이름, 가는 자리, 시각 (지갑과 욕구는 body.switchTo가 이미 이 몸 칸으로 옮겼다)
    if (sp || away) life.moving = sp ? { lat: +sp.lat, lon: +sp.lon } : { lat: +arrival.keep.lat, lon: +arrival.keep.lon };
    saveCont(); { const mine = life; void deckP.then(() => life === mine && keepLife()); }
    if (sp || away) {
      const from = { ...g.st.pos }, gu = S.curGu;
      try { await (sp ? placeAt(g, toX(sp.lon), toZ(sp.lat), sp.from && { f: sp.f, from: { x: toX(sp.from.lon), z: toZ(sp.from.lat) }, to: { x: toX(sp.to.lon), z: toZ(sp.to.lat) } }) : g.safeTeleport(...back)); } catch {}
      active.moving = false; if (Math.hypot(g.st.pos.x - from.x, g.st.pos.z - from.z) > 5e3) active.leftGu = gu;
      if (active !== life || S.disposed) return;
      life.nlK = null; // 여가 대체 자리는 옮긴 뒤의 자리로 다시 정한다
    }
    { const mine = life; void deckP.then(() => { if (life === mine) keepLife(); return keepFace(mine); }).catch(e => console.warn('[citizen photo]', e)); }
    // 첫 등장만 몸과 지갑이 확정된 시점에 연출을 준비한다. 옷이 다 입혀져야
    // 첫 화면을 여는 신호는 그대로이며, 다른 빙의 요청도 여전히 옷을 기다린다.
    if (arrival) { arrival.life = active; arrival.appearance = appearance; return; }
    return appearance;
  }
  // 한 줄 "다음": 갈 만한 소원 장소(2 km 안) > 지금 일과(위 줄에 이미 있음) > 일과를 마쳤으면 가장 낮은 욕구. 거리와 방향, 멀면 탈것 (7차 비평)
  function nextLine(g, px, pz, slotDone, dir) {
    const L = ui.lv, w = g?.wishAt, sp = s => `<span>${esc(s)}</span>`;
    if (L.nx && w && Number.isFinite(w.x)) { const d = round(d2(w.x, w.z, px, pz)); if (d <= 2000) return `<div class="hm-n">${sp(L.nx)}: ${sp(L.nxW)} <span data-pl>${esc(w.label || '')}</span> ${d}m ${sp(dir(w.x, w.z))}${d > 1200 ? ', ' + sp(L.nxFar) : ''}</div>`; }
    const N = g?.life?.state?.n; if (!L.nx || !slotDone || !N || life?.sleeping) return ''; // 19차 비평: 자는 중에도, 69세에게도 '노래방, PC방'을 권했다
    const lo = Object.keys(L.nxN || {}).filter(k => N[k] < 50).sort((a, b) => N[a] - N[b])[0];
    const tc = D.body?.classList?.contains('mb-touch'); // 33차 비평: 터치 화면에 'walk up, press E'가 남았다
    return lo ? `<div class="hm-n">${sp(L.nx)}: ${sp((+life?.n?.age >= 65 && (tc && L.nxOT?.[lo] || L.nxO?.[lo])) || tc && L.nxNT?.[lo] || L.nxN[lo])}</div>` : '';
  }
  // 구매 외의 완료나 대기는 koop:act가 없고 부팅 중에는 life 모듈이 아직 없을 수 있다.
  // 상태가 바뀐 한 번만 현재 몸의 저장 칸을 갱신한다.
  function saveSlots(g) {
    if (!walletHolder()) return;
    const state = g?.life?.state || ldJ(LIFE_KEY, {});
    if (!state || typeof state !== 'object') return;
    if (life.orders) state.autoOrders = life.orders;
    else delete state.autoOrders;
    if (g?.life?.state && g.life.save) g.life.save();
    else svJ(LIFE_KEY, state);
  }
  // 근무가 끝나면(칸이 바뀌거나 몸을 떠나면) 직장에 있던 시간 x 시급을 지갑에 (다음 월급날 실수령에서 뺌, life-pay.js)
  //   이미 받은 시간은 몸의 임금 칸(wage.v1 paid)에 일 칸별로 적어, 같은 근무에 다시 깃들어도 그 시간은 다시 받지 않는다
  function payWork(l, wk, q) {
    if (!wk || !(wk.hrs >= .05) || wk.paid || !walletHolder()) return;
    wk.paid = 1;
    const r = workPay(l.n, wk.hrs, wk.iv, undefined, dayPaidH()); /* 야간 가산은 일한 시각 구간으로, 연장 가산은 오늘 이미 받은 시간까지 더해 */
    if (!(r.won > 0)) return;
    noteAdvance(r.won, void 0, wk.k, wk.iv);
    if (q?.addXp) q.addXp(r.xp, r.won);
    else trackPayment(l, G()?.ensureQuests?.().then(q => q?.addXp?.(r.xp, r.won), () => {}));
    if (ffNote({ won: r.won, wh: r.h, done: '일과,업무 중' })) return; // 25차 비평: 요약이 'Commuting. Earned +163,630'로 출퇴근이 돈을 번 것처럼 읽혔다. 번 돈은 근무와 그 시간으로
    onToast?.(trTpl(r.t, [r.h, wk.place || '', r.won.toLocaleString(), r.xp, r.rate.toLocaleString(), r.nh, r.ot], [1]));
  }
  // 18차 비평: 빨리 감기(배속)와 일정 따라가기가 함께 켜지면 일과마다 뜨던 알림(제안, 놓침, 완료, 임금, 지하철)을 모아 게임 2시간에 한 장으로 ('하루 요약')
  const SLOT_FX = { park_leisure: 'leisure', dog_walk: 'leisure', hike: 'leisure', night_fountain: 'leisure', cafe_break: 'leisure', exercise_run: 'fit', social_chat: 'talk', home_rest: 'homerest' }; // 카페는 산 음료(기운)와 따로 쉬는 재미
  addEventListener('koop:act', e => { const f = e.detail?.fx; if (life && f && f !== 'possess' && !e.detail.slot) (life.fxd ||= new Set()).add(life.k); }); // 이 칸에서 이미 받은 효과 (가게, 대화, 산책)
  const ffOn = () => S.speedMult > 1; // 따라가기를 켜지 않고 배속만 켜도 놓친 일과 알림이 쌓이므로 요약으로 모은다 (길을 시간으로 푸는 것은 따라가기 때만)
  // 19차 비평: 돈에 게임 속 하루가 없었다 (주거비는 실제 달력 1일, 요약의 쓴 돈과 지갑이 19,200원 어긋남).
  //   게임 자정을 깃든 채로 넘기면 주거비 하루 몫(monthOf C x housingShare / 30)과, 사 먹지 못한 끼니의 집밥 장보기 몫을 낸다 (모형 추정)
  let QW = null;
  const wonNow = () => { if (!QW) G()?.ensureQuests?.()?.then?.(q => { QW = q; }, () => {}); const w = QW?.state?.won; return Number.isFinite(w) ? w : undefined; };
  const HOME_MEAL = 3000; // 집에서 차린 한 끼 장보기 몫 (원, 추정)
  // 마지막 칸의 식비와 임금, 자정의 주거비가 실제로 처리된 뒤 지갑을 읽는다.
  function trackPayment(l, payment) {
    if (!skipping || !payment) return;
    const pending = l.ffPayments ||= new Set();
    pending.add(payment);
    const done = () => pending.delete(payment);
    payment.then(done, done);
  }
  const atHomeNow = (n, px, pz) => { const h = n?.anchors?.home; return !!h && d2(toX(h.lon), toZ(h.lat), px, pz) <= 80; };
  function homeMeal(l, scheduled = false) {
    dispatchEvent(new CustomEvent('koop:act', { detail: { fx: 'eat', w: .8, slot: 1, fullMeal: scheduled } }));
    // 시간 넘기기의 마지막 칸도 직장 임금과 식비가 지갑에 반영된 뒤 하루 요약을 낸다.
    const charge = q => {
      if (life !== l || !q?.addWon) return;
      const v = Math.min(HOME_MEAL, q.state?.won ?? 0);
      if (v > 0 && q.addWon(-v) !== false && !ffNote({ meal: 1 })) onToast?.(trTpl('🍚 집밥으로 한 끼 (장보기 몫, 추정) -{0}원', [v.toLocaleString()]));
    };
    if (skipping && QW?.addWon) charge(QW);
    else trackPayment(l, G()?.ensureQuests?.()?.then?.(charge, () => {}));
  }
  // 31차 비평: 시계를 세 밤 넘겨도 날짜가 그대로라 같은 하루(같은 일과, 같은 요약)가 되풀이되고 일하는 날이 오지 않았다.
  //   깃든 몸의 시계가 자정을 넘으면 게임 날짜를 하루 더하고(lib/game-day.js, 이 몸의 생활 저장 칸 gd), 그날의 일과를 다시 고른다
  //   (요일, 공휴일, 평일 휴무: 구운 일과는 work-day.js planForDay, 인구 모형 몸은 그 날짜로 다시 읽는다)
  function newDay(l) {
    const k = nextGameDay();
    if (!G()?.life?.state && walletHolder()) try { const lv = ldJ(LIFE_KEY, {}) || {}; lv.gd = k; svJ(LIFE_KEY, lv); } catch {}
    l.dayK = k; replan(l, k);
  }
  // 그 몸의 게임 날짜에 맞는 일과 (깃들 때도: 저장된 게임 날짜가 월요일이면 월요일 일과)
  function replan(l, k = gameDay()) {
    const n = l.n; if (!n) return;
    if (n.planW) { n.plan = planForDay(n, isRestDay(), k); return; }
    if (k === realKey()) return; // 인구 모형 몸은 깃들 때 이미 오늘(실제 날짜) 것으로 읽었다
    if (n.sim?.pop === 'census' && l.cell) import('./census-return.js').then(m => m.restoreCensus(n.uuid, { u: n.uuid, cell: l.cell, h: storedLifeHour(S.simClockH ?? effH()) }, gameNow()))
      .then(r => { if (life !== l || !r?.plan?.length) return; for (const a in r.anchors || {}) n.anchors[a] ||= r.anchors[a]; n.plan = r.plan; }).catch(() => {});
  }
  function dayEnd(l) {
    const me = l.n;
    trackPayment(l, BP.then(body => G()?.ensureQuests?.().then(q => {
      if (life !== l || !body?.dailyHousing || !q?.addWon) return;
      // 스스로 계약한 집은 그 월세를, 아니면 이 사람의 주거비 어림을 낸다. 할부는 어느 쪽이든 (public/life/own.js)
      const ow = globalThis.__koopOwn, base = ow?.rents() ? 0 : body.dailyHousing(me, q.state?.won), own = ow?.charge((q.state?.won || 0) - base) || 0, hv = base + own;
      if (!(hv > 0) || q.addWon(-hv) === false) return;
      const t = trTpl(own > 0 ? '🏠 집과 차에 든 돈 (하루 몫, 모형 추정) -{0}원' : '🏠 주거비 (하루 몫, 모형 추정) -{0}원', [hv.toLocaleString()]);
      if (!ffNote({ house: hv })) onToast?.(t); // 23차 비평: 빨리 감는 동안 낸 주거비는 요약 한 장에 (지갑이 요약보다 10,700원 더 줄던 몫)
      G()?.phone?.()?.then?.(p => p?.inbox?.(trTpl('🏠 자동이체', []), t), () => {});
    }, () => {})).catch(() => {}));
  }
  function ffNote(o) {
    if (!life || !(ffOn() || life.ffHold)) return false;
    const m = life.ffs ||= { h0: S.simClockH ?? effH(), done: [], miss: 0, won: 0, spent: 0, xp: 0, w0: life.wLast };
    if (o.done && !m.done.includes(o.done)) m.done.push(o.done);
    m.miss += o.miss || 0; m.meal = (m.meal || 0) + (o.meal || 0); m.house = (m.house || 0) + (o.house || 0); m.won += o.won || 0; m.wh = (m.wh || 0) + (o.wh || 0); m.away = (m.away || 0) + (o.away || 0); if (o.night) m.night = 1; m.stay = (m.stay || 0) + (o.stay || 0); m.rough = (m.rough || 0) + (o.rough || 0); m.out = (m.out || 0) + (o.out || 0); m.spent += o.spent || 0; m.xp += o.xp || 0;
    return true;
  }
  function ffFlush(h, force, pre = '', post = '') {
    const m = life?.ffs;
    if (!m || !force && ((h - m.h0 + 24) % 24) < 2) return;
    life.ffs = null;
    const w1 = wonNow(); if (Number.isFinite(m.w0) && Number.isFinite(w1)) { m.spent = Math.max(0, round((m.w0 - w1 + m.won) / 100) * 100); life.wLast = w1; }
    if (!m.done.length && !m.miss && !m.won && !m.spent && !m.away && !m.night) return;
    const tw = x => globalThis.__i18n?.on ? globalThis.__i18n.tr(x) : x;
    const names = m.done.length ? m.done.map(tw).join(', ') : tw(m.away ? '집 밖에서 보낸 시간' : '쉬는 시간'), an = awayNote(m);
    onToast?.(distinct(pre + (m.won ? trTpl('📋 {0}까지 하루: {1}. 근무 {4}시간에 번 돈 +{2}원, 쓴 돈 {3}원 (모형 추정)', [fmtClk(h), names, m.won.toLocaleString(), m.spent.toLocaleString(), Math.round(m.wh * 4) / 4]) : trTpl('📋 {0}까지 하루: {1}. 쓴 돈 {2}원 (모형 추정)', [fmtClk(h), names, m.spent.toLocaleString()])) /* 21차: 일하지 않은 날의 '번 돈 +0원'은 빼고 */ + (m.miss ? ' ' + trTpl('놓친 일과 {0}개', [m.miss]) : '') + (m.meal ? ' ' + trTpl('집밥 {0}끼', [m.meal]) : '') + (m.out ? ' ' + trTpl('근처에서 사 먹은 끼니 {0}번', [m.out]) : '') + (m.house ? ' ' + trTpl('(주거비 {0}원 포함)', [m.house.toLocaleString()]) : '') + (an ? ' ' + trTpl(an[0], an[1]) : '') + post));
    return 1;
  }
  // 13차 비평: 식사, 카페, 장보기 목표는 그 일과 자리 둘레의 연 가게(E로 들어가 사면 끝남), 수다는 가까운 시민이나 카페 (public/npc/life-goal.js)
  let LG = null, lgP = null, pinP = null;
  const loadLG = () => LG || void (lgP ||= cityRules().then(ci => { LG = createLifeGoals(G(), ci); }, () => { lgP = null; }));
  // 25차 비평: '근처 맛집이나 산책길' 대답 재료. 지금 자리(st.pos) 1 km 안 문을 연 식당(life-goal.js shop, 점심 칸과 같은 가게 종류)과 공원(parks.json)
  function nearHere(n, stopD) {
    const p = G()?.st?.pos; if (!p) return null;
    const h = effH(), [lat, lon] = toLL(p.x, p.z), d = (x, z) => round(d2(x, z, p.x, p.z));
    let eat = null, park = null;
    try { const s = loadLG() && LG.shop('lunch_local', p.x, p.z, h, p.x, p.z, { late: true }); if (s?.name) eat = { label: s.name, d: d(s.x ?? s.sx, s.z ?? s.sz) }; } catch {}
    try { const k = parksReady() && parkFor({ lat, lon }, 1000, n.uuid); if (k?.label) park = { label: k.label, d: Math.max(0, d(toX(k.lon), toZ(k.lat)) - k.r) }; } catch {}
    return { eat, park, stopD };
  }
  function goalFor(b, an, h, px, pz) {
    const act = b[2], key = b[0] + act;
    if (!SHOP_KINDS[act] || life.done.has(key) || homeMealSlot(b)) return null;
    if (!loadLG()) return null;
    // 15차 비평: 목표가 두 가게 사이를 오갔다. 칸마다 한 번 고른 가게를 지킨다 (life-goal.js track: 다듬기는 60 m 안, 뺀 가게는 다시 안 고름)
    if (life.sg?.key !== key) life.sg = { key };
    if (act === 'social_chat') {
      // 수다 상대도 칸 동안 같은 사람 (곁을 떠나거나 300 m 밖으로 가면 다시 고른다)
      let best = life.sg.ag, bd = 300;
      if (best && !(S.active.includes(best) && best.npc && d2(best.x, best.z, px, pz) < 300)) best = null;
      if (!best) for (const a of S.active) { const d = d2(a.x, a.z, px, pz) + (a.sit || a.wt > 0 ? 0 : 60); if (d < bd && a.npc && a.npc !== life.n && !isKid(a.npc)) { bd = d; best = a; } } // 앉거나 서 있는 사람을 먼저 (걸어가는 사람을 따라가며 멀어지지 않게)
      life.sg.ag = best;
      if (best) { const [lat, lon] = toLL(best.x, best.z); return { lat, lon, label: best.npc.displayName, talk: 1, ag: best, pre: '말 걸기:' }; }
    }
    const s = LG.track(life.sg, act, toX(an.lon), toZ(an.lat), h, px, pz);
    if (s) { const [lat, lon] = toLL(s.x, s.z); return { lat, lon, label: s.name, shop: s.k, clockId: s.clockId, cat: s.cat, sign: s.sign, sx: s.sx, sz: s.sz, front: s.sign && { x: s.nx, z: s.nz, y: s.sy }, pre: act === 'social_chat' ? '사람을 만날 곳:' : D.body.classList.contains('mb-touch') ? '눌러 들어가기:' : 'E 키:' }; }
    // 장보기는 집을 목표로 두지 않는다: 둘레에 가게가 없으면 지금 자리 동네
    // 가게 자료를 받는 동안에는 집 이름 대신 '근처 가게 찾는 중' (13차: 장보기 목표에 집 이름이 잠깐 보였다)
    if (!life.sg.none && act !== 'social_chat') return { lat: an.lat, lon: an.lon, label: '근처 가게 찾는 중' };
    if (act === 'errand_shop' && an === life.n.anchors.home && life.sg.none) { const [lat, lon] = toLL(px, pz); return { lat, lon, label: '이 동네' }; }
    return null;
  }
  // 20차 비평: 깃든 동안 T(하늘 바꾸기, 시계 누르기)는 '노을' 알림만 띄우고 하늘은 그 사람의 시계로 곧 되돌아갔다.
  //   깃든 몸의 시계를 다음 시간대(그 자리의 실제 해 뜨고 지는 시각, todIdx) 들머리까지 15분씩 빨리 감는다. 60배속과 같은 길
  //   (lifeStep: 일과 칸을 게임 시각으로 넘기고 놓침, 돈, 요약은 '하루 요약' 한 장으로), 하늘도 그 시각을 따른다.
  //   깃들지 않았으면 null (env.cycleTod 그대로), 버스나 함께하기 중이면 0과 한 줄 알림
  let skipping = 0;
  // 31차: 넘기는 동안 집으로 돌아가는 길 (skipBand가 정한 life.skipHome). 집 칸(잠, 집밥)이 처음 올 때 길을 나서 걸리는 시간 뒤에 닿는다
  function homeBy(b, h) {
    const t = life?.skipHome; if (!t || !skipping) return false;
    if (t.home) return true;
    if (t.at == null) { if (!homeBound(b, homeMealSlot)) return false; t.at = h; }
    if (((h - t.at + 24) % 24) * 60 + 1e-6 < t.min) return false;
    t.home = 1; t.dur = durText(t.min, !!globalThis.__i18n?.on);
    if (t.fare > 0 && QW?.addWon?.(-t.fare) === false) t.fare = 0;
    return true;
  }
  // 31차 비평: 같은 요약 글이 연달아 두 번 똑같이 뜨지 않게 (같으면 게임 날짜를 붙인다)
  let lastSum = '';
  const distinct = t => { const o = t === lastSum ? t + ' (' + dayLabel() + ')' : t; lastSum = t; return o; };
  // 21차 비평: 두 번 누르면 배고픔, 재미, 친구가 0이 되고 '놓친 일과 4개, 쓴 돈 0원', 한 번 누를 때마다 화면이 5초 멈췄다.
  //   지나가는 일과는 자리 비운 사이 요약(WT, WT0)처럼 화면 밖에서 한 것으로 본다: 칸의 욕구를 채우고, 대표 값을 지갑에서 내고, 놓침이 아니라 한 일로 센다.
  //   15분 칸을 프레임마다 8개씩 나눠 돌리고(욕구도 칸마다 줄고 찬다), 끝나면 몸을 마지막 일과 자리 둘레로 옮기고 알림은 한 장
  // until: 그 시각까지 (집 침대에서 잔 밤, public/home/home.js). 없으면 다음 시간대까지
  // 내일 일과 (구운 일과는 그 날짜로 고른다. 인구 모형 몸은 오늘 것으로 어림): 자정 너머의 근무까지 넘기기 멈춤에 넣는다
  const nextPlan = () => { const n = life?.n; if (!n?.planW) return n?.plan; try { const k = addDays(gameDay(), 1); return planForDay(n, isRestDay(Date.parse(k + 'T03:00:00Z')), k); } catch { return n.plan; } };
  // 다음 시간대(해 뜨고 지는 시각) 들머리까지 15분 칸 수
  function bandSteps(h0, la, lo) { const i0 = todIdx(h0, la, lo); let n = 1; while (n < 96 && todIdx((h0 + n * .25) % 24, la, lo) === i0) n++; return n; }
  // 33차 비평: 일정 따라가기로 집에 닿은 뒤 다음 일과까지 1.6시간을 할 일 없이 기다렸다. 넘기면 어디서 멈추는지 미리 보인다 (skipStop과 같은 계산)
  function skipPeek(h, px, pz) {
    if (!life?.n?.plan || life.online || onlineHour() != null) return null;
    const [la, lo] = toLL(px, pz), st = skipStop(life.n.plan, h, bandSteps(h, la, lo), false, nextPlan());
    if (!st.stop) return null;
    const r = st.stop.row, t1 = meal(r[2], r[0]);
    return { at: (h + st.n * .25) % 24, row: r, name: activityName[t1] || ui.ak[t1] || r[2] };
  }
  function skipBand(until) {
    const g = G(), p = g?.st?.pos;
    if (!life || !p) return null;
    if (skipping || life.ffHold) return 1;
    if (S.open) closeDrawer(); // 21차: 창 뒤에서 몰래 흐르지 않게, 창을 닫고 앞당긴 결과를 바로 보여 준다 (창이 열린 동안엔 알림이 묶여 아무 반응이 없었다). 친구 창이 열려 있으면 시계를 건드리지 않는다 (대화 중에 5시간이 지나갔다)
    const tf = g?.traffic, rd = (typeof tf === 'function' ? tf() : tf)?.riding;
    if (life.online || onlineHour() != null || rd) { onToast?.(trTpl(rd ? '버스를 타는 동안은 시간을 건너뛸 수 없어요' : '함께하기에서는 한국 시간과 같은 속도로 흘러요', [])); return 0; }
    const [la, lo] = toLL(p.x, p.z), h0 = S.simClockH ?? effH(), l0 = life;
    let n = until >= 0 ? max(1, round(((until - h0 + 24) % 24) * 4)) : bandSteps(h0, la, lo);
    // 33차 비평: 한 번에 운동, 저녁, 출근, 야간 근무가 지나갔다. 집을 나서거나 일을 시작하는 칸 30분 앞에서 멈추고, 근무를 통째로 넘기려면 한 번 더 누른다 (skip-stop.js)
    life.skipNext = null;
    if (!(until >= 0)) {
      const arm = life.skipArm, st = skipStop(life.n.plan, h0, n, !!arm && performance.now() - arm < 8e3, nextPlan());
      if (st.confirm) { life.skipArm = performance.now(); onToast?.(trTpl('⏩ {0} 근무({1}까지)를 통째로 넘길까요? 시계를 한 번 더 누르면 넘겨요.', [fmtClk(st.confirm.row[0]), fmtClk(st.confirm.end % 24)])); return 1; }
      life.skipArm = 0; n = st.n; if (st.stop) life.skipNext = st.stop.row;
    }
    // 31차 비평: 집 1.1 km 앞에서 매일 밤 찜질방. 넘기는 동안 집에 갈 수 있으면 집 칸이 시작될 때 길을 나서 그만큼 뒤부터 집에 있는 것으로 (skip-away.js goHome)
    { const hm = life.n.anchors?.home, km = hm ? d2(toX(hm.lon), toZ(hm.lat), p.x, p.z) / 1e3 : 0, t = isAway(hm, p.x, p.z, toX, toZ) && goHome(km, n / 4, life.n.age); life.skipHome = t ? { ...t, at: null } : null; }
    life.skipD0 = gameDay();
    const sm = S.speedMult; S.speedMult = Math.max(60, sm); wonNow();
    // 건너뛰는 동안 2시간마다 나던 요약은 모아 두었다가 '앞당겼어요' 다음에 한 번만 (요약이 먼저, 시각이 늦게 뜨던 순서)
    // 지나간 시각의 일과 알림은 띄우지 않는다 (src/main.js toast가 __skipQuiet 동안 버림, 요약 한 장에 모음)
    skipping = globalThis.__skipQuiet = 1;
    // 22차 비평: 저녁에 누르면 밤을 굶고 'Worn out'으로 깼다. 누르기 45분 전 끼니때도 세고(18:45에 누르면 18:30 저녁), 깨어날 때 아침을 먹는다
    life.ph = (h0 - .75 + 24) % 24; life.wasSlp = life.sleeping;
    let i = 0;
    try { S.lifeP = [p.x, p.z]; lifeStep(0, p.x, p.z); } catch {} // 누른 때 하던 일과도 화면 밖에서 마친 것으로 (첫 칸이 바뀌며 '놓침'으로 세지 않게)
    const end = () => {
      // 아침에 끝났는데 밤 사이 먹은 끼니가 없으면(일어난 시각을 못 지나쳤어도) 아침 한 끼를 집밥으로 (22차 비평: 07:28에 배고픔 0)
      // 28차 비평: 집 80 m 밖에서 넘기면 집밥, 씻기, 가족 이야기를 하지 않는다 (public/npc/skip-away.js)
      const gone = life.skipHome?.home; // 31차: 넘기는 동안 집으로 돌아갔다
      { const he = S.simClockH, out = !gone && isAway(life.n.anchors?.home, p.x, p.z, toX, toZ); if (life === l0 && !out && he >= 5 && he < 10.5 && !plannedMeal(life.n.plan, 8) && !((he - (life.ate ?? -99) + 24) % 24 < 8)) { life.ate = he; dispatchEvent(new CustomEvent('koop:act', { detail: { fx: 'offmeal', w: 1, slot: 1 } })); const v = Math.min(HOME_MEAL, QW?.state?.won ?? 0); if (v > 0 && QW.addWon?.(-v) !== false) ffNote({ meal: 1, done: '아침 식사' }); }
        // 23차 비평: 밤을 넘기면 친구 13, 청결 26으로 'Worn out'. 아침에는 씻고, 함께 사는 가족과 이야기하거나(혼자 살면 친구와 통화) 하루를 연다 (단순화)
        const nv = g.life?.state?.n;
        if (life === l0 && !out && he >= 5 && he < 10.5 && (h0 >= 17 || h0 < 5) && nv) {
          if (nv.hyg < 70) { dispatchEvent(new CustomEvent('koop:act', { detail: { fx: 'wash', w: 1, slot: 1 } })); ffNote({ done: '아침 씻기' }); }
          const fam = !/혼자/.test(life.n.family_type || '혼자');
          if (nv.soc < 60) { dispatchEvent(new CustomEvent('koop:act', { detail: { fx: 'jeong', w: 1, slot: 1 } })); dispatchEvent(new CustomEvent('koop:act', { detail: { fx: 'talk', w: 1, slot: 1 } })); ffNote({ done: fam ? '가족과 아침 이야기' : '친구와 통화' }); }
        } }
      S.speedMult = sm; skipping = globalThis.__skipQuiet = 0; globalThis.__needQuietTo = performance.now() + 3e4; // 끝난 뒤 30초는 욕구, 놓친 일과 알림을 묶는다 (요약 한 장이 먼저, 22차, 23차 비평)
      if (life !== l0) return;
      const sp = g.teleport && spotAt(life.n, S.simClockH, nearLeisure), sx = sp && toX(sp.lon), sz = sp && toZ(sp.lat), sd = sp ? d2(sx, sz, p.x, p.z) : 0;
      if (sd > 60 && (sd < 450 || gone && sp.b?.[3] === 'home') && !g.home?.active) placeAt(g, sx, sz).catch(() => {}); // 31차: 집으로 돌아가 잤으면 멀어도 집 둘레로 // 깃들 때와 같은 자리(그 시각 일과의 자리 둘레 보도). 450 m 밖이면 새 청크를 한꺼번에 읽어 화면이 몇 초 멈추므로 그대로 두고 장소 카드가 길을 알린다
      // 31차 비평: 같은 요약이 날마다 똑같이 되풀이됐다. 날이 바뀌었으면 새 날짜를 함께 ('토요일 아침'이 보이게)
      let nd = life.skipD0 && life.skipD0 !== gameDay(), t0 = nd ? '⏩ {0} 씨의 시계를 {2} {1}까지 앞당겼어요' : '⏩ {0} 씨의 시계를 {1}까지 앞당겼어요', pre = fmtTpl(globalThis.__i18n?.on ? globalThis.__i18n.tr(t0) : t0, [pn(life.n.displayName), fmtClk(S.simClockH), dayLabel()]);
      const hn = gone ? homeNote(life.skipHome) : null; life.skipHome = null;
      const nx = life.skipNext; life.skipNext = null; // 멈춘 까닭: 다음에 집을 나설 일과
      if (nx) { const t1 = meal(nx[2], nx[0]); pre += '. ' + trTpl(atWork(nx) ? '다음: {0} {1} 시작 (준비할 시간)' : '다음: {0} {1} (나설 준비)', [fmtClk(nx[0]), activityName[t1] || ui.ak[t1] || nx[2]]); }
      // 앞당긴 시각과 그동안의 하루를 한 장으로. 주거비, 집밥 값은 quests 를 거쳐 비동기로 빠지므로 그 뒤에 지갑을 읽는다 (23차: 요약과 지갑 차이)
      // 29차 비평: 집 밖에서 넘긴 뒤 욕구가 20 아래면 가장 낮은 하나를 요약에 한 번 (같은 날 두 번 아님, 욕구 알림도 잠시 쉰다)
      const lk = !gone && isAway(life.n.anchors?.home, p.x, p.z, toX, toZ) && life.lowDay !== life.done && lowNeed(g.life?.state?.n), post = (hn ? ' ' + trTpl(hn[0], hn[1]) : '') + (lk ? ' ' + trTpl(LOW_TIP[lk], []) : '');
      if (lk) { life.lowDay = life.done; g.life?.hush?.(lk); }
      const flush = () => { if (life !== l0) return; life.ffHold = 0; if (!(life.ffs && ffFlush(S.simClockH, true, pre + '. ', post))) onToast?.(distinct(pre + post)); };
      const payments = life.ffPayments;
      if (payments?.size) {
        life.ffPayments = null;
        life.ffHold = 1;
        Promise.allSettled(payments).then(flush);
      } else flush();
      render();
    };
    const run = () => {
      try { for (let j = 0; j < 6 && i < n && life === l0; j++, i++) { S.lifeP = [p.x, p.z]; S.lifeHow = ''; lifeStep(22.5, p.x, p.z); g.life?.needStep?.(); } }
      catch (e) { i = n; console.warn(e); }
      if (i < n && life === l0) requestAnimationFrame(run); else end();
    };
    run();
    return 1;
  }
  // 화면 밖에서 마친 일과의 대표 값 (원, 추정: 동네 식당 한 끼, 아메리카노 한 잔, 동네 장보기) 과 채우는 욕구
  //   한 끼는 화면 밖 식사(offmeal: 배부르게 한 끼, 함께 먹는 사람과 재미 조금, life.json, 단순화). 가게에서 E로 산 한 가지(+40)보다 한 끼 전체에 가깝다
  const OFF = { lunch_local: [9000, 'offmeal'], cafe_break: [3500, 'boost'], errand_shop: [12000, 'eat', .3] };
  function offDone(act, fin, label, mealAt) {
    const o = OFF[act];
    if (!o) return fin();
    const q = QW, v = Math.min(o[0], q?.state?.won ?? 0), paid = v > 0 && q?.addWon?.(-v) !== false;
    if (o[1] === 'offmeal') life.ate = mealAt;
    dispatchEvent(new CustomEvent('koop:act', { detail: { fx: o[1], w: o[2], slot: 1 } }));
    fin(label, paid ? v : 0);
  }
  // 29차 비평: 집 밖에서 넘기는 동안 끼니때 근처에서 사 먹고(동네 식당 한 끼), 밤에는 근처 찜질방에서 씻고 잔다 (돈이 없으면 밖에서 지새움).
  //   판정은 public/npc/skip-away.js awayActs, 값은 모형 추정. 자는 동안 에너지는 public/life/life.js needStep이 life.stay를 보고 채운다
  const MEAL_NM = t => t < 10.5 ? '아침 식사' : t < 16 ? '점심 식사' : '저녁 식사';
  const skipTick = (b, h) => { const ph = life.ph ?? h, woke = life.wasSlp && !life.sleeping && !life.wasNap; /* 낮잠에서 깬 것은 아침 기상이 아니다 */ life.ph = h; life.wasSlp = life.sleeping; life.wasNap = life.sleeping && b[6] === 'nap'; return [ph, woke]; };
  function awayDo(h, ph, woke, planned) {
    const q = QW;
    for (const a of awayActs({ ph, h, sleeping: life.sleeping, woke, ate: life.ate, won: q?.state?.won ?? 0, stay: life.stay, planned })) {
      if ('stay' in a) {
        const paid = a.stay > 0 && q?.addWon?.(-a.stay) !== false;
        life.stay = { at: h, q: paid ? 1 : .5 };
        if (paid) dispatchEvent(new CustomEvent('koop:act', { detail: { fx: 'wash', w: 1, slot: 1 } })); // 찜질방 목욕
        ffNote({ night: 1, stay: paid ? a.stay : 0, rough: paid ? 0 : 1 });
      } else if (a.price > 0 && q?.addWon?.(-a.price) !== false) { life.ate = a.eat; dispatchEvent(new CustomEvent('koop:act', { detail: { fx: 'offmeal', w: 1, slot: 1 } })); ffNote({ out: 1, done: MEAL_NM(a.eat) }); }
      else ffNote({ away: 1 }); // 돈이 없어 거른 끼니
    }
  }
  function lifeStep(dt, px, pz) {
    cls(tickerEl, 'show', 0);
    if (!skipping) life.stay = null;
    if (!skipping) { const tn = Date.now(); if (tn - contT > 5e3) { contT = tn; saveCont(); } }
    const g0 = G(), tf = g0?.traffic, how = lifeTravel(st, (typeof tf === 'function' ? tf() : tf)?.riding, g0?.fleet?.isAircraft);
    const L = ui.lv, n = life.n, h = lifeHour(S, dt, effH, px, pz, how), b = planAt(n, h), ti = todIdx(h, ...toLL(px, pz)), g = G();
    const prevDay = life.done, today = syncDay(life, h);
    if (prevDay && today !== prevDay && !life.online && dayTurn(life)) { newDay(life); dayEnd(life); }
    if (!life.ffs) life.wLast = wonNow(); // 요약의 '쓴 돈'은 지갑이 줄어든 만큼 (19차)
    globalThis.__ffQuiet = ffOn(); // public/life/life.js 욕구 알림을 빨리 감는 동안 멈춘다
    if (life.ffs && !skipping && !life.ffHold) ffFlush(h, !ffOn());
    if (life.orderSet !== today) {
      life.sg = null; // 어제와 같은 시각의 일과라도 오늘 열린 가게와 곁에 있는 이웃을 다시 고른다.
      const previous = life.orders;
      resumeOrders(life, g, h);
      if (previous && !life.orders) saveSlots(g);
    }
    life.sleeping = b && sleepPeriod(n, b, h);
    if (!life.online && env && (env.pinnedTod || env.tod !== L.t[ti])) env.applyTod(ti, true);
    if (!b) return;
    // 18차 비평: 제주로 순간이동한 뒤에도 서울 집 둘레 목표('Neighbor chat 461.9km N')를 가리켰다. 집에서 40 km 넘게 떠나 있으면
    //   일정 따라가기와 목표, 핀을 멈추고 장소 카드에 한 줄로 알린다. 돌아오면 그대로 이어진다 (시계는 흐른다)
    { const hm0 = n.anchors?.home, fk = hm0 ? d2(toX(hm0.lon), toZ(hm0.lat), px, pz) / 1e3 : 0;
      lx?.away?.(fk > 40);
      if (fk > 40) {
        life.goal = life.pin = null; life.gk = ''; if (lx?.on) lx.stop?.();
        if (skipping && !skipCredits(b, true, homeMealSlot) && life.awayK !== b[0] + b[2]) { life.awayK = b[0] + b[2]; ffNote({ away: 1, night: life.sleeping ? 1 : 0 }); } // 28차: 생활권 밖에서 넘긴 집 칸도 요약 한 줄로
        if (skipping) { const [ph, woke] = skipTick(b, h); awayDo(h, ph, woke, null); return; } // 29차: 일정 칸은 멈춰도 끼니와 잠은 그 자리 둘레에서
        const me = hudMe(); if (!me) return;
        // 29차 비평: '일정 멈춤' 한 줄 대신 다음 할 일 하나와 거리 (배고프면 근처 식당, 아니면 집으로 가는 수단과 시간, 모형 추정). 5초마다 다시 고른다
        const tn = performance.now();
        if (!life.awT || tn - life.awT > 5e3) { life.awT = tn; life.awTask = awayTask({ hun: G()?.life?.state?.n?.hun ?? 100, h, km: fk, eat: nearHere(n)?.eat, en: !!globalThis.__i18n?.on }); }
        const tk = life.awTask, kmT = m => m >= 1000 ? round(m / 100) / 10 + 'km' : m + 'm';
        const task = tk.label ? `<span>${esc(tk.tpl)}:</span> <span data-ps>${esc(tk.label)}</span>` : `<span>${esc(trTpl(tk.tpl, tk.args))}</span>`;
        const ht = `<div class="hm-w" style="white-space:normal;color:#fde68a;font-weight:700" data-away="${tk.kind}">${tk.icon} ${task} <span class="hm-d">${kmT(tk.d)}</span></div><div class="hm-x" style="white-space:normal">🧳 <span>${esc('일정 멈춤')}</span> (<span>${esc('생활권 밖')}</span>, <span>${esc(fmtTpl('집에서 {0}km', [round(fk)]))}</span>)</div><div class="hm-c">🧍 <b data-pn>${esc(n.displayName)}</b> ${fmtClk(h)}</div>`;
        if (me.dataset.h !== ht) { me.dataset.h = ht; me.innerHTML = ht; }
        me.hidden = false; return;
      } }
    // 평일 휴무의 집 점심도 식당 대신 집으로 안내한다. 결제와 복원에는 원래 일과 키를 쓴다.
    const homeFood = homeMealSlot(b), rest = localStay(life,b,px,pz,S.curGu), outH = skipping && isAway(n.anchors?.home, px, pz, toX, toZ) && !homeBy(b, h), skipOk = skipCredits(b, outH, homeMealSlot);
    if (PARK_ACT.test(b[2]) && !parksReady()) loadParks();
    if (life.nlK !== b[0] + b[2]) { life.nlK = b[0] + b[2]; life.nl = {}; const [la, lo] = toLL(px, pz); life.nlP = { lat: la, lon: lo, label: S.curGu }; }
    const work = b[3] === 'work' && life.workplace;
    const an1 = rest || nearLeisure(n, b[2], work || (life.caK === b[0] + b[2] ? life.ca : (life.caK = STNS ? b[0] + b[2] : '', life.ca = commuteAt(n, b))), life.nlP, life.nl) || n.anchors.home;
    // 공원 일과(산책, 달리기, 반려견 산책)는 폭우, 폭염, 한파, 한밤의 동네 공원이면 나가지 않고 집에서 쉰다 (leisure-places.js parkOk, 기상청 특보 기준과 추정).
    //   칸마다 한 번만 정한다 (공원 자료가 실리면 한 번 더): 도중에 날씨가 바뀌어도 목표가 오락가락하지 않는다 (단순화). 보상과 욕구는 집에서 쉬기 몫
    let stay = null;
    if (!rest && PARK_ACT.test(b[2]) && n.anchors.home) {
      const pk = b[0] + b[2] + gameDay() + (parksReady() ? 'P' : '');
      if (life.pkK !== pk) { life.pkK = pk; const why = parkOk({ act: b[2], hour: h, ...parkWx(g?.weather, effW() === NK[26]), area: an1.area, name: an1.label || '', u: parkDice(n.uuid || n.displayName || '', gameDay(), b[2]) }); life.pk = why ? { ...n.anchors.home, pre: PARK_WHY[why], why } : null; }
      stay = life.pk;
    }
    const an0 = stay || an1, an = !rest && goalFor(b, an0, h, px, pz) || an0, tx = rest?.x ?? toX(an.lon), tz = rest?.z ?? toZ(an.lat), d = round(d2(tx, tz, px, pz)), k = b[0] + b[2];
    // 폰 택시 앱이 맨 위에 '지금 할 일' 자리를 둔다 (11차 비평: 택시가 시민이 가야 할 곳을 모름)
    life.goal = { name: an.label || rest?.label || '', x: tx, z: tz, act: b[2], est: an.est, shop: an.shop, clockId: an.clockId, cat: an.cat, talk: an.talk, sx: an.sx, sz: an.sz };
    life.atBed = life.sleeping && (d <= 45 || skipping && !outH); // 빨리 감는 동안의 밤은 집 침대에서 잔 것으로 (28차: 집에 있을 때만)
    const title = meal(b[2],b[0]);
    const ak = activityName[title] || ui.ak[title] || b[2];
    const changed = k !== life.k;
    if (changed) {
      // 15차 비평: 장보기 칸을 놓치면 말없이 '집에서 쉬기, 도착'으로 넘어갔다. 가게 일과를 못 마쳤으면 짧게 알린다
      // 20차 비평: 버스에 앉아 있는 동안 '놓침'과 집밥 값(-3,000원)이 떴다. 탄 동안의 놓침은 내린 뒤 한 번에 알리고,
      //   사 먹지 못한 끼니의 집밥은 집(80 m 안)에 있을 때만 (아니면 집에 닿을 때)
      const missed = life.k && life.mk && !life.done.has(life.k) && life.done === today && !life.srcJump, riding = how === 'bus', hush = globalThis.__needQuietTo > performance.now(), miss = missed && !riding && !hush ? trTpl('놓친 일과: {0}', [life.mk]) + '. ' : ''; // 23차: 시계를 앞당긴 뒤 30초는 '놓친 일과' 없이
      if (missed && riding) (life.missQ ||= []).push(life.mk);
      if (missed && !homeFood && /(?:breakfast|lunch|dinner)_local$/.test(life.k)) life.mealDue = 1;
      life.k = k; life.qk = d <= 45 && !skipping ? k : ''; // 21차 비평: 이미 그 자리에 서 있으면 '가 볼까요?'와 곧바로 '완료, 도착 (+XP)' 두 장 대신 조용히 마친다 (장소 카드에 도착 표시)
      life.slot = orderSlot(b);
      // 18차 비평: 틀과 칸(일과 이름, 장소)을 따로 옮긴다. 빨리 감기 중에는 요약에만 센다
      if (ffNote({ miss: missed && !riding ? 1 : 0 }) && !skipping && !life.ffHold) ffFlush(h);
      else if (!life.done.has(k) && !life.qk) onToast?.(miss + (stay ? trTpl('{0} {1} 쉬는 날. {2} {3}', [fmtClk(h), ak, stay.pre, an.label], [3]) : trTpl(homeFood ? L.now : suggestions[b[2]] || L.now, [fmtClk(h), ak, an.label], [2])));
      else if (miss) onToast?.(miss.trim());
    }
    if (life.srcJump && life.wk) life.wk.h = null; // 시계 출처가 바뀐 걸음은 일한 시간에도 넣지 않는다
    life.srcJump = 0;
    if (how !== 'bus' && life.missQ && !(globalThis.__needQuietTo > performance.now())) { const q = life.missQ; life.missQ = null; if (!ffNote({ miss: q.length })) { const I = globalThis.__i18n, t = x => I?.on ? I.tr(x) : x; onToast?.(fmtTpl(t('놓친 일과: {0}'), [q.map(t).join(', ')])); } }
    // 퇴근 뒤 3시간 안에 집밥이 있으면 예정된 끼니로 채운다. 그 칸도 놓치면 다음 귀가 때 먹는다.
    if (life.mealDue && !homeFood && how !== 'bus' && atHomeNow(n, px, pz) &&
        !n.plan.some(r => r[0] > h && r[0] - h < 3 && homeMealSlot(r))) {
      life.mealDue = 0; life.ate = h; homeMeal(life);
    }
    life.mk = (homeFood || SHOP_KINDS[b[2]]) && !life.sleeping && skipOk ? ak : ''; // 집 밖에서 넘긴 집 칸은 아래 '집에 가지 못해' 한 줄로만 센다
    const dir = (x, z) => ui.rd.dirs[round(((atan2(x - px, pz - z) * 57.3 + 360) % 360) / 45) & 7];
    const pay = (xp, won, m, mt, la, lo) => {
      // 경험치는 신에게, 돈은 지금 몸의 지갑으로 (quests 모듈을 거쳐야 메모리 값과 저장값이 어긋나지 않는다)
      g?.ensureQuests?.().then(q => {
        if (life?.done === today && !S.disposed) q?.addXp?.(xp, won);
      }, () => {});
      if (m) { addMem(getMem(m), mt, Date.now(), .85, la, lo, ['p']); saveMem(m); }
    };
    // 12차 비평: 일과마다 같은 +40 XP, +2,000원 대신 종류별 보상 (public/npc/life-pay.js, 모형 추정). 돈은 일한 시간에만, 식사와 카페는 낸 값
    // 15분씩 넘기며 새 끼니 칸에 들어갔다면 그 시작에 먹는다. 이미 먹는 중에 넘기기 시작하면 현재 시각을 쓴다.
    const mealAt = skipping && dt > 0 && life.ph != null && life.ph < b[0] && b[0] <= h ? b[0] : h;
    const fin = (label, price) => {
      if (life?.done !== today || life.k !== k || today.has(k)) return;
      today.add(k);
      localStay(life,b,st.pos.x,st.pos.z,S.curGu);
      if (markSlot(life, g, b, life.prevH)) saveSlots(g);
      if (homeFood) {
        life.ate = mealAt;
        life.mealDue = 0;
        // 대화나 음료도 fxd에 남는다. 한 끼를 실제 결제한 경우에만 집밥을 대신한다.
        if (!label) homeMeal(life, true);
      }
      const rw = slotReward(stay ? 'home_rest' : b[2], { name: ak, place: label || an.label, price, manual: !!label });
      if (label) {
        const [lat,lon] = toLL(st.pos.x,st.pos.z);
        pay(rw.xp, rw.won, n, fmtTpl('{0}에서 보낸 시간, {1} ({2})', [S.curGu || '동네',ak,label]), lat, lon);
      } else pay(rw.xp, rw.won, n, fmtTpl(L.mem, [an.label, ak]), an.lat, an.lon);
      // 19차 비평: 시간으로 마친 칸(공원, 수다, 집에서 쉬기)은 욕구를 채우지 않아 재미, 친구가 7시간 0이었다. 그 칸에서 효과가 없었으면 칸의 몫을 준다
      const sfx = SLOT_FX[stay ? 'home_rest' : b[2]]; if (sfx && (!life.fxd?.has(k) || b[2] === 'cafe_break')) dispatchEvent(new CustomEvent('koop:act', { detail: { fx: sfx, slot: 1 } }));
      if (ffNote({ done: ak, spent: price || 0, xp: rw.xp }) || life.qk === k && !label) return;
      onToast?.(trTpl(rw.t, rw.a, rw.a.length === 1 ? [0] : [1]));
    };
    // 일한 시간: 일 칸 동안 직장 둘레에 있던 게임 시간만 쌓고, 칸이 바뀌면 그만큼 받는다
    if (life.wk && life.wk.k !== k) { payWork(life, life.wk, skipping ? QW : null); life.wk = null; }
    if (life.wd !== today) { if (life.wd && walletHolder()) newWageDay(); life.wd = today; } // 게임 시계가 하루를 넘기면 같은 일 칸을 다시 받을 수 있다
    if (skipping && b[2] === 'work_focus' && !life.sleeping && !(h - (life.wb ?? -9) < 2 && h >= (life.wb ?? -9))) { life.wb = h; dispatchEvent(new CustomEvent('koop:act', { detail: { fx: 'talk', w: .5, slot: 1, work: 1 } })); dispatchEvent(new CustomEvent('koop:act', { detail: { fx: 'leisure', w: .35, slot: 1, work: 1 } })); } // 화면 밖 근무: 2시간마다 동료와 쉬는 시간 (단순화)
    if (b[2] === 'work_focus' && !life.sleeping && (d <= NEAR_WORK || skipping)) accrue(life.wk ||= { k, h: null, hrs: 0, place: an.label, day: today, iv: [], pd: paidIv(k) }, h, b[1] - b[0]);
    else if (life.wk) life.wk.h = null;
    // Capture the day's set and the specific slot before a delayed payment.
    if (changed) life.manual = (kind, items, label, price) => {
      if (life?.done !== today || life.k !== k || S.disposed) return;
      const matched = !today.has(k) && meetsPlan(homeFood ? 'lunch_local' : b[2],kind,items);
      lx?.manual?.(kind,matched);
      if (matched) fin(label || items?.[0] || S.curGu || ak, price);
    };
    const pending = life.orders?.pending;
    const pendingFx = pending && pending.slot === life.slot && typeof pending.fx === 'string' && pending.fx;
    lx?.step(dt, { travel: how, ff: S.speedMult > 1 ? S.speedMult * .75 + 1 : 0, note: o => ffNote(o), n, b, an, tx, tz, d, h, pt: life.ptDay === life.done, online: life.online, sleeping: life.sleeping, done: life.done.has(k), fin,
      orders: life.orders, pendingFx, meeting: waiting, inDrawer: S.open,
      reserve: fx => { if (life?.done === today && !today.has(k) && markSlot(life, g, b, h, fx)) saveSlots(g); },
      paid: (shop, planned) => recordOrder(life, g, b, h, shop, planned), rain: effW() === NK[26], adv: m => advanceLife(S, m) });
    const arrived = d <= (an.r || 45);
    if (!waiting && !life.done.has(k) && (homeFood ? arrived || skipping && skipOk :
        arrived && meetsPlan(b[2]) && !pendingFx && !lx?.owns?.(b[2]))) fin();
    else if (skipping && skipOk && !waiting && !life.done.has(k)) offDone(b[2], fin, an.label || S.curGu || ak, mealAt);
    else if (skipping && !skipOk && !life.done.has(k) && life.awayK !== k && life.skipHome?.at == null) { life.awayK = k; ffNote({ away: 1, night: life.sleeping ? 1 : 0 }); } // 28차: 집 밖에서 넘긴 집 칸
    // 끼니때(8시, 12시 반, 18시 반)를 지나는데 3시간 안에 먹은 끼니가 없으면 집이나 근처에서 먹은 것으로 (집밥 장보기 몫, 추정). 15시 반은 오후 간식 (2,000원, 추정)
    //   22차: 요약에 끼니 이름(아침, 점심, 저녁)을 남기고, 잠에서 깨면 3시간 안에 먹은 끼니가 없을 때 아침을 먹는다 (집밥, 같은 지갑 길)
    if (skipping) {
      const [ph, woke] = skipTick(b, h), fed = (at = h) => life.ate != null && (at - life.ate + 24) % 24 < 3;
      if (outH && life.skipHome?.at != null) { /* 31차: 집으로 가는 중 (찜질방도, 사 먹기도 아님) */ } else if (outH) awayDo(h, ph, woke, t => awayPlanned(n.plan, t, homeMealSlot)); else { // 29차: 집 밖이면 근처에서 사 먹고 찜질방에서 잔다
      const eat = (t, sn, at = h) => { if (!sn) life.ate = at; dispatchEvent(new CustomEvent('koop:act', { detail: { fx: sn ? 'eat' : 'offmeal', w: sn ? .6 : 1, slot: 1 } })); const v = Math.min(sn ? 2000 : HOME_MEAL, QW?.state?.won ?? 0); if (v > 0 && QW.addWon?.(-v) !== false && !sn) ffNote({ meal: 1, done: t < 10.5 ? '아침 식사' : t < 16 ? '점심 식사' : '저녁 식사' }); };
      if (woke && !fed() && (h >= 10.5 || !plannedMeal(n.plan, 8))) eat(h < 10.5 ? 8 : h);
      // 23차 비평: 늦은 아침(10시 반)을 먹으면 12시 반 점심을 건너뛰어 17시대에 배고픔이 바닥(6)으로. 끼니때 배고픔이 35 아래면 3시간 안에 먹었어도 한 끼, 깨어 있는데 20 아래면 1시간 반 뒤 언제든 (단순화)
      const hun = G()?.life?.state?.n?.hun ?? 100, ago = (h - (life.ate ?? -99) + 24) % 24;
      if (!life.sleeping) for (const t of [8, 12.5, 15.5, 18.5]) {
        if ((t - ph + 24) % 24 >= (h - ph + 24) % 24 || plannedMeal(n.plan, t)) continue;
        // 15:30 간식은 그 시각에 3시간이 지났을 때만 산다. 예정된 점심이 없는 날은 12:30 집밥부터 센다.
        const snack = t === 15.5;
        if (fed() && (snack || hun >= 35 || ago <= 1.5)) continue;
        if (!snack || !fed(t)) eat(t, snack, dt > 0 ? t : h);
      }
      if (!life.sleeping && !homeFood && hun < 20 && (h - (life.ate ?? -99) + 24) % 24 > 1.5) eat(h);
      }
    } else life.ph = null;
    // 작은 사건: 출근,업무 블록 절반이 지나도 멀면 직장 전화, 자유 시간엔 가까운 이웃의 심부름 부탁.
    if (dutyNow(n, b) && life.ptDay !== life.done && !life.done.has(k) && life.lw !== k && h - b[0] > (b[1] - b[0]) * .5 && d > 300) { life.lw = k; if (!ffOn()) onToast?.(trTpl(L.late, [an.label], [0])); }
    const q = life.q, due = !q && (life.qT = (life.qT || 0) + dt) > 100 && !/comm|work|home/.test(b[2]);
    const nb = due && !waiting && S.active.find(a => a.npc !== n && !isKid(a.npc) && d2(a.x, a.z, px, pz) < 12 &&
      canStop(a) && sameLevel(a,st.pos) && !(a.talkT > 0) && !needsSpace(memoriesFor(a.npc).book[a.npc.uuid]?.bond,Date.now()));
    if (nb) {
      const op = S.citizens.flatMap(c => L.qa.map(k => c.anchors[k]).filter(t => t && (t.d = d2(toX(t.lon), toZ(t.lat), px, pz)) > 120 && t.d < 900)), to = op[hashString(nb.npc.uuid) % op.length], qx = to && toX(to.lon), qz = to && toZ(to.lat);
      if (to) { life.q = { m: nb.npc, l: to.label, x: qx, z: qz }; sayAt(trTpl(L.ask, [nb.npc.displayName, to.label], [1]), () => ({ x: nb.x, y: (nb.y ?? st.pos.y) + 2, z: nb.z }), onToast, 'info', nb.npc); }
      life.qT = 0;
    }
    if (q && d2(q.x, q.z, px, pz) <= 30) { life.q = null; pAff.set(q.m.uuid, cl((pAff.get(q.m.uuid) || 0) + .2, 0, 1)); pay(60, 3e3, q.m, fmtTpl(L.qmem, [q.l])); onToast?.(trTpl(L.qdone, [q.m.displayName])); }
    // 8차: 화면 아래 띠(#npc-ticker)는 폰에서 조이스틱과 버튼을 덮어 없앴다. 같은 내용은 장소 카드(#hud) 안 한 줄로 옮긴다
    //   (장소 카드를 눌러 펼칠 때만). 0.5초마다, 글이 바뀔 때만 고친다
    // 14차 비평: 목표 가게가 바뀌면(간판이 실려 다시 고름) 0.5초를 기다리지 않고 바로 HUD 이름을 바꾼다 (느린 기기에서 옛 가게 이름이 몇 초 남았다)
    // 16차 비평: 집에서 쉬기, 근무, 잠은 그 자리에 있어야 하는 칸이다. 도착 표시를 한 번 받고 2.4 km를 떠나도 'Arrived ✓'가 남았다.
    //   이 칸은 지금 거리로 도착을 다시 잰다 (집 60 m, 일터는 임금을 쌓는 150 m, life-pay.js NEAR_WORK). 칸 완료와 임금은 그대로
    const away = (b[2] === 'home_rest' && d > 60 || b[2] === 'work_focus' && d > NEAR_WORK) && !rest;
    // 지도 핀 (public/npc/goal-pin.js): 아직 할 일이거나 그 자리를 떠난 칸이면 목표(자동 생활이 역으로 먼저 가면 그 역), 마친 칸은 지운다
    { const dn = life.done.has(k) && !away, vv = !dn && lx?.dest?.()?.via, lb = an.label;
      life.pin = dn || !lb || lb === '근처 가게 찾는 중' ? null : { x: tx, z: tz, label: lb, act: b[2], shop: !!an.shop, talk: !!an.talk, via: vv && Number.isFinite(vv.x) ? { x: vv.x, z: vv.z, label: vv.label } : null }; }
    const gk = k + '|' + an.label + '|' + life.done.has(k) + away;
    if (gk !== life.gk) { life.gk = gk; life.hT = 0; }
    if (skipping || (life.hT = (life.hT || 0) - dt) > 0) return; life.hT = .5; // 빨리 감는 칸마다 장소 카드를 다시 그리지 않는다 (끝나고 한 번)
    const me = hudMe(); if (!me) return;
    // 9차: 한 줄 요약(그림, 일과, 거리, 방향)은 PC와 폰 모두 늘 보이고, 장소, 다음, 누구는 PC는 아래 줄과 마우스 올림, 폰은 카드를 눌러 펼칠 때.
    //   조각마다 따로 <span>이라 영어 화면에서 낱말 사전으로 바뀐다 (장소 이름은 data-pl, 사람 이름은 data-pn: 한글을 남기지 않음)
    //   이번 일과를 마쳤으면 같은 줄에 다음 일과(시각, 이름, 거리, 방향)를 잇는다
    const km = m => m >= 1000 ? (m / 1000).toFixed(1) + 'km' : m + 'm';
    const sp = x => `<span>${esc(x)}</span>`, ok = life.done.has(k) && !away, nm = (t, hh) => (t === 'home_rest' && hh ? '자는 중' : t === 'commute_transit' && !n.plan.some(r => r[2] === 'work_focus') ? '이동 중' : t === 'commute_transit' && (n.sim?.role === 1 || n.sim?.role === 2 || /학생|어린이/.test(n.occupation || '')) ? '등하굣길' : HM_NAME[t]) || activityName[t] || ui.ak[t] || t; // 12차: 낮잠(밤 근무 뒤)과 집에서 쉬기를 나눠 보인다. 142차: 오늘 일이 없는 사람(가사, 은퇴)의 이동은 출퇴근길이 아니다. 143차: 학생과 어린이는 등하굣길
    const nr = ok && n.plan.find(r => r[0] > b[0] && r[0] + r[2] !== k), na = nr && (nearLeisure(n, nr[2], n.anchors[nr[3]]) || n.anchors.home), nd = na ? round(d2(toX(na.lon), toZ(na.lat), px, pz)) : 0;
    // 10차: 폰 한 줄에서 일과 이름(.hm-t)만 줄어들고 거리(.hm-d)와 방향(.hm-r)은 늘 보이게 (npc.css)
    const tn = x => `<span class="hm-t">${esc(x)}</span>`, rd = x => { const I = globalThis.__i18n, [a, ...w] = String(I?.on ? I.tr(x) : x).split(' '); return w.length ? `<span class="hm-r">${esc(a)}<span class="hm-rl"> ${esc(w.join(' '))}</span></span>` : `<span class="hm-r">${esc(x)}</span>`; };
    const nowT = stay ? 'home_rest' : title; // 날씨나 밤 때문에 공원 대신 집이면 할 일 줄도 집에서 쉬기로 보인다
    const now = `<span class="hm-e">${life.sleeping ? '😴' : HM_ICON[nowT] || '📍'}</span> ${tn(nm(nowT, life.sleeping))}`, nt = nr && meal(nr[2], nr[0]);
    // 13차 비평: 근무 중에는 다음 일과 대신 지금까지 일한 시간과 쌓인 임금(모형 추정), 끝나는 시각
    const wk = ok && b[2] === 'work_focus' && life.wk?.hrs >= .05 && !life.wk.paid && life.wk;
    // 14차 비평: 이미 임금을 받은 근무에 다시 깃들면 0원인 까닭을 보인다
    const pdW = !wk && ok && b[2] === 'work_focus' && paidIv(k).length;
    // 15차 비평: 목표 가게 안에서도 HUD가 '0m, E 키: 가게'라 계산대로 가야 하는 줄 몰랐다. 안에서는 계산대까지 거리와 방향
    //   자동 생활이 역으로 먼저 걸어가면(목표에서 멀어짐) 거리와 방향은 그 역까지, 뒤에 '경유: 역'
    const rm = !ok && g?.interact?.room?.(), cw = rm?.counter && an.shop && rm.name === an.label && rm.counter, via = !ok && !cw && lx?.dest?.()?.via;
    const tg = cw ? { x: cw[0], z: cw[1] } : via;
    // 16차 비평: 계산대에서 E를 누를 수 있는데도 HUD가 '2m'였다. E가 계산대 주문이면 '여기'
    const cwE = cw && g?.interact?.current?.inRoom && g.interact.current.kind === 'shop';
    const go = cwE ? `${now} <span class="hm-d">${sp('여기')}</span>` : tg ? `${now} <span class="hm-d">${km(round(d2(tg.x, tg.z, px, pz)))}</span> ${rd(dir(tg.x, tg.z))}` : pdW ? `${now} ${sp('✓ 이 근무 임금은 이미 받음')}` : wk ? `${now} <span class="hm-d">${sp(fmtTpl('{0}시간, +{1}원', [wk.hrs.toFixed(1), (round(wk.hrs * hourly(n) / 10) * 10).toLocaleString()]))}</span> <span class="hm-r">~${fmtClk(b[1] % 24)}</span>` : ok ? (nr ? `<span class="hm-k">${now} ✓, </span><span class="hm-e">${HM_ICON[nt] || '👉'}</span> <span class="hm-r">${fmtClk(nr[0])}</span> ${tn(nm(nt))} <span class="hm-d">${km(nd)}</span> ${rd(dir(toX(na.lon), toZ(na.lat)))}` : now + `<span class="hm-o">, ${sp(L.ok)}</span>`) : `${now} <span class="hm-d">${km(d)}</span> ${rd(dir(tx, tz))}`;
    const gap = ok && nr && !wk && !pdW && !life.sleeping ? (nr[0] - h + 24) % 24 : 0, pk = gap > .75 ? skipPeek(h, px, pz) : null;
    if (pk && lx?.on && life.idleK !== k && !(globalThis.__needQuietTo > performance.now())) { life.idleK = k; onToast?.(trTpl('도착했어요. 다음 일과 {0} {1}까지 {2}분 남았어요. 시계를 누르면 {3}까지 넘겨요.', [fmtClk(pk.row[0]), pk.name, round(gap * 60), fmtClk(pk.at)])); }
    const ht = `<div class="hm-a"${!ok || (nr && !wk && !pdW) ? ' data-route' : ''}>${go}<span class="hm-p"><span class="hm-cm">, </span>${cw ? sp('계산대에서 주문하기') : via ? `${sp('경유:')} <span data-pl>${esc(/역$/.test(via.label) ? via.label : via.label + '역')}</span>, ${sp('그다음')} <span ${an.shop ? 'data-ps' : 'data-pl'}>${esc(an.label)}</span>` : `${!ok && an.pre ? `<span class="hm-x">${sp(an.pre)} </span>` : ''}<span ${an.talk && !ok ? 'data-pn' : an.shop && !(nr && !wk) ? 'data-ps' : 'data-pl'}>${esc((nr && !wk ? na : an).label)}</span>`}</span><i class="hm-v" aria-hidden="true">▾</i></div>`
      + (pk ? `<div class="hm-n hm-sk"><button type="button" data-skip>⏩ ${esc(trTpl('{0}까지 넘기기', [fmtClk(pk.at)]))}</button> ${sp('다음:')} ${esc(fmtClk(pk.row[0]))} ${sp(pk.name)}</div>` : '')
      + (life.q ? `<div class="hm-n">📦 <span data-pn>${esc(life.q.m.displayName)}</span>: <span data-pl>${esc(life.q.l)}</span> ${round(d2(life.q.x, life.q.z, px, pz))}m ${sp(dir(life.q.x, life.q.z))}</div>` : nextLine(g, px, pz, ok, dir))
      + `<div class="hm-c"><b data-pn>${esc(n.displayName)}</b> (${sp(n.age + '세')}, ${sp(occOf(n))}) ${fmtClk(h)}</div>`;
    life.goalD = ok ? nd : d;
    const activity = (!wk && !pdW && nt) || title;
    if (me.dataset.activity !== activity) me.dataset.activity = activity;
    if (me.dataset.h !== ht) { me.dataset.h = ht; me.innerHTML = ht; }
    me.hidden = false;
  }
  // 장소 카드 안 '지금 이 사람' 줄 (#hud-me). 띠를 지울 때 함께 지운다
  function hudMe(off) {
    const hud = D.getElementById('hud'); let me = D.getElementById('hud-me');
    if (off) { me?.remove(); return null; }
    if (!me && hud) { me = D.createElement('div'); me.id = 'hud-me'; me.className = 'sub'; me.hidden = true; hud.append(me);
      me.addEventListener?.('click', e => { if (!e.target?.closest?.('[data-skip]')) return; e.stopPropagation(); e.preventDefault(); skipBand(); }); }
    return me;
  }
  // 브라우저 내장 AI (tier3, 선택 기능): 고른 사람만 public/llm/npc-llm.js와 모델을 받는다. 준비 전에는 미리 써둔 대사로 대답한다.
  const LM = 'tier3', lmKey = KEY + '.llm', lmMod = () => import(/* @vite-ignore */ new URL('llm/npc-llm.js', D.baseURI).href);
  const lmGet = () => lmMod().then(m => m.get(cfg.model, t => H('tier', t)), () => 0);
  const lmPick = on => { try { on ? (localStorage[lmKey] = cfg.model) : localStorage.removeItem(lmKey); } catch {} on && lmGet(); };

  // 대본 대화 다양화: 플레이어 말의 의도(인사, 밥, 날씨, 약속 등)를 골라 templates.json ci 문장으로 답하고,
  // 같은 시민에게 최근 한 말은 되풀이하지 않는다. 브라우저 AI를 켠 경우에는 그 답을 그대로 쓴다.
  const CI = T.ci; CI && (CI.rx ||= CI.order.map(k => [k, RegExp(CI.re[k], 'i')])); // templates.json ci, 템플릿과 함께 받는다
  const said = new Map(), JS = { '이에요': '예요', '이야': '야', '이라': '라', '이네': '네', '이었': '였', '이 ': '가 ' };
  const fillC = (s, v) => s.replace(/\{(\w+)\}(이에요|이야|이라|이네|이었|이 )?/g, (_, k, j) => {
    const x = String(v[k] ?? ''), q = x.charCodeAt(x.length - 1) - 0xAC00;
    return x + (j ? (q >= 0 && q < 11172 && q % 28 === 0 ? JS[j] : j) : '');
  });
  function vary(n, c, text, lv, rep, table, raw = text) {
    const rc = said.get(n.uuid) || [], pick = a => { const fr = a.filter(x => !rc.includes(x)); return (fr.length ? fr : a)[Math.random() * (fr.length || a.length) | 0]; };
    if (CI) {
      const h = effH(), P = CI[lv === 'L0' ? 'c' : 'p'], u = String(text).trim(), it = u !== ui.gr && (table && /^(?:how(?:’s|'s| is) |what(?:’s|'s| is) on )?(?:the )?menu[?.! ]*$/i.test(u) ? 'eat' : CI.rx.find(([, r]) => r.test(u))?.[0]);
      const nx = n.plan?.find(r => r[0] > h && r[2] !== 'home_rest'), an = n.anchors || {};
      const v = { o: occOf(n), d: n.districtShort || n.district, p: c.placeLabel, h: an.home?.label, l: an.leisure?.label || c.placeLabel, k: an.work?.label || c.placeLabel,
        t: CI.tod[h < 5 ? 0 : h < 11 ? 1 : h < 14 ? 2 : h < 18 ? 3 : h < 21 ? 4 : 5], a: ui.ak[c.activity] || c.activity, wx: CI.wxk[c.weather] || T.wk[c.weather] || c.weather,
        x: nx ? fmtClk(nx[0]) + ' ' + (CI.xk[nx[2]] || ui.ak[nx[2]]) : CI.xk.home_rest, q: qEcho(u) }; // 31차: 낱말 가운데서 자르지 않는다
      // 대화 중간에 다시 인사하는 기본 문장(t0 3번 묶음)은 맞장구 문장으로 바꾼다.
      const hiAgain = u !== ui.gr && rc.length && T.t0[lv]?.[3]?.some(t => rep.startsWith(t.split('{')[0]));
      // The phone fallback can mention texting or ask us to meet up.
      // A shared table knows what arrived, including prepaid drinks.
      const seated = table && T.atTable?.[lv === 'L0' ? 'c' : 'p'];
      if (seated && it === 'eat') v.dish = table.served || table.last;
      // 33차 비평: '근처에 싸게 점심 먹을 데?'에 10 km 떨어진 '서울숲 근처 커피'로 답했다. 먹을 곳을 물으면 지금 자리 1 km 안 문을 연 식당(없으면 그 동네)과 먹는 이야기로
      const eatW = !seated && it === 'eat' && P.eatW && /\b(?:where|near|nearby|around|cheap|recommend|good place)\b|어디|근처|싼|싸게|추천|맛집/i.test(u + ' ' + raw);
      if (eatW) { const e = nearHere(n)?.eat; v.l = e?.label || (an.home?.label || '').split(/\s+/).filter(w => /[동읍면가]$/.test(w)).pop() || v.d; }
      const line = seated?.[v.dish ? table.served ? 'served' : 'last' : it];
      if (it || hiAgain || rc.includes(rep)) { const pool = line || (eatW ? P.eatW : P[it]) || P.any; rep = fillC(pick(v.q ? pool : pool.filter(t => !t.includes('{q}')).concat(pool.length && pool.every(t => t.includes('{q}')) ? P.any : [])), v); } // 되물을 말이 없으면 되묻지 않는 대답
    }
    rc.push(rep); rc.length > 8 && rc.shift(); said.set(n.uuid, rc);
    return rep;
  }

  // 시민 자기 이야기(public/npc/npc-story.js): 하루, 일, 동네, 가족, 요즘 일을 물으면 그 시민의 시뮬레이션 상태로 답한다.
  // 정치, 선거, 정책 질문은 브라우저 AI에도 넘기지 않고 일상 이야기로 돌린다. AI 답에 정치 이야기가 섞이면 자기 이야기로 바꾼다.
  // 처음 말을 걸 때만 불러온다 (게임 시작과 매 프레임 비용 0)
  // 마음 모형(public/npc/psyche.js, docs/research/PSYCHE.md)도 함께 받는다: 기분, 외로움, 스트레스가 대화와 말벗 보상, 빙의 시작 상태에 들어간다
  let SY = null, syQ = null, PY = null, SJ = null;
  const syP = () => syQ ||= Promise.all([import(/* @vite-ignore */ new URL('npc/npc-story.js', D.baseURI).href), fetch(new URL('data/npc/stories.json', D.baseURI)).then(r => r.json()),
    import(/* @vite-ignore */ new URL('npc/psyche.js', D.baseURI).href).then(m => m.load(D.baseURI, { rain: () => effW() === NK[26] })).catch(() => null)])
    .then(([m, j, py]) => (PY = py, SJ = j, SY = m.create(j, { now: effH, findAg, xz: (la, lo) => [toX(lo), toZ(la)], hobby: n => npkTrait(n)[0], ak: k => ui.ak[k] || k, tie: k => ui.tie?.[k] || k, psy: py ? n => py.state(n) : void 0 })), () => null);
  // 말벗: 외롭거나 고립된 시민과 진짜로 이야기를 나누면(인사 말고) 하루 한 번 그 시민의 외로움이 풀리고, 3일째에는 단골 이웃이 된다
  function comfort(n, lv) {
    const k = PY && !isKid(n) ? PY.comfort(n) : 0; if (!k) return null;
    const s = PY.state(n), U = SJ.ui || {};
    onToast?.(fmtTpl(k === 2 ? U.friend : s.p.lonely ? U.comfort : U.visit, [n.displayName, s.r.visits]));
    dispatchEvent(new CustomEvent('koop:act', { detail: { fx: 'jeong', u: n.uuid, n: n.displayName } })); // 나의 생활: 정을 나눴어요
    return s.p.lonely && k === 1 ? SY.say(n, 'thanks', lv) : '';
  }

  // r=2 is a private introduction in this body's eight-line conversation.
  // Do not infer an alias from a profile, an old save, quoted speech or a job.
  function introduction(text) {
    if (typeof text !== 'string') return;
    const s = text.trim().replace(/^(?:안녕하세요|반갑습니다)[,.!~ ]+/, '')
      .replace(/[.!~ ]+(?:잘 부탁드려요|잘 부탁드립니다|만나서 반가워요|반갑습니다)[.!~ ]*$/, '')
      .replace(/[.!~ ]+$/, '');
    const nick = /^(?:저를\s*|절\s*)?([가-힣]{1,6}?|[A-Za-z]{2,16})이?라고\s*불러\s*(?:줘요?|주세요)$/.exec(s) ||
      /^(?:my name is|call me|please call me) +([a-z]{2,16}|[가-힣]{1,6})$/i.exec(s);
    if (nick) return nick[1];
    const m = /^(제\s*이름은|제\s*별명은|내\s*이름은|저는)\s*([가-힣]{2,5}?|[A-Za-z]{2,16})(?:이에요|예요|입니다)$/.exec(s);
    if (!m || /^(?:비밀|익명|가명|없음)$/.test(m[2])) return;
    const name = m[2];
    // A bare "저는 …" can also identify a job, place or order. Only accept
    // conventional introductions here. Explicit nicknames above are unrestricted.
    if (!/^저는$/.test(m[1]) || GIVEN.f.includes(name) || GIVEN.m.includes(name)) return name;
    if (name.length === 3 && SUR.includes(name[0]) &&
        !/(?:학생|입생|직원|선생님|회사원|직장인|한국인|사람|주민|간호사|사원|주부|직자)$/.test(name)) return name;
  }

  function recognition(text, name, history, b, now, turn, last, memories) {
    const greeting = text === ui.gr;
    if (greeting) {
      if (!name || !history?.visits || now-history.last < 60000) return;
      if (turn?.action === 'offer')
        return [`${name} 씨!`, turn.line].join(' ');
      if (turn) return; // honour a quiet wave, outing, or other promised response
    }
    const ask = text.trim().replace(/[.!?~。！？ ]+$/, '');
    const byName = /^(?:(?:제|내)\s*(?:이름|별명)(?:이|을|은)?\s*(?:기억(?:하세요|하시나요|해요?|나(?:세요|요)?)|뭐(?:였죠|였지|죠|예요|야))|(?:do you )?remember my name|what(?:'s| is| was) my name)$/i.test(ask);
    const relation = /^(?:우리(?:는)?\s*(?:무슨|어떤)\s*사이(?:예요|였죠|죠|야|인가요)|are we friends)$/i.test(ask);
    if (!greeting && !byName && !relation && !/^(?:(?:저|저를|절|나|날)\s*기억(?:하세요|하시나요|해요?|나(?:세요|요)?)|(?:do you )?remember me)$/i.test(ask)) return;
    const status = bondStatus(b,now);
    const place = history && (now-history.last >= 60000 ? history.place : history.previous);
    const shared = place ? `지난번에 ${place}에서 얘기 나눴잖아요.` :
      history?.visits && memories?.some(e => e.tags?.includes('greeting') && e.timestamp <= now && now-e.timestamp < 60000)
        ? '방금 여기서 인사했잖아요.' : '오늘 처음 인사하는 것 같아요.';
    if (relation) {
      if (status === 'close') return '우리, 친구 하기로 했잖아요.';
      if (status === 'trusted') return '이젠 속얘기도 편하게 나누는 사이예요.';
      if (status === 'friendly') return '보면 반갑게 안부를 묻는 이웃이죠.';
      return shared;
    }
    if (!greeting && !byName) return name && place ? [`${name} 씨, 기억하죠!`,shared].join(' ') : shared;
    const lead = byName && !name ? '이름은 잘 모르겠어요.' :
      !name ? '' : greeting ? `${name} 씨, 또 뵙네요!` : `${name} 씨라고 하셨죠.`;
    let line;
    if (b?.listened && !b.need && b.status !== 'cooling' && b.at <= now) {
      if (b.last === 'quiet') line = '말없이 곁에 있어 주셔서 마음이 좀 가벼워졌어요.';
      if (b.last === 'joke') line = '그때 같이 웃고 나니까 한결 나아졌어요.';
      if (b.last === 'cheer') line = '그때 응원해 주신 덕에 용기가 좀 났어요.';
    }
    if (line && last?.includes(line)) line = '';
    if (!line && greeting) line = shared;
    return [lead,line].filter(Boolean).join(' ');
  }

  // A phone thread has its own recipient. It never takes over the
  // face-to-face selection, even while both panels happen to be open.
  function chat(id, text) {
    const n = findNpc(id), log = chatMap.get(id);
    if (!n || !text && log?.length) return;
    return sendUtterance(text || ui.gr, !!log?.length, null, null, n);
  }
  // 19차 비평: 대화 답이 그 사람의 하루와 상관없는 빈말이었다. 영어 화면에서는 한국어 이야기 문장이 로마자 조각('Jigeumeun')이 되므로
  //   그 시민의 일과에서 바로 문장을 만든다: 마친 일과, 지금 하는 일과 자리, 다음 일정, 일 (한국어 화면은 npc-story 문장 그대로)
  // 21차 비평: 답이 일정표를 읽는 것 같았고('오늘 09:45: ..., 마쳤어요. 오늘 11:15: ... 지금: ...'), 다음 질문에도 같은 '지금' 문장이 되풀이됐다.
  //   질문마다 사실 하나로 한두 문장만 답하고, 같은 사람에게 이미 한 말은 다음 사실로 넘긴다. 지금 하는 일은 머리글과 같은 값(ctxFor activity)
  const saidF = new Map(), goneTo = new Set();
/* 21차: 영어 화면의 장소는 HUD처럼 '동, 구, 시' 순서. 앞쪽 행정구역 낱말만 뒤집고 나머지(집 종류, 층)는 괄호로 붙인다. 한국어 화면은 그대로 */
const enPlace = (h, I = globalThis.__i18n) => { if (!I?.on || !h) return h; const w = String(h).trim().split(/\s+/); let k = 0; while (k < w.length && /^(서울|부산|대구|인천|광주|대전|울산|세종|경기|강원|충북|충남|전북|전남|경북|경남|제주)$|[^\s]+(특별시|광역시|도|시|군|구|읍|면|동|리|가)$/.test(w[k])) k++; if (k < 2) return h; const a = w.slice(0, k).reverse().map(t => I.place(t)).join(', '), r = w.slice(k).filter(t => !/^(집|동네)$/.test(t)).join(' '); return r ? a + ' (' + I.place(r) + ')' : a; };
  function dayFacts(n, c, si) {
    const h = effH(), rows = (n.plan || []).filter(r => r[2] !== 'home_rest'), nm = r => ui.ak[meal(r[2], r[0])] || r[2];
    const dn = rows.filter(r => r[1] <= h).at(-1), nx = rows.find(r => r[0] > h), act = c.activity && (ui.ak[c.activity] || c.activity), hm = n.anchors?.home?.label;
    const F = {
      occ: !noOcc(n) && (() => trTpl('제 일은 {0}이에요.', [occOf(n)])),
      done: dn && (() => trTpl('오늘 가장 기억에 남는 건 {0}쯤 {1}이에요. 나쁘지 않은 하루예요.', [fmtClk(dn[0]), nm(dn)])),
      cur: act && (() => trTpl('지금은 {0}, {1} 근처예요.', [act, c.placeLabel || n.districtShort || ''], [1])),
      next: nx && (() => trTpl('이따 {1}에는 {0} 일정이 있어요.', [nm(nx), fmtClk(nx[0])])),
      home: hm && (() => trTpl('요즘은 집({0})과 동네를 오가며 지내요.', [enPlace(String(hm).replace(/\s*\d+층.*$/, ''))], [0])),
    };
    const order = si === 'all' ? ['occ', 'home', 'done', 'next'] : si === 'recent' ? ['home', 'next', 'done', 'cur'] : ['done', 'cur', 'next', 'home'];
    const said = saidF.get(n.uuid) || new Set(), k = order.find(x => F[x] && !said.has(x)) || order.find(x => F[x]);
    if (!k) return '';
    said.add(k); saidF.set(n.uuid, said);
    return F[k]();
  }
  // 19차 비평: 영어 화면의 질문 단추는 영어 글을 보내 한국어 의도(하루, 요즘, 사는 얘기)를 못 찾고 빈말로 답했다. 단추 원문(한국어)으로 의도를 찾는다
  const koOf = s => ui.st?.find(k => k === s || globalThis.__i18n?.tr?.(k) === s) || enAsk(s) || s; // 31차: 영어로 쓴 말도 칩과 같은 뜻으로 (en-intent.js)
  async function sendUtterance(text, met, invite, choice, remote) {
    const n = remote || S.sel, playerAtStart = life;
    if (!n || S.disposed || localSelf(n.uuid) || !walletHolder()) return;
    if (!remote && text !== ui.gr) session = null;
    const { journal, book } = memoriesFor(n), now = Date.now(), district = remote ? '' : S.curGu;
    const c = ctxFor(n), ir = interFor(n), ms = getMem(n), msgs = chatMap.get(n.uuid) || [];
    const redraw = () => { if (!remote && S.sel === n) render(text,c); };
    if (/(?:\d[\s().+-]*){7}|\S+@\S+/.test(text.normalize('NFKC'))) {
      msgs.push({t:'개인 연락처는 남기지 않을게요.'});
      chatMap.set(n.uuid,msgs); if (!remote) render(); return;
    }
    // No silent "offer", automatic affinity or schedule credit while the
    // other person has asked for space. The bond card still offers repair.
    if (needsSpace(book[n.uuid]?.bond,now)) {
      const line = '아직은 조금 더 시간이 필요해요.';
      if (msgs.at(-1)?.t !== line) msgs.push({t:line});
      chatMap.set(n.uuid,msgs); if (!remote) render(); return;
    }
    const peer = !remote && !invite && text !== ui.gr && S.open && nearbyAdult(n);
    const local = canChat(n,peer), manual = local && life?.manual;
    // The same drawer also lists people who are away. Only a meeting
    // within earshot can leave a memory of meeting in this district.
    const speaker = !remote && S.open && (peer || present(n.uuid));
    const metHere = onFootWith(n,speaker) && (!!peer || inEarshot(speaker));
    const intro = text !== ui.gr && introduction(text);
    // The live receipt can already include today's drink. A table keeps
    // the previous visit with this particular guest and storefront.
    const table = local && peer.table, when = local && orderWhen(text);
    const prior = when === 'last' && !table && bondStatus(book[n.uuid]?.bond,now) === 'close' &&
      sharedOrder(G(),life?.n?.uuid,n.uuid);
    const later = tableReply, date = local && peer.afterMeet;
    tableReply = null;
    const cancel = date?.request && !date.until && date.body === life?.n?.uuid && noTable(text,date.request);
    if (cancel) delete peer.afterMeet;
    const arrival = !remote && !intro && !invite && !choice && S.open &&
      (atMeeting(n) ? welcome(text) : cancel ? declineTable : !waiting && local && later?.(peer,text));
    const previous = msgs.slice(-8).findLast(m => m.r === 2);
    const name = previous && introduction(previous.t);
    const history = journal.recall(n.uuid);
    const note = !invite && !choice && !arrival && (remote ?
      G()?.wishTalk?.(n.uuid) : !atMeeting(n) && (local || text === ui.gr && S.open && canChat(n,nearbyAdult(n))) ? checkIn(n,now) : null);
    const [question,response,again] = note ? checkInLines(note) : [];
    const answerNote = note && text === question;
    const news = journal.heard(n.uuid,now);
    const actor = metHere && n.age >= 19 && speaker;
    const route = destinations(n);
    const back = text !== ui.gr && reverseStart(route,history?.outing);
    const story = !invite && text.endsWith('얘기하기') && walkStory(n,journal,findNpc);
    const trip = remote || choice || intro || arrival ? null : invite ? askFriend(text,invite) :
      story && story.friend.uuid === n.uuid && text === story.label ? askFriend(story.request,story) :
      back && text === `${back.name}부터 걸을래요` ? reverseWalk(route,history.outing,atWalkingStop(distanceTo(back))) :
      outingTurn(text,text === ui.gr,route,history?.outing,ui.rd.sAsk,
        atStop(selectedStop(route,history?.outing),route,history?.outing),st?.pos || null,
        (text === ui.rd.sAsk || /walking paths/i.test(text)) && nearHere(n,distanceTo(selectedStop(route,history?.outing)))) ||
      (text !== ui.gr && askFriend(text,friendWalk(n,journal,findNpc)));
    if (trip && trip.action !== 'notice' && trip.action !== 'share') {
      const next = trip.kind || trip.action;
      const d = distanceTo(trip.action === 'waterway' ? nextWaterway(route,history.outing,st?.pos || null) :
        trip.action === 'askFriend' ? route.later[trip.kind] :
        trip.action === 'reverse' && !trip.here ? back :
        next === 'detour' ? selectedStop(route,{...history.outing,next}) :
        next ? route[next] : selectedStop(route,history?.outing));
      if (Number.isFinite(d) && !trip.near && d > (text === ui.rd.sAsk || /walking paths/i.test(text) ? 1000 : 1600)) trip.line += ` 여기서 직선으로 약 ${(d/1000).toFixed(1)}km예요.`;
    }
    const promise = !remote && !arrival && promiseTurn(text,text === ui.gr,history,now,district,!!actor,actor?.activity);
    // A fresh suggestion can wait. A promise already made still comes first.
    const passer = !remote && !waiting && !choice && !trip && !invite && S.open && text === ui.gr &&
      (!promise || promise.action === 'offer') && nearbyAdult(n);
    const revisit = passer?.walkBack && canChat(n,passer) && walkedHere(passer,book[n.uuid],history,now);
    if (revisit) {
      if (!revisit.spoken) {
        revisit.spoken = true;
        msgs.push({t:walkLine(revisit)});
        chatMap.set(n.uuid,msgs); saveMem(n);
      }
      return redraw();
    }
    const follow = !remote && again && !(note.tags?.[5] || note.greeted) && text === ui.gr;
    const turn = !remote && !intro && !arrival && (choice || trip ||
      (text !== ui.gr && rumourTurn(text,news,actor && district)) ||
      (follow && promise?.action === 'offer' ? null : promise));
    const welcomeBack = follow && !turn;
    if (welcomeBack && note.tags?.[2] === 'here' && !SY) void syP();
    // This companion has no order of their own. Only the item seen
    // at our table or the previous shared receipt belongs in the reply.
    const request = when && T.atTable?.order;
    const voice = table && T.atTable?.yours && !turn &&
      (request || /^(?:(?:너는?|혹시|그럼)\s*)?(?:뭐|무엇을)\s*(?:드셨(?:어요|나요|습니까)|시키셨(?:어요|나요|습니까)|(?:먹었|마셨|시켰)어(?:요)?|주문하셨(?:어요|나요|습니까))[?？.!~ ]*$|^what did you (?:order|have|eat|drink)[?.! ]*$/i.test(text.trim())) &&
      selectHonorificRegister(n,ir,ir);
    const atTable = voice && fillC(request ?
      request[voice.level][(when === 'last' ? 0 : 2) + (table[when] ? 1 : 0)] :
      T.atTable.yours[voice.level][table.served ? 2 : table.last ? 1 : 0],
      {dish:request ? table[when] : table.served || table.last});
    const privateLine = answerNote ? response || SY?.tell(n,{...c,todHour:effH()},'mind',note.tags[3] === 'f' ? 'L0' : 'L1') ||
      (note.tags[3] === 'f' ? '오늘은 이렇게 너랑 얘기하는 게 제일 좋네.' : '오늘은 이렇게 얘기하는 게 제일 좋아요.') : welcomeBack ? again : intro ? `${intro} 씨, 반가워요!` :
      arrival || prior && menuLine(prior) || atTable || recognition(text,name,history,book[n.uuid]?.bond,now,turn,msgs.at(-1)?.t,ms.entries);
    // A new arrival and an agreed call-and-response can fall on the same turn.
    if (trip && text === ui.gr && promise?.line && promiseState(history?.promise,now) === 'due')
      trip.line += ' ' + promise.line;
    // A neighbour who knows our greeting can open the exchange. Don't put
    // the default small talk in the player's mouth, especially on a quiet wave.
    const initiated = text === ui.gr && (arrival || turn || remote || welcomeBack || S.room && nearbyAdult(n));
    // An arrival answers the invitation. Do not quote it as a conversation topic later.
    if (!initiated) msgs.push({ r: intro ? 2 : arrival ? 3 : 1, t: remote ? text : directionLabel(route,history?.outing,text) || text });
    const prompt = msgs.at(-1);
    chatMap.set(n.uuid, msgs); redraw();
    const sy = SY || (answerNote || welcomeBack || atTable ? null : await syP()), si = !privateLine && sy && text !== ui.gr ? sy.intent(koOf(text)) : null, sc = { ...c, todHour: effH() };
    if (journal !== memoriesFor(n).journal || S.disposed) return;
    const topic = news?.hold ? null : news?.text;
    const w2 = T.soc.we.slice(2).includes(c.activity), evObj = w2 || topic ? { name: topic || c.placeLabel, type: w2 ? c.activity : NT[5] } : null;
    let answer = privateLine || turn?.line || recallLine(text, text === ui.gr, history, news, now, district) ||
      (!remote && !invite && !choice && globalThis.__koopDetail?.recall?.(n.uuid,text,!!globalThis.__i18n?.on));
    let visiting = false;
    // A personal question can elicit a real experience. Invitations, private
    // notes, greetings and the player's own promises keep their usual replies.
    if (!answer && n.sim && !remote && !turn && !invite && !choice && text !== ui.gr && si !== 'pol') {
      const subject = interest(text);
      if (subject && X.neighborFacts) {
        if (n.sim.nsim) prompt.visiting = true;
        const facts = await X.neighborFacts(n,subject);
        if (S.disposed || S.sel !== n || journal !== memoriesFor(n).journal || msgs.findLast(m => m.r) !== prompt ||
            chatMap.get(n.uuid) !== msgs || needsSpace(book[n.uuid]?.bond,Date.now())) return;
        answer = describe(facts,subject,!!globalThis.__i18n?.on);
        visiting = !!(answer && n.sim.nsim);
        if (!visiting) delete prompt.visiting;
      }
    }
    const lf = !answer && cfg.tier === LM && si !== 'pol' && await lmGet(), tr = answer || si === 'pol' || ((n.local || life?.n?.local) && !lf) ? 'tier0' : cfg.tier === LM && !lf ? NID[3] : cfg.tier;
    const familiar = (answerNote || welcomeBack) && (note.role || note.tags[3]) === 'f';
    const res = privateLine ? {reply:privateLine,honorific:voice || (familiar ? T.reg.L0 : T.reg.L1)} :
      await new NemotronBridge({ ...cfg, tier: tr, fetchFn: lf || void 0, apiKey: getKey() }).generateDialogue(mkO(30, [n, ir, {
        ...c, setting:ir.setting, event:evObj, met, ak:ui.ak[c.activity] || c.activity,
        plan:n.plan?.filter(r => r[2] !== 'home_rest').map(r => `${fmtClk(r[0])} ${ui.ak[r[2]]}(${n.anchors[r[3]]?.label})`).join(', '),
        lt:met && tr === 'tier0' && qEcho(msgs.slice(-8).findLast(m => m.r === 1 && m.t !== ui.gr)?.t, 18) || void 0, // 31차: 낱말 경계에서
        lf:sy?.factText(n,sc),
      }, ms.retrieve(mkO(31, [text, Date.now(), c.lat, c.lon, 4])).filter(m => tr === 'tier0' || !m.memory.tags.includes('p')), text]));
    if (S.disposed || !walletHolder() || journal !== memoriesFor(n).journal || needsSpace(book[n.uuid]?.bond,Date.now()) ||
        (visiting && (S.sel !== n || chatMap.get(n.uuid) !== msgs))) return;
    const { honorific: h, compliance: cp } = res;
    if (res.tierUsed === 'tier0' && !res.injectionDetected) res.reply = (globalThis.__i18n?.on && (si === 'day' || si === 'all') && (sy.brief?.(n, sc, si, h.level) || dayFacts(n, c, si))) || (si ? sy.tell(n, sc, si, h.level) : vary(n, c, koOf(text), h.level, res.reply, peer?.table, text));
    else if (sy?.pol(res.reply)) res.reply = sy.tell(n, sc, 'day', h.level);
    const faceToFace = metHere && !visiting && S.open && S.sel === n && S.curGu === district &&
      present(n.uuid) === speaker && onFootWith(n,speaker) && inEarshot(speaker);
    // A phone reply can help a lonely friend. Browsing the directory
    // cannot, and server visitors must not claim a local person's days.
    const conversation = (remote || faceToFace) && !res.injectionDetected;
    const thanks = conversation && !n.sim?.nsim && !turn && text !== ui.gr && sy && si !== 'pol'
      ? comfort(n, h.level) : null;
    if (thanks) res.reply += '  ' + thanks;
    // 지방 시민이면 대답 속 '서울' 을 그 도시로(regional-citizen.js), 기억에도 그대로
    const recall = !res.injectionDetected && si !== 'pol' && answer;
    let reply = recall;
    if (recall && trip?.action) {
      if (!journal.apply({type:'outing',id:n.uuid,at:now,action:trip.action,origin:route.first.key,
          kind:trip.kind,pin:trip.pin,start:trip.start,to:trip.to,ref:trip.ref,here:trip.here})) reply = '';
      else {
        if (trip.action === 'prefer') {
          if (life) life.liked = {id:n.uuid,at:now,day:life.done};
          // A short visit can leave the same guide in the active roster.
          const guide = route.street?.arrival && findAg(n.uuid);
          if (guide) guide.outingRoute = route;
          const intro = friendWalk(n,journal,findNpc,true);
          if (intro) reply += ` 그다음 길은 제 친구 ${intro.friend.displayName} 씨에게도 물어보세요.`;
        }
        if (trip.action === 'askFriend' || trip.action === 'share') S.outingHost = n;
        if (S.ride?.m && S.ride.n.uuid === n.uuid && trip.action !== 'notice' && trip.action !== 'share') setNav(0);
      }
    } else if (recall && turn?.rumour) {
      const r = turn.news;
      if (!faceToFace || !actor || !journal.apply({type:'rumour',action:turn.rumour,
        id:n.uuid,at:now,place:district,origin:r.origin,received:r.at}))
        reply = (choice || turn.rumour === 'cancelOne') ? '지금은 부탁을 바꿀 수 없어요. 가까이서 다시 확인해 주세요.' : '';
    } else if (recall && turn?.action) {
      const to = faceToFace && actor && turn.action === 'answer'
        ? greetingWitness(journal,S.room || S.active.concat(S.crowd.filter(a => a.npc?.npc_id)),actor,st.pos,now)
        : undefined;
      const witness = to && present(to)?.npc;
      const tie = witness && introductionTie(n,witness);
      if (!faceToFace || !actor ||
          !journal.apply({type:'promise',action:turn.action,id:n.uuid,at:now,place:district,to,tie})) reply = '';
    }
    res.reply = reply || regionText(n, res.reply);
    // A visiting ID belongs only to this server. The reply conveys a
    // neighbour's experience and does not create a cross-world player bond.
    // Wait for the player's reply to a welcome. Opening the panel must
    // neither claim a visit nor consume the next real conversation.
    if (!remote && conversation && !(initiated && (arrival || welcomeBack))) {
      rememberTalk(pAff,journal,speaker,{id:n.uuid,at:now,place:district || c.placeLabel,
        greeting:text === ui.gr,deferCheer:!(turn?.witness && reply),comforted:!!district && thanks !== null});
    }
    if (welcomeBack) {
      if (note.tags) note.tags[5] = 'seen';
      else note.greeted = true;
    }
    if (answerNote) {
      const channel = note.finish ? remote ? 'text' : 'here' : 'answered';
      const activity = remote ? planAt(n,effH())?.[2] : null;
      addMem(ms,question,now,.8,null,null,['p','checkIn',channel,note.role || note.tags[3],activity || '']);
      note.finish?.(!!remote);
    }
    if (!visiting && !privateLine && !(remote && initiated)) {
      hvr[0]++; hvr[1] += !cp.compliant;
      addMem(ms, initiated ? res.reply : f(17, [text, res.reply.split(/(?<=[.!?])/)[0]]), Date.now(), .86,
        faceToFace ? c.lat : null, faceToFace ? c.lon : null, [remote ? 'phone' : faceToFace ? c.placeLabel : 'directory', h.level, 'p']);
    }
    const spoken = trip && reply ? T.reg.L1 : h;
    const g = f(16, [spoken.level, spoken.nameKo]);
    if (initiated) msgs.push({ t: res.reply, g });
    else {
      // 첫 인사에 경상,전라,충청 도시면 그 고장 말씨 한 줄과 영어 풀이(시민마다 같은 줄, dialect.js)
      const dl = text === ui.gr && dia?.();
      msgs.push({ t: res.reply, g, d: dl ? dialectHtml(dl, hashString(n.uuid)) : '' });
    }
    if (visiting) msgs.at(-1).visiting = true;
    redraw();
    if (!visiting) saveMem(n);
    if (!conversation || (initiated && (remote || arrival || welcomeBack))) return;
    if (local && !res.injectionDetected && S.open && S.sel === n &&
        !needsSpace(book[n.uuid]?.bond,Date.now()) && canChat(n,peer) && nearbyAdult(n) === peer) {
      manual?.('conversation',[],n.displayName);
      if (arrival && waiting?.id === n.uuid) waiting.answered = true;
      faceTalk(n);
    }
    // Opening the drawer sends a greeting automatically. Only a real turn by
    // this player counts as starting a conversation for a personal memory.
    const playerSpoke = playerAtStart === life && !remote && !initiated && text !== ui.gr && !res.injectionDetected;
    dispatchEvent(new CustomEvent('koop:act', { detail: { fx: 'talk', u: n.uuid, n: n.displayName, w: si || text === ui.gr ? 1 : .4, spoken:playerSpoke } }));
  }

  function selectCitizen(n,invite) {
    if (!n || localSelf(n.uuid)) return;
    session = tableReply = null;
    hadBondButton = undefined;
    S.sel = n; track(n); el(NK[7]).value = n.uuid;
    globalThis.__game?.screens?.friends(drawerEl, n, findNpc, selectCitizen);
    if (invite && invite.friend.uuid === n.uuid) return void sendUtterance(invite.request,false,invite);
    const { journal, book } = memoriesFor(n);
    const cm = chatMap.get(n.uuid), person = journal.recall(n.uuid), now = Date.now();
    // Looking someone up on the way past should not put a street
    // greeting in the player's mouth. Keep explicit arrivals and requests.
    if (!onFoot() && !person?.outing?.fresh && !atMeeting(n)) return render();
    const witness = sawGreeting(person,S.curGu,now) && nearbyAdult(n);
    const guest = S.room && nearbyAdult(n);
    // A table greeting is local to this sitting. Reopening the menu neither
    // repeats it nor gives schedule credit for a conversation.
    if (guest?.table && canChat(n,guest) && !witness && !atMeeting(n) &&
        !needsSpace(book[n.uuid]?.bond,now) && !checkIn(n,now)) {
      if (!guest.table.spoken) {
        guest.table.spoken = true;
        const log = cm || [];
        log.push({t:guest.table.again ? '지난번에도 우리 이 자리에 앉았죠?' : '같이 걷고 나니까 잠깐 앉아 있는 것도 좋네요.'});
        chatMap.set(n.uuid,log); saveMem(n);
      }
      return render();
    }
    if (atMeeting(n) ? waiting.greeted :
        !witness && !person?.outing?.fresh && cm?.some(m => !m.o) &&
        (now-(person?.last || 0)<60000 || !inEarshot(present(n.uuid)))) return render();
    if (!cm) chatMap.set(n.uuid, []);
    void sendUtterance(ui.gr, !!cm?.length);
  }
  function citizenList(target, all = false, loc = poolFor(st?.pos.x || 0, st?.pos.z || 0, S.curGu)[1]) {
    const m = new Map();
    // Keep a named invitation first. Build the long phone directory only on request.
    for (const c of [target, S.outingHost, ...(S.room || S.active).map(a => a.npc), ...loc, ...S.citizens]) {
      if (!c || localSelf(c.uuid) || m.has(c.uuid)) continue;
      if (!all && m.size === 24) { m.set('@all', null); break; }
      m.set(c.uuid, c);
    }
    H(NK[7], [...m.values()].map(c => c
      ? f(12, [c.uuid, esc(c.displayName), esc(c.districtShort || c.region || ''), present(c.uuid) ? ui.rd.near : ''])
      : '<option value="@all">다른 동네 시민도 보기</option>').join(''));
  }
  function openDrawer(uuid,invite) {
    if (S.disposed || !S.citizens.length) return false;
    const requested = uuid && findNpc(uuid);
    // A tile can leave between drawing a speech bubble and tapping it.
    // Never send the player's greeting to a different person.
    if (uuid && (!requested || localSelf(uuid))) return false;
    D.exitPointerLock?.();
    const loc = poolFor(st?.pos.x || 0, st?.pos.z || 0, S.curGu)[1];
    const host = S.outingHost, pending = host && memoriesFor(host).journal.recall(host.uuid)?.outing?.fresh;
    const t = requested || [pending && host, S.room ? S.room.find(inEarshot)?.npc : S.nearest?.npc, ...(S.room || S.active).map(a => a.npc), ...loc, ...S.citizens]
      .find(n => n && !localSelf(n.uuid));
    if (!t) return false;
    if (!S.open && panes) panes.scrollTop = 0;
    citizenList(t, false, loc);
    setOpen(true); bump(0); show(promptEl, 0); show(bub, 0); selectCitizen(t,invite); return true;
  }
  const topics = T.soc.tp;
  drawerEl.innerHTML = fmtTpl(ui.dh, [ui.ir.map((x, i) => f(13, [i, x.label])).join(''), ui.st.map(s => f(14, [s])).join(''), esc(topics[0] || ''), topics.map(t => f(13, [esc(t), ''])).join(''), cfg.model, cfg.endpoint]);
  // Keep scrolling between conversation and neighbourhood available on small screens.
  const panes = drawerEl.querySelector?.('.npc-body');
  if (panes?.before) {
    const tabs = D.createElement('nav');
    tabs.className = 'npc-switch';
    tabs.innerHTML = '<button type="button" aria-pressed="true">대화</button><button type="button" aria-pressed="false">동네 상황판</button>';
    panes.before(tabs);
    const [chat, town] = tabs.children;
    const offset = () => panes.children[1].offsetTop - panes.children[0].offsetTop;
    chat.onclick = () => { panes.scrollTop = 0; };
    town.onclick = () => { panes.scrollTop = offset(); };
    panes.onscroll = () => {
      const second = panes.scrollTop > offset() / 2;
      chat.setAttribute('aria-pressed', String(!second));
      town.setAttribute('aria-pressed', String(second));
    };
    el('in').setAttribute('aria-label', '말 걸기');
    for (const h of panes.querySelectorAll('.npc-sec')) h.textContent = h.textContent.replace(/^[\p{Extended_Pictographic}\uFE0F\s]+/u, '');
  }
  el(NID[6]).value = getKey();
  try { const m = localStorage[lmKey]; if (m) { el(NK[9]).value = cfg.tier = LM; el('c-model').value = cfg.model = m; } } catch {}
  // 이어하기: 저장된 시민에게 다시 깃든다. 그 시민을 못 찾거나 깃든 사람이 없으면 몸도 'me' 로 맞춘다 (몸 저장과 살아보기 저장이 어긋나지 않게)
  /* 깃들었던 몸이 있으면 그 가족 시민(famout.js)을 처음부터 세계에 둔다 */
  try { if (Object.keys(JSON.parse(localStorage['seoulworld-rpg.body.v1'] || '{}').by || {}).some(k => k !== 'me')) setTimeout(() => import(/* @vite-ignore */ new URL('home/famout.js', D.baseURI).href).then(m => m.start(G())).catch(() => {}), 3000); } catch {}
  LV = ui.lv.b;
  // 느린 시작 화면에서 고르기 전에 옛 몸을 입지 않는다. 한 번 선택했다면 이어하기는 취소한다.
  const restore = () => setTimeout(async () => {
    if (S.disposed || !canResume(globalThis, chosen)) return;
    try {
      const u = localStorage[lifeKey];
      const remote = /^(national|kr|census|nsim):/.test(u);
      const c = remote ? await X.resolveCitizen(u) : u && S.citizens.find(c => c.uuid === u);
      if (remote && (c?.uuid !== u || S.disposed || !canResume(globalThis, chosen) || localStorage[lifeKey] !== u)) return;
      void liveAs(playable(c) ? c : null, 1);
    } catch {}
  }, 1500);
  const startButton = D.getElementById('start');
  if (startButton && !startButton.disabled && D.getElementById('loading')?.style.display !== 'none')
    startButton.addEventListener('click', restore, { once: true });
  else restore();
  const lm = on => {
    if (on === void 0) return cfg.tier === LM;
    el(NK[9]).value = cfg.tier = on ? LM : 'tier0'; el('c-model').value = cfg.model = ui.dc[on ? 'wm' : 'model']; lmPick(on); render(); return on;
  };
  const canMeet = a => !!a?.npc && canChat(a.npc,a) && inEarshot(a);
  return { render, openDrawer, leaveCommunity, visitBond:id => visit?.owner === social.journal ? visit?.book[id]?.bond : undefined,
    liveAs, lifeStep, skipBand, sendUtterance, chat, meetingSpot, atMeeting, canMeet, canContact, injectTopic, lm, get hasMeeting() { return !!waiting; }, get life() { return life; } };
}
