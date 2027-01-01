export const styles = `
.ts-cabin {
  container: cabin / inline-size;
  --cb-bg: #101c2b;
  --cb-mint: #80e8cb;
  --cb-panel: #1b3047;
  color: #f1f7ff;
  background: var(--cb-bg);
  line-height: 1.45;
  font-size: 14px;
  text-align: left;
  font-variant-numeric: tabular-nums;
  word-break: keep-all;
  overflow-wrap: anywhere;
}
.ts-cabin * { box-sizing: border-box; min-width: 0; }
.ts-cabin h3, .ts-cabin p { margin: 0; }
.ts-cabin h3 { font-size: 18px; line-height: 1.24; }
.ts-cabin :is(.cb-body,.cb-play,.cb-console,.cb-event,.cb-route,.cb-end,.cb-help,.cb-guide) {
  display: grid;
  gap: 10px;
  align-content: start;
}
.ts-cabin :is(.cb-line,.cb-row,.cb-doors) {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  flex-wrap: wrap;
}
.ts-cabin .cb-button {
  display: grid;
  place-items: center;
  text-align: center;
  padding: 7px 10px;
  min-height: 42px;
  border: 1px solid #56718c;
  border-radius: 9px;
  color: inherit;
  background: #233851;
  font: inherit;
  font-weight: 650;
  line-height: 1.2;
  cursor: pointer;
  touch-action: manipulation;
}
.ts-cabin .cb-row > * { flex: 1; }
.ts-cabin .cb-button:disabled { opacity: .54; cursor: default; }
.ts-cabin .cb-button:enabled:hover { border-color: var(--cb-mint); }
.ts-cabin .cb-button[aria-pressed=true] {
  color: #befde8;
  border-color: var(--cb-mint);
  background: #164742;
}
.ts-cabin .cb-button:focus-visible { outline: 3px solid #ffda88; outline-offset: 2px; z-index: 2; }
.ts-cabin .cb-button.cb-primary { color: #0e2734; background: var(--cb-mint); border-color: transparent; }
.ts-cabin .cb-dim { color: #b9cce1; }
.ts-cabin :is(.cb-mode,.cb-warn,.cb-clue) { color: #ffcf92; }
.ts-cabin .cb-mode { margin-right: auto; }
.ts-cabin .cb-mint, .ts-cabin .cb-route b { color: var(--cb-mint); }
.ts-cabin :is(.cb-guide,.cb-event,.cb-route,.cb-help) {
  background: var(--cb-panel);
  border-radius: 9px;
  padding: 10px;
  gap: 6px;
}
.ts-cabin .cb-guide { border-left: 4px solid var(--cb-mint); }
.ts-cabin .cb-outline {
  background: #243c53;
  position: relative;
  border: 3px solid #66819a;
  border-left: 7px solid #82bcd4;
  border-radius: 24px 12px 12px 24px;
  padding: 8px;
}
.ts-cabin .cb-windows {
  height: 6px;
  background: repeating-linear-gradient(90deg, #9ed4ee 0 14%, transparent 14% 16.66%);
  border-radius: 4px;
  margin-bottom: 8px;
}
.ts-cabin .cb-grid {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  grid-template-rows: repeat(4, minmax(43px, 1fr));
  gap: 4px;
  position: relative;
  aspect-ratio: 1.6;
}
.ts-cabin .cb-tile {
  position: relative;
  display: grid;
  place-items: center;
  align-content: center;
  background: #425a70;
  border: 1px solid #66849a;
  border-radius: 7px;
  font-size: 13px;
  line-height: 1.12;
  padding: 0;
  min-height: 0;
}
.ts-cabin .cb-tile span { font-size: 11px; }
.ts-cabin .cb-seat { border-bottom: 5px solid #7594a8; }
.ts-cabin .cb-bay { background: #3e365e; color: #ede0ff; border-color: #ac9dde; }
.ts-cabin .cb-aisle { background: #192c41; border-color: transparent; }
.ts-cabin .cb-wall { background: repeating-linear-gradient(125deg,#764943 0 6px,#513539 6px 12px); }
.ts-cabin .cb-standby { border: 1px dashed #a2c1d7; background: #26394d; }
.ts-cabin .cb-open { border: 2px solid var(--cb-mint); background: #1a4640; }
.ts-cabin .cb-open[aria-pressed=true] { color: #142236; background: #ffda88; border-color: #fcce6f; }
.ts-cabin .cb-occupied { background: #375276; }
.ts-cabin .cb-occupied strong {
  display: grid;
  place-items: center;
  width: 29px;
  height: 29px;
  border-radius: 50%;
  background: #aed6ff;
  color: #16263b;
}
.ts-cabin .cb-leaving strong { background: #ffda88; }
.ts-cabin .cb-path {
  width: 100%;
  height: 100%;
  inset: 0;
  position: absolute;
  pointer-events: none;
  overflow: visible;
}
.ts-cabin .cb-path polyline {
  filter: drop-shadow(0 1px 1px #102334);
  animation: cb-flow 1s linear 1;
}
@keyframes cb-flow {
  from { stroke-dashoffset: 88; }
  to { stroke-dashoffset: 0; }
}
@media (prefers-reduced-motion: reduce) {
  .ts-cabin .cb-path polyline { animation: none; }
}
.ts-cabin .cb-doors { margin-top: 8px; }
.ts-cabin .cb-doors .cb-button { width: 36%; min-height: 42px; }
.ts-cabin .cb-queue {
  display: grid;
  padding: 0;
  margin: 0;
  list-style: none;
  font-size: 13px;
}
.ts-cabin .cb-queue li {
  display: grid;
  grid-template-columns: 1fr 1.35fr 1fr;
  gap: 5px;
  border-bottom: 1px solid #354b63;
  padding: 7px;
}
.ts-cabin .cb-queue li span:last-child { text-align: right; }
.ts-cabin .cb-live { position: absolute; width: 1px; height: 1px; clip-path: inset(50%); overflow: hidden; }
.ts-cabin .cb-current { background: #1a4640; }
@container cabin (min-width: 610px) {
  .ts-cabin .cb-play { grid-template-columns: 1.4fr 1fr; align-items: start; gap: 16px; }
  .ts-cabin .cb-console { gap: 14px; }
}
@container cabin (max-width: 380px) {
  .ts-cabin .cb-button { padding-inline: 6px; font-size: 13px; }
  .ts-cabin .cb-tile { font-size: 12px; padding: 0; }
  .ts-cabin .cb-grid { gap: 3px; aspect-ratio: auto; }
  .ts-cabin :is(.cb-body,.cb-console,.cb-play) { gap: 7px; }
  .ts-cabin .cb-outline { padding: 6px; }
}
`;
