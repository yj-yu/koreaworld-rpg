import { answeredPlan, bondStatus, followUp, pendingRequest, unfinishedRequest, walkInvitation, seoulDay as day } from './bond-greeting.js';
import { canStop } from './citizen-ties.js';

// A local encounter. Both functions take the current body's bounded memory
// book and an explicit clock. Only synthetic IDs and game choices persist.
const DAY = 86400000;
const valid = s => typeof s === 'string' && s.length > 0 && s.length <= 128;
const time = at => Number.isSafeInteger(at) && at > 0;
const score = n => Number.isInteger(n) && n >= 0 && n <= 6 ? n : 0;
// Older saves had no decision timestamp. A non-friend at full trust with
// no open question has already chosen to keep things as they are.
const deferred = b => !b.friends && !b.ask &&
  (time(b.laterAt) ? b.laterAt : b.trust === 6 && time(b.at) && b.at);
const labels = {
  listen:'오늘 어땠어요?', quiet:'말없이 곁에 있기', cheer:'힘껏 응원하기', joke:'같이 웃기',
  tease:'짓궂게 놀리기', apology:'제 말이 지나쳤어요', space:'시간을 드릴게요',
  invite:'안부 잇기 제안', pass:'안부 이어 주기', keep:'답이 왔어요!', decline:'약속 취소하기',
  support:'오늘은 제 얘기 좀 할게요', askQuiet:'곁에 있어 줘요', askCheer:'응원이 필요해요', askJoke:'웃겨 주세요',
  find:'지도에 표시', note:'안부 쪽지 남기기', accept:'친구가 될래요', later:'지금처럼 지내요', check:'안부 잇기 확인',
  befriend:'저도 친구가 되고 싶어요',
};
const support = {
  askQuiet:'여기 있을게요. 무슨 일인지 말하지 않아도 돼요.',
  askCheer:'저한테 힘을 나눠 주셨던 거 기억해요. 오늘은 제가 응원할게요!',
  askJoke:'제 휴대폰이 저보다 먼저 지쳤어요. 벌써 절전 모드래요.',
};
const cues = {
  quiet:'오늘은 소리만 들어도 지치네요. 잠깐 조용히 쉬고 싶어요.',
  cheer:'해 보고 싶은 일이 생겼는데, 용기가 안 나요. 딱 한마디만 해 줄래요?',
  joke:'오늘 하루가 너무 길었어요. 실없는 농담이라도 듣고 싶네요.',
};
const answers = {
  quiet:'말을 안 해도 괜찮은 사람이랑 있으니 한결 편해졌어요.',
  cheer:'마침 그 말이 필요했어요. 저도 한번 해 볼게요!',
  joke:'하하, 그렇게 웃은 게 얼마 만인지 모르겠어요!',
};
const clarify = {
  quiet:'지금은 그냥 조용히 같이 있어 줄래요?',
  cheer:'이번엔 할 수 있다고 말해 주시면 좋겠어요.',
  joke:'기운은 나는데요, 오늘은 좀 웃고 싶어요.',
};
const requestLine = b => (b.retry ? clarify : cues)[b.need];
const accepted = {
  quiet:'고개를 살짝 끄덕여 주시네요. 저도 조용히 인사할게요.',
  cheer:'저까지 응원해 주시다니! 두 분 다 힘내세요!',
  joke:'덕분에 웃었어요. 이것도 옆 사람에게 옮나 봐요.',
};
const delivered = {
  quiet:'조용히 인사를 받아 주셨군요. 다들 바쁜 줄만 알았어요.',
  cheer:'그분도 우리를 응원해 주셨다고요? 셋이 한편이 된 기분이에요!',
  joke:'웃음이 거기까지 갔네요. 저까지 기분이 좋아져요.',
};

// The requested response comes from the actor's current activity and
// temperament. Persist it for this exchange even if the actor is reloaded.
function wish(c) {
  if (c.busy || c.stressed || c.outgoing < -.5) return 'quiet';
  if (c.outgoing > .5 && !c.raining) return 'joke';
  return 'cheer';
}
function active(plan, at) {
  return valid(plan?.place) && time(plan.at) && at >= plan.at && at - plan.at < DAY;
}
// At most one unfulfilled invitation per district. A second person must
// actually answer. No free-form text or third party's name crosses over.
function relay(book, place, at) {
  for (const from in book) {
    const plan = book[from]?.bond?.plan;
    if (!active(plan,at) || plan.place !== place) continue;
    for (const other in book) {
      const r = book[other]?.bond?.receipt;
      if (other !== from && r?.from === from && answeredPlan(r,plan,place,at)) return {from,ref:plan.at,kind:r.kind,other};
    }
    return {from,ref:plan.at};
  }
}

const canResume = (b,c) => !c.busy && !c.stressed && pendingRequest(b,c.at);

