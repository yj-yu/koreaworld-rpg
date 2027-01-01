import { cities, stages } from './fan-stages.js';
import { players } from './band-walk.js';
import { transferControls } from './transfer-controls.js';
import { draft, inviteCode, inviteSearch } from './fan-invite.js';

export function invitePanel(root, ui, db, map, helpers, source, back, open) {
  const { tr, add, signal } = ui;
  const { heading, button, select, money, city, time, parts, label, min } = helpers;
  const { tick } = transferControls(add, 'MEET1');
  const homeOptions = cities.map(id => [id, city(id)]);
  const showOptions = [['', tr('공연 자유', 'Any show')], ...stages.map((s, i) =>
    [i, time(s.start) + ' / ' + label(i)]).sort(([a], [b]) => stages[a].start - stages[b].start)];
  const messages = {
    homes: tr('출발지를 두 곳으로 나누세요.', 'Choose different starting terminals.'),
    clock: tr('같은 날 출발보다 늦게 귀가하도록 설정하세요.', 'Return later the same day.'),
    budget: tr('예산은 0원부터 50만 원까지 정수로 입력하세요.', 'Enter a whole fare from 0 to 500,000 KRW.'),
    limits: tr('대기 한도는 0~360분, 지연 대비는 0~180분입니다.', 'Wait up to 360 minutes and allow up to 180 minutes of delay.'),
    instruments: tr('악기 구성을 확인하세요.', 'Check required instruments.'),
    show: tr('시간표의 공연을 선택하세요.', 'Select a scheduled performance.'),
    order: tr('서로 다른 장소의 공연을 시간순으로 선택하세요. 입장과 퇴장에 각 10분이 필요합니다.',
      'Pick different venues in time order. Allow ten minutes each for entry and exit.'),
    unreachable: tr('이 조건에서는 두 사람이 공연 두 개를 보고 귀가할 수 없습니다.',
      'No pair of shows gets both listeners home under these limits.'),
  };
  let job = draft(source), revision = 0, output;
  const history = [];
  function redraw() {
    revision++;
    heading(tr('동행 초대장 만들기', 'Create an invitation'));
    button(root, 'InviteBack', tr('공연 목록', 'Shows'), back);
    button(root, 'InviteReset', tr('처음 조건', 'Original rules'), () => {
      history.push(draft(job));
      job = draft(source);
      redraw();
    });
    button(root, 'InviteUndo', tr('제안 적용 취소', 'Undo suggestion'), () => {
      job = history.pop();
      redraw();
    }, !history.length);
    const from = add(root, 'article');
    for (const [i, home] of job.homes.entries()) {
      const text = (i === 0 ? 'A' : 'B') + tr(' 출발지', ' start');
      add(from, 'small', text);
      select(from, 'InviteHome' + i, text, homeOptions, home, value => { job.homes[i] = value; reset(); });
    }
    button(from, 'InviteSwap', tr('출발지 맞바꾸기', 'Swap starts'), () => { job.homes.reverse(); redraw(); });
    const schedule = add(root, 'article');
    for (const [key, text] of [['first', tr('첫 공연', 'First show')], ['second', tr('두 번째 공연', 'Second show')]]) {
      add(schedule, 'small', text);
      select(schedule, 'Invite' + key, text, showOptions, job[key] ?? '', v => {
        job[key] = v === '' ? null : Number(v);
        reset();
      });
    }
    const limits = add(root, 'article');
    function field(key, text, type, cap) {
      const wrap = add(limits, 'label');
      wrap.style.cssText = 'display:block;margin:8px 0';
      add(wrap, 'small', text);
      const input = add(wrap, 'input');
      input.style.cssText = 'display:block;width:100%;box-sizing:border-box;font-size:16px;padding:8px;min-width:0';
      input.type = type;
      input.dataset.key = 'invite' + key;
      if (type === 'time') {
        const pad = n => String(n).padStart(2, '0');
        if (Number.isInteger(job[key])) input.value = pad(Math.floor(job[key] / 60)) + ':' + pad(job[key] % 60);
      } else {
        input.min = '0';
        input.max = String(cap);
        input.step = '1';
        input.value = Number.isInteger(job[key]) ? String(job[key]) : '';
      }
      input.oninput = () => {
        job[key] = type === 'time' ? input.valueAsNumber / 60000 : input.valueAsNumber;
        reset();
      };
    }
    field('start', tr('출발 가능 시각', 'Earliest start'), 'time');
    field('end', tr('귀가 기한', 'Home by'), 'time');
    field('budget', tr('두 사람 예산 (원)', 'Combined budget (KRW)'), 'number', 500000);
    field('wait', tr('친구를 기다리는 시간 한도 (분)', 'Maximum wait for a friend (min)'), 'number', 360);
    field('delay', tr('차량 지연 대비 (분)', 'Delay allowance (min)'), 'number', 180);
    const instruments = add(root, 'article');
    add(instruments, 'strong', tr('두 공연에서 들을 악기', 'Instruments to hear across both shows'));
    for (const [i, performer] of players.entries()) {
      const item = tick(instruments, tr(...performer.part), !!(job.parts & (1 << i)), i === 0, () => {
        job.parts = item.checked ? job.parts | (1 << i) : job.parts & ~(1 << i);
        reset();
      });
      item.dataset.key = 'invitePart' + i;
    }
    button(root, 'InviteSearch', tr('왕복 일정 찾기', 'Check round trips'), search);
    output = add(root, 'section');
    output.setAttribute('aria-live', 'polite');
  }
  function reset() {
    revision++;
    output.replaceChildren();
  }
  function explain({ key, job: next }) {
    switch (key) {
      case 'start': return tr('출발 가능 시각 ', 'Start at ') + time(next.start);
      case 'end': return tr('귀가 기한 ', 'Return by ') + time(next.end);
      case 'wait': return tr('대기 한도 ', 'Wait limit ') + min(next.wait);
      case 'delay': return tr('지연 대비 ', 'Cushion ') + min(next.delay);
      case 'budget': return tr('예산 ', 'Budget ') + money(next.budget);
      case 'first': return tr('첫 공연 자유', 'Any first show');
      case 'second': return tr('두 번째 공연 자유', 'Any second show');
      case 'parts': return tr('악기 조건 ', 'Required ') + parts(next.parts);
      default: return tr('출발지만 유지하고 다른 조건 완화', 'Keep only the starting terminals');
    }
  }
  async function search() {
    reset();
    const id = revision;
    const note = add(output, 'strong', tr('운행편 확인 중', 'Checking services'));
    note.dataset.key = 'inviteResult';
    await new Promise(resolve => setTimeout(resolve, 0));
    if (!note.isConnected || id !== revision || signal.aborted) return;
    const result = inviteSearch(map, job);
    if (result.error) {
      note.textContent = messages[result.error];
      for (const suggestion of result.alternatives) {
        const row = add(output, 'article');
        add(row, 'strong', explain(suggestion));
        add(row, 'p', label(suggestion.plan.first) + ' → ' + label(suggestion.plan.second) +
          ' / ' + money(suggestion.plan.cost));
        button(row, 'InviteTry' + suggestion.key, tr('조건 적용', 'Apply change'), () => {
          history.push(draft(job));
          if (history.length > 20) history.shift();
          job = draft(suggestion.job);
          redraw();
          search();
        });
      }
    } else {
      note.textContent = tr('가능한 공연 조합 ', 'Show pairs ') + result.options.length;
      const p = result.best;
      add(output, 'p', tr('최저 운임 ', 'Lowest fare ') + money(p.cost) + ' / ' + label(p.first) + ' → ' + label(p.second));
      button(output, 'InviteOpen', tr('초대장과 표 열기', 'Open invitation and tickets'),
        () => open(inviteCode(db, job), result.options));
    }
    output.tabIndex = -1;
    output.focus();
  }
  redraw();
}
