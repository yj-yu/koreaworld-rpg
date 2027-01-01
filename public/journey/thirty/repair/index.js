import { clock } from '../transfer/routing.js';
import { button, el, routeName, seconds } from '../transfer/views.js';
import { assessment, guide, map, obstruction, slotName, timelines, vehicleName } from './display.js';
import { controlRoom } from './journal.js';
import { boarding, turnaround } from './fleet.js';
import { style } from './style.js';

function group(prefix, labels, current, wrap = false) {
  const box = el('div', wrap ? 'sr-grid' : 'sr-buttons');
  labels.forEach((label, index) => {
    const btn = button(prefix + index, label);
    btn.setAttribute('aria-pressed', String(index === current));
    box.append(btn);
  });
  return box;
}

function roster(day, selection, t) {
  const [lineId, slot, bus] = selection;
  const route = day.routes[lineId];
  const pane = el('div', 'sr-desk');
  pane.append(el('strong', '', t(['1. 임시 노선', '1. Shuttle route'])));
  pane.append(group('line-', day.routes.map(r => r.code + ' / ' + routeName(day.base, r, t)), lineId, true));
  pane.append(el('strong', '', t(['2. 출발과 도착', '2. Departure and arrival'])));
  pane.append(group('slot-', route.slots.map(s => clock(day.base, s) + ' → ' + clock(day.base, s + route.duration)), slot, true));
  pane.append(el('strong', '', t(['3. 대기 차량', '3. Vehicle'])));
  pane.append(group('bus-', day.fleet.map((depot, i) => vehicleName(day, i, t) + ' / '
    + t(day.base.stops[depot.stop].name) + ' ' + clock(day.base, depot.ready)), bus, true));
  const summary = [
    t(['승강장 이동', 'Boarding']) + ' ' + seconds(boarding, t),
    t(['정리', 'Turnaround']) + ' ' + seconds(turnaround, t),
    t(['회송', 'Relocation']) + ' ' + seconds(day.reposition, t)
  ];
  pane.append(el('p', 'sr-dim', summary.join(' / ')));
  return pane;
}

function reached(day, status, t) {
  return t(['연결', 'Connected']) + ' ' + status.served + '/' + day.riders.length;
}

