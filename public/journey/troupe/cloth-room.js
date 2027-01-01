import { loomRoom } from './loom-room.js';
import { button, element, select } from '../directory-controls.js';
import { lookup } from './venues.js';
import { palette } from './patchwork.js';
import { sewingTable, sewingHint } from './seam-search.js';
import { stitchCode, unfold } from './cloth-book.js';
import { clothOrders } from './cloth-orders.js';
import { drawing } from './cloth-art.js';

const warnings = {
  bounds: ['도안 가장자리나 구멍을 넘었습니다.', 'Outside the pattern or over a hole.'],
  overlap: ['다른 조각과 겹칩니다.', 'Overlaps another patch.'],
  join: ['흰 실로 이어진 칸은 한 조각으로 덮으세요.', 'Cover a white thread with one piece.'],
  seam: ['금색 솔기를 가로지를 수 없습니다.', 'Do not cross a gold seam.'],
  dye: ['표시된 염색과 다릅니다.', 'Match the dye mark.'],
  same: ['이미 그 자리에 있습니다.', 'Already in place.'],
};

function pieceName(t, piece) {
  const [ko, en] = palette[piece.dye];
  return piece.letter.toUpperCase() + ' / ' + t(ko, en) + ' (' + piece.dye.toUpperCase() + ')';
}

