import { exhibits } from './exhibits.js';
import { element, button, select } from '../../directory-controls.js';
import { fragments, mark, oriented, fits, inspect, propose } from './joins.js';
import { collection, match, resume, session } from './rim.js';
import { drawPlate, socketAt } from './porcelain.js';
import { count } from './sites.js';

function describe(t, puzzle, value) {
  if (!value) return t('비어 있음', 'Vacant');
  const { shard, left, right } = oriented(puzzle, value);
  return shard.label + (value < 0 ? t(' 뒤집음 ', ' reversed ') : ' ') +
    mark(left) + ' → ' + mark(right);
}

function trace(parent, t, change) {
  const panel = element('details', parent);
  const heading = element('summary', panel);
  const list = element('div', panel, null, 'kc-scan-results');
  let game;
  function draw() {
    if (!panel.open || !game) return;
    list.replaceChildren();
    const all = resume(game.fullCode);
    const steps = all.log;
    button(list, t('처음 상태', 'Initial layout'), () => change(0));
    for (const [i, step] of steps.entries()) {
      all.seek(i + 1);
      const label = (i + 1) + '. ' + (step.socket + 1) + ' / ' + describe(t, game.puzzle, step.value);
      const key = button(list, label, () => change(i + 1));
      key.disabled = game.status.moves === i + 1;
      element('small', key, t('연결 ', 'Joins ') + all.status.matches + ' / ' + game.puzzle.size +
        (step.assist ? t(' / 도움 사용', ' / Assisted') : ''));
    }
  }
  panel.ontoggle = draw;
  return current => {
    game = current;
    heading.textContent = t('복원 순서 다시 보기 ', 'Review restoration sequence ') + game.status.moves;
    draw();
  };
}

function exchange(parent, t, accept) {
  const box = element('details', parent, null, 'kc-shipping kc-rim-share');
  element('summary', box, t('테두리 복원 기록 교환', 'Exchange rim records'));
  const exportCode = element('textarea', box);
  exportCode.readOnly = true;
  exportCode.setAttribute('aria-label', t('내 복원 순서', 'My restoration sequence'));
  const input = element('textarea', box);
  input.maxLength = 318;
  input.setAttribute('aria-label', t('받은 복원 순서', 'Incoming restoration sequence'));
  const notice = element('output', box);
  button(box, t('복원 순서 열기', 'Load restoration sequence'), () => {
    const next = resume(input.value.trim());
    if (!next || !accept(next)) {
      notice.textContent = t('지금 복원 중인 구역과 층이 일치하는 기록을 입력하세요.',
        'Enter a sequence for this area and layer.');
      return;
    }
    notice.textContent = t('복원 순서를 불러왔습니다.', 'Loaded the restoration sequence.');
    input.value = '';
  });
  return current => { exportCode.value = current.code; };
}

