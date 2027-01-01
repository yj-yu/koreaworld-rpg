export const styles = `
.ts-letters {
  container-type: inline-size;
  color: #ecf5ff;
  text-align: left;
  font: 400 15px/1.5 system-ui, sans-serif;
  word-break: keep-all;
  overflow-wrap: anywhere;
  --quiet: #b9cadb;
  --mint: #91dfd2;
  --edge: #435973;
  --yellow: #ffcb84;
}
.ts-letters * { box-sizing: border-box; }
.ts-letters p, .ts-letters h3, .ts-letters h4 { margin: 0; }
.ts-letters h3 { font-size: 1.12em; }
.ts-letters h4 { font-size: 1em; }
.ts-letters small, .ts-letters .ts-letters-small { color: var(--quiet); font-size: .91em; }
.ts-letters button {
  border: 1px solid #4a6480;
  border-radius: 9px;
  padding: .5em .55em;
  background: #21344c;
  min-height: 42px;
  cursor: pointer;
  color: #f2f7ff;
  font: inherit;
  font-weight: 550;
  white-space: normal;
  touch-action: manipulation;
}
.ts-letters button:disabled { cursor: default; opacity: .54; }
.ts-letters button:enabled:hover { border-color: var(--yellow); }
.ts-letters :is(button, summary):focus-visible { outline: 3px solid #fff; outline-offset: 2px; }
.ts-letters .ts-letters-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 5px;
}
.ts-letters .ts-letters-bar strong, .ts-letters .ts-letters-hint-text,
.ts-letters .ts-letters-status { color: var(--mint); font-variant-numeric: tabular-nums; }
.ts-letters .ts-letters-intro { margin: 6px 0; }
.ts-letters .ts-letters-desk, .ts-letters .ts-letters-compare {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 18px;
  margin-block: 12px;
}
.ts-letters .ts-letters-left, .ts-letters .ts-letters-right {
  display: flex;
  flex-direction: column;
  gap: 7px;
  min-width: 0;
}
.ts-letters .ts-letters-packet, .ts-letters .ts-letters-tabs, .ts-letters .ts-letters-actions,
.ts-letters .ts-letters-assist {
  display: grid;
  gap: 5px;
  grid-template-columns: repeat(3, minmax(0, 1fr));
}
.ts-letters .ts-letters-assist { grid-template-columns: 1fr 1.4fr; }
.ts-letters .ts-letters-card {
  padding: 4px 6px;
  border: 1px solid #495c78;
  border-left: 4px solid var(--paper);
  background: #182a40;
  color: var(--paper);
  font-size: .91em;
  text-align: left;
}
.ts-letters .ts-letters-card small { display: block; font-weight: 450; }
.ts-letters .ts-letters-card.placed span::before { content: "✓ "; }
.ts-letters .ts-letters-card[aria-pressed="true"] {
  border-color: var(--paper);
  background: var(--paper);
  color: #10243c;
}
.ts-letters .ts-letters-card[aria-pressed="true"] small { color: #1d344c; }
.ts-letters .ts-letters-evidence {
  padding: 10px;
  border-radius: 10px;
  background: #18283b;
  border: 1px solid var(--edge);
}
.ts-letters svg {
  display: block;
  width: min(100%, 350px);
  margin: 7px auto;
}
.ts-letters .ts-letters-pieces {
  font-size: .91em;
  list-style: none;
  margin: 7px 0 0;
  border-top: 1px dashed var(--edge);
  color: var(--quiet);
  padding: 5px 0 0;
}
.ts-letters .ts-letters-pieces li {
  display: flex;
  justify-content: space-between;
  gap: 8px;
}
.ts-letters .ts-letters-slot {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  text-align: left;
  gap: 7px;
  font-size: .91em;
  border-left: 3px solid var(--paper);
}
.ts-letters .ts-letters-slot time { font-variant-numeric: tabular-nums; }
.ts-letters .ts-letters-slot span { color: var(--paper); }
.ts-letters .ts-letters-slot.assigned { border-color: var(--paper); }
.ts-letters .ts-letters-slot.target {
  border-color: var(--yellow);
  background: #4d3a30;
  outline: 2px dashed var(--yellow);
  outline-offset: -3px;
}
.ts-letters .ts-letters-hint, .ts-letters .ts-letters-warning, .ts-letters .ts-letters-slot strong { color: var(--yellow); }
.ts-letters .ts-letters-finish, .ts-letters .ts-letters-apply, .ts-letters .ts-letters-person[aria-pressed="true"] {
  color: #102339;
  background: var(--mint);
}
.ts-letters .ts-letters-status { scroll-margin: 80px 0 50px; }
.ts-letters .ts-letters-comparison {
  margin-block: 14px;
  padding-block: 12px;
  border-block: 1px solid var(--edge);
}
.ts-letters .ts-letters-tabs, .ts-letters .ts-letters-legend { margin-top: 10px; }
.ts-letters .ts-letters-story {
  margin: 10px 0;
  padding: 9px 12px;
  background: #ffcb8410;
  border-left: 3px solid var(--yellow);
  color: var(--yellow);
}
.ts-letters .ts-letters-ledger p { font-variant-numeric: tabular-nums; color: var(--quiet); margin-bottom: 8px; }
.ts-letters .ts-letters-rules { color: var(--quiet); font-size: .94em; }
.ts-letters .ts-letters-rules summary { padding-block: 12px; color: var(--yellow); cursor: pointer; }
.ts-letters .ts-letters-rules p { margin-bottom: 8px; }
.ts-letters .ts-letters-finish[hidden] { display: none; }
@container (max-width: 625px) {
  .ts-letters .ts-letters-desk, .ts-letters .ts-letters-compare { grid-template-columns: minmax(0, 1fr); }
  .ts-letters .ts-letters-actions button, .ts-letters .ts-letters-card, .ts-letters .ts-letters-person {
    padding-inline: .28em;
    font-size: .9em;
  }
}
`;
