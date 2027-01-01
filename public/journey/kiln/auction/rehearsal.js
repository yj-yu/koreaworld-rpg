import { element, button, select } from '../../directory-controls.js';
import { source, variations, intervals, rate, writePlan } from './revision.js';
import { runner } from './probes.js';
import { impact, comparisons } from './impact.js';
import { scanner } from './scan.js';

function policies(parent, t) {
  const key = select(parent, [
    ['keep', t('이후 입찰 유지', 'Keep later bids')],
    ['pass', t('이후 모두 포기', 'Pass from then on')],
    ['match', t('이후 짝 수집', 'Then seek pairs')],
    ['saver', t('이후 절약', 'Then conserve')],
    ['collector', t('이후 주제 수집', 'Then collect featured works')],
    ['anchor', t('이후 대칭 수집', 'Then seek symmetry')],
  ]);
  key.setAttribute('aria-label', t('이후 회차 방침', 'Later rounds'));
  return key;
}

function saveSlots(parent, t, notebook, refresh) {
  const panel = element('div', parent, null, 'kc-tools kc-sale-slots');
  const keys = ['A', 'B'].map((letter, i) => {
    button(panel, letter + t(' 보관', ' save'), () => {
      notebook.save(i);
      sync();
    });
    return button(panel, letter + t(' 호출', ' load'), () => {
      if (notebook.load(i)) refresh();
    });
  });
  function sync() {
    notebook.pages.forEach((entry, i) => { keys[i].disabled = !entry; });
  }
  return sync;
}

function transfer(parent, t, original, notebook, refresh) {
  const panel = element('details', parent, null, 'kc-shipping kc-rehearsal-transfer');
  element('summary', panel, t('경매 연습안 교환', 'Exchange bid studies'));
  element('p', panel, t('첫 코드는 같은 원본의 연습실에서만 읽습니다. 둘째 코드는 최고점 배열로 완주한 결과이며 일반 경매 설정에서 엽니다.',
    'The first code needs the same original record. The second opens in auction setup as a completed game with optimal displays.'));
  const plan = element('textarea', panel);
  plan.readOnly = true;
  plan.setAttribute('aria-label', t('현재 경매 연습안', 'Current bid study'));
  const finished = element('textarea', panel);
  finished.readOnly = true;
  finished.setAttribute('aria-label', t('연습 경매 완주 코드', 'Completed practice auction'));
  const entry = element('textarea', panel);
  entry.maxLength = 202;
  entry.setAttribute('aria-label', t('받은 경매 연습안', 'Incoming bid study'));
  const message = element('output', panel);
  button(panel, t('연습안 적용', 'Load bid study'), () => {
    if (!notebook.restore(entry.value.trim())) {
      message.textContent = t('같은 원본의 연습 코드인지 확인하세요.', 'Check the study code and its original record.');
      return;
    }
    entry.value = message.textContent = '';
    refresh();
  });
  return {
    sync() {
      plan.value = writePlan(original, notebook.current, notebook.round);
      finished.value = '';
    },
    finish(code) { finished.value = code; },
  };
}

