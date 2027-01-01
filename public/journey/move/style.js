// Kept inside the lazy panel so closing it releases all its styles.
export const styles = `
#moving-day {
  --sea:#115b59;
  --navy:#153638;
  --rust:#973e23;
  --paper:#fffaf0;
  --line:#d2cab8;
  position:fixed;
  box-sizing:border-box;
  width:min(980px,96vw);
  height:94vh;
  height:94dvh;
  max-width:none;
  max-height:none;
  margin:auto;
  padding:0;
  color:var(--navy);
  background:var(--paper);
  border:0;
  border-radius:18px;
  box-shadow:0 16px 68px #051c2f66;
  font:15px/1.48 system-ui,sans-serif;
  text-align:left;
  word-break:keep-all;
  overflow-wrap:anywhere;
  overflow:hidden;
  pointer-events:auto;
  touch-action:manipulation;
}
#moving-day::backdrop {background:#112531ad}
#moving-day[open] {display:flex; flex-direction:column}
#moving-day * {box-sizing:border-box}
#moving-day :is(h2,h3,p) {margin:0}
#moving-day h2 {font-size:clamp(22px,4vw,32px);letter-spacing:-.04em}
#moving-day h3 {
  display:flex;
  align-items:center;
  justify-content:space-between;
  gap:6px;
  font-size:17px;
  margin:12px 0 8px;
}
#moving-day small {color:var(--rust);font-size:13px;font-weight:700}
#moving-day button {
  margin:0;
  padding:7px 12px;
  color:inherit;
  background:#fffdf8;
  border:1px solid var(--line);
  border-radius:9px;
  min-height:40px;
  font:inherit;
  font-weight:650;
  cursor:pointer;
}
#moving-day button:disabled {opacity:.52;cursor:default}
#moving-day button:enabled:hover {border-color:var(--sea);filter:brightness(.97)}
#moving-day :is(button,summary):focus-visible {outline:3px solid #1356a5;outline-offset:1px;z-index:3}
#moving-day .mv-top {
  display:flex;
  flex:none;
  align-items:center;
  justify-content:space-between;
  gap:8px;
  padding:6px 12px 6px 20px;
  color:white;
  background:var(--sea);
}
#moving-day .mv-top button {background:transparent;width:40px;font:24px/1 sans-serif;border-color:#ffffff70}
#moving-day .mv-page {padding:12px 22px 28px;overflow:auto;overscroll-behavior:contain;outline:0}
#moving-day .mv-feed:not(:empty) {
  padding:8px 20px;
  background:#d7efdc;
  max-height:22vh;
  overflow:auto;
  flex:none;
}
#moving-day .mv-feed.mv-error {background:#ffe1cf;color:#7d2c16}
#moving-day .mv-note {font-size:14px;color:#455c59;margin:10px 0}
#moving-day .mv-welcome {margin:10px 0 18px}
#moving-day .mv-list {display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}
#moving-day .mv-card {
  display:flex;
  flex-direction:column;
  background:white;
  border:1px solid var(--line);
  border-radius:12px;
  box-shadow:0 3px 0 #76695218;
}
#moving-day .mv-entry {
  display:flex;
  flex:1;
  flex-direction:column;
  align-items:flex-start;
  gap:6px;
  padding:16px;
  border-color:transparent;
  text-align:left;
  background:transparent;
}
#moving-day .mv-entry strong {font-size:19px}
#moving-day .mv-entry span {font-size:14px;font-weight:400}
#moving-day .mv-entry b {margin-top:auto;padding-top:6px;color:var(--sea)}
#moving-day .mv-row,#moving-day .mv-legend {
  display:flex;
  flex-wrap:wrap;
  gap:6px;
  align-items:center;
  margin:6px 0;
}
#moving-day .mv-row > strong {margin-left:auto;color:var(--rust)}
#moving-day .mv-panes {display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);gap:24px}
#moving-day .mv-wide {display:block;width:100%;margin-top:8px}
#moving-day .mv-primary {color:white;background:var(--sea);border-color:var(--sea)}
#moving-day summary {font-weight:bold;cursor:pointer;padding:10px 0}
#moving-day .mv-choice,#moving-day .mv-advice {
  margin:10px 0;
  padding:10px 12px;
  border-radius:12px;
  background:#ede7d8;
}
#moving-day .mv-advice {background:#d8ece8}
#moving-day .mv-shelf {display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}
#moving-day [data-ink="0"] {--wash:#ffd5a5;--edge:#ae5219}
#moving-day [data-ink="1"] {--wash:#b8e4d3;--edge:#206f59}
#moving-day [data-ink="2"] {--wash:#f9c5b9;--edge:#99382b}
#moving-day [data-ink="3"] {--wash:#c9d9fc;--edge:#435d9a}
#moving-day [data-ink="4"] {--wash:#f6e39f;--edge:#937222}
#moving-day .mv-shelf button {
  padding:7px 9px;
  font-size:14px;
  text-align:left;
  border-left:5px solid var(--edge);
}
#moving-day .mv-shelf small {display:block;color:#52615c;font-size:12px}
#moving-day button[aria-pressed=true],#moving-day .mv-floor .mv-active {
  background-color:var(--wash,#c8eadf);
  box-shadow:inset 0 0 0 2px var(--navy);
}
#moving-day .mv-land {
  position:relative;
  background:radial-gradient(circle at 89% 18%,#fff0ae 7%,transparent 7.3%),linear-gradient(#bee1ee,#edf1de 88%,#a7c5b2 88%);
  border-bottom:7px solid #55676e;
  border-radius:12px 12px 0 0;
  overflow:hidden;
}
#moving-day .mv-land::before {
  content:"";
  position:absolute;
  inset:24% 0 8%;
  background:repeating-linear-gradient(90deg,#ecfbff40 0 4px,transparent 4px 11px),#99baca;
  clip-path:polygon(0 30%,35% 30%,35% 50%,55% 50%,55% 0,86% 0,86% 24%,95% 24%,95% 45%,100% 45%,100% 100%,0 100%);
}
#moving-day .mv-truck {position:relative;padding:4% 0 9%}
#moving-day .mv-bed,#moving-day .mv-slats {
  display:grid;
  grid-template-columns:repeat(6,1fr);
  grid-template-rows:repeat(4,1fr);
}
#moving-day .mv-bed {
  position:relative;
  width:82%;
  aspect-ratio:1.5;
  border:4px solid #344e55;
  background:#faf7e9;
  box-shadow:0 6px #344e55;
}
#moving-day .mv-slats {position:absolute;inset:0}
#moving-day .mv-slat {border:1px dashed #b9bbae}
#moving-day .mv-ghost {background:#b4e1ce;border-color:#367456}
#moving-day .mv-parcel {
  position:relative;
  display:flex;
  flex-direction:column;
  justify-content:center;
  align-items:center;
  padding:0;
  min-height:0;
  border:2px solid var(--edge);
  border-radius:4px;
  background:linear-gradient(90deg,transparent 42%,#ffffff6e 42% 58%,transparent 58%),var(--wash);
}
#moving-day .mv-parcel small {font-size:11px;color:inherit}
#moving-day .mv-cab {
  position:absolute;
  right:1%;
  bottom:8%;
  width:17%;
  height:52%;
  background:#197878;
  border:3px solid #344e55;
  border-radius:4px 60% 8px 4px;
  overflow:hidden;
}
#moving-day .mv-glass {margin:10% 0 0 10%;height:42%;background:linear-gradient(115deg,#234959 34%,#446778 35% 46%,#234959 47%)}
#moving-day .mv-lamp {position:absolute;right:0;bottom:18%;width:28%;height:12%;background:#ffda75}
#moving-day .mv-wheel {
  position:absolute;
  bottom:0;
  width:13%;
  aspect-ratio:1;
  border-radius:50%;
  background:radial-gradient(#eff3ed 12%,#89999e 13% 39%,#23353c 40%);
}
#moving-day .mv-rear {left:11%}
#moving-day .mv-front {right:6%}
#moving-day .mv-columns {display:grid;width:82%;grid-template-columns:repeat(6,1fr);gap:2px;margin:6px 0}
#moving-day .mv-columns button {padding:2px;font-size:14px}
#moving-day .mv-meter {display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px;font-size:13px;padding:10px 4px}
#moving-day .mv-line {width:100%;height:8px;background:#e9b08d;position:relative;border-radius:4px}
#moving-day .mv-zone {margin:auto;height:100%;background:#409686}
#moving-day .mv-marker {position:absolute;top:-4px;width:4px;height:16px;transform:translateX(-50%);background:var(--navy)}
#moving-day .mv-floor {
  display:grid;
  grid-template:repeat(7,1fr)/repeat(7,1fr);
  gap:2px;
  aspect-ratio:1;
  max-width:425px;
  border:5px solid #806950;
  background:#cfb693;
}
#moving-day .mv-floor button {
  min-height:0;
  padding:0;
  color:var(--navy);
  background:var(--wash,#f8e9cc);
  border:1px solid var(--edge,transparent);
  border-radius:3px;
  font-size:18px;
}
#moving-day .mv-floor [data-tile=door] {background:#92532f;color:white}
#moving-day .mv-floor [data-tile=pillar] {background:#54636a;color:white}
#moving-day .mv-floor [data-tile=window] {background:#b5e6ef}
#moving-day .mv-floor [data-tile=outlet] {background:#ffe38b}
#moving-day .mv-floor .mv-path {color:var(--sea)}
#moving-day .mv-floor .mv-preview {background:#b9dfc8}
#moving-day .mv-floor .mv-suggest {border:3px dashed var(--sea)}
#moving-day .mv-legend {font-size:13px;gap:4px 12px}
#moving-day .mv-requests p {margin:6px 0;font-size:14px}
#moving-day .mv-met {color:var(--sea);font-weight:bold}
#moving-day .mv-table {padding:18px;background:#f5e6c9;border-radius:14px}
#moving-day .mv-table > strong:first-child {color:#98431f;font-size:26px;letter-spacing:3px}
#moving-day .mv-table p {margin:10px 0}
#moving-day .mv-table small {display:block;margin-top:16px}
#moving-day .mv-model {
  display:block;
  width:100%;
  height:auto;
  margin:12px auto;
  background:linear-gradient(#cfe7eb,#f0e6cd);
  border-radius:14px;
  cursor:pointer;
}
#moving-day .mv-dusk {background:linear-gradient(#283955,#a08791)}
#moving-day .mv-tale {padding:10px 13px;border-radius:10px;background:#f5e6c9}
#moving-day .mv-tale strong {color:var(--rust)}
#moving-day .mv-tale small {display:block}
@media(min-width:721px) {
  #moving-day .mv-tale {grid-column:2;grid-row:2}
  #moving-day .mv-panes:has(.mv-model) {grid-template-rows:auto 1fr;row-gap:12px}
  #moving-day .mv-left:has(.mv-model) {display:contents}
  #moving-day .mv-model {grid-column:1;grid-row:1 / 3;margin:8px auto 0}
  #moving-day .mv-model ~ .mv-row {grid-column:1;grid-row:3;margin:0}
  #moving-day .mv-model ~ .mv-note {grid-column:2;grid-row:3;margin:0}
  #moving-day .mv-panes:has(.mv-model) .mv-right {grid-column:2;grid-row:1}
}
#moving-day [data-move^=spin] {font-size:20px;line-height:1}
@media(max-width:720px) {
  #moving-day .mv-page {padding:8px 10px 20px}
  #moving-day .mv-list,#moving-day .mv-panes {grid-template-columns:minmax(0,1fr);gap:10px}
  #moving-day .mv-floor {margin:auto}
  #moving-day .mv-row button {padding:6px 8px;font-size:14px}
}
@media(max-height:450px) {
  #moving-day .mv-top {padding-block:2px}
  #moving-day .mv-land {max-width:320px}
  #moving-day .mv-columns {max-width:262px}
  #moving-day .mv-floor {max-width:300px}
}
`;
