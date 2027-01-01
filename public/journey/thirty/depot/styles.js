export const styles = `
.ts-depot {
  container: depot / inline-size;
  --dp-paper: #101c2b;
  --dp-panel: #192d44;
  --dp-accent: #80e8cb;
  --dp-dim: #b9cce1;
  --dp-line: #3a536e;
  color: #f1f7ff;
  background: var(--dp-paper);
  font-size: 14px;
  text-align: left;
  line-height: 1.42;
  letter-spacing: normal;
  word-break: keep-all;
  overflow-wrap: anywhere;
  font-variant-numeric: tabular-nums;
}
.ts-depot * { box-sizing: border-box; min-width: 0; }
.ts-depot p, .ts-depot h3 { margin: 0; }
.ts-depot h3 { font-size: 18px; line-height: 1.25; color: #f3f9ff; }
.ts-depot :is(.dp-body,.dp-layout,.dp-left,.dp-controls,.dp-pick,.dp-timeline,
  .dp-summary,.dp-vehicle,.dp-advice,.dp-audit,.dp-end,.dp-rules,.dp-roster) {
  display: grid;
  gap: 10px;
  align-content: start;
}
.ts-depot :is(.dp-row,.dp-line,.dp-key,.dp-fleet,.dp-pair) {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}
.ts-depot .dp-button {
  display: grid;
  place-items: center;
  min-height: 42px;
  padding: 7px 10px;
  margin: 0;
  color: inherit;
  background: #233851;
  font: inherit;
  font-weight: 650;
  line-height: 1.28;
  border: 1px solid #516984;
  border-radius: 9px;
  cursor: pointer;
  text-align: center;
  touch-action: manipulation;
}
.ts-depot .dp-button:disabled { cursor: default; opacity: .52; }
.ts-depot .dp-button:enabled:hover { border-color: var(--dp-accent); }
.ts-depot .dp-button:focus-visible { outline: 3px solid #ffda89; outline-offset: 2px; }
.ts-depot .dp-button[aria-pressed=true] {
  color: #c1ffef;
  border-color: var(--dp-accent);
  background: #164742;
  box-shadow: inset 0 0 0 1px var(--dp-accent);
}
.ts-depot .dp-primary { color: #102836; background: var(--dp-accent); border-color: var(--dp-accent); }
.ts-depot :is(.dp-row,.dp-fleet) > * { flex: 1; }
.ts-depot .dp-row .dp-primary { flex: 2; }
.ts-depot :is(.dp-dim,.dp-pair span,.dp-ready,.dp-timeline .dp-line) { color: var(--dp-dim); }
.ts-depot .dp-time, .ts-depot .dp-advice strong { color: var(--dp-accent); }
.ts-depot .dp-warn { color: #ffc59d; }
.ts-depot :is(.dp-summary,.dp-rules,.dp-advice,.dp-estimate) {
  background: var(--dp-panel);
  border-radius: 9px;
  padding: 10px 12px;
}
.ts-depot .dp-summary .dp-line:last-child { font-size: 13px; }
.ts-depot .dp-estimate { display: grid; gap: 4px; }
.ts-depot .dp-advice { gap: 4px; border-left: 3px solid var(--dp-accent); }
.ts-depot .dp-fleet { align-items: stretch; }
.ts-depot .dp-vehicle { gap: 6px; font-size: 13px; }
.ts-depot .dp-vehicle strong { font-size: 16px; }
.ts-depot .dp-battery {
  display: flex;
  gap: 2px;
  width: 96%;
  max-width: 122px;
  border-radius: 4px;
  border: 1px solid #a4b8cc;
  padding: 2px;
  position: relative;
}
.ts-depot .dp-battery::after {
  content: '';
  position: absolute;
  top: 4px;
  right: -4px;
  border-radius: 1px;
  width: 3px;
  height: 8px;
  background: #a4b8cc;
}
.ts-depot .dp-battery i { flex: 1; height: 12px; background: #102638; }
.ts-depot .dp-battery .dp-reserve { background: #ffd788; }
.ts-depot .dp-battery .dp-power { background: #7be5c6; }
.ts-depot .dp-chart { display: grid; gap: 4px; }
.ts-depot .dp-strip, .ts-depot .dp-axis {
  display: grid;
  grid-template-columns: 22px repeat(var(--dp-columns), minmax(0, 1fr));
  gap: 1px;
  align-items: stretch;
}
.ts-depot .dp-strip > *, .ts-depot .dp-axis span {
  display: grid;
  place-items: center;
  min-height: 29px;
  font-size: 13px;
  font-weight: 650;
}
.ts-depot .dp-axis span { color: var(--dp-dim); font-size: 11px; min-height: 12px; }
.ts-depot .dp-vacant { background: #1b3048; }
.ts-depot .dp-trip { background: #9ecdfa; color: #172a40; }
.ts-depot .dp-charge, .ts-depot .dp-plug { background: var(--dp-accent); color: #122836; }
.ts-depot .dp-closed, .ts-depot .dp-late {
  background: repeating-linear-gradient(130deg,#6c4350 0 5px,#472f42 5px 10px);
  color: #fff2ed;
}
.ts-depot .dp-first { border-radius: 5px 0 0 5px; }
.ts-depot .dp-last { border-radius: 0 5px 5px 0; }
.ts-depot .dp-first.dp-last { border-radius: 5px; }
.ts-depot .dp-preview, .ts-depot .dp-planned {
  background: repeating-linear-gradient(130deg,#ffda86 0 5px,#f2c76c 5px 10px);
  color: #2e2614;
}
.ts-depot .dp-key { justify-content: start; gap: 5px; }
.ts-depot .dp-key span { font-size: 12px; padding: 2px 7px; border-radius: 5px; }
.ts-depot .dp-timeline { gap: 6px; }
.ts-depot .dp-timeline .dp-line { font-size: 12px; }
.ts-depot .dp-times { display: grid; grid-template-columns: repeat(auto-fit, minmax(82px, 1fr)); gap: 5px; }
.ts-depot .dp-times button { font-size: 13px; padding-inline: 5px; }
.ts-depot .dp-scroll { overflow: auto; }
.ts-depot .dp-grid { width: 100%; border-collapse: collapse; font-size: 13px; }
.ts-depot .dp-grid caption { text-align: left; color: var(--dp-accent); font-weight: 700; margin-block: 6px; }
.ts-depot .dp-grid :is(th,td) {
  text-align: right;
  border-bottom: 1px solid var(--dp-line);
  padding: 6px;
}
.ts-depot .dp-grid thead { background: var(--dp-panel); color: var(--dp-dim); }
.ts-depot .dp-grid .dp-button { margin-left: auto; min-width: 42px; }
.ts-depot .dp-live { position: absolute; width: 1px; height: 1px; clip-path: inset(50%); overflow: hidden; }
@container depot (min-width: 690px) {
  .ts-depot .dp-layout { grid-template-columns: 1.25fr 1fr; gap: 20px; }
  .ts-depot .dp-strip > * { min-height: 36px; }
  .ts-depot .dp-controls { gap: 12px; }
}
@container depot (max-width: 390px) {
  .ts-depot .dp-button { font-size: 13px; padding-inline: 6px; }
  .ts-depot :is(.dp-body,.dp-layout,.dp-controls,.dp-left) { gap: 7px; }
  .ts-depot .dp-strip > * { font-size: 11px; min-height: 22px; }
  .ts-depot .dp-axis span { font-size: 10px; }
  .ts-depot .dp-grid :is(th,td) { font-size: 12px; padding: 4px 2px; }
  .ts-depot .dp-vehicle { font-size: 12px; gap: 5px; }
  .ts-depot .dp-vehicle strong { font-size: 14px; }
  .ts-depot .dp-summary .dp-line:last-child { font-size: 12px; }
}
`;
