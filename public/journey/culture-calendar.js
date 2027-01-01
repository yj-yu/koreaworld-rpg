import { read } from '../app-ext/regional/lookup.js';
import { button, element, navigation, openDirectory, select, tr } from './directory-controls.js';
import { englishSite } from './heritage-directory-core.js';
import { calendarCounts, calendarRegions, calendarYears, hasSpaces, spacesOnly } from './culture-calendar-core.js';

const source = new URL('./culture-months.json', import.meta.url);
const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

function showCalendar({ dialog, controller }, root, { districts, nearest }, options) {
  const en = !!window.__i18n?.on;
  // The translator may romanize a whole name and then each of its words.
  // Keep only labels for this dialog, never the facility rows or responses.
  let labels;
  function place(name) {
    if (!window.__i18n?.on) return name;
    if (!labels) labels = new Map();
    if (labels.has(name)) return labels.get(name);
    if (labels.size >= 96) labels.delete(labels.keys().next().value);
    const text = englishSite(name, window.__i18n);
    labels.set(name, text);
    return text;
  }
  const controls = element('div', root, null, 'md-filters');
  const regions = new Set();
  for (const row of districts.values()) regions.add(row.region);
  const province = select(controls, Array.from(regions, name => [name, place(name)]));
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
  let month = 1;
  const fair = button(root, tr('우리 동네 축제단'), async () => {
    if (!dialog.open || fair.disabled) return;
    fair.disabled = true;
    try {
      const { openFair } = await import('./fair/index.js');
      if (dialog.open && districts.has(district.value)) {
        openFair({ parent:dialog, districts, district:district.value, month, place, en });
      }
    } catch {
      fair.textContent = tr('우리 동네 축제단') + ' / ' + tr('다시 시도');
    } finally {
      fair.disabled = false;
    }
  });
  fair.id = 'open-district-fair';
  fair.style.cssText = 'width:100%;min-height:44px;background:#ffda87;color:#182331;font-weight:bold;margin:8px 0';
  const theatre = button(root, tr('순회 그림자극단'), async () => {
    if (!dialog.open || theatre.disabled) return;
    theatre.disabled = true;
    try {
      const { openTroupe } = await import('./troupe/index.js');
      if (dialog.open && district.value) {
        openTroupe({ parent: dialog, district: district.value, month, place, en });
      }
    } catch {
      theatre.textContent = tr('순회 그림자극단') + ' / ' + tr('다시 시도');
    } finally {
      theatre.disabled = false;
    }
  });
  theatre.id = 'open-shadow-troupe';
  theatre.style.cssText = 'width:100%;min-height:44px;margin-bottom:8px';
  const location = element('div', root);
  const toggle = button(root, tr('문화공간 기록'), toggleSpaces);
  const spaces = element('div', root);
  spaces.id = 'culture-spaces';
  spaces.setAttribute('aria-live', 'polite');
  toggle.setAttribute('aria-controls', spaces.id);
  toggle.setAttribute('aria-expanded', 'false');
  // These controls already use explicit English translations. Skip the
  // document observer's second pass through each newly inserted option.
  if (en) district.translate = year.translate = grid.translate = spaces.translate = false;
  let request, expanded = false, renderSpaces;
  controller.signal.addEventListener('abort', () => request?.abort(), { once: true });

  function collapse() {
    if (!expanded && !spaces.firstChild) return;
    expanded = false;
    request?.abort();
    request = undefined;
    toggle.setAttribute('aria-expanded', 'false');
    toggle.textContent = tr('문화공간 기록');
    spaces.replaceChildren();
  }

  async function toggleSpaces() {
    if (expanded) return collapse();
    const key = district.value;
    if (!dialog.open || !hasSpaces(key)) return;
    expanded = true;
    request = new AbortController();
    const { signal } = request;
    toggle.setAttribute('aria-expanded', 'true');
    toggle.textContent = tr('문화공간 기록 닫기');
    spaces.textContent = tr('등록 자료 불러오는 중');
    try {
      if (!renderSpaces) renderSpaces = (await import('./culture-spaces/view.js')).showSpaces;
      if (!signal.aborted && dialog.open) await renderSpaces(spaces, key, place, signal);
    } catch {
      if (signal.aborted || !dialog.open) return;
      collapse();
      spaces.textContent = tr('시설 정보를 불러오지 못했어요');
      toggle.textContent = tr('다시 시도');
    } finally {
      // A completed fetch can be released without dispatching another abort.
      if (request?.signal === signal) request = undefined;
    }
  }

  function changeProvince(preferred) {
    const selected = province.value, choices = document.createDocumentFragment();
    for (const { region, name } of districts.values()) {
      if (region === selected) element('option', choices, place(name)).value = name;
    }
    for (const name of spacesOnly) {
      if (!districts.has(name) && name.startsWith(selected + ' ')) {
        element('option', choices, place(name)).value = name;
      }
    }
    district.replaceChildren(choices);
    if (preferred) district.value = preferred;
    changeDistrict();
  }

  function changeDistrict() {
    const row = districts.get(district.value);
    year.replaceChildren();
    element('option', year, tr('모든 연도')).value = '';
    location.replaceChildren();
    collapse();
    toggle.hidden = !hasSpaces(district.value);
    fair.hidden = !row;
    year.disabled = !row;
    grid.style.display = row ? '' : 'none';
    if (!row) {
      summary.replaceChildren();
      grid.replaceChildren();
      detail.textContent = tr('이 지역의 월별 행사 기록은 없습니다.');
      return;
    }
    for (const n of calendarYears(row)) element('option', year, n).value = n;
    if (row.target) {
      element('small', location, tr('이동 지점은 행사장이 아닌 도시 도장 기준점입니다.'));
      navigation(dialog, location, row.target, place(row.name), options);
    }
    draw();
  }

  function draw() {
    const row = districts.get(district.value);
    if (!row) return;
    const [festivals, performances] = calendarCounts(row, Number(year.value));
    const maximum = Math.max(...festivals, ...performances);
    const captions = [tr('축제 시작일'), tr('공연 시작일')];
    const series = [festivals, performances];
    for (let i = 0; i < series.length; i++) {
      let total = 0;
      for (let j = 0; j < 12; j++) total += series[i][j];
      const label = summary.children[i] || element('strong', summary, null, 'culture-series-' + i);
      label.textContent = captions[i] + ' ' + (total || '-');
    }
    // Keep the twelve controls while changing dates and districts.
    const cells = grid.children;
    let peak = 0;
    for (let i = 0; i < 12; i++) {
      const label = en ? months[i] : (i + 1) + '월';
      const cell = cells[i] || button(grid, label, () => activate(i));
      if (Math.max(festivals[i], performances[i]) === maximum) peak = i;
      cell.disabled = !(festivals[i] || performances[i]);
      for (let j = 0; j < series.length; j++) {
        const value = series[j][i];
        const bar = cell.children[j] || element('span', cell, null, 'culture-series-' + j);
        bar.textContent = value || '-';
        bar.style.setProperty('--share', (100 * value / maximum) + '%');
      }
      cell.setAttribute('aria-label', [label, captions[0], festivals[i] || '-', captions[1], performances[i] || '-'].join(' '));
    }
    activate(peak);
  }
  function activate(i) {
    month = i + 1;
    const cells = grid.children;
    for (let j = 0; j < cells.length; j++) cells[j].setAttribute('aria-pressed', String(i === j));
    const selected = year.value || calendarYears(districts.get(district.value), i).join(', ');
    detail.textContent = (en ? months[i] : (i + 1) + '월') + ' / ' + tr('기록 연도') + ' ' + selected;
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
