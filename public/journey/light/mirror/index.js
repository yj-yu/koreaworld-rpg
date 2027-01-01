import { experiment, session } from './session.js';
import {
  button, deviceText, guideText, node, opticalMap, opticalPanel, rayHistory,
  scopeDiagram, scopePanel, scopeStatus
} from './view.js';
import { style } from './style.js';

const goals = [
  ['거울 자리를 눌러 달빛이 번호를 차례로 지나 별에 닿게 하세요.',
    'Tap sockets to guide moonlight through every number in order and into the star.'],
  ['거울을 돌려 각 별의 두 색이 목표량과 일치하도록 맞추세요.',
    'Rotate the optics to match both colour readings at every star.'],
  ['세 가닥의 빛을 모든 틈에 통과시키고 수평으로 눈에 보내세요.',
    'Guide all three rays through the gaps and horizontally into the eyepiece.']
];

const notes = [
  [
    ['한 번 누를 때마다 빈칸, 빗금, 역빗금 순서로 바뀌어요. 계속 누르면 다시 빈칸이 돼요.',
      'Taps cycle through empty, slash, backslash and back to empty.'],
    ['거울은 빛을 90도 꺾어요. 번호는 한 번씩만 지나세요. 줄무늬 벽과 광원은 빛을 흡수해요.',
      'Mirrors turn light by 90°. Pass each number once. Striped walls and sources absorb light.'],
    ['숫자와 거울의 위치는 왼쪽 위에서 시작하는 열과 행으로 표시해요.',
      'Positions are given as column and row from the upper left.']
  ],
  [
    ['광원마다 8단위의 빛이 나와요. 한 줄은 전부 반사하고 이중선은 반씩 나눠요.',
      'Each source emits 8 units. A plain mirror reflects everything. A double line splits power equally.'],
    ['색 거울은 같은 색만 반사하고 다른 색은 통과시켜요. 두 색이 함께 가면 나란히 그려요.',
      'Coloured mirrors reflect only their own colour. Other light passes through. Shared paths appear side by side.'],
    ['이 모형은 빛의 간섭을 생략해요. 1/64단위보다 약한 갈래는 추적을 멈추고 손실에 더해요. 표에는 소수 셋째 자리까지 표시해요.',
      'This model ignores interference. Branches below 1/64 unit count as loss. Values show up to three decimal places.']
  ],
  [
    ['위쪽 거울 A는 빛이 내려오는 방향을 정해요. 아래 거울 B는 빛을 접안 구멍 쪽으로 꺾어요.',
      'Upper mirror A sets the downward direction. Lower mirror B bends light toward the eyepiece.'],
    ['각도는 오른쪽 수평선에서 시계 방향으로 재요. 중심 오차가 양수면 구멍 아래를 지나가요.',
      'Angles run clockwise from the rightward horizontal. Positive centre offset means below the opening.'],
    ['세 평행 광선을 추적하는 단면 모형이에요. 받침 한 칸은 그림의 8단위이며, 첫 단계에서는 일부 조절 장치가 고정돼요.',
      'This section traces three parallel rays. Each mount step is 8 diagram units. Some controls are fixed in early stages.']
  ]
];

function reference(board, t) {
  const panel = node('details','lm-notes');
  panel.append(node('summary','',t(['빛은 어떻게 움직이나요?', 'How does the light travel?'])));
  for (const pair of notes[board.mode]) panel.append(node('p','',t(pair)));
  panel.append(node('p','lm-amber',t(board.clue)));
  return panel;
}

export function mount(options) {
  return mountBoard(options, experiment(options.mode, options.level));
}

