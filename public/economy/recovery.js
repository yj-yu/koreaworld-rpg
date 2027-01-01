// Counterfactuals branch from the same national week. No writes to game state or policy.
import { indicators, policyAt, step } from './econ-core.js';

const choices = {
  sector: ['MFG', 'FOOD', 'TRADE', 'ICT', 'CON'],
  drop: [0, 10, 20, 30],
  consumption: [0, 5, 10, 15],
  rate: [-1, -0.5, 0, 0.5, 1],
};
const defaults = { sector: 'FOOD', drop: 20, consumption: 5, rate: -1 };
const sum = a => a.reduce((x, y) => x + y, 0);

function observe(B, state, policy, stress, initialCpi) {
  const shops = sum(state.O), closed = sum(state.closed);
  step(B, state, policy, 'korea', stress);
  const { unemployment, cpi } = indicators(B, state);
  const jobs = B.gus.map((_, g) => {
    const n = B.sectors.length;
    return sum(state.E.subarray(g * n, (g + 1) * n));
  });
  return { unemployment, cpi: 100 * cpi / initialCpi, rate: state.rate, jobs,
    closure: 100 * (sum(state.closed) - closed) / Math.max(1, shops) };
}

// Yield weekly pairs so the phone can give time back to the renderer.
export function* compareWeeks(B, current, timeline, request) {
  const cfg = { ...defaults, ...request };
  for (const [key, accepted] of Object.entries(choices)) {
    if (!accepted.includes(cfg[key])) throw new RangeError(key);
  }
  const sector = B.sectors.indexOf(cfg.sector);
  if (sector < 0) throw new RangeError('missing industry');
  const stress = { sector, consumption: cfg.consumption / 100, drop: cfg.drop / 100 };
  const control = structuredClone(current), policy = structuredClone(current);
  const schedule = structuredClone(timeline);
  const baseRate = current.rate;
  const initialCpi = current.cpi;
  for (let week = 1; week <= 52; week++) {
    const p = { ...policyAt(B, schedule, control.week), autoRate: false, baseRate };
    const intervention = { ...p, baseRate: week < 5 ? baseRate : Math.max(0, baseRate + cfg.rate) };
    const shock = week <= 12 ? stress : null;
    yield { week, control: observe(B, control, p, shock, initialCpi),
      policy: observe(B, policy, intervention, shock, initialCpi) };
  }
}

function chart(rows, key, name, unit) {
  const values = rows.flatMap(row => [row.control[key], row.policy[key]]);
  const lo = Math.min(...values), hi = Math.max(...values);
  const label = x => x.toFixed(key === 'closure' ? 4 : 2) + unit;
  const points = k => rows.map((row, i) => {
    const y = 68 - 62 * (row[k][key] - lo) / (hi - lo || 1);
    return (i * 5) + ',' + y.toFixed(2);
  }).join(' ');
  const last = rows.at(-1);
  return `<section style="margin-top:12px">
    <b>${name}</b>
    <div style="font-variant-numeric:tabular-nums"><small>${label(lo)} ~ ${label(hi)}</small></div>
    <svg viewBox="-2 0 259 74" width="100%" aria-hidden="true" style="background:#10263a;border-radius:8px;display:block">
      <rect width="57.5" height="74" fill="#ffffff15"/>
      <path d="M20,0V74" stroke="#ffffff77"/>
      <polyline points="${points('policy')}" stroke="#50e3cc" stroke-width="2.5" fill="none"/>
      <polyline points="${points('control')}" stroke="#ffe0a1" stroke-width="2" stroke-dasharray="4 3" fill="none"/>
    </svg>
    <small style="display:flex;justify-content:space-between"><span>1</span><span>13</span><span>26</span><span>39</span><span>52</span></small>
    <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:baseline"><small>52주차</small> <span style="border-bottom:2px dashed #bc8732">${label(last.control[key])}</span> / <b style="border-bottom:2px solid #149c8f">${label(last.policy[key])}</b></div>
  </section>`;
}

