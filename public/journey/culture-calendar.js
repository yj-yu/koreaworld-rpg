import { read } from '../app-ext/regional/lookup.js';
import { button, element, navigation, openDirectory, select, tr } from './directory-controls.js';
import { englishSite } from './heritage-directory-core.js';
import { calendarCounts, calendarRegions, calendarYears } from './culture-calendar-core.js';

const source = new URL('./culture-months.json', import.meta.url);
const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

function showCalendar({ dialog }, root, { districts, nearest }, options) {
  const en = !!window.__i18n?.on;
  const place = name => en ? englishSite(name, window.__i18n) : name;
  const controls = element('div', root, null, 'md-filters');
  const regions = [...new Set([...districts.values()].map(d => d.region))];
  const province = select(controls, regions.map(name => [name, place(name)]));
  province.setAttribute('aria-label', tr('모든 지역'));
  province.value = nearest.region;
  const district = select(controls, [['', tr('모든 시군구')]]);
  const year = select(controls, [['', tr('모든 연도')]]);
  button(controls, tr('가까운 지역'), () => {
    province.value = nearest.region;
    changeProvince(nearest.name);
  });
  const summary = element('div', root, null, 'md-bar');
  const grid = element('div', root, null, 'culture-grid');
  const detail = element('div', root, null, 'culture-detail');
  detail.setAttribute('aria-live', 'polite');
  const location = element('div', root);

  function changeProvince(preferred) {
    district.replaceChildren();
    for (const { region, name } of districts.values()) {
      if (region === province.value) element('option', district, place(name)).value = name;
    }
    if (preferred) district.value = preferred;
    changeDistrict();
  }

  function changeDistrict() {
    const row = districts.get(district.value);
    year.replaceChildren();
    element('option', year, tr('모든 연도')).value = '';
    for (const n of calendarYears(row)) element('option', year, n).value = n;
    location.replaceChildren();
    if (row.target) {
      element('small', location, tr('이동 지점은 행사장이 아닌 도시 도장 기준점입니다.'));
      navigation(dialog, location, row.target, place(row.name), options);
    }
    draw();
  }

  function draw() {
    const row = districts.get(district.value);
    const [festivals, performances] = calendarCounts(row, Number(year.value));
    const maximum = Math.max(...festivals, ...performances);
    summary.replaceChildren();
    const captions = [tr('축제 시작일'), tr('공연 시작일')];
    for (const [i, values] of [festivals, performances].entries()) {
      const total = values.reduce((a,b) => a + b, 0);
      element('strong', summary, captions[i] + ' ' + (total || '-'), 'culture-series-' + i);
    }
    grid.replaceChildren();
    const cells = [];
    let peak = 0;
    for (let i = 0; i < 12; i++) {
      const label = en ? months[i] : (i + 1) + '월';
      const cell = button(grid, label, () => activate(i));
      cells.push(cell);
      if (Math.max(festivals[i], performances[i]) === maximum) peak = i;
      cell.disabled = !(festivals[i] || performances[i]);
      for (const [j, value] of [festivals[i], performances[i]].entries()) {
        const bar = element('span', cell, value || '-', 'culture-series-' + j);
        bar.style.setProperty('--share', (100 * value / maximum) + '%');
      }
      cell.setAttribute('aria-label', [label, captions[0], festivals[i] || '-', captions[1], performances[i] || '-'].join(' '));
    }
    function activate(i) {
      cells.forEach((cell, j) => cell.setAttribute('aria-pressed', String(i === j)));
      const selected = year.value || calendarYears(row, i).join(', ');
      detail.textContent = (en ? months[i] : (i + 1) + '월') + ' / ' + tr('기록 연도') + ' ' + selected;
    }
    activate(peak);
  }
  province.onchange = () => changeProvince();
  district.onchange = changeDistrict;
  year.onchange = draw;
  changeProvince(nearest.name);
}

export function openCultureCalendar(options) {
  const view = openDirectory('culture-calendar', '지역 공연과 축제 기록', '등록 자료 불러오는 중');
  if (!view) return;
  const { controller, dialog, status } = view;
  const style = element('link', dialog);
  style.rel = 'stylesheet';
  style.href = new URL('./culture-calendar.css', import.meta.url).href;
  element('small', dialog, tr('2018년 1월부터 2026년 11월까지 등록된 시작일을 종류별로 셉니다. 같은 날은 한 번만 세며, 기록이 없으면 -로 표시합니다. 실제 개최 여부와 현재 일정은 알 수 없습니다.'));
  const root = element('div', dialog);
  async function load() {
    root.replaceChildren();
    status.textContent = tr('등록 자료 불러오는 중');
    try {
      const data = await read(source, controller.signal, 24576);
      if (!dialog.open) return;
      showCalendar(view, root, calendarRegions(data, options.cities, options.position), options);
      status.hidden = true;
    } catch {
      if (!dialog.open) return;
      status.textContent = tr('등록 자료를 불러오지 못했습니다.');
      root.replaceChildren();
      button(root, tr('다시 시도'), load);
    }
  }
  return load();
}
