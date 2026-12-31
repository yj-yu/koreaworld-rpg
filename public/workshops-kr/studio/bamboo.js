import { bandsAt, boxFor, keepBands, shift } from './bands.js';
import { panel } from './panel.js';
import { craftTrip } from './trip.js';

const colours = ['#244478', '#ab392d', '#e5b63e', '#faf1cf', '#292921'];

// Numbers keep the puzzle readable without distinguishing the five colours.
function strip(el, parent) {
  const line = el(parent, 'div', '', 'display:flex;flex:1;min-width:0;background:#79532e;padding:2px;border-radius:4px');
  const cells = Array.from({ length: 5 }, () => el(line, 'span', '', 'flex:1;text-align:center;font:bold 15px/30px system-ui;box-shadow:inset 0 2px #ffffff36,inset 0 -3px #0002'));
  return digit => {
    cells.forEach((cell, x) => {
      const i = (x + 5 - Number(digit)) % 5;
      cell.style.background = colours[i];
      cell.style.color = i === 2 || i === 3 ? '#282517' : '#fff';
      cell.textContent = i + 1;
    });
  };
}

export function startStudio(K, place, valid, words, context) {
  const box = boxFor(place);
  if (!box || !valid()) return;
  const { L, kept } = K;
  const ui = panel(K, box, valid, '채상 무늬 맞추기');
  const { el, row, body, button, note, reset, handle } = ui;

  function home() {
    reset(L(box.title));
    const saved = bandsAt(kept, box);
    const art = el(body, 'div', '', 'max-width:240px;margin:auto;padding:6px;background:#976d36;border-radius:10px');
    for (const digit of saved || box.goal) strip(el, art)(digit);
    note(L(words));
    note(L('오색 대오리에서 착안한 게임이에요. 실제 채상 제작법과는 달라요.'));
    button(body, L('채상 무늬 맞추기'), () => play(false), true);
    if (saved) button(body, L('내 무늬 만들기'), () => play(true), true);
    button(body, L('공예 여행'), () => craftTrip(K, place, context, ui, home), true);
  }

  function play(free) {
    reset(L(box.title));
    const start = free ? bandsAt(kept, box) : box.start;
    let code = start;
    const paired = !free && box.paired;
    if (!free) {
      note(L('각 줄의 맨 왼쪽 숫자를 순서대로 맞춰요.'));
      if (paired) note(L('바로 아래 줄은 반대로 움직여요. 맨 아래 줄은 혼자 움직여요.'));
    }
    const history = [];
    const status = note('');
    status.setAttribute('aria-live', 'polite');
    const rows = Array.from({ length: 5 }, (_, i) => {
      const line = row(body);
      line.style.marginBottom = '4px';
      const arrow = delta => {
        const b = button(line, delta < 0 ? '←' : '→', () => {
          if (history.length === 50) history.shift();
          history.push(code);
          code = shift(code, i, delta, paired);
          update();
        });
        b.style.minWidth = '44px';
        b.setAttribute('aria-label', (i + 1) + ' ' + L(delta < 0 ? '한 칸 왼쪽' : '한 칸 오른쪽'));
      };
      arrow(-1);
      const draw = strip(el, line);
      arrow(1);
      return draw;
    });
    const footer = row(body);
    const undo = button(footer, L('한 수 무르기'), () => {
      code = history.pop() || code;
      update();
    });
    button(footer, L('처음부터'), () => { code = start; history.length = 0; update(); });
    const save = button(body, L(bandsAt(kept, box) ? '이전 작품 교체' : '작품장에 보관'), () => {
      if (keepBands(kept, box, code)) {
        K.save();
        home();
      }
    }, true);
    button(body, L('공방으로'), home, true);
    function update() {
      rows.forEach((draw, i) => draw(code[i]));
      undo.disabled = !history.length;
      save.hidden = free ? code === start : code !== box.goal;
      status.textContent = free ? L('내 무늬 만들기') : L('본보기') + '  ' +
        [...box.goal].map((d, i) => (d === code[i] ? '✓' : '') + ((5 - Number(d)) % 5 + 1)).join('  ');
    }
    update();
  }
  home();
  return handle;
}
