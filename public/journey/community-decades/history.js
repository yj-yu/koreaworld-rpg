import { button, element, openDirectory, select, tr } from '../directory-controls.js';
import { regions } from './regions.js';
import { checkPage, decade, questions } from './round.js';

const english = name => window.__i18n?.on ? window.__i18n.en(name) || name : name;
const labels = names => names.map(s => [s, s.split(' ').map(english).join(' ')]);
const period = i => String(decade(i)) + (window.__i18n?.on ? 's' : '년대');

export function openHistory(parent, district) {
  const help = tr('경로당 건립 시기를 맞혀 보세요. 공개 표본에 기록이 5건 이상인 읍면만 표시합니다.');
  const view = openDirectory('community-decades', '읍면 건립 연대 퀴즈', help);
  if (!view) return;
  const { dialog, controller, status } = view;
  parent.addEventListener('abort', () => dialog.close(), { once:true, signal:controller.signal });
  const css = element('link', dialog);
  css.rel = 'stylesheet';
  css.href = new URL('./history.css', import.meta.url).href;
  const form = element('div', dialog, null, 'md-filters');
  const picker = select(form, [['', tr('시도 선택')], ...labels(regions.map(r => r[0]))]);
  picker.className = 'md-search';
  const area = select(form, [['', tr('시군구 선택')]]);
  const town = select(form, [['', tr('읍면 선택')]]);
  const body = element('section', dialog);
  element('small', dialog, tr('전국마을회관및경로당표준데이터') + ' (2024-2026). ' +
    tr('일부 지역의 건립 기록입니다. 빈칸은 표본에 없는 시기입니다.'));
  let pending, page = [];
  controller.signal.addEventListener('abort', () => pending?.abort(), { once:true });
  picker.onchange = () => load('');
  area.onchange = chooseArea;
  town.onchange = start;
  picker.value = district.split(' ')[0];
  if (!picker.value) picker.value = '';
  load(district.slice(3));

  async function load(initial) {
    pending?.abort();
    page = [];
    area.length = town.length = 1;
    area.disabled = town.disabled = true;
    body.replaceChildren();
    const region = regions.find(([name]) => name === picker.value);
    if (!region) {
      status.textContent = help;
      return;
    }
    pending = new AbortController();
    const { signal } = pending;
    const active = () => !signal.aborted && dialog.open;
    status.textContent = tr('불러오는 중');
    try {
      const response = await fetch(region[2], { signal });
      if (!response.ok) throw new Error(String(response.status));
      const data = await response.json();
      if (!active()) return;
      try {
        page = checkPage(data, region);
      } catch (error) {
        window.dispatchEvent(new Event('koop:skew'));
        throw error;
      }
      const areas = [...new Set(page.map(r => r[0]))];
      for (const [name, label] of labels(areas)) element('option', area, label).value = name;
      area.disabled = false;
      area.value = areas.includes(initial) ? initial : areas[0];
      chooseArea();
    } catch {
      if (!active()) return;
      status.textContent = tr('건립 기록을 불러오지 못했습니다.');
      button(body, tr('다시 시도'), () => { if (active()) load(initial); });
    }
  }

  function chooseArea() {
    town.length = 1;
    const names = page.filter(r => r[0] === area.value).map(r => r[1]);
    for (const [name, label] of labels(names)) element('option', town, label).value = name;
    town.disabled = !names.length;
    if (names.length) town.value = names[0];
    start();
  }

  function start() {
    body.replaceChildren();
    status.textContent = help;
    form.style.display = '';
    const rows = page.filter(r => r[0] === area.value);
    const first = rows.find(r => r[1] === town.value);
    if (!first) return;
    const caption = tr('선택한 읍면부터 같은 시군구 내 세 문제를 풉니다.');
    element('p', body, caption);
    const play = button(body, tr('세 문제 시작'), () => {
      if (!dialog.open || !body.contains(play)) return;
      form.style.display = 'none';
      playRound(dialog, status, body, questions(rows, first), start);
    });
  }
}

function playRound(dialog, status, body, quiz, finish) {
  const prompts = {
    first:tr('가장 이른 건립 기록은 어느 연대일까요?'),
    last:tr('가장 최근 건립 기록은 어느 연대일까요?'),
    peak:tr('건립 기록이 가장 많은 연대는 언제일까요?'),
  };
  let score = 0;
  ask(0);

  function ask(index) {
    body.replaceChildren();
    const item = quiz[index];
    const place = item.row.slice(0, 2).map(english).join(' ');
    status.textContent = (index + 1) + '/3  ' + place;
    element('strong', body, prompts[item.kind]);
    const choices = element('div', body, null, 'history-choices');
    for (const option of item.options) {
      button(choices, period(option), () => {
        if (!dialog.open || !body.contains(choices)) return;
        if (item.answers.includes(option)) score++;
        showAnswer(index, option, place);
      });
    }
  }

  function showAnswer(index, chosen, place) {
    const item = quiz[index];
    body.replaceChildren();
    const correct = item.answers.includes(chosen);
    status.textContent = (correct ? tr('정답입니다!') : tr('다른 연대입니다.')) + '  ' +
      tr('맞힌 문제') + ' ' + score + '/' + (index + 1);
    element('strong', body, place + '  ' + item.answers.map(period).join(', '));
    element('div', body, prompts[item.kind] + '  ' + tr('내 선택') + ' ' + period(chosen));
    const stats = element('div', body, null, 'history-stats');
    const bins = item.row.slice(2);
    const maximum = Math.max(...bins);
    bins.forEach((count, i) => {
      const bar = element('div', stats, period(i), item.answers.includes(i) ? 'history-right' : '');
      element('span', bar).style.width = (count * 100 / maximum) + '%';
      element('strong', bar, count || '-');
    });
    const end = index + 1 === quiz.length;
    const next = button(body, end ? tr('지역 다시 고르기') : tr('다음 문제'), () => {
      if (!dialog.open || !body.contains(next)) return;
      if (end) finish();
      else ask(index + 1);
    });
  }
}
