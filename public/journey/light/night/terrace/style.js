export const css = `
#kw-light .ter { container-type:inline-size; font-variant-numeric:tabular-nums; }
#kw-light .ter svg { display:block; width:100%; height:auto; }
#kw-light .ter p { margin:0; }
#kw-light .ter strong { color:#83f0dc; }
#kw-light .ter h3 { margin:0; color:#ffe3b3; }
#kw-light .ter-head { display:flex; flex-wrap:wrap; gap:6px 12px; justify-content:space-between; }
#kw-light .ter .ter-letter {
  margin:9px 0 13px; padding:8px 12px; border-left:3px solid #ffc074;
  background:linear-gradient(105deg,#413047,#25304a); border-radius:0 9px 9px 0;
}
#kw-light .ter-desk {
  display:grid; gap:18px; grid-template-columns:minmax(0,1.23fr) minmax(0,1fr); align-items:start;
}
#kw-light .ter-stack { display:grid; grid-template-columns:minmax(0,1fr); gap:9px; }
#kw-light .ter-tools { padding:12px; background:#18243a; border-radius:15px; }
#kw-light .ter-note, #kw-light .ter summary { color:#ffcd7e; }
#kw-light .ter summary { cursor:pointer; min-height:44px; padding:8px 0; }
#kw-light .ter details p { margin-bottom:9px; }
#kw-light .ter .ter-muted { color:#bacfe1; font-size:.93em; }
#kw-light .ter-row { display:flex; flex-wrap:wrap; gap:6px; }
#kw-light .ter-row button { flex:auto; padding-inline:6px; }
#kw-light .ter button[aria-pressed=true] { border-color:#83f0dc; color:#83f0dc; background:#124352; }
#kw-light .ter .ter-focus { color:#c0fff1; }
#kw-light .ter-rack, #kw-light .ter-hooks {
  display:grid; grid-template-columns:repeat(var(--count),minmax(0,1fr)); gap:6px;
}
#kw-light .ter-rack button, #kw-light .ter-hooks button { min-width:0; padding:5px 2px; font-size:.93em; }
#kw-light .ter-rack button { display:flex; flex-direction:column; gap:3px; align-items:center; }
#kw-light .ter-rack button span:first-child { width:min(100%,88px); }
#kw-light .ter-hooks button span { display:block; }
#kw-light .ter .ter-cue { color:#ffcf87; }
#kw-light .ter .ter-final {
  padding:12px; border-radius:12px; background:#3a2d3e; color:#ffe4bd;
}
#kw-light .ter .ter-drawing { width:100%; margin:auto; }
@container(max-width:745px) {
  #kw-light .ter-desk { grid-template-columns:minmax(0,1fr); gap:11px; }
  #kw-light .ter-tools { padding:8px; }
  #kw-light .ter .ter-drawing { max-width:520px; }
}
@container(max-width:350px) {
  #kw-light .ter-rack { grid-template-columns:repeat(3,minmax(0,1fr)); }
  #kw-light .ter .ter-row { font-size:.93em; }
}
`;
