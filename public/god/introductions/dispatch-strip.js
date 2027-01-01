import { grades } from './dispatch-board.js';
import { timeline, inspect, handoffs, instructions } from './dispatch-timeline.js';

const palette = {
  wait: ['#7a8997', '대기', 'Wait'], ride: ['#80c4f9', '이동', 'Ride'],
  pick: ['#f4c77e', '인수', 'Collect'], deliver: ['#89e0bb', '전달', 'Deliver'],
  finish: ['#89e0bb', '배송 완료', 'Finished'], stop: ['#f4c77e', '현재', 'Now'],
};

export function itinerary(parent, ui, db, job, s, helpers, key, options = {}) {
  const { add, tr } = ui;
  const { city, time, money } = helpers;
  const chart = timeline(db, job, instructions(s));
  if (!chart || !chart.sections.length) return;
  const id = suffix => 'deskStrip' + key + suffix;
  const title = i => tr(...job.parcels[i].name);
  const phase = kind => tr(...palette[kind].slice(1));
  const outer = add(parent, 'details');
  outer.dataset.key = id('');
  add(outer, 'summary', tr('시간별 짐과 경로', 'Cargo timeline') + ' / ' + money(s.spent));
  let mounted = false;
  outer.ontoggle = () => {
    if (!outer.open || mounted) return;
    mounted = true;
    const sheet = add(outer, 'div');
    sheet.style.cssText = 'background:#11252c;border:1px solid #44616a;padding:10px;border-radius:12px';
    const row = add(sheet, 'nav');
    for (const kind of ['pick', 'wait', 'ride', 'deliver']) {
      const text = add(row, 'small', '■ ' + phase(kind));
      text.style.color = palette[kind][0];
    }
    const line = add(sheet, 'div');
    line.style.cssText = 'position:relative;height:20px;background:#22363a;margin:12px 0 4px;border-radius:4px;overflow:hidden';
    const pos = minute => ((minute - chart.open) / (chart.end - chart.open) * 100) + '%';
    for (const part of chart.sections) {
      const tick = add(line, 'span');
      tick.style.cssText = 'position:absolute;top:0;bottom:0;border-right:1px solid #132936';
      tick.style.left = pos(part.start);
      tick.style.right = 'calc(100% - ' + pos(part.end) + ')';
      tick.style.backgroundColor = palette[part.kind][0];
      tick.title = time(part.start) + ' ' + phase(part.kind);
    }
    const cursor = add(line, 'span');
    cursor.style.cssText = 'position:absolute;inset-block:0;width:3px;background:white;box-shadow:0 0 0 1px #193337';
    const slider = add(sheet, 'input');
    slider.type = 'range';
    slider.min = String(chart.open);
    slider.max = String(chart.end);
    slider.style.cssText = 'display:block;margin:0;width:100%;height:36px;accent-color:#abeed4';
    slider.setAttribute('aria-label', tr('확인할 시각', 'Inspect minute'));
    slider.dataset.key = id('Time');
    const nav = add(sheet, 'nav');
    const control = (el, suffix, label, fn) => {
      const b = add(el, 'button', label);
      b.type = 'button';
      b.dataset.key = id(suffix);
      b.onclick = fn;
      return b;
    };
    const prev = control(nav, 'Prev', tr('이전', 'Prev'), () => jump(-1));
    const now = add(nav, 'strong');
    const next = control(nav, 'Next', tr('다음', 'Next'), () => jump(1));
    const result = add(sheet, 'div');
    result.setAttribute('role', 'status');
    result.dataset.key = id('Readout');
    const cargo = add(sheet, 'div');
    const states = [];
    const paint = minute => {
      const current = inspect(chart, minute);
      if (!current) return;
      now.textContent = time(minute);
      cursor.style.left = 'min(' + pos(minute) + ',calc(100% - 3px))';
      slider.value = String(minute);
      slider.setAttribute('aria-valuetext', time(minute) + ' ' + phase(current.kind));
      prev.disabled = minute === chart.open;
      next.disabled = minute === chart.end;
      result.replaceChildren();
      const where = city(current.at) + (current.destination ? ' → ' + city(current.destination) : '');
      const heading = add(result, 'p', phase(current.kind) + ' / ' + where);
      heading.style.color = current.kind === 'wait' ? '#e5e8e8' : palette[current.kind][0];
      if (current.item != null) add(result, 'p', title(current.item));
      if (current.end > minute) add(result, 'small', time(current.start) + ' → ' + time(current.end));
      const space = current.carried.reduce((sum, i) => sum + job.parcels[i].size, 0);
      add(result, 'p', money(job.budget - current.spent) + ' / ' + tr('가방 ', 'Bag ') + space + '/' + job.capacity);
      for (const [i, el] of states.entries()) {
        const kind = current.phases[i];
        el.textContent = kind === 'done' ? tr('전달 완료', 'Delivered') :
          kind === 'aboard' ? tr('가방 안', 'On board') : tr('인수 전', 'Waiting');
        el.style.color = kind === 'done' ? '#89e0bb' : kind === 'aboard' ? '#f4c77e' : '#c0dcdf';
      }
      if (rewind) {
        rewind.disabled = current.turn >= s.track.length;
        rewind.textContent = tr('이 행동 직전으로 되돌리기', 'Undo to before this action');
      }
    };
    const jump = delta => {
      const minute = Number(slider.value);
      const nextTime = delta < 0 ? chart.markers.findLast(m => m < minute) : chart.markers.find(m => m > minute);
      if (nextTime != null) paint(nextTime);
    };
    slider.oninput = () => paint(Number(slider.value));
    const rewind = options.seek ? control(sheet, 'Rewind', '', () => {
      const current = inspect(chart, Number(slider.value));
      if (current) options.seek(current.turn);
    }) : null;
    for (const [i, p] of job.parcels.entries()) {
      const bar = add(cargo, 'article');
      bar.style.cssText = 'margin:6px 0;padding:7px';
      add(bar, 'strong', title(i) + ' / ' + time(p.due));
      states.push(add(bar, 'small'));
      const points = handoffs(chart, i);
      const actions = add(bar, 'nav');
      for (const [event, mark, label] of [['pickup', '↑', phase('pick')], ['drop', '↓', phase('deliver')]]) {
        const t = points[event];
        if (t == null) continue;
        const b = control(actions, event + i, mark + ' ' + time(t), () => {
          paint(t);
          result.scrollIntoView({ block: 'center' });
        });
        b.setAttribute('aria-label', label + ' ' + title(i) + ' ' + time(t));
      }
    }
    const detail = add(sheet, 'details');
    add(detail, 'summary', tr('승차권 전체', 'All tickets'));
    for (const section of chart.sections.filter(e => e.kind === 'ride')) {
      add(detail, 'p', city(section.at) + ' ' + time(section.start) + ' → ' + city(section.destination) + ' ' + time(section.end));
      const leg = db.byId.get(s.track[section.turn].id);
      add(detail, 'small', tr(leg.grade, grades.get(leg.grade)) + ' / ' + money(section.fare));
    }
    paint(options.minute ?? chart.open);
  };
}
