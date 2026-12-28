// Only the trusted installed window can request a turn. The page never
// receives the question, history, model ID, credentials or inference API.
const path = require('node:path');
const { existsSync } = require('node:fs');
const { residentVoice, residentReply } = require('./street.js');
const prompts = path.join(__dirname, 'world', 'npc-llm.js');
const { buildCitizenPrompt, sanitizeLlmReply } = require(existsSync(prompts) ? prompts : '../../public/llm/npc-llm.js');
const voice = residentVoice();

// Runs in the unprivileged game page. No player identifiers, chat logs,
// raw records or coordinates leave it. Replies have no game effects.
async function scene(observe) {
  const g = window.__game, r = g?.renderer, pos = g?.st?.pos;
  if (!g || !r) return {};
  const area = pos && g.areaAt?.(pos.x, pos.z);
  const region = [area?.sido, area?.gu].filter(Boolean).join(' ').slice(0, 68);
  const npc = typeof g.npc === 'function' ? g.npc() : g.npc;
  const id = npc?.talkingTo;
  const atTable = id && npc.guestOnly && npc.guests?.find(a =>
    a.npc?.uuid === id && a.inside && a.mode === 'sit' && a.table);
  const seat = atTable?.table;
  const nearby = id && (npc.guestOnly ? atTable :
    npc.active?.find(a => a.npc?.uuid === id) || npc.crowd?.find(a => a.npc?.uuid === id));
  const person = id && (nearby?.npc || npc.who?.(id));
  const self = g.residentBody?.person?.uuid ?? npc?.life?.n?.uuid;
  const journal = npc?.social?.journal;
  const resident = person && id !== self && typeof id === 'string' && id.length <= 160;
  const name = String(person?.displayName || '').slice(0, 40);
  const h = g.hour != null && +g.hour >= 0 ? +g.hour : npc?.simH ?? g.clockH?.();
  const hour = Number.isFinite(h) ? Math.floor(h % 24) : { dawn:6, morning:9, dusk:18, night:22 }[g.env?.tod] ?? 12;
  const weather = String(g.weather?.mode || 'clear').slice(0, 20);
  const result = { gpu:String(r.gpuName || '').slice(0, 128), quality:String(g.env?.quality || '').slice(0, 24),
    scale:Math.round((r.viewScale || 1) * 100), fps:g.desktopView?.fps, reason:g.desktopView?.reason,
    work:Math.round((g.workMs || 0) * 10) / 10, samples:g.desktopView?.samples?.slice(-30),
    actor:resident ? id : '', name:resident ? name : '',
    session:window.__koopDetail?.session?.(g) ?? g.desktopView?.street?.session, region, hour, weather };
  if (!resident) return result;
  // The conversation card can ask for space after a disagreement.
  // F8 never turns that pause into a new chat or a friendship.
  if (self && person.age >= 19 && npc.canContact?.(id) === false)
    return { ...result, paused:true };
  if (seat) result.service = seat.served ? 'served' : 'seated';
  if (!observe) {
    // A panel refresh only picks question labels. Never run the schedule
    // or send a resident's memories across the bridge to populate a menu.
    const layer = window.__koopDetail, f = layer?.minds?.get(id)?.facts;
    result.timed = !!f?.next && Number.isInteger(f.nextMinute) && f.nextMinute > 0 && f.nextMinute < 1440;
    const pair = (nearby?._cp || nearby?.cmp || nearby?._escort) && layer?.company?.(id,g);
    result.topic = seat ? 'order' : f?.event ? 'event' : pair ? 'company' :
      f?.last ? 'before' : f?.need ? 'mood' :
      result.timed && Number.isInteger(f.nextIn) && f.nextIn > 0 && f.nextIn <= 15 ? 'left' : 'remember';
    return result;
  }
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
  if (!calendar.sameLevel && (nearby?.cmp || nearby?._cp || nearby?._escort)) try {
    Object.assign(calendar, await import(new URL('npc/citizen-ties.js',location.href).href));
  } catch {}
  result.role = calendar.storyRole?.(person);
  // Use the current body's own relationship book on demand. Keep the
  // contact list, locations, receipt contents and all journal text here.
  // A visit, a greeting agreement and a shared table have separate proofs.
  if (nearby && journal && self && self === npc.life?.n?.uuid) try {
    const contact = journal.recall(id), now = Date.now();
    const friend = !!npc.friendIds?.().includes(id);
    result.friend = friend;
    if (contact?.visits && contact.last > 0 && now >= contact.last) {
      result.returning = contact.visits > 1;
      if (contact.promise) {
        calendar.promiseState ||= (await import(new URL('npc/citizen-promise.js', location.href).href)).promiseState;
        const phase = calendar.promiseState(contact.promise,now);
        if (['today','due','kept'].includes(phase)) result.greeting = phase;
      }
    }
    // Match the game's close-friend and served-order gates. Never confuse
    // a present bill or a player's last meal with a shared memory.
    if (friend && seat?.again && seat.last) result.dined = true;
    if (friend && !nearby.table && g.life?.state?.dining?.length) {
      calendar.sharedOrder ||= (await import(new URL('npc/bond-greeting.js', location.href).href)).sharedOrder;
      result.dined = !!calendar.sharedOrder(g,self,id);
    }
  } catch { /* The original card stays usable with earlier game packs. */ }
  if (npc.talkingTo !== id || npc !== (typeof g.npc === 'function' ? g.npc() : g.npc) ||
      self !== (g.residentBody?.person?.uuid ?? npc.life?.n?.uuid) ||
      journal !== npc.social?.journal || window.__game !== g ||
      atTable && (!npc.guestOnly || !npc.guests?.includes(atTable) || atTable.table !== seat))
    return { actor:'', name:'', session:result.session };
  if (seat) result.service = seat.served ? 'served' : 'seated';
  if (nearby && pos) {
    result.company = window.__koopDetail?.company?.(id,g);
    // Use the same expressed traits as gait and idle cues. No personality
    // vector, biography or relationship score crosses into inference.
    const trait = nearby.b5;
    if (trait) result.tone = trait[2] > .7 ? 'outgoing' : trait[2] < -.7 ? 'quiet' :
      trait[1] > .7 ? 'careful' : trait[0] > .7 ? 'curious' : trait[3] > .7 ? 'kind' : '';
    const street = { npc:atTable ? { guests:[atTable], guestOnly:true, talkingTo:id } :
      { active:[nearby], talkingTo:id }, st:{pos}, hour:h ?? hour, weather:g.weather };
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
        next:row.next, nextMinute:row.nextMinute, nextIn:row.nextIn, need:row.need, hobby:row.hobby,
        met:f?.met, event:f?.event, before:f?.before,
        cue:fresh ? 'witness' : f?.met || row.cue || sample.weather };
    }
  }
  return result;
}

