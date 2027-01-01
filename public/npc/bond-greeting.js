import { canPauseForChat, seeGuest } from './citizen-ties.js';
const DAY = 86400000;

// Only paid, served visits with two different seats have a peer. Keep
// the original key precision from shop-people, not a radius or a name.
export function sharedOrder(g,body,id) {
  const rows = g?.life?.state?.dining, world = g?.manifest?.worldId;
  if (!world || !body || !id || id === body || !Array.isArray(rows)) return;
  for (const row of rows.slice(0,4)) {
    if (!Array.isArray(row) || row.length !== 8 || row[5] !== id || typeof row[4] !== 'string' || !row[4] ||
        row[6] === row[7] || ![row[6],row[7]].every(i=>Number.isInteger(i) && i>=0)) continue;
    let key;
    try { key=JSON.parse(row[0]); } catch { continue; }
    if (Array.isArray(key) && key.length===6 && typeof key[2]==='string' && key[0]===world && key[1]===body && typeof key[5]==='string' && key[5] &&
        Number.isSafeInteger(key[3]) && Number.isSafeInteger(key[4]))
      return {row,name:key[5],dish:row[4],sk:key[2],x:key[3],z:key[4]};
  }
}

// Do not substitute the next shop on this street after a specific choice.
export function orderStop(order,shops) {
  const match = shops?.filter(s=>s.name===order.name && s.sk===order.sk &&
    order.x===Math.round(s.x*10) && order.z===Math.round(s.z*10));
  if (match?.length===1) return match[0];
}

// The checked route already includes the way back. A red light may have held
// us past closing. Only the pause at the entrance belongs to this visit.
export function stepMealWait(a, meal, isOpen, arrival = false) {
  if (arrival) {
    if (isOpen(meal.shop) === false) return;
    meal.arrived = meal.waiting = true;
    meal.arrivedAt = Date.now();
    a.wt = 6;
  } else if (meal.waiting) {
    // Movement reuses wt for the next crossing as soon as it falls below .05.
    if (!(a.wt > 0) || a.xg && a.wt < .05) meal.waiting = false;
    else if (isOpen(meal.shop) === false) {
      meal.waiting = meal.arrived = false;
      a.wt = 0;
    }
  }
}

// A failed detour must leave the next door optional for a solo player.
export function atMealDoor(walk,actor,shop) {
  const target = walk.shop;
  if (!target) return !walk.request;
  return !!actor._np?.meal?.arrived && target.name===shop.name &&
    target.x===shop.x && target.z===shop.z && (!walk.request || target.sk===shop.sk);
}

// The completed walk is transient. A saved memory, an invitation or
// reaching the same shop later cannot bring somebody across town.
export function tableCompanion(life,a,bond,now,h,st,coll,admission) {
  const w = life?.lastWalk, p = st?.pos, meal = a?._np?.meal;
  // An agreed destination has its own short wait at the door. Travel time
  // includes traffic signals and can take longer on a slow device.
  const waiting = w?.shop && meal?.arrived && meal.walk === w && meal.shop === w.shop && a.wt > 0;
  const since = waiting ? meal.arrivedAt : w?.at;
  const tap = admission ? admission.at : now;
  if (admission && (admission.walk !== w || !(now >= tap && now - tap <= 30000))) return;
  // The doorway guides the same walker through st.seat while the room loads.
  if (!w || w.entered || !w.body || w.day !== life.done || w.body !== life.n?.uuid || w.id !== a?.npc?.uuid || a?.shared !== w ||
      !p || w.tp !== st.tpFrom || w.bump !== a.bkT || st.mode !== 'walk' || st.seat && st.seat !== admission?.control || st.bike || st.inCar || st.onGround === false || life.sleeping ||
      a.wt > 0 && !a._np?.meal?.arrived ||
      !(since >= w.at && tap >= since && tap - since <= 30000 && w.start <= h && h < w.end) ||
      bondStatus(bond,now) !== 'close' || bond.plan || bond.revision !== w.revision ||
      !(Math.hypot(a.x-p.x,a.z-p.z) <= 2.5) || !canPauseForChat(a) || !seeGuest(a,p,coll)) return;
  return a.npc;
}
// Optional stop straight ahead. A blocked entrance, an unmarked lane
// or even a short incomplete path must leave the original walk untouched.
export function mealRoute(a,r,cellOf,clear) {
  if (!r.ok || r.part || Math.hypot(a.x-r.pts[0][0],a.z-r.pts[0][1]) > 1) return;
  const points = r.pts;
  let x=a.x,z=a.z,length=0;
  for (let i=1; i<points.length; i++) {
    const [u,v]=points[i], d=Math.hypot(u-x,v-z), steps=Math.ceil(d/.4);
    length += d;
    if (length > Math.min(26, a.spd*30)) return;
    for (let k=1; k<=steps; k++) {
      const px=x+(u-x)*k/steps,pz=z+(v-z)*k/steps, cell=cellOf(r.grid,px,pz);
      const zebra = cell >= 0 && r.grid.kind[cell] === 3;
      if (cell < 0 || !clear(px,pz,zebra)) return;
    }
    x=u; z=v;
  }
  if (length < 2 || !clear(x,z,false)) return;
  // Follow the same checked path back. Never snap to a nearby sidewalk
  // across the road, even if the player declines the invitation.
  const path = [[a.x,a.z], ...points.slice(1)];
  return path.concat(path.slice(0,-1).reverse());
}
export const seoulDay = at => Math.floor((at + 9 * 3600000) / DAY);
// Meet again on the stretch where we actually kept pace, not anywhere
// in the district. A solo sleep can start a new day before midnight KST.
export function reunionWalk(record,a,now,toX,toZ,life) {
  const b = record?.bond;
  if (!b?.friends || b.plan || b.need && seoulDay(b.at) === seoulDay(now) ||
      bondStatus(b,now) !== 'close' || a.npc?.uuid === life?.n?.uuid ||
      !Array.isArray(record.m)) return;
  const last = record.m.findLast(e => e?.[5]?.[1] === 'meetWalk');
  if (!last || !Number.isSafeInteger(last[1]) || now-last[1] < 60000 || now-last[1] >= 7*DAY ||
      !Number.isFinite(last[3]) || !Number.isFinite(last[4]) ||
      !last[5][2] || last[5][2] !== a.npc?.anchors?.leisure?.label) return;
  const then = life?.lastWalk;
  const soloNight = !life?.online && then?.at === last[1] && then.id === a.npc.uuid && then.day !== life.done;
  if (!soloNight && seoulDay(now) === seoulDay(last[1])) return;
  if (Math.hypot(a.x-toX(last[4]),a.z-toZ(last[3])) <= 30) return last;
}

