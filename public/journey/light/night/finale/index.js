import {el,button} from '../../dom.js';
import {descriptions,after} from './meta.js';
import {script,change,check,plan,resume,rewind,exposures,shots} from './capture.js';
import {panorama,negatives} from './panorama.js';

const labels={
  offset:['촬영 시작','Start time'],
  gap:['한 장 간격','Frame interval'],
  pan:['카메라 이동 속도','Pan speed'],
  shutter:['한 장의 노출 시간','Exposure time'],
  gain:['기록 감도','Film sensitivity']
};
function unit(key,n) {
  if(key==='pan') return n+' px/s';
  if(key==='shutter') return exposures[n]+' s';
  if(key==='gain') return 'ISO '+100*2**n;
  return n/4+' s';
}

export function mount({root,level,t,save,restore,finish,tools}) {
  const scene=script(level);
  let state=resume(scene,restore);
  let complete=false;
  let timer;
  el(root,'style','',`
    #kw-light .lw-flat {width:100%;display:block;border-radius:10px}
    #kw-light .lw-frames {display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:12px 0}
    #kw-light .lw-frames button {padding:4px;min-width:0}
    #kw-light .lw-frames button[aria-pressed=true] {border-color:#ffcd7e}
    #kw-light .lw-frames small {display:block;padding:5px 2px}
    #kw-light .lw-shot {display:flex;justify-content:space-between;align-items:center;gap:6px;margin:8px 0}
    #kw-light .lw-shot select {width:46%;flex:none}
    #kw-light .lw-film summary {cursor:pointer;padding:12px 0}
    #kw-light .lw-film .row {margin:12px 0}
  `);
  el(root,'p','',t(descriptions[level]));
  const columns=el(root,'div','lw-columns lw-film');
  const left=el(columns,'div');
  const screen=el(left,'canvas','lw-flat');
  screen.setAttribute('role','img');
  screen.setAttribute('aria-label',t(['피사체가 지나는 세 지점과 카메라 영역','Three marks on the subject path and the camera field']));
  const row=el(left,'div','row');
  const play=button(row,'',()=>{
    if(timer) stop();
    else {
      let n=0;
      play.textContent=t(['미리보기 멈추기','Stop preview']);
      timer=setInterval(()=>{
        const p=state.dials;
        const moment=(p.offset+p.gap*2*n/48)/4;
        panorama(screen,scene,moment,p);
        n++;
        if(n>48) stop();
      },60);
    }
  });
  el(row,'span','muted',t(['아래 사진을 눌러 한 장씩 살펴보세요.','Select a photograph to inspect one frame.']));
  const frames=el(left,'div','lw-frames');
  let selected=0;
  const controls=shots.map(i=>{
    const btn=button(frames,'',()=>{selected=i;stop();inspect()});
    const canvas=el(btn,'canvas','lw-flat');
    const label=el(btn,'small');
    return {btn,canvas,label};
  });
  const readout=el(left,'div');
  readout.setAttribute('aria-live','polite');
  const right=el(columns,'div','panel');
  el(right,'h3','',t(['세 지점에서 한 장씩 촬영','One photo at each mark']));
  el(right,'p','muted',t(['세 장 모두 눈금 안에 두고 번짐은 0.5픽셀 이하, 밝기 차이는 0단으로 맞추세요.',
    'Frame all three inside the markers with blur at most 0.5 pixels and zero exposure difference.']));
  const inputs={};
  for(const [key,values] of Object.entries(scene.options)) {
    if(values.length===1) {
      el(right,'div','muted',t(labels[key])+' '+unit(key,values[0]));
      continue;
    }
    const label=el(right,'label','lw-shot');
    el(label,'span','',t(labels[key]));
    const input=el(label,'select');
    for(const value of values) el(input,'option','',unit(key,value)).value=String(value);
    input.onchange=()=>set(change(scene,state,key,Number(input.value)));
    inputs[key]=input;
  }
  const actions=el(right,'div','row');
  const take=button(actions,t(['세 장 인화','Print strip']),()=>{
    if(complete) return;
    const bad=check(scene,state.dials).findIndex(s=>!s.ok);
    if(bad>=0) {
      selected=bad;
      stop();
      inspect();
      message.textContent=t(['노란 표시를 먼저 조정해 보세요.','Try correcting the amber marks first.']);
      return;
    }
    complete=true;
    stop();
    update();
    message.textContent=t(after[level]);
    finish({moves:state.moves});
  },'primary');
  const undo=button(actions,t(['한 단계 전으로','Undo adjustment']),()=>set(rewind(state)));
  const reset=button(actions,t(['설정 초기화','Reset dials']),()=>set(resume(scene,null)));
  const hint=button(actions,t(['한 칸 안내','Suggest a setting']),()=>{
    const step=guide();
    message.textContent=step?t(labels[step.key])+' → '+unit(step.key,step.value):
      t(['세 장 모두 인화해 보세요.','Print the three photographs now.']);
  });
  const message=el(right,'p','lw-pass');
  message.setAttribute('role','status');
  const details=el(right,'details');
  el(details,'summary','',t(['촬영 기사 민의 메모','Notes from Min']));
  for(const pair of [
    ['각 사진에서 대상과 지점의 차이가 양수라면 지나친 거예요. 촬영 시각을 당겨 보세요.',
      'A positive mark error means the subject went past the mark. Take the photo earlier.'],
    ['첫 사진은 시작 위치를 잡아요. 두 번째와 세 번째 사진에서 벗어나는 쪽을 보고 이동 속도를 고르세요.',
      'Use the first shot for timing. Watch which way the subject drifts in the next two and adjust pan speed.'],
    ['셔터가 열린 동안 피사체와 카메라의 상대 이동 거리가 번짐입니다. 노출 시간이 절반이면 감도를 두 배로 올려 밝기를 유지해요.',
      'Blur is the span of relative motion during exposure. Halving exposure time and doubling sensitivity maintains brightness.'],
    ['가로 방향의 등가속도 모형입니다. 그림의 크기와 밝기, 번짐은 이해를 돕기 위해 과장했습니다.',
      'Constant horizontal acceleration model. Size, brightness and blur in the illustrations are exaggerated.']
  ]) el(details,'p','muted',t(pair));

  function guide() {
    const best=plan(scene,state.dials);
    const key=Object.keys(best).find(k=>best[k]!==state.dials[k]);
    return key?{key,value:best[key]}:null;
  }
  function set(next) {
    if(complete||next===state) return;
    state=next;
    message.textContent='';
    save(state.moves?{v:1,level,...state}:null);
    stop();
    update();
  }
  function inspect() {
    const shots=check(scene,state.dials);
    controls.forEach(({btn,label},i)=>{
      const s=shots[i];
      btn.setAttribute('aria-pressed',String(selected===i));
      label.textContent=(s.ok?'✓ ':'◇ ')+(i+1)+' / '+s.time+' s';
    });
    const r=shots[selected];
    readout.replaceChildren();
    const entries=[
      [r.lined,t(['지점과의 차이','Mark error']),r.error+' px'],
      [r.centred,t(['중심에서 거리','Off centre']),Math.abs(r.relative)+' / '+scene.zone+' px'],
      [r.sharp,t(['번짐 폭','Blur width']),r.blur.toFixed(3)+' px'],
      [r.lit,t(['밝기 차이','Difference']),r.ev+' EV']
    ];
    for(const [ok,name,value] of entries) {
      const row=el(readout,'div',ok?'lw-pass':'',(ok?'✓ ':'◇ ')+name+' '+value);
      if(!ok) row.style.color='#ffcd7e';
    }
  }
  function stop() {
    clearInterval(timer);
    timer=null;
    play.textContent=t(['이동 미리보기','Preview tracking']);
    const p=state.dials;
    panorama(screen,scene,(p.offset+p.gap*selected)/4,p);
  }
  function update() {
    for(const [key,input] of Object.entries(inputs)) {
      input.value=String(state.dials[key]);
      input.disabled=complete;
    }
    take.disabled=hint.disabled=complete;
    undo.disabled=complete||!state.history.length;
    reset.disabled=complete||!state.moves;
    negatives(controls.map(c=>c.canvas),scene,state.dials);
    inspect();
  }
  tools.step=()=>{
    const step=guide();
    if(!step) return take.click();
    inputs[step.key].value=String(step.value);
    inputs[step.key].dispatchEvent(new Event('change'));
  };
  stop();
  update();
  return ()=>clearInterval(timer);
}
