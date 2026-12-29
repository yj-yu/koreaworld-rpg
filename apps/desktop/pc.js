'use strict';
const $ = id => document.getElementById(id);
const { call } = window.pc;
const gb = n => (n / 1e9).toFixed(2) + ' GB';
const atLeast = n => gb(Math.ceil(n / 1e7) * 1e7);
let ko, lang, state, actor, session, speaking = false, busy = false, removing = false, line, updating;
const text = (a, b) => ko ? a : b;
const set = (id, value) => { if ($(id).textContent !== value) $(id).textContent = value; };
const show = (id, visible) => { $(id).hidden = !visible; };
function label() {
  lang = ko ? 'ko' : 'en';
  document.documentElement.lang = lang;
  const copy = {
    title:['PC 설정', 'PC settings'], detail:['거리 디테일 자동 확장', 'Adaptive street detail'],
    explain:['PC 성능에 여유가 있으면 가까운 시민의 표정과 먼 건물의 세부 묘사를 더합니다.',
      'Add facial expressions nearby and detail on distant buildings when performance allows.'],
    fpsLabel:['게임 프레임', 'Frame rate'], qualityLabel:['화질', 'Quality'], scaleLabel:['3D 해상도 비율', '3D render scale'],
    record:['게임 녹화 시작 및 종료', 'Start or stop recording'],
    videos:['화면과 소리를 동영상 폴더의 KO-OP에 저장합니다. 보기 메뉴에서 폴더를 열 수 있어요.',
      'Video and audio go to Videos / KO-OP. Open it from the View menu.'],
    pause:['일시 정지', 'Pause'], cancel:['중지', 'Stop'], reset:['대화 지우기', 'Clear chat'],
    send:['보내기', 'Send'], start:['내 PC에서 대화하기', 'Chat on this computer'],
    sources:['설치하면 GitHub에서 llama.cpp를, Hugging Face에서 Qwen3를 받습니다. 노트북에는 1.7B를 권장합니다.',
      'This downloads llama.cpp from GitHub and Qwen3 from Hugging Face. Choose 1.7B for laptops.'],
    privacy:['대화는 이 창을 닫으면 지워지며 외부로 전송되지 않습니다. AI 답변은 틀릴 수 있고 게임 진행에 영향을 주지 않습니다.',
      'Chats stay on this PC and clear when you close this window. AI can make mistakes. Replies do not affect game progress.'],
  };
  for (const [id, pair] of Object.entries(copy)) set(id, text(...pair));
  $('model').setAttribute('aria-label',text('자유 대화용 로컬 AI','Local AI for open questions'));
  $('questions').setAttribute('aria-label',text('시민에게 바로 묻기','Quick questions for this resident'));
}
const reasons = {
  off:['기본 거리로 표시 중', 'Using normal distances'],
  memory:['기기 성능에 맞춰 기본 거리 유지', 'Using normal distances on this device'],
  webgpu:['WebGPU가 거리를 자동으로 조절합니다.', 'WebGPU is managing the distance.'],
  preset:['높음 이상에서 절전 모드를 끄면 작동합니다.', 'Use High or above and turn off the frame limit.'],
  pressure:['원활한 움직임을 위해 기본 거리 유지', 'Normal distances for smoother motion'],
  active:['거리 디테일 확장 중', 'Extended detail active'],
  waiting:['프레임이 안정될 때까지 대기 중', 'Waiting for a steady frame rate'],
  idle:['게임에 들어가면 성능을 표시합니다.', 'Start playing to see performance.'],
};
const problems = {
  network:['다운로드를 다시 시도하세요.', 'Retry the download.'],
  space:['공간 부족으로 설치가 멈췄어요.', 'Install stopped. Disk was full.'],
  integrity:['파일 확인 실패. 삭제 후 다시 받아 주세요.', 'Invalid file. Remove and reinstall it.'],
  engine:['AI가 응답하지 않습니다. 다시 시도하세요.', 'AI did not respond. Please try again.'],
  empty:['답변을 받지 못했습니다.', 'No reply received.'],
  missing:['모델을 다시 설치해 주세요.', 'Reinstall the model.'],
};
function message(t, error = false) {
  set('msg', t);
  $('msg').classList.toggle('error', error);
  show('actions', t || !$('install').hidden || !$('pause').hidden);
}
let draft = false, modelReady = false;
function reset() {
  $('transcript').replaceChildren($('hint'));
  draft = false;
  $('input').value = '';
  line = null;
}
const questions = {
  now:['지금 하는 일', 'Now', '지금 뭐 하세요?', 'What are you doing right now?'],
  next:['다음 일정', 'Next plan', '다음 일정은 뭐예요?', 'What is next for you?'],
  when:['다음 일정', 'Next plan', '다음 일정은 몇 시예요?', 'When is your next activity?'],
  left:['남은 시간', 'Time left', '다음 일정까지 얼마나 남았어요?', 'How long until your next activity?'],
  hobby:['취미', 'Hobby', '취미가 뭐예요?', 'What is your hobby?'],
  order:['주문', 'Our order', '우리 주문 나왔어요?', 'Is our order here?'],
  event:['무슨 일?', 'Incident', '무슨 일이 있었어요?', 'What happened here?'],
  company:['동행', 'Company', '지금 누구랑 같이 걸어요?', 'Who are you walking with?'],
  meeting:['최근 만남', 'Encounter', '아까 누구 만났어요?', 'Who did you meet earlier?'],
  before:['방금 전', 'Earlier', '방금 뭐 하고 계셨어요?', 'What were you doing earlier?'],
  mood:['컨디션', 'Mood', '오늘 컨디션 어때요?', 'How are you feeling?'],
  remember:['기억나요?', 'Met before?', '저 기억하세요?', 'Do you remember me?']
};
function shortcut(id, topic, locked) {
  const b = $(id);
  b.disabled = locked;
  if (b.dataset.topic === topic) return;
  b.dataset.topic = topic;
  const [kr, en, question, english] = questions[topic];
  set(id, text(kr,en));
  const prompt = text(question,english);
  b.title = prompt;
  b.setAttribute('aria-label',b.textContent + ' ' + prompt);
  b.onclick = () => ask(prompt,b);
}
function historyGraph(s) {
  const samples = s.samples;
  show('history', samples?.length);
  if (!samples?.length) return;
  const graph = $('graph'), ctx = graph.getContext('2d');
  const max = Math.max(60, ...samples);
  set('trend', text('최근 ' + samples.length + '초', 'Last ' + samples.length + ' s'));
  set('cpu', 'CPU   ' + Number(s.work).toFixed(1) + ' ms');
  ctx.clearRect(0, 0, 600, 90);
  ctx.fillStyle = '#405674';
  ctx.fillRect(0, 89 - 88 * 45 / max, 600, 2);
  samples.forEach((value, i) => {
    const h = Math.max(2, value / max * 88);
    ctx.fillStyle = value >= 45 ? '#75b2ff' : '#ffb688';
    ctx.fillRect(2 + (30 - samples.length + i) * 20, 90 - h, 16, h);
  });
}
function render({ enabled, scene:s, ai:a }) {
  if (!lang) {
    label();
    for (const m of a.list) $('model').add(new Option(m.name + '   ' + gb(m.size), m.id));
    $('model').value = a.selected || a.list.find(m => m.installed || m.partial)?.id || 'small';
  }
  const mode = !enabled ? 'off' : s.reason || 'idle';
  const presets = { high:'높음', ultra:'최고', cinematic:'시네마틱', med:'보통', low:'낮음', lite:'경량' };
  $('enabled').checked = enabled;
  set('state', text(...(reasons[mode] || reasons.idle)));
  $('state').classList.toggle('live', mode === 'active');
  set('fps', s.fps ? s.fps + ' FPS' : '-');
  set('quality', s.quality ? ko && presets[s.quality] || s.quality[0].toUpperCase() + s.quality.slice(1) : '-');
  set('scale', s.scale ? s.scale + '%' : '-');
  set('gpu', s.gpu || ''); show('gpu', !!s.gpu);
  historyGraph(s);
  set('disk', gb(a.free) + text(' 사용 가능', ' free'));
  const m = a.list.find(item => item.id === $('model').value);
  const ready = a.engine && m.installed && a.supported;
  modelReady = !!ready;
  const short = a.supported && !ready && m.required > a.free;
  const downloading = !!a.task && !speaking && a.task !== 'chat';
  const locked = busy || speaking || !!a.task;
  const quick = !!s.actor && !s.paused;
  set('ai',s.actor ? text('시민 대화', 'Resident chat') : text('로컬 AI','Local AI'));
  show('setup', !ready && (a.supported || !quick));
  show('sources', a.supported);
  if (!ready && !quick) set('intro',s.paused ?
    text('이 시민은 대화를 쉬고 싶어 해요.', 'This resident needs a little space.') :
    text('시민 대화 중에 F8을 누르면 설치 없이 하루 일정을 물을 수 있어요.', 'Press F8 while talking to a resident to ask about their day without a download.') +
    (a.supported ? text(' 자유롭게 대화하거나 여행 안내자에게 물어보려면 모델을 설치하세요.',
      ' Install a model for open conversation or travel advice.') : ''));
  $('setup').classList.toggle('brief', quick);
  show('talk', ready || quick);
  show('questions', quick);
  show('chat', ready || quick);
  $('downloads').classList.toggle('compact', quick && !ready);
  const example = quick && !ready ? text('언제 쉬세요?', 'Try “When can you rest?”') :
    text('메시지를 입력하세요', 'Write a message');
  if ($('input').placeholder !== example) {
    $('input').placeholder = example;
    $('input').setAttribute('aria-label',example);
  }
  if (quick) {
    shortcut('askNow','now',locked);
    shortcut('askNext',s.timed ? 'when' : 'next',locked);
    shortcut('askHobby','hobby',locked);
    shortcut('askMore',typeof s.topic === 'string' && Object.hasOwn(questions,s.topic) ? s.topic : 'remember',locked);
  }
  // Keep the action row at the same height during a model-free answer.
  // Otherwise bringing Install back hides the last line of the reply.
  show('install', !ready && a.supported && (!locked || speaking));
  $('install').disabled = locked || short;
  set('install', m.partial ? text('이어받기', 'Resume') : text('설치', 'Install'));
  show('remove', (!locked || speaking) && (m.installed || m.partial));
  $('remove').disabled = locked;
  set('remove', removing ? text('삭제 확인', 'Confirm') : text('삭제', 'Remove'));
  $('model').disabled = locked || !a.supported;
  show('pause', downloading);
  show('progress', downloading && a.total);
  $('progress').value = a.total ? Math.min(1, a.received / a.total) : 0;
  const error = a.selected === m.id && problems[a.problem];
  if (short && !downloading) {
    const missing = atLeast(m.required - a.free);
    message(text(missing + ' 더 필요', 'Free up ' + missing), true);
  } else if (error) message(text(...error), true);
  else if (!a.supported) message(text('이 기기에서는 로컬 AI를 지원하지 않습니다.', 'Local AI is not available on this device.'));
  else if (downloading) message(a.received === a.total ? text('파일 확인 중', 'Checking files') :
    (a.task === 'runtime' ? 'llama.cpp' : 'Qwen3') + '   ' + Math.floor(100 * a.received / a.total) + '%');
  else if (!ready) message(m.partial ? gb(m.partial) + text(' 받음, ', ' saved, ') + atLeast(m.required) + text(' 필요', ' needed') :
    text('필요 공간 ', 'Allow ') + atLeast(m.required));
  else message('');
  if (session !== s.session || speaking && (s.actor || '') !== actor) reset();
  session = s.session;
  if (!speaking && (s.actor || '') !== actor) {
    // If the player walked away while a response was streaming, leave
    // that reply visible until the next question. Never reuse it with
    // another character.
    if (s.actor || !line) reset();
    else { $('input').value = ''; draft = false; }
    actor = s.actor || '';
  }
  if (!speaking) {
    set('who', s.actor ? (s.name ? text(s.name,'Resident (' + s.name + ')') : text('시민','Resident')) :
      text('여행 안내자', 'Travel guide'));
    set('hint', s.paused ? text('지금은 잠시 대화를 쉬고 싶어요.', 'I need a little space right now.') :
      quick && !ready ? text('설치 없이 일정이나 최근 만남을 직접 물어보세요.',
        'Ask about plans or recent encounters without a model.') :
      quick && s.topic === 'meeting' ? text('‘최근 만남’을 누른 뒤 “반가웠어요?”라고 물어보세요.',
        'Ask who they met, then try “Was it nice to see them?”') :
      s.actor ? text('이 시민에게 궁금한 것을 물어보세요.', 'Ask this resident a question.') :
      line?.dataset.resident ? text('이전 시민과의 대화입니다. 다음 질문은 안내자가 받습니다.', 'This was your last conversation. The guide will take the next question.') :
        text('시민 대화 중에 F8을 열면 그 시민과 이야기할 수 있습니다.', 'Open F8 during a conversation to talk to that resident.'));
  }
  show('send', !speaking); show('cancel', speaking);
  $('reset').disabled = $('input').disabled = $('send').disabled = locked;
}
async function refresh() {
  const request = updating = call('state');
  try {
    const data = await request;
    if (updating !== request || !data) return;
    state = data; ko = data.ko;
    render(data);
  } catch {
    if (updating === request) message(text('PC 설정을 열 수 없습니다.', 'Could not read PC settings.'), true);
  } finally {
    if (updating === request) updating = null;
  }
}
async function perform(action, id, input) {
  try { return await call(action, id, input); }
  catch { message(text('작업을 완료하지 못했습니다.', 'Could not complete the action.'), true); }
}
$('enabled').onchange = async () => {
  $('enabled').disabled = true;
  await perform('detail', $('enabled').checked);
  $('enabled').disabled = false;
  await refresh();
};
$('model').onchange = $('reset').onclick = async () => {
  // Clearing chat invalidates the old revision. Keep both the shortcuts
  // and the keyboard locked until the game returns the next one.
  if (!state || busy || speaking) return;
  busy = true; removing = false; reset(); render(state);
  await perform('reset');
  busy = false; await refresh();
};
for (const id of ['pause', 'cancel']) $(id).onclick = () => perform('cancel');
for (const id of ['install', 'remove']) $(id).onclick = async () => {
  if (id === 'remove' && !removing) {
    removing = true; render(state);
    setTimeout(() => { removing = false; render(state); }, 4000);
    return;
  }
  busy = true; removing = false; reset(); render(state);
  await perform(id, $('model').value);
  busy = false; await refresh();
};
function append(kind, value) {
  const p = document.createElement('p');
  p.className = kind; p.textContent = value;
  $('transcript').append(p);
  while ($('transcript').childElementCount > 13) $('hint').nextElementSibling.remove();
  p.scrollIntoView({block:'nearest'});
  return p;
}
// A resumed download or a resized panel can take a row from the
// transcript. Keep the end in view unless the player scrolled back.
if (typeof ResizeObserver !== 'undefined') {
  const log = $('transcript');
  let height = 0;
  new ResizeObserver(() => {
    const old = height;
    height = log.clientHeight;
    if (line && old > height && log.scrollHeight - log.scrollTop <= old + 16)
      line.scrollIntoView({block:'nearest'});
  }).observe(log);
}
window.pc.onWords(words => {
  if (!speaking || !line) return;
  line.textContent = words;
  line.scrollIntoView({block:'nearest'});
});
$('input').oninput = event => {
  // Only the model choice crosses the bridge while the player types.
  // Opening the panel and using a shortcut never start the engine.
  if (!event.isTrusted || busy || speaking || !state || $('chat').hidden || $('input').disabled) return;
  if (!$('input').value.trim()) { draft = false; return; }
  if (draft) return;
  // Keep a model-free draft local through a change in availability.
  draft = modelReady ? 'model' : 'basic';
  if (modelReady) void call('prepare', $('model').value).catch(() => {});
};
$('chat').onsubmit = async e => {
  e.preventDefault();
  if ($('chat').hidden || $('input').disabled) return;
  return ask($('input').value.trim());
};
async function ask(value,button) {
  if (!value || speaking || busy || !state || state.ai.task) return;
  const basic = !button && (draft === 'basic' || !modelReady);
  if ((button || basic) && (button?.disabled || $('questions').hidden || !state.scene.actor || state.scene.paused)) return;
  if (!actor && line?.dataset.resident) reset();
  speaking = true;
  if (!button) { $('input').value = ''; draft = false; }
  render(state);
  append('user', value);
  line = append('reply', button || basic ? text('확인 중…','Checking…') :
    text('생각 중입니다. 게임을 계속하셔도 됩니다.', 'Thinking. You can keep playing.'));
  const { revision } = state.scene;
  const request = { text:value, revision, directOnly:!!button || basic };
  if (basic) request.basic = true;
  const reply = await perform('chat', $('model').value, request);
  if (line) {
    if (reply?.limited) {
      line.dataset.note = '1';
      line.textContent = text('일정이나 만남을 물어보세요. 자유 대화에는 로컬 AI가 필요해요.',
        'Ask about plans or encounters. Open conversation needs a local model.');
    } else line.textContent = reply?.text || text('대화가 중단되었습니다.', 'Chat stopped.');
    if (reply?.actor) line.dataset.resident = '1';
  }
  speaking = false;
  // A completed turn already checked the live scene. Don't wait another
  // game frame for the keyboard, or let a mid-turn poll lock it again.
  if (line && (reply?.text || reply?.limited) && revision === state.scene.revision && reply.actor === actor) {
    updating = null;
    if (state.ai.task === 'check' || state.ai.task === 'chat') {
      state = { ...state, ai:{ ...state.ai, task:'' } };
    }
    render(state);
  } else await refresh();
  // A completed answer can be taller than the placeholder or last chunk.
  line?.scrollIntoView({block:'nearest'});
  if (button && !$('questions').hidden) button.focus();
  else if (!$('chat').hidden) $('input').focus();
}
refresh();
addEventListener('keydown', event => {
  if (!event.isComposing && (event.key === 'Escape' || event.key === 'F8')) window.close();
});
setInterval(() => { if (!document.hidden && !updating) refresh(); }, 1500);
