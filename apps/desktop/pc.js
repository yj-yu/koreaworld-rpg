'use strict';
const $ = id => document.getElementById(id);
const { call } = window.pc;
const gb = n => (n / 1e9).toFixed(2) + ' GB';
let ko, lang, state, actor, session, speaking = false, busy = false, removing = false, line, updating;
const text = (a, b) => ko ? a : b;
const set = (id, value) => { if ($(id).textContent !== value) $(id).textContent = value; };
const show = (id, visible) => { $(id).hidden = !visible; };
function label() {
  lang = ko ? 'ko' : 'en';
  document.documentElement.lang = lang;
  const copy = {
    title:['PC 설정', 'PC settings'], detail:['거리 디테일 자동 확장', 'Adaptive street detail'],
    explain:['성능에 여유가 있을 때 더 먼 건물의 세부 형태를 보여 줍니다. 느려지면 원래 거리로 돌아옵니다.',
      'Show fine building details farther away when performance allows. Restore normal distances if frames slow down.'],
    fpsLabel:['게임 프레임', 'Frame rate'], qualityLabel:['화질', 'Quality'], scaleLabel:['3D 해상도 비율', '3D render scale'],
    record:['게임 녹화 시작 및 종료', 'Start or stop recording'],
    videos:['게임 화면과 소리를 동영상 폴더의 KO-OP에 저장합니다. 보기 메뉴에서 폴더를 열 수 있습니다.',
      'Save game video and sound in Videos / KO-OP. Open the folder from the View menu.'],
    ai:['로컬 AI', 'Local AI'], pause:['일시 정지', 'Pause'], cancel:['중지', 'Stop'], reset:['대화 지우기', 'Clear chat'],
    send:['보내기', 'Send'], start:['내 PC에서 대화하기', 'Chat on this computer'],
    intro:['시민과 대화할 때 F8을 눌러 자유롭게 질문하세요. 혼자 있을 때는 여행 안내자와 대화할 수 있습니다.',
      'Press F8 while talking to a resident to ask a question in your own words. Otherwise, talk to a travel guide.'],
    sources:['설치하면 GitHub에서 llama.cpp를, Hugging Face에서 Qwen3를 받습니다. 노트북에는 1.7B를 권장합니다.',
      'This downloads llama.cpp from GitHub and Qwen3 from Hugging Face. Choose 1.7B for laptops.'],
    privacy:['대화는 이 창을 닫으면 지워지며 외부로 전송되지 않습니다. AI 답변은 틀릴 수 있고 게임 진행에 영향을 주지 않습니다.',
      'Chats stay on this PC and clear when you close this window. AI can make mistakes. Replies do not affect game progress.'],
  };
  for (const [id, pair] of Object.entries(copy)) set(id, text(...pair));
  $('input').placeholder = text('메시지를 입력하세요', 'Write a message');
  $('input').setAttribute('aria-label', $('input').placeholder);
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
  space:['저장 공간을 더 확보해 주세요.', 'Free up more disk space.'],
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
function reset() {
  $('transcript').replaceChildren($('hint'));
  line = null;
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
  const downloading = !!a.task && !speaking && a.task !== 'chat';
  const locked = busy || speaking || !!a.task;
  show('setup', !ready); show('talk', ready);
  show('install', !ready && a.supported && !locked);
  set('install', m.partial ? text('이어받기', 'Resume') : text('설치', 'Install'));
  show('remove', !locked && (m.installed || m.partial));
  set('remove', removing ? text('삭제 확인', 'Confirm') : text('삭제', 'Remove'));
  $('model').disabled = locked || !a.supported;
  show('pause', downloading);
  show('progress', downloading && a.total);
  $('progress').value = a.total ? Math.min(1, a.received / a.total) : 0;
  const error = a.selected === m.id && problems[a.problem];
  if (error) message(text(...error), true);
  else if (!a.supported) message(text('이 기기에서는 로컬 AI를 지원하지 않습니다.', 'Local AI is not available on this device.'));
  else if (downloading) message(a.received === a.total ? text('파일 확인 중', 'Checking files') :
    (a.task === 'runtime' ? 'llama.cpp' : 'Qwen3') + '   ' + Math.floor(100 * a.received / a.total) + '%');
  else if (!ready) message(m.partial ? gb(m.partial) + text(' 받음', ' downloaded') :
    text('필요 공간 ', 'Allow ') + gb((m.installed ? 0 : m.size) + (a.engine ? 0 : 120000000)));
  else message('');
  if (session !== s.session || speaking && (s.actor || '') !== actor) reset();
  session = s.session;
  if (!speaking && (s.actor || '') !== actor) {
    // If the player walked away while a response was streaming, leave
    // that reply visible until the next question. Never reuse it with
    // another character.
    if (s.actor || !line) reset();
    actor = s.actor || '';
  }
  if (!speaking) {
    set('who', s.name ? text(s.name, 'Resident (' + s.name + ')') : text('여행 안내자', 'Travel guide'));
    set('hint', s.name ? text('이 시민에게 궁금한 것을 물어보세요.', 'Ask this resident a question.') :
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
  removing = false; reset(); await perform('reset'); await refresh();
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
window.pc.onWords(words => {
  if (!speaking || !line) return;
  line.textContent = words;
  line.scrollIntoView({block:'nearest'});
});
$('chat').onsubmit = async e => {
  e.preventDefault();
  const value = $('input').value.trim();
  if (!value || speaking) return;
  if (!actor && line?.dataset.resident) reset();
  speaking = true;
  $('input').value = ''; render(state);
  append('user', value);
  line = append('reply', text('생각 중입니다. 게임을 계속하셔도 됩니다.', 'Thinking. You can keep playing.'));
  const { revision } = state.scene;
  const reply = await perform('chat', $('model').value, {text:value, revision});
  if (line) {
    line.textContent = reply?.text || text('대화가 중단되었습니다.', 'Chat stopped.');
    if (reply?.actor) line.dataset.resident = '1';
  }
  speaking = false;
  // A completed turn already checked the live scene. Don't wait another
  // game frame for the keyboard, or let a mid-turn poll lock it again.
  if (line && reply?.text && revision === state.scene.revision && reply.actor === actor) {
    updating = null;
    if (state.ai.task === 'check' || state.ai.task === 'chat') {
      state = { ...state, ai:{ ...state.ai, task:'' } };
    }
    render(state);
  } else await refresh();
  $('input').focus();
};
refresh();
addEventListener('keydown', event => {
  if (!event.isComposing && (event.key === 'Escape' || event.key === 'F8')) window.close();
});
setInterval(() => { if (!document.hidden && !updating) refresh(); }, 1500);
