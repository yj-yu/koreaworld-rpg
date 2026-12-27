// Only the trusted installed window can request a turn. The page never
// receives the question, history, model ID, credentials or inference API.
const path = require('node:path');
const { existsSync } = require('node:fs');
const { residentVoice, residentReply } = require('./street.js');
const prompts = path.join(__dirname, 'world', 'npc-llm.js');
const { buildCitizenPrompt, sanitizeLlmReply } = require(existsSync(prompts) ? prompts : '../../public/llm/npc-llm.js');
const voice = residentVoice();

// Runs in the unprivileged game page. Do not read player identity, chat
// logs, coordinates or saves. NPC text is additional, with no game effects.
async function scene(observe) {
  const g = window.__game, r = g?.renderer, pos = g?.st?.pos;
  if (!g || !r) return {};
  const area = pos && g.areaAt?.(pos.x, pos.z);
  const region = [area?.sido, area?.gu].filter(Boolean).join(' ').slice(0, 68);
  const npc = typeof g.npc === 'function' ? g.npc() : g.npc;
  const id = npc?.talkingTo;
  const nearby = id && (npc.active?.find(a => a.npc?.uuid === id) || npc.crowd?.find(a => a.npc?.uuid === id));
  const person = id && (nearby?.npc || npc.who?.(id));
  const self = g.residentBody?.person?.uuid ?? npc?.life?.n?.uuid;
  const resident = person && id !== self && typeof id === 'string' && id.length <= 160;
  const name = String(person?.displayName || '').slice(0, 40);
  const h = g.hour != null && +g.hour >= 0 ? +g.hour : npc?.simH ?? g.clockH?.();
  const hour = Number.isFinite(h) ? Math.floor(h % 24) : { dawn:6, morning:9, dusk:18, night:22 }[g.env?.tod] ?? 12;
  const weather = String(g.weather?.mode || 'clear').slice(0, 20);
  const result = { gpu:String(r.gpuName || '').slice(0, 128), quality:String(g.env?.quality || '').slice(0, 24),
    scale:Math.round((r.viewScale || 1) * 100), fps:g.desktopView?.fps, reason:g.desktopView?.reason,
    work:Math.round((g.workMs || 0) * 10) / 10, samples:g.desktopView?.samples?.slice(-30),
    actor:resident ? id : '', name:resident ? name : '', session:g.desktopView?.street?.session, region, hour, weather };
  if (!observe || !resident) return result;
  result.age = person.age;
  result.familiar = npc.aff?.(id) >= .6 && person.age >= 19;
  const calendar = window.__koopDetail?.calendar || {};
  // Reuse this pack's own selectors on older releases and on the first
  // conversation, even before the street worker has delivered its reply.
  if (!calendar.planAt) try {
    const parts = await Promise.all(['daily-life','core','npc-story','work-day'].map(n =>
      import(new URL('npc/' + n + '.js', location.href).href)));
    Object.assign(calendar, ...parts);
  } catch {}
  result.role = calendar.storyRole?.(person);
  if (nearby && pos) {
    // Use the same expressed traits as gait and idle cues. No personality
    // vector, biography or relationship score crosses into inference.
    const trait = nearby.b5;
    if (trait) result.tone = trait[2] > .7 ? 'outgoing' : trait[2] < -.7 ? 'quiet' :
      trait[1] > .7 ? 'careful' : trait[0] > .7 ? 'curious' : trait[3] > .7 ? 'kind' : '';
    const street = { npc:{ active:[nearby], talkingTo:id }, st:{pos}, hour:h ?? hour, weather:g.weather };
    const sample = observe(1, calendar, street, null), row = sample?.people[0];
    if (row) {
      // Only read the installed observer's panel. The shared simulation
      // board can have different owners and may contain free-form text.
      const memory = window.__koopDetail?.minds?.get(id);
      const f = memory?.facts;
      const current = row.doing || row.activity;
      const last = f && current !== f.doing ? f.doing : f?.last;
      const fresh = f?.cue === 'witness' && f?.event;
      result.facts = { activity:row.activity, doing:current, waiting:row.waiting, last,
        next:row.next, need:row.need, hobby:row.hobby, met:f?.met, event:f?.event, before:f?.before,
        cue:fresh ? 'witness' : f?.met || row.cue || sample.weather };
    }
  }
  return result;
}

