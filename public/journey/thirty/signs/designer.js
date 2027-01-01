import { button, el, seconds } from '../transfer/views.js';
import { template, customHall, loadDesign, verify } from './design.js';
import { hall } from './halls.js';
import { titles } from './titles.js';
import { simulate } from './simulation.js';
import { arrow, floorPlan, who } from './map.js';
import { exitName } from './panels.js';

const messages = {
  format: ['설계 코드를 읽을 수 없어요.', 'Cannot read this design code.'],
  budget: ['표지 수를 확인하세요.', 'Check the sign supply.'],
  slots: ['갈림길에 붙일 수 있는 표지 수를 늘려 보세요.', 'Increase the sign slots at a fork.'],
  flows: ['출구와 출발 시각, 기한을 확인하세요.', 'Check the exits, start times and deadlines.'],
  edges: ['통로 시간이나 문이 닫히는 시각을 확인하세요.', 'Check corridor durations and gate times.'],
  gate: ['문이 너무 일찍 닫혀요. 마감 시각을 늦춰 보세요.', 'A gate closes too early. Extend the cutoff.'],
  stairs: ['계단을 피할 수 없어요. 평지 통로를 마련하세요.', 'Stairs are unavoidable. Add a step-free route.'],
  late: ['도착 기한이 너무 짧아요.', 'The deadline is too tight.'],
  path: ['갈 수 없는 출구예요. 연결 통로와 시간을 확인하세요.', 'Exit unreachable. Check paths and timing.'],
  conflict: ['개별 경로는 있지만 동시에 안내할 수 없어요.', 'Individual paths exist but the signs conflict.']
};

function field(text, id, value, options) {
  const label = el('label', 'wf-field');
  const input = document.createElement(Array.isArray(options) ? 'select' : 'input');
  input.dataset.field = id;
  if (Array.isArray(options)) {
    for (const [key, name] of options) {
      const option = el('option', '', name);
      option.value = key;
      input.append(option);
    }
  } else {
    input.type = 'number';
    input.inputMode = 'numeric';
    input.min = options.min;
    input.max = options.max;
    input.step = 1;
  }
  input.value = value;
  label.append(el('span', '', text), input);
  return label;
}

function findings(results, t) {
  const panel = el('div', 'wf-checks');
  results.forEach((result, i) => {
    const row = el('div', 'wf-outcome');
    row.append(el('strong', '', i ? t(['30초 지연', '30s hold']) : t(['정시', 'On time'])));
    if (result.error) {
      const name = result.index != null ? who(result.index) + ' / ' : '';
      row.append(el('p', 'wf-error', name + t(messages[result.error])));
    } else {
      row.append(el('p', 'wf-ok', t(['최단 도착', 'Earliest arrival']) + ' ' + seconds(result.seconds, t)
        + ' / ' + t(['사용한 표지', 'Signs used']) + ' ' + result.used));
    }
    if (result.minimum != null) {
      row.append(el('p', 'wf-sub', t(['필요한 최소 수량', 'Minimum supply']) + ' ' + result.minimum));
    }
    if (!result.error) {
      row.append(button(i ? 'play-hold' : 'play-now', t(['시험하기', 'Playtest']), 'wf-primary'));
    }
    panel.append(row);
  });
  return panel;
}

