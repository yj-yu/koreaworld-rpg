import { fresh, replay, restoreLog, update } from '../color/journal.js';
import { experiment, format } from './model.js';
import { shell, section, node, button, drawing, named, mint } from './ui.js';
import { fieldView, fieldNotes } from './interference.js';
import { slitView, slitNotes } from './slits.js';
import { polarView, polarNotes, dial } from './polarization.js';
import { fixed, percent } from './physics.js';
import { styles } from './styles.js';

const views=[fieldView,slitView,polarView];
const notes=[fieldNotes,slitNotes,polarNotes];
const defaults=[0,72,0];

function setting(t,game,state,index,hint) {
  const {stage}=game;
  const spec=stage.dials[index];
  const caption=t(spec.label);
  const value=format(spec,state[index]);
  function control(sign) {
    const key=index+sign;
    const next=game.move(state,key);
    const b=button('move-'+key,sign==='+'?'+':'−',!next);
    const word=sign==='+'?t(['한 칸 올리기','Increase one step']):t(['한 칸 내리기','Decrease one step']);
    named(b,[caption,word,next?format(spec,next[index]):''].join(' '));
    if(hint===key) b.classList.add('wv-guide');
    return b;
  }
  const label=section('value',node('span','',caption),node('strong','',value));
  if(game.mode===2) {
    const wheel=drawing('dial',80,80);
    dial(wheel,40,40,state[index],32,mint);
    return section('dose',control('-'),section('disc',wheel,label),control('+'));
  }
  return section('dose',control('-'),label,control('+'));
}

function suggest(t,game,state,key) {
  const i=Number(key[0]);
  const next=game.move(state,key);
  const spec=game.stage.dials[i];
  return [t(spec.label),key[1]==='+'?'+':'−',format(spec,state[i]),'→',format(spec,next[i])].join(' ');
}

function announce(t,game,state) {
  const output=game.output(state);
  if(game.mode===0) return 'X '+fixed(output[0])+' Y '+fixed(output[1]);
  if(game.mode===1) {
    const max=Math.max(...output.map((v,i)=>Math.abs(v-game.stage.goal[i])));
    return t(['최대 오차','Peak error'])+' '+percent(max);
  }
  return output.map((v,i)=>(i+1)+' '+percent(v)).join(', ');
}

export function mount({root,level,mode,t,save,restore,finish,notify,tools}) {
  const ui=shell(root,styles);
  const game=experiment(mode,level);
  const {stage}=game;
  let log=restoreLog(game,restore);
  if(!log) {
    notify(t(['기록을 읽지 못해 실험을 새로 시작해요.','Draft unreadable. A new experiment has started.']));
    log=fresh(game);
  }
  const help=node('details','details');
  help.append(node('summary','',t(['실험 원리와 가정','Model and assumptions'])),
    section('stack',...notes[mode].map(pair=>node('div','help',t(pair)))));
  let currentView;
  let closed=false, complete=false, confirming=false, hint=null, probe=defaults[mode];

  function draw(focus) {
    const state=replay(game,log);
    const title=section('line',node('strong','label',t(stage.title)),
      node('b','mint',t(['조작 수','Moves'])+' '+(log.cursor+log.offset)));
    const controls=section('panel',node('b','mint',t(['조절판','Controls'])));
    stage.movable.forEach(i=>controls.append(setting(t,game,state,i,hint)));
    const fixed=stage.dials.flatMap((spec,i)=>stage.movable.includes(i)?[]:[t(spec.label)+' '+format(spec,state[i])]);
    if(fixed.length) controls.append(node('span','help',t(['고정','Fixed'])+' / '+fixed.join(', ')));
    if(mode===1) controls.append(node('span','help',t(['폭은 중심 간격보다 작아야 해요.','Width must be smaller than pitch.'])));
    const actions=section('controls',
      button('undo',t(['되돌리기','Undo']),log.cursor===0),
      button('redo',t(['다시 적용','Redo']),log.cursor===log.steps.length),
      button('hint',t(['한 수 힌트','Hint'])),button('restart',t(['처음부터','Restart'])));
    if (!complete) controls.append(actions);
    else controls.querySelectorAll('button').forEach(b=>{b.disabled=true;});
    if (confirming || hint) {
      const message=confirming?t(['실험을 초기화할까요?','Restart this experiment?']):suggest(t,game,state,hint);
      const apply=confirming?button('reset',t(['초기화','Reset'])):button('apply',t(['한 수 적용','Try this step']));
      controls.append(section('hint',node('span','',message),apply,button('cancel',t(['취소','Cancel']))));
    }
    controls.append(help);
    currentView=views[mode](t,game,state,probe);
    ui.show([title,node('div','help',t(stage.clue)),section('grid',currentView.panel,controls)],focus,'hint');
  }

  function inspect(value) {
    probe=value;
    currentView.update(value);
    ui.status.textContent=currentView.panel.textContent;
  }

  function input(event) {
    if(event.target.dataset.probe) inspect(Number(event.target.value));
  }

  function action(event) {
    const item=event.target.closest('button[data-wave]');
    if (!item || item.disabled || !ui.body.contains(item) || closed) return;
    const key=item.dataset.wave;
    if(key==='largest') return inspect(currentView.worst);
    if(key.startsWith('ray-')) return inspect(Number(key.slice(4)));
    if(complete) return;
    const state=replay(game,log);
    let focus=key;
    let message=item.textContent;
    confirming=false;
    if(key==='restart') {
      hint=null;
      confirming=true;
      focus='cancel';
    } else if(key==='cancel') {
      hint=null;
      focus='hint';
    } else if(key==='hint') {
      hint=game.solve(state)[0];
      message=suggest(t,game,state,hint);
      focus='apply';
    } else if(key==='apply') {
      return ui.find('move-'+hint).click();
    } else {
      hint=null;
      if(key==='reset') {
        log=fresh(game);
        probe=defaults[mode];
      } else {
        const command=key.startsWith('move-')?key.slice(5):key;
        log=update(game,log,command);
      }
      const next=replay(game,log);
      complete=game.won(next);
      save(complete||key==='reset'?null:log);
      message=announce(t,game,next);
    }
    draw(focus);
    ui.status.textContent=message;
    if(complete) finish({moves:log.cursor+log.offset});
  }
  ui.body.addEventListener('click',action);
  ui.body.addEventListener('input',input);
  tools.step=()=>{
    if(!closed && !complete) {
      const key=game.solve(replay(game,log))[0];
      ui.find('move-'+key).click();
    }
  };
  draw();
  return ()=>{
    closed=true;
    ui.body.removeEventListener('click',action);
    ui.body.removeEventListener('input',input);
    delete tools.step;
    ui.wrapper.remove();
  };
}
