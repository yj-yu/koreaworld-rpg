import { neighbours } from './neighbours.js';
import { talks } from './encounter.js';
import { contests, criteria, postcard, readCard, retarget, compareCards } from './postcards.js';
import { capacity, mailbox } from './mailbox.js';

const box = mailbox();
export const receivedCards = box;
export function visitChallenge(code) {
  panel.view = 'inbox';
  panel.filter = 0;
  panel.message = '';
  selectCard(code);
}
export const personalRecords = { list: box.sent, record: box.record };
export function localRuns() {
  const runs = new Map();
  for (const card of box.sent()) {
    if (card.mode !== 'solo') continue;
    const run = retarget(card.code, 'time');
    runs.set(run.code, run);
  }
  return [...runs.values()];
}
const panel = {
  draft: '', message: '', selected: null, pending: null, filter: 0, row: 0, step: 0,
  exportGoal: 'time', view: 'inbox', personal: 0, reveal: false,
};
const filters = ['all', 'unplayed', 'behind', 'cleared'];
const goals = {
  reserve: ['두 상황 모두 확보한 여유', 'Guaranteed spare time'],
  maxWalk: ['최장 도보 거리 줄이기', 'Minimize longest walk'],
  maxPasses: ['최대 표 사용량 줄이기', 'Minimize peak pass use'],
  time: ['빠른 도착', 'Earliest arrival'],
  walk: ['짧은 도보', 'Least walking'],
  passes: ['표 아끼기', 'Fewest passes'],
  gap: ['동시 도착', 'Smallest gap'],
};
const types = {
  alerts: ['돌발 소식', 'Bulletins'],
  solo: ['이웃 의뢰', 'Neighbour requests'],
  pair: ['두 사람의 약속', 'Rendezvous'],
  crew: ['봉사팀 배차', 'Crew routes'],
};
const verdicts = {
  win: ['내 기록이 앞섭니다.', 'Your record leads.'],
  loss: ['상대 기록이 앞섭니다.', 'The other record leads.'],
  tie: ['두 기록이 같습니다.', 'Tied on this objective.'],
};

function title(card, tr) {
  const stage = contests[card.mode][card.index];
  const name = stage.title || [stage.ko, stage.en];
  return tr(...types[card.mode]) + ' / ' + tr(...name);
}

function score(metric, n, tr, minute, difference = false) {
  if (metric === 'time' && !difference) return minute(n);
  const value = (difference && n > 0 ? '+' : '') + n;
  if (metric === 'walk' || metric === 'maxWalk') return value + ' m';
  if (metric === 'passes' || metric === 'maxPasses') return '🚲 ' + value;
  return value + tr('분', ' min');
}

export function shareRow(ui, parent, card) {
  const { add, tr } = ui;
  const row = add(parent, 'section');
  const field = add(row, 'input');
  field.readOnly = true;
  field.spellcheck = false;
  field.value = card.code;
  field.setAttribute('aria-label', tr('내 도전 코드', 'My challenge code'));
  field.dataset.key = 'outCode';
  field.style.cssText = 'flex:1 1 220px;width:100%;padding:10px;font:14px monospace;border-radius:7px';
  field.onclick = () => field.select();
  const copy = add(row, 'button', tr('코드 복사', 'Copy code'));
  copy.type = 'button';
  copy.dataset.key = 'copyCode';
  const note = add(parent, 'small');
  note.setAttribute('role', 'status');
  copy.onclick = async () => {
    try {
      await navigator.clipboard.writeText(card.code);
      note.textContent = tr('복사했습니다.', 'Copied.');
    } catch {
      if (!field.isConnected) return;
      field.focus();
      field.select();
      note.textContent = tr('선택된 코드를 직접 복사하세요.', 'Copy the selected code manually.');
    }
  };
}

function selectCard(code) {
  panel.selected = code;
  panel.pending = null;
  panel.row = 0;
  panel.step = 0;
  panel.reveal = false;
}

