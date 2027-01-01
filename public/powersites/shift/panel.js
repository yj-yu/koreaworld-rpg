import { begin, advance, review, preview, exercise, record, restore, HOURS } from './model.js';
import { auditOf, verifyAudit } from './audit.js';

const MAX_SAVED_SHIFTS = 4;

function saveShift(book, id, value) {
  book.delete(id);
  book.set(id, value);
  while (book.size > MAX_SAVED_SHIFTS) {
    const oldest = book.keys().next().value;
    if (oldest === id) break;
    book.delete(oldest);
  }
}

const jobs = { inspect: '상태 점검', service: '정비 맡기기', check: '복귀 확인', done: '정비 완료', wait: '다음 시간까지 보류' };
const modes = { follow: '수요 맞춤', reserve: '한 기 예비', economy: '추가 기동 최소화' };

export function showShift(site, doc, q, book, trigger, release) {
  for (const [id, entry] of book) if (entry.day !== q.day) book.delete(id);
  const kept = book.get(site.id);
  const weather = kept?.day === q.day ? kept.weather : q;
  const plan = exercise(site, doc, weather);
  const dialog = document.createElement('dialog');
  dialog.style.cssText = 'width:min(92vw,430px);max-height:80dvh;overflow:auto;box-sizing:border-box;border:none;border-radius:16px;background:#102936;color:#f2fcff;padding:18px;font:15px/1.5 system-ui';
  const add = (tag, value, parent = dialog) => {
    const el = document.createElement(tag);
    el.textContent = value;
    parent.appendChild(el);
    return el;
  };
  const button = (label, fn, parent) => {
    const b = add('button', label, parent);
    b.type = 'button';
    b.style.cssText = 'min-height:44px;margin:3px;padding:8px;border:1px solid #82cfbd;border-radius:8px;color:inherit;background:#1d4050;font:inherit';
    b.onclick = fn;
    return b;
  };
  let state;
  const close = () => {
    if (state?.log.length) {
      const saved = record(state);
      const audit = auditOf(state);
      saveShift(book, site.id, { ...saved, weather, audit });
    }
    // Release the replay plan and DOM event closures as soon as a visit ends.
    // The saved record contains only commands; retaining state here grows the
    // heap across repeated station visits even after the dialog is removed.
    state = null;
    // Detach every control handler before removing the subtree. This makes
    // repeated station visits release the closures immediately on browsers
    // that retain detached dialog nodes until the next GC cycle.
    for (const el of dialog.querySelectorAll('*')) {
      el.onclick = el.ontoggle = null;
    }
    dialog.oncancel = dialog.onkeydown = dialog.onpointerdown = null;
    if (dialog.open) dialog.close();
    dialog.remove();
    dialog.replaceChildren();
    release();
    if (trigger.isConnected) trigger.focus();
  };
  dialog.oncancel = e => { e.preventDefault(); close(); };
  dialog.onkeydown = e => e.stopPropagation();
  dialog.onpointerdown = e => e.stopPropagation();
  add('strong', site.name);
  button('닫기', close);
  add('div', '발전소 모의 교대').id = 'plant-shift-heading';
  dialog.setAttribute('aria-labelledby', 'plant-shift-heading');
  add('small', '게임 날씨로 계산한 연습입니다. 실제 운전 정보와 다릅니다.');
  const body = add('section', '');
  document.body.appendChild(dialog);
  try {
    dialog.showModal();
  } catch (error) {
    dialog.remove();
    throw error;
  }
  if (!plan) {
    add('p', '현재 교대 가능한 설비가 없습니다.', body);
    return close;
  }
  const title = add('h3', '', body);
  title.tabIndex = -1;
  add('div', '예상 수요', body);
  const times = add('div', '', body);
  times.style.cssText = 'display:grid;grid-template-columns:repeat(3,1fr);gap:4px';
  const slots = plan.forecast.map((mw, i) => {
    const slot = add('div', HOURS[i] + ':00', times);
    slot.style.cssText = 'padding:4px;background:#193e4b;border-radius:5px';
    add('div', mw + ' MW', slot);
    return slot;
  });
  const controls = add('div', '', body);
  const savedAudit = kept?.audit;
  const hasValidAudit = savedAudit && verifyAudit(plan, savedAudit);
  state = restore(plan, kept) || begin(plan);
  if (savedAudit && !hasValidAudit) {
    // A handoff copied from another station/day is never replayed silently.
    saveShift(book, site.id, { ...kept, audit: null });
  }
  let mode = 'follow', action = 'wait';
  function draw() {
    controls.replaceChildren();
    const period = state.log.length;
    dialog.scrollTop = 0;
    const finished = period === HOURS.length;
    title.textContent = finished ? '교대 결산' : HOURS[period] + ':00';
    title.focus({ preventScroll: true });
    for (let i = 0; i < slots.length; i++) slots[i].style.outline = i === period ? '2px solid #80f1cc' : '';
    const metric = (name, value, parent = controls) => {
      const line = add('div', '', parent);
      add('span', name, line);
      add('b', ' ' + value, line);
    };
    metric('정비 대상 번호', plan.focus);
    metric('다음 작업', jobs[state.stage]);
    if (finished) {
      metric('공급 전력량', state.supplied + ' MWh');
      metric('공급 부족', state.shortfall + ' MWh');
      metric('초과 발전', state.excess + ' MWh');
      metric('기동 횟수', state.starts);
      const { best, saved } = review(state);
      metric('수요 맞춤 권장 정비 시각', best.hour + ':00');
      metric('줄일 수 있는 공급 부족량', saved + ' MWh');
      if (state.stage !== 'done') add('p', '정비를 마치고 복귀를 확인하세요.', controls);
      else if (saved) add('p', '수요가 낮은 시간에 정비를 시도하세요.', controls);
      else if (state.shortfall) add('p', '정비를 마쳤습니다. 다음 교대에 부족량을 전달하세요.', controls);
      else add('p', '정비와 공급 목표를 모두 달성했습니다.', controls);
      button('같은 조건으로 다시 연습', () => {
        book.delete(site.id);
        state = begin(plan);
        mode = 'follow';
        draw();
      }, controls);
    } else {
      action = state.stage === 'done' ? 'wait' : state.stage;
      if (state.stage !== 'done') add('small', '점검 후 한 구간 동안 정비하고 다음 구간에 복귀를 확인하세요.', controls);
      const status = add('div', '', controls);
      status.setAttribute('aria-live', 'polite');
      const choices = [];
      const update = () => {
        for (const [b, key] of choices) {
          const selected = key === mode || key === action;
          b.setAttribute('aria-pressed', String(selected));
          b.style.background = selected ? '#146654' : '#1d4050';
        }
        const r = preview(state, action, mode);
        status.replaceChildren();
        metric('가동 번호', r.running.join(', ') || '-', status);
        metric('예상 출력', r.output + ' MW', status);
        if (r.reserve) metric('예비 번호', r.reserve, status);
        if (r.missing) metric('공급 부족', r.missing + ' MW', status);
        if (r.surplus) metric('초과 발전', r.surplus + ' MW', status);
      };
      if (state.stage !== 'done') {
        for (const key of [state.stage, 'wait']) choices.push([button(jobs[key], () => { action = key; update(); }, controls), key]);
      }
      const row = add('div', '', controls);
      if (plan.heat) add('small', '난방 수요를 먼저 반영합니다.', row);
      for (const [key, label] of Object.entries(modes)) {
        if (key === 'reserve' && (plan.heat || plan.units.length === 1)) continue;
        choices.push([button(label, () => { mode = key; update(); }, row), key]);
      }
      update();
      button('계획 확정 후 세 시간 진행', () => {
        const next = advance(state, { period, action, mode });
        if (!next) return;
        state = next;
        draw();
      }, controls);
    }
    if (state.log.length) {
      const history = add('details', '', controls);
      add('summary', '운전 일지', history);
      history.ontoggle = () => {
        if (!history.open || !history.isConnected) return;
        history.ontoggle = null;
        for (const entry of state.log) {
          const line = add('div', entry.hour + ':00 ', history);
          add('span', jobs[entry.action], line);
          add('div', modes[entry.mode], line);
          add('div', entry.output + ' / ' + entry.target + ' MW', line);
        }
      };
    }
  }
  try {
    draw();
    return close;
  } catch (error) {
    close();
    throw error;
  }
}
