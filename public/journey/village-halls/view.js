import { button, element, navigation, openDirectory, select, tr } from '../directory-controls.js';
import { stopFilter } from './stop-controls.js';
import { districts } from './catalog.js';
import { project, find } from './core.js';

const english = word => window.__i18n?.en?.(word) || word;
const display = label => window.__i18n?.on ? label.split(' ').map(english).join(' ') : label;
const title = hall => window.__i18n?.on ? hall.title : hall.short;

export function openVillageHalls(options) {
  const help = tr('내려받은 자료에서 확인한 일부 지역만 표시합니다. 건물 출입 안내가 아닙니다.');
  const view = openDirectory('village-halls', '마을회관 찾기', help);
  if (!view) return;
  const { dialog, status, controller } = view;
  const styles = element('link', dialog);
  styles.rel = 'stylesheet';
  styles.href = new URL('./view.css', import.meta.url).href;
  const region = element('div', dialog, null, 'md-filters');
  const picker = select(region, [['', tr('시군구 선택')], ...districts.map(([label, n]) =>
    [label, display(label) + ' (' + n + ')'])]);
  picker.className = 'md-search';
  const quiz = button(region, tr('읍면 건립 연대 퀴즈'), async () => {
    if (!dialog.open || quiz.disabled) return;
    quiz.disabled = true;
    try {
      const url = new URL('../community-decades/history.js', import.meta.url);
      const { openHistory } = await import(url.href);
      if (dialog.open) openHistory(controller.signal, picker.value);
    } catch {
      if (dialog.open) status.textContent = tr('건립 기록을 불러오지 못했습니다.');
    } finally {
      quiz.disabled = false;
    }
  });
  quiz.className = 'md-search';
  const body = element('section', dialog);
  let pending;
  controller.signal.addEventListener('abort', () => pending?.abort(), { once: true });
  picker.onchange = load;

  async function load() {
    if (!dialog.open) return;
    pending?.abort();
    body.replaceChildren();
    const choice = districts.find(([label]) => label === picker.value);
    if (!choice) {
      status.textContent = help;
      return;
    }
    pending = new AbortController();
    const { signal } = pending;
    const active = () => !signal.aborted && dialog.open;
    status.textContent = tr('불러오는 중');
    try {
      const response = await fetch(choice[2], { signal });
      if (!response.ok) throw Error('Missing district');
      const page = await response.json();
      if (!active()) return;
      const halls = project(page, choice, options.toXZ, english);
      status.textContent = help;
      results(dialog, body, halls, options, active, choice[0], signal);
    } catch {
      if (!active()) return;
      body.replaceChildren();
      status.textContent = tr('마을회관 자료를 불러오지 못했습니다.');
      button(body, tr('다시 시도'), () => { if (active()) load(); });
    }
  }
}

function results(dialog, body, halls, options, active, label, signal) {
  const form = element('form', body, null, 'md-filters');
  form.onsubmit = e => e.preventDefault();
  const search = element('input', form, null, 'md-search');
  search.type = 'search';
  search.maxLength = 64;
  search.placeholder = tr('회관 이름 또는 읍면동');
  search.setAttribute('aria-label', search.placeholder);
  const names = [...new Set(halls.map(h => h.town))].sort();
  const town = select(form, [['', tr('전체 읍면동')], ...names.map(n => [n, display(n)])]);
  const use = select(form, [['', tr('모든 유형')], ['0', tr('마을회관')], ['1', tr('경로당 겸용')]]);
  const age = select(form, [['', tr('건립 연도')], ['old', tr('2000년 이전')], ['new', tr('2000년부터')]]);
  button(form, tr('검색 초기화'), () => { form.reset(); stops.reset(); pivot(null); });
  const stops = stopFilter(body, { label, halls, signal, active, refresh });
  const note = element('div', body);
  const bar = element('div', body, null, 'md-bar');
  const prev = button(bar, tr('이전'), () => page(-1));
  const count = element('output', bar);
  count.setAttribute('aria-live', 'polite');
  const next = button(bar, tr('다음'), () => page(1));
  const list = element('div', body);
  element('small', body, tr('전국마을회관및경로당표준데이터'));
  const size = 4;
  let start = 0, origin, matches;

  function pivot(hall) {
    if (!active()) return;
    origin = hall;
    refresh();
    bar.scrollIntoView({ block: 'center' });
  }
  function refresh() {
    if (!active()) return;
    matches = find(halls, origin || options.position, {
      links: stops.current(), query: search.value, town: town.value, use: use.value, age: age.value,
    });
    start = 0;
    draw();
  }
  function page(step) {
    const offset = start + step * size;
    if (!active() || offset < 0 || offset >= matches.length) return;
    start = offset;
    draw();
  }
  function draw() {
    note.replaceChildren();
    if (origin) {
      element('div', note, tr('직선거리 기준') + ' / ' + display(origin.town) + ' ' + title(origin));
      button(note, tr('내 위치 기준'), () => pivot(null));
    } else {
      element('small', note, tr('내 위치에서 직선거리순'));
    }
    list.replaceChildren();
    prev.disabled = !start;
    next.disabled = start + size >= matches.length;
    count.textContent = matches.length ? (start + 1) + ' - ' + Math.min(start + size, matches.length) +
      ' / ' + matches.length : '0';
    if (!matches.length) element('p', list, tr('조건에 맞는 다른 회관이 없습니다.'));
    for (const { row, distance } of matches.slice(start, start + size)) {
      const card = element('article', list);
      const name = title(row), town = window.__i18n?.on ? row.local : row.town;
      element('strong', card, name);
      element('div', card, town + ' / ' + (distance / 1000).toFixed(1) + ' km');
      const type = row.shared ? tr('경로당 겸용') : tr('마을회관');
      const year = row.year ? tr('건립 연도') + ' ' + row.year : tr('건립 연도 미상');
      element('small', card, type + ' / ' + year);
      element('small', card, tr('자료 기준일') + ' ' + row.date);
      navigation(dialog, card, row, name + ' ' + town, options);
      stops.pins(card, row, options, dialog);
      if (halls.length > 1) {
        const compare = button(card, tr('이곳에서 거리 비교'), () => {
          if (active() && list.contains(card)) pivot(row);
        });
        compare.className = 'vh-compare';
        compare.setAttribute('aria-label', compare.textContent + ' ' + name + ' ' + town);
      }
    }
  }
  form.oninput = e => { if (!e.isComposing) refresh(); };
  search.oncompositionend = refresh;
  refresh();
}