// Enter through a live, completed board only. Decoding a postcard in the
// inbox uses a separate path that never calls record().
let lastRun;
export function finishPanel(ui, parent, mode, index, choices) {
  const { tr, add, action, minute, select } = ui;
  const target = box.target(mode, index);
  const run = choices && postcard(mode, index, choices);
  if (!target && !run) return;
  const card = add(parent, 'article');
  if (target) {
    const goal = target.goal;
    add(card, 'strong', tr('도전 목표 ', 'Challenge ') + tr(...goals[goal]) + ' / ' +
      score(goal, target.metrics[goal], tr, minute));
    const comparison = compareCards(run, target);
    if (comparison) {
      add(card, 'p', tr(...verdicts[comparison.result]) + ' ' +
        score(goal, comparison.differences[goal], tr, minute, true), comparison.result === 'loss' ? 'warn' : 'ok');
    }
    action(card, 'reviewCard', tr('도전 기록 보기', 'Review challenge'), () => {
      panel.view = 'inbox';
      panel.filter = 0;
      selectCard(target.code);
      ui.navigate('post');
    });
  }
  if (!run) return;
  if (run.code !== lastRun) {
    box.record(run.code);
    lastRun = run.code;
    panel.exportGoal = target?.goal || run.goal;
  }
  const available = criteria(mode);
  const goal = available.includes(panel.exportGoal) ? panel.exportGoal : run.goal;
  add(card, 'small', tr('도전 기준을 골라 이 경로를 공유하세요.', 'Choose a goal to share this route.'));
  select(card, 'exportGoal', tr('도전 기준', 'Challenge objective'),
    available.map(g => tr(...goals[g]) + ' / ' + score(g, run.metrics[g], tr, minute)),
    available.indexOf(goal), i => { panel.exportGoal = available[i]; });
  shareRow(ui, card, retarget(run.code, goal));
  if (mode === 'solo') action(card, 'makeCase', tr('이 경로로 사건 만들기', 'Make a case from this trip'),
    () => ui.navigate('studio', run.code));
}