export function bondMenu(book, c) {
  if (!valid(c.id) || !valid(c.place) || !time(c.at) || !c.near || !(c.age >= 19) || c.id === c.self) return;
  const b = book[c.id]?.bond || {};
  if (b.at > c.at) return;
  const today = day(b.at) === day(c.at);
  const actions = [];
  const friend = b.friends && b.trust >= 4 && !(today && b.helped);
  const status = bondStatus(b,c.at);
  let greeting, link, resume;
  if (status === 'hurt') {
    greeting = '아까 그 말, 웃어넘기기 어려웠어요.';
    actions.push('apology','space');
  } else if (status === 'cooling') {
    greeting = '조금만 더 혼자 있을게요. 몇 분 뒤에 봐요.';
  } else if (today && Object.hasOwn(cues,b.need)) {
    greeting = requestLine(b);
    actions.push('quiet','cheer','joke');
  } else if (b.ask) {
    greeting = '우리, 이제 친구라고 불러도 될까요?';
    actions.push('accept','later');
  } else if (b.plan) {
    if (!active(b.plan,c.at)) {
      greeting = '하루가 지나서 안부 잇기는 끝났어요. 무슨 일 있었어요?';
      actions.push('apology','decline');
    } else {
      link = relay(book,c.place,c.at);
      if (b.plan.place === c.place && link?.from === c.id && link.kind) {
        greeting = '다녀오셨네요! 어떤 답이 왔어요?';
        actions.push('keep');
      } else {
        greeting = `${b.plan.place}에서 다른 분에게 안부를 전하고 하루 안에 돌아와 주세요.`;
        actions.push('check');
      }
      actions.push('decline');
    }
  } else if (friend && c.support) {
    greeting = '오늘은 제가 들어 줄게요. 어떻게 해 드리면 좋을까요?';
    actions.push('askQuiet','askCheer','askJoke');
  } else {
    link = relay(book,c.place,c.at);
    const done = today && b.listened;
    if (link?.other === c.id) actions.push(c.hostHere ? 'find' : 'note');
    if (link && !link.kind && link.from !== c.id && !active(b.receipt,c.at)) actions.push('pass');
    resume = !done && canResume(b,c);
    if (resume) actions.push('listen');
    if (friend) actions.push('support');
    if (!done && !resume) actions.push('listen');
    const since = deferred(b);
    if (since && b.trust === 6 && day(since) < day(c.at)) actions.push('befriend');
    if (!link && b.trust >= 2 && !(today && b.invited)) actions.push('invite');
    if (!(today && b.teased)) actions.push('tease');
    greeting = link?.other === c.id ? '저도 인사를 보탰다고 전해 주세요.' :
      actions[0] === 'pass' ? '동네에서 제게 건넬 인사가 있다고요?' :
      !resume && pendingRequest(b,c.at) ? '지금은 좀 정신없어요. 그 얘기는 다음에 해요.' :
      followUp(b,c.at,resume) || (
      status === 'close' ? '친구가 오니까 오늘도 얘기할 맛이 나네요.' :
      done ? '오늘은 제 얘기를 많이 했네요. 다음에는 제가 들어 줄게요.' :
      b.last === 'apology' || b.last === 'space' ? '다시 천천히 얘기해 볼까요?' :
      b.trust >= 2 ? '지난번에 제 마음을 알아주셔서 다시 얘기하고 싶었어요.' :
      '잠깐 같이 이야기할까요?');
  }
  return {ref:b.at || 0, revision:b.revision || 0, greeting, link, resume:!!resume,
    choices:actions.map(action => ({action,label:resume && action === 'listen' ? '이야기 마저 듣기' : labels[action]}))};
}

// Only an unoccupied, named pedestrian with leisure time can wait.
// Never redirect a commute, a crossing, a companion or a transit passenger.
export function canWaitHere(a) {
  return canStop(a) && (a.activity === 'park_leisure' || a.activity === 'social_chat') &&
    !(a.isCrowd || a.st || a.sit || a.hl || a.cmp || a._escort || a.rehearsal ||
      a.wt > 0 || a.grT > 0 || a.talkT > 0 || a.specT > 0 || a.dgT > 0);
}

function keepQuestion(old, next) {
  const q = unfinishedRequest(old,next.at);
  if (q) next.unfinished = {need:q.need,at:q.at,retry:!!q.retry};
}

function advance(old, at, action) {
  const today = day(old.at) === day(at);
  const b = {at, last:action, revision:(old.revision || 0)+1, trust:score(old.trust),
    friends:!!old.friends, listened:today && !!old.listened, teased:today && !!old.teased,
    invited:today && !!old.invited};
  if (today && old.helped) b.helped = true;
  if (active(old.receipt,at)) b.receipt = old.receipt;
  // Neither side of a relay, a friendship decision nor asking for help
  // answers a friend's question. Keep just that question, never a chain.
  if (old.plan || old.ask || action === 'invite' || action === 'pass' ||
      action === 'befriend' || Object.hasOwn(support,action)) {
    keepQuestion(old,b);
  }
  const since = deferred(old);
  if (since && action !== 'befriend') b.laterAt = since;
  return b;
}

