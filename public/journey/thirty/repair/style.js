import { baseStyles } from '../transfer/style.js';

export const style = baseStyles('.ts-repair') + `
.ts-repair .sr-dim { color: var(--tt-sub); font-size: 13px; }
.ts-repair p, .ts-repair h4 { margin: 0; }
.ts-repair .sr-controls { display: grid; gap: 8px; margin-block: 11px; }
.ts-repair .sr-buttons, .ts-repair .sr-head, .ts-repair .sr-legend {
  display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 7px;
}
.ts-repair .sr-buttons button { flex: 1 auto; padding-inline: 6px; }
.ts-repair .sr-layout, .ts-repair .sr-left, .ts-repair .sr-right,
.ts-repair .sr-desk, .ts-repair .sr-assessment, .ts-repair .sr-timelines {
  display: grid; gap: 9px; align-items: start;
}
.ts-repair .sr-layout { gap: 15px; }
.ts-repair .sr-grid { display: grid; gap: 7px; grid-template-columns: repeat(auto-fit, minmax(min(124px,100%),1fr)); }
.ts-repair .sr-grid button { font-size: 13px; padding: 5px; }
.ts-repair .sr-feedback { color: var(--tt-gold); margin-bottom: 8px; }
.ts-repair .sr-warn { color: #ffb4ac; }
.ts-repair .sr-ready { color: var(--tt-accent); }
.ts-repair .sr-run { color: #ffb4e5; }
.ts-repair button.sr-primary, .ts-repair button[aria-pressed=true] {
  background: var(--tt-accent); color: #0e302c; border-color: transparent; font-weight: 700;
}
.ts-repair .sr-passenger {
  display: grid; gap: 7px; padding: 11px; background: var(--tt-bg);
  border-radius: 10px; border: 1px solid var(--tt-border);
}
.ts-repair .sr-map { container-type: inline-size; }
.ts-repair .tt-net { display: block; width: 100%; height: auto; border-radius: 12px; border: 1px solid var(--tt-border); }
.ts-repair .tt-net text {
  font: 650 20px system-ui,sans-serif; stroke: #10202e; stroke-width: 5px;
  paint-order: stroke; stroke-linejoin: round;
}
.ts-repair .tt-net .tt-line-code { display: none; font-size: 14px; }
.ts-repair .sr-legend { font-size: 13px; padding-top: 6px; }
.ts-repair .sr-details summary { padding: 11px; }
.ts-repair .sr-details p { margin-top: 7px; }
.ts-repair .sr-log { list-style: none; padding: 0; }
.ts-repair .sr-log li { display: grid; gap: 2px; padding-block: 5px; border-top: 1px solid var(--tt-border); }
.ts-repair .sr-time { font-variant-numeric: tabular-nums; }
@container (min-width: 660px) {
  .ts-repair .sr-layout { grid-template-columns: 1.15fr 1fr; gap: 18px; }
}
@container (min-width: 425px) {
  .ts-repair .tt-net .tt-line-code { display: block; }
}
`;
