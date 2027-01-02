export const css = `
#kw-light .sun-lab { container-type:inline-size; font-variant-numeric:tabular-nums; }
#kw-light .sun-lab p { margin:0; }
#kw-light .sun-lab svg { display:block; width:100%; height:auto; }
#kw-light .sun-lab .sun-intro { margin:4px 0 12px; color:#bbcfdf; }
#kw-light .sun-layout {
  display:grid; grid-template-columns:minmax(0,1.13fr) minmax(0,1fr);
  gap:16px; align-items:start;
}
#kw-light .sun-stack { display:grid; gap:9px; grid-template-columns:minmax(0,1fr); }
#kw-light .sun-head { display:flex; gap:5px; flex-wrap:wrap; justify-content:space-between; }
#kw-light .sun-head h3 { margin:0; }
#kw-light .sun-lab strong { color:#83f0dc; }
#kw-light .sun-tools { padding:12px; background:#18243a; border-radius:14px; }
#kw-light .sun-lab .sun-note, #kw-light .sun-lab summary { color:#ffcd7e; }
#kw-light .sun-lab summary { cursor:pointer; padding-block:12px; }
#kw-light .sun-lab details p { margin-bottom:10px; }
#kw-light .sun-row { display:flex; gap:5px; flex-wrap:wrap; }
#kw-light .sun-row button { flex:auto; padding-inline:6px; }
#kw-light .sun-row button[aria-pressed=true] { color:#83f0dc; background:#124350; border-color:#83f0dc; }
#kw-light .sun-art { width:min(100%,448px); margin:auto; }
#kw-light .sun-lab small { color:#bbcfdf; font-size:.94em; }
#kw-light .sun-controls { display:grid; gap:6px; }
#kw-light .sun-control {
  display:grid; align-items:center; grid-template-columns:minmax(0,1fr) 44px 88px 44px;
  gap:4px; padding:5px; border-radius:10px; border:1px solid #465974; background:#111f34;
}
#kw-light .sun-control.tip { border-color:#ffcd7e; background:#483723; }
#kw-light .sun-control button { padding:3px; font-size:20px; }
#kw-light .sun-control strong { text-align:center; font-size:.94em; }
#kw-light .sun-control span { padding-left:3px; }
@container(max-width:680px) {
  #kw-light .sun-layout { grid-template-columns:minmax(0,1fr); gap:12px; }
  #kw-light .sun-tools { padding:8px; }
}
@container(max-width:338px) {
  #kw-light .sun-control { grid-template-columns:44px minmax(0,1fr) 44px; }
  #kw-light .sun-control span { grid-column:1 / -1; text-align:center; }
}
`;
