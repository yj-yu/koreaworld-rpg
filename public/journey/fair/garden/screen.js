export function add(parent,tag,text='',className='') {
  const node=document.createElement(tag);
  node.className=className;
  node.textContent=text;
  parent.appendChild(node);
  return node;
}

export function layout(parent,key,title,step) {
  parent.replaceChildren();
  const box=add(parent,'section','','fg-garden fg-'+key);
  add(box,'style',styles);
  const heading=add(box,'h3',(step<4 ? (step+1)+'/4   ' : '')+title);
  heading.tabIndex=-1;
  const bar=add(box,'div','','fg-track');
  for (let j=0;j<4;j++) {
    const segment=add(bar,'i');
    segment.style.background=step>j ? '#8fe4b8' : step===j ? '#f7d381' : '#365057';
  }
  return {box,heading};
}

export function controls(ui) {
  const rail=add(ui.box,'div','','fg-row');
  const undo=ui.press(rail,'undo',ui.t('마지막 수 취소','Undo last move'),ui.undo);
  undo.disabled=!ui.steps.length;
  if (ui.hint) {
    ui.press(rail,'hint',ui.t('한 수 힌트','Show one move'),ui.explain);
    if (ui.show) {
      const line=add(ui.box,'p',ui.hint.text,'fg-tip');
      line.setAttribute('role','status');
    }
  }
}

export function grid(box,width) {
  const board=add(box,'div','','fg-grid');
  board.style.gridTemplateColumns='repeat('+width+',minmax(0,1fr))';
  return board;
}

export function cropTitle(ctx,type) {
  const crop=ctx.garden.crops[type];
  return crop.mark+' '+ctx.name(crop.name);
}

export function keyStrip(ctx) {
  const row=add(ctx.box,'div','','fg-row');
  ctx.garden.crops.forEach((crop,i)=>{
    const label=add(row,'span',cropTitle(ctx,i),'fg-chip');
    label.style.color=crop.colour;
  });
}

export function footing(ui,ready,bonus,label) {
  if (!ready) return;
  add(ui.box,'p',bonus
    ? ui.t('이 단계에서 잎을 얻었어요.', 'You earned a leaf here.')
    : ui.t('통과했어요. 잎을 더 모으려면 목표에 맞춰 보세요.', 'Cleared. Meet the target to collect another leaf.'),
    'fg-yes');
  ui.press(ui.box,'next',label,()=>ui.commit(bonus),'fg-primary');
}

const styles=`
.fg-garden { line-height:1.45; font-size:15px; color:#f0f8f3; overflow-wrap:anywhere; }
.fg-garden * { box-sizing:border-box; min-width:0; }
#district-fair .fg-garden p, .fg-garden p { margin:6px 0; }
.fg-garden h3 { color:#c8ecba; font-size:21px; }
.fg-garden .fg-track { display:flex; gap:5px; margin-bottom:8px; }
.fg-garden .fg-track i { flex:1; height:4px; border-radius:4px; }
.fg-garden .fg-tip { background:#453724; border-left:3px solid #ffd483; padding:9px; color:#ffedc6; }
.fg-garden .fg-chip { padding:5px 8px; border-radius:6px; background:#1c3940; }
.fg-garden .fg-info { background:#183431; padding:10px; border-radius:9px; margin:9px 0; }
.fg-garden .fg-grid { display:grid; gap:6px; margin:8px 0; }
.fg-garden .fg-row { display:flex; align-items:stretch; gap:8px; flex-wrap:wrap; margin:8px 0; }
.fg-garden .fg-row button { flex:1 1 108px; }
.fg-garden .fg-yes { color:#9be8ab; }
.fg-garden .fg-target { color:#ffdb9b; font-weight:600; }
.fg-garden .fg-bad { color:#ffb596; }
.fg-garden .fg-caption { color:#bfdbd6; font-size:14px; }
.fg-garden button.fg-action {
  display:block; width:100%; min-height:44px; border-radius:8px; margin:0;
  padding:9px; background:#213b45; color:#eff7f4; border:1px solid #577787;
  font:inherit; white-space:normal; cursor:pointer; touch-action:manipulation;
}
.fg-garden button.fg-action:hover:not(:disabled) { border-color:#f9d88c; }
.fg-garden button.fg-action:focus-visible { outline:3px solid #a1dff3; outline-offset:2px; }
.fg-garden button[data-fg-suggest] { box-shadow:inset 0 0 0 2px #ffe195; }
.fg-garden button.fg-action[aria-pressed=true] { background:#19533f; border-color:#aee594; }
.fg-garden button.fg-primary { background:#bce9a7; color:#172e27; font-weight:700; }
.fg-garden button.fg-action:disabled { cursor:default; opacity:.7; }
.fg-garden .fg-grid button { padding:7px 3px; }
.fg-garden button.fg-plot { background:#41352f; border-color:#8e7663; }
.fg-garden button.fg-plot.fg-growing { background:#254538; border-color:#8fab83; }
.fg-garden button.fg-plot.fg-conflict { background:#54322a; border-color:#ffb890; }
.fg-garden .fg-grid small, .fg-garden .fg-grid strong { display:block; font-size:14px; line-height:1.35; }
.fg-garden .fg-grid strong { font-size:16px; }
.fg-garden .fg-detail { display:block; font-size:14px; margin-top:2px; }
.fg-garden .fg-mark { font-size:20px; line-height:1.3; display:block; }
.fg-garden button.fg-pipe { overflow:hidden; padding:0; border-radius:9px; background:#21373d; }
.fg-garden button.fg-wet { background:#1d4c60; border-color:#79dae6; }
.fg-garden button.fg-leak { border-color:#ffac84; background:#473832; }
.fg-garden .fg-pipe small { margin:3px 0; font-weight:600; }
.fg-garden .fg-pipe b { display:block; position:relative; height:52px; color:#8fa5ae; }
.fg-garden .fg-wet b { color:#7ee6f5; }
.fg-garden .fg-pipe i { position:absolute; background:currentColor; }
.fg-garden .fg-d0 { left:calc(50% - 4px); width:8px; top:0; height:50%; }
.fg-garden .fg-d1 { left:50%; width:50%; top:calc(50% - 4px); height:8px; }
.fg-garden .fg-d2 { left:calc(50% - 4px); width:8px; top:50%; height:50%; }
.fg-garden .fg-d3 { left:0; width:50%; top:calc(50% - 4px); height:8px; }
.fg-garden .fg-pipe em {
  position:absolute; top:50%; left:50%; transform:translate(-50%,-50%);
  text-align:center; border-radius:50%; background:#0e2532; border:2px solid currentColor;
  min-width:26px; line-height:22px; font-size:14px; font-style:normal;
}
.fg-garden .fg-route { padding:9px; font-variant-numeric:tabular-nums; background:#142f38; }
.fg-garden .fg-paper { padding:14px; border-radius:10px; background:#f3e2b9; color:#382d1b; }
.fg-garden .fg-entry { display:flex; align-items:center; gap:12px; justify-content:space-between; border-top:1px solid #9b8360; padding:8px 0; }
.fg-garden .fg-entry strong { flex:none; }
.fg-garden button.fg-box { margin:8px 0; text-align:left; }
`;
