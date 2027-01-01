import {chooseHall} from './layout-halls.js';
import {arrows, sockets, inspect, install, fits, hint} from './layout-rules.js';

function resume(room, seed, saved) {
  const cases = saved?.cases;
  if (saved?.seed === seed && saved.v === 1 && typeof saved.help === 'boolean' &&
      Array.isArray(cases) && cases.length === 3 &&
      [0,1,2].every(i => cases[i] === -1 || (fits(room, i, cases[i]) && cases.indexOf(cases[i]) === i))) {
    return {cases:cases.slice(), help:saved.help};
  }
  return {cases:[-1,-1,-1], help:false};
}

export function mount({root, level, seed, items, t, el, button, done, save, saved, signal}) {
  const room = chooseHall(level, seed);
  const {width, tiles, limit, best, needs} = room;
  let {cases, help} = resume(room, seed, saved);
  let selected = Math.max(0, cases.indexOf(-1));
  let result = inspect(room, cases);
  let cursor = -1, suggested = -1, finished = false;
  const history = [];
  const coord = p => 'ABCDE'[p % width] + (1 + Math.floor(p / width));
  const label = {
    I:t('입구', 'Entrance'), E:t('출구', 'Exit'), '#':t('벽', 'Wall'), '.':t('통로', 'Aisle'),
    o:t('일반', 'Standard'), m:t('차광', 'Shaded'), s:t('조명', 'Lit'), '*':t('자유', 'Any'),
  };
  const action = (parent, text, fn) => button(parent, text, () => {
    if (!finished && !signal.aborted) fn();
  });
  const gap = 'display:grid;gap:4px;grid-template-columns:repeat(';
  root.replaceChildren();
  const panel = el('div', root, '', 'ex-stack');
  panel.style.cssText = 'min-width:0;max-width:400px;margin:auto;width:100%;overflow-wrap:anywhere';
  el('strong', panel, t('가상 전시실', 'Model gallery') + ' ' + level + '/' + (1 + seed % 6) +
    '   ' + t('걸음 한도', 'Step limit') + ' ' + limit + '   ★ ' + best);
  el('div', panel, t('작품을 골라 표시된 자리에 놓으세요. I에서 1, 2, 3번 옆을 차례로 지나 E까지 가세요.',
    'Pick a work and tap a socket. Walk from I past cases 1, 2 and 3 in order to E.'));
  const tips = el('details', panel);
  el('summary', tips, t('동선 규칙과 별 얻기', 'Route rules and stars')).style.cssText = 'cursor:pointer;line-height:44px';
  el('p', tips, t('관람객은 상하좌우로만 이동해요. 빈 자리는 통과하지만 전시대와 벽은 돌아가요. 입구로 돌아갈 수 없고 출구는 마지막에만 들어가요.',
    'Walk up, down, left or right. Cross empty sockets, never cases or walls. No reentry to I. Enter E only at the end.'));
  el('p', tips, t('문을 제외한 한 칸에서 옆에 있는 여러 작품을 순서대로 볼 수 있어요. 화살표 칸에서는 표시된 방향으로만 나가요.',
    'A single square beside several cases can show them in order. Doors are never viewing spots. Leave arrow squares only in the marked direction.'));
  el('p', tips, t('놓은 작품을 다시 누르면 회수해요. 다른 작품 위에 놓으면 원래 작품을 회수해요. 자유는 어떤 자리에도 놓을 수 있어요.',
    'Tap your selected work on the board to remove it. Replacing another returns it to the rack. Any fits every socket.'));
  el('p', tips, t('한도 안에 개관하면 별 하나, 최단 동선과 힌트 없이 완성에 한 개씩 더 받아요.',
    'Earn one star for opening within the limit, one for the shortest walk and one for using no hints.'));
  const rack = el('div', panel);
  rack.style.cssText = gap + '3,minmax(0,1fr))';
  const choices = items.map((title, i) => {
    const b = action(rack, '', () => {
      selected = i;
      suggested = -1;
      render();
    });
    b.style.cssText = 'min-width:0;padding:5px;font-size:14px;white-space:normal;overflow-wrap:anywhere';
    b.setAttribute('aria-label', (i+1) + ' ' + title + ' / ' + label[needs[i]]);
    return b;
  });
  const tip = el('div', panel);
  tip.style.cssText = 'font-size:14px;line-height:1.4';
  const board = el('div', panel);
  board.style.cssText = gap + width + ',minmax(0,1fr))';
  board.setAttribute('role', 'group');
  board.setAttribute('aria-label', t('전시실 배치도', 'Gallery floor plan'));
  const cells = [...tiles].map((tile, p) => {
    const node = sockets[tile] ? action(board, '', () => place(p)) : el('div', board);
    node.style.cssText = 'display:grid;place-items:center;align-content:center;min-width:0;min-height:44px;' +
      'padding:0;line-height:1.1;border-radius:8px;font-size:18px;font-weight:700;touch-action:manipulation';
    return node;
  });
  const status = el('div', panel);
  status.setAttribute('role', 'status');
  status.style.cssText = 'min-height:1.5em;color:#ffdf97';
  const controls = el('div', panel, '', 'ex-row');
  const undo = action(controls, t('한 수 취소', 'Undo'), () => {
    if (!history.length) return;
    const previous = history.pop();
    selected = previous.selected;
    update(previous.cases);
  });
  const suggest = action(controls, t('힌트', 'Hint'), () => {
    const move = hint(room, cases);
    if (!move) return;
    selected = move.piece;
    suggested = move.p;
    cursor = -1;
    help = true;
    persist();
    render();
  });
  const route = action(controls, t('동선 확인', 'Walk route'), () => {
    if (!result.path) return;
    cursor = cursor < 0 ? 0 : -1;
    suggested = -1;
    render();
  });
  const steps = el('div', panel, '', 'ex-row');
  const prev = action(steps, t('이전 걸음', 'Previous step'), () => {
    if (cursor > 0) { cursor--; render(); }
  });
  const next = action(steps, t('다음 걸음', 'Next step'), () => {
    if (cursor >= 0 && cursor < result.moves) { cursor++; render(); }
  });
  const finish = action(panel, '', () => {
    if (!result.solved) return;
    finished = true;
    done({stars:stars()});
  });
  finish.className = 'ex-primary';
  function stars() {
    return 1 + Number(!help) + Number(result.moves === best);
  }
  function persist() {
    save({v:1, seed, cases:cases.slice(), help});
  }
  function update(nextCases) {
    cases = nextCases;
    cursor = suggested = -1;
    result = inspect(room, cases);
    persist();
    render();
  }
  function place(p) {
    const after = install(room, cases, selected, p);
    if (after === cases) {
      status.textContent = t('이 작품에 맞는 자리를 선택하세요.', 'Choose a matching socket.') + ' ' + label[needs[selected]];
      return;
    }
    if (history.length >= 40) history.shift();
    history.push({selected, cases});
    if (after.includes(-1)) selected = after.indexOf(-1);
    update(after);
  }
  function render() {
    choices.forEach((b, i) => {
      b.textContent = (i+1) + ' ' + (sockets[needs[i]] || label['*']) + (cases[i] < 0 ? '' : ' ✓');
      b.setAttribute('aria-pressed', String(selected === i));
      b.style.background = selected === i ? '#a3f0d6' : '#21464b';
      b.style.color = selected === i ? '#102d32' : '#fff';
    });
    tip.textContent = (selected+1) + '. ' + items[selected] + ' / ' + label[needs[selected]];
    const path = result.path || [];
    const at = path[cursor];
    cells.forEach((node, p) => {
      const tile = tiles[p], piece = cases.indexOf(p);
      const pad = sockets[tile];
      const door = tile === 'I' || tile === 'E';
      const trail = path.some(point => point.p === p);
      const here = at?.p === p;
      let glyph = pad || arrows[tile] || (door ? tile : '');
      if (piece >= 0) glyph = String(piece + 1);
      if (here) glyph = '●';
      else if (trail && !glyph) glyph = '•';
      node.textContent = glyph;
      if (pad) el('small', node, coord(p) + (piece >= 0 ? pad : '')).style.fontSize = '11px';
      const text = [coord(p), label[tile] || arrows[tile]];
      if (piece >= 0) text.push((piece+1) + ' ' + items[piece]);
      if (here) text.push(t('관람객', 'Visitor'));
      node.setAttribute('aria-label', text.join(' / '));
      if (!pad) node.setAttribute('role', 'img');
      node.style.border = pad ? '2px solid ' + (fits(room, selected, p) ? '#94e7d4' : '#627482') : 'none';
      node.style.boxShadow = p === suggested ? 'inset 0 0 0 4px #ffd052' : '';
      node.style.background = here ? '#ffcb69' : piece >= 0 ? '#f3dbb2' : door ? '#a3f0d6' :
        trail ? '#287576' : tile === '#' ? 'repeating-linear-gradient(45deg,#091720 0 5px,#36444e 5px 7px)' :
        pad ? '#244a5e' : '#142e3c';
      node.style.color = here || piece >= 0 || door ? '#112733' : '#fff';
    });
    undo.disabled = !history.length;
    suggest.disabled = result.solved;
    route.disabled = !result.path;
    route.textContent = at ? t('동선 닫기', 'Close walk') : t('동선 확인', 'Walk route');
    steps.style.display = at ? 'flex' : 'none';
    prev.disabled = cursor <= 0;
    next.disabled = cursor === result.moves;
    finish.style.display = result.solved ? 'block' : 'none';
    finish.textContent = t('개관하기', 'Open gallery') + ' ' + '★'.repeat(stars());
    if (at) status.textContent = cursor + '/' + result.moves + '  ' + coord(at.p) + '  ' +
      t('관람한 작품', 'Works seen') + ' ' + at.seen + '/3';
    else if (suggested >= 0) status.textContent = t('추천 배치', 'Try placing') + '  ' + (selected+1) + ' → ' + coord(suggested);
    else if (cases.includes(-1)) status.textContent = 'I ' + label.I + ' / E ' + label.E +
      ' / ' + Object.keys(sockets).filter(k => tiles.includes(k)).map(k => sockets[k] + ' ' + label[k]).join(' / ');
    else if (!result.path) status.textContent = t('관람 동선이 막혔어요. 전시대를 옮겨 보세요.', 'Route blocked. Move a case.');
    else status.textContent = (result.solved ? t('개관 준비 완료', 'Ready to open') : t('동선을 줄여 보세요.', 'Shorten the walk.')) +
      '  ' + result.moves + ' / ' + limit;
  }
  render();
}