const signed = x => (x > 0 ? '+' : '') + x;
function results(B, rows) {
  const last = rows.at(-1);
  const jobs = B.gus.map((id, g) => {
    const delta = last.policy.jobs[g] - last.control.jobs[g];
    return { id, delta, pct: 100 * delta / Math.max(1, last.control.jobs[g]) };
  }).sort((a, b) => b.pct - a.pct);
  return `<div class="card" tabindex="-1" data-recovery-results>
    <h4>52주 비교 결과</h4>
    <small>점선은 금리 유지, 실선은 금리 변경입니다. 세로선은 5주차, 음영은 불황 기간입니다.</small>
    <p><span>기준금리</span> ${last.control.rate.toFixed(2)}% / ${last.policy.rate.toFixed(2)}%</p>
    ${chart(rows, 'unemployment', '전국 실업률', '%')}
    ${chart(rows, 'closure', '주간 폐업률', '%')}
    ${chart(rows, 'cpi', '소비자물가지수 (시작 시점 100)', '')}
    <small>폐업률은 한 주 동안 문을 닫은 가게 수를 주초 영업 중인 가게 수로 나눈 값입니다.</small>
    <details style="margin-top:12px"><summary>주별 수치 보기</summary>
      <small>금리 유지 / 변경 순서입니다.</small>
      ${rows.map(({ week, control: a, policy: b }) => `<div style="margin:8px 0">
        <b>${week}</b>
        <div><small>전국 실업률</small> ${a.unemployment.toFixed(2)}% / ${b.unemployment.toFixed(2)}%</div>
        <div><small>주간 폐업률</small> ${a.closure.toFixed(4)}% / ${b.closure.toFixed(4)}%</div>
        <div><small>소비자물가지수</small> ${a.cpi.toFixed(2)} / ${b.cpi.toFixed(2)}</div></div>`).join('')}
    </details>
  </div>
  <div class="card"><h4>52주차 시도별 일자리 차이</h4>
    <small>금리를 유지했을 때와 비교한 일자리 증감 수와 비율입니다.</small>
    <table style="width:100%;font-variant-numeric:tabular-nums;text-align:right">
    <thead><tr><th style="text-align:left">시도</th><th>일자리</th><th>%</th></tr></thead>
    <tbody>${jobs.map(({ id, delta, pct }) => `<tr><th scope="row" style="text-align:left">${id}</th><td>${signed(Math.round(delta))}</td><td>${signed(+pct.toFixed(3))}%</td></tr>`).join('')}</tbody></table>
  </div>`;
}

export function createRecovery(signal) {
  let open = false, cfg = { ...defaults }, pending = false, failed = false;
  let rows = null, source = null, revision = 0;
  function invalidate() {
    revision++;
    pending = failed = false;
    rows = null;
  }
  return function render(u, B, state, timeline) {
    if (state !== source) { source = state; invalidate(); }
    const button = (label, fn) => `<button class="btn" data-k="${u.A(fn)}">${label}</button>`;
    if (!open) return { entry: button('위기와 회복', () => { open = true; u.refresh(); }) };
    const exit = button('전국 현황으로', () => { open = false; invalidate(); u.refresh(); });
    const options = (label, key, fmt) => `<div role="group" aria-labelledby="recovery-${key}" style="margin-top:10px">
      <b id="recovery-${key}">${label}</b><div class="chips" style="display:flex;flex-wrap:wrap">
      ${choices[key].map(v => `<button aria-pressed="${cfg[key] === v}" class="${cfg[key] === v ? 'on' : ''}" data-k="${u.A(() => {
        if (cfg[key] === v) return;
        invalidate(); cfg[key] = v; u.refresh();
      })}">${fmt(v)}</button>`).join('')}</div></div>`;
    async function run() {
      if (pending) return;
      invalidate();
      const token = revision;
      pending = true;
      u.refresh();
      const result = [];
      try {
        const weeks = compareWeeks(B, state, timeline, cfg);
        for (const row of weeks) {
          result.push(row);
          if (row.week % 4 === 0) await new Promise(resolve => setTimeout(resolve, 0));
          if (signal.aborted || token !== revision) return;
        }
        rows = result;
      } catch { failed = true; }
      pending = false;
      // A player can open another app while the model yields. Leave its focus alone.
      if (globalThis.document && !document.querySelector?.('[data-recovery]')) return;
      u.refresh(true);
      const resultCard = globalThis.document?.querySelector?.('[data-recovery-results]');
      resultCard?.focus({ preventScroll: true });
      resultCard?.scrollIntoView({ block: 'start' });
    }
    const controls = `<div class="card" data-recovery>
      <h4>위기와 회복</h4>
      <small>같은 불황에서 금리만 바꿔 보세요. 게임에 반영되지 않는 모형 추정치입니다.</small>
      ${options('불황 업종', 'sector', id => B.short[B.sectors.indexOf(id)])}
      ${options('업종 수요 감소', 'drop', v => v + '%')}
      ${options('전국 가계 소비 감소', 'consumption', v => v + '%')}
      <small>두 감소율은 처음 12주 동안 차례로 적용됩니다.</small>
      ${options('5주차부터 금리 변경', 'rate', v => signed(v) + '%p')}
      <p><span>기준금리</span> ${state.rate.toFixed(2)}% → ${Math.max(0, state.rate + cfg.rate).toFixed(2)}%</p>
      <div role="status">${pending ? '계산 중...' : failed ? '비교하지 못했습니다. 다시 시도해 주세요.' : ''}</div>
      ${pending ? '' : button('52주 비교', run)}
    </div>`;
    return { panel: exit + controls + (rows ? results(B, rows) : '') };
  };
}