function breakdown(ui, parent, match) {
  const { tr, add, select, action, minute } = ui;
  const { opponent, personal, comparison } = match;
  const name = id => tr(neighbours[id].displayName, neighbours[id].en);
  const format = (goal, value, diff) => score(goal, value, tr, minute, diff);
  add(parent, 'strong', title(opponent, tr));
  add(parent, 'p', tr('도전 기준 ', 'Objective ') + tr(...goals[opponent.goal]));
  if (comparison) add(parent, 'strong', tr(...verdicts[comparison.result]), comparison.result === 'loss' ? 'warn' : 'ok');
  add(parent, 'small', personal ? tr('상대 / 내 최고 기록 / 차이', 'Opponent / Personal best / Change') :
    tr('이 의뢰를 완료하면 내 기록과 비교할 수 있습니다.', 'Complete the mission to compare your own run.'));
  for (const g of criteria(opponent.mode)) {
    const values = [format(g, opponent.metrics[g])];
    if (personal) values.push(format(g, personal.metrics[g]), format(g, comparison.differences[g], true));
    add(parent, 'div', tr(...goals[g]) + '  ' + values.join(' / '), g === opponent.goal ? 'ok' : '');
  }
  const buttons = add(parent, 'section');
  action(buttons, 'playCard', tr('도전하러 가기', 'Play challenge'), () => {
    box.pin(opponent.code);
    ui.navigate(opponent.mode, opponent.index);
  }).className = 'go';
  if (match.pinned) action(buttons, 'unpinCard', tr('목표 해제', 'Unpin'), () => box.pin(null));
  action(buttons, 'revealCard', panel.reveal ? tr('경로 가리기', 'Hide route') : tr('경로 공개', 'Reveal route'),
    () => { panel.reveal = !panel.reveal; });
  add(parent, 'small', tr('진행 중인 경로에서 이어집니다. 상대 경로는 직접 공개할 때만 보입니다.',
    'Resume where you left off. Reveal the other route only if you want to see it.'));
  if (!panel.reveal) return;
  if (opponent.rows.length > 1) {
    select(parent, 'cardRow', opponent.mode === 'alerts' ? tr('상황', 'Outcome') : tr('이동자', 'Traveller'),
      opponent.rows.map((row, i) => String.fromCharCode(65 + i) + ' → ' + name(row.at(-1).who)),
      panel.row, i => { panel.row = i; panel.step = 0; });
  }
  const other = opponent.rows[panel.row];
  if (opponent.mode === 'alerts') {
    const stage = contests.alerts[opponent.index];
    const outcome = stage.outcomes[panel.row];
    add(parent, 'p', tr(...outcome.story));
    add(parent, 'small', tr('공통 이동 ', 'Shared moves ') + stage.fork + tr(' / 마감 ', ' / Deadline ') +
      minute(outcome.deadline) + tr(' / 상대 여유 ', ' / Opponent reserve ') +
      format('reserve', outcome.deadline - other.at(-1).finish));
  }
  const diff = comparison?.rows[panel.row];
  if (diff) {
    if (diff.fork < 0) add(parent, 'p', tr('같은 선택으로 도착했습니다.', 'Both made identical choices.'));
    else action(parent, 'cardFork', tr('처음 갈린 선택으로 이동 ', 'First different choice ') + (diff.fork + 1),
      () => { panel.step = diff.fork; });
  }
  select(parent, 'cardLeg', tr('이동 단계', 'Route step'), other.map((leg, i) =>
    (i + 1) + '. ' + name(leg.who) + ' / ' + minute(leg.finish)), panel.step, i => { panel.step = i; });
  function showLeg(label, leg) {
    add(parent, 'strong', label + ' / ' + name(leg.who));
    if (leg.talk != null) add(parent, 'small', tr(...talks[leg.talk].label) +
      (leg.errand ? tr(' / 부탁 완료', ' / Errand done') : ''));
    add(parent, 'div', (leg.ride ? tr('자전거', 'Bike') : tr('도보', 'Walk')) + ' ' +
      leg.metres + ' m / ' + minute(leg.depart) + ' → ' + minute(leg.arrive));
    if (leg.wait) add(parent, 'small', tr('휴식 대기 ', 'Break delay ') + format('gap', leg.wait));
    if (leg.talk == null) add(parent, 'small', tr('대화 종료 ', 'Meeting ends ') + minute(leg.finish));
  }
  showLeg(tr('상대', 'Opponent'), other[panel.step]);
  if (diff) {
    const leg = diff.legs[panel.step];
    showLeg(tr('나', 'You'), leg.step);
    add(parent, 'small', tr('이 단계까지의 시각 차이 ', 'Time difference at this step ') + format('time', leg.delta, true));
  }
}

