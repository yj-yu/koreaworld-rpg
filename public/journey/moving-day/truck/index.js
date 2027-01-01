import { command, packKey, readyToDrive, room, waiting } from './engine.js';
import { practice } from './lesson.js';
import { session } from './session.js';
import { button, dispatch, element, itinerary, staging, stock, truck } from './view.js';

const messages = {
  edge: ['오른쪽 끝을 넘어요. 왼쪽 칸에서 시작하세요.', 'Over the right edge. Start further left.'],
  roof: ['천장에 닿아요. 더 낮은 칸을 찾아보세요.', 'Above the roof. Try a lower lane.'],
  gap: ['밑면이 떠요. 높이가 같은 칸에 놓으세요.', 'Uneven base. Choose lanes of equal height.'],
  crush: ['아래 상자의 한도를 넘어요.', 'Too much weight on a lid.'],
  tilted: ['무게 중심이 범위를 벗어났어요. 무거운 짐의 위치를 바꿔 보세요.', 'Out of balance. Reposition heavy cargo.'],
  buried: ['위의 짐부터 내리세요.', 'Take the boxes on top first.'],
  noSpace: ['임시 자리가 꽉 찼어요. 열린 방의 짐을 옮기거나 되돌리세요.', 'Bay full. Deliver to the open room or undo.'],
  later: ['해당 방이 열리면 옮겨 주세요.', 'Wait for that room to open.']
};

function advice(state, key, t) {
  if (key === 'undo') return t(['경로를 찾지 못했어요. 한 수 되돌려 보세요.', 'No route found. Try undoing a move.']);
  if (key[0] === 'd') return t(['평형추 칸', 'Counterweight lane']) + ' ' + (Number(key[1]) + 1);
  if (key === 'go') return t(['짐을 모두 실었어요. 출발하세요.', 'All packed. Depart now.']);
  const { box, staged } = command(state, key);
  const what = box.id + ' ' + t(box.name);
  if (key[0] === 'u') return what + ' → ' + (staged ? t(['임시 자리', 'Staging bay']) : t(state.move.rooms[box.room - 1]));
  return what + (box.turned ? ' ↻ ' : ' ') + '→ ' + t(['시작 칸', 'Starting lane']) + ' ' + (box.x + 1);
}

function guide(t) {
  const details = element('details', 'mt-help');
  details.append(element('summary', '', t(['짐 싣기 규칙과 점수', 'How to pack and score'])));
  for (const pair of [
    ['상자의 알파벳은 짐 번호, 오른쪽 숫자는 방 순서예요. 늦게 열리는 방의 짐을 먼저 실어 보세요.', 'Letters identify boxes. Numbers show room order. Load later rooms first.'],
    ['칸 번호는 짐의 왼쪽 끝이에요. 빗금은 바퀴 덮개예요. ↻ 표시가 있으면 회전할 수 있어요.', 'Choose the left edge. Stripes mark wheel boxes. Only items with ↻ can turn.'],
    ['실은 짐의 아래 숫자는 위에서 누르는 무게와 뚜껑 한도예요. 넓은 짐은 양쪽으로 무게를 나눠요.', 'Below each label are the weight on its lid and the limit. Wide loads spread weight evenly.'],
    ['무게 중심이 초록 띠에 들어와야 출발할 수 있어요. 무거운 짐을 반대편으로 옮겨 조절하세요.', 'Keep the marker in the green band to depart. Shift heavy boxes to the opposite side to balance.'],
    ['도착하면 맨 위의 짐을 누르세요. ↑는 바로 배달하고 ↗는 임시 자리에 둡니다. 해당 방이 열리면 임시 자리에서 다시 누르세요.', 'At arrival tap a top box. ↑ delivers now. ↗ stages a box. Tap staged boxes again when their room opens.'],
    ['나눔 운행에서는 고정띠 번호가 적힌 짐이 해당 칸을 덮어야 해요. 넓은 짐은 어느 쪽으로 덮어도 돼요.',
      'On donation runs each tagged load must cover its strap lane. Either half of a wide item counts.'],
    ['각 구간에서 평형추를 옮겨 균형을 잡아요. 임시 보관한 짐은 차 중앙에 실려 다음 정류장으로 이동해요.',
      'Adjust the counterweight for each leg. Staged cargo rides in a centre rack to the next stop.'],
    ['100점에서 힌트마다 2점, 되돌릴 때마다 1점, 임시 보관마다 3점이 줄어요. 최저 점수는 10점이에요.', 'Start at 100. Each hint costs 2, each undo 1 and each staged box 3. Minimum 10.']
  ]) details.append(element('p', '', t(pair)));
  return details;
}

