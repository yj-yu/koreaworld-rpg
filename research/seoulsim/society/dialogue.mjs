// Agent to agent conversation (Generative Agents dialogue; OASIS and AgentSociety style social exchange).
// A conversation has a few turns. Each speaker retrieves memories relevant to the partner, may tell news the
// partner has not heard (information transfer), and may talk about a topic (opinion exchange). The rule brain
// builds Korean lines from templates; an LLM brain writes the turns and states each side's stance afterwards.
// Effects are returned separately from the words so mechanisms can be ablated (dialogue text vs. updates).
import { TOPICS as TOPICS0, NEWS as NEWS0, deffuant } from './diffusion.mjs';

const GREET = { 0: ['밥은 먹었어?', '오늘 늦게 와?'], 1: ['오늘 바빴죠?', '회의 끝났어요?'], 2: ['숙제 했어?', '이따 같이 갈래?'], 3: ['안녕하세요, 잘 지내셨죠?', '날씨 좋네요.'] };
const stanceWord = x => (x > 0.35 ? '찬성하는 편이야' : x < -0.35 ? '반대하는 편이야' : '잘 모르겠어');

/**
 * A, B: agent states { id, name, a (attributes), mem (MemoryStream), op (Float64Array per topic), know (Set of news ids) }
 * ctx: { t (hours), layer (0 household, 1 work, 2 school, 3 community), rng, key, opts, topics?, news? }
 */
export async function converse(A, B, ctx, brain) {
  const { rng, layer, t } = ctx, o = ctx.opts || {}, TOPICS = ctx.topics || TOPICS0, NEWS = ctx.news || NEWS0;
  const recallA = A.mem.retrieve(B.name, t, 2), recallB = B.mem.retrieve(A.name, t, 2);
  const tell = [...A.know].filter(n => !B.know.has(n)), back = [...B.know].filter(n => !A.know.has(n));
  const pTell = (o.pTell ?? 0.6) * (0.5 + A.a.traits.extraversion), pBack = (o.pTell ?? 0.6) * (0.5 + B.a.traits.extraversion);
  const topic = Math.floor(rng() * TOPICS.length), talkOpinion = rng() < (o.pOpinion ?? 0.5);
  const rule = () => {
    const turns = [{ who: 'A', say: GREET[layer][Math.floor(rng() * 2)] }], share = [];
    turns.push({ who: 'B', say: recallB[0] && recallB[0].kind === 'chat' ? '지난번에 얘기한 거 생각나?' : '응, 그럭저럭.' });
    if (tell.length && rng() < pTell) { const n = tell[Math.floor(rng() * tell.length)]; share.push(['A', n]); turns.push({ who: 'A', say: `그거 알아? ${NEWS.find(x => x.id === n).text}.` }); }
    if (back.length && rng() < pBack) { const n = back[Math.floor(rng() * back.length)]; share.push(['B', n]); turns.push({ who: 'B', say: `나도 들었는데, ${NEWS.find(x => x.id === n).text}.` }); }
    let sa = A.op[topic], sb = B.op[topic];
    if (talkOpinion) { turns.push({ who: 'A', say: `${TOPICS[topic].label}, 난 ${stanceWord(sa)}.` }); [sa, sb] = deffuant(sa, sb, A.a.traits, B.a.traits, o); turns.push({ who: 'B', say: `난 ${stanceWord(B.op[topic])}. ${Math.abs(sa - A.op[topic]) > 0 ? '네 말도 일리 있네.' : '생각이 좀 다르네.'}` }); }
    return { turns, share, stanceA: sa, stanceB: sb };
  };
  const out = await brain.ask('dialogue', ctx.key, [
    { role: 'system', content: 'Write a short everyday conversation in Korean between two Seoul residents (2 to 6 turns). They may share news they know and may discuss the topic. Return JSON {"turns":[{"who":"A|B","say":""}],"share":[["A|B","newsId"]],"stanceA":-1..1,"stanceB":-1..1}.' },
    { role: 'user', content: JSON.stringify({ relation: ['family', 'coworker', 'classmate', 'acquaintance'][layer], A: { name: A.name, profile: A.a, memories: recallA.map(m => m.text), knows: tell }, B: { name: B.name, profile: B.a, memories: recallB.map(m => m.text), knows: back }, topic: talkOpinion ? { label: TOPICS[topic].label, A: A.op[topic], B: B.op[topic] } : null, news: NEWS }) },
  ], rule, j => Array.isArray(j.turns) && j.turns.length > 0 && Number.isFinite(j.stanceA) && Number.isFinite(j.stanceB));
  const share = (out.share || []).filter(([w, n]) => (w === 'A' ? A : B).know.has(n) && NEWS.some(x => x.id === n));
  return { turns: out.turns.slice(0, 8).map(x => ({ who: x.who === 'B' ? 'B' : 'A', say: String(x.say).slice(0, 200) })), share, topic: talkOpinion ? topic : -1, stanceA: Math.max(-1, Math.min(1, out.stanceA)), stanceB: Math.max(-1, Math.min(1, out.stanceB)) };
}
