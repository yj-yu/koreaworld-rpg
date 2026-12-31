// Scoped to the dispatch desk. The dialog owns this sheet and removes it on close.
export const styles = `
#bus-hold {
  --ink: var(--task-text, #f6f9fd);
  --hint: var(--task-soft, #bfcee1);
  --sky: var(--task-sky, #a8deff);
  --amber: var(--task-accent, #ffdc8e);
  --rule: var(--task-rule, 1px solid #d1e6ff29);
  --pad: clamp(12px, 3vw, 24px);
  box-sizing: border-box;
  position: fixed;
  margin: auto;
  width: min(864px, 96vw);
  max-width: none;
  max-height: 94vh;
  max-height: 94dvh;
  border: var(--rule);
  border-radius: 16px;
  padding: 0;
  background: var(--task-bg, #0a111c);
  color: var(--ink);
  box-shadow: var(--task-shadow, 0 6px 22px #030c1a47);
  font: 500 14px/1.5 var(--task-font, system-ui, sans-serif);
  font-variant-numeric: tabular-nums;
  text-align: left;
  text-shadow: none;
  word-break: keep-all;
  overflow-wrap: anywhere;
  overflow: hidden;
  pointer-events: auto;
  touch-action: manipulation;
}
#bus-hold[open] { display: flex; flex-direction: column; }
#bus-hold::backdrop { background: #030b18b5; }
#bus-hold * { min-width: 0; box-sizing: border-box; }
#bus-hold :is(p,h2,h3) { margin: 0; }
#bus-hold h2 { font-size: var(--panel-title,20px); line-height: 1.3; }
#bus-hold h3 { font-size: var(--task-title,16px); }
#bus-hold small { font-size: 12px; color: var(--hint); }
#bus-hold button {
  cursor: pointer;
  min-height: 44px;
  min-width: 44px;
  padding: 8px 12px;
  color: var(--ink);
  font: inherit;
  font-weight: 650;
  background: #ffffff10;
  border: var(--rule);
  border-radius: 10px;
  white-space: normal;
  text-align: center;
  touch-action: manipulation;
}
#bus-hold button:hover { background: #a8deff22; }
#bus-hold button:active { background: #a8deff40; }
#bus-hold :is(button,summary):focus-visible { outline: 2px solid var(--sky); outline-offset: 2px; }
#bus-hold .bh-head, #bus-hold .bh-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
#bus-hold .bh-head { border-bottom: var(--rule); padding: 8px var(--pad); }
#bus-hold .bh-head strong { font-size: var(--task-title,16px); }
#bus-hold .bh-head button { flex-shrink: 0; padding: 0 8px; }
#bus-hold [data-bus="close"] { font-size: 22px; }
#bus-hold .bh-page {
  padding: 16px var(--pad) var(--pad);
  overflow-y: auto;
  overscroll-behavior: contain;
  outline: none;
}
#bus-hold .bh-stack { display: grid; gap: 16px; }
#bus-hold .bh-tight { display: grid; gap: 5px; }
#bus-hold .bh-row { flex-wrap: wrap; }
#bus-hold .bh-note { color: var(--hint); }
#bus-hold .bh-good { color: #90eccb; }
#bus-hold .bh-cost, #bus-hold .bh-status { color: var(--amber); }
#bus-hold .bh-sky { color: var(--sky); }
#bus-hold .bh-status:not(:empty) { padding: 8px var(--pad); border-bottom: var(--rule); }
#bus-hold details { border-top: var(--rule); }
#bus-hold summary { padding: 12px 0; min-height: 48px; color: var(--sky); cursor: pointer; }
#bus-hold .bh-list, #bus-hold .bh-groups {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 305px), 1fr));
  gap: 12px;
}
#bus-hold .bh-list button { display: grid; text-align: left; gap: 8px; padding: 14px; }
#bus-hold .bh-list button strong { font-size: 16px; }
#bus-hold .bh-list .bh-note { font-weight: 500; }
#bus-hold .bh-list button > span:last-child { align-self: end; }
#bus-hold .bh-groups h3 { grid-column: 1 / -1; }
#bus-hold .bh-groups > div { border-top: var(--rule); padding-top: 10px; align-content: start; }
#bus-hold .bh-line {
  display: grid;
  gap: 8px;
  grid-template-columns: repeat(4, 1fr);
}
#bus-hold .bh-line > div { align-content: start; border-top: 3px solid #7b8a99; padding-top: 6px; }
#bus-hold .bh-line [aria-current] { border-color: var(--amber); color: var(--amber); }
#bus-hold .bh-choices { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
#bus-hold .bh-choices button { display: grid; align-content: start; gap: 5px; }
#bus-hold .bh-choices strong { font-size: var(--task-title,16px); }
#bus-hold table { width: 100%; table-layout: fixed; border-collapse: collapse; color: var(--ink); font: inherit; }
#bus-hold th, #bus-hold td { padding: 6px 0 6px 4px; border-bottom: var(--rule); text-align: right; }
#bus-hold th:first-child { width: 34%; padding-left: 0; text-align: left; }
#bus-hold tbody th { color: var(--hint); font-weight: 500; }
#bus-hold thead th { color: var(--sky); }
@media (max-width: 600px) {
  #bus-hold .bh-line { grid-template-columns: repeat(2, 1fr); }
  #bus-hold .bh-choices { grid-template-columns: 1fr; }
  #bus-hold .bh-choices button { grid-template-columns: 1fr 1fr; text-align: left; padding: 8px; gap: 3px 6px; }
  #bus-hold .bh-choices strong { grid-column: 1 / -1; }
  #bus-hold .bh-choices :is(small, span):nth-child(odd) { text-align: right; }
  #bus-hold th:first-child { width: 30%; }
  #bus-hold th, #bus-hold td { padding-left: 2px; }
}
`;
