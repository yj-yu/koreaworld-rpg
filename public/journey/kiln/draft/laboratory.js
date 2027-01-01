import { element, button, select } from '../../directory-controls.js';
import { archiveOf, asMatch, exchange, policies, simulate } from './counterplay.js';
import { compare, notebook, pack, setPiece, unpack } from './variations.js';
import { compareShelves, outcome, procession, results, ripple, roundName } from './comparison.js';
import { portrait } from './porcelain.js';
import { scans } from './swaps.js';

function rules(parent, t) {
  const intro = element('details', parent);
  element('summary', intro, t('선택을 다시 계산하는 방법', 'How choices are replayed'));
  for (const row of [
    ['완료한 대국에서 한 공방의 선택을 바꾸는 연습입니다. 상대의 번호표와 진열 칸은 원래대로 고정합니다. 연습은 대회에 반영되지 않습니다.',
      'Rehearse one studio’s choices after a completed match. Rivals keep their recorded tickets and cells. Trials never affect the championship.'],
    ['원한 그릇이 없으면 모든 공방에 같은 대체 기준을 씁니다. 형태 우선은 같은 형태, 같은 무늬, 맨 왼쪽 순입니다. 무늬 우선은 앞 두 조건을 바꿉니다.',
      'All studios use the same fallback. Form first tries a matching form, then pattern, then the leftmost piece. Pattern first reverses the first two checks.'],
    ['실제 상대가 어떻게 대응할지는 달라질 수 있습니다. 옆의 부호 있는 숫자는 내 점수에서 상대 최고점을 뺀 값입니다.',
      'Actual opponents may react differently. The signed number is your score minus the highest rival score.'],
  ]) element('p', intro, t(...row));
}

function exchangeField(parent, key, label, words, t, book, change) {
  const row = element('div', parent, null, 'kc-swap-field');
  const picker = select(row, Array.from({ length: 9 }, (_, i) => [String(i), String(i + 1)]));
  picker.setAttribute('aria-label', label);
  const apply = button(row, label, () => {
    const page = book();
    change(exchange(page.plan, key, page.round, picker.selectedIndex));
  });
  const refresh = () => {
    const page = book();
    const values = page.plan[key];
    values.forEach((value, i) => {
      const text = key === 'tickets' ? String(value) : words.cell(value);
      picker.options[i].text = roundName(i, t) + ' / ' + text;
    });
    picker.selectedIndex = page.round;
    apply.disabled = true;
  };
  picker.onchange = () => { apply.disabled = book().round === picker.selectedIndex; };
  return refresh;
}

function bookmarks(parent, words, t, archive, book, render) {
  const block = element('div', parent, null, 'kc-experiments');
  const entries = [0, 1].map(i => {
    const card = element('div', block, null, 'kc-card');
    const name = ['A', 'B'][i];
    const result = element('small', card);
    const tools = element('div', card, null, 'kc-tools');
    button(tools, name + t('에 보관', ' save'), () => {
      book().save(i);
      update();
    });
    const recall = button(tools, name + t(' 다시 보기', ' recall'), () => {
      if (book().recall(i)) render();
    });
    return { result, recall };
  });
  function update() {
    const pages = book().pages;
    entries.forEach(({ result, recall }, i) => {
      const page = pages[i];
      result.textContent = page ? outcome(simulate(archive, page.plan), t) : words.empty;
      recall.disabled = !page;
    });
  }
  return update;
}

function sharing(parent, t, archive, apply) {
  const block = element('details', parent, null, 'kc-variation-share');
  element('summary', block, t('연습과 대국 코드', 'Trial and match codes'));
  element('p', block, t('같은 원본 대국에서 연습 코드를 열 수 있습니다. 가상 결과만 복기하려면 대국 설정의 대국 기록 열기에 가상 대국 코드를 넣으세요.',
    'Open a trial code on the same original record. To watch just the alternate game, use its match code in Open a match.'));
  function copy(title) {
    const area = element('textarea', block);
    area.readOnly = true;
    area.setAttribute('aria-label', title);
    button(block, title, () => { area.focus(); area.select(); });
    return area;
  }
  const variation = copy(t('연습 코드 선택', 'Select trial code'));
  const replay = copy(t('가상 대국 코드 선택', 'Select alternate match code'));
  const input = element('textarea', block);
  input.maxLength = 180;
  input.setAttribute('aria-label', t('연습 코드 입력', 'Enter trial code'));
  const message = element('output', block);
  button(block, t('이 대국에서 불러오기', 'Load on this record'), () => {
    const result = unpack(archive, input.value.trim());
    if (!result) {
      message.textContent = t('이 대국에서 만든 올바른 연습 코드가 필요합니다.', 'Use a valid trial code for this match.');
      return;
    }
    apply(result);
    message.textContent = t('연습을 열었습니다.', 'Trial loaded.');
  });
  return (plan, round, branch) => {
    message.textContent = '';
    variation.value = pack(archive, plan, round);
    replay.value = asMatch(archive, branch);
  };
}

