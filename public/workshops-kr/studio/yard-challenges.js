import { puzzle, journal, legal, bends, marker, rewindTo, recordWalk, perPage, count } from './yard-book.js';

export function challenges(K, yard, ui, home) {
  const { L, kept } = K;
  const { reset, el, body, note, button, row } = ui;
  const names = [L('빈틈 없는 마당'), L('세 표식'), L('약속한 걸음'), L('굽이 수 맞추기')];
  const rules = [
    L('모든 장독을 한 번씩 지나 깃발에서 끝내세요.'),
    L('장독을 모두 지나되 A, B, C 순서로 들르세요.'),
    L('장독에 적힌 숫자와 걸음 수를 맞추세요. 출발점이 첫걸음이에요.'),
    L('방향을 바꿀 때마다 한 굽이로 세요. 정해진 굽이 수로 마치세요.'),
  ];
  const title = L('장독길 도전');
  function menu() {
    const { bits, total, resume, writable } = journal(kept, yard);
    reset(title + '  ' + total + '/' + count);
    if (!writable) note(L('새 버전의 기록이 있어 이번 판은 저장하지 않아요.'));
    if (resume) button(body, L('이어 풀기') + '  ' + (resume.number + 1), () => play(resume.number, resume.path), true);
    names.forEach((name, i) => {
      const start = i * perPage;
      const solved = bits.slice(start, start + perPage).split('1').length - 1;
      button(body, name + '  ' + solved + '/' + perPage, () => chapter(i), true);
    });
    button(body, L('공방으로'), home, true);
  }

  function chapter(index) {
    const { bits } = journal(kept, yard);
    reset(names[index]);
    note(rules[index]);
    const grid = el(body, 'div', '', 'display:grid;grid-template-columns:repeat(3,1fr);gap:8px');
    for (let n = index * perPage; n < (index + 1) * perPage; n++) {
      const b = button(grid, String(n + 1) + (bits[n] === '1' ? ' ✓' : ''), () => play(n));
      if (bits[n] === '1') b.style.background = '#badacb';
    }
    button(body, L('목록으로'), menu, true);
  }

  function play(number, previous) {
    const board = puzzle(yard, number);
    const { chapter: index, size, route, limit } = board;
    const path = previous || [route[0]];
    reset(names[index] + '  ' + (number + 1));
    note(rules[index]);
    const status = note('');
    status.setAttribute('role', 'status');
    const grid = el(body, 'div', '', 'display:grid;gap:3px;margin:auto;max-width:318px;grid-template-columns:repeat(' + size + ',minmax(0,1fr))');
    const cells = Array.from({length: size * size}, (_, cell) => {
      if (!route.includes(cell)) {
        el(grid, 'div', '', 'border-radius:8px;aspect-ratio:1;background:repeating-linear-gradient(45deg,#d8d1be,#d8d1be 5px,#e6dfce 5px,#e6dfce 10px)');
        return null;
      }
      const b = button(grid, '', () => {
        if (!legal(board, path, cell)) return;
        path.push(cell);
        update();
      });
      b.style.cssText += ';padding:0;aspect-ratio:1;min-height:0;min-width:0;font-size:17px;opacity:1;font-weight:600';
      return b;
    });
    const controls = row(body);
    controls.style.cssText += ';margin-top:10px;flex-wrap:wrap';
    const undo = button(controls, L('한 수 무르기'), () => {
      if (path.length > 1) path.pop();
      update();
    });
    const hint = button(controls, L('다음 걸음'), () => {
      const keep = rewindTo(board, path);
      if (keep < path.length) {
        status.textContent = L('여기까지 되돌리세요') + '  ' + keep;
        cells[path[keep - 1]].style.boxShadow = 'inset 0 0 0 4px #bc4d10';
      } else {
        const next = route[keep];
        cells[next].style.boxShadow = 'inset 0 0 0 4px #bc4d10';
        status.textContent = L('다음 걸음') + '  ' + (next + 1);
      }
    });
    button(controls, L('처음부터'), () => { path.length = 1; update(); });
    const pause = button(body, L('이 판을 저장하고 목록으로'), () => {
      if (recordWalk(kept, yard, number, path)) K.save();
      menu();
    }, true);
    const next = button(body, L('다음 판'), () => play(number + 1), true);
    button(body, L('목록으로'), () => chapter(index), true);

    function update() {
      const done = path.length === route.length;
      let options = 0;
      cells.forEach((b, cell) => {
        if (!b) return;
        const visited = path.indexOf(cell);
        const here = cell === path.at(-1);
        const flag = cell === route.at(-1);
        const mark = marker(board, cell);
        b.disabled = !legal(board, path, cell);
        if (!b.disabled) options++;
        b.style.boxShadow = '';
        b.style.background = here ? '#17554d' : visited >= 0 ? '#b7d5c2' : !b.disabled ? '#ffdb88' : mark ? '#bcd8e7' : '#dfd4c1';
        b.style.color = here ? 'white' : '#342412';
        b.textContent = visited >= 0 ? visited + 1 : flag ? '⚑' : mark || '🏺';
        const label = here ? L('현재 위치') : flag ? L('출구') : L('장독');
        b.setAttribute('aria-label', label + ' ' + (cell + 1) + (mark ? ', ' + mark : ''));
      });
      undo.disabled = path.length < 2;
      hint.disabled = done;
      const turns = limit === null ? '' : '   ' + L('굽이') + ' ' + bends(path) + '/' + limit;
      status.textContent = done ? L('장독길을 완성했어요!') : !options ? L('길이 막혔어요. 한 수 무르기로 돌아가세요.')
        : L('지나온 칸') + ' ' + path.length + '/' + route.length + turns;
      pause.hidden = done || !journal(kept, yard).writable;
      next.hidden = !done || number + 1 === count;
      if (done && recordWalk(kept, yard, number, path)) K.save();
    }
    update();
  }
  menu();
}
