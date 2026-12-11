// Persona grounding by interview (Park et al. 2024, "Generative Agent Simulations of 1,000 People"; Simile).
//
// That line of work grounds each agent in a long semi structured life story interview and stores the result
// as plain text that the model reads as memory, then adds short "expert reflections" (a psychologist, an
// economist, a sociologist summarise the transcript). We keep the same shape:
//   interview(): a fixed question script; answers come from the synthetic person's attributes (rule brain) or an
//                LLM that role plays the person from those attributes (llm brain). Real interview transcripts can
//                be dropped in later through opts.transcripts[id] (no code change), which is the Simile path.
//   expertReflections(): three short summaries derived from the answers and traits.
//   toMarkdown(): the agent's grounding document (memory as text, as Simile does).
// Everything here is synthetic and flagged estimated: no real person's data is used.
import { ROLE_NAMES } from '../engine.mjs';
import { traitsOf } from '../autonomy.mjs';

export const QUESTIONS = [
  ['life', '살아온 이야기를 짧게 들려주세요.'],
  ['home', '지금 사는 동네와 집은 어떤가요?'],
  ['family', '같이 사는 사람은 누구인가요?'],
  ['day', '평일 하루는 어떻게 보내나요?'],
  ['work', '일이나 공부는 어떤가요?'],
  ['people', '자주 만나는 사람은 누구인가요?'],
  ['values', '살면서 가장 중요하게 여기는 것은 무엇인가요?'],
  ['trust', '이웃이나 낯선 사람을 얼마나 믿는 편인가요?'],
  ['change', '요즘 서울에서 바뀌었으면 하는 것은 무엇인가요?'],
];
const JOB = ['회사원', '학생', '어린이', '은퇴자', '가사 담당', '자영업자', '야간 근무자'];
const lvl = (x, lo, mid, hi) => (x < 0.4 ? lo : x > 0.6 ? hi : mid);

export function attributes(R, i) {
  const { P, W } = R, hhId = P.hh[i], size = P.hhStart[hhId + 1] - P.hhStart[hhId];
  const gu = c => (c === 0xffff ? '' : W.guName[W.gu[c]] || '');
  return { id: i, age: P.age[i], sex: P.sex[i] ? 'F' : 'M', role: ROLE_NAMES[P.role[i]], job: JOB[P.role[i]], homeGu: P.ext[i] ? '서울 밖' : gu(P.home[i]), workGu: gu(P.work[i]), household: size, inbound: !!P.ext[i], traits: traitsOf(P.seed, i), estimated: true };
}

function ruleAnswer(q, a) {
  const t = a.traits, kid = a.age < 15;
  switch (q) {
    case 'life': return kid ? `${a.homeGu}에서 태어나 지금 ${a.age}살이에요.` : `${a.age}세 ${a.job}입니다. ${a.inbound ? '서울 밖에 살면서 서울로 다닙니다.' : `${a.homeGu}에서 지냅니다.`} ${lvl(t.openness, '익숙한 것을 좋아하는 편이고', '새로운 것도 가끔 해 보고', '새로운 일을 해 보는 걸 좋아하고')} ${lvl(t.conscientiousness, '계획은 대충 세우는 편입니다.', '할 일은 챙기는 편입니다.', '계획을 꼼꼼히 세우는 편입니다.')}`;
    case 'home': return `${a.homeGu || '우리 동네'}는 ${lvl(t.neuroticism, '살기 편해요.', '그럭저럭 괜찮아요.', '가끔 시끄럽고 복잡해서 피곤해요.')}`;
    case 'family': return a.household === 1 ? '혼자 삽니다.' : `${a.household}명이 같이 삽니다.`;
    case 'day': return a.role === 'worker' || a.role === 'night_shift' ? `아침에 ${a.workGu || '회사'}로 출근하고 저녁에 돌아옵니다.` : a.role === 'student' || a.role === 'child' ? '학교에 갔다가 집에 옵니다.' : '주로 동네에서 장을 보고 산책합니다.';
    case 'work': return a.workGu ? `${a.workGu}에서 ${lvl(t.conscientiousness, '그날그날 일합니다.', '맡은 일을 합니다.', '책임감 있게 일합니다.')}` : '지금은 일하지 않습니다.';
    case 'people': return lvl(t.extraversion, '가족 말고는 사람을 많이 만나지 않아요.', '가족과 동료를 주로 만나요.', '친구와 이웃을 자주 만나요.');
    case 'values': return lvl(t.agreeableness, '내 일을 스스로 해내는 것', '가족과 건강', '주변 사람과 잘 지내는 것');
    case 'trust': return lvl(t.agreeableness * 0.7 + (1 - t.neuroticism) * 0.3, '잘 믿지 않는 편입니다.', '상황에 따라 다릅니다.', '대체로 믿는 편입니다.');
    case 'change': return ['집값과 월세', '출퇴근 교통', '아이 키우기 좋은 환경', '노인 돌봄', '공원과 쉴 곳'][(a.age < 30 ? 1 : a.age > 64 ? 3 : a.household > 2 ? 2 : 0) + (t.openness > 0.65 ? 1 : 0)];
  }
  return '';
}

