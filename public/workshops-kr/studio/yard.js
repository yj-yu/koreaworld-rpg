import { challenges } from './yard-challenges.js';
import { panel } from './panel.js';
import { craftTrip } from './trip.js';
import { canStep, finishWalk, hintFor, walked, yardFor } from './paths.js';

export function startStudio(K, place, valid, words, context) {
  const yard = yardFor(place);
  if (!yard || !valid()) return;
  const { L, kept } = K;
  const ui = panel(K, yard, valid, '장독길 한붓그리기');
  const { el, row, body, button, note, reset, handle } = ui;
  const { size, route } = yard;
  const trip = () => craftTrip(K, place, context, ui, home);

  function home() {
    reset(L(yard.title) + (walked(kept, yard) ? ' ✓' : ''));
    note(L('장독마당을 본뜬 퍼즐이에요. 실제 길과는 달라요.'));
    button(body, L('장독길 한붓그리기'), play, true);
    button(body, L('장독길 도전'), () => challenges(K, yard, ui, home), true);
    button(body, L('공예 여행'), trip, true);
  }

  function play() {
    reset(L(yard.title));
    note(L('밝은 장독을 눌러 상하좌우로 이동하세요. 모든 장독을 한 번씩 지나 깃발에 도착하세요.'));
    const status = note('');
    status.setAttribute('aria-live', 'polite');
    const path = [route[0]];
    const grid = el(body, 'div', '', 'display:grid;gap:4px;margin:auto;max-width:310px;grid-template-columns:repeat(' + size + ',minmax(0,1fr))');
    const cells = Array.from({ length: size * size }, (_, i) => {
      if (!route.includes(i)) {
        el(grid, 'div', '', 'background:repeating-linear-gradient(45deg,#d8d1be,#d8d1be 5px,#e6dfce 5px,#e6dfce 10px);border-radius:8px');
        return null;
      }
      const b = button(grid, '', () => {
        if (!canStep(yard, path, i)) return;
        path.push(i);
        update();
      });
      b.style.cssText += ';padding:0;aspect-ratio:1;font-size:18px;opacity:1';
      return b;
    });
    const controls = row(body);
    controls.style.marginTop = '10px';
    controls.style.flexWrap = 'wrap';
    const undo = button(controls, L('한 수 무르기'), () => {
      if (path.length > 1) path.pop();
      update();
    });
    const hint = button(controls, L('다음 걸음'), () => {
      const next = hintFor(yard, path);
      if (next === -1) status.textContent = L('다른 길이 필요해요. 한 수 무르기를 눌러 보세요.');
      else if (next !== undefined) {
        cells[next].style.boxShadow = 'inset 0 0 0 4px #bc4d10';
        status.textContent = L('다음 걸음') + '  ' + (next + 1);
      }
    });
    button(controls, L('처음부터'), () => { path.length = 1; update(); });
    button(body, L('공예 여행'), trip, true);

    function update() {
      const done = path.length === route.length;
      const stuck = !done && !route.some(i => canStep(yard, path, i));
      undo.disabled = path.length === 1;
      hint.disabled = done || stuck;
      cells.forEach((b, i) => {
        if (!b) return;
        const index = path.indexOf(i);
        const current = i === path.at(-1);
        b.disabled = !canStep(yard, path, i);
        b.style.background = current ? '#155444' : index >= 0 ? '#b7d5c2' : b.disabled ? '#d8cbb7' : '#ffdb88';
        b.style.color = current ? 'white' : '#342412';
        b.style.boxShadow = '';
        b.textContent = index >= 0 ? index + 1 : i === route.at(-1) ? '⚑' : '🏺';
        const label = current ? '현재 위치' : i === route.at(-1) ? '출구' : '장독';
        b.setAttribute('aria-label', L(label) + ' ' + (i + 1));
      });
      status.textContent = done ? L('장독길을 완성했어요!') : stuck ? L('길이 막혔어요. 한 수 무르기로 돌아가세요.')
        : L('지나온 칸') + ' ' + path.length + '/' + route.length;
      if (done && finishWalk(kept, yard, path)) K.save();
    }
    update();
  }

  home();
  return handle;
}
