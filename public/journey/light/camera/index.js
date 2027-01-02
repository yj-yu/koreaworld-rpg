import {el,button} from '../dom.js';
import {bench,turn,loadBench,rewind,measure,guidance,snapshot} from './bench.js';
import {format,names,targetText,readings,lessons} from './words.js';
import {draw} from './illustration.js';

export function mount({root,t,mode,level,save,restore,finish,tools}) {
  const b=bench(mode,level);
  let state=loadBench(b,restore);
  let done=false;
  const wrap=el(root,'div','photo-lab');
  el(wrap,'style','',`
    #kw-light .photo-lab {display:grid;grid-template-columns: minmax(0,1.45fr) minmax(280px,1fr);gap:16px}
    #kw-light .photo-lab canvas {display:block;width:100%;aspect-ratio:2;border-radius:12px;margin:12px 0}
    #kw-light .photo-lab .meter {display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:8px;align-items:center;margin-bottom:14px}
    #kw-light .photo-lab .meter label {grid-column:1/-1;font-weight:700}
    #kw-light .photo-lab select {min-height:44px;text-align:center;background:#0b1424;color:#fff;font:inherit;border:1px solid #65809e;border-radius:8px;width:100%}
    #kw-light .photo-lab .right {color:#86f5de}
    #kw-light .photo-lab .pending {color:#ffcf7e}
    #kw-light .photo-lab .check {padding:4px 0;font-variant-numeric:tabular-nums}
    #kw-light .photo-lab summary {padding:12px 0;cursor:pointer}
    @media(max-width:760px){#kw-light .photo-lab {grid-template-columns:minmax(0,1fr)}}
  `);
  const scene=el(wrap,'div');
  const [goal,...constraints]=targetText(b,t);
  el(scene,'h3','',goal);
  for(const text of constraints) el(scene,'div','muted',text);
  const canvas=el(scene,'canvas');
  canvas.width=1280;
  canvas.height=640;
  canvas.setAttribute('role','img');
  const meters=el(scene,'div','row');
  meters.setAttribute('aria-live','polite');
  const panel=el(wrap,'div','panel');
  const controls=[];
  function act(next) {
    if (done || next===state) return;
    state=next;
    save(state.moves?snapshot(b,state):null);
    hint.textContent='';
    update();
  }
  for(const [key,values] of Object.entries(b.options)) {
    const name=t(names[key]);
    if(values.length===1) {
      el(panel,'p','muted',name+' '+format(key,values[0]));
      continue;
    }
    const meter=el(panel,'div','meter');
    const label=el(meter,'label','',name);
    const shift=by=>act(turn(b,state,key,values[values.indexOf(state.p[key])+by]));
    const minus=button(meter,'−',()=>shift(-1));
    const select=el(meter,'select');
    select.id='light-cam-'+key;
    label.htmlFor=select.id;
    for (const value of values) el(select,'option','',format(key,value)).value=String(value);
    select.onchange=()=>act(turn(b,state,key,Number(select.value)));
    const plus=button(meter,'+',()=>shift(1));
    minus.setAttribute('aria-label',name+' −');
    plus.setAttribute('aria-label',name+' +');
    controls.push({key,values,minus,select,plus});
  }
  const moves=el(panel,'div','muted');
  const feedback=el(panel,'p');
  feedback.setAttribute('role','status');
  const actions=el(panel,'div','row');
  const shoot=button(actions,t(['사진 찍기','Take photo']),()=>{
    if (done) return;
    if (measure(b,state.p).won) {
      done=true;
      hint.textContent='';
      feedback.textContent=t(['사진이 잘 나왔어요!','The photograph is ready!']);
      update();
      finish({moves:state.moves});
    } else {
      feedback.textContent=t(['노란 마름모가 남은 조건을 다시 맞춰 보세요.','Adjust the remaining amber diamonds and try again.']);
    }
  },'primary');
  const undo=button(actions,t(['조절 취소','Undo dial']),()=>act(rewind(state)));
  const reset=button(actions,t(['설정 초기화','Reset dials']),()=>act(loadBench(b,null)));
  function suggestion() {
    const plan=guidance(b,state.p);
    const control=controls.find(c=>state.p[c.key]!==plan[c.key]);
    return control && {control,value:plan[control.key]};
  }
  const help=button(actions,t(['한 칸 안내','Suggest a setting']),()=>{
    const step=suggestion();
    hint.textContent=step?t(names[step.control.key])+' → '+format(step.control.key,step.value):
      t(['이제 사진을 찍어 보세요.','Take the photograph now.']);
  });
  const hint=el(panel,'p','pending');
  hint.setAttribute('role','status');
  const details=el(panel,'details');
  el(details,'summary','',t(['사진기의 원리와 가정','Camera model and assumptions']));
  for(const line of lessons[mode]) el(details,'p','',t(line));
  function update() {
    const r=measure(b,state.p);
    const stats=readings(b,r,t);
    draw(canvas,b,state.p,t);
    canvas.setAttribute('aria-label',goal+' '+stats.map(v=>v[0]).join(', '));
    meters.replaceChildren();
    for(const [text,ok] of stats) el(meters,'span','check '+(ok?'right':'pending'),(ok?'✓ ':'◇ ')+text);
    for(const {key,select,values,minus,plus} of controls) {
      select.value=String(state.p[key]);
      select.disabled=done;
      minus.disabled=done || state.p[key]===values[0];
      plus.disabled=done || state.p[key]===values.at(-1);
    }
    moves.textContent=t(['조절 횟수','Adjustments'])+' '+state.moves;
    if(!done) feedback.textContent=r.won?t(['모든 조건을 맞췄어요. 사진을 찍으세요.','All targets met. Take the photo.']):'';
    undo.disabled=done || !state.past.length;
    reset.disabled=done || !state.moves;
    shoot.disabled=help.disabled=done;
  }
  tools.step=()=>{
    const step=suggestion();
    if(!step) return shoot.click();
    step.control.select.value=String(step.value);
    step.control.select.dispatchEvent(new Event('change',{bubbles:true}));
  };
  update();
}
