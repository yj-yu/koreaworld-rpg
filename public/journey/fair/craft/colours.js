import {element} from '../../directory-controls.js';
import {mix, pigment, slips} from './glaze.js';
import {vessel} from './vessel.js';

export function paints(t) {
  return [
    t('솔잎 빛', 'Pine'), t('남빛', 'Indigo'), t('미색', 'Cream'),
    t('옥빛', 'Jade'), t('물안개 빛', 'Mist'), t('봄볕 빛', 'Spring sun'),
  ];
}

export function motifs(t) {
  return [t('여섯 잎 꽃', 'Six petals'), t('잔물결 무늬', 'Ripples'), t('산봉우리 무늬', 'Mountains')];
}

function card(parent, label, marks) {
  const cell = element('div', parent, label);
  const chip = element('span', cell, null, 'clay-chip');
  chip.style.backgroundColor = pigment(marks);
  element('strong', cell, marks.join(' / '));
}

export function colouring(view, job, state, title) {
  const {root, t, press} = view;
  const {cups, motif} = state;
  const {request, shape} = job;
  const current = mix(cups);
  const palette = paints(t);
  element('p', root, t('숟가락마다 초록, 파랑, 크림의 세 값이 더해집니다. 주문과 같은 세 값을 만드세요.',
    'Each spoon adds green, blue and cream marks. Match all three values on the order.'));
  vessel(root, shape, state.clay, current, motif, title);
  const swatches = element('div', root, null, 'clay-cards');
  card(swatches, t('주문 견본', 'Order swatch'), request.goal);
  card(swatches, t('내 유약', 'My glaze'), current);
  const remaining = request.capacity - cups.length;
  const full = current.every((n, i) => n === request.goal[i]);
  const label = full ? t('색이 맞았어요. 무늬를 골라 가마에 넣으세요.',
    'A colour match. Choose a motif and load the kiln.') :
    remaining ? t('남은 숟가락', 'Spoons left') + ' ' + remaining :
      t('그릇이 가득 찼어요. 한 수 취소로 마지막 색을 덜어 내세요.',
        'The bowl is full. Undo to remove the last spoon.');
  element('p', root, label, 'clay-message').setAttribute('role','status');
  if (cups.length) element('p', root, cups.map(id => palette[id]).join(' + '));
  if (remaining) {
    const tray = element('div', root, null, 'clay-grid');
    for (let i = 0; i < request.count; i++) {
      const info = palette[i] + '\n' + slips[i].join(' / ');
      const button = press(tray, info, {type:'add', id:i}, 'spoon-' + i);
      button.style.borderBottom = '5px solid ' + pigment(slips[i]);
    }
  }
  const rail = element('div', root, null, 'clay-grid');
  for (const [id, name] of motifs(t).entries()) {
    const option = press(rail, name, {type:'motif', id}, 'motif-' + id);
    option.setAttribute('aria-pressed', String(id === motif));
  }
}
