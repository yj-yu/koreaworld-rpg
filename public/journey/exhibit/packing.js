import {crate, check, suggest} from './packing-core.js';

const colors = ['#90e5c9','#f0bd83','#c9b6f7'];

export function mount({root, el, button, t, level, seed, items, ids, done, signal}) {
  const box = crate(seed, level, ids);
  let placed = [null,null,null], turns = [0,0,0], selected = 0;
  let tip = null, helped = false, moves = 0, finished = false;
  const history = [];
  const coordinate = p => 'ABCDE'[p%box.width] + (1 + Math.floor(p/box.width));
  const act = (parent,title,fn) => button(parent,title,() => {
    if (!signal.aborted && !finished) fn();
  });
  const panel = el('div',root,'','ex-stack');
  panel.style.cssText = 'width:100%;max-width:380px;min-width:0;margin:auto';
  el('div',panel,t('모의 포장입니다. 블록을 고르고 ●에 해당하는 칸을 눌러 빈틈없이 채우세요.',
    'Packing simulation. Choose a block and tap where its dot should land. Fill every gap.'));
  const buffer = [
    t('줄무늬 칸은 고정 완충재예요.', 'Striped cells are fixed padding.'),
    t('고정 완충재를 피하고 1번과 3번이 변을 공유하지 않게 하세요.', 'Avoid the padding. Blocks 1 and 3 may not share an edge.'),
    t('고정 완충재를 피하고 1번과 3번은 모서리도 닿지 않게 하세요.', 'Avoid the padding. Blocks 1 and 3 must not touch, even at corners.'),
  ][level-1];
  el('strong',panel,buffer);
  const help = el('details',panel);
  el('summary',help,t('포장 요령과 별 얻기', 'Packing tips and stars')).style.cssText = 'cursor:pointer;line-height:44px';
  el('p',help,t('점은 맨 윗줄 첫 칸이에요. 시계 방향으로 돌릴 때마다 점 위치를 확인하세요. 놓은 블록을 누르면 꺼낼 수 있어요.',
    'The dot marks the leftmost cell of the top row. Check its position after each clockwise turn. Tap a packed block to lift it.'));
  el('p',help,t('포장하면 별 하나, 세 번에 놓으면 하나, 힌트 없이 풀면 하나를 더 받아요. 취소하거나 다시 시작해도 배치 횟수와 힌트 사용은 남아요.',
    'Earn one star for packing, one for just three placements and one for using no hints. Undo and reset keep your placement count and hint use.'));
  const rack = el('div',panel);
  rack.style.cssText = 'display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px';
  const buttons = items.map((title,i) => {
    const b = act(rack,'',() => {
      selected = i;
      tip = null;
      draw();
    });
    b.style.cssText = 'display:grid;justify-items:center;align-content:center;gap:4px;min-width:0;padding:4px;min-height:80px';
    return b;
  });
  const caption = el('div',panel);
  const controls = el('div',panel,'','ex-row');
  const rotate = act(controls,t('회전', 'Rotate'),() => {
    if (placed[selected]) return;
    turns[selected] = (turns[selected]+1)%4;
    tip = null;
    draw();
  });
  const undo = act(controls,t('한 수 취소','Undo'),() => {
    if (!history.length) return;
    ({placed,turns,selected} = history.pop());
    tip = null;
    draw();
  });
  const reset = act(controls,t('처음부터','Reset'),() => {
    checkpoint();
    placed = [null,null,null];
    turns = [0,0,0];
    selected = 0;
    draw();
  });
  const board = el('div',panel);
  board.style.cssText = 'display:grid;gap:3px;grid-template-columns:repeat(' + box.width + ',minmax(0,1fr))';
  board.setAttribute('role','group');
  board.setAttribute('aria-label',t('운송 상자','Shipping case'));
  const cells = box.padding.map((padding,p) => {
    const cell = act(board,'',() => play(p));
    cell.style.cssText = 'display:grid;align-content:center;min-width:0;min-height:44px;padding:0;border-radius:7px;line-height:1.2;font-weight:700;touch-action:manipulation';
    cell.disabled = padding;
    return cell;
  });
  const status = el('div',panel,'','ex-alert');
  status.setAttribute('role','status');
  const bottom = el('div',panel,'','ex-row');
  const hint = act(bottom,t('포장 힌트','Packing hint'),() => {
    tip = suggest(box,placed);
    if (!tip) return;
    helped = true;
    selected = tip.piece;
    if (!tip.remove) turns[selected] = tip.turn;
    draw();
  });
  const counter = el('span',bottom);
  const stars = () => 1 + Number(moves === 3) + Number(!helped);
  const finish = act(panel,'',() => {
    if (!check(box,placed).solved) return;
    finished = true;
    done({stars:stars()});
  });
  finish.className = 'ex-primary';

  function checkpoint() {
    if (history.length === 32) history.shift();
    history.push({placed:placed.slice(),turns:turns.slice(),selected});
    tip = null;
  }
  function play(p) {
    const current = check(box,placed).board[p];
    if (current === -2) return;
    if (current >= 0) {
      checkpoint();
      selected = current;
      placed[current] = null;
      draw();
      return;
    }
    if (placed[selected]) {
      status.textContent = t('놓은 블록을 먼저 꺼내세요.', 'Lift the packed block first.');
      return;
    }
    const next = placed.slice();
    next[selected] = {turn:turns[selected],anchor:p};
    const {error} = check(box,next);
    if (error) {
      status.textContent = {
        edge:t('상자 밖으로 나가요.', 'Outside the case.'),
        padding:t('완충재와 겹쳐요.', 'That would cover padding.'),
        overlap:t('다른 블록과 겹쳐요.', 'That overlaps another block.'),
        contact:buffer,
      }[error];
      return;
    }
    checkpoint();
    moves++;
    placed = next;
    if (placed.includes(null)) selected = placed.indexOf(null);
    draw();
  }

  function draw() {
    const {board:filled,solved} = check(box,placed);
    buttons.forEach((b,i) => {
      const points = box.blocks[i][turns[i]];
      b.replaceChildren();
      b.setAttribute('aria-pressed',String(i === selected));
      const left = Math.min(...points.map(([x]) => x));
      const figure = el('span',b);
      figure.style.cssText = 'display:grid;grid-auto-columns:11px;grid-auto-rows:11px;gap:1px';
      for (const [j,[x,y]] of points.entries()) {
        const square = el('span',figure,j ? '' : '●');
        square.style.cssText = 'grid-column:' + (x-left+1) + ';grid-row:' + (y+1) +
          ';font:10px/11px system-ui;background:' + colors[i] + ';color:#102530;outline:1px solid #11242c';
      }
      el('span',b,(i+1) + (placed[i] ? ' ✓' : ''));
      const coordinates = points.map(([x,y]) => '(' + x + ',' + y + ')').join(' ');
      b.setAttribute('aria-label',(i+1) + ' ' + items[i] + ' / ' + coordinates);
    });
    caption.textContent = (selected+1) + '. ' + items[selected];
    cells.forEach((cell,p) => {
      const i = filled[p], block = i >= 0;
      const target = tip && (tip.remove ? i === tip.piece : tip.anchor === p);
      cell.textContent = block ? String(i+1) : i === -2 ? '×' : target ? '●' : '';
      if (i !== -2) el('small',cell,coordinate(p)).style.fontSize = '12px';
      const title = block ? (i+1) + ' ' + items[i] : i === -2 ? t('완충재','Padding') : t('빈칸','Empty');
      cell.setAttribute('aria-label',coordinate(p) + ' / ' + title);
      cell.style.background = block ? colors[i] : i === -2 ?
        'repeating-linear-gradient(45deg,#132932 0 5px,#446473 5px 8px)' : '#244858';
      cell.style.color = block ? '#11242c' : '#fff';
      cell.style.boxShadow = target ? 'inset 0 0 0 4px #ffcb55' : '';
    });
    rotate.disabled = !!placed[selected];
    undo.disabled = history.length === 0;
    hint.disabled = solved;
    finish.style.display = solved ? 'block' : 'none';
    finish.textContent = t('포장 완료','Seal case') + ' ' + '★'.repeat(stars());
    counter.textContent = t('배치 횟수','Placements') + ' ' + moves;
    if (tip) status.textContent = tip.remove ?
      t('꺼낼 블록','Lift block') + ' ' + (selected+1) :
      t('추천 위치','Suggested anchor') + '  ' + (selected+1) + ' → ' + coordinate(tip.anchor);
    else if (solved) status.textContent = t('모든 작품이 들어갔어요.', 'All works packed.');
    else status.textContent = placed[selected] ? t('놓은 블록을 먼저 꺼내세요.', 'Lift the packed block first.') :
      t('점이 올 칸을 선택하세요.', 'Choose a square for the dot.');
  }
  draw();
}