export function postPanel(ui) {
  const { main, tr, add, action, select, minute } = ui;
  const tabs = add(main, 'nav');
  action(tabs, 'inbox', tr('받은 도전', 'Inbox'), () => { panel.view = 'inbox'; })
    .setAttribute('aria-pressed', String(panel.view === 'inbox'));
  action(tabs, 'records', tr('내 최고 기록', 'My records'), () => { panel.view = 'records'; })
    .setAttribute('aria-pressed', String(panel.view === 'records'));
  add(main, 'small', tr('이 탭을 닫으면 기록이 사라집니다. 남길 코드는 따로 복사하세요.',
    'Records last for this tab. Copy any codes you want to keep.'));
  if (panel.view === 'records') {
    const cards = box.sent();
    if (!cards.length) {
      add(main, 'p', tr('의뢰를 완료하거나 배차를 확정하면 기준별 최고 기록이 쌓입니다.',
        'Finish a request or confirm a crew to keep a personal best for each objective.'));
      return;
    }
    const item = add(main, 'article');
    select(item, 'personal', tr('공유할 기록', 'Record to share'), cards.map(c =>
      title(c, tr) + ' / ' + tr(...goals[c.goal])), panel.personal, i => { panel.personal = i; });
    const selected = cards[panel.personal];
    add(item, 'p', tr(...goals[selected.goal]) + ' / ' + score(selected.goal, selected.metrics[selected.goal], tr, minute));
    shareRow(ui, item, selected);
    return;
  }
  const input = add(main, 'article');
  add(input, 'strong', tr('도전 코드 받기', 'Enter a challenge code'));
  const row = add(input, 'section');
  const field = add(row, 'input');
  field.placeholder = 'SI1-';
  field.value = panel.draft;
  field.dataset.key = 'cardInput';
  field.spellcheck = false;
  field.autocomplete = 'off';
  field.setAttribute('aria-label', tr('받은 코드', 'Incoming code'));
  field.style.cssText = 'flex:1 1 190px;width:100%;padding:10px;font:15px monospace;border-radius:7px';
  field.oninput = () => { panel.draft = field.value.slice(0, 49); };
  const receive = action(row, 'receive', tr('검증하고 받기', 'Verify and add'), () => {
    panel.message = box.receive(panel.draft);
    if (panel.message === 'received' || panel.message === 'duplicate') {
      selectCard(readCard(panel.draft).code);
      panel.filter = 0;
      panel.draft = '';
    }
  });
  field.onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) receive.click(); };
  const messages = {
    invalid: tr('코드 또는 경로가 올바르지 않습니다.', 'Invalid code or route.'),
    duplicate: tr('이미 받은 도전입니다.', 'Already in your inbox.'),
    full: tr('빈자리가 없습니다. 받은 도전을 하나 지워 주세요.', 'Inbox full. Remove a challenge to make room.'),
    received: tr('완주 경로를 확인했습니다.', 'Completed route verified.'),
  };
  if (panel.message) add(input, 'div', messages[panel.message]).setAttribute('role', 'status');
  const results = box.list(filters[panel.filter]);
  const actions = add(main, 'section');
  add(actions, 'strong', box.list().length + ' / ' + capacity);
  select(actions, 'filterCards', tr('도전 분류', 'Filter inbox'),
    [tr('전체', 'All'), tr('미완료', 'Unplayed'), tr('재도전', 'Behind'), tr('동점 이상', 'Tied or ahead')],
    panel.filter, i => { panel.filter = i; selectCard(null); });
  if (!results.length) {
    add(main, 'p', tr('표시할 도전이 없습니다.', 'No matching challenges.'));
    return;
  }
  if (!results.some(m => m.opponent.code === panel.selected)) selectCard(results[0].opponent.code);
  const current = results.findIndex(m => m.opponent.code === panel.selected);
  const detail = add(main, 'article');
  select(detail, 'pickCard', tr('받은 도전 선택', 'Choose a challenge'),
    results.map(({ opponent: c, pinned }) => (pinned ? '★ ' : '') + title(c, tr) + ' / ' +
      tr(...goals[c.goal]) + ' / ' + score(c.goal, c.metrics[c.goal], tr, minute)),
    current, i => selectCard(results[i].opponent.code));
  breakdown(ui, detail, results[current]);
  const remove = add(main, 'section');
  if (panel.pending === panel.selected) {
    action(remove, 'removeCard', tr('받은 도전 삭제 확정', 'Confirm removal'), () => {
      box.remove(panel.selected);
      selectCard(null);
      panel.message = '';
    });
    action(remove, 'cancelRemove', tr('취소', 'Cancel'), () => { panel.pending = null; });
  } else action(remove, 'forgetCard', tr('받은 도전 삭제', 'Remove challenge'), () => { panel.pending = panel.selected; });
}