export async function interview(a, brain, opts = {}) {
  if (opts.transcripts?.[a.id]) return { id: a.id, transcript: opts.transcripts[a.id], source: 'provided' };
  const transcript = [];
  for (const [q, text] of QUESTIONS) {
    const fb = () => ({ answer: ruleAnswer(q, a) });
    const out = await brain.ask('interview', `${a.id}:${q}`, [
      { role: 'system', content: 'You role play a Seoul resident in a research interview. Answer in Korean, 1 to 3 sentences, consistent with the profile. Reply JSON {"answer": "..."}.' },
      { role: 'user', content: `Profile: ${JSON.stringify({ age: a.age, sex: a.sex, job: a.job, homeGu: a.homeGu, workGu: a.workGu, household: a.household, bigFive: a.traits })}\nPrevious answers: ${transcript.map(x => x.a).join(' ')}\nQuestion: ${text}` },
    ], fb, j => typeof j.answer === 'string' && j.answer.length > 0);
    transcript.push({ q, text, a: String(out.answer).slice(0, 400) });
  }
  return { id: a.id, transcript, source: brain.name };
}

export async function expertReflections(a, iv, brain) {
  const t = a.traits, fb = () => ({
    psychologist: `외향성 ${t.extraversion.toFixed(2)}, 성실성 ${t.conscientiousness.toFixed(2)}, 신경성 ${t.neuroticism.toFixed(2)}: ${lvl(t.extraversion, '혼자 쉬며 회복하는 사람', '상황에 맞춰 어울리는 사람', '사람을 만나며 힘을 얻는 사람')}.`,
    economist: `${a.workGu ? '소득 활동을 하며' : '소득 활동 없이'} ${a.household}인 가구에 산다. ${t.conscientiousness > 0.6 ? '지출을 계획한다' : '지출은 그때그때 한다'}.`,
    sociologist: `${a.homeGu} 생활권, ${a.inbound ? '서울로 통근하는 외부 거주자' : '서울 거주자'}. 신뢰 응답: ${iv.transcript.find(x => x.q === 'trust')?.a || ''}`,
  });
  return brain.ask('reflect_expert', String(a.id), [
    { role: 'system', content: 'Write three short expert summaries (psychologist, economist, sociologist) of this interview, Korean, JSON {"psychologist":"","economist":"","sociologist":""}.' },
    { role: 'user', content: iv.transcript.map(x => `Q: ${x.text}\nA: ${x.a}`).join('\n') },
  ], fb, j => ['psychologist', 'economist', 'sociologist'].every(k => typeof j[k] === 'string'));
}

export function toMarkdown(a, iv, ex) {
  return `# ${a.name || '시민'} (합성 인물 ${a.id}, 추정)\n\n- ${a.age}세, ${a.sex === 'F' ? '여성' : '남성'}, ${a.job}, 집 ${a.homeGu}, 일터 ${a.workGu || '없음'}, ${a.household}인 가구\n\n## 인터뷰\n${iv.transcript.map(x => `- ${x.text} ${x.a}`).join('\n')}\n\n## 전문가 요약\n- 심리: ${ex.psychologist}\n- 경제: ${ex.economist}\n- 사회: ${ex.sociologist}\n`;
}
