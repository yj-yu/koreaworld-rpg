export const css=`
#kw-light {
  color-scheme:dark; color:#f8f4e8;background:#101828;
  width:min(1040px,calc(100vw - 16px));max-width:none;max-height:none;
  height:min(820px,calc(100dvh - 16px));padding:0;border:1px solid #466079;
  border-radius:20px;box-sizing:border-box;overflow:hidden;
  font:15px/1.5 system-ui,sans-serif;word-break:keep-all;overflow-wrap:anywhere;
  text-align:start;user-select:text;letter-spacing:normal;
  box-shadow:0 18px 90px #0009;
}
#kw-light[open]{display:flex;flex-direction:column}
#kw-light::backdrop{background:#050d1bc9;backdrop-filter:blur(4px)}
#kw-light * {box-sizing:border-box}
#kw-light h2,#kw-light h3 {color:#f8f4e8;line-height:1.3;letter-spacing:-.02em}
#kw-light h2 {font-size:clamp(15px,3vw,22px);margin:0;flex:1;text-align:center}
#kw-light h3 {font-size:18px;margin:0 0 10px}
#kw-light p {margin:8px 0 14px}
#kw-light :where(button,input,select,textarea){
  font:inherit;letter-spacing:inherit;min-height:44px;min-width:0;
  background:#243953;color:#f8f4e8;border:1px solid #536a84;
  border-radius:11px;padding:8px 12px;white-space:normal;line-height:1.32;max-width:100%;
}
#kw-light button {touch-action:manipulation;cursor:pointer;font-weight:650;min-width:44px}
#kw-light button:disabled {opacity:.48;cursor:default}
#kw-light button:enabled:active{transform:translateY(1px)}
#kw-light :focus-visible {outline:3px solid #ffcd7e;outline-offset:2px}
#kw-light h2:focus,#kw-light h3:focus {outline:none}
@media(hover:hover){#kw-light button:enabled:hover{border-color:#83f0dc;filter:brightness(1.12)}}
#kw-light button.primary {background:#83f0dc;color:#0e2331;border-color:#83f0dc}
#kw-light button.lw-link {color:#83f0dc;background:transparent;border-color:transparent;text-decoration:underline;text-underline-offset:4px}
#kw-light .muted {color:#b3c3d9}
#kw-light .lw-pass {color:#83f0dc}
#kw-light .row {display:flex;flex-wrap:wrap;align-items:center;gap:8px}
#kw-light .panel {background:#18243a;padding:14px;border-radius:16px;min-width:0}
#kw-light .lw-actions {margin:16px 0}
#kw-light .lw-head {display:flex;flex:none;align-items:center;gap:12px;padding:12px 18px;border-bottom:1px solid #33435d}
#kw-light .lw-head button {flex:none}
#kw-light .lw-body {padding:16px 18px 24px;overflow:auto;overscroll-behavior:contain;scrollbar-gutter:stable;flex:1;min-height:0}
#kw-light .lw-intro {display:flex;gap:10px;justify-content:space-between;flex-wrap:wrap;align-items:center}
#kw-light .lw-intro h3 {font-size:clamp(21px,4vw,30px);margin-top:6px}
#kw-light .lw-count {font-variant-numeric:tabular-nums;font-size:14px}
#kw-light progress {height:10px;max-width:116px;flex:1;min-width:56px;accent-color:#83f0dc}
#kw-light .lw-grid {display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}
#kw-light .lw-grid article {display:flex;flex-direction:column}
#kw-light .lw-grid .row {margin:auto 0 12px}
#kw-light .lw-grid .lw-link {margin-top:6px;padding:6px}
#kw-light .lw-grid h3 {margin:12px 0 0}
#kw-light .lw-emblem {border-radius:10px;background:radial-gradient(ellipse at 50% 40%,#264660,#0c1729);padding:10px}
#kw-light .lw-emblem svg {display:block;width:100%;height:auto}
#kw-light .lw-benches {display:grid;gap:14px}
#kw-light .lw-levels {display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:8px}
#kw-light .lw-levels button {display:flex;flex-direction:column;gap:4px;align-items:center;padding:8px 3px}
#kw-light .lw-levels strong {font-size:18px}
#kw-light .lw-levels button[aria-current] {border:2px solid #ffcd7e}
#kw-light .lw-columns {display:grid;grid-template-columns:1fr 1.15fr;gap:20px}
#kw-light .lw-columns section {min-width:0}
#kw-light .lw-columns li {margin-bottom:6px}
#kw-light .lw-columns ol {padding-left:22px}
#kw-light .lw-columns .lw-link {flex:1;text-align:left;padding:4px}
#kw-light .lw-columns label {display:block;margin:14px 0 8px}
#kw-light .lw-columns select {flex:1;width:100%}
#kw-light .lw-share input {display:block;width:100%;margin-bottom:8px;font-family:monospace}
#kw-light .lw-path {border-bottom:1px solid #324663;margin:12px 0}
#kw-light .lw-toast:not(:empty),#kw-light .lw-warning:not(:empty) {padding:6px 18px;background:#ffcd7e;color:#111d2d;font-weight:650}
#kw-light .lw-win:not(:empty) {padding:14px;margin:16px 0;background:#113e40;border-radius:16px}
#kw-light .lw-notes {display:grid;gap:10px;grid-template-columns:repeat(2,minmax(0,1fr))}
#kw-light .lw-notes p {font-size:14px}
@media(max-width:830px){
  #kw-light .lw-grid {grid-template-columns:1fr 1fr;gap:8px}
  #kw-light .lw-levels {grid-template-columns:repeat(4,minmax(0,1fr))}
  #kw-light .lw-columns {grid-template-columns:1fr}
  #kw-light .lw-emblem svg {max-height:100px}
}
@media(max-width:550px){
  #kw-light {border-radius:14px}
  #kw-light .lw-head {padding:8px;gap:6px}
  #kw-light .lw-body {padding:12px;scrollbar-gutter:auto}
  #kw-light .lw-notes {grid-template-columns:1fr}
  #kw-light .lw-grid article {padding:9px}
  #kw-light .lw-grid p {font-size:14px;line-height:1.35}
  #kw-light .lw-grid h3 {font-size:16px}
  #kw-light .lw-levels {gap:5px}
  #kw-light .lw-grid progress {min-width:35px}
}
@media(max-width:340px){
  #kw-light .lw-grid {grid-template-columns:1fr}
  #kw-light .lw-levels {grid-template-columns:repeat(2,minmax(0,1fr))}
}
@media(max-height:480px){
  #kw-light .lw-head {padding:4px 10px}
  #kw-light .lw-head h2 {font-size:16px}
  #kw-light .lw-body {padding-top:10px}
}
`;