export function mount({ root, level, en, hold, data, save, finish, exit }) {
  const t = pair => pair[en ? 1 : 0];
  const game = controlRoom(level, hold, data, save);
  const { day } = game;
  let active = true;
  let selection = [0, 0, 0];
  let target = 0;
  let preview = null;
  let advice = null;
  let view = 'dispatch';

  const shell = el('section', 'ts-repair');
  const label = hold ? t(['30초 지연', '30s delay']) : t(['정시', 'On time']);
  shell.append(el('p', 'sr-dim', t(['가상 운행 복구 실습. 모든 시각은 추정값이에요.',
    'Fictional recovery exercise. All times are estimates.']) + ' / ' + label),
  el('p', '', t(day.incident)));
  if (game.practice) {
    if (data?.v > 1) window.dispatchEvent(new Event('koop:skew'));
    shell.append(el('p', 'sr-warn', t(['배차 기록을 읽을 수 없어 연습만 가능해요.',
      'Dispatch record unreadable. Practice only.'])));
  }
  const top = el('div', 'sr-controls');
  const message = el('p', 'sr-feedback');
  message.setAttribute('role', 'status');
  message.setAttribute('aria-atomic', 'true');
  const layout = el('div', 'sr-layout');
  const rules = guide(day, t);
  shell.append(top, message, layout);
  root.replaceChildren(el('style', '', style), shell);

  function render(text = '', focus = null, warning = false) {
    const status = preview?.audit || game.status;
    const runs = preview?.runs || game.runs;
    const summary = el('div', 'sr-head');
    const note = (preview ? t(['시험', 'Trial']) + ' / ' : '') + reached(day, status, t);
    summary.append(el('strong', '', note),
      el('span', '', t(['운행', 'Runs']) + ' ' + runs.length + '/' + day.limit));
    const controls = el('div', 'sr-buttons');
    const undo = button('undo', t(['되돌리기', 'Undo']));
    undo.disabled = !game.runs.length;
    controls.append(undo);
    if (!game.result) {
      controls.append(advice ? button('apply', t(['힌트 실행', 'Use hint']), 'sr-primary')
        : button('hint', t(['힌트', 'Hint'])));
      controls.append(button('tab', view === 'dispatch' ? t(['차량표', 'Fleet']) : t(['배차실', 'Dispatch'])));
    }
    controls.append(button('exit', t(['목록', 'Hub'])));
    top.replaceChildren(summary, controls);
    message.classList.toggle('sr-warn', warning);
    message.textContent = text;
    const left = el('div', 'sr-left');
    const selected = !game.result && view === 'dispatch' ? day.routes[selection[0]] : null;
    left.append(map(day, runs, target, selected, t), assessment(day, status, target, t), rules);
    const right = el('div', 'sr-right');
    if (game.result) {
      right.append(el('h3', '', t(['모든 승객의 이동이 연결됐어요.', 'All journeys restored.'])),
        el('strong', 'sr-ready', t(['마지막 도착', 'Last arrival']) + ' ' + clock(day.base, status.end)));
      if (!game.practice) right.append(button('finish', t(['배차 확정', 'Confirm plan']), 'sr-primary'));
      right.append(timelines(day, game.runs, t));
      if (!focus?.startsWith('person-')) focus = game.practice ? 'exit' : 'finish';
    } else if (view === 'fleet') {
      right.append(timelines(day, runs, t));
    } else {
      right.append(roster(day, selection, t));
      const controls = el('div', 'sr-buttons');
      if (preview) {
        controls.append(button('cancel', t(['시험 취소', 'Cancel trial'])),
          button('commit', t(['이대로 배차', 'Add run']), 'sr-primary'));
      } else controls.append(button('test', t(['시험 배차', 'Test dispatch']), 'sr-primary'));
      right.append(controls);
    }
    layout.replaceChildren(left, right);
    if (focus) {
      const btn = [...shell.querySelectorAll('button')].find(b => b.dataset.action === focus && !b.disabled);
      (btn || top.querySelector('button:not(:disabled)'))?.focus({ preventScroll: true });
    }
  }

  function reset() {
    advice = null;
    preview = null;
    view = 'dispatch';
  }

  function test(key, hint) {
    const result = game.propose(key);
    if (result.error) {
      render(obstruction(day, result, t), 'test', true);
      return;
    }
    preview = result;
    const changed = result.audit.chosen.findIndex((p, i) => p && !game.status.chosen[i]);
    if (changed >= 0) target = changed;
    const line = [slotName(day, key, t), reached(day, game.status, t) + ' → ' + result.audit.served + '/' + day.riders.length];
    if (!result.audit.done && result.runs.length === day.limit) {
      line.push(t(['마지막 배차인데 미연결 승객이 있어요.', 'Final run leaves someone stranded.']));
    }
    render(line.join(' / '), hint ? 'apply' : 'commit');
  }

  function submit(key) {
    const result = game.commit(key);
    if (result.error) {
      render(obstruction(day, result, t), 'undo', true);
      return;
    }
    reset();
    target = Math.max(0, game.status.chosen.findIndex(path => !path));
    const full = !game.result && game.runs.length === day.limit;
    const reply = full ? t(['운행 한도를 다 썼어요. 한 편 되돌려 주세요.',
      'No runs left. Undo a departure.']) : slotName(day, key, t) + ' ✓';
    render(reply, full ? 'undo' : 'hint', full);
  }

  function click(event) {
    const btn = event.target.closest('button');
    if (!active || !btn || !shell.contains(btn) || btn.disabled) return;
    const action = btn.dataset.action;
    if (action === 'exit') {
      cleanup();
      exit();
    } else if (action === 'finish' && game.result && !game.practice) {
      cleanup();
      finish(game.result);
    } else if (action === 'undo' || (action === 'apply' && advice === 'undo')) {
      game.undo();
      reset();
      render(t(['최근 배차를 취소했어요.', 'Latest dispatch removed.']), 'undo');
    } else if (action === 'hint') {
      reset();
      advice = game.hint();
      if (advice === 'undo') {
        render(t(['이 배차안으로는 모두 갈 수 없어요. 최근 배차를 취소하세요.',
          'This plan cannot connect everyone. Undo the latest run.']), 'apply');
      } else {
        selection = advice.split('.').map(Number);
        test(advice, true);
      }
    } else if (action === 'apply' && advice) submit(advice);
    else if (action === 'test') test(selection.join('.'), false);
    else if (action === 'commit' && preview) submit(preview.run.key);
    else if (action === 'cancel') {
      reset();
      render(t(['시험 배차만 지웠어요.', 'Trial cleared.']), 'test');
    } else if (action === 'tab') {
      view = view === 'fleet' ? 'dispatch' : 'fleet';
      render(preview ? t(['시험 배차를 포함해요.', 'Includes the trial run.']) : '', 'tab');
    } else if (action.startsWith('person-')) {
      target = Number(action.slice(7));
      render(t(['승객', 'Traveller']) + ' ' + String.fromCharCode(65 + target), action);
    } else {
      const [kind, index] = action.split('-');
      reset();
      if (kind === 'line') {
        selection[0] = Number(index);
        selection[1] = 0;
      } else if (kind === 'slot') selection[1] = Number(index);
      else if (kind === 'bus') selection[2] = Number(index);
      render(slotName(day, selection.join('.'), t), action);
    }
  }
  function cleanup() {
    active = false;
    shell.removeEventListener('click', click);
  }
  shell.addEventListener('click', click);
  render();
  return cleanup;
}