// Ground a free turn in the same lines as in-game recall. Both text and
// ordering are local. Do not accept a page-supplied prompt or biography.
function turn(s, question, ko) {
  const i = ko ? 0 : 1;
  const region = typeof s.region === 'string' && /^[가-힣]{2,9}(?: [가-힣]{2,8})?$/.test(s.region) ? s.region : '대한민국';
  const hour = Number.isInteger(s.hour) && s.hour >= 0 && s.hour < 24 ? s.hour : 12;
  const weather = ['clear','rain','snow','haze','heat','cold'].includes(s.weather) ? s.weather : 'clear';
  const style = ko ? ' 한국어 한두 문장으로 짧게 대답하세요.' : ' Answer only in English in one or two short sentences.';
  if (!s.actor) {
    const guide = ko ? '한국을 여행하는 KO-OP 게임의 안내자입니다. 모르는 장소나 게임 규칙은 추측하지 마세요.' :
      'You are the in-game travel guide for KO-OP in Korea. Do not invent places or game rules.';
    return { system:guide + ' ' + region + ', ' + hour + 'h, ' + weather + style };
  }
  const row = voice.describe(s.facts);
  const unknown = ko ? '그건 제가 확실히 말씀드리기 어려워요.' : 'I can’t say for sure.';
  const direct = residentReply(row ? { ...row,facts:s.facts } : {}, question, !ko, unknown);
  if (direct) return { direct };
  // A lunch slot or a walk past a restaurant is not a receipt.
  if (/^(?:(?:오늘\s*|아까\s*)?(?:(?:아침|저녁|점심|밥|식사)(?:으로|은|는|을|를)?\s*)?(?:뭐\s*)?(?:드셨어요|먹었어(?:요)?|식사하셨어요)|(?:what did you eat|have you eaten|did you eat)(?: (?:for )?(?:breakfast|lunch|dinner))?(?: today)?)[?？!. ]*$/i.test(question))
    return { direct:row?.upcoming && s.facts.next === 'meal' ? row.upcoming[i] : unknown };
  const roles = { c:'학생', t:'학생', r:'은퇴한 주민', h:'가사 담당', j:'구직자', w:'직장인' };
  const occupation = typeof s.role === 'string' && Object.hasOwn(roles,s.role) ? roles[s.role] : '주민';
  const tones = { outgoing:'활달한', quiet:'과묵한', careful:'신중한', curious:'호기심 많은', kind:'다정한' };
  const tone = typeof s.tone === 'string' && Object.hasOwn(tones,s.tone) ? tones[s.tone] + ' ' : '';
  const context = buildCitizenPrompt({ name:'한 사람', age:s.age, occupation:tone + occupation, region, hour, weather,
    register:s.familiar === true ? 'banmal' : 'haeyo' });
  const facts = row ? [row.hobby, row.previous, row.current, row.upcoming, row.condition, row.meeting,
    row.report, row.call !== row.action && row.call, row.help !== row.action && row.help, row.police, row.ambulance]
    .filter(Boolean).map(pair => pair[i]).join(' ') : '';
  const grounding = ko ? ' 과거 경험이나 가게 이름을 만들지 마세요. 계획은 아직 안 한 일입니다. 내 상황은 이래요. ' :
    ' Use these facts about yourself. A plan is not a completed act. Do not invent past events or names. ';
  const instruction = ko ? ' 지금 느끼는 점이나 바람을 짧은 한국어 한 문장으로만 답하세요.' :
    ' Answer in one short English sentence about your feelings or wishes right now.';
  return { system:context + grounding + facts + instruction };
}

