import { element, button, select, checkbox, openDirectory, navigation, tr } from './directory-controls.js';
import { provinces, types, nearestProvince, provinceLoader, englishSite, heritageRows, findHeritage } from './heritage-directory-core.js';

const PAGE_SIZE = 6;

function renderProvince(root, dialog, rows, options, province) {
  const english = !!window.__i18n?.on;
  const form = element('form', root, null, 'md-filters');
  form.onsubmit = e => e.preventDefault();
  const query = element('input', form, null, 'md-search');
  query.type = 'search';
  query.placeholder = tr('등록번호, 이름 또는 시군');
  query.setAttribute('aria-label', query.placeholder);
  const districts = new Map(rows.map(row => [row.district, english ? row.enDistrict : row.district]));
  const kinds = [...new Set(rows.map(row => row.type))].sort();
  const district = select(form, [['', tr('모든 시군')], ...[...districts].sort((a, b) => a[1].localeCompare(b[1]))]);
  const type = select(form, [['', tr('모든 유형')], ...kinds.map(k => [k, tr(types[k])])]);
  const stamp = checkbox(form, tr('발견 지점'));
  stamp.disabled = !rows.some(row => row.stamp);
  button(form, tr('검색 초기화'), () => { form.reset(); refresh(); });

  const paging = element('div', root, null, 'md-bar');
  const prev = button(paging, tr('이전'), () => { page--; render(); });
  const count = element('output', paging);
  count.setAttribute('aria-live', 'polite');
  const next = button(paging, tr('다음'), () => { page++; render(); });
  const list = element('div', root);
  let page = 0, matches = rows;
  function refresh() {
    page = 0;
    matches = findHeritage(rows, { province, query: query.value, district: district.value, type: type.value, stamp: stamp.checked });
    render();
  }
  function render() {
    list.replaceChildren();
    const start = page * PAGE_SIZE;
    prev.disabled = start === 0;
    next.disabled = start + PAGE_SIZE >= matches.length;
    count.textContent = matches.length ? (start + 1) + ' - ' + Math.min(start + PAGE_SIZE, matches.length) + ' / ' + matches.length : '0';
    if (!matches.length) element('p', list, tr('조건에 맞는 국가유산이 없습니다.'));
    for (const row of matches.slice(start, start + PAGE_SIZE)) {
      const node = element('article', list);
      const name = english ? row.enName : row.name;
      element('strong', node, name);
      const place = english ? row.enDistrict : row.district;
      element('div', node, [place, tr(types[row.type]), (row.distance / 1000).toFixed(1) + ' km'].join(' / '));
      element('small', node, tr(row.stamp ? '발견 지점' : '목록만 제공') + ' / KHS ' + row.id);
      navigation(dialog, node, row, name, options);
    }
  }
  form.oninput = refresh;
  render();
}

export function openHeritageDirectory(options, cd) {
  const view = openDirectory('heritage-directory', '지역 국가유산 찾기', '등록 자료 불러오는 중');
  if (!view) return;
  const { dialog, controller, status } = view;
  const toolbar = element('div', dialog, null, 'md-bar');
  const province = select(toolbar, provinces.map(([key, name]) => [key, window.__i18n?.on ? name : key]));
  province.setAttribute('aria-label', tr('모든 지역'));
  province.value = nearestProvince(options.cities, options.position, cd?.core?.cityAt);
  element('small', toolbar, tr('국가유산청 등록 자료') + ' / ' + tr('가까운 순'));
  element('small', dialog, tr('게임 속 위치입니다. 실제 출입 가능 여부는 확인되지 않았습니다.'));
  const local = button(dialog, tr('시군구 향토유산 수첩'), async () => {
    local.disabled = true;
    try {
      const { openJournal } = await import('./local-heritage/journal.js');
      if (dialog.open) openJournal(province.value);
    } catch {
      local.textContent = tr('향토유산 수첩 다시 시도');
    } finally {
      local.disabled = false;
    }
  });
  local.className = 'md-switch';
  const content = element('div', dialog);
  const load = provinceLoader(controller.signal);

  function refresh() {
    const key = province.value;
    status.hidden = false;
    status.textContent = tr('등록 자료 불러오는 중');
    content.replaceChildren();
    return load(key, data => {
      if (!dialog.open) return;
      if (data?.v !== 1) window.dispatchEvent(new Event('koop:skew'));
      const rows = heritageRows(data, key, options.position, options.toXZ, s => englishSite(s, window.__i18n));
      renderProvince(content, dialog, rows, options, key);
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