export function bondTurn(book, c, event) {
  const view = bondMenu(book,c);
  if (!view || event?.id !== c.id || view.ref !== event.ref || view.revision !== event.revision) return;
  const action = event.action;
  if (!view.choices.some(choice => choice.action === action)) return;
  // The same listen button can start a new question or continue an old one.
  if (action === 'listen' && event.resume != null && event.resume !== view.resume) return;
  if (['pass','note','find','keep'].includes(action) &&
      (event.from !== view.link.from || event.planAt !== view.link.ref)) return;
  const old = book[c.id]?.bond || {}, b = advance(old,c.at,action);
  let line, affinity = 0;
  if (action === 'support') return {support:true};
  if (Object.hasOwn(support,action)) {
    b.helped = true;
    line = support[action];
  } else if (action === 'listen') {
    // Midnight does not reroll the request or restore a used retry.
    const request = view.resume && (old.unfinished || old);
    b.need = request ? request.need : wish(c);
    if (request && request.retry) b.retry = true;
    line = requestLine(b);
  } else if (Object.hasOwn(answers,action)) {
    if (action !== old.need && old.retry) {
      b.status = 'cooling';
      b.listened = true;
      b.trust--;
      affinity = -.03;
      line = '두 번이나 얘기했는데 잘 안 통하네요. 잠깐 혼자 있을게요.';
    } else if (action !== old.need) {
      b.retry = true;
      b.need = old.need;
      line = requestLine(b);
    } else {
      b.listened = true;
      b.trust += 2;
      affinity = .05;
      line = answers[action];
    }
  } else if (action === 'tease') {
    b.teased = true;
    if (old.trust >= 4 && wish(c) === 'joke') {
      keepQuestion(old,b);
      line = '저를 놀려요? 다음엔 제가 한 수 가르쳐 드리죠!';
    } else {
      line = '저한텐 그게 농담처럼 안 들려요. 그만해 주세요.';
      b.status = 'hurt';
      b.trust -= 2;
      affinity = -.08;
    }
  } else if (action === 'space') {
    line = '알겠어요. 잠깐 바람 좀 쐬고 올게요.';
    b.status = 'cooling';
  } else if (action === 'apology') {
    line = old.plan ? '알려 줘서 고마워요. 다음에 또 기회가 있겠죠.' :
      '말해 줘서 고마워요. 다시 천천히 알아가요.';
  } else if (action === 'invite') {
    b.plan = {place:c.place,at:c.at};
    b.invited = true;
    line = '좋아요! 이 동네 다른 분께도 마음을 나눠 봐요. 안부를 이어 주고 하루 안에 제게 와 주세요.';
  } else if (action === 'check') {
    return {line:'가까이 있는 다른 어른과 “마음 나누기”를 열고 “안부 이어 주기”를 눌러 보세요.'};
  } else if (action === 'decline') {
    line = '알겠어요. 이번에는 여기까지만 해요.';
  } else if (action === 'pass') {
    const {from,ref} = view.link;
    const kind = wish(c);
    b.receipt = {from,ref,kind,place:c.place,at:c.at};
    line = accepted[kind];
  } else if (action === 'find') {
    return {pin:view.link.from};
  } else if (action === 'note') {
    // A streamed-out host can receive a fixed note, with less credit than
    // returning in person. Consume the same invitation, never both outcomes.
    const from = view.link.from, source = book[from].bond;
    const note = advance(source,c.at,'note');
    note.trust = Math.min(6,note.trust + 1);
    note.status = bondStatus(note,c.at);
    note.invited = true;
    if (!note.friends && !note.laterAt && note.trust === 6 && source.trust < 6) note.ask = true;
    return {from,note,line:'안부 쪽지를 남겼어요. 다음에 만나면 반갑게 인사해요.'};
  } else if (action === 'keep') {
    line = delivered[view.link.kind];
    b.trust += 2;
    b.invited = true;
    affinity = .08;
  } else if (action === 'accept' || action === 'befriend') {
    b.friends = true;
    line = action === 'befriend' ? '저도 좋아요! 다음에 만나면 같이 걸어요.' :
      '그럼 오늘부터 친구예요! 다음에는 제가 먼저 반길게요.';
  } else if (action === 'later') {
    b.laterAt = c.at;
    line = '물론이죠. 지금처럼 편하게 지내요.';
  }
  b.trust = Math.max(0,Math.min(6,b.trust));
  b.status ||= bondStatus(b,c.at);
  if (!b.friends && !b.laterAt && b.trust === 6 && old.trust < 6) b.ask = true;
  // Keep one walk through intervening small talk. A fresh request replaces
  // it. A refusal, broken trust or expiry must never revive it on reload.
  if (walkInvitation(b)) b.walk = {kind:action,at:c.at,place:c.place};
  else if (!old.greeted && !b.plan && b.status !== 'hurt' && b.status !== 'cooling' &&
           action !== 'decline' && action !== 'later' && (old.walked || walkInvitation(old))) {
    const w = old.walk || {kind:old.last,at:old.at,place:old.place};
    if (valid(w.place) && time(w.at) && c.at >= w.at && c.at - w.at < 7*DAY) {
      b.walk = w;
      if (old.saidHi) b.saidHi = true;
      if (old.walked) b.walked = true;
    }
  }
  return {bond:b,line,affinity,received:Object.hasOwn(support,action)};
}
