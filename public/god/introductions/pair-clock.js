// Both routes are shown on a single clock. Intervals are half-open,
// making the instant of arrival the start of the next conversation.
export function intervals(state) {
  let t = 0;
  const segments = [];
  for (const leg of state.path) {
    if (leg.wait) segments.push({ type: 'break', start: t, end: t + leg.wait, at: leg.from });
    segments.push({ type: 'talk', start: t + leg.wait, end: leg.leave,
      at: leg.from, talk: leg.talk, errand: leg.errand });
    segments.push({ type: leg.ride ? 'bike' : 'walk', start: leg.leave, end: leg.time,
      from: leg.from, to: leg.to, metres: leg.metres });
    t = leg.time;
  }
  return segments;
}

export function position(state, minute, target) {
  const segment = intervals(state).find(s => minute >= s.start && minute < s.end);
  if (!segment) {
    const type = state.at === target ? 'arrived' : 'paused';
    return { type, at: state.at, elapsed: Math.max(0, minute - state.time) };
  }
  if (segment.metres === undefined) return { ...segment, remaining: segment.end - minute };
  const fraction = (minute - segment.start) / (segment.end - segment.start);
  return { ...segment, covered: Math.floor(segment.metres * fraction), remaining: segment.end - minute };
}

export function moments(stage, states) {
  const points = new Set([0, stage.open, stage.close]);
  for (const state of states) {
    for (const segment of intervals(state)) points.add(segment.end);
    if (state.at === stage.target) points.add(state.time + stage.tolerance);
  }
  return [...points].sort((a, b) => a - b);
}

export function clockPanel({ add, tr, minute, name, text, talks }, parent, stage, states, memory) {
  const ticks = moments(stage, states);
  const end = ticks.at(-1);
  const clock = add(parent, 'article');
  const head = add(clock, 'section');
  add(head, 'strong', tr('두 사람의 시계', 'Shared clock'));
  const value = add(head, 'output');
  const labels = {
    break: tr('휴식 대기', 'Waiting for break'),
    bike: tr('자전거', 'Bike'), walk: tr('도보', 'Walk'),
    arrived: tr('약속 장소 도착', 'At the meeting point'),
    paused: tr('다음 소개 대기', 'Awaiting introduction'),
  };
  const colours = { break: '#949abf', talk: '#eee2bb', walk: '#91eac1', bike: '#ffad6b' };
  const rows = states.map((state, side) => {
    const row = add(clock, 'div');
    const label = add(row, 'small');
    const track = add(row, 'div');
    track.style.cssText = 'height:12px;position:relative;background:#102126;border-radius:4px;margin:5px 0 10px';
    track.setAttribute('aria-hidden', 'true');
    function strip(start, finish, colour) {
      const part = add(track, 'span');
      part.style.cssText = 'position:absolute;top:0;bottom:0;left:' + (100 * start / end) +
        '%;width:' + (100 * (finish - start) / end) + '%;background:' + colour;
    }
    strip(stage.open, stage.close, '#396957');
    for (const part of intervals(state)) strip(part.start, part.end, colours[part.type]);
    const needle = add(track, 'span');
    needle.style.cssText = 'position:absolute;top:-3px;bottom:-3px;width:2px;background:white;box-shadow:0 0 2px #102126';
    return { label, needle, prefix: side ? 'B / ' : 'A / ' };
  });
  const slider = add(clock, 'input');
  slider.type = 'range';
  slider.min = '0';
  slider.max = String(end);
  slider.step = '1';
  slider.style.cssText = 'display:block;width:100%;height:32px;accent-color:#a6efd0;margin:0';
  slider.setAttribute('aria-label', tr('약속 시간 살펴보기', 'Inspect meeting time'));
  slider.dataset.key = 'clock';
  const navigation = add(clock, 'section');
  const previous = add(navigation, 'button', tr('이전 시점', 'Previous event'));
  const next = add(navigation, 'button', tr('다음 시점', 'Next event'));
  const opening = add(navigation, 'button', tr('약속 시작', 'Opening time'));
  const mins = n => n + tr('분', ' min');
  function update(t) {
    memory.time = Math.max(0, Math.min(end, t));
    slider.value = String(memory.time);
    value.textContent = minute(memory.time);
    slider.setAttribute('aria-valuetext', value.textContent);
    previous.disabled = memory.time === 0;
    next.disabled = memory.time === end;
    rows.forEach(({ label, needle, prefix }, i) => {
      const p = position(states[i], memory.time, stage.target);
      needle.style.left = Math.min(99.5, 100 * memory.time / end) + '%';
      if (p.metres != null) {
        label.textContent = prefix + labels[p.type] + ' ' + name(p.from) + ' → ' + name(p.to) +
          ' / ' + p.covered + ' / ' + p.metres + ' m';
      } else {
        const activity = p.type === 'talk' ? text(talks[p.talk].label) : labels[p.type];
        const duration = p.remaining != null ? tr('남은 시간 ', 'Remaining ') + mins(p.remaining)
          : p.type === 'arrived' ? tr('도착 후 ', 'Since arrival ') + mins(p.elapsed) : '';
        label.textContent = prefix + name(p.at) + ' / ' + activity + (duration ? ' / ' + duration : '');
      }
    });
  }
  slider.oninput = () => update(Number(slider.value));
  previous.onclick = () => update(ticks.findLast(t => t < memory.time) ?? 0);
  next.onclick = () => update(ticks.find(t => t > memory.time) ?? end);
  opening.onclick = () => update(stage.open);
  update(memory.time ?? 0);
}
