import { button, el } from '../transfer/views.js';
import { boardSession, wayfinding } from './journal.js';
import { designer } from './designer.js';
import { floorPlan, who } from './map.js';
import { editor, exitName, explain, finishPanel, help, instruction, outcome, riderList, tracePanel } from './panels.js';
import { readSign, signKey } from './simulation.js';
import { style } from './style.js';

export function mount({ root, level, hold, en, data, save, finish, exit }) {
  const game = wayfinding(level, hold, data, save);
  return runBoard(root, en, game, finish, exit, false);
}

function runBoard(root, en, game, finish, exit, custom) {
  const t = pair => pair[en ? 1 : 0];
  const { hold } = game;
  let stopDesigner = null;
  const { board } = game;
  let passenger = Math.max(0, game.report.paths.findIndex(path => path.reason !== 'arrived'));
  let selected = blockingFork(game.report.paths[passenger]);
  let scope = 'all';
  let tracing = false;
  let cursor = 0;
  let hint = null;
  let running = true;

  function blockingFork(path) {
    if (board.forks.includes(path.node)) return path.node;
    return path.steps.filter(s => board.forks.includes(s.edge.from)).at(-1)?.edge.from ?? board.forks[0];
  }

  const shell = el('section', 'ts-signs');
  const banner = el('div', 'wf-note');
  const mode = hold ? t(['A는 30초 뒤 출발', 'A starts 30s late']) : t(['A는 정시 출발', 'A starts on time']);
  banner.append(el('p', 'wf-sub', t(['가상 환승역의 추정 이동 시간', 'Estimated times in a fictional station']) + ' / ' + mode),
    el('p', '', t(board.note)));
  if (game.practice) {
    if (data?.v > 1) window.dispatchEvent(new Event('koop:skew'));
    banner.append(el('p', 'wf-error', t(['배치 기록을 읽을 수 없어 연습으로 진행해요.',
      'Sign layout unreadable. Practice only.'])));
  }
  const studio = button('sandbox', t(['설계실', 'Design studio']));
  const controls = el('div', 'wf-buttons');
  const summary = el('div', 'wf-head');
  const riders = el('div', 'wf-people');
  const alert = el('p', 'wf-feedback');
  alert.setAttribute('role', 'status');
  alert.setAttribute('aria-atomic', 'true');
  const work = el('div', 'wf-layout');
  shell.append(banner, summary, controls, alert, riders, work, help(board, t));
  const css = el('style', '', style);
  root.replaceChildren(css, shell);

  function render(text = '', focus = null, warning = false) {
    const { paths, reached, done } = game.report;
    summary.replaceChildren(
      el('strong', '', t(['도착', 'Arrived']) + ' ' + reached + '/' + paths.length),
      el('span', 'wf-sub', t(['사용한 표지', 'Signs used']) + ' ' + game.signs.length + '/' + board.budget));
    if (!custom) summary.append(studio);
    const undo = button('undo', t(['되돌리기', 'Undo']));
    undo.disabled = !game.canUndo;
    controls.replaceChildren(undo, button('trace', tracing ? t(['배치', 'Layout']) : t(['발자취', 'Trace'])));
    if (!done) controls.append(hint ? button('apply', t(['힌트 실행', 'Use hint']), 'wf-primary') : button('hint', t(['힌트', 'Hint'])));
    controls.append(button('exit', custom ? t(['설계실', 'Studio']) : t(['목록', 'Hub'])));
    riders.replaceChildren(riderList(game, passenger, t));
    alert.classList.toggle('wf-error', warning);
    alert.textContent = text;
    const path = paths[passenger];
    const left = el('div', 'wf-side');
    left.append(floorPlan(game, selected, passenger, tracing ? cursor : path.steps.length, t),
      el('p', 'wf-sub', t(['가운데 숫자가 있는 버튼은 갈림길이에요. 눌러서 안내하세요.',
        'Tap a numbered fork button to set directions.'])),
      outcome(path, t));
    const right = tracing ? tracePanel(path, cursor, t) : done ? finishPanel(game, t, custom)
      : editor(game, selected, scope, readSign(hint), t);
    work.replaceChildren(left, right);
    if (focus) {
      const target = [...shell.querySelectorAll('button')].find(btn => btn.dataset.action === focus && !btn.disabled);
      const fallback = shell.querySelector('[data-action="fork-' + selected + '"]');
      (target || fallback)?.focus({ preventScroll: true });
    }
  }

  function reset() {
    tracing = false;
    hint = null;
    scope = 'all';
  }

  function selectWaiting() {
    const waiting = game.report.paths.filter(p => p.reason !== 'arrived');
    if (!waiting.length) return;
    const path = waiting.find(row => row.index === passenger) || waiting[0];
    passenger = path.index;
    selected = blockingFork(path);
  }

  function place(key) {
    const result = game.place(key);
    if (result.error) {
      render(explain(result.error, t), key.startsWith('clear') ? 'clear' : 'point-' + readSign(key).to, true);
      return;
    }
    const sign = readSign(key);
    const feedback = sign ? instruction(sign.node, sign.goal, sign.to, t) + ' ✓'
      : t(['이 갈림길의 표지를 지웠어요.', 'Fork cleared.']);
    reset();
    if (sign) selectWaiting();
    const focus = game.result ? game.practice ? 'exit' : 'finish' : 'fork-' + selected;
    render(feedback, focus);
  }

  function suggest() {
    reset();
    hint = game.hint();
    const sign = readSign(hint);
    let message;
    if (sign) {
      selected = sign.node;
      scope = sign.goal;
      message = instruction(selected, scope, sign.to, t);
    } else {
      selected = Number(hint.split('.')[1]);
      message = t(['먼저 표지를 지울 갈림길', 'Clear signs at fork']) + ' ' + (selected + 1);
    }
    render(message, 'apply');
  }

  function click(event) {
    const btn = event.target.closest('button');
    if (!running || stopDesigner || !btn || btn.disabled || !shell.contains(btn)) return;
    const key = btn.dataset.action;
    if (key === 'sandbox' && !custom) {
      const stage = el('div', 'wf-workspace');
      root.replaceChildren(css, stage);
      stopDesigner = designer({
        root: stage, level: board.level, t,
        resume() {
          if (!running) return;
          stopDesigner = null;
          root.replaceChildren(css, shell);
          studio.focus({ preventScroll: true });
        },
        play(customBoard, delay, back) {
          const trial = boardSession(customBoard, delay, null, () => {});
          return runBoard(stage, en, trial, back, back, true);
        }
      });
    } else if (key === 'exit') {
      cleanup();
      exit();
    } else if (key === 'finish' && game.result && !game.practice) {
      cleanup();
      finish(game.result);
    } else if (key === 'hint') suggest();
    else if (key === 'apply' && hint) place(hint);
    else if (key === 'undo') {
      game.undo();
      reset();
      selectWaiting();
      render(t(['마지막 배치를 되돌렸어요.', 'Last edit undone.']), 'undo');
    } else if (key.startsWith('fork-')) {
      reset();
      selected = Number(key.slice(5));
      render(t(['갈림길', 'Fork']) + ' ' + (selected + 1), key);
    } else if (key.startsWith('scope-')) {
      hint = null;
      scope = key === 'scope-all' ? 'all' : Number(key.slice(6));
      render(exitName(scope, t), key);
    } else if (key.startsWith('point-')) {
      place(signKey(selected, scope, Number(key.slice(6))));
    } else if (key === 'clear') place('clear.' + selected);
    else if (key.startsWith('person-')) {
      passenger = Number(key.slice(7));
      cursor = 0;
      hint = null;
      scope = 'all';
      selected = blockingFork(game.report.paths[passenger]);
      render(t(['승객', 'Traveller']) + ' ' + who(passenger), key);
    } else if (key === 'trace') {
      hint = null;
      tracing = !tracing;
      cursor = 0;
      render(tracing ? t(['한 구간씩 따라가세요.', 'Follow one leg at a time.']) : t(['배치 화면', 'Sign layout']), key);
    } else if (key === 'prev' || key === 'next') {
      cursor += key === 'next' ? 1 : -1;
      const total = game.report.paths[passenger].steps.length;
      render(cursor + ' / ' + total, !cursor ? 'next' : cursor === total ? 'prev' : key);
    } else if (key === 'locate') {
      reset();
      selected = blockingFork(game.report.paths[passenger]);
      render(t(['갈림길', 'Fork']) + ' ' + (selected + 1), 'fork-' + selected);
    }
  }

  function cleanup() {
    running = false;
    stopDesigner?.();
    shell.removeEventListener('click', click);
  }
  shell.addEventListener('click', click);
  render();
  return cleanup;
}