export function mountBoard({ root, t, restore, save, finish, notify, tools }, board) {
  const game = session(board,restore,save);
  const scope = board.mode === 2;
  let running = true;
  let announced = false;
  let hint = null;
  let selected = null;
  const shell = node('section','lm-room');
  const heading = node('div','lm-header');
  const moves = node('span','lm-muted');
  heading.append(node('h3','',t(board.name)),moves);
  const info = reference(board,t);
  const bar = node('div','lm-tools');
  const status = node('div','lm-status');
  status.setAttribute('role','status');
  status.setAttribute('aria-atomic','true');
  const layout = node('div','lm-layout');
  shell.append(heading,node('div','lm-goal',t(goals[board.mode])),bar,status,layout,info);
  root.replaceChildren(node('style','',style),shell);
  if (game.readOnly) {
    if (restore?.v > 1) window.dispatchEvent(new Event('koop:skew'));
    heading.after(node('p','lm-alert',t(['읽을 수 없는 이전 기록을 보호하기 위해 이번 실험은 저장하지 않아요.',
      'This experiment stays unsaved to protect an unreadable record.'])));
  }

  function action(key) {
    return shell.querySelector('[data-action="' + key + '"]');
  }

  function render(message, focus) {
    const { result } = game;
    const expanded = Boolean(layout.querySelector('details[open]'));
    moves.textContent = t(['조작', 'Moves']) + ' ' + game.moves;
    const undo = button('undo',t(['되돌리기', 'Undo']));
    const reset = button('reset',t(['처음부터', 'Restart']));
    undo.disabled = !game.canUndo;
    reset.disabled = result.complete || !game.moves;
    const tip = hint == null ? button('hint',t(['한 수 힌트', 'Hint'])) : button('apply',t(['힌트 실행', 'Apply hint']),'primary');
    tip.disabled = result.complete;
    bar.replaceChildren(undo, reset, tip);
    status.textContent = result.complete ? t(['빛이 정확히 도착했어요!', 'Light delivered!']) : message || '';
    const figure = node('div','lm-figure');
    if (scope) {
      figure.append(scopeDiagram(game,hint,t),scopeStatus(board,result,t));
      layout.replaceChildren(figure,scopePanel(game,hint,t));
    } else {
      const list = rayHistory(board,result,t);
      list.open = expanded;
      figure.append(opticalMap(game,selected,hint,t),list);
      layout.replaceChildren(figure,opticalPanel(game,selected,hint,t));
    }
    if (focus && !result.complete) {
      const btn = action(focus);
      (btn && !btn.disabled ? btn : action('hint'))?.focus({ preventScroll: true });
    }
  }

  function perform(index, key) {
    const text = scope ? guideText(game,index,t) : null;
    const change = game.act(index);
    if (!change.next) {
      const error = t(['거울을 모두 썼어요. 다른 자리를 빈칸으로 만들어 주세요.',
        'All mirrors are in use. Empty another socket first.']);
      status.textContent = error;
      notify(error);
      return;
    }
    selected = scope ? null : index;
    hint = null;
    render(text || deviceText(board,game.values,index,t), key);
    if (game.result.complete && !announced && !game.readOnly) {
      announced = true;
      finish({ moves: game.moves });
    }
  }

  function click(event) {
    const btn = event.target.closest('button');
    if (!running || !btn || !shell.contains(btn) || btn.disabled || game.result.complete) return;
    const key = btn.dataset.action;
    if (key === 'undo' || key === 'reset') {
      if (key === 'undo') game.undo();
      else game.restart();
      hint = null;
      selected = null;
      render(key === 'undo' ? t(['직전 조작을 되돌렸어요.', 'Last move undone.'])
        : t(['처음 배치로 돌아왔어요.', 'Original setup restored.']),key);
    } else if (key === 'hint') {
      hint = game.hint();
      if (hint == null) return;
      selected = scope ? null : hint;
      render(guideText(game,hint,t),'apply');
    } else if (key === 'apply' && hint != null) perform(hint,'hint');
    else if (key.startsWith('op-') || key.startsWith('key-')) perform(Number(key.split('-')[1]),key);
  }

  function step() {
    if (!running || game.result.complete) return false;
    const next = game.hint();
    if (next == null) return false;
    action('op-' + next).click();
    return true;
  }
  tools.step = step;
  shell.addEventListener('click',click);
  render();
  return () => {
    running = false;
    shell.removeEventListener('click',click);
    if (tools.step === step) delete tools.step;
  };
}
