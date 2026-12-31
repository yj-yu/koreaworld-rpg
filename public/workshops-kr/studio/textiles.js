import { craftTrip } from './trip.js';
import { panel } from './panel.js';
import { studios, studioFor, threads, fibres, colours, swatch, threadAt, pass, undo, keepCloth, clothAt } from './weave.js';

const palette = studio => [colours[studio.yarn], '#234e72', '#ae473b'];
const labels = ['A', 'B', 'C'];

// The long warp threads remain visible ahead of the shuttle. Draw on input only.
function draw(canvas, studio, rows) {
  const c = canvas.getContext('2d');
  const paints = palette(studio);
  const count = studio.rows.length;
  const width = 32;
  const dy = 192 / count;
  c.fillStyle = '#493e36';
  c.fillRect(0, 0, 384, 192);
  for (let x = 0; x < width; x++) {
    c.fillStyle = paints[studio.warp[x % studio.warp.length]];
    c.fillRect(x * 12 + 2, 0, 8, 192);
    for (let y = 0; y < rows.length; y++) {
      const top = 192 - (y + 1) * dy;
      c.fillStyle = paints[threadAt(studio, rows, x, y)];
      c.fillRect(x * 12, top, 11, dy - 1);
      c.fillStyle = '#ffffff35';
      if ((x + y) % 2) c.fillRect(x * 12, top + 2, 11, 2);
      else c.fillRect(x * 12 + 2, top, 2, dy - 1);
    }
  }
}

export function startStudio(K, place, valid, words, context) {
  const studio = studioFor(place);
  if (!studio || !valid()) return;
  const { L, kept } = K;
  const ui = panel(K, studio, valid, '베틀 체험');
  const { el, row, body, button, note, reset, handle } = ui;
  const sample = (parent, s, rows, small = false) => {
    const canvas = el(parent, 'canvas', '', small ? 'width:84px' : 'width:min(100%,280px);display:block;margin:auto');
    canvas.width = small ? 192 : 384;
    canvas.height = small ? 96 : 192;
    if (small) canvas.getContext('2d').scale(.5, .5);
    canvas.setAttribute('aria-label', L(s.name) + ' / ' + L(fibres[s.yarn]));
    draw(canvas, s, rows);
    return canvas;
  };
  function home() {
    reset(L(fibres[studio.yarn]));
    const saved = clothAt(kept, studio);
    sample(body, studio, saved || studio.rows);
    note(L(words));
    note(L('연습용 줄무늬를 완성하면 자유롭게 실을 고를 수 있어요.'));
    button(body, L('본보기 따라 짜기'), () => weave(false), true);
    if (saved) button(body, L('내 무늬 짜기'), () => weave(true), true);
    button(body, L('직물 모음'), gallery, true);
    if (context) button(body, L('공예 여행'), () => craftTrip(K, place, context, ui, home), true);
  }
  function gallery() {
    const count = studios.filter(s => clothAt(kept, s)).length;
    reset(L('직물 모음') + '  ' + count + '/' + studios.length);
    for (const s of studios) {
      const line = row(body);
      line.style.minHeight = '66px';
      const info = el(line, 'div', '');
      el(info, 'strong', L(s.name));
      el(info, 'div', L(fibres[s.yarn]));
      const cloth = clothAt(kept, s);
      if (cloth) sample(line, s, cloth, true);
      else el(line, 'small', L('미완성'));
    }
    button(body, L('공방으로'), home, true);
  }
  function weave(free) {
    reset(L(free ? '내 무늬 짜기' : '본보기 따라 짜기'));
    let work = swatch(studio, '', free);
    const canvas = sample(body, studio, '');
    const strip = row(body);
    strip.style.gap = '1px';
    const paints = palette(studio);
    const guide = [...studio.rows].map(digit => {
      const n = el(strip, 'span', free ? '' : labels[digit], 'text-align:center;flex:1;line-height:24px;font-size:12px');
      return n;
    });
    const hint = note('');
    hint.setAttribute('aria-live', 'polite');
    const choices = row(body);
    const buttons = threads.map((name, i) => {
      const b = button(choices, labels[i] + ' ' + L(name), () => {
        const next = pass(studio, work, i);
        if (!next) {
          hint.textContent = L('본보기의 다음 실을 확인하세요.') + ' ' + labels[work.next];
          return;
        }
        work = next;
        update();
      });
      b.style.flex = '1';
      b.style.borderTop = '7px solid ' + paints[i];
      return b;
    });
    const back = button(body, L('한 줄 풀기'), () => {
      work = undo(studio, work);
      update();
    });
    const save = button(body, L(clothAt(kept, studio) ? '이전 작품 교체' : '작품장에 보관'), () => {
      if (!keepCloth(kept, studio, work)) return;
      K.save();
      gallery();
    }, true);
    function update() {
      const at = work.rows.length;
      draw(canvas, studio, work.rows);
      guide.forEach((n, i) => {
        const value = free ? work.rows[i] : studio.rows[i];
        n.style.background = paints[value] || '#e5ddcb';
        n.style.color = value === '0' ? '#30271d' : 'white';
        n.textContent = labels[value] || '';
        n.style.boxShadow = at === i ? 'inset 0 0 0 2px #dc8c18' : '';
        n.style.opacity = i > at ? '.65' : '1';
      });
      const direction = work.right ? '북을 오른쪽으로' : '북을 왼쪽으로';
      hint.textContent = at + '/' + studio.rows.length + ' ' + (work.done ? L('천을 다 짰어요.') : L(direction));
      for (const b of buttons) b.disabled = work.done;
      back.disabled = !at;
      save.style.display = work.done ? 'block' : 'none';
    }
    update();
  }
  home();
  return handle;
}
