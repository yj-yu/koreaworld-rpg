// Scope all styles and interaction to the temporary kitchen, so an aborted
// run cannot leave controls or listeners in the other tents.
const css = `
.fk-shift { line-height:1.48; font-size:15px; color:#f1f6f4; overflow-wrap:anywhere; }
.fk-shift * { box-sizing:border-box; min-width:0; }
.fk-shift h3 { margin:6px 0; line-height:1.25; color:#ffd9a2; font-size:20px; }
.fk-shift p, #district-fair .fk-shift p { margin:5px 0; }
.fk-shift .fk-muted { color:#c1d5da; font-size:14px; }
.fk-shift .fk-fine { color:#a4edcf; }
.fk-shift .fk-warn { color:#ffc596; }
.fk-shift .fk-pair { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:8px; margin:6px 0; }
.fk-shift .fk-row { display:flex; flex-wrap:wrap; align-items:center; gap:6px; margin:5px 0; }
.fk-shift .fk-bar { display:flex; flex-wrap:wrap; align-items:center; gap:8px; margin:8px 0; }
.fk-shift .fk-bar button { flex:1 1 110px; }
.fk-shift .fk-note { background:#182e3d; border:1px solid #476272; border-radius:10px; padding:10px; margin:8px 0; }
.fk-shift .fk-tally { color:#ffdfa7; font-size:15px; font-variant-numeric:tabular-nums; }
.fk-shift .fk-progress { display:flex; gap:6px; margin:9px 0; }
.fk-shift .fk-progress span { flex:1; height:4px; border-radius:4px; }
.fk-shift .fk-plate {
  float:right; width:32px; height:32px; margin:0 0 4px 6px;
  border:3px solid #f3f2e3; border-radius:50%;
  background:
    radial-gradient(circle at 35% 32%, #ffea9f 0 12%, transparent 14%),
    radial-gradient(ellipse at 30% 67%, #66834a 0 17%, transparent 18%),
    radial-gradient(ellipse at 72% 56%, var(--vegetable) 0 23%, transparent 24%),
    var(--sauce);
  box-shadow:inset 0 0 0 2px #142c4244,0 3px 0 #0004;
}
.fk-shift .fk-badge { padding:3px 7px; background:#183a43; border-radius:6px; font-size:14px; }
.fk-shift .fk-chip { padding:3px 7px; border-radius:6px; background:#2a4255; font-size:14px; }
.fk-shift button.fk-action {
  display:block; width:100%; min-height:44px; height:auto; padding:9px;
  font-size:15px; line-height:1.35; font-weight:500; margin:0;
  border-radius:9px; background:#1b3443; border:1px solid #537486;
  color:#eef6f4; white-space:normal; cursor:pointer; touch-action:manipulation;
}
.fk-shift button.fk-card { text-align:left; border-top:3px solid #7294a4; }
.fk-shift button.fk-card strong { font-size:16px; display:block; margin-bottom:4px; }
.fk-shift button.fk-card span { display:block; font-size:14px; }
.fk-shift button.fk-card[aria-pressed=true] { background:#17483e; border-color:#86dfbd; }
.fk-shift button.fk-primary { background:#ffd598; color:#2c2117; border-color:#ffdfb6; font-weight:700; }
.fk-shift .fk-action:hover:not(:disabled) { border-color:#fff3ce; }
.fk-shift .fk-action:focus-visible { outline:3px solid #d7f3ff; outline-offset:2px; }
.fk-shift .fk-action[data-fk-suggest] { box-shadow:inset 0 0 0 2px #ffcf7d; }
.fk-shift .fk-action:disabled { opacity:.62; cursor:default; }
.fk-shift .fk-suggestion { border-left:3px solid #ffcf7d; background:#433520; color:#ffedc2; padding:9px; margin:8px 0; }
.fk-shift .fk-ticket { background:#f5e5c7; color:#302a24; padding:12px; border-radius:8px; margin:9px 0; }
.fk-shift .fk-tape { border-top:1px dashed currentColor; padding-top:6px; margin-top:6px; opacity:.93; }
.fk-shift .fk-timeline, .fk-shift button.fk-card span.fk-timeline { display:flex; height:10px; border-radius:4px; background:#0f1e2c; overflow:hidden; margin:6px 0; }
.fk-shift .fk-timeline i { display:block; height:100%; }
.fk-shift .fk-receipt { display:flex; justify-content:space-between; gap:8px; padding:6px 0; border-top:1px solid #375364; }
.fk-shift .fk-receipt strong { flex:none; }
.fk-shift .fk-load { display:flex; align-items:end; height:54px; gap:3px; border-bottom:2px solid #97aec2; margin:5px 0; }
.fk-shift .fk-load span { display:block; flex:1; border-radius:4px 4px 0 0; }
.fk-shift details { margin:8px 0; }
.fk-shift summary { cursor:pointer; padding:8px 0; min-height:40px; color:#a7e3e9; }
@media (max-width:370px) {
  .fk-shift button.fk-action { padding:8px 6px; }
  .fk-shift .fk-plate { display:none; }
  .fk-shift .fk-pair { gap:6px; }
}
`;

export function el(parent,tag,text='',classes='') {
  const node=document.createElement(tag);
  if (text) node.textContent=text;
  if (classes) node.className=classes;
  parent.appendChild(node);
  return node;
}

export function view(root,stage) {
  const shell=el(root,'section','', 'fk-shift fk-'+stage);
  el(shell,'style',css);
  return shell;
}

export function tally(parent,t,stats) {
  const strip=el(parent,'div','','fk-row');
  for (const [label,actual,target,min=false] of stats) {
    const meets=min ? actual>=target : actual<=target;
    const prefix=meets ? '✓ ' : '';
    el(strip,'span',prefix+label+' '+actual+(min?' ≥ ':' ≤ ')+target,
      'fk-badge '+(meets?'fk-fine':'fk-warn'));
  }
  strip.setAttribute('aria-label',t('현재 조리 조건', 'Current kitchen targets'));
}

export function trace(parent,label,entries) {
  if (!entries.length) return;
  const more=el(parent,'details');
  el(more,'summary',label+' / '+entries.length);
  for (const row of entries) el(more,'p',row,'fk-muted');
}