const purpose = b => b.walk?.kind || b.last;
// A seat or bad weather can preclude a walk without cancelling a promise.
// Each phase may use one free population slot, never an extra citizen.
export const walkStage = b => b.walked ? 2 : b.saidHi ? 1 : 0;
export function acknowledgeHello(b) {
  if (walkInvitation(b)) {
    b.saidHi = true;
    return true;
  }
  b.greeted = true;
}

export function pendingVisit(b, now) {
  const at = b.walk?.at ?? b.at;
  return Number.isSafeInteger(at) && at > 0 && now >= at && now-at < 7*DAY &&
    !(b.need && seoulDay(b.at) === seoulDay(now)) && !b.greeted;
}
// A relay has its own timestamp. It can't buy another week for the
// interrupted question or change the answer the friend was waiting for.
export function unfinishedRequest(b, now) {
  const q = b.unfinished || b;
  return (b.unfinished || b.last === 'listen' || b.retry) &&
    (q.need === 'quiet' || q.need === 'cheer' || q.need === 'joke') &&
    Number.isSafeInteger(q.at) && q.at > 0 && q.at <= b.at && b.at <= now &&
    now-q.at < 7*DAY && seoulDay(now) > seoulDay(q.at) ? q : null;
}
// Finish the invitation or friendship decision before inviting a reply.
export const pendingRequest = (b, now) => !b.plan && !b.ask && !!unfinishedRequest(b,now);

export function followUp(b, now, resume) {
  if (resume) return '지난번에 하던 얘기, 마저 해도 돼요?';
  if (b.status === 'cooling' && now-b.at >= 180000 && now-b.at < 7*DAY &&
      (b.last === 'quiet' || b.last === 'cheer' || b.last === 'joke'))
    return seoulDay(b.at) === seoulDay(now) ? '아까는 서로 말이 안 통했죠. 이제 좀 괜찮아졌어요.' :
      '지난번엔 서로 말이 엇갈렸죠. 오늘은 제 얘기 좀 들어 줄래요?';
}

// The street and the conversation must agree on who is waiting for a reply.
export function answeredPlan(r,plan,place,at) {
  return plan?.place === place && r?.place === place && r.ref === plan.at &&
    Number.isSafeInteger(plan.at) && plan.at > 0 && Number.isSafeInteger(r.at) &&
    r.at >= plan.at && r.at <= at && at - plan.at < DAY &&
    (r.kind === 'quiet' || r.kind === 'cheer' || r.kind === 'joke');
}

// The street invitation and the conversation panel read the same activity.
export function conversationMood(actor) {
  return {busy:actor.activity === 'commute_transit' || actor.activity === 'work_focus',
    stressed:!!actor.sr || actor.mo < 0};
}