// Only the guide streams unreviewed tokens. On the small model the next
// sentence often contradicts the first or invents a new event. Keep model
// conversation separate from the observer's answers and the game log.
function sentence(text) {
  return sanitizeLlmReply(text).match(/^.*?[^.\d\s][.!?。！？]/u)?.[0];
}
function opinion(text,s,ko) {
  const line = sentence(text) || sanitizeLlmReply(text);
  const row = voice.describe(s.facts);
  const i = ko ? 0 : 1;
  const unsure = ko ? '그건 잘 모르겠어요.' : 'I’m not sure about that.';
  if (/112|119|신고|출동|순찰차|구급차|경찰|경관|ambulance|police|called for help/i.test(line))
    return row?.report?.[i] || unsure;
  if (/그저께|어제|지난(주|달|번|해|밤)|작년|예전|방금|아까|(?:먹었|마셨|했|샀|다녀왔|갔|받았|보냈|만났|줬)(?:어요|습니다|어[.!?])|\b(?:yesterday|last (?:night|week|year)|earlier|ago|ate|bought|visited|paid|sent|met|went)\b/i.test(line) ||
      /(?:\d|만|천)\s*원|[₩$]|계좌|송금|예약|결제|\b(?:account number|transfer|payment|reservation)\b/i.test(line))
    return row?.condition?.[i] || row?.current?.[i] || unsure;
  return line;
}

// The only history is a bounded pair of turns in this panel. A new
// character, body, document or model starts with an empty conversation.
function conversation(ai, read, ko) {
  let serial = 0, revision = 0, actor, session, model, history = [], typing = false;
  function clear() {
    history = [];
    serial++;
    if (typing) ai.close();
  }
  function reset() {
    clear();
    actor = session = model = undefined;
    revision++;
  }
  function sync(s) {
    if (actor !== (s.actor || '') || session !== s.session) {
      clear();
      actor = s.actor || '';
      session = s.session;
      revision++;
    }
    // Do not pass actor IDs to either the panel or the model.
    return { ...s, actor:actor ? String(revision) : '', revision };
  }
  async function ask(sender, id, input) {
    const value = input?.text;
    if (typing || typeof value !== 'string' || !value.trim() || value.length > 240 || input.revision !== revision) return;
    const ticket = ++serial;
    typing = true;
    const alive = () => ticket === serial && !sender.isDestroyed();
    try {
      const s = await read(true);
      if (!alive() || sync(s).revision !== input.revision) return;
      if (model !== id) { history = []; model = id; }
      const user = { role:'user', content:value.trim() };
      const { direct, system } = turn(s, user.content, ko);
      let text = direct;
      if (!text) {
        const messages = [{ role:'system', content:system }, ...history, user];
        text = await ai.run('chat', id, messages, line => {
          if (!s.actor && alive()) sender.send('koop:words', sanitizeLlmReply(line));
        }, s.actor ? sentence : undefined);
        if (!text || !alive()) return;
        text = s.actor ? opinion(text,s,ko) : sanitizeLlmReply(text);
        const now = await read();
        if (!alive() || sync(now).revision !== input.revision) return;
      }
      if (!text || !alive()) return;
      // Use the existing transcript's scroll-to-latest path for the final
      // reviewed sentence too, including a long answer from the calendar.
      if (s.actor) sender.send('koop:words', text);
      // The current facts are already in the next system message. Don't
      // prefill them again or let a prior plan outweigh a new observation.
      if (!direct) history = [...history, user, { role:'assistant', content:text }].slice(-4);
      return { text, actor:actor ? String(revision) : '', name:s.name };
    } finally { typing = false; }
  }
  return { sync, ask, reset, cancel:() => { serial++; ai.close(); } };
}
module.exports = { scene, turn, conversation };