export function mount({ root, english, level, save, data, finish, exit }) {
  const t = pair => pair[english ? 1 : 0];
  const game = session(level, data, save);
  let { move } = game.state;
  let selected = waiting(game.state)[0];
  let turned = false;
  let advised = null;
  let active = true;
  let closePractice = null;
  const shell = element('section', 'md-truck');
  const header = element('div', 'mt-row');
  const title = element('h3');
  const note = element('p', 'mt-note');
  const mode = element('div', 'mt-mode');
  const learn = button('practice', t(['연습', 'Practice']));
  header.append(title, learn, button('exit', t(['목록', 'Hub'])));
  shell.append(header, mode, note);
  if (game.protectedSave) {
    if (data?.v > 1) window.dispatchEvent(new Event('koop:skew'));
    shell.append(element('p', 'mt-error', t(['저장 기록을 읽을 수 없어 이번 판은 저장하지 않아요.', 'This save cannot be read. This round will stay unsaved.'])));
  }
  const tools = element('div', 'mt-tools');
  const live = element('div', 'mt-live');
  live.setAttribute('role', 'status');
  live.setAttribute('aria-atomic', 'true');
  const body = element('div', 'mt-body');
  shell.append(tools, live, body, guide(t));
  root.replaceChildren(shell);

  function render(message, nextFocus, error = false) {
    const { state } = game;
    const { phase } = state;
    title.textContent = t(move.name);
    note.textContent = t(move.note);
    mode.replaceChildren();
    if (!game.depth && !game.protectedSave) {
      const base = button('standard', t(['이삿짐', 'Moving day']));
      const extra = button('return', t(['나눔 운행 (고급)', 'Donation run (advanced)']));
      base.setAttribute('aria-pressed', String(!move.backhaul));
      extra.setAttribute('aria-pressed', String(move.backhaul));
      mode.append(base, extra);
    }
    const loading = phase === 'load';
    const count = loading ? state.deck.length : state.delivered.length;
    const status = loading ? t(['싣기', 'Load']) : t(['내리기', 'Deliver']);
    const counter = element('strong', '', status + ' ' + count + '/' + move.pieces.length);
    const undo = button('undo', t(['되돌리기', 'Undo']));
    undo.disabled = !game.depth;
    tools.replaceChildren(counter, undo);
    live.classList.toggle('mt-error', error);
    live.textContent = message || '';
    if (phase === 'done') {
      const { score, moves } = game.result;
      const report = element('div', 'mt-report');
      const label = move.backhaul ? t(['나눔 운행 완료', 'Donation run complete']) : t(['모든 방에 배달 완료', 'All rooms delivered']);
      report.append(element('h3', '', label),
        element('strong', '', score + ' / 100'),
        element('p', '', [
          t(['이동', 'Moves']) + ' ' + moves,
          t(['임시 보관', 'Staged']) + ' ' + state.transfers,
          t(['힌트', 'Hints']) + ' ' + game.hints,
          t(['되돌리기', 'Undos']) + ' ' + game.undos
        ].join(' / ')));
      if (game.protectedSave) {
        report.append(element('p', 'mt-error', t(['기존 기록을 보호하기 위해 이번 점수는 반영되지 않아요.',
          'This score will stay unsaved to preserve your existing record.'])));
      } else {
        report.append(button('finish', t(['배달 확인', 'Confirm delivery']), 'mt-ok'));
      }
      body.replaceChildren(report);
      nextFocus = game.protectedSave ? 'exit' : 'finish';
    } else {
      tools.append(advised ? button('apply', t(['힌트 실행', 'Apply hint']), 'mt-ok')
        : button('hint', t(['힌트', 'Hint'])));
      const row = element('div', 'mt-work');
      row.append(truck(state, selected, turned, advised, t));
      if (readyToDrive(state)) {
        row.append(dispatch(state, advised, t));
      } else if (loading) {
        if (selected) row.append(stock(state, selected, turned, t));
        else row.append(button('go', t(['출발하기', 'Depart']), 'mt-ok'));
      } else {
        row.append(staging(state, advised, t));
      }
      const instruction = readyToDrive(state)
        ? t(['✓ 표시가 있는 칸으로 평형추를 옮기세요.', 'Move the counterweight to a lane marked ✓.'])
        : loading && !selected ? t(['무게 중심을 확인하고 출발하세요.', 'Check the balance before departure.'])
        : loading
        ? t(['짐을 고른 뒤 ↓로 왼쪽 끝 칸을 정하세요.', 'Pick an item, then tap ↓ for its left edge.'])
        : t(['↑ 바로 배달 / ↗ 임시 보관', '↑ Deliver / ↗ Stage']) + ' → ' + t(move.rooms[room(state) - 1]);
      body.replaceChildren(itinerary(state, t), element('p', 'mt-note', instruction), row);
    }
    if (nextFocus) {
      const target = shell.querySelector('[data-action="' + nextFocus + '"]') || tools.querySelector('button:not(:disabled)');
      target?.focus({ preventScroll: true });
    }
  }

  function perform(key) {
    const result = game.play(key);
    advised = null;
    if (result.error) {
      const keep = shell.contains(document.activeElement) ? document.activeElement.dataset.action : null;
      const info = result.error === 'crush' ? ' ' + result.id + ' ' + result.onTop + '/' + result.limit : '';
      if (result.error === 'strap') {
        render(t(['고정띠가 이 짐을 지나야 하는 칸', 'This box must cover lane']) + ' ' + (result.lane + 1), keep, true);
        return;
      }
      if (move.backhaul && result.error === 'tilted') {
        render(t(['다른 평형추 칸을 선택하세요.', 'Choose another counterweight lane.']), keep, true);
        return;
      }
      render(t(messages[result.error] || ['다른 짐을 골라 보세요.', 'Try another item.']) + info, keep, true);
      return;
    }
    selected = waiting(game.state)[0];
    turned = false;
    const b = result.box;
    const arrival = move.backhaul ? t(['정류장 도착', 'Arrived at stop']) + ' ' + room(game.state)
      : t(['도착했어요. 방 순서대로 짐을 내려요.', 'Arrived. Unload in room order.']);
    const message = !b ? arrival
      : key[0] !== 'u' ? b.id + ' ' + t(b.name) + ' ✓' : adviceForDelivery(b, result.staged);
    render(message, readyToDrive(game.state) ? 'drive-2' : game.state.phase === 'load' && !selected ? 'go' : 'hint');
  }

  function adviceForDelivery(box, staged) {
    return box.id + ' ' + t(box.name) + ' → ' + (staged ? t(['임시 자리', 'Staging bay']) : t(move.rooms[box.room - 1]));
  }

  function click(event) {
    const el = event.target.closest('button');
    if (!active || closePractice || !el || el.disabled || !shell.contains(el)) return;
    const action = el.dataset.action;
    if (action === 'practice') {
      closePractice = practice(root, t, () => {
        if (!active) return;
        closePractice = null;
        root.replaceChildren(shell);
        learn.focus({ preventScroll: true });
      });
      return;
    }
    if (action === 'exit' || (action === 'finish' && !game.protectedSave && game.result)) {
      cleanup();
      if (action === 'exit') exit();
      else finish(game.result);
      return;
    }
    if (action === 'return' || action === 'standard') {
      if (!game.chooseRun(action === 'return')) return;
      move = game.state.move;
      selected = waiting(game.state)[0];
      turned = false;
      advised = null;
      render('', action);
      return;
    }
    if (action.startsWith('drive-')) return perform('d' + action.slice(6));
    if (action === 'hint') {
      advised = game.hint();
      if (advised?.[0] === 'p' || advised?.[0] === 'r') {
        selected = waiting(game.state).find(b => b.id === advised[1]);
        turned = advised[0] === 'r';
      }
      render(advice(game.state, advised, t), 'apply');
      return;
    }
    if (action === 'undo' || (action === 'apply' && advised === 'undo')) {
      game.undo();
      advised = null;
      selected = waiting(game.state)[0];
      turned = false;
      render(t(['한 수 되돌렸어요.', 'One move undone.']), 'undo');
      return;
    }
    if (action === 'apply' && advised) return perform(advised);
    if (action === 'go') return perform('go');
    if (action.startsWith('drop-')) return perform(packKey({ ...selected, turned, x: Number(action.slice(5)) }));
    advised = null;
    if (action.startsWith('box-')) {
      const id = action.slice(4);
      if (game.state.phase === 'unload') return perform('u' + id);
      const box = game.state.deck.find(b => b.id === id);
      render(id + ' ' + t(box.name) + ' → ' + t(move.rooms[box.room - 1]), action);
      return;
    }
    if (action === 'turn') turned = !turned;
    if (action.startsWith('pick-')) {
      selected = waiting(game.state).find(b => b.id === action.slice(5));
      turned = false;
    }
    render(selected.id + ' ' + t(selected.name) + ' → ' + t(move.rooms[selected.room - 1]), action);
  }

  function cleanup() {
    active = false;
    closePractice?.();
    shell.removeEventListener('click', click);
  }

  shell.addEventListener('click', click);
  render();
  return cleanup;
}
