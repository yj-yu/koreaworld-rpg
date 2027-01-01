import { options, inspect } from './engine.js';
import { session } from './session.js';
import { cost, describe, failure, help } from './labels.js';
import { bench, button, dashboard, deliveries, el, inbox, inventory, jobButton, warehouse } from './cards.js';

const tabs = {
  inbox: ['기증품', 'Donations'],
  bench: ['작업대', 'Bench'],
  warehouse: ['창고', 'Storage']
};
const display = { inbox, bench, warehouse };

function report(game, t) {
  const panel = el('div', 'rc-final');
  const { state, report } = game;
  panel.append(el('h3', '', t(['오늘의 나눔 기록', 'Shift report'])),
    el('strong', 'rc-score', report.score + ' / 100'));
  const grid = el('div', 'rc-results');
  for (const [name, value] of [
    [['수리', 'Repaired'], report.repaired],
    [['분해', 'Dismantled'], report.salvaged],
    [['제작', 'Crafted'], state.crafted],
    [['재료 나눔', 'Shared parts'], state.shared],
    [['남은 시간', 'Time left'], report.remaining],
    [['지연', 'Late'], report.late],
    [['힌트', 'Hints'], report.hints],
    [['되돌리기', 'Undos'], report.undos]
  ]) {
    const cell = el('div', 'rc-cell');
    cell.append(el('strong', '', value), el('span', '', t(name)));
    grid.append(cell);
  }
  panel.append(grid);
  if (game.readOnly) {
    panel.append(el('p', 'rc-late', t(['기존 기록을 보호하기 위해 점수를 저장하지 않아요.',
      'This score stays unsaved to protect the existing record.'])));
  } else panel.append(button('finish', t(['센터 문 닫기', 'Close the centre']), 'rc-legal'));
  return panel;
}

function guide(t) {
  const details = el('details', 'rc-help');
  details.append(el('summary', '', t(['센터 이용 안내', 'Workshop guide'])));
  for (const text of help(t)) details.append(el('p', '', text));
  return details;
}

export function mount({ root, english, level, data, save, finish, exit }) {
  const t = pair => pair[english ? 1 : 0];
  const game = session(level, data, save);
  const day = game.state.shift;
  let tab = game.state.sorted.every(Boolean) ? 'bench' : 'inbox';
  let advised = null;
  let active = true;

  const shell = el('section', 'md-recycle');
  const header = el('div', 'rc-header');
  const title = el('div', 'rc-title');
  title.append(el('small', '', t(['동네 재사용 센터', 'Neighbourhood reuse centre'])), el('h3', '', t(day.title)));
  header.append(title, button('exit', t(['목록', 'Hub'])));
  shell.append(header, el('p', 'rc-muted', t(day.brief)));
  if (game.readOnly) {
    if (data?.version > 1) window.dispatchEvent(new Event('koop:skew'));
    shell.append(el('p', 'rc-late', t(['기록을 읽지 못해 연습만 할 수 있어요.', 'Unreadable record. Practice only.'])));
  }
  const status = el('div', 'rc-status');
  const tools = el('div', 'rc-tools');
  const live = el('div', 'rc-live');
  live.setAttribute('role', 'status');
  live.setAttribute('aria-atomic', 'true');
  const work = el('div', 'rc-work');
  shell.append(status, tools, live, work, guide(t));
  root.replaceChildren(shell);

  function render(message = '', focus = null, warning = false) {
    const { state } = game;
    const jobs = new Map(options(state).map(job => [job.key, job]));
    status.replaceChildren(dashboard(state, t), inventory(state.stock, t));
    const undo = button('undo', t(['되돌리기', 'Undo']));
    undo.disabled = !game.depth;
    tools.replaceChildren(undo);
    live.textContent = message;
    live.classList.toggle('rc-late', warning);
    if (game.result) {
      work.replaceChildren(report(game, t), deliveries(state, jobs, null, t));
      focus = game.readOnly ? 'exit' : 'finish';
    } else {
      if (jobs.has('charge')) tools.append(jobButton(state, jobs.get('charge'), advised, t));
      tools.append(advised ? button('apply', t(['힌트 실행', 'Apply hint']), 'rc-legal') : button('hint', t(['힌트', 'Hint'])));
      const nav = el('div', 'rc-nav');
      for (const [id, label] of Object.entries(tabs)) {
        const suffix = id === 'inbox' ? ' ' + state.sorted.filter(item => !item).length : '';
        const target = button('tab-' + id, t(label) + suffix);
        target.setAttribute('aria-pressed', String(tab === id));
        nav.append(target);
      }
      const panel = display[tab](state, jobs, advised, t);
      work.replaceChildren(deliveries(state, jobs, advised, t), nav, panel);
      if (![...jobs.values()].some(job => inspect(state, job).state)) {
        live.textContent = t(['가능한 작업이 없어요. 되돌려서 다시 시도하세요.',
          'No actions left. Undo to try another sequence.']);
        live.classList.add('rc-late');
      }
    }
    if (focus) {
      const target = [...shell.querySelectorAll('button')].find(el => el.dataset.action === focus && !el.disabled);
      const fallback = shell.querySelector('[data-action="tab-' + tab + '"]');
      (target || fallback)?.focus({ preventScroll: true });
    }
  }

  function suggest() {
    advised = game.hint();
    if (advised === 'undo') {
      render(t(['남은 시간에 맞는 경로를 찾지 못했어요. 한 번 되돌려 보세요.',
        'No schedule found within the time left. Try undoing one action.']), 'apply');
      return;
    }
    const job = options(game.state).find(row => row.key === advised);
    if (job.kind === 'take' || job.kind === 'fix') tab = 'inbox';
    if (job.kind === 'make') tab = 'bench';
    if (job.kind === 'share') tab = 'warehouse';
    render(describe(day, job, t) + ' / ' + cost(job, t), 'apply');
  }

  function perform(key, manual) {
    const result = game.play(key);
    const target = manual ? 'job-' + key : 'hint';
    advised = null;
    if (result.error) {
      render(failure(result, t), target, true);
      return;
    }
    if (tab === 'inbox' && result.state.sorted.every(Boolean)) tab = 'bench';
    let message = describe(day, result.job, t) + ' ✓';
    if (result.job.kind === 'give' && result.state.time > day.orders[result.job.index].due) {
      message += ' / ' + t(['약속 시간 초과', 'Past due']);
    }
    render(message, target);
  }

  function click(event) {
    const btn = event.target.closest('button');
    if (!active || !btn || btn.disabled || !shell.contains(btn)) return;
    const key = btn.dataset.action;
    if (key === 'exit') {
      cleanup();
      exit();
    } else if (key === 'finish' && game.result && !game.readOnly) {
      cleanup();
      finish(game.result);
    } else if (key === 'hint') suggest();
    else if (key === 'undo' || (key === 'apply' && advised === 'undo')) {
      game.undo();
      advised = null;
      render(t(['직전 작업을 되돌렸어요.', 'Last action undone.']), 'undo');
    } else if (key === 'apply' && advised) perform(advised, false);
    else if (key.startsWith('job-')) perform(key.slice(4), true);
    else if (key.startsWith('tab-')) {
      tab = key.slice(4);
      render(live.textContent, key);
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
