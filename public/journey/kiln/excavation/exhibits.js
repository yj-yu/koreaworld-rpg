import { labelOffice } from './labels.js';
import { button, element, select } from '../../directory-controls.js';
import { mark } from './joins.js';
import { catalogue as objects, arrangement, inventory, plan, themes, encodeExhibit, decodeExhibit } from './curation.js';
import { printShow } from './plinth.js';

const keys = [
  [['다른 가마터', 'Different grounds'], ['조각 수 차이 하나', 'One shard apart']],
  [['가운데 꽃잎 수 일치', 'Same central petal count'], ['조각 수 차이 둘 이상', 'At least two shards apart']],
  [['한 층 아래로', 'One layer deeper'], ['같은 가마터', 'Same grounds']],
];

function explain(t, theme, link) {
  const labels = keys[theme].map((key, i) => t(...key) + ' +' + link.bonuses[i]);
  if (link.bridge) labels.push(link.common.map(mark).join(' ') + ' +' + link.bridge);
  return labels.join(' / ');
}

function rules(parent, t) {
  const box = element('details', parent);
  element('summary', box, t('관람 동선과 주제별 점수', 'Visitor route and scoring'));
  element('p', box, t('앞줄은 왼쪽에서 오른쪽으로, 뒷줄은 오른쪽에서 왼쪽으로 걷습니다. 이웃한 두 작품에 같은 이음 표식이 있으면 하나당 1점, 최대 2점을 얻습니다.',
    'Read the top row from left to right and return along the bottom row. Each shared seam mark between consecutive works earns one point, up to two.'));
  element('p', box, t('가마터 순례에서는 다른 가마터로 이동할 때 2점, 조각 수가 하나 차이 나면 2점을 더합니다.',
    'Kiln pilgrimage awards two points for changing sites and two for a difference of one shard.'));
  element('p', box, t('꽃잎과 균열에서는 가운데 꽃잎 수가 같으면 3점, 조각 수가 둘 이상 차이 나면 2점을 더합니다.',
    'Petals and cracks awards three points for equal central petal counts and two for a gap of at least two shards.'));
  element('p', box, t('땅속의 시간에서는 다음 작품이 한 층 더 깊으면 4점, 같은 가마터라면 2점을 더합니다.',
    'Time beneath the soil awards four points for descending exactly one layer and two for staying at the same site.'));
  element('p', box, t('고정한 작품의 앞쪽을 비우려면 먼저 고정을 푸세요. 전시 순서를 보관하려면 초대 코드를 복사하세요.',
    'Unpin a work before removing anything ahead of it. Copy the invitation code to keep a display order.'));
}

function postcard(parent, t, items, theme) {
  const canvas = element('canvas', parent);
  printShow(canvas, t, items, theme);
  const save = element('a', parent, t('전시 엽서 저장', 'Save exhibition postcard'));
  save.download = 'moonware-exhibit.png';
  save.href = '#';
  save.onclick = () => { save.href = canvas.toDataURL('image/png'); };
}

function guestShow(parent, t) {
  const box = element('details', parent, null, 'kc-guest-show');
  element('summary', box, t('초대받은 전시 관람', 'Visit a guest exhibition'));
  element('p', box, t('받은 코드를 붙여 넣으세요. 관람한 출토품은 내 소장품에 추가되지 않습니다.',
    'Paste an invitation. Guest objects stay outside your collection.'));
  const field = element('textarea', box);
  field.maxLength = 1924;
  field.setAttribute('aria-label', t('받은 초대 코드', 'Guest invitation code'));
  const notice = element('output', box);
  const stage = element('div', box);
  button(box, t('전시 입장', 'Enter exhibition'), () => {
    const guest = decodeExhibit(field.value.trim());
    stage.replaceChildren();
    if (!guest) {
      notice.textContent = t('완성된 정규 출토품이 담긴 초대 코드를 확인하세요.',
        'Check the invitation for completed main collection objects.');
      return;
    }
    const { items, theme } = guest;
    const report = plan(items, theme);
    notice.textContent = t(...themes[theme]) + '   ' + report.points + ' / ' + report.peak;
    postcard(stage, t, items, theme);
    for (const [i, item] of items.entries()) {
      element('strong', stage, (i + 1) + '. ' + t(...item.name) + ' / ' + t(...item.origin));
      if (i) element('small', stage, explain(t, theme, report.links[i - 1]));
    }
  });
  button(box, t('관람 마치기', 'End visit'), () => {
    field.value = notice.textContent = '';
    stage.replaceChildren();
    box.open = false;
  });
}

