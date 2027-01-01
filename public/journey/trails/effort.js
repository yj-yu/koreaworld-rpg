import { element, muted, metres } from './widgets.js';

// Use the same 5 m vertical threshold as the baked summary. Pre-compute
// climb milestones once, then look up remaining ascent as a binary search.
export function elevationLedger(line) {
  const events = [{ at: 0, up: 0, down: 0 }];
  let last = line.points[0].height, up = 0, down = 0;
  for (const p of line.points) {
    const rise = p.height - last;
    if (Math.abs(rise) < 5) continue;
    up += Math.max(0, rise);
    down += Math.max(0, -rise);
    events.push({ at: p.at, up, down });
    last = p.height;
  }
  function totals(at) {
    let lo = 0, hi = events.length;
    while (lo + 1 < hi) {
      const mid = (lo + hi) >> 1;
      if (events[mid].at <= at) lo = mid;
      else hi = mid;
    }
    return events[lo];
  }
  function interval(start, end = line.length) {
    const from = Math.max(0, Math.min(line.length, start));
    const to = Math.max(from, Math.min(line.length, end));
    const a = totals(from), b = totals(to);
    return { from, to, length: to - from, up: b.up - a.up, down: b.down - a.down };
  }
  return { interval, totals };
}

export function terrainProfile(line) {
  const { interval } = elevationLedger(line);
  // A sustained pitch is more useful on a map than the largest gradient
  // between two adjacent DEM samples, sometimes only metres apart.
  let steepest = null;
  const bands = [];
  const n = Math.min(8, Math.ceil(line.length / 1000));
  for (let i = 0; i < n; ++i) {
    // Include the final terrain sample even when length * n / n rounds down.
    const end = i + 1 === n ? line.length : (i + 1) * line.length / n;
    bands.push(interval(i * line.length / n, end));
  }
  for (let start = 0; start + 100 <= line.length; start += 25) {
    const grade = line.point(start + 100).height - line.point(start).height;
    if (!steepest || Math.abs(grade) > Math.abs(steepest.grade)) steepest = { start, grade };
  }
  return { interval, bands, steepest };
}

// Game planning ranges in minutes, not an official route time. Lower speeds
// and slower vertical travel define the upper estimate. No rest or transfers.
export function minutes({ length, up, down }, bike = false) {
  const estimate = (speed, climb, descent) => Math.ceil(60 * (length / speed + up / climb + down / descent));
  return bike ? [estimate(20000, 700, 2400), estimate(12000, 400, 1500)] :
    [estimate(5000, 650, 1600), estimate(3000, 400, 1000)];
}

export function effortPanel(line, t) {
  const box = element('details');
  const head = element('summary', '', 'padding:10px 0;cursor:pointer');
  box.append(head);
  const cycling = line.row.group === 'cycle';
  const duration = (part, bike) => {
    const [low, high] = minutes(part, bike);
    return (low === high ? low : low + '-' + high) + ' ' + t('분');
  };
  const rise = r => '+' + r.up + ' m / -' + r.down + ' m';
  let profile, last = 0;
  const body = element('div');
  const remaining = element('div');
  box.append(remaining, body);
  function expand() {
    if (!box.open || profile) return;
    profile = terrainProfile(line);
    const { bands, steepest } = profile;
    body.append(muted(t('휴식과 환승을 제외한 게임 추정치예요.')));
    if (steepest) {
      const degree = Math.round(steepest.grade);
      body.append(muted(t('가장 가파른 100 m') + ' / ' + metres(steepest.start) +
        ' / ' + (degree > 0 ? '+' : '') + degree + '%'));
    }
    body.append(element('strong', t('구간별 오르막과 내리막')));
    for (const part of bands) {
      const row = element('div', '', 'display:flex;justify-content:space-between;gap:8px;padding:5px 0;flex-wrap:wrap');
      row.append(element('span', metres(part.from) + ' - ' + metres(part.to)), element('span', rise(part)));
      body.append(row);
    }
    update(last);
  }
  function update(at) {
    last = at;
    // Defer the elevation profile until it is opened.
    if (!profile) {
      if (head.textContent) return;
      head.textContent = t('예상 시간과 고도') + ' / ' + metres(line.length);
      return;
    }
    if (!box.open) return;
    const part = profile.interval(at >= line.length ? 0 : at);
    head.textContent = t(at >= line.length ? '예상 시간과 고도' : '남은 거리') + ' ' + metres(part.length) + ' / ' + rise(part);
    remaining.textContent = t('도보 예상') + ' ' + duration(part, false) +
      (cycling ? ' / ' + t('자전거 예상') + ' ' + duration(part, true) : '');
  }
  box.ontoggle = () => { expand(); update(last); };
  update(0);
  return { box, update };
}
