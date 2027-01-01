import { button, element } from '../../directory-controls.js';
import { alphabet, arrows, choices, delivered, shift, walks } from './floor.js';
import { paint, hit } from './paint.js';

export function sandbox(parent, t) {
  const panel = element('div', parent, null, 'kc-depot-film kc-depot-test');
  panel.hidden = true;
  element('strong', panel, t('내 창고 시험 운전', 'Test your warehouse'));
  const code = element('textarea', panel);
  code.readOnly = true;
  code.setAttribute('aria-label', t('나눌 창고 설계도', 'Warehouse challenge to share'));
  element('small', panel, t('설계도에는 해답이 없습니다. 받은 사람은 설계대에서 불러올 수 있습니다.',
    'The code omits the solution. Recipients can load it at the drafting table.'));
  const status = element('output', panel);
  const canvas = element('canvas', panel);
  canvas.setAttribute('aria-label', t('시험 운전 지도', 'Test route map'));
  canvas.tabIndex = 0;
  const pad = element('div', panel, null, 'kc-tools kc-depot-pad');
  let active, run, selected, options;
  const keys = arrows.map((symbol, direction) => button(pad, symbol, () => advance(alphabet[direction])));
  const commands = element('div', panel, null, 'kc-tools');
  const undo = button(commands, t('한 수 무르기', 'Undo move'), () => { run.undo(); refresh(); });
  const redo = button(commands, t('다시 두기', 'Redo move'), () => { run.redo(); refresh(); });
  button(commands, t('다시 시험', 'Try again'), () => launch(active));
  const list = element('div', panel, null, 'kc-tools');
  const reveal = element('details', panel);
  element('summary', reveal, t('시작점부터 최소 경로 보기', 'Show a minimum route from the start'));
  const steps = element('div', reveal, null, 'kc-depot-solution');
  const play = button(reveal, t('시작점부터 다음 밀기까지', 'From start to next push'), forward);
  const cancel = button(reveal, t('풀이 시연 종료', 'End demonstration'), () => {
    demo = 0;
    reveal.open = false;
    refresh();
  });
  let demo = 0, segments;
  function forward() {
    if (demo >= segments.length) demo = 0;
    demo++;
    const state = shift(active.board, segments.slice(0, demo).join('')).state;
    paint(canvas, active.board, state);
    status.textContent = t('풀이 시연 ', 'Demonstration ') + demo + ' / ' + segments.length;
    [...steps.children].forEach((item, i) => item.classList.toggle('kc-current', i === demo - 1));
    play.textContent = demo === segments.length ? t('시연 다시 보기', 'Replay demonstration') :
      t('다음 밀기', 'Next push');
    lock(true);
    cancel.hidden = false;
  }
  reveal.ontoggle = () => {
    if (!reveal.open && demo) { demo = 0; refresh(); }
  };
  function lock(disabled) {
    for (const key of keys) key.disabled = disabled;
    list.hidden = disabled;
    undo.disabled = !!demo || !run.canUndo;
    redo.disabled = !!demo || !run.canRedo;
  }
  function advance(path) {
    if (!demo && run.apply(path)) refresh();
  }
  function draw() {
    const targets = new Map();
    for (const option of options) {
      if (option.box === selected) targets.set(option.state.boxes[selected], arrows[option.direction]);
    }
    paint(canvas, active.board, run.state, { selected, targets, reachable: walks(active.board, run.state) });
  }
  function refresh() {
    const state = run.state;
    const done = delivered(active.board, state);
    selected = -1;
    cancel.hidden = true;
    play.textContent = t('시연 시작', 'Start demonstration');
    for (const item of steps.children) item.classList.remove('kc-current');
    options = choices(active.board, state);
    list.replaceChildren();
    for (const option of options) {
      button(list, 'ABC'[option.box] + ' ' + arrows[option.direction], () => advance(option.path));
    }
    status.textContent = t('밀기 ', 'Pushes ') + state.pushes + t(' / 최소 ', ' / Par ') + active.par +
      t(' / 걸음 ', ' / Steps ') + state.moves + (done ? state.pushes === active.par ? ' ★' : ' ✓' : '');
    lock(done);
    draw();
  }
  canvas.onclick = event => {
    if (demo || delivered(active.board, run.state)) return;
    const cell = hit(canvas, active.board, event);
    const box = run.state.boxes.indexOf(cell);
    if (box >= 0) {
      selected = selected === box ? -1 : box;
      draw();
      return;
    }
    const option = options.find(row => row.box === selected && row.state.boxes[selected] === cell);
    if (option) advance(option.path);
    else if (run.walk(cell)) refresh();
  };
  canvas.onkeydown = event => {
    const i = ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft'].indexOf(event.key);
    if (i < 0 || event.altKey || event.metaKey || event.ctrlKey) return;
    event.stopPropagation();
    event.preventDefault();
    if (!event.repeat) advance(alphabet[i]);
  };
  function launch(challenge) {
    demo = 0;
    panel.hidden = !challenge;
    code.value = challenge?.code ?? '';
    reveal.open = false;
    if (!challenge) return;
    active = challenge;
    run = shift(active.board);
    segments = [];
    steps.replaceChildren();
    let part = '';
    const trace = shift(active.board);
    for (const letter of active.path) {
      const prior = trace.state.pushes;
      part += letter;
      trace.apply(letter);
      if (trace.state.pushes === prior) continue;
      segments.push(part);
      const row = element('span', steps);
      const symbols = [...part].map(ch => arrows[alphabet.indexOf(ch)]);
      row.textContent = symbols.slice(0, -1).join('');
      element('strong', row, symbols.at(-1));
      part = '';
    }
    refresh();
  }
  return launch;
}
