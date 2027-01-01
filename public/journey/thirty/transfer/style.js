export function baseStyles(scope) {
  return `
${scope} {
  container-type: inline-size;
  --tt-ink: #f3f7fb;
  --tt-sub: #b7c9dd;
  --tt-accent: #80ebce;
  --tt-gold: #ffda8f;
  --tt-border: #39536c;
  --tt-bg: #142639;
  color: var(--tt-ink);
  font-size: 14px;
  line-height: 1.45;
  overflow-wrap: anywhere;
  text-align: left;
}
${scope} *, ${scope} *::before { box-sizing: border-box; min-width: 0; }
${scope} p, ${scope} h3, ${scope} ol { margin: 0; }
${scope} button, ${scope} summary {
  min-width: 44px;
  min-height: 44px;
  padding: 6px 10px;
  color: var(--tt-ink);
  border: 1px solid var(--tt-border);
  border-radius: 9px;
  background: #203750;
  font: inherit;
  line-height: 1.35;
  cursor: pointer;
  touch-action: manipulation;
  white-space: normal;
}
${scope} button:not(:disabled):hover, ${scope} summary:hover { border-color: var(--tt-accent); }
${scope} button:focus-visible, ${scope} summary:focus-visible {
  outline: 3px solid var(--tt-gold);
  outline-offset: 0;
}
${scope} button:disabled { opacity: .5; cursor: default; }
${scope} button.tt-primary, ${scope} button[aria-pressed=true] {
  background: var(--tt-accent);
  color: #092b2b;
  font-weight: 700;
  border-color: transparent;
}
`;
}

export const styles = baseStyles('.ts-transfer') + `
.ts-transfer .tt-row, .ts-transfer .tt-buttons, .ts-transfer .tt-legend, .ts-transfer .tt-option {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 7px;
  flex-wrap: wrap;
}
.ts-transfer .tt-buttons:empty { display: none; }
.ts-transfer .tt-buttons button { flex: 1 auto; padding-inline: 7px; }
.ts-transfer .tt-goals, .ts-transfer .tt-story { display: grid; gap: 5px; }
.ts-transfer .tt-goals { margin: 10px 0; }
.ts-transfer .tt-current, .ts-transfer .tt-other {
  border-inline-start: 3px solid var(--tt-accent);
  padding: 6px 10px;
  background: var(--tt-bg);
  border-radius: 0 6px 6px 0;
}
.ts-transfer .tt-other { border-color: #819db6; }
.ts-transfer .tt-sub { color: var(--tt-sub); font-size: 13px; }
.ts-transfer .tt-clock { font-variant-numeric: tabular-nums; letter-spacing: .015em; }
.ts-transfer .tt-current .tt-clock { color: var(--tt-accent); }
.ts-transfer .tt-feedback { color: var(--tt-gold); min-height: 18px; padding-block: 6px; }
.ts-transfer .tt-warn { color: #ffb1a8; }
.ts-transfer .tt-layout { display: grid; align-items: start; gap: 14px; margin-top: 12px; }
.ts-transfer .tt-map, .ts-transfer .tt-departures, .ts-transfer .tt-comparison, .ts-transfer .tt-summary,
.ts-transfer .tt-report, .ts-transfer .tt-lesson, .ts-transfer .tt-timetable { display: grid; gap: 9px; }
.ts-transfer .tt-map { container-type: inline-size; gap: 7px; }
.ts-transfer .tt-net {
  width: 100%;
  height: auto;
  border: 1px solid var(--tt-border);
  border-radius: 13px;
  display: block;
  overflow: hidden;
}
.ts-transfer .tt-net text {
  font: 650 19px system-ui, sans-serif;
  stroke: #10202e;
  stroke-width: 5px;
  stroke-linejoin: round;
  paint-order: stroke;
}
.ts-transfer .tt-net .tt-line-code { display: none; font-size: 14px; }
.ts-transfer .tt-legend { justify-content: flex-start; column-gap: 13px; font-size: 13px; }
.ts-transfer .tt-line { color: var(--line); font-weight: 600; }
.ts-transfer .tt-stop { display: grid; gap: 7px; padding-top: 9px; border-top: 1px solid var(--tt-border); }
.ts-transfer .tt-stop:first-child { border-top: 0; padding-top: 0; }
.ts-transfer .tt-option {
  width: 100%;
  text-align: left;
  padding: 8px 10px;
  background: #17374a;
  border-color: #396276;
}
.ts-transfer .tt-option .tt-tag { font-size: 13px; color: var(--tt-accent); }
.ts-transfer .tt-blocked { background: var(--tt-bg); color: var(--tt-sub); border-style: dashed; }
.ts-transfer .tt-blocked .tt-tag { color: #ffb8ad; }
.ts-transfer .tt-selected { outline: 2px solid var(--tt-gold); outline-offset: 1px; }
.ts-transfer .tt-info summary { padding: 11px; background: var(--tt-bg); }
.ts-transfer .tt-info p { margin: 9px 0; }
.ts-transfer .tt-schedule, .ts-transfer .tt-list li { display: grid; gap: 4px; padding: 9px 2px; border-bottom: 1px solid var(--tt-border); }
.ts-transfer .tt-list { padding-left: 0; list-style: none; }
.ts-transfer .tt-list .tt-clock { font-size: 13px; }
.ts-transfer .tt-summary { border-radius: 10px; padding: 12px; background: var(--tt-bg); gap: 1px; }
.ts-transfer .tt-summary strong { font-size: 20px; color: var(--tt-accent); }
@container (min-width: 660px) {
  .ts-transfer .tt-layout { grid-template-columns: minmax(0, 1.16fr) minmax(300px, 1fr); gap: 18px; }
  .ts-transfer .tt-goals { grid-template-columns: repeat(auto-fit, minmax(305px, 1fr)); }
}
@container (min-width: 425px) {
  .ts-transfer .tt-net .tt-line-code { display: block; }
}
@container (max-width: 335px) {
  .ts-transfer .tt-buttons button { font-size: 13px; padding-inline: 5px; }
  .ts-transfer .tt-net text { font-size: 21px; }
}
`;
