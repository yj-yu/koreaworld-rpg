export const styles = `
.ts-dispatch {
  --td-bg: #101c2b;
  --td-ink: #f2f8ff;
  --td-mint: #80e8cb;
  --td-muted: #b9cce1;
  --td-line: #39516d;
  --td-panel: #192a40;
  container: dispatch / inline-size;
  color: var(--td-ink);
  background: var(--td-bg);
  line-height: 1.45;
  font-size: 14px;
  text-align: left;
  letter-spacing: normal;
  font-variant-numeric: tabular-nums;
  word-break: keep-all;
  overflow-wrap: anywhere;
}
.ts-dispatch * { box-sizing: border-box; min-width: 0; }
.ts-dispatch :is(p,h3) { margin: 0; }
.ts-dispatch h3 { font-size: 18px; color: #f5f9ff; line-height: 1.25; }
.ts-dispatch :is(.td-body,.td-projection,.td-play,.td-end,.td-review,.td-history,.td-passengers,
  .td-commands,.td-panel,.td-rules,.td-guide,.td-compare,.td-repair,.td-playback,.td-plot) {
  display: grid;
  align-content: start;
  gap: 10px;
}
.ts-dispatch :is(.td-buttons,.td-title,.td-line,.td-goals,.td-facts,.td-choices) {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 7px;
}
.ts-dispatch :is(.td-line,.td-goals,.td-facts) { justify-content: space-between; }
.ts-dispatch .td-title { flex: 1 1 150px; flex-wrap: nowrap; }
.ts-dispatch .td-route {
  flex: 0 0 auto;
  border-radius: 7px;
  padding: 4px 12px;
  font-size: 18px;
  color: #102039;
  font-weight: 800;
  background: var(--td-mint);
}
.ts-dispatch .td-btn {
  display: grid;
  place-items: center;
  cursor: pointer;
  border-radius: 9px;
  font: inherit;
  font-weight: 650;
  font-size: 14px;
  line-height: 1.2;
  background: #223752;
  color: var(--td-ink);
  border: 1px solid #516986;
  padding: 8px 13px;
  min-height: 42px;
  margin: 0;
  touch-action: manipulation;
  text-align: center;
}
.ts-dispatch .td-btn:disabled { cursor: default; opacity: .52; }
.ts-dispatch .td-btn:enabled:hover { border-color: var(--td-mint); }
.ts-dispatch .td-btn[aria-pressed=true] {
  color: #befde8;
  background: #194841;
  border-color: var(--td-mint);
}
.ts-dispatch .td-btn.td-primary {
  background: var(--td-mint);
  border-color: var(--td-mint);
  color: #0c2732;
}
.ts-dispatch .td-btn:focus-visible { outline: 3px solid #ffda88; outline-offset: 2px; }
.ts-dispatch .td-buttons > * { flex: 1 1 0; }
.ts-dispatch .td-buttons .td-primary { flex-grow: 2; }
.ts-dispatch .td-choices > * { flex: 1 1 auto; }
.ts-dispatch .td-choices { align-items: stretch; }
.ts-dispatch :is(.td-dim,.td-value,.td-brief) { color: var(--td-muted); }
.ts-dispatch .td-value b { color: var(--td-ink); }
.ts-dispatch :is(.td-mode,.td-warn) { color: #ffca99; }
.ts-dispatch .td-facts { padding-inline: 6px; }
.ts-dispatch .td-facts .td-value b { color: #a6f7e1; }
.ts-dispatch :is(.td-goals,.td-line,.td-facts) { font-size: 13px; }
.ts-dispatch .td-goals {
  background: var(--td-panel);
  padding: 9px 12px;
  border-block: 1px solid var(--td-line);
}
.ts-dispatch .td-commands { border-top: 1px solid var(--td-line); padding-top: 9px; }
.ts-dispatch .td-commands strong { color: var(--td-mint); }
.ts-dispatch .td-map {
  border-radius: 12px;
  overflow: hidden;
  background: var(--td-panel);
  border: 1px solid var(--td-line);
}
.ts-dispatch .td-lane { display: block; width: 100%; height: auto; }
.ts-dispatch .td-stations { display: grid; grid-template-columns: repeat(4, 1fr); }
.ts-dispatch .td-station {
  display: flex;
  flex-direction: column;
  text-align: center;
  padding: 7px 3px;
  color: var(--td-muted);
  font-size: 13px;
}
.ts-dispatch .td-station + .td-station { border-left: 1px solid var(--td-line); }
.ts-dispatch .td-station strong { color: var(--td-ink); }
.ts-dispatch .td-clock { font-size: 16px; color: var(--td-mint); }
.ts-dispatch :is(.td-guide,.td-repair,.td-coach,.td-rules) {
  background: var(--td-panel);
  border-radius: 8px;
  padding: 10px 12px;
}
.ts-dispatch .td-guide { gap: 4px; }
.ts-dispatch .td-coach { border-left: 3px solid var(--td-mint); }
.ts-dispatch .td-scroll { overflow: auto; }
.ts-dispatch .td-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
  text-align: right;
  color: var(--td-ink);
}
.ts-dispatch .td-table :is(th,td) {
  padding: 7px 6px;
  border-bottom: 1px solid var(--td-line);
  text-align: right;
  white-space: nowrap;
}
.ts-dispatch .td-table th { font-weight: 550; }
.ts-dispatch .td-table th:first-child { text-align: left; }
.ts-dispatch .td-table thead { color: var(--td-muted); background: var(--td-panel); }
.ts-dispatch .td-table caption {
  padding: 5px 0;
  color: var(--td-mint);
  text-align: left;
  font-weight: 700;
}
.ts-dispatch .td-table .td-btn { min-width: 44px; }
.ts-dispatch .td-load { display: flex; align-items: center; justify-content: flex-end; gap: 4px; }
.ts-dispatch .td-load meter { width: 58px; accent-color: var(--td-mint); }
.ts-dispatch .td-plot { padding: 12px; border-radius: 8px; background: var(--td-panel); }
.ts-dispatch .td-sequence {
  position: relative;
  margin: 16px 12px;
  height: 3px;
  background: #6c87a2;
}
.ts-dispatch .td-pin {
  position: absolute;
  display: grid;
  place-items: center;
  width: 24px;
  height: 24px;
  top: 50%;
  transform: translate(-50%, -50%);
  background: #2f4865;
  border: 1px solid #7898ac;
  color: white;
  border-radius: 50%;
  font-size: 13px;
}
.ts-dispatch .td-tight { background: #763e29; border-color: #ffb171; }
.ts-dispatch .td-selected { outline: 2px solid var(--td-mint); outline-offset: 2px; }
.ts-dispatch .td-live {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
}
@container dispatch (min-width: 680px) {
  .ts-dispatch .td-table .td-btn { width: 64px; }
  .ts-dispatch .td-goals { padding-block: 12px; }
  .ts-dispatch .td-station { flex-direction: row; flex-wrap: wrap; justify-content: center; gap: 3px; }
  .ts-dispatch .td-station strong { width: 100%; }
  .ts-dispatch .td-clock { font-size: 14px; padding-right: 4px; }
}
@container dispatch (max-width: 600px) {
  .ts-dispatch .td-goals, .ts-dispatch .td-facts {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 4px;
    padding-inline: 5px;
  }
  .ts-dispatch .td-choices > * { padding-inline: 7px; }
  .ts-dispatch .td-sequence { margin-block: 27px; }
  .ts-dispatch .td-pin:nth-child(odd) { top: -11px; }
  .ts-dispatch .td-pin:nth-child(even) { top: 14px; }
  .ts-dispatch .td-load meter { display: none; }
  .ts-dispatch .td-table :is(th,td) { padding: 5px 4px; white-space: normal; }
  .ts-dispatch .td-table { font-size: 12px; }
}
@container dispatch (max-width: 380px) {
  .ts-dispatch .td-btn { font-size: 13px; padding-inline: 6px; }
  .ts-dispatch .td-station { font-size: 11px; }
  .ts-dispatch .td-clock { font-size: 13px; }
  .ts-dispatch :is(.td-goals,.td-line,.td-facts) { font-size: 12px; }
  .ts-dispatch :is(.td-play,.td-body,.td-commands) { gap: 8px; }
}
`;
