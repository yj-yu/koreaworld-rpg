import { transferControls } from './transfer-controls.js';
import { priorities } from './south-compare.js';
import { tally, preferences } from './south-guide.js';
import {
  raceCode, tripCode, readTicket, maxTicket, splits, verdict, pacer, arrivals,
} from './south-ticket.js';

function summary(s, { tr, when, won }) {
  const { time, work, money, friends } = tally(s);
  return when(time) + ' / ' + won(money) + ' / ' +
    tr('근무 ' + work + '회 / 인연 ' + friends + '명', work + ' shifts / ' + friends + ' friends');
}

const signed = n => (n > 0 ? '+' : '') + n;
const outcome = { won: ['승리', 'Win'], lost: ['패배', 'Loss'], tie: ['무승부', 'Tie'] };

export function showPace(ui, run, input) {
  const { add, main, tr, action } = ui;
  const { city, word, when, stop } = input;
  const { opponent, book, cursor } = run;
  if (!opponent) return;
  const s = book[cursor];
  const panel = add(main, 'article');
  panel.dataset.key = 'southPace';
  const outcomeKey = verdict(s, opponent);
  const title = outcomeKey ? tr(...outcome[outcomeKey]) : tr('친구와 대결', 'Race a friend');
  add(panel, 'strong', title + ' / ' + tr(...priorities[opponent.priority]));
  add(panel, 'small', tr('상대 기록 ', 'Target ') + summary(opponent.finish, { ...input, tr }));
  if (opponent.priority !== 'time') {
    add(panel, 'small', tr('같은 기록이면 먼저 도착한 쪽이 이깁니다.', 'Earlier arrival breaks a tie.'));
  }
  const p = pacer(opponent, s.time);
  if (!outcomeKey) {
    const activity = p.kind === 'wait' ? tr('대기', 'Waiting') :
      p.kind === 'finished' ? tr('도착', 'Finished') : word(p.kind);
    const dest = p.to && p.to !== p.at ? ' → ' + city(p.to) : '';
    add(panel, 'p', tr('지금 상대는 ', 'Rival now ') + city(p.at) + dest + ' / ' + activity + ' / ' + when(p.until));
  }
  const rows = splits(run);
  if (rows.length) {
    const last = rows.at(-1);
    const diff = Math.abs(last.minutes);
    const time = last.minutes < 0 ? tr(diff + '분 앞섬', diff + ' min ahead') :
      last.minutes > 0 ? tr(diff + '분 뒤처짐', diff + ' min behind') : tr('동시 도착', 'Level');
    add(panel, 'p', city(last.at) + ' / ' + time);
  }
  const detail = add(panel, 'details');
  add(detail, 'summary', tr('상대 경로와 구간 기록', 'Rival route and splits'));
  add(detail, 'p', [...arrivals(opponent.timeline).keys()].map(city).join(' → '));
  if (rows.length) {
    add(detail, 'small', tr('같은 지역에 처음 도착했을 때의 차이입니다. 내 기록에서 상대 기록을 뺍니다.',
      'First arrival at shared stops. Your figures minus theirs.'));
    for (const r of rows) {
      add(detail, 'p', city(r.at) + ' / ' + signed(r.minutes) + tr('분', ' min') +
        ' / ₩' + signed(r.money) + tr(' / 근무 ', ' / Shifts ') + signed(r.work) +
        tr(' / 인연 ', ' / Friends ') + signed(r.friends));
    }
  }
  action(detail, 'southRaceStop', tr('경쟁만 끝내고 여행 계속', 'Leave race and keep trip'), stop);
}

