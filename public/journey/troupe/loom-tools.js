import { button, element } from '../directory-controls.js';
import { palette } from './patchwork.js';
import { dyeName, threadDyes } from './loom.js';

export function inspectionText(t, spec, state, pick) {
  const target = spec.rows[state.picks.length];
  const comparison = target.toUpperCase() + ' / ' + pick.front.toUpperCase();
  if (pick.error === 'empty') return t('북에 감을 실이 부족합니다.', 'No thread left for this shuttle.');
  if (pick.error === 'changes') return t('실을 더 바꿀 수 없습니다.', 'No thread changes left.');
  if (pick.error === 'loose') {
    return t('실이 너무 길게 뜨는 칸 ', 'Excessive float at ') + pick.loose.map(i => i + 1).join(', ');
  }
  if (pick.error === 'colour') {
    return comparison + t(' / 다른 칸 ', ' / Mismatched columns ') + pick.mismatch.map(i => i + 1).join(', ');
  }
  return comparison + t(' / 이 줄을 짤 수 있습니다.', ' / Ready to weave.');
}

export function threadButtons(root, t, select) {
  const group = element('div', root, null, 'st-cabinet');
  const left = element('div', group, null, 'st-record');
  element('small', left, t('발판 번호 / 들리는 종광', 'Pedal / Raised shafts'));
  const rack = element('div', left, null, 'st-tools');
  const right = element('div', group, null, 'st-record');
  element('small', right, t('북에 감을 실 / 남은 양', 'Shuttle colour / Remaining'));
  const stock = element('div', right, null, 'st-tools');
  let active, colour, previous;
  const keys = threadDyes.map(c => {
    const b = button(stock, '', () => select(active, c));
    b.style.borderBottom = '5px solid ' + palette[c][2];
    return b;
  });
  return {
    update(spec, state, pedal, dye) {
      active = pedal;
      colour = dye;
      if (previous !== spec) {
        previous = spec;
        rack.replaceChildren();
        spec.pedals.forEach((_, i) => button(rack, '', () => select(i, colour)));
      }
      spec.pedals.forEach((mask, i) => {
        const raised = [];
        for (let j = 0; j < spec.count; j++) {
          const invert = spec.reverse && state.picks.length % 2 === 1;
          if (Boolean(mask & 1 << j) !== invert) raised.push(j + 1);
        }
        const b = rack.children[i];
        b.textContent = (i + 1) + ' / ' + raised.join(', ');
        b.setAttribute('aria-pressed', String(i === pedal));
        b.disabled = state.complete;
      });
      threadDyes.forEach((c, i) => {
        const b = keys[i];
        b.hidden = !spec.stock[c];
        b.disabled = state.complete || !state.stock[c];
        b.textContent = c.toUpperCase() + ' ' + t(...dyeName[c]) + ' / ' + state.stock[c];
        b.setAttribute('aria-pressed', String(dye === c));
      });
    },
  };
}
