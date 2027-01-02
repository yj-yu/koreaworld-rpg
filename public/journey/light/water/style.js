export const style = `
#kw-light .wa-room {
  container-type:inline-size; line-height:1.44; overflow-wrap:anywhere;
  --wa-soft:#b3c3d9; --wa-gold:#ffcd7e; --wa-mint:#83f0dc;
}
#kw-light .wa-room * { min-width:0; }
#kw-light .wa-room h3, #kw-light .wa-room p { margin:0; }
#kw-light .wa-room button { min-width:44px; min-height:44px; }
#kw-light .wa-room .wa-tools, #kw-light .wa-room .wa-head {
  display:flex; align-items:center; gap:8px; flex-wrap:wrap;
}
#kw-light .wa-room .wa-head {justify-content:space-between;}
#kw-light .wa-room .wa-tools button {padding-inline:10px;}
#kw-light .wa-room .wa-goal {margin:7px 0 12px;}
#kw-light .wa-room .wa-panel, #kw-light .wa-room .wa-body,
#kw-light .wa-room .wa-stack, #kw-light .wa-room .wa-meters {
  display:grid; align-items:start; gap:10px;
}
#kw-light .wa-room .wa-body { margin:12px 0; }
#kw-light .wa-room .wa-panel {
  background:#18243a; border:1px solid #334862; border-radius:16px; padding:13px;
}
#kw-light .wa-room .wa-image {display:block; width:100%; height:auto; border-radius:16px;}
#kw-light .wa-room .wa-alert {color:var(--wa-gold);}
#kw-light .wa-room .wa-passed {color:var(--wa-mint);}
#kw-light .wa-room .wa-note {color:var(--wa-soft);}
#kw-light .wa-room .wa-head, #kw-light .wa-room .wa-meters, #kw-light .wa-room select {
  font-variant-numeric:tabular-nums;
}
#kw-light .wa-room summary {cursor:pointer; min-height:44px; padding:10px 0;}
#kw-light .wa-room details p {padding:0 0 10px;}
#kw-light .wa-room .wa-line {
  display:grid; grid-template-columns:44px minmax(0,1fr) 44px; gap:7px;
}
#kw-light .wa-room .wa-line button {padding:0; font-size:22px;}
#kw-light .wa-room .wa-line select {width:100%; padding-inline:6px; text-align:center;}
#kw-light .wa-room .wa-locked {display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;}
#kw-light .wa-room .wa-hint {border-color:var(--wa-gold); box-shadow:inset 0 0 0 1px var(--wa-gold);}
#kw-light .wa-room .wa-cell {display:grid;gap:5px;}
#kw-light .wa-room .wa-meter {display:flex;justify-content:space-between;gap:6px;flex-wrap:wrap;}
#kw-light .wa-room .wa-meter span { color:var(--wa-soft); }
#kw-light .wa-room .wa-meters {gap:5px; border-top:1px solid #3f5777; padding-top:10px; font-size:14px;}
#kw-light .wa-room .wa-meters strong {font-weight:620;}
#kw-light .wa-room [aria-pressed=true] {border-color:var(--wa-mint); color:var(--wa-mint);}
#kw-light .wa-room input {width:100%;}
@container (min-width:680px) {
  #kw-light .wa-room .wa-body { grid-template-columns:minmax(0,1.65fr) minmax(288px,1fr); gap:16px; }
}
@media (prefers-reduced-motion: no-preference) {
  #kw-light .wa-room .lm-pulse { animation:wa-pulse 2s linear infinite; }
  @keyframes wa-pulse { to { stroke-dashoffset:-62; } }
}
`;