export function tickets(ui, run, input) {
  const { add, main, tr, action } = ui;
  const { city, when, line, install, parked, swap, records, won } = input;
  const { area, button } = transferControls(add, 'TRIP1 / RACE1');
  const s = run.book[run.cursor];
  const info = state => summary(state, { tr, when, won });
  const pane = add(main, 'details');
  pane.dataset.key = 'southTickets';
  add(pane, 'summary', tr('이어하기와 친구 대결', 'Save a trip or race a friend'));
  add(pane, 'small', tr('탭을 닫기 전에 코드를 따로 보관하세요. 이어하기는 되돌린 이후의 행동과 대결 상대도 포함합니다. 운반은 정산한 작업만 남습니다.',
    'Keep the code before closing this tab. It includes redo moves and your rival. Only settled cargo jobs are saved.'));
  const tools = add(pane, 'nav');
  const field = area(pane, 'southCode', tr('여행 코드', 'Trip code'));
  field.maxLength = maxTicket;
  const preview = add(pane, 'div');
  preview.setAttribute('aria-live', 'polite');
  field.oninput = () => preview.replaceChildren();
  const output = code => {
    preview.replaceChildren();
    field.value = code;
    field.focus();
    field.select();
    add(preview, 'small', tr('선택한 코드를 복사하세요.', 'Copy the selected code.'));
  };
  button(tools, 'southExport', tr('이어하기 코드', 'Save code'), () => output(tripCode(run)));
  if (parked) {
    action(tools, 'southSwapTrip', tr('직전 여행과 교체', 'Swap with prior trip'), swap);
    add(pane, 'small', tr('직전 여행 ', 'Prior trip ') + city(parked.book[parked.cursor].at) +
      ' / ' + info(parked.book[parked.cursor]));
  }
  function inspect() {
    preview.replaceChildren();
    const raw = field.value.trim();
    const checked = readTicket(raw);
    if (!checked) {
      add(preview, 'p', tr('코드를 재현할 수 없습니다. 원본을 다시 확인하세요.', 'Cannot replay this code. Check the original.'), 'warn');
      return;
    }
    const { race, opponent, book, cursor } = checked;
    const target = race ? opponent.finish : book[cursor];
    const timeline = race ? opponent.timeline : book.slice(0, cursor + 1);
    add(preview, 'strong', city(target.at) + ' / ' + info(target));
    if (opponent) add(preview, 'p', tr('대결 기준 ', 'Race by ') + tr(...priorities[opponent.priority]));
    if (!race) {
      add(preview, 'small', tr('다시 진행 가능 ', 'Redo moves ') + (book.length - cursor - 1));
      if (target.end) add(preview, 'p', tr('종료한 여정입니다. 되돌릴 수 있습니다.', 'Ended trip. Undo is available.'));
    }
    const steps = add(preview, 'details');
    add(steps, 'summary', tr('경로 살펴보기', 'Review route'));
    for (const a of target.log) add(steps, 'p', when(a.depart) + ' / ' + city(a.from) + ' / ' + line(a));
    add(preview, 'p', [...arrivals(timeline).keys()].map(city).join(' → '));
    add(preview, 'small', tr('현재 여행은 직전 여행으로 남습니다. 이미 보관한 직전 여행은 교체됩니다.',
      'Your current trip becomes the prior trip, replacing any earlier backup.'));
    action(preview, 'southImport', race ? tr('서울에서 대결 시작', 'Race from Seoul') :
      tr('이어서 여행하기', 'Resume trip'), () => {
      if (field.value.trim() === raw) install(checked);
    });
  }
  button(tools, 'southInspect', tr('코드 확인', 'Preview'), inspect);
  const options = add(pane, 'article');
  add(options, 'strong', tr('완주 기록 대결', 'Challenge a finish'));
  add(options, 'small', tr('완주 경로와 승부 기준만 보냅니다. 최고 기록은 이 탭에서 완주한 여행 중 선택됩니다.',
    'Share only the completed route and objective. Best results come from finishes in this tab.'));
  const choices = add(options, 'select');
  choices.dataset.key = 'southPriority';
  choices.setAttribute('aria-label', tr('승부 기준', 'Race objective'));
  choices.style.width = '100%';
  for (const key of preferences) add(choices, 'option', tr(...priorities[key])).value = key;
  const best = add(options, 'p');
  const controls = add(options, 'nav');
  if (s.at === 'cape') {
    button(controls, 'southRace', tr('이번 완주 코드', 'Share this finish'), () => output(raceCode(s, choices.value)));
  }
  const share = button(controls, 'southBest', tr('최고 기록 코드', 'Best result code'),
    () => output(raceCode(records.get(choices.value), choices.value)));
  choices.onchange = () => {
    const result = records.get(choices.value);
    best.textContent = result ? info(result) : tr('아직 완주 기록이 없습니다.', 'No finishes yet.');
    share.disabled = !result;
  };
  choices.onchange();
}
