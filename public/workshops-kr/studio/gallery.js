import { panel } from './panel.js';
import { craftTrip } from './trip.js';
import { bestAt, complete, deal, galleryFor, recordPairs, reveal } from './pairs.js';

// Half widths from lip to foot. Draw the cards only when turned face up.
const shapes = [
  ['찻잔', [17, 17, 16, 13, 7, 7]],
  ['긴목병', [6, 4, 4, 4, 4, 6, 12, 14, 14, 12, 8]],
  ['달항아리', [8, 8, 14, 18, 19, 19, 17, 14, 8, 8]],
  ['접시', [21, 15, 8, 8]],
  ['매병', [6, 5, 7, 15, 16, 14, 10, 8, 7, 7, 9]],
  ['뚜껑 항아리', [5, 5, 16, 12, 17, 18, 17, 14, 11]],
];

function draw(canvas, id) {
  const ctx = canvas.getContext('2d');
  const widths = shapes[id][1];
  const top = 43 - 3.5 * (widths.length - 1);
  ctx.setTransform(2, 0, 0, 2, 0, 0);
  ctx.clearRect(0, 0, 48, 48);
  ctx.beginPath();
  widths.forEach((w, i) => ctx.lineTo(24 + w, top + i * 3.5));
  for (let i = widths.length - 1; i >= 0; i--) ctx.lineTo(24 - widths[i], top + i * 3.5);
  ctx.closePath();
  ctx.fillStyle = '#294c50';
  ctx.fill();
  ctx.fillStyle = '#dca552';
  ctx.fillRect(24 - widths[0], top, 2 * widths[0], 2);
}

export function startStudio(K, place, valid, words, context) {
  const gallery = galleryFor(place);
  if (!gallery || !valid()) return;
  const { L, kept } = K;
  const ui = panel(K, gallery, valid, gallery.title);
  const { el, body, button, note, reset, handle } = ui;
  const trip = () => craftTrip(K, place, context, ui, home);
  function home() {
    reset(L(gallery.title));
    note(L('전시관에서 만나는 그림 놀이예요. 그릇 그림은 게임용으로 만들었어요.'));
    const best = bestAt(kept, gallery);
    if (best) note(L('최소 시도 횟수') + ' ' + best);
    button(body, L('그릇 카드 섞기'), play, true);
    button(body, L('공예 여행'), trip, true);
  }

  function play() {
    const game = deal(gallery);
    reset(L(gallery.title));
    note(L('모양이 같은 그릇 두 개를 찾아보세요. 틀리면 다음 카드를 누를 때 다시 뒤집혀요.'));
    const status = note('');
    status.setAttribute('aria-live', 'polite');
    const grid = el(body, 'div', '', 'display:grid;gap:5px;grid-template-columns:repeat(' + (gallery.pairs === 3 ? 3 : 4) + ',minmax(0,1fr))');
    const cells = game.cards.map((id, i) => {
      const b = button(grid, '', () => {
        reveal(game, i);
        update();
      });
      b.style.cssText += ';padding:2px;min-height:58px;opacity:1';
      const back = el(b, 'span', i + 1);
      const canvas = el(b, 'canvas', '', 'width:min(100%,54px);height:auto;vertical-align:middle');
      canvas.width = canvas.height = 96;
      canvas.hidden = true;
      return { b, back, canvas, id };
    });
    const result = note('');
    result.setAttribute('aria-live', 'polite');
    button(body, L('공방으로'), home, true);
    button(body, L('공예 여행'), trip, true);

    function update() {
      let found = 0;
      cells.forEach(({ b, back, canvas, id }, i) => {
        const matched = !!(game.matched & (1 << i));
        const face = matched || game.first === i || game.second === i;
        if (matched) found++;
        if (face && canvas.hidden) draw(canvas, id);
        canvas.hidden = !face;
        back.hidden = face;
        b.disabled = matched;
        b.style.background = matched ? '#b5dcc7' : face ? '#ffdf9c' : '#e7dcc3';
        b.setAttribute('aria-label', (i + 1) + ' ' + L(face ? shapes[id][0] : '뒤집힌 카드'));
      });
      status.textContent = L('찾은 짝') + ' ' + found / 2 + '/' + gallery.pairs + ' / ' + L('시도 횟수') + ' ' + game.attempts;
      if (complete(game)) {
        if (recordPairs(kept, gallery, game)) K.save();
        result.textContent = L('모든 그릇을 찾았어요!') + ' ' + L('최소 시도 횟수') + ' ' + bestAt(kept, gallery);
      }
    }
    update();
  }
  home();
  return handle;
}
