import { button, element, select } from '../../directory-controls.js';
import { heights } from '../blueprint.js';
import { vessel } from '../vessel.js';
import { souvenir } from './grid.js';
import { postcard } from './panes.js';

export function keepsake(root, t, apply) {
  const art = element('div', root, null, 'kc-light-gift');
  element('strong', art, t('빛살 창 완성', 'Window complete'));
  const card = element('canvas', art);
  card.setAttribute('role', 'img');
  card.setAttribute('aria-label', t('물에 비친 빛살 창', 'Light window reflected in water'));
  const actions = element('div', art, null, 'kc-tools');
  const sky = select(actions, [['0', t('해 뜰 무렵', 'Dawn')], ['1', t('해 질 무렵', 'Dusk')]]);
  const download = element('a', actions, t('창 엽서 저장', 'Save window postcard'));
  download.download = 'moonware-window.png';
  element('p', art, t('아래 세 줄을 옆으로 밀어 위 세 줄과 포개 보세요. 네 칸마다 반복되는 띠는 마지막 칸을 바꿔 이음표를 만듭니다.',
    'Slide the lower three rows under the top three. If a band repeats after four cells, its last stamp changes to mark the seam.'));
  const preview = element('canvas', art);
  preview.setAttribute('role', 'img');
  preview.setAttribute('aria-label', t('포갠 빛살 무늬', 'Layered window motif'));
  const row = element('div', art, null, 'kc-tools');
  const choices = Array.from({ length: 8 }, (_, i) => [String(i), t('엇갈림 ', 'Offset ') + i]);
  const seam = select(row, choices);
  let game, marks, model;
  button(row, t('빛살 무늬 적용', 'Apply window motif'), () => {
    if (model) apply(model);
  });
  function design() {
    model = souvenir(game, marks, Number(seam.value));
    vessel(preview, { form: { height: heights[model.size] }, motif: model }, model.shape, [0, 0, 0], model.paint, 0);
  }
  function landscape() {
    postcard(card, marks, model.paint, sky.value === '1');
    download.href = card.toDataURL('image/png');
  }
  sky.onchange = landscape;
  seam.onchange = design;
  return round => {
    game = round.game;
    marks = round.marks;
    model = null;
    art.hidden = marks !== game.solution;
    if (art.hidden) {
      download.removeAttribute('href');
      return;
    }
    design();
    landscape();
  };
}
