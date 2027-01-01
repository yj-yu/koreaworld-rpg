export const css = `
#alley-day .ac-dispatch {padding:12px 14px;background:#ffefd4;color:#423529;border-radius:10px}
#alley-day .ac-dispatch :is(strong,small) {display:block;margin:4px 0}
#alley-day .ac-dispatch p {margin:6px 0 10px}
#alley-day .ac-dispatch details {margin-top:8px}
#alley-day {
  --ink:#25343b;
  --sky:#235b61;
  --clay:#8e4228;
  --line:#cbd0c6;
  position:fixed;
  inset:0;
  width:min(97vw,1120px);
  height:94vh;
  height:94dvh;
  max-width:none;
  max-height:none;
  border:0;
  border-radius:18px;
  padding:0;
  margin:auto;
  overflow:hidden;
  background:#f6f3e9;
  color:var(--ink);
  font:15px/1.48 system-ui,sans-serif;
  text-align:left;
  word-break:keep-all;
  overflow-wrap:anywhere;
  pointer-events:auto;
}
#alley-day[open] {display:flex;flex-direction:column}
#alley-day::backdrop {background:#152329b0}
#alley-day * {box-sizing:border-box}
#alley-day [hidden] {display:none!important}
#alley-day :is(p,h2,h3) {margin:8px 0}
#alley-day button {
  color:inherit;
  border:1px solid var(--line);
  border-radius:9px;
  background:#fffefa;
  padding:7px 12px;
  margin:0;
  min-height:41px;
  font:inherit;
  font-weight:650;
  cursor:pointer;
  touch-action:manipulation;
}
#alley-day button:disabled {opacity:.47;cursor:default}
#alley-day button:enabled:hover {border-color:var(--sky);filter:brightness(.95)}
#alley-day :is(button,summary):focus-visible {outline:3px solid #175db6;outline-offset:1px;z-index:3}
#alley-day .ac-top {
  display:flex;
  flex:none;
  align-items:center;
  justify-content:space-between;
  background:#203c44;
  color:white;
  padding:5px 12px 5px 20px;
}
#alley-day .ac-top button {background:transparent;border-color:#accacb;font-size:22px;line-height:1}
#alley-day .ac-page {padding:14px 20px 26px;overflow:auto;overscroll-behavior:contain;outline:0}
#alley-day .ac-warning:not(:empty) {background:#ffe2c6;padding:9px 16px;color:#702e16}
#alley-day .ac-blocks {display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}
#alley-day .ac-blocks > :is(h2,p) {grid-column:1/-1;max-width:42em}
#alley-day .ac-blocks h2 {font-size:clamp(18px,3vw,26px)}
#alley-day .ac-blocks button {
  display:flex;
  align-items:flex-start;
  flex-direction:column;
  padding:18px;
  gap:10px;
  text-align:left;
  font-weight:400;
  border-top:6px solid #e7a156;
}
#alley-day .ac-blocks button:nth-of-type(2) {border-top-color:#568976}
#alley-day .ac-blocks button:nth-of-type(3) {border-top-color:#ac6053}
#alley-day .ac-blocks strong {font-size:21px}
#alley-day .ac-blocks small {font-weight:bold;color:var(--clay)}
#alley-day .ac-blocks b {margin-top:auto;padding-top:12px;color:var(--sky)}
#alley-day .ac-play {display:grid;grid-template-columns:minmax(0,1.6fr) minmax(0,1fr);gap:20px}
#alley-day .ac-row,#alley-day .ac-stats,#alley-day .ac-assist {
  display:flex;
  flex-wrap:wrap;
  align-items:center;
  gap:7px;
}
#alley-day .ac-row strong {margin-left:auto;color:var(--clay)}
#alley-day .ac-stats {margin:9px 0;justify-content:space-between;font-size:14px;font-weight:650}
#alley-day .ac-stage {
  position:relative;
  width:100%;
  aspect-ratio:1.38;
  isolation:isolate;
  background:#dce3d7;
  border-radius:14px;
  overflow:hidden;
}
#alley-day .ac-stage canvas {position:absolute;inset:0;width:100%;height:100%;display:block}
#alley-day .ac-stage .ac-pin {
  position:absolute;
  translate:-50% -50%;
  color:white;
  background:#15555d;
  width:35px;
  height:35px;
  min-height:0;
  padding:0;
  border-radius:50%;
  border:2px solid #fff;
  font-size:14px;
  box-shadow:0 2px 5px #0004;
}
#alley-day .ac-stage .ac-pin[data-state=locked] {background:#37454fca;border-color:#ffffff90}
#alley-day .ac-stage .ac-pin[data-state=here] {background:transparent;color:transparent;border:3px dashed white}
#alley-day .ac-stage.map-only {background:repeating-linear-gradient(35deg,#ded6bd 0 28px,#d5cdb5 28px 29px)}
#alley-day .map-only .ac-pin[data-state=here] {color:white;background:#654529}
#alley-day .ac-stage.in-air .ac-pin {opacity:.2}
#alley-day button[data-state=sun],#alley-day .ac-stage .ac-pin[data-state=sun] {background:#ffcf61;color:#462f11}
#alley-day button[data-state=done],#alley-day .ac-stage .ac-pin[data-state=done] {background:#a7e2c9;color:#16493f}
#alley-day button[data-state=suggest],#alley-day .ac-stage .ac-pin[data-state=suggest] {background:#a13b20;color:white}
#alley-day .ac-stage + .ac-row {justify-content:center;gap:4px;margin-top:5px}
#alley-day .ac-stage + .ac-row button {font-size:21px;line-height:1;min-width:48px}
#alley-day .ac-story {margin:8px 0;padding:10px 13px;background:#e4ecdf;border-radius:10px}
#alley-day .ac-assist:not(:empty) {margin-top:8px;background:#f4dfa9;padding:10px;border-radius:10px}
#alley-day button.ac-primary {background:var(--sky);color:white}
#alley-day .ac-goals {margin-top:12px;border:1px solid var(--line);background:#fffefa;border-radius:12px;padding:10px 12px;line-height:1.8}
#alley-day .ac-goals small {display:block;color:var(--clay)}
#alley-day .ac-choices {display:grid;gap:6px}
#alley-day .ac-choices button {text-align:left;font-size:14px}
#alley-day summary {padding:14px 0;cursor:pointer;font-weight:700}
#alley-day details {font-size:14px}
#alley-day .ac-blocks button.ac-dusk {border-top-color:#494d76;background:#ebebf4}
#alley-day .ac-pin[data-lamp]::after {content:"○";position:absolute;top:-7px;right:-5px;width:16px;line-height:16px;font-size:12px;border-radius:50%;color:white;background:#383854;text-indent:0}
#alley-day .ac-pin[data-lamp=on]::after {content:"●";background:#ffde89;color:#613311}
#alley-day .ac-pin.ac-danger::before {content:"!";position:absolute;top:-7px;right:-5px;width:16px;line-height:16px;font-size:13px;border-radius:50%;color:#492303;background:#ffcb41;text-indent:0;box-shadow:0 1px 3px #0006}
#alley-day .ac-stage .ac-pin.ac-kit {border:3px solid #ffa7ce;box-shadow:0 0 0 2px #712852}
#alley-day .ac-stage:not(.map-only) .ac-pin.ac-kit:not([data-state=here]) {
  background:transparent;
  color:white;
  text-shadow:0 1px 2px #000;
  text-indent:1.5em;
}
#alley-day .ac-lamps {width:100%;font-size:13px;margin-top:10px;line-height:1.35}
#alley-day .ac-lamps caption {text-align:start;font-weight:650;margin-bottom:6px}
#alley-day .ac-lamps th:first-child {text-align:start;width:42%}
#alley-day .ac-lamps td {background:#454763;color:white;text-align:center;border-radius:4px}
#alley-day .ac-lamps td[data-light=true] {background:#ffd381;color:#563812}
#alley-day .ac-review input[type=range] {width:100%;accent-color:var(--sky);min-height:30px;cursor:pointer}
#alley-day .ac-review button:is([aria-pressed=true],[aria-current=step]) {background:#c6e9dd;border-color:var(--sky);color:#123e42}
#alley-day .ac-review .ac-choices {margin-top:10px}
#alley-day .ac-review .ac-choices small {display:block;font-weight:400}
#alley-day .ac-compare {width:100%;margin:12px 0;border-collapse:collapse;font-size:14px}
#alley-day .ac-compare caption {font-weight:700;margin-bottom:8px;text-align:start}
#alley-day .ac-compare th:first-child {text-align:start;width:44%}
#alley-day .ac-compare :is(td,th) {text-align:end;border-bottom:1px solid var(--line);padding:5px}
#alley-day .ac-compare td {font-variant-numeric:tabular-nums}
#alley-day .ac-blocks button.ac-long {background:#f5e5d0;border-top-color:#a85335}
#alley-day .ac-route {border-radius:12px;background:#e9e5d7;padding:12px;margin-bottom:12px}
#alley-day .ac-route progress {width:100%;height:12px;accent-color:var(--sky)}
#alley-day .ac-route ol {padding-left:24px;margin:6px 0}
#alley-day .ac-route li {padding:4px 0}
#alley-day .ac-route li[aria-current] {font-weight:700;color:#184b47}
#alley-day .ac-route li button {display:block;padding:4px 9px;font-size:13px}
#alley-day .ac-route small {display:block}
#alley-day .ac-forks {width:100%;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
#alley-day .ac-forks > :is(p,strong) {grid-column:1/-1}
#alley-day .ac-forks button {text-align:start;display:grid;gap:4px}
#alley-day .ac-forks small {font-weight:400}
#alley-day .ac-forks button strong {margin:0}
@media(max-width:740px) {
  #alley-day .ac-blocks,#alley-day .ac-play {grid-template-columns:minmax(0,1fr);gap:10px}
  #alley-day .ac-page {padding:9px 10px 20px}
  #alley-day .ac-row button {font-size:14px;padding:6px 9px}
  #alley-day .ac-stage .ac-pin {width:30px;height:30px;font-size:13px}
  #alley-day .ac-stats {font-size:13px}
  #alley-day .ac-blocks button {padding:13px;gap:6px}
}
/* Keep the landing map beside the action list on short, wide screens. */
@media (min-width:640px) and (max-height:520px) and (orientation:landscape) {
  #alley-day .ac-page {padding:6px 10px 14px}
  #alley-day .ac-play {
    grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);
    gap:6px 12px;
    align-items:start;
  }
  #alley-day .ac-left {display:contents}
  #alley-day .ac-left > :not(.ac-stage),#alley-day .ac-right {grid-column:2}
  #alley-day .ac-left .ac-stage {
    grid-column:1;
    grid-row:1 / span 7;
    align-self:start;
    position:sticky;
    top:0;
    max-height:calc(94dvh - 78px);
  }
  #alley-day .ac-stage .ac-pin {width:30px;height:30px;font-size:13px}
  #alley-day .ac-stats,#alley-day .ac-story {margin:0}
  #alley-day .ac-row button {font-size:14px;padding:6px 9px}
}
#alley-day :is(.ac-passenger,.ac-clue) {border-top:1px solid var(--line);padding:6px 0}
`;
