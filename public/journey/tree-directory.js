import { element, button, select, checkbox, openDirectory, navigation, tr } from './directory-controls.js';
import { nearestProvince, provinceLoader, englishSite } from './heritage-directory-core.js';
import { treeProvinces, treeRows, treeSearch, treeWalk } from './tree-directory-core.js';

const PAGE = 5;

function present(root, dialog, rows, options, province) {
  const search = treeSearch(rows, value => englishSite(value, window.__i18n), province);
  const english = window.__i18n?.on;
  function choices(key, title) {
    const values = [...new Set(rows.map(r => r[key]))];
    const options = values.map(value => [value, english ? search.label(value) : value]);
    options.sort((a, b) => a[1].localeCompare(b[1]));
    return select(form, [['', tr(title)], ...options]);
  }

  const form = element('form', root, null, 'md-filters');
  form.onsubmit = event => event.preventDefault();
  const query = element('input', form, null, 'md-search');
  query.type = 'search';
  query.placeholder = tr('나무 종류, 시군 또는 마을');
  query.setAttribute('aria-label', query.placeholder);
  const district = choices('district', '모든 시군');
  const species = choices('species', '모든 나무');
  const order = select(form, [
    ['', tr('가까운 순')], ['age', tr('수령 높은 순')],
    ['height', tr('키 큰 순')], ['girth', tr('둘레가 큰 순')],
  ]);
  order.setAttribute('aria-label', tr('탐방 순서'));
  const nearby = checkbox(form, tr('주변 나무가 있는 곳'));
  nearby.disabled = !rows.some(row => row.near.length);
  button(form, tr('검색 초기화'), () => { form.reset(); refresh(); });
  const paging = element('div', root, null, 'md-bar');
  const prev = button(paging, tr('이전'), () => { page--; render(); });
  const count = element('output', paging);
  count.setAttribute('aria-live', 'polite');
  const next = button(paging, tr('다음'), () => { page++; render(); });
  const list = element('div', root);
  let page = 0, hits = rows;

  function card(row, fromStart) {
    const article = element('article', list);
    const name = english ? search.name(row) : row.name;
    element('strong', article, name);
    const distance = fromStart > 0 ? tr('첫 나무에서') + ' ' + fromStart + ' m'
      : (row.distance / 1000).toFixed(1) + ' km';
    element('div', article, [tr(row.use), distance].join(' / '));
    element('small', article, [
      tr('추정 수령') + ' ' + row.age + (english ? ' ' : '') + tr('년 전후'),
      tr('나무 높이') + ' ' + row.height + ' m',
      tr('줄기 둘레') + ' ' + row.girth + ' cm',
    ].join(' / '));
    navigation(dialog, article, row, name, options);
    if (fromStart == null && row.near.length) {
      button(article, tr('주변 나무 함께 보기'), () => showWalk(row))
        .setAttribute('aria-label', tr('주변 나무 함께 보기') + ' ' + name);
    }
  }

  function showWalk(row) {
    list.replaceChildren();
    paging.style.display = 'none';
    const back = button(list, tr('탐방 목록으로'), () => { render(); count.focus(); });
    element('small', list, tr('첫 나무에서 1.5 km 이내의 보호수입니다. 직선거리이며 실제 이동 경로와 다릅니다.'));
    for (const { tree, metres } of treeWalk(row)) card(tree, metres);
    back.focus();
    dialog.scrollTop = 0;
  }

  function render() {
    paging.style.display = '';
    list.replaceChildren();
    const start = page * PAGE;
    prev.disabled = start === 0;
    next.disabled = start + PAGE >= hits.length;
    count.textContent = hits.length ? (start + 1) + ' - ' + Math.min(start + PAGE, hits.length) + ' / ' + hits.length : '0';
    if (!hits.length) element('p', list, tr('조건에 맞는 보호수가 없습니다.'));
    for (const row of hits.slice(start, start + PAGE)) card(row);
  }

  function refresh() {
    hits = search.find({ query: query.value, district: district.value, species: species.value,
      order: order.value, nearby: nearby.checked });
    page = 0;
    render();
  }
  form.oninput = refresh;
  count.tabIndex = -1;
  render();
}

export function openTreeDirectory(options, cd) {
  const view = openDirectory('tree-directory', '보호수 탐방', '등록 자료 불러오는 중');
  if (!view) return;
  const { dialog, controller, status } = view;
  const toolbar = element('div', dialog, null, 'md-bar');
  const province = select(toolbar, treeProvinces.map(([key, name]) => [key, window.__i18n?.on ? name : key]));
  province.setAttribute('aria-label', tr('모든 지역'));
  province.value = nearestProvince(options.cities, options.position, cd?.core?.cityAt);
  element('small', toolbar, tr('산림청 보호수 자료 (2025년 말)'));
  element('small', dialog, tr('수령은 추정치이며 게임 속 나무의 위치와 모습은 다를 수 있습니다.'));
  element('small', dialog, tr('게임 속 위치입니다. 실제 출입 가능 여부는 확인되지 않았습니다.'));
  const content = element('div', dialog);
  const load = provinceLoader(controller.signal, fetch, treeProvinces);

  function refresh() {
    const key = province.value;
    status.hidden = false;
    status.textContent = tr('등록 자료 불러오는 중');
    content.replaceChildren();
    return load(key, data => {
      if (!dialog.open) return;
      if (data?.v !== 1) window.dispatchEvent(new Event('koop:skew'));
      present(content, dialog, treeRows(data, key, options.position, options.toXZ), options, key);
      status.hidden = true;
    }, () => {
      status.textContent = tr('등록 자료를 불러오지 못했습니다.');
      content.replaceChildren();
      button(content, tr('다시 시도'), refresh);
    });
  }
  province.onchange = refresh;
  return refresh();
}