export function bench(parent, t, storage) {
  const shelf = collection(storage);
  const panel = element('details', parent, null, 'kc-rim');
  const refresh = exhibits(parent, t, shelf);
  const heading = element('summary', panel);
  element('p', panel, t('한 층의 파편을 모두 찾으면 테두리를 복원할 수 있습니다. 꼭대기의 1번을 기준으로 시계 방향으로 이으세요.',
    'Find every fragment in one layer to reconstruct the rim. Start at the fixed top piece and work clockwise.'));
  const body = element('div', panel);
  const layers = select(body, [[0, '1']]);
  layers.setAttribute('aria-label', t('복원할 출토품', 'Find to reconstruct'));
  const guide = element('details', body);
  element('summary', guide, t('표식 읽는 법과 평가', 'Reading marks and earning stars'));
  element('p', guide, t('화살표 앞은 왼쪽, 뒤는 오른쪽입니다. 표식 두 개는 안에서 바깥 순입니다. 이웃의 맞닿은 표식이 모두 같아야 합니다.',
    'Read each pair from centre to rim. The arrow separates the left edge from the right. Both marks on touching edges must match.'));
  element('p', guide, t('뒤집으면 좌우와 안팎이 바뀝니다. 이미 놓은 조각을 고르면 두 자리의 조각을 맞바꿉니다.',
    'Flipping exchanges left and right and reverses both pairs. Selecting a placed piece swaps it with the current one.'));
  element('p', guide, t('완성하면 별 하나, 도움 없이 완성하면 둘, 도움 없이 빈자리 수만큼만 움직이면 셋입니다. 기록 하나는 100수까지 담습니다.',
    'Finish for one star, solve unassisted for two, and fill every gap in one move each without help for three. A record holds 100 moves.'));
  const record = element('small', body);
  const canvas = element('canvas', body);
  canvas.width = canvas.height = 720;
  const summary = element('output', body);
  const sockets = element('div', body, null, 'kc-tools kc-rim-sockets');
  const target = element('strong', body);
  const cand = element('div', body, null, 'kc-rim-choices');
  const tools = element('div', body, null, 'kc-tools kc-rim-tools');
  const flip = button(tools, t('제자리 뒤집기', 'Flip in place'), () => place(-game.layout[selected]));
  const lift = button(tools, t('자리 비우기', 'Lift shard'), () => place(0));
  const hints = button(tools, t('도움으로 한 수 놓기', 'Place one assisted move'), () => {
    if (game.hint()) afterMove();
  });
  const actions = element('div', body, null, 'kc-tools kc-rim-history');
  const undo = button(actions, t('복원 무르기', 'Undo placement'), () => { if (game.undo()) sync(); });
  const redo = button(actions, t('복원 되살리기', 'Redo placement'), () => { if (game.redo()) sync(); });
  button(actions, t('테두리 다시 맞추기', 'Restart rim'), () => open(session(game.puzzle)));
  const best = button(actions, t('최고 복원 기록', 'Best restoration'), () => open(shelf.recall(game.puzzle)));
  const logs = trace(body, t, index => { if (game.seek(index)) sync(); });
  const share = exchange(body, t, incoming => {
    if (!match(game.puzzle, incoming.puzzle)) return false;
    open(incoming);
    return true;
  });
  let game, selected, state, unlocked;
  function selectSocket(index) {
    if (!index || game.status.complete) return;
    selected = index;
    draw();
  }
  canvas.onclick = event => {
    const rect = canvas.getBoundingClientRect();
    selectSocket(socketAt(game.puzzle, (event.clientX - rect.left) * 360 / rect.width - 180,
      (event.clientY - rect.top) * 360 / rect.height - 180));
  };
  function afterMove() {
    const next = game.layout.indexOf(0);
    if (next > 0) selected = next;
    sync();
  }
  function place(value) {
    if (game.act(selected, value)) afterMove();
  }
  function sync() {
    shelf.save(game);
    if (game.status.complete) refresh();
    updateTitle();
    draw();
  }
  function open(next) {
    if (!next) return;
    game = next;
    selected = Math.max(1, game.layout.indexOf(0));
    sync();
  }
  function choices(layout) {
    cand.replaceChildren();
    const legal = fits(game.puzzle, layout, selected);
    for (const shard of game.puzzle.shards.slice(1)) {
      const origin = layout.findIndex(n => Math.abs(n) === shard.id + 1);
      const card = element('div', cand, null, 'kc-hammer');
      element('small', card, shard.label + (origin < 0 ? t(' / 대기', ' / Tray') : t(' / 자리 ', ' / Socket ') + (origin + 1)));
      for (const n of [shard.id + 1, -shard.id - 1]) {
        const key = button(card, describe(t, game.puzzle, n), () => place(n));
        key.disabled = layout[selected] === n || game.status.moves >= 100;
        const next = propose(game.puzzle, layout, selected, n);
        const test = inspect(game.puzzle, next);
        element('small', key, t('연결 ', 'Joins ') + test.matches +
          (legal.includes(n) ? t(' / 양쪽 조건 충족', ' / Fits exposed edges') : ''));
      }
    }
  }
  function draw() {
    const { puzzle, layout, status } = game;
    const { complete, matches, stars, assists, moves } = status;
    drawPlate(canvas, puzzle, layout, selected, !complete);
    canvas.setAttribute('aria-label', t(...puzzle.name) + ' / ' + layout.map(n => describe(t, puzzle, n)).join(' / '));
    summary.textContent = (complete ? '★'.repeat(stars) + '☆'.repeat(3 - stars) + ' ' : '') +
      t('연결 ', 'Joins ') + matches + ' / ' + puzzle.size + t(' / 움직임 ', ' / Moves ') + moves +
      t(' / 도움 ', ' / Help ') + assists;
    sockets.hidden = target.hidden = cand.hidden = tools.hidden = complete;
    undo.disabled = !game.canUndo;
    redo.disabled = !game.canRedo;
    flip.disabled = lift.disabled = !layout[selected] || moves >= 100;
    hints.disabled = moves >= 100;
    const prior = shelf.recall(puzzle);
    best.disabled = !prior;
    record.textContent = (prior ? '★'.repeat(prior.status.stars) + t(' / 최고 기록 수 ', ' / Best record moves ') +
      prior.status.moves : '') + (shelf.saved ? '' : t(' / 기록 코드를 보관하세요.', ' / Keep your code.'));
    sockets.replaceChildren();
    if (!complete) {
      for (let i = 1; i < layout.length; i++) {
        const key = button(sockets, String(i + 1), () => selectSocket(i));
        key.setAttribute('aria-pressed', String(selected === i));
        key.setAttribute('aria-label', (i + 1) + ' / ' + describe(t, puzzle, layout[i]));
      }
      const before = status.parts[selected - 1];
      const after = status.parts[(selected + 1) % puzzle.size];
      target.textContent = (selected + 1) + ' / ' + (before ? mark(before.right) : '?') +
        ' → ' + (after ? mark(after.left) : '?');
      choices(layout);
    }
    logs(game);
    share(game);
  }
  function updateTitle() {
    heading.textContent = t('출토품 테두리 복원 ', 'Reconstruct rims ') + unlocked.length + ' / ' + state.layers.length +
      t(' / 정규 완성 ', ' / Main collection ') + shelf.size;
  }
  function load() {
    if (!panel.open || !unlocked.length) return;
    const puzzle = fragments(state.place, Number(layers.value));
    if (!game || !match(puzzle, game.puzzle)) open(shelf.current(puzzle));
  }
  layers.onchange = load;
  panel.ontoggle = load;
  return next => {
    const old = layers.value;
    state = next;
    unlocked = state.place.layers.filter((layer, i) => layer.pieces === count(state.layers[i].recovered));
    body.hidden = !unlocked.length;
    layers.replaceChildren();
    for (const layer of unlocked) {
      const item = element('option', layers, (layer.depth + 1) + ' / ' + t(...state.place.ground.finds[layer.depth]));
      item.value = layer.depth;
    }
    if (unlocked.some(layer => String(layer.depth) === old)) layers.value = old;
    updateTitle();
    load();
  };
}
