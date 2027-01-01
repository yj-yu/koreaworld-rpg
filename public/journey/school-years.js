import { read } from '../app-ext/regional/lookup.js';
import { button, element, openDirectory, select, tr } from './directory-controls.js';
import { englishSite } from './heritage-directory-core.js';
import { albumIndex, schoolPage, filterYears, yearChoices } from './school-years-core.js';

const source = new URL('./school-years/index.json', import.meta.url);
const place = value => window.__i18n?.on ? englishSite(value, window.__i18n) : value;
const pageSize = 5;

function options(box, values) {
  box.replaceChildren();
  for (const [value, label] of values) element('option', box, label).value = value;
}

function display(root, index, view) {
  const { dialog, status, controller } = view;
  const levels = [tr('초등학교'), tr('중학교'), tr('고등학교')];
  const progress = element('div', root, null, 'md-bar');
  element('strong', progress, tr('여행한 지역') + ' ' + index.collected.size + ' / ' + index.count);
  const badge = element('span', progress);
  const filters = element('div', root, null, 'md-filters');
  const province = select(filters, Array.from(index.regions.keys(), key => [key, place(key)]));
  province.setAttribute('aria-label', tr('도 선택'));
  province.value = index.start.province;
  const town = select(filters, [['', tr('시군 선택')]]);
  const decade = select(filters, [['0', tr('모든 연대')]]);
  const level = select(filters, [['-1', tr('모든 학교급')], ...levels.map((label, i) => [i, label])]);
  const section = element('div', root);
  let active, page, offset, matches;

  function timeline() {
    section.replaceChildren();
    const bar = element('div', section, null, 'md-bar');
    const end = Math.min(offset + pageSize, matches.length);
    const range = end ? (offset + 1) + '-' + end + ' / ' : '';
    element('strong', bar, tr('폐교 기록') + ' ' + range + matches.length);
    if (!end) {
      element('p', section, tr('선택한 조건에 맞는 기록이 없습니다.'));
      return;
    }
    if (matches[0][0] !== matches.at(-1)[0]) {
      button(bar, tr('연도 맞히기'), challenge);
    }
    for (let i = offset; i < end; i++) {
      const [year, name, grade, ref] = matches[i];
      const line = element('div', section, null, 'school-line');
      element('strong', line, year);
      const entry = element('div', line);
      element('b', entry, place(name));
      element('small', entry, levels[grade] + ' / ' + tr('자료 기준일') + ' ' + page.dates[ref]);
    }
    if (matches.length <= pageSize) return;
    const pager = element('div', section, null, 'md-actions');
    const step = delta => {
      offset += delta;
      timeline();
      section.scrollIntoView({ block: 'nearest' });
      section.focus({ preventScroll: true });
    };
    button(pager, tr('이전'), () => step(-pageSize)).disabled = !offset;
    button(pager, tr('다음'), () => step(pageSize)).disabled = end === matches.length;
  }

  function challenge() {
    const cards = yearChoices(matches);
    const earliest = cards.reduce((a,b) => a[0] < b[0] ? a : b);
    section.replaceChildren();
    element('p', section, tr('이 중 폐교 연도가 가장 이른 학교는 어디일까요?'));
    const choices = element('div', section, null, 'school-choices');
    const result = element('p', section);
    result.setAttribute('aria-live', 'polite');
    for (const row of cards) {
      button(choices, place(row[1]), () => {
        Array.from(choices.children).forEach((node, i) => {
          node.disabled = true;
          node.textContent = cards[i][0] + '  ' + place(cards[i][1]);
          if (cards[i] === earliest) node.classList.add('school-earliest');
        });
        const feedback = row === earliest ? tr('정답이에요') : tr('가장 이른 기록');
        result.textContent = feedback + ' ' + earliest[0] + ' ' + place(earliest[1]);
        again.focus();
      });
    }
    const bar = element('div', section, null, 'md-actions');
    button(bar, tr('연표로 돌아가기'), timeline);
    const again = button(bar, tr('다른 문제'), challenge);
    choices.firstChild.focus();
  }

  function apply() {
    if (!page) return;
    matches = filterYears(page.towns.get(town.value), Number(decade.value), Number(level.value));
    offset = 0;
    timeline();
  }

  function choose() {
    if (!page) return;
    const seen = index.collected.has(province.value + ' ' + town.value);
    badge.textContent = seen ? tr('도시 도장 있음') : tr('도시 도장 없음');
    const rows = page.towns.get(town.value);
    const decades = new Set(rows.map(([year]) => year - year % 10));
    options(decade, [['0', tr('모든 연대')], ...Array.from(decades, n => [n, n + '-' + (n+9)])]);
    level.value = '-1';
    apply();
  }

  async function load(preferred) {
    active?.abort();
    const request = active = new AbortController();
    const region = index.regions.get(province.value);
    page = matches = null;
    section.replaceChildren();
    badge.textContent = '';
    options(town, region.towns.map(name => [name, place(name)]));
    if (preferred) town.value = preferred;
    town.disabled = level.disabled = decade.disabled = true;
    status.hidden = false;
    status.textContent = tr('등록 자료 불러오는 중');
    try {
      const data = await read(new URL(region.page + '.json', source), request.signal, 12288);
      if (request.signal.aborted || !dialog.open) return;
      page = schoolPage(data, region);
      choose();
      town.disabled = level.disabled = decade.disabled = false;
      status.hidden = true;
    } catch {
      if (request.signal.aborted || !dialog.open) return;
      status.textContent = tr('등록 자료를 불러오지 못했습니다.');
      button(section, tr('다시 시도'), () => load(preferred));
    }
  }

  controller.signal.addEventListener('abort', () => active?.abort(), { once: true });
  province.onchange = () => load();
  town.onchange = choose;
  level.onchange = decade.onchange = apply;
  section.tabIndex = -1;
  return load(index.start.town);
}

export function openSchoolYears(_, cd) {
  const view = openDirectory('school-years', '옛 학교 연표', '등록 자료 불러오는 중');
  if (!view) return;
  const { dialog, status, controller } = view;
  const style = element('link', dialog);
  style.rel = 'stylesheet';
  style.href = new URL('./school-years.css', import.meta.url).href;
  element('small', dialog, tr('교육청이 보유한 폐교 자료입니다. 도시 도장은 시군 방문을 뜻합니다. 학교 위치와 출입 정보는 제공하지 않습니다.'));
  const root = element('div', dialog);
  async function open() {
    root.replaceChildren();
    status.textContent = tr('등록 자료 불러오는 중');
    try {
      const data = await read(source, controller.signal, 4096);
      if (!dialog.open) return;
      return display(root, albumIndex(data, cd?.core?.current?.id, cd?.core?.saved?.cities), view);
    } catch {
      if (!dialog.open) return;
      status.textContent = tr('등록 자료를 불러오지 못했습니다.');
      root.replaceChildren();
      button(root, tr('다시 시도'), open);
    }
  }
  return open();
}