export function exhibits(parent, t, shelf) {
  const panel = element('details', parent, null, 'kc-exhibits');
  const label = element('summary', panel);
  element('p', panel, t('정규 구역에서 복원한 출토품을 여섯 점까지 전시하세요. 작품 두 점을 차례로 선택하면 자리를 바꿉니다.',
    'Exhibit up to six restorations from the main grounds. Choose two objects in sequence to swap places.'));
  rules(panel, t);
  const theme = select(panel, themes.map((title, i) => [String(i), t(...title)]));
  theme.setAttribute('aria-label', t('특별전 주제', 'Exhibition theme'));
  const menu = element('div', panel, null, 'kc-tools');
  const rack = arrangement();
  const undo = button(menu, t('배치 무르기', 'Undo arrangement'), () => change(rack.undo()));
  const redo = button(menu, t('배치 되살리기', 'Redo arrangement'), () => change(rack.redo()));
  const clear = button(menu, t('전시대 비우기', 'Clear stands'), () => change(rack.clear()));
  const indicator = element('output', panel);
  indicator.setAttribute('aria-live', 'polite');
  const stage = element('div', panel, null, 'kc-plinths');
  const catalogue = element('details', panel, null, 'kc-kiln-list');
  catalogue.open = true;
  const heading = element('summary', catalogue);
  const cards = element('div', catalogue, null, 'kc-kiln-cards');
  guestShow(panel, t);
  labelOffice(panel, t, () => rack.items);
  let selected = -1;
  function change(changed) {
    if (!changed) return;
    selected = -1;
    render();
  }
  function choose(i) {
    if (selected < 0 || selected === i) {
      selected = selected === i ? -1 : i;
      render();
    } else change(rack.swap(selected, i));
  }
  function show(items) {
    stage.replaceChildren();
    const mode = Number(theme.value);
    const pinned = rack.pinned;
    const report = plan(items, mode, pinned);
    if (!report) {
      indicator.textContent = t('소장품 목록에서 첫 작품을 골라 보세요.', 'Choose your first object below.');
      return;
    }
    const absolute = pinned.length ? plan(items, mode).peak : report.peak;
    indicator.textContent = t('동선 점수 ', 'Route score ') + report.points +
      t(' / 고정 유지 최고 ', ' / Best with pins ') + report.peak +
      t(' / 전체 최고 ', ' / Overall best ') + absolute;
    postcard(stage, t, items, mode);
    if (report.hint) {
      const hint = button(stage, t('동선 힌트', 'Route hint'), () => {
        hint.textContent = t('교환 추천 ', 'Try swapping ') + (report.hint[0] + 1) + ' ↔ ' + (report.hint[1] + 1);
      });
    } else if (items.length > 1) {
      element('small', stage, t('현재 조건에서 최고점인 동선 수 ', 'Best routes under current constraints ') + report.count);
    }
    const list = element('div', stage, null, 'kc-kiln-cards');
    for (const [i, item] of items.entries()) {
      const card = element('div', list, null, 'kc-hammer');
      const frozen = pinned.includes(i);
      const key = button(card, (i + 1) + '. ' + t(...item.name), () => choose(i));
      key.setAttribute('aria-pressed', String(selected === i));
      key.disabled = frozen;
      if (i) element('small', card, i + ' → ' + (i + 1) + ' / ' + explain(t, mode, report.links[i - 1]));
      const controls = element('div', card, null, 'kc-tools');
      button(controls, frozen ? t('고정 풀기', 'Unpin') : t('위치 고정', 'Pin place'), () => change(rack.pin(i)));
      const remove = button(controls, t('전시에서 빼기', 'Remove from show'), () => change(rack.remove(i)));
      remove.disabled = pinned.some(at => at >= i);
    }
    const code = element('textarea', stage);
    code.readOnly = true;
    code.value = encodeExhibit(items, mode);
    code.setAttribute('aria-label', t('내 전시 초대 코드', 'My exhibition invitation'));
    code.onfocus = () => code.select();
  }
  function render() {
    label.textContent = t('출토품 특별전 ', 'Excavation special ') + shelf.size + ' / ' + objects.length;
    if (!panel.open) return;
    const entries = inventory(shelf.best);
    const items = rack.items;
    undo.disabled = !rack.canUndo;
    redo.disabled = !rack.canRedo;
    clear.disabled = !items.length;
    show(items);
    heading.textContent = t('소장품 목록 ', 'Objects ') + t(' / 전시 중 ', ' / On display ') + items.length + ' / 6';
    cards.replaceChildren();
    for (const item of entries) {
      const card = element('div', cards, null, 'kc-hammer');
      element('strong', card, t(...item.name));
      element('small', card, t(...item.origin) + t(' / 층 ', ' / Layer ') + (item.depth + 1));
      if (!item.game) {
        element('small', card, t('테두리 복원 필요', 'Restore this rim first'));
        continue;
      }
      element('small', card, t('꽃잎 ', 'Petals ') + (5 + item.index + item.depth) +
        t(' / 조각 ', ' / Shards ') + item.size + ' / ' + '★'.repeat(item.game.status.stars));
      element('small', card, item.marks.map(mark).join(' '));
      const shown = items.some(other => other.id === item.id);
      const add = button(card, shown ? t('전시 중', 'On display') : t('전시대에 놓기', 'Add to show'), () => change(rack.add(item)));
      add.disabled = shown || items.length === 6;
    }
  }
  theme.onchange = render;
  panel.ontoggle = render;
  render();
  return render;
}
