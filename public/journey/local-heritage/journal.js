import { element, button, select, openDirectory, tr } from '../directory-controls.js';
import { englishSite } from '../heritage-directory-core.js';
import { filterRows, kinds, eras } from './catalog.js';
import { districtLoader, loadIndex } from './load.js';
import { eraPractice } from './practice.js';
import { openStewardship } from './steward.js';
import { openInterpretation } from './interpretation.js';

const nameOf = name => window.__i18n?.on ? englishSite(name, window.__i18n) : name;
const pageSize = 5;

function records(root, rows) {
  const form = element('form', root, null, 'md-filters');
  form.onsubmit = event => event.preventDefault();
  const query = element('input', form, null, 'md-search');
  query.type = 'search';
  query.placeholder = tr('향토유산 이름');
  query.setAttribute('aria-label', query.placeholder);
  const kind = select(form, [['', tr('모든 유형')], ...kinds.map((label, i) => [i, tr(label)])]);
  const era = select(form, [['', tr('모든 시대')], ...eras.map((label, i) =>
    [i, tr(label || '시대 미분류')]).filter(([i]) => rows.some(row => row[2] === i))]);
  const reset = button(form, tr('검색 초기화'), () => { form.reset(); refresh(); });
  reset.className = 'md-wide';
  const practice = element('div', root);
  const answers = element('div', root);
  const pages = element('div', answers, null, 'md-bar');
  const prev = button(pages, tr('이전'), () => { page--; render(); });
  const count = element('output', pages);
  count.setAttribute('aria-live', 'polite');
  const next = button(pages, tr('다음'), () => { page++; render(); });
  const list = element('div', answers);
  let page, results;
  function render() {
    const from = page * pageSize;
    prev.disabled = !page;
    next.disabled = from + pageSize >= results.length;
    count.textContent = results.length ? (from + 1) + ' - ' + Math.min(from + pageSize, results.length) +
      ' / ' + results.length : '0';
    list.replaceChildren();
    if (!results.length) element('p', list, tr('조건에 맞는 향토유산이 없습니다.'));
    for (const [name, type, period, date, reference] of results.slice(from, from + pageSize)) {
      const article = element('article', list);
      element('strong', article, nameOf(name));
      element('small', article, tr(kinds[type]) + ' / ' + tr(eras[period] || '시대 미분류'));
      element('small', article, tr('지정일') + ' ' + date + ' / ' + tr('자료 기준일') + ' ' + reference);
    }
  }
  function refresh() {
    page = 0;
    results = filterRows(rows, query.value, kind.value, era.value, nameOf);
    render();
  }
  form.oninput = refresh;
  refresh();
  eraPractice(practice, rows, nameOf, active => {
    answers.hidden = active;
    form.style.display = active ? 'none' : '';
  });
}

export function openJournal(province) {
  const view = openDirectory('local-heritage', '시군구 향토유산 수첩', '등록 자료 불러오는 중');
  if (!view) return;
  const { controller, dialog, status } = view;
  const load = districtLoader(controller.signal);
  element('small', dialog, tr('전국향토유산표준데이터 기준입니다. 사유지를 포함하며 관람 가능 여부는 알 수 없습니다.'));
  const stewardship = button(dialog, tr('보존 현장 시즌 열기'), () => { dialog.close(); openStewardship(province); });
  stewardship.className = 'md-switch';
  const interpretation = button(dialog, tr('해설'), () => { dialog.close(); openInterpretation(province); });
  interpretation.className = 'md-switch';
  const toolbar = element('div', dialog, null, 'md-filters');
  const content = element('div', dialog);
  function error(retry) {
    status.hidden = false;
    status.textContent = tr('등록 자료를 불러오지 못했습니다.');
    button(content, tr('다시 시도'), retry);
  }
  function loading() {
    content.replaceChildren();
    status.textContent = tr('등록 자료 불러오는 중');
    status.hidden = false;
  }
  async function init() {
    loading();
    let index;
    try {
      index = await loadIndex(controller.signal);
    } catch {
      if (dialog.open) error(init);
      return;
    }
    if (!dialog.open) return;
    const district = select(toolbar, index.map(([name,, total], i) => [i, nameOf(name) + ' (' + total + ')']));
    district.className = 'md-wide';
    district.setAttribute('aria-label', tr('시군구 선택'));
    const prefix = province === '전남' ? '전남광주' : province;
    district.selectedIndex = Math.max(0, index.findIndex(([name]) => name.split(' ')[0] === prefix));
    function change() {
      loading();
      load(index[district.selectedIndex], rows => {
        if (!dialog.open) return;
        status.hidden = true;
        records(content, rows);
      }, () => error(change));
    }
    district.onchange = change;
    change();
  }
  return init();
}
