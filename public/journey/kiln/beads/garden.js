import { button, element, select } from '../../directory-controls.js';
import { notice } from '../journal/archive.js';
import { styles } from '../marbling/clay.js';
import { heights } from '../blueprint.js';
import { vessel } from '../vessel.js';
import { limit, arrows, x, y } from './course.js';
import { routes } from './record.js';
import { imprint } from './glaze.js';
import { tray, square } from './tray.js';

export function garden(root, t, storage, model, apply) {
  const books = new WeakMap();
  let log, game, entry, play, session, paint, result, tip, source;
  let frameId, current, showEditor, playing = false;
  const header = element('strong', root);
  element('p', root, t('판을 기울이면 구슬은 난간까지 굴러갑니다. 번호가 있는 홈에 정확히 멈추면 난간이 바뀝니다. 마지막은 집으로 돌아오세요.',
    'Tilt to roll all the way to a rail. Stop exactly on the numbered well to change the rails. Finally return home.'));
  const canvas = element('canvas', root);
  canvas.tabIndex = 0;
  canvas.setAttribute('role', 'img');
  const status = element('output', root);
  const controls = element('div', root, null, 'kc-tools kc-tilt');
  const directions = [t('위로', 'Up'), t('오른쪽으로', 'Right'), t('아래로', 'Down'), t('왼쪽으로', 'Left')];
  const keys = arrows.map((arrow, i) => {
    const key = button(controls, arrow, () => move(i));
    key.setAttribute('aria-label', directions[i]);
    return key;
  });
  const helper = button(controls, t('길 안내', 'Guide'), () => {
    tip = game.hint(entry.moves);
    if (!tip) return;
    if (tip.undo) message.textContent = t('먼저 무를 횟수 ', 'Undo first ') + tip.undo;
    else message.textContent = t('추천 방향 ', 'Suggested direction ') + arrows[tip.direction] +
      t(' / 남은 수 ', ' / Remaining ') + tip.left;
    highlight();
  });
  const message = element('output', root);
  const edits = element('div', root, null, 'kc-tools kc-bead-edits');
  const undo = button(edits, t('무르기', 'Undo'), () => move('undo'));
  const redo = button(edits, t('다시 진행', 'Redo'), () => move('redo'));
  const reset = button(edits, t('처음부터', 'Restart'), () => move('again'));
  const replay = button(edits, t('최단 기록 보기', 'Watch best'), () => {
    if (playing) return stop();
    if (!entry.best) return;
    // The final tilt can still have a frame queued when replay starts.
    // Cancel it before it can interpret the new playback as its own.
    cancel();
    const history = game.trace(entry.best).frames;
    playing = true;
    replay.textContent = t('재생 중지', 'Stop replay');
    render();
    animate(history, 1);
  });
  const save = element('small', root);
  const prize = element('div', root, null, 'kc-bead-prize');
  const stamp = element('p', prize);
  const preview = element('canvas', prize);
  preview.setAttribute('role', 'img');
  preview.setAttribute('aria-label', t('구슬 길을 새긴 그릇', 'Vessel with the bead trail'));
  const transfer = button(prize, t('구슬 길을 도안에 새기기', 'Apply bead trail to design'), () => {
    if (result && !playing) apply({ ...model(), bands: result.bands });
  });
  const other = element('div', root, null, 'kc-other-trays');
  const choose = select(other, [['', t('최근 구슬 정원', 'Recent bead gardens')]]);
  element('small', other, t('이 장소에서 최근에 굴린 판 12개를 기억합니다.', 'Keep the last 12 trays played at this venue.'));
  choose.onchange = () => {
    const index = Number(choose.value);
    if (index === -2) return;
    const next = index < 0 ? source : log.list[index];
    if (next) visit(next.mode, next.state);
  };
  const dual = element('details', root, null, 'kc-duet');
  element('summary', dual, t('두 판 한 손 / 쌍구슬', 'Twin beads / Two trays, one hand'));
  const stage = element('div', dual, null, 'kc-duet-stage');
  let showPair;
  dual.ontoggle = async () => {
    if (!dual.open) return;
    if (playing) stop();
    try {
      const { stand } = await import('./stand.js');
      if (!dual.open || !dual.isConnected) return;
      if (!showPair) {
        stage.replaceChildren();
        showPair = stand(stage, t, storage, model, apply);
      }
      showPair(current, game);
    } catch {
      showPair = null;
      stage.textContent = t('접었다 다시 열어 주세요.', 'Close and reopen to retry.');
    }
  };
  const planner = element('details', root, null, 'kc-plan');
  element('summary', planner, t('코스 설계와 교환', 'Design and share courses'));
  const desk = element('div', planner, null, 'kc-plan-desk');
  let ticket = 0;
  planner.ontoggle = async () => {
    const id = ++ticket;
    if (!planner.open) return;
    if (playing) stop();
    try {
      if (!showEditor) {
        desk.textContent = t('설계판을 여는 중', 'Opening course editor');
        const { editor } = await import('./editor.js');
        if (!desk.isConnected || !planner.open || ticket !== id) return;
        desk.replaceChildren();
        showEditor = editor(desk, t, storage, () => game, round => {
          planner.open = false;
          begin(round);
          canvas.focus();
          canvas.scrollIntoView({ block: 'center' });
        });
      }
      showEditor(current);
    } catch {
      showEditor = null;
      desk.textContent = t('접었다 다시 열어 주세요.', 'Close and reopen to retry.');
    }
  };
  canvas.onkeydown = event => {
    const dir = ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft'].indexOf(event.key);
    if (dir < 0) return;
    event.preventDefault();
    if (!event.repeat && !keys[dir].disabled) move(dir);
  };
  function highlight() {
    keys.forEach((key, i) => key.classList.toggle('kc-guided', !!tip && !tip.undo && tip.direction === i));
    undo.classList.toggle('kc-guided', !!tip?.undo);
  }
  function render() {
    const { moves, best, redo: later } = entry;
    const state = game.trace(moves);
    const stage = game.legs[state.phase];
    const goal = stage ? square(stage.target) : '✓';
    const count = Math.min(game.legs.length, state.phase + 1);
    header.textContent = (entry.id ? t('교환 코스', 'Shared course') : t(...styles[entry.mode]) + ' / ' + (entry.state === 0 ?
      t('견본', 'Sample') : '#' + entry.state)) + ' / ' + count + '/' + game.legs.length;
    status.textContent = square(state.cell) + ' → ' + goal + t(' / 이동 ', ' / Moves ') +
      moves.length + '/' + limit + t(' / 최단 ', ' / Par ') + game.par +
      (best ? t(' / 내 기록 ', ' / Best ') + best.length : '');
    canvas.setAttribute('aria-label', status.textContent + ' / ' +
      (stage ? stage.stops[state.cell].map((end, i) => arrows[i] + square(end)).join(' ') : '✓'));
    keys.forEach((key, dir) => {
      const end = stage?.stops[state.cell];
      key.disabled = playing || state.done || moves.length === limit || end[dir] === state.cell;
      key.setAttribute('aria-label', directions[dir] + (end ? ' / ' + square(end[dir]) : ''));
    });
    helper.disabled = playing || state.done;
    undo.disabled = playing || !moves.length;
    redo.disabled = playing || !later.length;
    reset.disabled = playing || !moves.length && !later.length;
    replay.disabled = !best;
    choose.disabled = playing;
    tip = null;
    highlight();
    message.textContent = state.done ? t('귀환 성공', 'Home again') :
      game.hint(moves).undo ? t('이 길은 막혔습니다. 길 안내로 돌아갈 곳을 찾으세요.',
        'No finish from here. Use Guide to find where to turn back.') : '';
    notice(save, t, session.status);
    choose.replaceChildren();
    element('option', choose, t('현재 색흙으로 만든 판', 'Tray from current clay')).value = '-1';
    log.list.forEach((item, i) => {
      const label = t(...styles[item.mode]) + ' #' + item.state + (item.best ? ' ✓ ' + item.best.length : '');
      const option = element('option', choose, label);
      option.value = i;
      if (entry === item) option.selected = true;
    });
    if (entry.id) {
      const guest = element('option', choose, t('교환 코스', 'Shared course'));
      guest.value = '-2';
      guest.selected = true;
    }
    other.hidden = !log.list.length && !entry.id;
    paint(state.frames);
    prize.hidden = !state.done;
    transfer.disabled = playing;
    replay.setAttribute('aria-pressed', String(playing));
    if (prize.hidden) return;
    result = imprint(game, moves);
    const draft = model();
    vessel(preview, { form: { height: heights[draft.size] }, motif: result }, draft.shape, [0, 0, 0], draft.paint, 0);
    stamp.textContent = t('구슬이 지난 칸 ', 'Tiles crossed ') + result.tiles + '/48' +
      t(' / 반복을 막는 이음표 ', ' / Seam marks to break repeats ') + result.seams;
  }
  function cancel() {
    cancelAnimationFrame(frameId);
    playing = false;
    replay.textContent = t('최단 기록 보기', 'Watch best');
  }
  function stop() {
    cancel();
    render();
  }
  function animate(frames, index) {
    const a = frames[index - 1].cell, b = frames[index].cell;
    const length = Math.abs(x(a) - x(b)) + Math.abs(y(a) - y(b));
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const duration = reduced ? 0 : 150 * Math.sqrt(length);
    const subset = frames.slice(0, index + 1);
    const clock = performance.now();
    function tick(time) {
      if (!root.isConnected || root.closest('details:not([open]), [hidden]')) return cancel();
      const elapsed = Math.max(0, time - clock);
      const progress = duration ? Math.min(1, elapsed / duration) : 1;
      paint(subset, progress);
      if (playing) {
        status.textContent = t('다시 보기 ', 'Replay ') + index + '/' + (frames.length - 1) +
          ' / ' + square(a) + ' → ' + square(b);
      }
      if (elapsed < duration + (playing ? 310 : 0)) frameId = requestAnimationFrame(tick);
      else if (playing && index < frames.length - 1) animate(frames, index + 1);
      else if (playing) stop();
    }
    tick(clock);
  }
  function move(id) {
    if (playing || !play(id)) return;
    cancel();
    render();
    if (Number.isInteger(id) || id === 'redo') {
      const frames = game.trace(entry.moves).frames;
      animate(frames, frames.length - 1);
    }
  }
  function visit(mode, offset) {
    begin(log.visit(mode, offset));
  }
  function begin(round) {
    cancel();
    planner.open = false;
    dual.open = false;
    session = round;
    ({ game, entry, play } = session);
    paint = tray(canvas, game);
    render();
  }
  return {
    close: cancel,
    open(book, mode, state) {
      current = book;
      if (!books.has(book)) books.set(book, routes(book, storage));
      log = books.get(book);
      source = { mode, state };
      visit(mode, state);
    },
  };
}
