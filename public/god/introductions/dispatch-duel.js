import { challenge, receive, standings, loadRace, rules, margins, codeLimit } from './dispatch-race.js';
import { instructions } from './dispatch-timeline.js';

const types = {
  open: ['기본 조건', 'Original limits'],
  purse: ['쓴 만큼만 지급', 'Match fare budget'],
  clock: ['전달 시각으로 마감 조정', 'Match delivery deadlines'],
  compact: ['가방과 승차 횟수 제한', 'Match bag and ride count'],
  all: ['세 가지 제한 모두', 'All three limits'],
};
const verdict = {
  win: ['기록 경신', 'Ahead'], tie: ['동점', 'Draw'],
  split: ['항목별 우열이 다릅니다', 'Mixed results'], loss: ['상대 기록 우세', 'Behind'],
};

export function duel(root, ui, db, log, race, snap, helpers, restart, ticket) {
  const { tr, add } = ui;
  const { button, select, time, money } = helpers;
  const ruleLabel = id => tr(...types[id]);
  const summary = target => time(target.time) + ' / ' + money(target.spent) + tr(' / 승차 ', ' / Rides ') + target.rides;
  const detail = add(root, 'details');
  detail.dataset.key = 'deskDuel';
  add(detail, 'summary', tr('기록 대결 / 코드 교환', 'Challenge a friend / codes'));
  add(detail, 'p', tr('시간, 요금, 승차 횟수 중 하나라도 줄이고 나머지를 유지하거나 줄이면 이깁니다. 추천 경로도 쓸 수 있습니다.',
    'Improve time, fare or ride count without losing ground on the others. Hints are allowed.'));
  add(detail, 'small', tr('기본 배송과 대결 기록은 분리됩니다. 창을 새로 고치기 전까지 대결 하나를 보관합니다.',
    'Separate from regular shifts. One challenge is kept until the page reloads.'));
  const field = (parent, key, label) => {
    const el = add(parent, 'textarea');
    el.dataset.key = 'desk' + key;
    el.setAttribute('aria-label', label);
    el.rows = 3;
    el.spellcheck = false;
    el.maxLength = codeLimit;
    el.style.cssText = 'display:block;box-sizing:border-box;width:100%;background:#10242c;color:white;font-size:16px';
    return el;
  };
  if (!race && log.rival) {
    const saved = receive(db, log.rival.code);
    if (saved) button(detail, 'ResumeRace', tr('대결 계속 / ', 'Resume / ') + tr(...saved.job.title),
      () => restart(true));
  }
  const input = field(detail, 'DuelIn', tr('받은 코드', 'Received code'));
  input.placeholder = tr('BAG1 또는 BAG2 코드', 'Paste BAG1 or BAG2 code');
  const note = add(detail, 'p');
  note.setAttribute('role', 'status');
  const actions = add(detail, 'nav');
  let approved;
  const reset = () => {
    note.textContent = '';
    approved = null;
    apply.textContent = tr('대결 시작', 'Start challenge');
  };
  const apply = button(actions, 'DuelLoad', '', () => {
    const status = loadRace(db, log, input.value, approved === input.value);
    if (status === 'ready') return restart(true);
    if (status === 'invalid') {
      note.textContent = tr('이 시간표에서 완주를 확인할 수 없습니다. 코드를 확인하세요.',
        'Cannot replay a complete route on this timetable. Check the code.');
      return;
    }
    approved = input.value;
    note.textContent = tr('이전 대결 기록이 사라집니다. 교체할까요?', 'Replace the previous challenge and its records?');
    apply.textContent = tr('기존 대결 교체', 'Replace challenge');
  });
  input.oninput = reset;
  reset();

  if (race) {
    const panel = add(root, 'article');
    panel.dataset.key = 'deskDuelBoard';
    const scores = standings(race, snap.state);
    add(panel, 'strong', tr('대결 / ', 'Challenge / ') + tr(...race.job.title));
    add(panel, 'small', ruleLabel(race.rule) + (race.margin ? ' +' + race.margin + tr('분', ' min') : ''));
    add(panel, 'p', tr('상대 ', 'Rival ') + summary(race.opponent));
    const delta = n => n > 0 ? '+' + n : String(n);
    if (scores.outcome) {
      add(panel, 'p', tr('나 ', 'You ') + summary(snap.state));
      add(panel, 'strong', tr(...verdict[scores.outcome]), 'ok').dataset.key = 'deskDuelResult';
      add(panel, 'small', tr('절약 ', 'Saved ') + delta(scores.time) + tr('분 / ', ' min / ') +
        '₩' + delta(scores.fare) + tr(' / 승차 ', ' / Rides ') + delta(scores.rides));
    }
    const breakdown = add(panel, 'details');
    add(breakdown, 'summary', tr('짐별 상대 기록과 내 기록', 'Rival and personal splits'));
    for (const r of scores.rows) {
      add(breakdown, 'p', tr(...r.name) + ' / ' + time(r.target) + ' → ' +
        (r.lead == null ? '?' : time(r.actual) + ' (' + delta(r.lead) + tr('분)', ' min)')));
    }
    ticket(breakdown, race.opponent, race.job, 'Rival');
    button(panel, 'DuelBack', tr('기본 배송으로', 'Regular shifts'), () => restart(false));
  }

  if (!snap.complete) {
    add(detail, 'small', tr('완주하면 내 경로로 대결을 만들 수 있습니다.', 'Finish to challenge someone with your route.'));
    return;
  }
  const maker = add(detail, 'article');
  add(maker, 'strong', tr('내 경로로 출제', 'Challenge with this run'));
  const index = race?.index ?? snap.index;
  const ids = instructions(snap.state);
  const style = select(maker, 'DuelRule', tr('대결 조건', 'Challenge rules'),
    rules.map(r => [r, ruleLabel(r)]), race?.rule || 'open', update);
  const grace = select(maker, 'DuelMargin', tr('마감 여유', 'Deadline margin'),
    margins.map(m => [m, tr('마감 여유 ', 'Margin ') + m + tr('분', ' min')]), race?.margin ?? 0, update);
  const preview = add(maker, 'div');
  const out = field(maker, 'DuelOut', tr('보낼 코드', 'Outgoing code'));
  out.readOnly = true;
  const choose = button(maker, 'DuelSelect', tr('코드 전체 선택', 'Select entire code'), () => {
    out.focus();
    out.select();
  });
  add(maker, 'small', tr('코드에는 경로와 규칙이 들어 있습니다. 복사해서 직접 전달하세요.',
    'Contains route choices and rules. Copy and send it yourself.'));
  function update() {
    grace.disabled = !['all', 'clock'].includes(style.value);
    const test = challenge(db, index, ids, style.value, grace.disabled ? 0 : Number(grace.value));
    preview.replaceChildren();
    choose.disabled = !test;
    out.value = test?.code || '';
    if (!test) {
      add(preview, 'p', tr('이 조건으로는 출제할 수 없습니다.', 'Cannot issue this challenge.'));
      return;
    }
    const { job } = test;
    add(preview, 'p', money(job.budget) + tr(' / 승차 ', ' / Rides ') + job.max + tr(' / 가방 ', ' / Bag ') + job.capacity);
    for (const p of job.parcels) add(preview, 'small', tr(...p.name) + ' / ' + time(p.due));
  }
  update();
}
