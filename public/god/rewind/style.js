// Scoped rules for the notebook. The modal top layer stays above the city
// directory without changing its scroll position or global input styles.
export const style = `
#rw-book {
  --paper: #fcf8ea;
  --ink: #193338;
  --muted: #455e61;
  --line: #cacabd;
  --dark: #103c41;
  --focus: #b84a13;
  --stamp: #8b301d;
  --wash: #e1ede7;
  display: none;
  color-scheme: light;
  background: var(--paper);
  color: var(--ink);
  border: 0;
  border-radius: 20px;
  margin: auto;
  padding: 0;
  width: min(790px, 96vw);
  max-width: none;
  max-height: none;
  height: min(880px, 94vh);
  height: min(880px, 94dvh);
  font: 15px/1.5 system-ui, sans-serif;
  box-shadow: 0 24px 80px #00131a7a;
  overflow: hidden;
  text-align: start;
  word-break: keep-all;
  overflow-wrap: anywhere;
  letter-spacing: normal;
  text-shadow: none;
}
#rw-book[open] { display: flex; flex-direction: column }
#rw-book::backdrop { background: #081e29bb }
#rw-book * { box-sizing: border-box }
#rw-book .rw-sheet {
  flex: 1;
  padding: 18px 22px max(26px,env(safe-area-inset-bottom));
  overflow: auto;
  overscroll-behavior: contain;
  scrollbar-color: #80968d transparent;
  scroll-padding-block: 10px;
}
#rw-book .rw-sheet:focus { outline: none }
#rw-book .rw-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 7px 16px 7px 22px;
  background: var(--dark);
  color: #ffedbd;
  font-size: 19px;
}
#rw-book button, #rw-book select {
  border: 1px solid #718581;
  border-radius: 11px;
  padding: 8px 12px;
  background: #fffdf5;
  color: var(--ink);
  min-height: 44px;
  min-width: 0;
  font: inherit;
  font-weight: 650;
  cursor: pointer;
  line-height: 1.3;
  white-space: normal;
  overflow-wrap: anywhere;
  box-shadow: none;
  touch-action: manipulation;
}
#rw-book button:disabled { cursor: default; background: #ece9df; color: #536564; border-color: transparent }
#rw-book :is(button,select,summary):focus-visible { outline: 3px solid var(--focus); outline-offset: 2px }
#rw-book button.rw-close {
  font-size: 24px; width: 44px; padding: 0; color: #fff; background: #26565b; border-color: #78a49d;
}
#rw-book button[aria-pressed=true], #rw-book button.rw-main:not(:disabled) {
  background: var(--dark); color: white; border-color: var(--dark);
}
@media (hover:hover) {
  #rw-book button:enabled:hover { box-shadow: inset 0 0 0 2px #dc994a }
}
#rw-book h2 { margin: 8px 0 14px; font-size: 24px; line-height: 1.25; color: var(--ink) }
#rw-book h3 { margin: 16px 0 8px; font-size: 18px; color: var(--ink) }
#rw-book p { margin: 8px 0 14px }
#rw-book small, #rw-book .rw-muted { display: block; font-size: 14px; color: var(--muted) }
#rw-book .rw-back { margin: 0 0 12px; padding-inline: 0; border: none; background: none }
#rw-book .rw-intro { font-size: 17px; font-weight: 650; margin-top: 0 }
#rw-book .rw-row { display: flex; align-items: stretch; gap: 8px }
#rw-book .rw-row > * { flex: 1; min-width: 0 }
#rw-book .rw-files { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 18px }
#rw-book .rw-files button {
  display: grid;
  grid-template-columns: auto 1fr;
  grid-template-rows: 1fr auto;
  text-align: left;
  gap: 9px 12px;
  padding: 15px;
  line-height: 1.45;
  border-color: #b7bdb0;
  box-shadow: 0 3px 0 #e3dfd0;
}
#rw-book .rw-files .rw-complete { background: var(--wash) }
#rw-book .rw-number { color: var(--stamp); font: 700 20px/1.2 ui-monospace, monospace }
#rw-book .rw-blurb strong { font-size: 17px }
#rw-book .rw-blurb span { display: block; color: var(--muted); font-weight: 400; margin-top: 4px }
#rw-book .rw-tag { grid-column: 2; color: var(--stamp); font-size: 14px }
#rw-book .rw-card { padding: 12px 16px; border-left: 4px solid #bb522d; background: #f4e9cc; border-radius: 4px 12px 12px 4px }
#rw-book .rw-card strong, #rw-book .rw-tip { color: var(--stamp) }
#rw-book .rw-card p { margin: 4px 0 0 }
#rw-book .rw-stat { padding: 12px 0; text-align: center }
#rw-book .rw-stat span { font-size: 14px; color: var(--muted) }
#rw-book .rw-stat strong { display: block; font-size: 18px; font-variant-numeric: tabular-nums }
#rw-book .rw-tabs { margin-bottom: 14px }
#rw-book .rw-two { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; align-items: start }
#rw-book .rw-alley { display: block; width: 100%; border-radius: 14px }
#rw-book .rw-clock { display: flex; align-items: center; justify-content: space-between; margin: 10px 0 }
#rw-book .rw-time { text-align: center }
#rw-book .rw-time strong { font: bold 24px/1.2 ui-monospace, monospace }
#rw-book .rw-time span { display: block; color: var(--stamp); font-size: 14px }
#rw-book .rw-strip button { padding: 5px 1px; font-size: 14px; font-variant-numeric: tabular-nums }
#rw-book .rw-light { display: block; width: 7px; height: 7px; margin: 3px auto 0; border-radius: 50%; background: #a43b1b }
#rw-book [aria-pressed=true] .rw-light { background: #ffcf74 }
#rw-book .rw-guide { display: flex; gap: 8px; align-items: center; justify-content: space-between; margin-block: 12px }
#rw-book .rw-actor { padding: 12px; background: #fffdf6; border: 1px solid var(--line); border-radius: 13px; margin-bottom: 10px }
#rw-book .rw-actor:focus { outline: 2px solid #35767a }
#rw-book .rw-actor .rw-row { margin-top: 8px }
#rw-book .rw-track { display: block; width: 100%; margin: 7px 0; text-align: left }
#rw-book .rw-proof { margin: 8px 0; background: var(--wash); padding: 12px; border-radius: 10px }
#rw-book .rw-proof p { margin: 4px 0 0 }
#rw-book label { display: block; font-weight: 700; margin: 16px 0 }
#rw-book select { display: block; width: 100%; margin-top: 5px; font-size: 16px }
#rw-book details { margin-top: 16px; border-top: 1px solid var(--line) }
#rw-book summary { cursor: pointer; min-height: 44px; padding: 11px 0; font-weight: bold }
#rw-book .rw-board { overflow-x: auto; padding: 3px; margin: 0 -3px 12px }
#rw-book table { width: 100%; table-layout: fixed; border-spacing: 6px; font-size: 14px; min-width: 322px }
#rw-book table th { padding: 0; width: 44px }
#rw-book table th:first-child { width: auto; text-align: left }
#rw-book .rw-incident { color: var(--stamp); text-decoration: underline }
#rw-book table td { padding: 0 }
#rw-book table button { width: 100%; padding: 0; font-size: 18px }
#rw-book .rw-break th, #rw-book .rw-break td { border-top: 2px solid var(--line); padding-top: 6px }
@media(max-width:680px) {
  #rw-book .rw-two, #rw-book .rw-files { grid-template-columns: minmax(0,1fr); gap: 10px }
  #rw-book .rw-sheet { padding: 14px 12px max(30px, env(safe-area-inset-bottom)) }
  #rw-book .rw-bar { padding: 5px 12px }
  #rw-book .rw-row button { font-size: 14px; padding: 6px 3px }
  #rw-book .rw-count { gap: 4px }
  #rw-book .rw-stat { padding-block: 9px }
  #rw-book .rw-tabs { gap: 6px }
  #rw-book .rw-tabs button { padding: 7px 2px }
  #rw-book h2 { font-size: 21px }
  #rw-book .rw-stat span { display: block; min-height: 2.8em; line-height: 1.35 }
}
#rw-book .rw-trace { width: 100%; margin-top: 12px }
#rw-book .rw-route h3 { margin-top: 0 }
#rw-book .rw-route-panes { display: grid; grid-template-columns: 1.08fr 1fr; gap: 16px; margin-bottom: 16px }
#rw-book .rw-route-panes > * { min-width: 0 }
#rw-book .rw-map {
  display: grid;
  grid-template-columns: repeat(7,minmax(0,1fr));
  padding: 5px;
  gap: 3px;
  border-radius: 12px;
  background: #d1cfbb;
  outline-offset: 3px;
}
#rw-book .rw-map > * {
  box-sizing: border-box;
  display: grid;
  place-items: center;
  min-height: 0;
  aspect-ratio: 1;
  padding: 0;
  border: 0;
  border-radius: 6px;
  color: #22474a;
  font: bold 20px/1 system-ui,sans-serif;
  background: #fffbea;
}
#rw-book .rw-map [data-tile=wall] { background: #476068; box-shadow: inset 0 -5px #374f55 }
#rw-book .rw-map [data-tile=water] { background: #a0d7e0; color: #245277 }
#rw-book .rw-map [data-tile=sighting] { background: #fed488; color: #69270e }
#rw-book .rw-map [data-tile=destination] { background: #7f3024; color: white }
#rw-book .rw-map [data-signal=green] { color: #17603e; background: #b7e6b2 }
#rw-book .rw-map [data-signal=red], #rw-book .rw-map .rw-blocked,
#rw-book .rw-map [data-tile=repair] { color: #842b1b; background: #ffc8aa }
#rw-book .rw-map button { outline: 2px solid #2b726d; outline-offset: -2px }
#rw-book .rw-map .rw-here { color: white; background: #134348; border-radius: 50% }
#rw-book .rw-map .rw-here:empty::after { content: '●'; color: #ffc45d }
#rw-book .rw-map .rw-visited:empty::after { content: '•'; color: #467778 }
#rw-book .rw-legend { display: flex; gap: 5px 12px; flex-wrap: wrap; font-size: 14px; margin: 12px 0 }
#rw-book .rw-route-status { min-height: 24px; color: var(--stamp); font-weight: 650 }
#rw-book .rw-pad { display: grid; grid-template-columns: repeat(3,56px); gap: 7px; justify-content: center }
#rw-book .rw-pad button { font-size: 22px }
#rw-book .rw-dir-0 { grid-column: 2 }
#rw-book .rw-dir-1 { grid-column: 3; grid-row: 2 }
#rw-book .rw-dir-2 { grid-column: 2; grid-row: 2 }
#rw-book .rw-dir-3 { grid-column: 1; grid-row: 2 }
#rw-book .rw-route-tools > .rw-row { margin-top: 8px }
@media(max-width:680px) {
  #rw-book .rw-route-panes { grid-template-columns: minmax(0,1fr); gap: 0 }
  #rw-book .rw-map-side { max-width: 400px; margin-inline: auto; width: 100% }
  #rw-book .rw-route-tools > p { margin-block: 5px }
  #rw-book .rw-route .rw-stat { padding-block: 0 }
  #rw-book .rw-route .rw-stat span { min-height: 0 }
}
#rw-book .rw-study { display: grid; grid-template-columns: 3fr 2fr; gap: 18px }
#rw-book .rw-desk { min-width: 0 }
#rw-book .rw-pair {
  display: grid;
  grid-template-columns: auto repeat(2,minmax(0,1fr));
  gap: 6px;
  align-items: center;
  margin-bottom: 8px;
}
#rw-book .rw-pair label { display: block; min-width: 0; margin: 0 }
#rw-book .rw-pair select { margin: 0; width: 100%; min-width: 0; padding-inline: 4px }
#rw-book .rw-desk .rw-row { margin-top: 10px }
#rw-book .rw-testimony { padding: 12px; background: #fffaf0; border-radius: 12px }
#rw-book .rw-testimony h3 { margin-top: 0 }
#rw-book .rw-testimony p { border-top: 1px solid var(--line); padding-top: 8px }
@media(max-width:680px) {
  #rw-book .rw-study { grid-template-columns: minmax(0,1fr) }
  #rw-book .rw-tabs { flex-wrap: wrap }
  #rw-book .rw-tabs button { flex-basis: max-content }
}
@media(max-width:374px) {
  /* Keep the suspect and all five 44px hour buttons in the same view. */
  #rw-book .rw-board { margin-inline: -10px }
  #rw-book .rw-board table { min-width: 278px; border-spacing: 2px 6px }
}
#rw-book .rw-jump, #rw-book .rw-review, #rw-book .rw-panel input {
  width: 100%;
  margin-block: 6px;
}
#rw-book .rw-review[hidden] { display: none }
#rw-book .rw-panel input { min-height: 40px; accent-color: var(--dark) }
#rw-book .rw-panel { min-width: 0 }
#rw-book .rw-panel p { margin: 4px 0 }
#rw-book table.rw-offsets { min-width: 0; border-spacing: 2px }
#rw-book .rw-offsets :is(th,td) { text-align: center; padding-block: 6px; width: 25% }
#rw-book .rw-citations {
  display: grid;
  grid-template-columns: repeat(auto-fit,minmax(min(100%,280px),1fr));
  gap: 8px;
  margin: 10px 0;
}
#rw-book .rw-citations button { text-align: start }
#rw-book .rw-citations small { color: inherit; margin-bottom: 5px }
#rw-book .rw-citations button[aria-pressed=true] small::before { content: '✓ ' }
#rw-book .rw-ruling:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px }
#rw-book .rw-clocks { font-variant-numeric: tabular-nums }
#rw-book .rw-clocks details { margin-top: 8px }
#rw-book .rw-clock-panes {
  display: grid;
  grid-template-columns: repeat(2,minmax(0,1fr));
  gap: 18px;
}
#rw-book .rw-clock-source {
  padding: 9px 10px;
  margin-top: 8px;
  border: 1px solid var(--line);
  border-radius: 12px;
  background: #fffdf6;
}
#rw-book .rw-clock-source.rw-mark { border-color: var(--focus); background: #f4e9cc }
#rw-book .rw-clock-source .rw-row { gap: 6px; margin: 6px 0 }
#rw-book .rw-clock-source button { padding: 4px }
#rw-book .rw-reading, #rw-book .rw-clock-pair {
  display: grid;
  grid-template-columns: minmax(0,1fr) auto auto;
  align-items: baseline;
  gap: 8px;
  font-size: 14px;
  margin-top: 3px;
}
#rw-book .rw-clock-pair {
  grid-template-columns: auto repeat(2,minmax(0,1fr));
  padding: 6px 0;
  border-bottom: 1px solid var(--line);
}
@media(max-width:680px) {
  #rw-book .rw-clock-panes { grid-template-columns: minmax(0,1fr); gap: 2px }
  #rw-book .rw-clock-source { padding: 7px 6px }
}
#rw-book .rw-sweep-top { display: flex; align-items: center; gap: 14px }
#rw-book .rw-sweep-top h3 { margin: 0 }
#rw-book .rw-sweep .rw-map { align-self: start }
#rw-book .rw-sweep .rw-map:focus-visible { outline: 2px solid var(--focus) }
#rw-book .rw-sweep .rw-route-tools small { margin-top: 12px }
#rw-book .rw-sweep .rw-route-status { min-height: 3em; margin-block: 6px; text-align: center }
#rw-book .rw-sweep .rw-stat span { min-height: 0 }
#rw-book .rw-sweep .rw-stat { padding-block: 0 }
#rw-book .rw-sweep .rw-map [data-clue] { font-size: 16px }
#rw-book .rw-map [data-clue=open] { background: #c5deef; color: #173654 }
#rw-book .rw-map [data-clue=taken]:not(.rw-here) { background: var(--wash); color: #21614f }
@media(max-width:680px) {
  #rw-book .rw-sweep .rw-map { max-width: 308px }
  #rw-book .rw-sweep .rw-pad { display: flex }
  #rw-book .rw-sweep .rw-pad button { flex: 1 }
}
#rw-book .rw-transfer { margin: 18px 0 }
#rw-book .rw-imported { width: 100% }
#rw-book .rw-transfer textarea {
  display: block;
  width: 100%;
  padding: 10px;
  border: 1px solid var(--line);
  border-radius: 10px;
  font: 16px/1.4 monospace;
  background: #fff;
  color: var(--ink);
  margin: 12px 0;
  resize: vertical;
}
#rw-book .rw-transfer textarea[hidden] { display: none }
#rw-book .rw-transfer textarea:focus { outline: 2px solid var(--focus) }
`;
