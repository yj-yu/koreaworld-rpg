import { button, element, select } from '../directory-controls.js';
import { edges, dies, edgeLimit, through, paperAction, activeCells } from './paper.js';
import { paperHint } from './paper-search.js';
import { orders } from './paper-orders.js';
import { renderPaper } from './paper-light.js';

function nameOf(t, items, id) {
  return t(...items.find(([key]) => key === id)[1]);
}
function stopName(t, stop) {
  return stop === 0 ? t('끝까지', 'All layers') : stop + t('겹', ' layers');
}
function coord(plan, cell) {
  return String.fromCharCode(65 + cell % plan.width) + (Math.floor(cell / plan.width) + 1);
}
function describe(t, plan, action) {
  if (action.kind === 'open') return t('한 번 펼치기', 'Unfold once');
  if (action.kind === 'fold') return nameOf(t, edges, action.edge) + ' / ' + action.size + t('칸 접기', ' squares');
  return coord(plan, action.cell) + ' / ' + nameOf(t, dies, action.die) + ' / ' + stopName(t, action.depth);
}

export function printRoom(parent, t, shop, illuminate) {
  const root = element('section', parent, null, 'st-record st-paper');
  const banner = element('strong', root);
  const list = select(root, orders.map((order, i) => [i, (i + 1) + '. ' + t(...order.title)]));
  list.setAttribute('aria-label', t('한지 주문', 'Paper order'));
  const note = element('p', root);
  const progress = element('output', root, null, 'st-print-progress');
  const canvas = element('canvas', root);
  canvas.width = 800;
  canvas.height = 450;
  const instructions = element('small', root);
  instructions.textContent = t('왼쪽 칸을 선택하세요. 오른쪽 테두리가 청록색이면 도안과 맞고 붉으면 어긋납니다. 숫자는 겹 수입니다.',
    'Pick a square on the left. Teal outlines on the right match the order. Red indicates a mismatch. Numbers count layers.');
  const actions = element('div', root, null, 'st-tools');
  const goal = button(actions, '', () => { goalMode = !goalMode; render(); });
  const undo = button(actions, t('취소', 'Undo'), () => seek(desk.cursor - 1));
  const redo = button(actions, t('복원', 'Redo'), () => seek(desk.cursor + 1));
  button(actions, t('처음부터', 'Restart'), () => seek(0));
  const book = element('div', root, null, 'st-deck');
  const folding = element('div', book, null, 'st-record st-folding');
  element('strong', folding, t('가장자리 접기', 'Fold an edge'));
  const edge = select(folding, edges.map(([id, title]) => [id, t(...title)]));
  edge.setAttribute('aria-label', t('접는 방향', 'Fold direction'));
  const width = select(folding, [[1, '1']]);
  width.setAttribute('aria-label', t('접는 칸 수', 'Fold width'));
  const fold = button(folding, t('안으로 접기', 'Fold inward'), () => play(crease()));
  const unfold = button(folding, t('한 번 펼치기', 'Unfold once'), () => play({ kind: 'open' }));
  const cutting = element('div', book, null, 'st-record st-punch');
  element('strong', cutting, t('빛구멍 뚫기', 'Punch a window'));
  const position = select(cutting, [[0, 'A1']]);
  position.setAttribute('aria-label', t('타공 위치', 'Punch position'));
  const die = select(cutting, dies.map(([id, title]) => [id, t(...title)]));
  die.setAttribute('aria-label', t('타공 모양', 'Punch shape'));
  const depth = select(cutting, [[0, stopName(t, 0)]]);
  depth.setAttribute('aria-label', t('타공 깊이', 'Punch depth'));
  const punch = button(cutting, t('뚫기', 'Punch'), () => play(cut()));
  const layers = element('p', root);
  const help = element('div', root, null, 'st-tools st-print-help');
  const hint = button(help, t('다음 수 찾기', 'Find a move'), () => {
    const response = paperHint(desk.plan, desk.state, 380);
    tip = response.steps?.[0];
    if (tip) {
      if (tip.kind === 'fold') {
        edge.value = tip.edge;
        updateWidth(tip.size);
      }
      if (tip.kind === 'cut') {
        focus = tip.cell;
        die.value = tip.die;
        depth.value = String(tip.depth);
      }
      advice.textContent = describe(t, desk.plan, tip);
    } else if (response.type === 'limit') {
      advice.textContent = t('경우의 수가 많습니다. 이전 단계에서 다른 방향도 시도해 보세요.', 'Search limit reached. Try a different edge earlier.');
    } else if (response.type === 'spoiled') {
      advice.textContent = t('도안 밖을 뚫었습니다. 마지막 타공 전으로 돌아가세요.', 'A cut misses the pattern. Undo the last punch.');
    } else {
      advice.textContent = t('남은 횟수로는 부족합니다. 이전 접기를 취소하세요.', 'Not enough moves remain. Undo an earlier fold.');
    }
    render();
  });
  const use = button(help, t('추천 수 적용', 'Apply move'), () => { if (tip) play(tip); });
  const mount = button(help, t('조명판으로 걸기', 'Hang as screens'), () => illuminate(shop.best(desk.index)));
  const next = button(help, t('다음 주문', 'Next order'), () => choose(shop.open((desk.index + 1) % orders.length)));
  const advice = element('output', root);
  const history = element('details', root);
  element('summary', history, t('접기 기록과 공유', 'Folding record and sharing'));
  const steps = element('div', history, null, 'st-record');
  const out = element('textarea', history);
  out.setAttribute('aria-label', t('작업 기록', 'Work record'));
  out.readOnly = true;
  out.onfocus = () => out.select();
  const incoming = element('textarea', history);
  incoming.maxLength = 95;
  incoming.setAttribute('aria-label', t('받은 도안 기록', 'Incoming record'));
  button(history, t('해당 주문의 진행 교체', 'Replace progress on that order'), () => {
    const opened = shop.load(incoming.value.trim());
    if (!opened) {
      feedback.textContent = t('다시 재현할 수 없는 기록입니다.', 'Cannot replay this record.');
      return;
    }
    choose(opened);
  });
  const feedback = element('output', history);
  let desk, focus, goalMode = true, cells = [], tip;
  function crease() {
    return { kind: 'fold', edge: edge.value, size: Number(width.value) };
  }
  function cut() {
    return { kind: 'cut', cell: focus, die: die.value, depth: Number(depth.value) };
  }
  function updateWidth(wanted) {
    const sheet = desk.state.sheets.at(-1);
    const limit = edgeLimit(sheet, edge.value);
    width.replaceChildren();
    for (let i = 1; i <= limit; i++) element('option', width, i).value = i;
    width.disabled = limit === 0;
    if (limit) width.value = String(Math.min(limit, wanted || limit));
  }
  function choose(run) {
    desk = run;
    list.value = String(desk.index);
    note.textContent = t(...orders[desk.index].request);
    depth.replaceChildren();
    for (const stop of desk.plan.stops) element('option', depth, stopName(t, stop)).value = stop;
    edge.value = 'L';
    die.value = 'o';
    focus = 0;
    reset();
  }
  function seek(cursor) {
    if (desk.seek(cursor)) changed();
  }
  function play(action) {
    if (desk.play(action)) changed();
  }
  function changed() {
    shop.save(desk.index);
    reset();
  }
  function reset() {
    feedback.textContent = '';
    updateWidth();
    position.replaceChildren();
    const active = activeCells(desk.state.sheets.at(-1));
    if (!active.includes(focus)) focus = active[0];
    for (const at of active) element('option', position, coord(desk.plan, at)).value = at;
    steps.replaceChildren();
    desk.state.log.forEach((action, i) => {
      button(steps, (i + 1) + '. ' + describe(t, desk.plan, action), () => seek(i + 1));
    });
    clear();
  }
  function clear() {
    tip = null;
    advice.textContent = '';
    render();
  }
  list.onchange = () => choose(shop.open(Number(list.value)));
  edge.onchange = () => { updateWidth(); clear(); };
  width.onchange = depth.onchange = die.onchange = clear;
  position.onchange = () => { focus = Number(position.value); clear(); };
  canvas.onclick = event => {
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) * 800 / rect.width;
    const y = (event.clientY - rect.top) * 450 / rect.height;
    const cell = cells.find(c => x >= c.x && x < c.x + c.unit && y >= c.y && y < c.y + c.unit);
    if (cell) { focus = cell.i; clear(); }
  };
  function render() {
    const { plan, state } = desk;
    const { report } = state;
    banner.textContent = t('전주 한지 병풍방 ', 'Jeonju screen room ') + shop.count + '/' + orders.length +
      (shop.locked ? t(' / 이번 방문만 저장', ' / Session only') : '');
    progress.textContent = t('접기 ', 'Folds ') + state.folded + '/' + plan.folds +
      t(' / 타공 ', ' / Cuts ') + state.punched + '/' + plan.punches +
      t(' / 남은 무늬 ', ' / Missing ') + report.missing +
      (report.complete ? t(' / 완성!', ' / Complete!') : report.wrong ? t(' / 오류 ', ' / Errors ') + report.wrong : '');
    goal.textContent = goalMode ? t('펼쳐 보기', 'View unfolded') : t('도안 보기', 'View order');
    position.value = String(focus);
    const sheet = state.sheets.at(-1);
    const target = through(sheet, focus, Number(depth.value));
    layers.textContent = target ? t('위에서부터 ', 'From the top ') + target.map(l => coord(plan, l.cell)).join(' / ')
      : t('종이보다 깊게 설정했습니다.', 'Depth exceeds the stack.');
    canvas.setAttribute('aria-label', note.textContent + ' ' + layers.textContent);
    cells = renderPaper(canvas, desk, focus, die.value, Number(depth.value), t, goalMode);
    fold.disabled = !paperAction(plan, state, crease());
    unfold.disabled = state.sheets.length === 1 || report.complete;
    punch.disabled = !paperAction(plan, state, cut());
    undo.disabled = desk.cursor === 0;
    redo.disabled = desk.cursor === desk.length - 1;
    hint.disabled = report.complete;
    use.hidden = !tip;
    mount.hidden = !shop.best(desk.index);
    next.hidden = !report.complete;
    out.value = desk.code;
  }
  return {
    open() {
      root.hidden = false;
      if (!desk) choose(shop.open(0));
    },
    select(index) {
      choose(shop.open(index));
      root.scrollIntoView({ block: 'start' });
    },
    hide() { root.hidden = true; },
  };
}