// Ground a free turn in the same lines as in-game recall. Both text and
// ordering are local. Do not accept a page-supplied prompt or biography.
function turn(s, question, ko, previous) {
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
  if (s.paused) return { direct:ko ? '아직은 조금 더 시간이 필요해요.' : 'I need a little more time.' };
  const row = voice.describe(s.facts);
  const unknown = ko ? '그건 제가 확실히 말씀드리기 어려워요.' : 'I can’t say for sure.';
  // A short follow-up refers to the same appointment, even while the
  // clock advances. Do not silently attach it to a new or moved shift.
  const plan = row?.upcoming?.[i];
  const samePlan = previous?.plan && previous.plan === plan && previous.minute === s.facts?.nextMinute;
  if (previous?.plan && /^(?:(?:이제\s*)?(?:얼마나?|몇\s*분)\s*남았(?:어요|나요|어)|how (?:long|much time) (?:is )?left)[?？!. ]*$/i.test(question)) {
    if (!samePlan) return { direct:unknown };
    question = '다음 일정까지 얼마나 남았어요?';
  }
  const direct = residentReply(row ? { ...row,facts:s.facts } : {}, question, !ko, unknown, () => s.company);
  if (direct) {
    if (plan && (direct === plan || direct.startsWith(plan + ' ')))
      return { direct, plan, minute:s.facts.nextMinute };
    return { direct };
  }
  // Never accept, renew or decline a promise in this window. The game
  // handles that when the two people actually meet.
  const greeting = {
    today:['다음에 만나면 우리만의 인사를 하기로 했잖아요.','We agreed on a special greeting for next time.'],
    due:['이제 만나면 약속한 인사를 나눌 차례예요.','It’s time to try our greeting when we meet.'],
    kept:['우리만의 인사, 기억하죠. 같이 해 봤잖아요.','I remember our special greeting. We’ve done it together.']
  };
  const promise = typeof s.greeting === 'string' && Object.hasOwn(greeting,s.greeting) && greeting[s.greeting][i];
  const friend = s.friend === true && (ko ? '우리 친구잖아요.' : 'We’re friends.');
  const returning = s.returning === true && (ko ? '기억나요. 전에 얘기 나눈 적이 있잖아요.' : 'I remember you. We’ve talked before.');
  const dinner = friend && s.dined === true && (ko ? '같이 앉아서 식사했던 자리, 기억나요.' : 'I remember sitting together for a meal.');
  const table = ['served','seated'].includes(s.facts?.doing) && row?.current?.[i];
  const short = question.trim().toLowerCase().replace(/[?？!. ]+$/,'').replace(/\s+/g,'');
  if (/^(?:(?:우리)?(?:친구(?:예요|야|죠|인가요)|무슨사이(?:예요|야|죠))|arewefriends)$/.test(short))
    return { direct:friend || returning || unknown };
  if (/^(?:(?:혹시)?(?:(?:저|나)(?:를)?)?기억(?:나세요|나요|해요|하나요|하세요|나|해)|(?:우리)?(?:전에)?만난적있(?:어요|어|나요)|doyourememberme|havewemetbefore)$/.test(short))
    return { direct:returning || friend || promise || unknown };
  if (/^(?:(?:우리(?:만의)?)?인사(?:약속)?(?:기억(?:나요|하세요|해요|해)|어떻게됐어요)|doyourememberour(?:special)?greeting)$/.test(short))
    return { direct:promise || unknown };
  if (/^(?:(?:우리)?(?:전에)?같이(?:(?:밥먹은|식사한)적있|(?:밥먹|식사하)지않았|밥먹었|식사했)(?:어요|어|나요)|havewe(?:ever)?(?:hadameal|eaten)together)$/.test(short))
    return { direct:dinner || unknown };
  // A lunch slot or a walk past a restaurant is not a receipt.
  if (/^(?:(?:오늘\s*|아까\s*)?(?:(?:아침|저녁|점심|밥|식사)(?:으로|은|는|을|를)?\s*)?(?:뭐\s*)?(?:드셨어요|먹었어(?:요)?|식사하셨어요)|(?:what did you eat|have you eaten|did you eat)(?: (?:for )?(?:breakfast|lunch|dinner))?(?: today)?)[?？!. ]*$/i.test(question))
    return { direct:table || (row?.upcoming && s.facts.next === 'meal' ? row.upcoming[i] : unknown) };
  const roles = { c:'학생', t:'학생', r:'은퇴한 주민', h:'가사 담당', j:'구직자', w:'직장인' };
  const occupation = typeof s.role === 'string' && Object.hasOwn(roles,s.role) ? roles[s.role] : '주민';
  const tones = { outgoing:'활달한', quiet:'과묵한', careful:'신중한', curious:'호기심 많은', kind:'다정한' };
  const tone = typeof s.tone === 'string' && Object.hasOwn(tones,s.tone) ? tones[s.tone] + ' ' : '';
  const context = buildCitizenPrompt({ name:'한 사람', age:s.age, occupation:tone + occupation, region, hour, weather,
    register:s.familiar === true ? 'banmal' : 'haeyo' });
  const facts = row ? [row.hobby, row.previous, row.current, row.upcoming, row.condition, row.meeting,
    row.report, row.call !== row.action && row.call, row.help !== row.action && row.help, row.police, row.ambulance]
    .filter(Boolean).map(pair => pair[i]).join(' ') : '';
  const shared = [friend || returning,promise,dinner].filter(Boolean).join(' ');
  const day = [facts,shared].filter(Boolean).join(' ');
  const lines = [context];
  if (day) lines.push(day);
  if (row?.upcoming) lines.push(ko ? '계획은 아직 안 한 일이에요.' : 'A plan has not happened yet.');
  lines.push(ko ? '한국어로 10단어 이내로만 답하세요. 인사말, 질문 반복 없이 한 문장으로.' :
    'In one short English sentence, give your own thoughts without repeating the question.');
  // Let "what do you like about it?" refer to the preceding answer only
  // when it is still a verbatim, current observation about this person.
  const follow = previous?.plan ? samePlan : !!previous && [row?.hobby,row?.current,row?.condition]
    .some(pair => pair?.[i] === previous.pair[1].content);
  return { system:lines.join('\n'), follow };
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
  // A tiny model can switch scripts or expose a prompt fragment mid-line.
  // Fall back to this person's own observations, never that fragment.
  if ((ko ? !/[가-힣]/.test(line) || /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(line) :
    !/[a-z]/i.test(line) || /[가-힣\p{Script=Han}]/u.test(line)) ||
    /<\||https?:\/\/|(?:^|\s)(?:system|assistant|user|내 일상|My day)\s*[:：]|(?:언어|인공지능)\s*모델|\bas an ai\b/i.test(line))
    return row?.condition?.[i] || row?.current?.[i] || unsure;
  if (/(?:우리|저희)(?:는|가|랑|하고)?\s*(?:정말|오랜|좋은|가까운|친한)?\s*(?:절친|친구|연인|가족)|\bwe(?:'re|’re| are) (?:close |best |old )?(?:friends|a couple|family)\b/i.test(line))
    return s.friend === true ? (ko ? '우리 친구잖아요.' : 'We’re friends.') : unsure;
  if (/(?:주문|음식|요리)(?:이|가|한\s*게)?\s*(?:다|벌써|방금)?\s*나왔|\b(?:order|food) (?:has arrived|is here)\b/i.test(line))
    return s.facts?.doing === 'served' ? row?.current?.[i] || unsure : unsure;
  if (/112|119|신고|출동|순찰차|구급차|경찰|경관|ambulance|police|called for help/i.test(line))
    return row?.report?.[i] || unsure;
  // An opinion never sets a time, countdown or new appointment.
  if (/(?:\d{1,2}|한|두|세|네|다섯|여섯|일곱|여덟|아홉|열[한두]?)\s*시(?:\s*반|쯤|에|부터|까지|\s|[.!?])|\d+\s*분\s*(?:뒤|후|남)|\b\d{1,2}(?::\d\d|\s*[ap]\.?m\b)|\bin \d+ (?:minutes?|hours?)\b/i.test(line))
    return row?.upcoming?.[i] || unsure;
  if (/그저께|어제|지난(주|달|번|해|밤)|작년|예전|방금|아까|(?:먹었|마셨|했|샀|다녀왔|갔|받았|보냈|만났|줬)(?:어요|습니다|어[.!?])|\b(?:yesterday|last (?:night|week|year)|earlier|ago|ate|bought|visited|paid|sent|met|went)\b/i.test(line) ||
      /(?:\d|만|천)\s*원|[₩$]|계좌|송금|예약|결제|\b(?:account number|transfer|payment|reservation)\b/i.test(line))
    return row?.condition?.[i] || row?.current?.[i] || unsure;
  return line;
}

// The only history is a bounded pair of turns in this panel. A new
// character, body, document or model starts with an empty conversation.
function conversation(ai, read, ko) {
  let serial = 0, revision = 0, actor, session, model, paused, service, history = [], topic, typing = false;
  function forget() {
    history = [];
    topic = undefined;
  }
  function clear() {
    forget();
    serial++;
    if (typing) ai.close();
  }
  function reset() {
    clear();
    actor = session = model = paused = service = undefined;
    revision++;
  }
  function sync(s) {
    if (actor !== (s.actor || '') || session !== s.session || paused !== s.paused) {
      clear();
      actor = s.actor || '';
      session = s.session;
      paused = s.paused;
      revision++;
    }
    // The partner may remain seated when the tray arrives. Do not put
    // a previous "we are waiting" into the next turn's model history.
    if (service !== s.service) { service = s.service; forget(); }
    // Do not pass actor IDs to either the panel or the model.
    return { ...s, actor:actor ? String(revision) : '', revision };
  }
  async function ask(sender, id, input) {
    const value = input?.text;
    if (typing || typeof value !== 'string' || !value.trim() || value.length > 240 || input.revision !== revision) return;
    const directOnly = input.directOnly === true;
    if (directOnly && (!actor || paused)) return;
    const ticket = ++serial;
    typing = true;
    const alive = () => ticket === serial && !sender.isDestroyed();
    try {
      const s = await read(true);
      if (!alive() || sync(s).revision !== input.revision) return;
      if (model !== id) { forget(); model = id; }
      const user = { role:'user', content:value.trim() };
      const { direct, system, follow, plan, minute } = turn(s, user.content, ko, topic);
      let text = direct;
      if (!text) {
        // A shortcut must remain local to the game, including on a PC
        // that has a model. A missing match never starts inference.
        if (directOnly) return;
        const aboutPlan = follow && topic.plan;
        const messages = [{ role:'system', content:system }, ...(follow ? topic.pair : history), user];
        text = await ai.run('chat', id, messages, line => {
          if (!s.actor && alive()) sender.send('koop:words', sanitizeLlmReply(line));
        }, s.actor ? sentence : undefined);
        if (!text || !alive()) return;
        text = s.actor ? opinion(text,s,ko) : sanitizeLlmReply(text);
        const now = await read(!!aboutPlan);
        if (!alive() || sync(now).revision !== input.revision || now.service !== s.service) return;
        if (aboutPlan && (now.facts?.next !== s.facts.next || now.facts.nextMinute !== s.facts.nextMinute)) {
          forget();
          return;
        }
      }
      if (!text || !alive()) return;
      // Use the existing transcript's scroll-to-latest path for the final
      // reviewed sentence too, including a long answer from the calendar.
      if (s.actor) sender.send('koop:words', text);
      // A fact starts a new subject. Check it again on the next question
      // and never keep it in the model's longer conversation history.
      // A clock answer stays local to the panel. The model can discuss
      // the plan itself, without seeing a clock time or a countdown.
      const pair = [user, { role:'assistant', content:plan || text }];
      topic = direct ? { pair, plan, minute } : undefined;
      history = direct ? [] : [...history, ...pair].slice(-4);
      return { text, actor:actor ? String(revision) : '', name:s.name };
    } finally { typing = false; }
  }
  return { sync, ask, reset, cancel:() => { serial++; ai.close(); } };
}
module.exports = { scene, turn, conversation };
