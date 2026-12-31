import { button, checkbox, element, navigation, openDirectory, select, tr } from './directory-controls.js';
import { englishSite, provinceLoader, types } from './heritage-directory-core.js';
import { exhibitionSites, exhibits } from './museum-heritage-core.js';

const size = 3;

export function openExhibits(parent, province, museum, options, en) {
  const view = openDirectory('museum-heritage', '전시관 주변 국가유산', '등록 자료 불러오는 중');
  if (!view) return;
  const { dialog, controller, status } = view;
  parent.addEventListener('close', () => dialog.close(), { once: true, signal: controller.signal });
  const active = () => parent.open && dialog.open;
  const go = fn => fn && ((...args) => {
    if (!parent.open) return;
    parent.close();
    fn(...args);
  });
  const actions = { mark: go(options.mark), travel: go(options.travel) };
  element('strong', dialog, en ? museum.en : museum.name);
  element('p', dialog, tr('같은 시군에서 전시관과 직선거리 200 m 초과, 5 km 이내인 국가유산입니다. 실제 통행이나 입장을 보장하지 않습니다.'));
  const content = element('div', dialog);
  const load = provinceLoader(controller.signal);
  function refresh() {
    if (!active()) return;
    content.replaceChildren();
    status.textContent = tr('등록 자료 불러오는 중');
    load(province, data => {
      if (!active()) return;
      const rows = exhibitionSites(data, province, museum, options.toXZ, s => englishSite(s, window.__i18n));
      if (!rows.length) {
        status.textContent = tr('조건에 맞는 국가유산이 없습니다.');
        return;
      }
      status.textContent = tr('유형마다 가장 가까운 한 곳을 보여 줍니다. 유형을 고르면 해당 장소를 모두 볼 수 있습니다.');
      render(content, dialog, rows, actions, en);
    }, () => {
      if (!active()) return;
      status.textContent = tr('등록 자료를 불러오지 못했습니다.');
      content.replaceChildren();
      const retry = button(content, tr('다시 시도'), () => {
        if (content.contains(retry)) refresh();
      });
    });
  }
  refresh();
}

function render(root, dialog, rows, actions, en) {
  const fields = element('div', root, null, 'md-filters');
  const counts = new Map();
  for (const row of rows) counts.set(row.type, (counts.get(row.type) || 0) + 1);
  const choices = [...counts].map(([type, n]) => [type, tr(types[type]) + ' (' + n + ')']);
  const picker = select(fields, [['', tr('유형별 한 곳')], ...choices]);
  const discovery = checkbox(fields, tr('발견 지점'));
  discovery.disabled = !rows.some(r => r.stamp);
  const paging = element('div', root, null, 'md-bar');
  const prev = button(paging, tr('이전'), () => draw(offset - size));
  const count = element('output', paging);
  count.setAttribute('aria-live', 'polite');
  const next = button(paging, tr('다음'), () => draw(offset + size));
  const list = element('div', root);
  let offset = 0;
  function draw(start) {
    const hits = exhibits(rows, picker.value, discovery.checked);
    if (start < 0 || (start && start >= hits.length)) return;
    offset = start;
    list.replaceChildren();
    const end = Math.min(start + size, hits.length);
    prev.disabled = !start;
    next.disabled = end === hits.length;
    count.textContent = end ? (start + 1) + ' - ' + end + ' / ' + hits.length : '0';
    if (!end) element('p', list, tr('조건에 맞는 국가유산이 없습니다.'));
    for (const row of hits.slice(start, end)) {
      const card = element('article', list);
      const name = en ? row.enName : row.name;
      element('strong', card, name);
      element('div', card, [tr(types[row.type]), en ? row.enDistrict : row.district,
        Math.round(row.distance) + ' m'].join(' / '));
      element('small', card, tr(row.stamp ? '발견 지점' : '목록만 제공') + ' / KHS ' + row.id);
      navigation(dialog, card, row, name, actions);
    }
  }
  picker.onchange = discovery.onchange = () => draw(0);
  draw(0);
}