export function laboratory(root, game, words, t) {
  const panel = element('details', root, null, 'kc-variation');
  element('summary', panel, t('번호표를 바꿨다면?', 'What if I swapped tickets?'));
  let control;
  panel.ontoggle = () => {
    if (panel.open) {
      control ??= workspace(panel, archiveOf(game.code), words, t);
      control.render();
    } else control?.stop();
  };
}

function workspace(panel, archive, words, t) {
  const root = element('div', panel, null, 'kc-variation-body');
  rules(root, t);
  const seat = select(root, archive.seats.map((_, i) => [String(i), words.player(i)]));
  seat.setAttribute('aria-label', t('선택을 바꿀 공방', 'Studio to revise'));
  const books = archive.seats.map((_, i) => notebook(archive, i));
  const book = () => books[seat.selectedIndex];
  seat.onchange = render;
  const scores = results(root, t, words);
  const editor = element('section', root, null, 'kc-variation-editor');
  const round = select(editor, Array.from({ length: 9 }, (_, i) => [String(i), roundName(i, t)]));
  round.setAttribute('aria-label', t('바꿀 차례', 'Round to edit'));
  round.onchange = () => jump(round.selectedIndex);
  const policy = select(editor, [
    ['shape', t('대체 기준 / 형태 우선', 'Fallback / Form first')],
    ['color', t('대체 기준 / 무늬 우선', 'Fallback / Pattern first')],
    ['left', t('대체 기준 / 맨 왼쪽', 'Fallback / Leftmost')],
  ]);
  policy.onchange = () => change({ ...book().plan, policy: policies[policy.selectedIndex] });
  const tickets = exchangeField(editor, 'tickets', t('번호표 교환', 'Swap tickets'), words, t, book, change);
  const cells = exchangeField(editor, 'cells', t('진열 칸 교환', 'Swap cells'), words, t, book, change);
  const available = element('p', editor);
  element('small', editor, t('선점된 그릇도 희망품으로 고른 뒤 번호표를 교환해 보세요. 모두 원래 그릇을 원하면 순서만 바뀝니다.',
    'Request an earlier pick, then swap tickets to try to claim it. If everyone wants their original piece, only the order changes.'));
  const pieces = element('div', editor, null, 'kc-draft-pool kc-variation-pieces');
  const tools = element('div', editor, null, 'kc-tools');
  const undo = button(tools, t('변경 무르기', 'Undo change'), () => { if (book().undo()) render(); });
  const redo = button(tools, t('변경 되살리기', 'Redo change'), () => { if (book().redo()) render(); });
  button(tools, t('기록대로 되돌리기', 'Reset to record'), () => { if (book().reset()) render(); });
  const save = bookmarks(root, words, t, archive, book, render);
  const scan = scans(root, t, words, archive, next => {
    change(next);
    editor.scrollIntoView({ block: 'center' });
  });
  const order = procession(root, words, t);
  const shelves = compareShelves(root, t, words, archive);
  const effects = ripple(root, t, words);
  const share = sharing(root, t, archive, ({ plan, round }) => {
    seat.selectedIndex = plan.seat;
    book().push(plan, round);
    jump(round);
  });
  function change(next) {
    if (next && book().push(next)) render();
  }
  function jump(i) {
    if (!book().select(i)) return;
    render();
    editor.scrollIntoView({ block: 'center' });
  }
  function render() {
    const page = book();
    const { plan, round: step } = page;
    const trial = compare(archive, plan);
    const day = trial.branch.days[step];
    const pick = day.picks[plan.seat];
    scores(plan, trial, step, jump);
    round.selectedIndex = step;
    policy.value = plan.policy;
    tickets();
    cells();
    available.textContent = t('내 선택 순서 ', 'My pick position ') + (pick.position + 1) +
      t(' / 희망 ', ' / Wanted ') + words.piece(pick.wish);
    pieces.replaceChildren();
    for (const piece of new Set(day.pool)) {
      const key = button(pieces, '', () => change(setPiece(archive, plan, step, piece)));
      key.setAttribute('aria-pressed', String(piece === pick.wish));
      portrait(key, piece, words.piece(piece));
      key.dataset.piece = String(piece);
      element('small', key, words.piece(piece));
      if (!pick.options.includes(piece)) element('small', key, t('선점됨', 'Taken earlier'), 'kc-preempted');
    }
    undo.disabled = !page.canUndo;
    redo.disabled = !page.canRedo;
    save();
    scan.load(plan, step);
    order(day);
    shelves(trial, step, plan.seat);
    effects(trial, jump);
    share(plan, step, trial.branch);
  }
  return { render, stop: scan.stop };
}