export function clothRoom(parent, t, book, looms, visit, stage) {
  const root = element('section', parent, null, 'st-record st-cloth');
  root.hidden = true;
  element('strong', root, t('조각보 무대막', 'Patchwork curtains'));
  const loom = loomRoom(root, t, looms, visit);
  const progress = element('small', root);
  const picker = select(root, clothOrders.map((entry, i) => [i, (i + 1) + '. ' +
    t(...lookup.get(entry.town).city) + ' / ' + t(...entry.name)]));
  picker.setAttribute('aria-label', t('조각보 주문', 'Patchwork order'));
  picker.onchange = () => choose(Number(picker.value));
  const story = element('p', root);
  element('small', root, t('조각을 선택한 뒤 맨 윗줄의 첫 네모를 놓을 곳을 누르세요. 마름모와 천의 색 기호를 맞춥니다. 놓은 조각을 누르면 들어 올립니다.',
    'Choose a patch, then tap where its first square in the top row goes. Match the dye letters on the diamonds. Tap a placed patch to lift it.'));
  const workspace = element('div', root, null, 'st-cabinet');
  const work = element('div', workspace, null, 'st-record');
  const canvas = element('canvas', work);
  canvas.width = canvas.height = 630;
  canvas.tabIndex = 0;
  const status = element('output', work);
  const action = element('div', work, null, 'st-tools');
  const undo = button(action, t('한 땀 취소', 'Undo stitch'), () => { table.undo(); refresh(true); });
  const redo = button(action, t('다시 꿰기', 'Redo stitch'), () => { table.redo(); refresh(true); });
  button(action, t('모두 풀기', 'Unpick all'), () => { table.reset(); refresh(true); });
  const rack = element('div', workspace, null, 'st-record');
  const name = element('strong', rack);
  const sample = element('div', rack, null, 'st-swatches');
  const tools = element('div', rack, null, 'st-tools');
  const spin = button(tools, t('천 돌리기', 'Turn patch'), () => { table.turn(); refresh(); });
  const flip = button(tools, t('천 뒤집기', 'Flip patch'), () => { table.turn(true); refresh(); });
  const pieces = element('div', rack, null, 'st-tools st-scraps');
  const help = element('div', root, null, 'st-tools st-tailor');
  const suggest = button(help, t('바느질 도움', 'Stitch hint'), advise);
  const apply = button(help, t('안내대로 꿰기', 'Use suggestion'), () => {
    if (tip?.type === 'add') table.place(tip.next.at);
    else if (tip?.type === 'lift') table.lift(tip.next.i);
    else return;
    refresh(true);
  });
  const note = element('output', root);
  const success = element('div', root, null, 'st-record st-curtain');
  const ending = element('p', success);
  button(success, t('연출실에 무대막 걸기', 'Hang in directing room'), () => stage(stitchCode(index, table.state.rows)));
  const access = element('details', root);
  element('summary', access, t('칸 목록으로 바느질', 'Stitch by coordinates'));
  const cells = element('div', access, null, 'st-matrix');
  const exchange = element('details', root);
  element('summary', exchange, t('조각보 이어 하기와 공유', 'Resume or share patchwork'));
  const saved = element('textarea', exchange);
  saved.readOnly = true;
  saved.setAttribute('aria-label', t('현재 조각보', 'Current patchwork'));
  saved.onfocus = () => saved.select();
  const restore = button(exchange, t('마지막 완성품 불러오기', 'Restore last finished curtain'), () => {
    const old = unfold(book.completed(index));
    if (old) choose(index, old.state.rows);
  });
  const incoming = element('textarea', exchange);
  incoming.maxLength = 64;
  incoming.placeholder = t('다른 조각보 코드', 'Another patchwork code');
  incoming.setAttribute('aria-label', incoming.placeholder);
  const review = element('output', exchange);
  const load = button(exchange, t('이 작품으로 해당 초안 교체', 'Replace its draft with this work'), () => {
    const parsed = unfold(incoming.value.trim());
    if (parsed) choose(parsed.index, parsed.state.rows);
  });
  load.disabled = true;
  incoming.oninput = () => {
    const result = unfold(incoming.value.trim());
    load.disabled = !result;
    review.textContent = result ? t(...result.order.name) + ' / ' + result.state.used.size :
      t('조각보 코드를 확인하세요.', 'Check the patchwork code.');
  };
  const notice = element('small', root);
  let index = 0, pattern, table, hit, tip, cursor;
  function choose(i, rows) {
    index = i;
    picker.value = i;
    pattern = clothOrders[i].pattern;
    story.textContent = t(...clothOrders[i].brief);
    table = sewingTable(pattern, rows ?? book.draft(i));
    cursor = pattern.slots[0];
    pieces.replaceChildren();
    for (const piece of pattern.pieces) {
      const key = button(pieces, pieceName(t, piece), () => {
        const prev = table.state.rows.find(item => item.i === piece.i);
        table.select(piece.i, prev?.angle);
        refresh();
      });
      key.style.borderBottom = '5px solid ' + palette[piece.dye][2];
    }
    cells.replaceChildren();
    cells.style.gridTemplateColumns = 'repeat(' + pattern.width + ', minmax(0,1fr))';
    for (let at = 0; at < pattern.map.length; at++) {
      const key = button(cells, '', () => press(at));
      key.disabled = pattern.map[at] === '#';
    }
    refresh(Boolean(rows));
  }
  function press(at) {
    if (!pattern.slots.includes(at)) return;
    cursor = at;
    const i = table.state.board[at];
    if (i >= 0) table.lift(i);
    else {
      const error = table.place(at);
      if (error) {
        note.textContent = t(...warnings[error]);
        return;
      }
    }
    refresh(true);
  }
  function where(at) {
    return [at % pattern.width + 1, Math.floor(at / pattern.width) + 1].join(', ');
  }
  function advise() {
    const hint = sewingHint(pattern, table.state.rows);
    if (!hint) return;
    if (hint.type === 'limit' || hint.type === 'undo') {
      note.textContent = hint.type === 'limit' ? t('탐색 한도에 닿았습니다.', 'Search limit reached.') :
        t('여러 조각을 풀어야 합니다. 한 땀씩 취소해 보세요.', 'Several pieces need lifting. Try undoing stitches.');
      return;
    }
    const p = hint.next;
    table.select(p.i, p.angle);
    refresh();
    tip = hint;
    apply.disabled = false;
    const command = tip.type === 'lift' ? t('들어 올리기 ', 'Lift ') :
      tip.forced ? t('꼭 필요한 조각 ', 'Required patch ') : t('가능한 한 수 ', 'One possible move ');
    note.textContent = command + pieceName(t, table.piece) + ' / ' + where(p.at);
    paint(p);
  }
  function paint(ghost) {
    hit = drawing(canvas, pattern, table.state, ghost);
    if (document.activeElement !== canvas) return;
    const ctx = canvas.getContext('2d');
    const side = 602 / Math.max(pattern.width, pattern.height);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 4;
    ctx.strokeRect((630 - side * pattern.width) / 2 + cursor % pattern.width * side + 2,
      (630 - side * pattern.height) / 2 + Math.floor(cursor / pattern.width) * side + 2, side - 4, side - 4);
  }
  function refresh(save = false) {
    const { state, piece } = table;
    const code = stitchCode(index, state.rows);
    if (save) book.save(code);
    saved.value = code;
    progress.textContent = t('완성한 무대막 ', 'Finished curtains ') + book.count + '/' + clothOrders.length;
    notice.textContent = book.conflict ? t('원래 보관함을 보호합니다. 코드를 따로 복사하세요.', 'Stored work protected. Copy your code.') :
      book.locked ? t('창을 닫기 전에 코드를 복사하세요.', 'Copy the code before closing.') : '';
    restore.disabled = !book.completed(index);
    undo.disabled = !table.canUndo;
    redo.disabled = !table.canRedo;
    suggest.disabled = state.complete;
    apply.disabled = true;
    tip = null;
    note.textContent = '';
    success.hidden = !state.complete;
    ending.textContent = t(...clothOrders[index].ending);
    status.textContent = t('놓은 조각 ', 'Placed patches ') + state.rows.length + '/' + pattern.pieces.length;
    name.textContent = pieceName(t, piece) + (piece.reversible ? '' : t(' / 안감 고정', ' / Lined'));
    spin.disabled = piece.forms.length === 1;
    flip.disabled = !piece.reversible;
    const form = piece.forms.find(f => f.angle === table.angle);
    const width = Math.max(...form.cells.map(p => p[0])) + 1;
    sample.style.gridTemplateColumns = 'repeat(' + width + ', 1fr)';
    sample.replaceChildren();
    form.cells.forEach(([x, y], i) => {
      const tile = element('span', sample, i ? '' : '◎');
      tile.style.gridColumn = x + 1;
      tile.style.gridRow = y + 1;
      tile.style.background = palette[piece.dye][2];
    });
    for (const p of pattern.pieces) {
      const b = pieces.children[p.i];
      b.textContent = (state.used.has(p.i) ? '✓ ' : '') + pieceName(t, p);
      b.setAttribute('aria-pressed', String(p.i === piece.i));
    }
    for (let i = 0; i < state.board.length; i++) {
      const b = cells.children[i];
      const placed = pattern.pieces[state.board[i]];
      b.textContent = placed ? placed.letter.toUpperCase() : pattern.marks[i];
      b.setAttribute('aria-label', where(i) + ' / ' + (placed ? pieceName(t, placed) : pattern.marks[i]));
    }
    canvas.setAttribute('aria-label', status.textContent + ' / ' + name.textContent);
    paint();
  }
  canvas.onclick = e => {
    const box = canvas.getBoundingClientRect();
    press(hit((e.clientX - box.left) * canvas.width / box.width, (e.clientY - box.top) * canvas.height / box.height));
  };
  canvas.onkeydown = e => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      e.stopPropagation();
      press(cursor);
      return;
    }
    const steps = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: pattern.width, ArrowUp: -pattern.width };
    if (!Object.hasOwn(steps, e.key)) return;
    e.preventDefault();
    e.stopPropagation();
    const next = cursor + steps[e.key];
    if (next < 0 || next >= pattern.map.length) return;
    if (['ArrowLeft','ArrowRight'].includes(e.key) && Math.floor(next / pattern.width) !== Math.floor(cursor / pattern.width)) return;
    cursor = next;
    paint(tip?.next);
    canvas.setAttribute('aria-label', where(cursor) + ' / ' + cells.children[cursor].textContent);
  };
  canvas.onfocus = canvas.onblur = () => paint(tip?.next);
  return {
    weave(i) { loom.show(i); },
    choose(i) { choose(i); picker.scrollIntoView({ block: 'start' }); },
    open() { root.hidden = false; if (!table) choose(0); },
    hide() { root.hidden = true; },
  };
}
