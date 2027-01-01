import { planner } from './session.js';
import { active, boardChoices, clock } from './routing.js';
import { teach } from './tutorial.js';
import { styles } from './style.js';
import {
  button, comparison, departures, el, explain, history, lineName, mapPanel, overview, priorities,
  report, routeName, seconds, timetable
} from './views.js';

const tabs = {
  departures: ['지금 출발', 'Departures'],
  compare: ['경로 비교', 'Compare'],
  timetable: ['시간표', 'Timetable']
};

export function mount({ root, level, en, data, save, finish, exit, hold }) {
  const t = pair => pair[en ? 1 : 0];
  const game = planner(level, hold, data, save);
  const { board } = game.state;
  let running = true;
  let panel = 'departures';
  let preview = 0;
  let hint = null;
  let stopLesson = null;

  const style = el('style', '', styles);
  const container = el('div', 'tt-host');
  const shell = el('section', 'ts-transfer');
  const story = el('div', 'tt-story');
  const time = hold ? t(['버스 30초 지연', 'Bus held 30s']) : t(['버스 정시 도착', 'On-time bus']);
  story.append(el('p', 'tt-sub', t(['가상의 노선과 추정 시각', 'Fictional routes and estimated times']) + ' / ' + time),
    el('p', '', t(board.story)));
  if (game.practice) {
    if (data?.v > 1) window.dispatchEvent(new Event('koop:skew'));
    story.append(el('p', 'tt-warn', t(['기존 경로를 읽을 수 없어 이번 판은 연습으로만 진행해요.',
      'Saved route unreadable. This round is practice only.'])));
  }
  const position = el('div', 'tt-position');
  const controls = el('div', 'tt-buttons');
  const status = el('div', 'tt-feedback');
  status.setAttribute('role', 'status');
  status.setAttribute('aria-atomic', 'true');
  const layout = el('div', 'tt-layout');
  const nav = el('div', 'tt-buttons');
  shell.append(story, position, controls, status, nav, layout);
  container.append(shell);
  root.replaceChildren(style, container);

  function focus(key) {
    const btn = [...shell.querySelectorAll('button')].find(node => node.dataset.action === key && !node.disabled);
    if (btn) btn.focus({ preventScroll: true });
    else controls.querySelector('button:not(:disabled)')?.focus({ preventScroll: true });
  }

  function render(message = '', target = null, warning = false) {
    const { state } = game;
    position.replaceChildren(overview(state, t));
    const undo = button('undo', t(['되돌리기', 'Undo']));
    undo.disabled = !game.depth;
    controls.replaceChildren(undo, button('learn', t(['연습', 'Practice'])));
    if (!game.result) controls.append(hint ? button('apply', t(['힌트 실행', 'Use hint']), 'tt-primary')
      : button('hint', t(['힌트', 'Hint'])));
    controls.append(button('exit', t(['목록', 'Hub'])));
    nav.replaceChildren();
    const highlight = [];
    let view;
    if (game.result) {
      view = report(game, t);
      target = game.practice ? 'exit' : 'finish';
    } else {
      for (const [id, name] of Object.entries(tabs)) {
        const tab = button(id, t(name));
        tab.setAttribute('aria-pressed', String(panel === id));
        nav.append(tab);
      }
      if (panel === 'compare') {
        const selected = game.alternatives()[preview];
        if (selected) highlight.push(...selected.path.map(key => Number(key.split('.')[0])));
        view = comparison(game, preview, t);
      } else if (panel === 'timetable') {
        view = timetable(state, t);
      } else {
        if (hint && hint !== 'undo') highlight.push(Number(hint.split('.')[0]));
        view = departures(state, hint, t);
        if (!game.alternatives().length && !warning && !hint) {
          message = t(['기한에 맞는 경로가 없어요. 한 수 되돌려 보세요.', 'No route meets the deadline. Undo one step.']);
          warning = true;
        }
      }
    }
    status.classList.toggle('tt-warn', warning);
    status.textContent = message;
    const side = mapPanel(state, highlight, t);
    if (!game.result) side.append(history(state, t));
    layout.replaceChildren(side, view);
    if (target) focus(target);
  }

  function resetView() {
    panel = 'departures';
    hint = null;
    preview = 0;
  }

  function suggest() {
    panel = 'departures';
    hint = game.hint();
    if (hint === 'undo') {
      render(t(['이 경로에서는 늦어요. 한 수 되돌리세요.', 'This route arrives late. Undo one step.']), 'apply');
      return;
    }
    const { leg } = boardChoices(game.state).find(c => c.leg.key === hint);
    const label = [t(priorities[game.priority]), lineName(leg.edge, t), clock(board, leg.depart),
      t(board.stops[leg.edge.to].name)].join(' / ');
    render(label, 'apply');
  }

  function travel(key) {
    const before = game.state.traveler;
    const result = game.choose(key);
    if (result.errors) {
      render(result.errors.map(code => explain(code, t)).join(' '), 'go-' + key, true);
      return;
    }
    resetView();
    const { leg } = result;
    const handover = !game.result && game.state.traveler !== before;
    const summary = [routeName(board, leg.edge, t), clock(board, leg.arrive)];
    if (leg.delay) summary.push('+' + seconds(leg.delay, t));
    if (handover) summary.push(t(['이제 B의 경로를 정하세요.', 'Now plan for B.']));
    render(summary.join(' / '), 'hint');
  }

  function click(event) {
    const btn = event.target.closest('button');
    if (!running || stopLesson || !btn || !shell.contains(btn) || btn.disabled) return;
    const key = btn.dataset.action;
    if (key === 'exit') {
      cleanup();
      exit();
    } else if (key === 'finish' && game.result && !game.practice) {
      cleanup();
      finish(game.result);
    } else if (key === 'learn') {
      stopLesson = teach(container, t, () => {
        if (!running) return;
        stopLesson = null;
        container.replaceChildren(shell);
        focus('learn');
      });
    } else if (key === 'undo' || (key === 'apply' && hint === 'undo')) {
      game.undo();
      resetView();
      render(t(['한 구간 되돌렸어요.', 'One leg undone.']), 'undo');
    } else if (key === 'hint') suggest();
    else if (key === 'apply' && hint) travel(hint);
    else if (key.startsWith('go-')) travel(key.slice(3));
    else if (Object.hasOwn(tabs, key)) {
      resetView();
      panel = key;
      const name = t(board.stops[active(game.state).stop].name);
      render(t(tabs[key]) + ' / ' + name, key);
    } else if (key === 'prev' || key === 'next') {
      preview += key === 'prev' ? -1 : 1;
      const last = preview + 1 === game.alternatives().length;
      render(t(['경로', 'Route']) + ' ' + (preview + 1), last ? 'prev' : !preview ? 'next' : key);
    } else if (key.startsWith('sort-')) {
      const sort = key.slice(5);
      game.sortBy(sort);
      preview = 0;
      render(t(['힌트 기준', 'Hint priority']) + ' / ' + t(priorities[sort]), key);
    } else if (key === 'take') {
      travel(game.alternatives()[preview].path[0]);
    }
  }

  function cleanup() {
    running = false;
    stopLesson?.();
    shell.removeEventListener('click', click);
  }
  shell.addEventListener('click', click);
  render();
  return cleanup;
}
