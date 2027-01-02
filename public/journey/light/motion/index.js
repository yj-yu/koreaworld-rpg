import {el,button} from '../dom.js';
import {table,resume,next,update,correct} from './session.js';
import {mini,preview} from './art.js';
import {sample,ticks} from './physics.js';
import {descriptions} from './meta.js';

const names={
  fps:['초당 촬영 장수','Frames per second'],
  rpm:['실제 회전수','Actual rpm'],
  open:['셔터 열기','Open at'],
  close:['셔터 닫기','Close at']
};
const tips=[
  ['왼쪽에서 오른쪽으로 일정하게 움직여요. 공기 저항은 생략했어요. 필름 칸을 누르면 그 칸부터 다시 고릅니다.',
    'The ball travels right at constant horizontal speed. Air drag is ignored. Tap a film slot to replace it and all later frames.'],
  ['시계 방향을 양수로 셉니다. 가장 가까운 살이 이어져 보인다고 가정합니다. 정확히 반 칸 돌면 방향을 구별하지 못합니다.',
    'Clockwise is positive. Assume the nearest spoke is the same one. Exactly half a space gives no unique direction.'],
  ['한 바퀴를 24칸으로 나눕니다. 동그라미는 시작, 네모는 끝입니다. 궤적과 노출 길이를 모두 맞추세요.',
    'A cycle has 24 ticks. A circle starts each trace and a square ends it. Match both the trace and the exposure length.']
];