export function designer({ root, level, t, resume, play }) {
  let data = template(level);
  let board = customHall(data);
  let fork = board.forks[0];
  let edge = board.edges.findIndex(e => e.from === fork);
  let verified = null;
  let stopPlay = null;
  const history = [];
  const shell = el('section', 'ts-signs');
  const header = el('div', 'wf-head');
  header.append(el('h3', '', t(['안내판 설계실', 'Sign studio'])), button('return', t(['원래 게임', 'Back to game'])));
  const actionBar = el('div', 'wf-buttons');
  const undo = button('revise', t(['수정 취소', 'Undo edit']));
  const check = button('verify', t(['두 시각 검증', 'Check both clocks']), 'wf-primary');
  actionBar.append(undo, check);
  const message = el('p', 'wf-feedback');
  message.setAttribute('role', 'status');
  const layout = el('div', 'wf-layout');
  const left = el('div', 'wf-side');
  const right = el('div', 'wf-editor');
  const pad = el('div', 'wf-side');
  const choices = el('div', 'wf-buttons');
  const section = el('div', 'wf-side');
  const code = el('details', 'wf-help');
  const text = document.createElement('textarea');
  text.setAttribute('aria-label', t(['설계 코드', 'Design code']));
  text.spellcheck = false;
  text.maxLength = 2048;
  text.rows = 4;
  const importBar = el('div', 'wf-buttons');
  importBar.append(button('select-code', t(['전체 선택', 'Select code'])), button('import', t(['코드 열기', 'Load code'])));
  code.append(el('summary', '', t(['설계 코드 보관과 불러오기', 'Keep or load a design code'])),
    el('p', 'wf-sub', t(['나가기 전에 코드를 복사해 두면 설계를 다시 열 수 있어요. 코드에는 지도와 규칙만 담겨요.',
      'Copy the code before leaving to reopen this design. It contains only the map and rules.'])),
    text, importBar);
  left.append(pad, code);
  right.append(choices, section);
  layout.append(left, right);
  shell.append(header, el('p', 'wf-sub', t(['게임 기록과 별개인 임시 설계예요. 숫자는 모두 초 단위예요.',
    'Temporary design, separate from your game. All times are in seconds.'])), actionBar, message, layout);
  root.replaceChildren(shell);

  const tabs = {
    people: ['승객', 'Riders'],
    walls: ['갈림길', 'Forks'],
    lanes: ['통로', 'Paths']
  };
  const binary = [[0, t(['아니요', 'No'])], [1, t(['예', 'Yes'])]];
  let tab = 'people';

  function refresh() {
    const scene = { board, signs: [], report: simulate(board, [], false) };
    pad.replaceChildren(floorPlan(scene, fork, 0, 0, t));
    pad.append(el('p', 'wf-sub', t(['갈림길 번호를 누르면 자릿수와 연결 통로를 바꿀 수 있어요.',
      'Tap a fork number to edit slots and its corridors.'])));
    if (verified) pad.append(findings(verified, t));
    undo.disabled = !history.length;
    text.value = JSON.stringify(data);
  }

  function controls() {
    choices.replaceChildren();
    for (const [id, name] of Object.entries(tabs)) {
      const option = button(id, t(name));
      option.setAttribute('aria-pressed', String(tab === id));
      choices.append(option);
    }
    section.replaceChildren();
    if (tab === 'people') {
      const layouts = titles.map((title, i) => [i, (i + 1) + ' / ' + t(title)]);
      section.append(field(t(['지도 변경 시 기본값으로 전환', 'New map loads its defaults']), 'level', data.level, layouts),
        field(t(['전체 표지 수', 'Sign supply']), 'budget', data.budget, { min: 1, max: board.forks.length * 3 }));
      const exits = hall(data.level).goals.map(id => [id, exitName(id, t)]);
      data.flows.forEach(([goal, start, due, free], i) => {
        section.append(el('strong', '', who(i) + ' / ' + t(['입구', 'Entrance']) + ' ' + (board.riders[i].start + 1)),
          field(t(['출구', 'Exit']), 'flows.' + i + '.0', goal, exits),
          field(t(['출발', 'Start']), 'flows.' + i + '.1', start, { min: 0, max: 120 }),
          field(t(['기한', 'Deadline']), 'flows.' + i + '.2', due, { min: 1, max: 600 }),
          field(t(['계단 제외', 'Avoid stairs']), 'flows.' + i + '.3', free, binary));
      });
    } else if (tab === 'walls') {
      const list = board.forks.map(node => [node, String(node + 1)]);
      const index = board.forks.indexOf(fork);
      section.append(field(t(['갈림길', 'Fork']), 'fork', fork, list),
        field(t(['붙일 수 있는 표지 수', 'Slots']), 'slots.' + index, data.slots[index], { min: 1, max: 3 }));
      for (const link of board.outgoing[fork]) {
        const i = board.edges.indexOf(link);
        section.append(button('corridor-' + i, (fork + 1) + ' ' + arrow(fork, link.to) + ' ' + (link.to + 1)
          + ' / ' + seconds(link.duration, t)));
      }
    } else {
      const corridors = board.edges.map(({ from, to }, i) => [i, (from + 1) + ' ' + arrow(from, to) + ' ' + (to + 1)]);
      const [duration, cutoff, stairs] = data.edges[edge];
      section.append(field(t(['통로', 'Corridor']), 'edge', edge, corridors),
        field(t(['걷는 시간', 'Walk time']), 'edges.' + edge + '.0', duration, { min: 1, max: 90 }),
        field(t(['입장 마감', 'Enter by']), 'edges.' + edge + '.1', cutoff, { min: -1, max: 600 }),
        button('always', t(['항상 열기 (−1)', 'Always open (−1)'])),
        field(t(['계단', 'Stairs']), 'edges.' + edge + '.2', stairs, binary));
    }
  }

  function change(next, rebuild = false) {
    history.push(data);
    if (history.length > 40) history.shift();
    load(next, rebuild);
  }

  function load(next, rebuild) {
    const switched = next.level !== data.level;
    data = next;
    board = customHall(data);
    verified = null;
    if (switched) {
      fork = board.forks[0];
      edge = board.edges.findIndex(e => e.from === fork);
    }
    if (rebuild) controls();
    refresh();
    message.textContent = t(['수정한 설계를 다시 검증해 주세요.', 'Check the edited design again.']);
  }

  function choose(event) {
    const input = event.target;
    const id = input.dataset.field;
    if (!id || stopPlay) return;
    const value = Number(input.value);
    if (input.value === '' || !input.checkValidity()) {
      const range = input.min + ' ... ' + input.max;
      input.value = id.split('.').reduce((row, key) => row[key], data);
      message.textContent = t(['정수 범위', 'Whole number range']) + ' ' + range;
      return;
    }
    if (id === 'level') change(template(value), true);
    else if (id === 'fork' || id === 'edge') {
      if (id === 'fork') fork = value;
      else edge = value;
      controls();
      refresh();
      section.querySelector('select')?.focus({ preventScroll: true });
    } else {
      const next = structuredClone(data);
      const keys = id.split('.');
      const last = keys.pop();
      const row = keys.reduce((container, part) => container[part], next);
      row[last] = value;
      change(next);
    }
  }

  function click(event) {
    const btn = event.target.closest('button');
    if (!btn || !shell.contains(btn) || btn.disabled || stopPlay) return;
    const key = btn.dataset.action;
    if (key === 'return') {
      cleanup();
      resume();
    } else if (key === 'verify') {
      verified = [verify(board, false), verify(board, true)];
      refresh();
      message.textContent = verified.every(v => !v.error)
        ? t(['두 시각 모두 풀 수 있어요.', 'Both clocks are solvable.'])
        : t(['시각별 결과에서 부족한 조건을 확인하세요.', 'Check what each clock requires below.']);
    } else if ((key === 'play-now' || key === 'play-hold') && verified) {
      const hold = key === 'play-hold';
      if (verified[Number(hold)].error) return;
      stopPlay = play(board, hold, () => {
        stopPlay = null;
        root.replaceChildren(shell);
        check.focus({ preventScroll: true });
      });
    } else if (key === 'revise' && history.length) load(history.pop(), true);
    else if (key === 'select-code') {
      text.focus();
      text.select();
    } else if (key === 'import') {
      const result = loadDesign(text.value);
      if (result.error) message.textContent = t(messages[result.error]);
      else {
        tab = 'people';
        change(result.data, true);
      }
    } else if (key === 'always') {
      const next = structuredClone(data);
      next.edges[edge][1] = -1;
      change(next, true);
    } else if (Object.hasOwn(tabs, key) || key.startsWith('fork-') || key.startsWith('corridor-')) {
      if (key.startsWith('fork-')) {
        fork = Number(key.slice(5));
        tab = 'walls';
      } else if (key.startsWith('corridor-')) {
        edge = Number(key.slice(9));
        tab = 'lanes';
      } else tab = key;
      refresh();
      controls();
      section.querySelector('select')?.focus({ preventScroll: true });
    }
  }
  function cleanup() {
    stopPlay?.();
    shell.removeEventListener('change', choose);
    shell.removeEventListener('click', click);
  }
  shell.addEventListener('click', click);
  shell.addEventListener('change', choose);
  refresh();
  controls();
  check.focus({ preventScroll: true });
  return cleanup;
}
