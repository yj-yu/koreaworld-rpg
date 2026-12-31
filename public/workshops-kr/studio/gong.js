import { panel } from './panel.js';
import { craftTrip } from './trip.js';
import { finishRim, gongCount, gongFor, gongProgress, startRim, strike } from './rim.js';

export function startStudio(K, place, valid, words, context) {
  if (!gongFor(place) || !valid()) return;
  const { L, kept } = K;
  const ui = panel(K, place, valid, '방짜 징 빛맞추기');
  const { el, row, body, button, note, reset, handle } = ui;
  const progress = () => gongProgress(kept) + '/' + gongCount;
  function home() {
    reset(L('방짜 징 빛맞추기') + '  ' + progress());
    note(L(words));
    note(L('벽에 걸린 징 세 개를 본뜬 빛 퍼즐이에요.'));
    for (let i = 0; i < gongCount; i++) {
      const done = gongProgress(kept);
      const b = button(body, L('징') + ' ' + (i + 1) + (i < done ? ' ✓' : ''), () => play(i), true);
      b.disabled = i > done;
      if (b.disabled) b.style.opacity = '.5';
    }
    button(body, L('공예 여행'), () => craftTrip(K, place, context, ui, home), true);
  }

  function play(stage) {
    reset(L('징') + ' ' + (stage + 1));
    note(L('누른 칸과 양옆의 빛이 바뀌어요. 여덟 칸을 모두 밝히세요.'));
    const dial = el(body, 'div', '', 'position:relative;width:min(100%,256px);aspect-ratio:1;margin:auto;border-radius:50%;background:radial-gradient(#fff6c4,#d9a354 32%,#89542b 34%,#cc984a 60%,#65442c 68%,#daab60 69%)');
    const score = el(dial, 'strong', '', 'position:absolute;inset:40% 25%;display:grid;place-items:center;font-size:20px');
    score.setAttribute('aria-live', 'polite');
    let { mask, taps } = startRim(stage);
    const keys = Array.from({ length: 8 }, (_, i) => {
      const a = i * Math.PI / 4;
      const b = button(dial, '', () => {
        mask = strike(mask, i);
        taps ^= 1 << i;
        update();
      });
      b.style.cssText += ';position:absolute;transform:translate(-50%,-50%);border-radius:50%;padding:0;width:46px;height:46px;opacity:1;left:' +
        (50 + 37 * Math.sin(a)) + '%;top:' + (50 - 37 * Math.cos(a)) + '%';
      return b;
    });
    const status = note('');
    status.setAttribute('aria-live', 'polite');
    const controls = row(body);
    const hint = button(controls, L('다음 걸음'), () => {
      const next = keys.findIndex((_, i) => taps & (1 << i));
      if (next < 0) return;
      keys[next].style.outline = '3px solid #007d79';
      status.textContent = L('다음 걸음') + '  ' + (next + 1);
    });
    button(controls, L('처음부터'), () => {
      ({ mask, taps } = startRim(stage));
      update();
    });
    const next = button(body, L('다음 징'), () => play(stage + 1), true);
    button(body, L('공방으로'), home, true);

    function update() {
      let count = 0;
      keys.forEach((b, i) => {
        const dark = !!(mask & (1 << i));
        if (!dark) count++;
        b.style.background = dark ? '#3e322a' : '#fff6ba';
        b.style.color = dark ? '#fff' : '#503105';
        b.style.outline = '';
        b.disabled = !mask;
        b.textContent = (i + 1) + (dark ? ' ○' : ' ●');
        b.setAttribute('aria-label', (i + 1) + ' ' + L(dark ? '어두운 칸' : '밝은 칸'));
      });
      if (finishRim(kept, stage, mask)) K.save();
      score.textContent = count + '/8';
      status.textContent = mask ? '' : L('징을 모두 밝혔어요!') + ' ' + progress();
      next.hidden = !!mask || stage + 1 === gongCount;
      hint.disabled = !mask;
    }
    update();
  }

  home();
  return handle;
}