// Read only the approaching citizen's saved turn. No scan of neighbours or
// extra timer. The winning speech bubble acknowledges this exact revision.
export function bondGreeting(b, now, place, actor) {
  if (!Number.isSafeInteger(b?.at) || b.at > now) return;
  const status = bondStatus(b,now);
  if (status === 'hurt' || status === 'cooling') return {quiet:true};
  if (!pendingVisit(b,now)) return;
  const pending = pendingRequest(b,now);
  if (pending && actor && !b.walk && !b.walked) {
    const { busy, stressed } = conversationMood(actor);
    if (busy || stressed) return;
  }
  const resume = !b.walk && !b.walked && !b.plan && followUp(b,now,pending);
  if (resume) return {line:resume,event:{type:'bondGreeting',bond:b,wave:false}};
  const kind = purpose(b);
  let line, wave = false;
  if (b.walked) line = kind === 'askQuiet' ? '그날은 나란히 걷는 것만으로도 참 편했어요.' :
    kind === 'askCheer' ? '같이 걷고 나니까 저도 기운이 났어요.' :
    kind === 'askJoke' ? '우리 같이 걸었잖아요. 그날 집에 가는 길에도 혼자 웃었어요.' :
    '우리 저번에 말없이 걸었는데, 발소리가 딱 맞았죠?';
  else if (b.plan) {
    if (b.plan.place !== place || now < b.plan.at || now - b.plan.at >= DAY) return;
    line = '다녀오셨어요? 이웃한테 안부 전하셨나요?';
  } else if (kind === 'askQuiet') line = '오늘도 옆에 있어 줄까요?';
  else if (kind === 'askCheer') line = '그날 얘기한 일, 잘 풀렸어요?';
  else if (kind === 'askJoke') line = '다음 농담도 준비해 뒀어요!';
  else if (kind === 'apology') line = '다시 마주치니 좋네요. 그때 얘기해 줘서 고마워요.';
  else if (kind === 'space') line = '덕분에 마음이 좀 가라앉았어요.';
  else if (kind === 'quiet') line = '오늘은 제가 옆에 있어 드릴게요.';
  else if (kind === 'note') line = '안부 쪽지 잘 받았어요. 이렇게 직접 보니 더 좋네요.';
  else if (kind === 'pass') line = '먼저 인사해 주신 덕분에 하루가 달라졌어요.';
  else if (kind === 'keep') {
    line = '그날 우리 셋이 나눈 인사, 아직도 기억나요.';
    wave = true;
  } else if (kind === 'cheer') {
    line = '그때 들은 응원, 오늘은 제가 돌려드릴게요. 힘내요!';
    wave = true;
  } else if (kind === 'joke') {
    line = '그 농담이 자꾸 생각나서 혼자 웃었어요.';
    wave = true;
  } else if (kind === 'accept') {
    line = '여기예요! 다음엔 제가 먼저 반긴다고 했죠?';
    wave = true;
  } else if (kind === 'befriend') {
    line = '친구가 되고 싶다고 해 준 날, 저 꽤 들떴어요.';
    wave = true;
  }
  if (line) return {line,event:{type:'bondGreeting',bond:b,wave}};
}

const invitations = {
  keep:'우리 셋이 인사한 날 기억나요? 나란히 걸어요!',
  accept:'여기예요, 친구! 제 옆에서 같이 걸어요.',
  befriend:'같이 걷기로 했죠? 제 옆에 자리 비워 뒀어요!',
  askQuiet:'말없이 나란히 걸을까요? 제가 발맞출게요.',
  askCheer:'요즘은 좀 어때요? 나란히 걸으면서 얘기해요.',
  askJoke:'제 휴대폰은 아직 절전 모드예요. 우린 나란히 걸을까요?',
};
export function walkInvitation(b) {
  if (!b || b.walked || b.plan) return;
  const kind = purpose(b);
  if ((kind === 'keep' || b.friends) && Object.hasOwn(invitations,kind)) return invitations[kind];
}
export function inviteOnFoot(hello) {
  const line = walkInvitation(hello?.event?.bond);
  if (line) return {line,event:{...hello.event,walk:true}};
}

// Finish the same invitation the player read. Quiet company gets a nod.
export function finishFriendWalk(b,actor,now,onWalk) {
  if (!actor.bondRead || !b || b.greeted || b.revision !== actor.bondRevision || !walkInvitation(b)) return;
  actor.bondRead = false;
  const kind = purpose(b);
  delete b.saidHi;
  b.walked = true;
  b.greeted = false;
  actor.bondLeave = true;
  onWalk?.();
  if (kind === 'askQuiet') {
    actor.nodAt = now;
    return '';
  }
  if (kind === 'askJoke') return '제 휴대폰이 질투하겠어요. 저는 벌써 완충됐거든요!';
  if (kind === 'askCheer') return '이렇게 한 걸음씩 가요. 저도 옆에서 같이 갈게요.';
  return '어느새 발소리가 하나가 됐네요!';
}

// The temporary boundary ends without a timer. Trust and mutual friendship
// survive it and are shared by street greetings and the conversation card.
export function bondStatus(b,now) {
  if (!Number.isSafeInteger(b?.at) || b.at > now) return 'new';
  if (b.status === 'hurt' || (b.status === 'cooling' && now - b.at < 180000)) return b.status;
  return b.friends ? 'close' : b.trust >= 4 ? 'trusted' : b.trust >= 2 ? 'friendly' : 'new';
}

export function needsSpace(bond, at) {
  const status = bondStatus(bond, at);
  return status === 'hurt' || status === 'cooling';
}

// Read the current body's bounded memory only when the messages app asks.
// A postponed friendship, a falling-out or a future save is not a contact.
export function friendIds(book,now) {
  return Object.keys(book).filter(id => bondStatus(book[id]?.bond,now) === 'close')
    .sort((a,b) => book[b].bond.at - book[a].bond.at);
}
