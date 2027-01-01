import { workshop } from './yard-workshop.js';
import { openDirectory, element, button, select, tr } from '../../journey/directory-controls.js';
import { validate, nearest } from './yard-records.js';
import { names, round } from './yard-quiz.js';

const local = name => globalThis.__i18n?.on ? globalThis.__i18n.place?.(name) || name : name;
const areaName = area => area.split('|').map(local).join(' ');

export function openYard({ place, active, signal, map, release }) {
  if (!active()) return release();
  const view = openDirectory('yard-guide', '농기계 보유 기록', tr('불러오는 중'));
  if (!view) return release();
  const { dialog, status, controller } = view;
  controller.signal.addEventListener('abort', release, { once:true });
  signal.addEventListener('abort', () => dialog.close(), { once:true, signal:controller.signal });
  const body = element('div', dialog);
  const live = () => dialog.open && !signal.aborted && active();
  function action(parent, label, run) {
    const b = button(parent, label, () => {
      if (live() && dialog.contains(b)) run();
    });
    return b;
  }
  async function load() {
    body.replaceChildren();
    status.textContent = tr('불러오는 중');
    try {
      const url = new URL('../../data/country/yard-records.json', import.meta.url);
      const response = await fetch(url, { signal:controller.signal });
      if (!response.ok) throw Error('Yard data unavailable');
      const rows = validate(await response.json());
      if (live()) render(rows);
    } catch {
      if (!live()) return;
      body.replaceChildren();
      status.textContent = tr('농기계 자료를 불러오지 못했습니다.');
      action(body, tr('다시 시도'), load);
    }
  }
  function render(rows) {
    const row = rows.find(([x, z]) => x === place.x && z === place.z);
    const stock = row?.[4];
    status.textContent = row ? areaName(row[2])
      : tr('이곳과 연결할 수 있는 보유 기록이 없습니다.');
    if (row) element('small', status, tr('농기계 자료 기준일') + ' ' + row[3]);
    const bar = element('div', body, null, 'md-bar');
    const panel = element('section', body);
    const counts = stock && action(bar, tr('보유 대수'), inventory);
    const others = action(bar, tr('다른 임대소'), () => nearby(0));
    const game = stock && action(bar, tr('농작업 퀴즈'), quiz);
    element('small', body, tr('전국농기계임대정보표준데이터'));
    element('small', body, tr('게임 속 위치와 장비는 추정입니다. 현재 대여 가능 여부는 알 수 없습니다.'));
    const assignment = workshop({rows,place,action,panel,areaName,reset:()=>reset(counts)});
    if (stock) inventory();
    else nearby(0);

    function reset(selected) {
      for (const tab of bar.children) {
        tab.setAttribute('aria-pressed', String(tab === selected));
        tab.style.backgroundColor = tab === selected ? '#11635f' : '';
      }
      panel.replaceChildren();
      dialog.scrollTop = 0;
    }
    function inventory() {
      reset(counts);
      const practice = element('div',panel,null,'md-actions');
      action(practice,tr('농기계 배정 연습'),assignment);
      const garden = action(practice,tr('두 이랑 텃밭'),async () => {
        if (garden.disabled) return;
        garden.disabled = true;
        try {
          const url = new URL('../../uses/allotment/guide.js', import.meta.url);
          const { openGarden } = await import(url.href);
          if (live() && panel.contains(garden)) openGarden({ z:place.z, active:live, signal:controller.signal });
        } catch {
          if (live() && panel.contains(garden)) status.textContent = tr('텃밭을 열지 못했어요. 다시 시도해 주세요.');
        } finally {
          garden.disabled = false;
        }
      });
      for (const [i, value] of stock.entries()) {
        const line = element('div', panel, null, 'md-bar');
        action(line, tr(names[i]), () => nearby(i));
        element('strong', line, value == null ? tr('미기재') : String(value));
      }
      element('small', panel, tr('항목을 누르면 같은 종류를 보유한 다른 임대소가 나옵니다.'));
      if (stock.some(v => typeof v === 'string')) {
        element('small', panel, tr('더하기 기호로 나뉜 수치는 원자료 표기입니다.'));
      }
    }
    function nearby(category) {
      reset(others);
      const field = select(panel, names.map((name, i) => [String(i), tr(name)]));
      field.className = 'md-search md-switch';
      field.setAttribute('aria-label', tr('농기계 분류'));
      field.value = String(category);
      const list = element('div', panel);
      function update() {
        if (!live() || !panel.contains(field)) return;
        list.replaceChildren();
        element('small', list, tr('이 임대소에서 직선거리 순'));
        const choices = nearest(rows, place, Number(field.value));
        if (!choices.length) element('p', list, tr('다른 임대소 기록이 없습니다.'));
        for (const other of choices) {
          const item = element('article', list);
          const label = areaName(other.area);
          element('strong', item, label + ' / ' + (other.d / 1000).toFixed(1) + ' km');
          element('div', item, tr('보유 대수') + ' ' + other.value + ' / ' + other.date);
          if (map) action(item, tr('지도에 표시'), () => {
            map.dest = { x:other.x, z:other.z, label:label + ' ' + tr('농기계 임대소') };
            dialog.close();
          }).setAttribute('aria-label', tr('지도에 표시') + ' ' + label);
        }
      }
      field.onchange = update;
      update();
    }
    function quiz() {
      const questions = round(stock);
      let score = 0;
      ask(0);
      function ask(i) {
        reset(game);
        const { question, choices, answer } = questions[i];
        element('small', panel, (i + 1) + ' / ' + questions.length);
        element('p', panel, tr(question));
        const buttons = element('div', panel, null, 'md-filters');
        for (const choice of choices) action(buttons, tr(names[choice]), () => {
          buttons.remove();
          if (choice === answer) score++;
          const note = element('output', element('p', panel));
          note.setAttribute('aria-live', 'polite');
          element('strong', note, choice === answer ? tr('정답이에요') : tr('정답 확인'));
          element('small', note, tr(names[answer]) + ' / ' + tr('보유 대수') + ' ' + stock[answer]);
          if (i + 1 < questions.length) action(panel, tr('다음 문제'), () => ask(i + 1));
          else {
            element('p', panel, tr('맞힌 문제') + ' ' + score + ' / ' + questions.length);
            action(panel, tr('다시 풀기'), quiz);
          }
        });
      }
    }
  }
  return load();
}