function build(root, words, original, signal) {
  const { t, round, curator } = words;
  const notebook = variations(original);
  const summary = comparisons(root, words, original);
  const job = runner(root, signal);
  const cache = new Map();
  const editor = element('div', root, null, 'kc-sale-reviser');
  const choice = select(editor, original.bids.map((_, i) => [i, round(i)]));
  choice.setAttribute('aria-label', t('입찰을 바꿀 회차', 'Round to revise'));
  choice.onchange = () => jump(choice.selectedIndex);
  const budget = element('strong', editor);
  const lots = element('div', editor, null, 'kc-auction-lots');
  const alert = element('output', editor);
  const tools = element('div', editor, null, 'kc-tools');
  const lower = button(tools, t('이기는 금액으로 맞추기', 'Set winning thresholds'), () => {
    fill(bounds.map(row => row.amount));
  });
  button(tools, t('세 금액 지우기', 'Clear three amounts'), () => fill([0, 0, 0]));
  button(tools, t('원래 입찰 채우기', 'Copy recorded bids'), () => fill(original.bids[notebook.round]));
  const policy = policies(editor, t);
  const apply = button(editor, t('이 회차부터 재계산', 'Recompute from here'), () => accept(read(), policy.value));
  apply.className = 'kc-sale-apply';
  const memo = element('div', editor, null, 'kc-tools kc-sale-undo');
  const undo = button(memo, t('입찰 변경 무르기', 'Undo revised bids'), () => { notebook.undo(); refresh(); });
  const redo = button(memo, t('입찰 변경 되살리기', 'Redo revised bids'), () => { notebook.redo(); refresh(); });
  button(memo, t('원본 경매로 초기화', 'Reset to recorded sale'), () => { notebook.reset(); refresh(); });
  const slots = saveSlots(root, t, notebook, refresh);
  const scan = scanner(root, words, original, signal, accept);
  const effects = impact(root, words, original, jump);
  const share = transfer(root, t, original, notebook, refresh);
  let inputs = [], bounds = [], left = 0;
  policy.onchange = () => scan.update(notebook.current, notebook.round, policy.value);
  function jump(index) {
    if (!notebook.select(index)) return;
    refresh();
    editor.scrollIntoView({ block: 'center' });
  }
  function read() { return inputs.map(control => Number(control.value)); }
  function fill(values) {
    inputs.forEach((key, i) => { key.value = values[i]; });
    validate();
  }
  function validate() {
    const cost = read().reduce((sum, price) => sum + price, 0);
    apply.disabled = cost > left;
    alert.textContent = cost > left ? t('부족한 예산 ', 'Budget shortfall ') + (cost - left) :
      t('입찰 합계 ', 'Bids placed ') + cost + ' / ' + left;
    alert.classList.toggle('kc-over', apply.disabled);
  }
  function accept(values, tail) {
    if (!notebook.update(values, tail)) return;
    refresh();
    root.scrollIntoView({ block: 'start' });
  }
  function refresh() {
    const { current, round: index } = notebook;
    const state = current.before[index];
    const { book } = state;
    left = state.accounts[0].balance;
    choice.selectedIndex = index;
    for (const option of choice.options) option.disabled = option.index >= current.before.length;
    budget.textContent = words.balance(left);
    lots.replaceChildren();
    bounds = intervals(state);
    inputs = bounds.map(({ lot, amount, price, opponent, rivalBid }, column) => {
      const card = element('div', lots);
      words.tile(card, book, lot.id);
      const options = [[0, t('포기', 'Pass')]];
      for (let n = lot.reserve; n <= book.rules.budget; n++) options.push([n, String(n)]);
      const key = select(card, options);
      key.className = 'kc-bid';
      key.value = current.bids[index][column];
      key.setAttribute('aria-label', words.name(book, lot.id) + t(' 연습 입찰', ' trial bid'));
      key.onchange = validate;
      element('small', card, t('원래 입찰 ', 'Original bid ') + original.bids[index][column]);
      element('small', card, t('최고 상대 ', 'Best rival ') + (opponent === null ? '-' : curator(book, opponent) + ' ' + rivalBid));
      element('small', card, t('최소 낙찰가 ', 'Winning threshold ') + amount + t(' / 결제 ', ' / Paid ') + price);
      return key;
    });
    lower.disabled = bounds.some(row => row.amount > book.rules.budget);
    validate();
    undo.disabled = !notebook.canUndo;
    redo.disabled = !notebook.canRedo;
    slots();
    effects(current);
    scan.update(current, index, policy.value);
    share.sync();
    job.cancel();
    if (current.paused) {
      summary.clear(round(current.state.round) + t('에서 중단 / 부족한 예산 ', ' stopped / short by ') +
        current.short + t(' / 금액을 조정하세요.', ' / Adjust your bids.'));
      return;
    }
    summary.clear(t('새 전시 평가 중', 'Evaluating new exhibition'));
    job.start(rate(original, current, cache), n => {
      summary.clear(t('검토한 진열 ', 'Layouts examined ') + n);
    }, result => {
      summary.finish(result);
      share.finish(result.code);
    });
  }
  return { refresh, cancel() { scan.cancel(); job.cancel(); } };
}

export function practice(parent, words, game, signal) {
  const { t } = words;
  const panel = element('details', parent, null, 'kc-rehearsal');
  element('summary', panel, t('그때 입찰을 바꿨다면?', 'What if I had bid differently?'));
  element('p', panel, t('이번 경매 기록과 순회전 별은 그대로입니다. 상대는 달라진 소장품과 예산으로 다시 입찰합니다. 이후 예산이 모자라면 그 회차에서 멈춥니다.',
    'Your record and stars stay intact. Rivals bid again using their revised collections and budgets. Later shortfalls pause the study.'));
  let lab;
  panel.ontoggle = () => {
    if (!panel.open) return lab?.cancel();
    lab ??= build(panel, words, source(game.code), signal);
    lab.refresh();
  };
  return {
    resume() { if (panel.open) lab?.refresh(); },
    cancel() { lab?.cancel(); },
  };
}
