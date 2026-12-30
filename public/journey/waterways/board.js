import { button, element, tr } from '../directory-controls.js';
import { createRound, side, size } from './puzzle.js';
import { stages } from './fields.js';

// A facility row belongs to its loaded register. Dropping the register
// releases the run, even when another district uses the same name.
const nextStage = new WeakMap();

function tiles(parent) {
  const grid = element('div',parent,null,'cw-grid');
  return Array.from({ length:size },() => {
    const tile = element('button',grid,null,'cw-tile');
    tile.type = 'button';
    const branches = [];
    for (let d=0; d<4; d++) {
      const arm = element('i',tile);
      arm.style.transform = 'rotate('+90*d+'deg)';
      branches.push(arm);
    }
    const junction = element('b',tile);
    junction.setAttribute('aria-hidden','true');
    return { tile, branches, junction, mask:0, wet:null };
  });
}

export function showBoard(parent, area, row, active, leave) {
  const stage = nextStage.get(row) ?? 0;
  const round = createRound(area,row,stage);
  const labels = [tr('위쪽'),tr('오른쪽'),tr('아래쪽'),tr('왼쪽')];
  element('p',parent,tr('수로를 돌려 왼쪽 위에서 모든 칸으로 물을 보내세요. 실제 수로와 무관한 퍼즐입니다.'));
  const cells = tiles(parent);
  const tally = element('p',parent);
  tally.setAttribute('role','status');
  const bar = element('div',parent,null,'md-actions');
  const hint = button(bar,tr('한 칸 맞추기'),() => {
    if (active() && round.help()) draw();
  });
  button(bar,tr('처음부터'),() => {
    if (active()) { round.reset(); draw(); }
  });
  button(bar,tr('자료로 돌아가기'),() => {
    if (active()) leave();
  });

  function draw() {
    const complete = round.wet.size === size;
    if (complete) nextStage.set(row,(stage+1)%stages);
    if (hint.disabled !== complete) hint.disabled = complete;
    const board = round.board, connected = round.wet;
    cells.forEach((cell,i) => {
      const { tile, branches, junction } = cell;
      const mask = board[i];
      const wet = connected.has(i);
      const locked = !i || mask === 15;
      // Completion and restart can change controls even on unchanged tiles.
      const disabled = complete || locked;
      if (tile.disabled !== disabled) tile.disabled = disabled;
      if (mask === cell.mask && wet === cell.wet) return;
      const state = !i ? tr('물 공급원') : wet ? tr('물길 연결') : tr('연결 전');
      const exits = [];
      for (let d=0; d<4; d++) {
        const bit = 1 << d;
        if (!cell.mask || ((mask ^ cell.mask) & bit)) branches[d].hidden = !(mask & bit);
        if (mask & bit) exits.push(labels[d]);
      }
      if (wet !== cell.wet) {
        junction.textContent = !i ? 'S' : wet ? '●' : '○';
        tile.dataset.wet = String(wet);
      }
      cell.mask = mask;
      cell.wet = wet;
      const coords = (Math.floor(i/side)+1)+', '+(i%side+1);
      tile.setAttribute('aria-label',[coords,state,exits.join(' '),locked ? tr('고정') : tr('시계 방향 회전')].join(' / '));
    });
    tally.textContent = [
      complete ? tr('물길 완성!') : tr('물길 연결')+' '+round.wet.size+'/'+size,
      tr('회전 횟수')+' '+round.moves, tr('도움 횟수')+' '+round.hints,
    ].join(' / ');
  }

  cells.forEach(({tile},i) => {
    tile.onclick = () => {
      if (active() && round.rotate(i)) draw();
    };
  });
  draw();
}
