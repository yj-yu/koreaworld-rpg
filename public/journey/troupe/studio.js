import { button, element, select } from '../directory-controls.js';
import { acts, practice, script, readScript, same } from './rehearsal.js';
import { adjust, drag, hitTest, labels, limits } from './rig.js';
import { paint } from './screen.js';

const handles = {
  x: 'body', y: 'body', neck: 'nose', lean: 'head', wing: 'elbow',
  tip: 'wrist', tail: 'tail', step: 'near',
};

export function studio(parent, t, signal, onFinish) {
  const box = element('section', parent, null, 'st-rehearsal');
  const pick = select(box, acts.map((act, i) => [i, (i + 1) + ' / ' + t(...act.title)]));
  pick.setAttribute('aria-label', t('연습 장면', 'Rehearsal scene'));
  const prompt = element('p', box);
  const screen = element('canvas', box);
  screen.width = 1600;
  screen.height = 900;
  screen.setAttribute('role', 'img');
  const status = element('output', box);
  status.setAttribute('aria-live', 'polite');
  const tools = element('div', box, null, 'st-tools');
  const undo = button(tools, t('한 수 뒤로', 'Undo move'), () => moved(game.undo()));
  const redo = button(tools, t('한 수 앞으로', 'Redo move'), () => moved(game.redo()));
  const cue = button(tools, t('무대 감독 힌트', 'Director hint'), () => {
    stop();
    const tip = game.cue();
    if (!tip) return;
    update();
    note.textContent = t(...labels[tip.key]) + ' → ' + tip.value;
    sliders.get(tip.key).control.focus();
  });
  const next = button(tools, t('다음 연습', 'Next scene'), () => open((game.act.index + 1) % acts.length));
  const note = element('p', box, null, 'st-note');
  note.setAttribute('role', 'status');
  const deck = element('div', box, null, 'st-deck');
  const effects = element('div', box, null, 'st-tools');
  button(effects, t('처음 자세로', 'Start again'), () => open(game.act.index));
  const play = button(effects, '', () => playing ? stop() : perform(game));
  const guides = button(effects, t('목표 그림자', 'Target shadow'), () => {
    visible = !visible;
    guides.setAttribute('aria-pressed', String(visible));
    stop();
  });
  guides.setAttribute('aria-pressed', 'true');
  const details = element('details', box);
  element('summary', details, t('조작과 판정', 'Controls and judging'));
  element('p', details, t('금빛 점을 청록색 원으로 끌어 보세요. 슬라이더 옆 버튼으로 한 칸씩 움직일 수도 있습니다. 등불 위치와 깊이는 슬라이더로 맞춥니다.',
    'Drag gold dots onto teal rings or use the buttons beside each slider. Adjust the lamp and depth with the sliders.'));
  element('p', details, t('여덟 기준점이 모두 목표에서 여섯 단위 안에 들어오면 성공입니다. 제한 수 안에 도움 없이 마치면 별 셋, 넘기면 둘, 힌트를 쓰면 하나입니다. 한 번에 128수까지 연습합니다.',
    'Bring all eight landmarks within six units of their marks. Earn three stars within budget, two over budget, or one with hints. Rehearse up to 128 moves.'));
  const swap = element('details', box, null, 'st-replay');
  element('summary', swap, t('그림자 동작 나누기', 'Share shadow movements'));
  const code = element('textarea', swap);
  code.readOnly = true;
  code.setAttribute('aria-label', t('나의 동작 기록', 'My movements'));
  const incoming = element('textarea', swap);
  incoming.maxLength = 2704;
  incoming.setAttribute('aria-label', t('관람할 동작 기록', 'Guest movements'));
  const feedback = element('output', swap);
  button(swap, t('초대 공연 보기', 'Watch guest performance'), () => {
    const recording = readScript(incoming.value.trim());
    if (!recording) {
      feedback.textContent = t('동작 기록을 확인하세요.', 'Check the movement code.');
      return;
    }
    feedback.textContent = t(...recording.act.title);
    perform(recording);
    screen.scrollIntoView({ block: 'nearest' });
  });
  const sliders = new Map();
  let game, pointer, preview, frame, playing = false, visible = true;
  function draw(pose = game.pose, act = game.act, guide = visible) {
    const dots = guide ? [...new Set(act.enabled.map(key => handles[key]).filter(Boolean))] : [];
    paint(screen, { ...act, pose, desired: guide ? act.desired : null, handles: dots });
  }
  function stop() {
    cancelAnimationFrame(frame);
    playing = false;
    play.disabled = !game.canUndo;
    play.textContent = t('동작 재생', 'Replay');
    draw();
  }
  function perform(recording) {
    stop();
    playing = true;
    play.disabled = false;
    play.textContent = t('재생 멈추기', 'Stop replay');
    const start = performance.now();
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const duration = recording.score.moves;
    function tick(now) {
      if (signal.aborted || !box.isConnected || box.hidden) return;
      const step = (now - start) / 480;
      draw(recording.sample(reduced ? Math.floor(step) : step), recording.act, false);
      if (step < duration + 2) frame = requestAnimationFrame(tick);
      else stop();
    }
    frame = requestAnimationFrame(tick);
  }
  function open(index) {
    game = practice(acts[index]);
    pick.value = String(index);
    prompt.textContent = t(...game.act.model.name) + ' / ' + t(...game.act.note);
    screen.setAttribute('aria-label', t(...game.act.title) + ' / ' + t(...game.act.note));
    pointer = preview = null;
    note.textContent = '';
    sliders.clear();
    deck.replaceChildren();
    for (const key of game.act.enabled) {
      const [low, high] = limits[key];
      const strip = element('div', deck, null, 'st-strip');
      const label = t(...labels[key]);
      const title = element('strong', strip);
      const minus = button(strip, '−', () => moved(game.move(key, game.pose[key] - 1)));
      minus.setAttribute('aria-label', label + ' −');
      const control = element('input', strip);
      control.type = 'range';
      control.min = low;
      control.max = high;
      control.setAttribute('aria-label', label);
      control.oninput = () => {
        if (playing) stop();
        title.textContent = label + '  ' + control.value;
        draw(adjust(game.pose, key, control.valueAsNumber));
      };
      control.onchange = () => moved(game.move(key, control.valueAsNumber));
      const plus = button(strip, '+', () => moved(game.move(key, game.pose[key] + 1)));
      plus.setAttribute('aria-label', label + ' +');
      sliders.set(key, { title, minus, control, plus });
    }
    update();
  }
  function moved(success) {
    note.textContent = '';
    update();
    if (success && game.score.aligned) onFinish(game.act, game.score, script(game));
  }
  function update() {
    stop();
    const stats = game.score;
    const pose = game.pose;
    undo.disabled = !game.canUndo;
    redo.disabled = !game.canRedo;
    cue.disabled = stats.aligned || stats.moves >= 128;
    next.disabled = !stats.aligned;
    play.disabled = stats.moves === 0 && !playing;
    code.value = script(game);
    status.textContent = (stats.aligned ? '★'.repeat(stats.stars) + ' ' : '') +
      t('일치도 ', 'Match ') + stats.score + '% / ' + t('최대 오차 ', 'Max error ') + Math.ceil(stats.worst) +
      t(' / 동작 ', ' / Moves ') + stats.moves + ' / ' + stats.budget;
    if (stats.clipped) note.textContent = t('무대 안으로 그림자를 옮기세요.', 'Move the shadow onto the screen.');
    if (stats.moves >= 128 && !stats.aligned) note.textContent = t('동작을 무르거나 다시 시작하세요.', 'Undo a move or start again.');
    for (const [key, { title, control, minus, plus }] of sliders) {
      const [lo, hi] = limits[key];
      title.textContent = t(...labels[key]) + '  ' + pose[key];
      control.value = pose[key];
      control.disabled = stats.moves >= 128;
      minus.disabled = control.disabled || pose[key] === lo;
      plus.disabled = control.disabled || pose[key] === hi;
    }
  }
  function point(event) {
    const rect = screen.getBoundingClientRect();
    return { x: (event.clientX - rect.left) * 800 / rect.width, y: (event.clientY - rect.top) * 450 / rect.height };
  }
  screen.onpointerdown = event => {
    if (!event.isPrimary || event.button || playing || !visible) return;
    const hit = hitTest(game.pose, game.act.model, point(event), 36);
    if (!hit) return;
    pointer = { id: event.pointerId, key: hit.key, pose: game.pose };
    screen.setPointerCapture(event.pointerId);
  };
  screen.onpointermove = event => {
    if (pointer?.id !== event.pointerId) return;
    preview = drag(pointer.pose, game.act.model, game.act.enabled, pointer.key, point(event));
    draw(preview);
  };
  screen.onpointerup = event => {
    if (pointer?.id !== event.pointerId) return;
    const pose = preview;
    pointer = preview = null;
    moved(pose && !same(game.pose, pose) && game.place(pose));
  };
  screen.onlostpointercapture = event => {
    if (pointer?.id !== event.pointerId) return;
    pointer = preview = null;
    draw();
  };
  pick.onchange = () => open(Number(pick.value));
  signal.addEventListener('abort', () => cancelAnimationFrame(frame), { once: true });
  open(0);
  return { box, open, stop };
}
