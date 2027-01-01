import {element} from '../../directory-controls.js';
import {vessel} from './vessel.js';
import {lack} from './wheel.js';

function rowAt(svg, shape, event) {
  const rect = svg.getBoundingClientRect();
  if (rect.height <= 0 || event.clientX < rect.left || event.clientX > rect.right) return -1;
  const y = (event.clientY - rect.top) / rect.height * 240;
  const index = Math.round((y - 214 + shape.height) * (shape.target.length - 1) / shape.height);
  return index >= 0 && index < shape.target.length ? index : -1;
}

export function throwing(view, job, state, selected, title) {
  const {root, t, press, dispatch} = view;
  const {shape} = job;
  const {clay} = state;
  const short = lack(clay, shape.target);
  element('p', root, t('점선은 주문한 모양입니다. − 줄에서 + 줄로 흙 한 칸을 끌거나, 아래에서 두 줄을 차례로 누르세요.',
    'The outline is the order. Drag one unit of clay from a − row to a + row, or tap both rows in order below.'));
  const art = vessel(root, shape, clay, null, 0, title, selected);
  if (short) {
    art.classList.add('clay-selectable');
    let drag = null;
    art.onpointerdown = event => {
      if (!event.isPrimary || event.button !== 0) return;
      const from = rowAt(art, shape, event);
      if (from < 0) return;
      art.setPointerCapture(event.pointerId);
      drag = {id:event.pointerId, from};
    };
    art.onpointercancel = () => { drag = null; };
    art.onpointerup = event => {
      if (!drag || drag.id !== event.pointerId || !root.contains(art)) return;
      const {from} = drag;
      drag = null;
      const to = rowAt(art, shape, event);
      if (to < 0) return;
      if (to === from) dispatch({type:'choose', id:from}, 'row-' + from);
      else dispatch({type:'borrow', from, to}, 'row-' + to);
    };
  }
  const status = short === 0 ? t('점선과 꼭 맞아요. 초벌을 마치고 색을 입힙니다.',
    'A perfect fit. After the first firing, add colour.') :
    selected < 0 ? t('흙을 덜어 낼 줄을 고르세요.', 'Select the row to take clay from.') :
    t('선택한 줄', 'Selected row') + ' ' + (selected + 1) + ' / ' +
    t('흙을 받을 줄을 고르세요. 같은 줄을 누르면 선택을 풀어요.',
      'Choose a receiving row. Tap the same row to deselect.');
  element('p', root, status, 'clay-message').setAttribute('role', 'status');
  if (!short) return;
  const grid = element('div', root, null, 'clay-grid');
  for (const [i, value] of clay.entries()) {
    const delta = shape.target[i] - value;
    const mark = delta > 0 ? '+' + delta : delta < 0 ? String(delta) : '✓';
    const label = [t('흙 줄', 'Clay row') + ' ' + (i + 1), mark].join(' / ');
    const control = press(grid, label, {type:'choose',id:i}, 'row-' + i);
    control.setAttribute('aria-pressed', String(i === selected));
    control.disabled = selected < 0 ? value <= 2 : i !== selected && value >= 10;
  }
}
