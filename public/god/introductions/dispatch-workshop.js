import { blueprint, catalogue, changeOrder, maxItems, newParcel, testDesign, towns } from './dispatch-design.js';
import { challenge, loadRace } from './dispatch-race.js';
import { instructions } from './dispatch-timeline.js';

const issues = {
  time: ['시각을 입력하세요.', 'Enter a time.'],
  window: ['인수와 전달에 각각 5분, 그 사이 이동할 시간이 필요합니다.',
    'Allow five minutes each for collection and handover, plus travel time.'],
  loop: ['인수지와 목적지를 다르게 고르세요.', 'Choose different pickup and delivery terminals.'],
  budget: ['예산은 1원부터 30만 원까지입니다.', 'Set a budget between ₩1 and ₩300,000.'],
};
const limits = {
  budget: ['예산', 'Budget'], max: ['최대 승차', 'Ride limit'],
  capacity: ['가방 칸', 'Bag slots'], due: ['마감', 'Deadlines'],
};
const objectives = {
  time: ['최단 시간', 'Earliest'], fare: ['최저 요금', 'Cheapest'], rides: ['최소 승차', 'Fewest rides'],
};

export function workshop(root, ui, db, log, source, helpers, back, ticket) {
  const { add, tr, signal } = ui;
  const { time, money, city, button, select } = helpers;
  const stations = towns.map(k => [k, city(k)]);
  const names = catalogue.map((n, i) => [i, tr(...n)]);
  const count = n => Array.from({ length: n }, (_, i) => [i + 1, String(i + 1)]);
  const limit = key => tr(...limits[key]);
  const label = i => tr('짐 ', 'Parcel ') + (i + 1);
  const draft = log.design ||= { job: structuredClone(source), past: [], future: [] };
  let active;
  function cancel() {
    active?.abort();
    active = null;
  }
  signal.addEventListener('abort', cancel, { once: true });
  function close(play) {
    cancel();
    signal.removeEventListener('abort', cancel);
    back(play);
  }
  function save() {
    draft.past.push(structuredClone(draft.job));
    if (draft.past.length > 40) draft.past.shift();
    draft.future.length = 0;
  }
  function history(from, to) {
    if (!from.length) return;
    to.push(draft.job);
    draft.job = from.pop();
    draw();
  }
  function draw(focus = 'Head') {
    cancel();
    root.replaceChildren();
    const job = draft.job;
    const head = add(root, 'article');
    add(head, 'strong', tr('배송 출제실', 'Shift workshop'));
    head.tabIndex = -1;
    head.style.scrollMarginTop = '86px';
    head.dataset.key = 'deskMakeHead';
    add(head, 'small', tr('현재 근무를 복사해서 시작합니다. 편집한 내용은 새로 고침 전까지 남습니다.',
      'Start with a copy of your shift. The draft lasts until you reload.'));
    const bar = add(head, 'nav');
    button(bar, 'MakeBack', tr('돌아가기', 'Back'), () => close(false));
    const undo = button(bar, 'MakeUndo', tr('실행 취소', 'Undo'), () => history(draft.past, draft.future), !draft.past.length);
    const redo = button(bar, 'MakeRedo', tr('다시 실행', 'Redo'), () => history(draft.future, draft.past), !draft.future.length);
    button(head, 'MakeClone', tr('지금 하던 근무 다시 복사', 'Copy current shift again'), () => {
      save();
      draft.job = structuredClone(source);
      draw();
    });
    const fields = add(root, 'div');
    const controls = add(root, 'nav');
    const check = button(controls, 'MakeTest', '', run);
    const report = add(root, 'div');
    report.setAttribute('aria-live', 'polite');
    report.dataset.key = 'deskMakeReport';
    function ready() {
      cancel();
      report.replaceChildren();
      check.textContent = tr('완주 가능성 확인', 'Check playability');
    }
    ready();
    function edit(target, key, value) {
      if (Object.is(target[key], value)) return;
      save();
      target[key] = value;
      undo.disabled = false;
      redo.disabled = true;
      ready();
    }
    function field(parent, text) {
      const line = add(parent, 'label');
      line.style.cssText = 'display:grid;grid-template-columns:minmax(0,1fr);gap:4px;margin:8px 0';
      add(line, 'small', text);
      return line;
    }
    function pick(parent, text, key, options, current, fn) {
      const el = select(field(parent, text), 'Make' + key, text, options, current, fn);
      el.style.width = '100%';
    }
    function input(parent, text, key, target, prop, clock = true) {
      const el = add(field(parent, text), 'input');
      el.type = clock ? 'time' : 'number';
      if (!clock) {
        el.min = '1';
        el.max = '300000';
      }
      el.style.cssText = 'color-scheme:dark;border:1px solid #5b838e;border-radius:10px;box-sizing:border-box;width:100%;min-width:0;background:#11262c;color:white;padding:9px;font-size:16px';
      el.dataset.key = 'deskMake' + key;
      const n = target[prop];
      el.value = Number.isFinite(n) ? clock ? time(n) : String(n) : '';
      el.oninput = () => edit(target, prop, clock ? el.valueAsNumber / 60000 : el.valueAsNumber);
    }
    const shift = add(fields, 'article');
    pick(shift, tr('출발지', 'Starting terminal'), 'From', stations, job.from, v => edit(job, 'from', v));
    input(shift, tr('출발 시각', 'Start time'), 'Open', job, 'open');
    input(shift, limit('budget') + ' (₩)', 'Budget', job, 'budget', false);
    pick(shift, limit('max'), 'Rides', count(6), job.max, v => edit(job, 'max', Number(v)));
    pick(shift, limit('capacity'), 'Bag', count(4), job.capacity, v => edit(job, 'capacity', Number(v)));
    add(shift, 'small', tr('마감 시각이 같으면 윗짐부터 건넵니다.', 'For equal deadlines the first listed parcel goes first.'));
    for (const [i, p] of job.parcels.entries()) {
      const card = add(fields, 'article');
      card.setAttribute('role', 'group');
      card.setAttribute('aria-label', label(i));
      card.dataset.key = 'deskMakeParcel' + i;
      card.tabIndex = -1;
      card.style.scrollMarginTop = '86px';
      add(card, 'strong', label(i));
      pick(card, tr('물건', 'Item'), 'Item' + i, names, catalogue.findIndex(n => n[0] === p.name[0]),
        v => edit(p, 'name', catalogue[Number(v)]));
      pick(card, tr('크기', 'Size'), 'Size' + i, count(2), p.size, v => edit(p, 'size', Number(v)));
      pick(card, tr('인수지', 'Collect at'), 'From' + i, stations, p.from, v => edit(p, 'from', v));
      input(card, tr('인수 가능 시각', 'Available from'), 'Release' + i, p, 'release');
      pick(card, tr('목적지', 'Deliver to'), 'To' + i, stations, p.to, v => edit(p, 'to', v));
      input(card, limit('due'), 'Due' + i, p, 'due');
      const row = add(card, 'nav');
      for (const step of [-1, 1]) {
        button(row, 'MakeMove' + i + '/' + step, step < 0 ? tr('위로', 'Up') : tr('아래로', 'Down'), () => {
          save();
          changeOrder(job, i, step);
          draw('Parcel' + (i + step));
        }, !job.parcels[i + step]);
      }
      button(row, 'MakeRemove' + i, tr('빼기', 'Remove'), () => {
        save();
        job.parcels.splice(i, 1);
        draw('Parcel' + Math.min(i, job.parcels.length - 1));
      }, job.parcels.length === 1);
    }
    button(fields, 'MakeMore', tr('짐 추가', 'Add parcel') + ' ' + job.parcels.length + '/' + maxItems, () => {
      save();
      job.parcels.push(newParcel(job));
      draw('Parcel' + (job.parcels.length - 1));
    }, job.parcels.length >= maxItems);
    const target = root.querySelector('[data-key="deskMake' + focus + '"]');
    target?.focus({ preventScroll: true });
    target?.scrollIntoView({ block: 'nearest' });

    async function run() {
      if (active) return ready();
      ready();
      active = new AbortController();
      const live = active.signal;
      check.textContent = tr('검사 중지', 'Stop check');
      report.textContent = tr('경로 탐색 중', 'Looking for routes');
      const data = blueprint(job);
      const answer = await testDesign(db, data, live, undefined, kind => {
        report.textContent = tr('조건 변경 검토 중 / ', 'Testing changes / ') + limit(kind);
      });
      if (!answer || live.aborted || signal.aborted) return;
      ready();
      if (answer.issue) {
        const error = add(report, 'p', (answer.index == null ? '' : label(answer.index) + ' / ') +
          tr(...(issues[answer.issue] || ['입력값을 확인하세요.', 'Check your inputs.'])), 'warn');
        error.dataset.key = 'deskMakeIssue';
        return;
      }
      if (!answer.routes.length) {
        add(report, 'p', tr('이 조건으로는 완주할 수 없습니다.', 'No route meets these limits.'), 'warn');
        if (!answer.suggestions.length) add(report, 'small',
          tr('출발을 앞당기거나 짐을 줄여 보세요.', 'Try starting earlier or removing a parcel.'));
        for (const option of answer.suggestions) {
          const card = add(report, 'article');
          const { job: changed, kind } = option;
          add(card, 'strong', limit(kind));
          if (kind === 'due') {
            for (const [i, p] of changed.parcels.entries()) {
              if (p.due !== job.parcels[i].due) add(card, 'p', label(i) + ' / ' + time(job.parcels[i].due) + ' → ' + time(p.due));
            }
          } else {
            const format = kind === 'budget' ? money : String;
            add(card, 'p', format(job[kind]) + ' → ' + format(changed[kind]));
          }
          ticket(card, option.plan, changed, 'Fix' + kind);
          button(card, 'MakeFix' + kind, tr('이 변경 적용', 'Apply this change'), () => {
            save();
            draft.job = structuredClone(changed);
            draw();
          });
        }
        return;
      }
      add(report, 'strong', tr('완주 확인', 'Verified finish'), 'ok');
      for (const [i, { plan, modes }] of answer.routes.entries()) {
        const offer = challenge(db, data, instructions(plan));
        if (!offer) continue;
        const card = add(report, 'article');
        add(card, 'strong', modes.map(key => tr(...objectives[key])).join(' / '));
        add(card, 'p', time(plan.time) + ' / ' + money(plan.spent) + ' / ' + limit('max') + ' ' + plan.rides);
        ticket(card, plan, answer.job, 'Design' + i);
        const out = add(field(card, tr('공유 코드', 'Share code')), 'textarea');
        out.dataset.key = 'deskMakeCode' + i;
        out.readOnly = true;
        out.value = offer.code;
        out.style.cssText = 'width:100%;box-sizing:border-box;background:#11262c;color:white;font-size:16px';
        button(card, 'MakeSelect' + i, tr('코드 전체 선택', 'Select code'), () => {
          out.focus();
          out.select();
        });
        let confirm = false;
        const play = button(card, 'MakePlay' + i, tr('직접 도전', 'Play shift'), () => {
          const result = loadRace(db, log, offer.code, confirm);
          if (result === 'confirm') {
            confirm = true;
            play.textContent = tr('기존 대결 기록을 지우고 시작', 'Replace previous challenge and play');
          } else if (result === 'ready') close(true);
        });
      }
    }
  }
  draw();
}
