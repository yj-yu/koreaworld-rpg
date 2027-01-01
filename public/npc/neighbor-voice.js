// Speakers describe only their own experience. Keep typed questions, names,
// places and the identities of their friends out of the look-up.
const fields = { 사무: 'office work', 판매: 'sales', 서비스: 'service work', 단순노무: 'general labor' };
const factors = { pay: ['월급', 'the pay'], commute: ['출퇴근 시간', 'the commute'], fit: ['적성', 'the fit'] };

// Keep questions about the player separate from another resident's story.
const pairKo = /(?:(?:우리|저희)(?:는|도|가|끼리)?|우린|저흰|너랑 나|나랑 너|(?:^|\s)(?:나|저)(?:랑|와|하고))\s*(?:둘[이은]?\s*)?(?:(?:아직도?|이제|혹시|어제|왜|또|다시|좀|친한|좋은|서로)\s*){0,3}(?:친구|사이|싸[웠우운]|다퉜|다투|서먹|갈등|화해|사과)/;
const pairEn = /\b(?:(?:are we|(?:can|could|will|should) we be|let's be) (?:still )?(?:good |close |best )?friends|(?:are you|(?:can|will|would) you be) (?:still )?my friend|am i (?:still )?your friend)\b/i;
const personal = /(?:남자|여자)\s*친구|친구\s*(?:하자|할래|해\s*줄래)/;
const apologyKo = /(?:^|[\s,?!])(?:(?:내가|제가|나도|저도|(?:(?:나|저)(?:한테|에게)|(?:내|제)게)(?:도|는)?)\s*(?:먼저\s*)?사과|(?:내|제)\s*사과(?:를)?\s*받아)/;
const apologyEn = /\b(?:apologi[sz]\w* to me|I (?:(?:want to|need to|have to|should|must) )?apologi[sz]\w*|my apolog(?:y|ies)|I (?:owe|give) you an apology|owe me an apology)\b/i;

export function interest(text) {
  if (pairKo.test(text) || pairEn.test(text) || personal.test(text) || apologyEn.test(text)) return;
  // A workplace can simply be where the disagreement happened.
  if (/갈등|불편한 사람|싸[웠우운]|다퉜|다투|서먹|어색한 사람|화해|사과(?:를)?\s*(?:했|하|해|드[렸리]|받)|\b(?:apologi[sz]\w*|apolog(?:y|ies)|fights?|fighting|fought|argu\w*|disagree\w*|conflicts?|ma(?:ke|de) up(?=\s*(?:with\b|yet\b|already\b|[?!.]|$))|reconcil\w*)\b/i.test(text)) {
    if (/(?:^|[\s,])(?:나|저)(?:랑|와|하고)|\b(?:we|with me|between us|you and I|I (?:ever )?(?:fight|fought|argu\w*|disagree\w*|ma(?:ke|de) up) with you)\b/i.test(text)) return;
    if (apologyKo.test(text)) return;
    return 'strain';
  }
  if (/이직|일자리|직장|직업|구직|취업|무슨 일|어떤 일|\b(?:jobs?|work|career)\b/i.test(text)) return 'career';
  if (/친구|이웃|동네 모임|같이 쉬|친한|\b(?:friend\w*|neighbou?r\w*|together)\b/i.test(text)) return 'company';
}

export function describe(facts, topic, en) {
  if (!facts || !topic) return;
  const job = facts.career;
  if (topic === 'career' && job && typeof job.field === 'string' && typeof job.reason === 'string' &&
      Object.hasOwn(fields, job.field) && Object.hasOwn(factors, job.reason)) {
    const [ko, eng] = factors[job.reason], field = fields[job.field];
    if (job.stage === 'ask') return en
      ? `A friend works in ${field}. I'd like to ask about ${eng} next time.`
      : `친구가 ${job.field}직으로 일해요. 다음에 보면 ${ko} 얘기를 좀 더 들어보려고요.`;
    if (job.stage !== 'seek') return;
    if (job.focus === 'compare') return en
      ? `I'm using my break to compare ${eng} in ${field} with my current job.`
      : `마침 쉬는 김에 ${job.field}직으로 옮기면 ${ko} 면에서 어떨지 비교하고 있어요.`;
    if (job.preference === 'stay') return en
      ? `I looked into ${field}. There isn't enough of a difference in ${eng} for me to switch.`
      : `친구 얘길 듣고 ${job.field}직과 비교해 봤는데, ${ko} 면에서 굳이 옮길 이유가 없더라고요. 지금 일을 계속하려고요.`;
    if (job.preference === 'pursue') return en
      ? `I compared ${eng} after talking to a friend. I've decided to look for openings in ${field}.`
      : `친구 얘길 듣고 제게 중요한 ${ko}부터 비교해 봤어요. 이제 ${job.field}직 공고부터 찾아보려고요.`;
    return en
      ? `I'm looking into ${field} after talking to a friend. I'm weighing ${eng}.`
      : `친구 얘길 듣고 ${job.field}직도 알아보고 있어요. 지금은 ${ko} 때문에 고민 중이에요.`;
  }
  if ((topic === 'company' || topic === 'strain') && facts.unsettledFriend === true) return en
    ? "A friend and I had an argument and haven't made up yet."
    : '친구랑 다퉜는데 아직 화해를 못 했어요.';
  if (topic === 'strain' && facts.madeUp === true) return en
    ? "We both apologized. We're back on good terms."
    : '서로 사과했어요. 이제 다시 잘 지내요.';
  if (topic === 'strain' && facts.apart === true) return en
    ? "We kept disagreeing. I'd like a little space for now."
    : '몇 번 얘기해도 생각이 자꾸 엇갈려서요. 당분간은 좀 따로 지내려고요.';
  if (topic !== 'company') return;
  if (facts.circle === 'together' && facts.circleEvent === 'reunion') return en
    ? "I ran into the same two neighbors again. The three of us are taking a break together."
    : '저번에 같이 쉬던 두 분을 또 만났어요. 지금 셋이서 잠깐 쉬고 있어요.';
  if (facts.circle === 'together') return en
    ? "We're taking a break together, all three of us."
    : '지금 셋이서 잠깐 쉬고 있어요. 다들 시간이 맞았거든요.';
  if (facts.circle === 'known' && facts.circleEvent === 'catchup') return en
    ? 'Three of us took a break together the other day. I caught up with one of them today.'
    : '지난번엔 셋이서 같이 쉬었어요. 오늘은 그중 한 분이랑 또 얘기했어요.';
  if (facts.circle === 'known') return en
    ? 'I took a break with two neighbors recently.'
    : '얼마 전 함께 쉬었던 이웃이 둘 있어요.';
  if (facts.companion === true) return en
    ? 'I made a friend just by stopping to talk whenever we crossed paths.'
    : '마주칠 때마다 얘기를 조금씩 나누다 보니 친구가 됐어요.';
}