export function mount({root,level,mode,t,restore,save,finish,tools}) {
  const b=table(mode,level);
  const {model}=b;
  let state=resume(b,restore);
  let frame=0;
  let timer;
  let done=false;
  const panel=el(root,'div','lw-columns');
  el(panel,'style','',`
  #kw-light .film-pool {display:grid;gap:6px;grid-template-columns:repeat(4,minmax(0,1fr));margin:10px 0}
  #kw-light .film-pool button {padding:4px}
  #kw-light .film-pool canvas,#kw-light .film-stage canvas {display:block;width:100%;border-radius:10px}
  #kw-light .film-stage {min-width:0}
  #kw-light .film-stage .row {margin:8px 0}
  #kw-light .film-knobs label {display:block;margin:8px 0}
  #kw-light .film-knobs select {margin-left:10px}
  #kw-light .film-call {margin-top:15px;color:#ffcd7e}
  @media(max-width:350px){#kw-light .film-pool{grid-template-columns:repeat(3,minmax(0,1fr))}}
  `);
  const stage=el(panel,'div','film-stage');
  el(stage,'h3','',t(descriptions[mode]));
  const canvas=el(stage,'canvas');
  canvas.setAttribute('role','img');
  const nav=el(stage,'div','row');
  const player=button(nav,'',()=>{
    if(timer) stop();
    else {
      player.textContent=t(['재생 멈추기','Pause preview']);
      timer=setInterval(advance,300);
    }
  });
  button(nav,t(['한 장 넘기기','Step one frame']),()=>{stop();advance()});
  const counter=el(nav,'span','muted');
  el(stage,'p','muted',t(tips[mode]));
  if(mode!==0) el(stage,'p','muted',t(['천천히 보는 연속 사진입니다. 실제 촬영 속도와 다릅니다.',
    'This preview steps through samples slowly, independently of capture speed.']));
  const right=el(panel,'div','panel');
  const target=el(right,'h3');
  const knobs=el(right,'div','film-knobs');
  const reading=el(right,'p');
  reading.setAttribute('role','status');
  const actions=el(right,'div','row');
  const check=button(actions,t(['필름 확인','Check film']),()=>{
    if(done) return;
    if(!correct(b,state.p)) {
      status.textContent=t([
        ['앞뒤로 건너뛴 장면이 있는지 살펴보세요.','Look for a missing frame or a jump backwards.'],
        ['목표 회전수와 겉보기 회전수를 비교하세요.','Compare the apparent rpm with the target.'],
        ['시작점과 끝점, 노출 길이를 다시 살펴보세요.','Compare the endpoints and the duration.']
      ][mode]);
      return;
    }
    stop();
    done=true;
    render();
    status.textContent=t(['필름을 완성했어요.','Film complete.']);
    finish({moves:state.moves});
  },'primary');
  const undo=button(actions,t(['한 단계 전으로','Undo adjustment']),()=>act({key:'undo'}));
  const reset=button(actions,t(['필름 초기화','Reset film']),()=>act({key:'reset'}));
  const hint=button(actions,t(['한 칸 안내','Suggest a setting']),()=>{
    const move=next(b,state.p);
    if(!move) status.textContent=t(['필름을 확인해 보세요.','Check the film now.']);
    else if(move.key==='pick') status.textContent=t(['사진 고르기','Choose photo'])+' '+(move.value+1);
    else if(move.key==='cut') status.textContent=t(['여기부터 다시 고르세요.','Replace starting at slot'])+' '+(move.value+1);
    else status.textContent=t(names[move.key])+' → '+move.value;
  });
  const status=el(right,'div','film-call');
  status.setAttribute('role','status');
  const controls={};
  const pool=[];
  let tape;
  if(mode===0) {
    target.textContent=t(['사진 상자','Photograph tray']);
    const tray=el(knobs,'div','film-pool');
    model.frames.forEach((f,i)=>{
      const buttonName=t(['원본 사진','Photograph'])+' '+(i+1);
      const pick=button(tray,'',()=>act({key:'pick',value:i}));
      pick.setAttribute('aria-label',buttonName+', x = '+f.x.toFixed(2)+' m, y = '+f.y.toFixed(2)+' m');
      mini(el(pick,'canvas'),model,i);
      el(pick,'span','',String(i+1));
      pool.push(pick);
    });
    el(knobs,'div','muted',t(['필름에 놓은 순서','Order on film']));
    tape=el(knobs,'div','row');
  } else {
    const options=mode===1?{fps:model.rates,rpm:model.motors}:{
      open:Array.from({length:ticks},(_,i)=>i),
      close:Array.from({length:ticks},(_,i)=>i+1)
    };
    target.textContent=mode===1?t(['목표 회전수','Target spin'])+' '+model.goal+' rpm':
      t(['목표 노출 길이','Target duration'])+' '+(model.close-model.open)+' / '+ticks;
    for(const [key,values] of Object.entries(options)) {
      const row=el(knobs,'label','',t(names[key]));
      const select=el(row,'select');
      for(const value of values) el(select,'option','',value).value=String(value);
      select.onchange=()=>act({key,value:Number(select.value)});
      controls[key]=select;
    }
  }

  function stop() {
    clearInterval(timer);
    timer=null;
    player.textContent=t(['느리게 보기','Slow preview']);
  }
  function advance() {
    const length=mode===0?Math.max(1,state.p.frames.length):mode===1?state.p.fps*60:ticks;
    frame=(frame+1)%length;
    draw();
  }
  function draw() {
    preview(canvas,b,state.p,frame,t);
    counter.textContent=mode===2?t(['현재 시각 칸','Current tick'])+' '+frame:
      t(['사진 번호','Frame'])+' '+(frame+1);
  }
  function act(action) {
    if(done) return;
    const nextState=update(b,state,action);
    if(nextState===state) return;
    stop();
    state=nextState;
    frame=mode===0?Math.max(0,state.p.frames.length-1):0;
    status.textContent='';
    save(state.moves?{version:1,level,mode,...state}:null);
    render();
  }
  function render() {
    const {p}=state;
    if(mode===0) {
      tape.replaceChildren();
      pool.forEach((btn,i)=>{btn.disabled=done||p.frames.includes(i)});
      p.frames.forEach((id,i)=>{
        const cut=button(tape,String(id+1),()=>act({key:'cut',value:i}));
        cut.disabled=done;
        cut.setAttribute('aria-label',t(['여기부터 비우기','Clear from slot'])+' '+(i+1));
      });
      player.disabled=p.frames.length<2;
      reading.textContent=p.frames.length+' / '+model.count;
    } else {
      for(const [key,select] of Object.entries(controls)) {
        select.value=String(p[key]);
        select.disabled=done;
        if(mode===2) for(const option of select.options) {
          option.disabled=key==='open'?Number(option.value)>=p.close:Number(option.value)<=p.open;
        }
      }
      if(mode===1) {
        const s=sample(model.spokes,p.rpm,p.fps);
        reading.textContent=t(['바퀴 살 수','Spokes'])+' '+model.spokes+' / '+
          t(['겉보기 회전수','Apparent spin'])+' '+(s.apparent===null?
            t(['방향 불분명','Ambiguous']):Number(s.apparent.toFixed(2))+' rpm');
      } else reading.textContent=t(['현재 노출 길이','Current duration'])+' '+(p.close-p.open)+' / '+ticks;
    }
    reading.className=correct(b,p)?'lw-pass':'';
    canvas.setAttribute('aria-label',t(descriptions[mode])+' '+reading.textContent);
    reset.disabled=done||!state.moves;
    undo.disabled=done||!state.history.length;
    hint.disabled=check.disabled=done;
    draw();
  }
  tools.step=()=>{
    const move=next(b,state.p);
    if(!move) return check.click();
    if(move.key==='pick') return pool[move.value].click();
    if(move.key==='cut') return tape.children[move.value].click();
    const select=controls[move.key];
    select.value=String(move.value);
    select.dispatchEvent(new Event('change'));
  };
  stop();
  render();
  return stop;
}
