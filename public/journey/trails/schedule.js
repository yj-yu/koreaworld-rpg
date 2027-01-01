import { activeTrip } from './active.js';
import { dayCard, duration, timeline } from './day-card.js';
import { planBook, restore } from './day-book.js';
import { dayGoal, dayProgress } from './day-progress.js';
import { readRoute } from './day-route.js';
import { choices, defaults, divide } from './day-split.js';
import { readJournal } from './journal.js';
import { button, credits, element, label, metres, muted, title } from './widgets.js';

const field = 'font:inherit;color:var(--ink);background:var(--field);min-height:44px;' +
  'padding:6px;border:0;border-radius:9px;min-width:0;max-width:100%';
const rowStyle = 'display:grid;grid-template-columns:minmax(0,2fr) minmax(0,3fr);align-items:center;gap:5px;margin:5px 0';
const names = { steady:'보통 걸음', gentle:'천천히 걷기', quick:'빠른 걸음', bike:'자전거',
  stage:'구간 경계', rest:'벤치와 쉼터', view:'전망대' };

export async function schedule(root, ctx, rows, signal, back, show) {
  const { t } = ctx;
  const actor = ctx.active(), book = planBook(ctx);
  const alive = () => !signal.aborted && actor === ctx.active() && ctx.current?.() !== false;
  const route = await readRoute(rows, signal);
  if (!alive()) return;
  const anchor = rows[0];
  const prior = restore(book.pin, rows);
  const settings = prior ?? defaults(route.cycling);
  const fields = element('details'), head = element('summary', '', 'padding:12px 0;cursor:pointer;font-weight:650');
  fields.open = !prior;
  fields.append(head);
  const body = element('div'), status = muted('');
  status.setAttribute('role', 'status');
  const note = muted(t('선택한 구간부터 연결된 길만 나눠요. 시간과 오르막은 게임 추정치예요.'));
  const home = button(t('코스 목록'), back);
  root.replaceChildren(home, title(t('하루씩 나눠 보기')), element('strong', label(anchor, t)),
    muted(t('연결 구간') + ' ' + rows.length + ', ' + metres(route.length) + ', +' + route.up + ' m'),
    note, fields, status, body, credits(t));
  if (root.parentElement) root.parentElement.scrollTop = 0;
  if (book.pin?.key === anchor.key && !prior) status.textContent = t('경로가 바뀌어 일정을 다시 계산했어요.');
  let days, selected, confirm = false;
  function select(key, name, text) {
    const row = element('label', '', rowStyle);
    const input = element('select', '', field);
    input.setAttribute('aria-label', t(name));
    for (const value of choices[key]) {
      if (value === 'bike' && !route.cycling) continue;
      const option = element('option', text(value));
      option.value = String(value);
      input.append(option);
    }
    input.value = String(settings[key]);
    input.onchange = () => {
      if (!alive()) return;
      settings[key] = choices[key].find(v => String(v) === input.value);
      confirm = false;
      status.textContent = '';
      compute();
    };
    row.append(element('span', t(name)), input);
    fields.append(row);
  }
  select('pace', '이동 속도', v => t(names[v]));
  select('budget', '하루 시간', v => duration(v, t));
  select('climb', '하루 오르막', v => v ? v + ' m' : t('제한 없음'));
  select('pause', '하루 휴식', v => duration(v, t));
  select('priority', '목표 지점 선호', v => t(names[v]));
  fields.append(muted(t('휴식 시간은 하루에 한 번 포함해요. 시설까지 우회하는 시간은 제외해요.')));

  function records() {
    const legs = readJournal(actor)?.legs ?? {};
    const trip = activeTrip(ctx);
    if (trip) {
      const row = trip.line.row;
      legs[row.key] = { revision: row.revision, at: Math.floor(trip.state.at), day: trip.state.day };
    }
    return days.map(day => dayProgress(day, legs));
  }
  function compute() {
    head.textContent = t('일정 조건') + ', ' + t(names[settings.pace]) + ' / ' + duration(settings.budget, t);
    days = divide(route, settings);
    const next = records().findIndex(p => !p.complete);
    selected = next < 0 ? 0 : next;
    draw();
  }
  function same() {
    const pinned = restore(book.pin, rows);
    return pinned && Object.keys(choices).every(k => settings[k] === pinned[k]);
  }
  function save() {
    if (!alive()) return;
    if (book.pin && !confirm) {
      confirm = true;
      status.textContent = t('저장한 일정 하나를 교체해요. 걸은 기록은 유지돼요.');
      draw();
      return;
    }
    confirm = false;
    const ok = book.keep(rows, settings);
    status.textContent = t(ok ? '걷기 일정을 저장했어요.' : '일정을 저장할 수 없어요. 다시 열어 주세요.');
    draw();
  }
  function draw() {
    if (!alive()) return;
    const progress = records(), index = progress.findIndex(p => !p.complete);
    const picked = progress[selected];
    const count = progress.filter(p => p.complete).length;
    const page = element('div', '', 'display:grid;grid-template-columns:1fr 2fr 1fr;align-items:center;gap:6px');
    const pageChoice = element('select', '', field + ';width:100%');
    pageChoice.setAttribute('aria-label', t('여행일'));
    const change = i => {
      if (i < 0 || i >= days.length) return;
      selected = i;
      draw();
    };
    const prev = button(t('이전'), () => change(selected - 1));
    const next = button(t('다음'), () => change(selected + 1));
    prev.disabled = !selected;
    next.disabled = selected + 1 === days.length;
    days.forEach((day, i) => {
      const option = element('option', (progress[i].complete ? '✓ ' : '') + t('여행일') + ' ' + (i + 1) +
        ' / ' + days.length);
      option.value = String(i);
      pageChoice.append(option);
    });
    pageChoice.value = String(selected);
    pageChoice.onchange = () => change(Number(pageChoice.value));
    page.append(prev, pageChoice, next);
    body.replaceChildren(muted(t('하루 목표 달성') + ' ' + count + ' / ' + days.length +
      ', ' + t('전체 예상') + ' ' + duration(days.reduce((sum, d) => sum + d.duration, 0), t)),
      timeline(days, progress, selected, t), page);
    if (!same()) {
      body.append(button(t(confirm ? '기존 일정 교체' : '걷기 일정 저장'), save, true));
      if (confirm) body.append(button(t('취소'), () => {
        status.textContent = '';
        confirm = false;
        draw();
      }));
    } else {
      if (index === selected) {
        body.append(button(t('오늘 목표로 열기') + ', ' + label(picked.resume.row, t), () => {
          if (!alive()) return;
          const current = records();
          if (current.findIndex(p => !p.complete) !== selected) return compute();
          const saved = restore(readJournal(actor)?.schedule, rows);
          if (!saved || Object.keys(choices).some(k => settings[k] !== saved[k])) {
            status.textContent = t('일정이 바뀌었어요. 다시 열어 주세요.');
            return;
          }
          show(current[selected].resume.row, dayGoal(days, selected + 1, anchor.key));
        }, true));
      } else if (index >= 0) {
        body.append(button(t('다음 걷기 일정 확인') + ', ' + (index + 1), () => change(index)));
      } else body.append(muted(t('모든 하루 목표를 달성했어요.')));
    }
    body.append(dayCard(days[selected], picked, settings.pause, t, show));
    body.append(muted(t('하루 목표는 경로 위의 기록 지점이에요. 숙박이나 실제 통행을 보장하지 않아요.')));
    if (same()) body.append(button(t('일정만 지우기'), () => {
      if (!alive()) return;
      status.textContent = t(book.forget() ? '일정을 지우고 걸은 기록은 남겼어요.' : '일정이 바뀌었어요. 다시 열어 주세요.');
      draw();
    }));
  }
  compute();
}
