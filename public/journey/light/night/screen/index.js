import { equals, ink, paint, report } from '../../color/spectra.js';
import { replay, update } from '../../color/journal.js';
import { styles } from '../../waves/styles.js';
import { button, choice, gold, mint, named, node, section, shell, tag } from '../../waves/ui.js';
import { names, painting } from './skyline.js';
import { matches, panels, picture } from './installation.js';
import { lamp, nextStep, pack, socket, swapKey, switchBrief, welcome } from './workshop.js';

const nightStyles=`
.wv-room .wv-order {background:#232540;padding:10px 12px;border-radius:12px;display:grid;gap:8px}
.wv-room .wv-wish {color:#ffe6b9;font-size:15px}
.wv-room .wv-led {display:inline-grid;place-items:center;min-width:24px;height:24px;border:1px solid #a4b7cc;border-radius:6px;flex:none;font-weight:800}
.wv-room .wv-beam {display:flex;align-items:center;gap:5px;justify-content:center;font:600 14px ui-monospace,monospace}
.wv-room .wv-compare {display:grid;grid-template-columns:26px 1fr 1fr;gap:5px;align-items:center;text-align:center}
.wv-room .wv-carriage {background:#0b1426;padding:7px;border-radius:12px;display:grid;gap:5px}
.wv-room .wv-rotor {display:grid;grid-template-columns:47px 1fr 47px;text-align:center;align-items:center}
.wv-room .wv-rotor b {font-size:14px}
.wv-room .wv-rotor span {display:block;color:#ffcd7e}
.wv-room .wv-ticket {font-size:13px;color:#d1dfef;display:block;margin-top:4px}
#kw-light .wv-room .wv-carriage button {padding:5px}
#kw-light .wv-room .wv-rotor button {font-size:21px}
@container wavebench (max-width:350px) {
  .wv-room .wv-beam {font-size:12px;gap:3px}
  .wv-room .wv-led {min-width:20px;height:21px}
  .wv-room .wv-compare {grid-template-columns:17px 1fr 1fr;gap:3px}
}
`;

function led(rgb,caption='') {
  const cell=node('span','led',caption);
  cell.style.background=paint(rgb,4);
  cell.style.color=ink(rgb,4);
  return cell;
}

function screen(t,stage,state,lens) {
  const current=picture(stage,state,lens);
  const goal=stage.targets[lens];
  const checks=current.map((rgb,i)=>equals(rgb,goal[i]));
  const selector=section('controls');
  const table=section('well',section('compare',node('span'),tag(t(['현재','Now']),mint),tag(t(['목표','Goal']),gold)));
  const summary=t(['안경 선택','Choose glasses']);
  let n=0;
  for(const angle of stage.views) {
    const done=matches(picture(stage,state,angle),stage.targets[angle]);
    if(done) n++;
    selector.append(choice('view-'+angle,angle*45+'°'+(done?' ✓':''),angle===lens));
  }
  selector.append(choice('clear',t(['맨눈','Clear']),lens===null));
  current.forEach((rgb,i)=>{
    table.append(section('compare',tag(panels[i],checks[i]?mint:gold),
      section('beam',led(rgb),node('span','',report(rgb))),
      section('beam',led(goal[i]),node('span','',report(goal[i])))));
  });
  return section('panel',section('line',node('strong','',summary),
    node('b','mint',t(['안경 일치','Lenses matched'])+' '+n+'/'+stage.views.length)),
    selector,painting(t,stage,current,checks,summary),table,
    node('span','help',lens===null?
      t(['맨눈은 두 램프의 전체 밝기를 보여 줘요. 각 안경에서 보이는 빛을 모두 맞추면 성공이에요.',
        'Clear shows the sum of both bulbs. Match every lens to finish.']):
      t(['모든 안경에서 목표 수치를 맞추세요. 고른 안경으로 각 램프를 보면 아래쪽 숫자만큼 빛이 보여요.',
        'Match the readings for every lens. Each bulb shows its own contribution through this lens.'])),
    node('b','gold',t(stage.clue)));
}

function holder(t,stage,state,i,lens,selected,hint) {
  const tag=lamp(stage,state,i,lens);
  const id=socket(i);
  const item=choice('bulb-'+i,'',selected===i);
  const angle=tag.angle*45+'°';
  item.append(section('beam',node('b','',id),led(tag.rgb,tag.name),node('b','',angle)),
    node('span','ticket',report(tag.seen)));
  named(item,[id,tag.name,angle,t(['원래 빛','Source']),report(tag.rgb),
    t(['보이는 빛','Visible']),report(tag.seen)].join(' '));
  if(hint?.[0]==='s' && hint.includes(String(i))) item.classList.add('wv-guide');
  return item;
}

function carriage(t,stage,state,index,lens,selected,hint) {
  const angle=state[stage.bulbs.length+index]*45;
  const caption=panels[index]+' '+t(names[stage.motifs[index]]);
  const turn=sign=>{
    const key='t'+index+sign;
    const item=named(button('rotate-'+key,sign==='+'?'↶':'↷'),nextStep(t,key));
    if(key===hint) item.classList.add('wv-guide');
    return item;
  };
  const pair=[2*index,2*index+1].map(i=>holder(t,stage,state,i,lens,selected,hint));
  return section('carriage',
    section('rotor',turn('-'),section('value',node('b','',caption),node('span','',angle+'°')),turn('+')),
    section('pair',...pair));
}

function rules(t) {
  const details=node('details','details');
  details.append(node('summary','',t(['램프와 편광 안경','Bulbs and polarized glasses'])));
  const notes=[
    ['진한 테두리 안의 두 램프는 같은 등틀에 꽂혀 있어요. 회전 버튼은 두 램프의 편광 방향을 함께 45°씩 돌려요.',
      'Two bulbs share a panel. A turn changes both polarization directions by 45°.'],
    ['램프를 옮기면 새 등틀의 회전이 적용돼요. 램프에 표시된 각도에는 등틀 회전이 이미 포함돼요.',
      'A bulb takes on its new frame rotation when moved. The angle on each bulb already includes its frame.'],
    ['안경과 평행하면 모두 통과하고 45° 차이면 절반, 직각이면 모두 막혀요. 180° 차이는 같은 방향이에요.',
      'Parallel light passes in full. A 45° gap passes half, and a right angle blocks it. A 180° turn repeats the same axis.'],
    ['각 램프는 표시한 성분마다 2씩 내요. Y는 R+G, C는 G+B, M은 R+B, W는 R+G+B예요.',
      'Each active component contributes 2. Y is R+G, C is G+B, M is R+B and W is R+G+B.'],
    ['서로 독립적인 두 빛은 안경을 지난 뒤 성분별로 더해요. 맨눈의 빛은 0°와 90°에서 보이는 두 빛의 합이에요.',
      'After passing through the lens, the independent lights add component by component. Clear equals the sum of the 0° and 90° views.']
  ];
  details.append(section('stack',...notes.map(pair=>node('div','help',t(pair)))));
  return details;
}

export function mount({root,t,level,restore,save,finish,notify,tools}) {
  const ui=shell(root,styles+nightStyles);
  const restored=welcome(level,restore);
  if(!restored) notify(t(['기록을 읽지 못해 첫 주문으로 시작해요.','Draft unreadable. Opening the first commission.']));
  let {game,log,lens}=restored??switchBrief(level,0);
  let selected=null, hint=null, pending=null, complete=false, closed=false;
  const help=rules(t);

  function draw(focus) {
    const {stage}=game;
    const state=replay(game,log);
    const invitation=section('order',
      section('line',node('b','mint',t(['관객의 주문','Audience request'])),
        node('b','',t(['조작 수','Moves'])+' '+(log.cursor+log.offset))),
      node('span','help',t(stage.prologue)),
      !complete && section('pair',...stage.names.map((name,i)=>choice('brief-'+i,t(name),game.mode===i))),
      node('b','wish',t(complete?stage.order.ending:stage.order.wish)));
    if(pending!=null) {
      const caption=pending===game.mode?t(['현재 주문을 다시 시작할까요?','Restart this commission?']):
        t(['현재 작업을 지우고 새 주문을 받을까요?','Clear this work and take a new commission?']);
      invitation.append(section('hint',node('span','',caption),button('accept',t(['확인','Confirm'])),button('cancel',t(['취소','Cancel']))));
    }
    const controls=section('panel',
      node('b','mint',selected==null?t(['등 회전과 램프 교환','Rotate panels or swap bulbs']):
        socket(selected)+' / '+t(['다른 등의 램프를 고르세요.','Choose a bulb in another panel.'])),
      node('span','help',t(['화살표는 등 전체를 돌려요. 다른 등에서 하나씩 고르면 램프를 교환해요.',
        'Arrows turn the whole panel. Choose one bulb in each of two panels to exchange them.'])),
      ...stage.motifs.map((_,i)=>carriage(t,stage,state,i,lens,selected,hint)));
    if(complete) controls.querySelectorAll('button').forEach(b=>{b.disabled=true;});
    else controls.append(section('controls',
      button('undo',t(['되돌리기','Undo']),log.cursor===0),
      button('redo',t(['다시 적용','Redo']),log.cursor===log.steps.length),
      button('hint',t(['한 수 힌트','Hint'])),button('restart',t(['처음부터','Restart']))));
    if(hint) controls.append(section('hint',node('span','',nextStep(t,hint)),
      button('apply',t(['한 수 적용','Try this step'])),button('cancel',t(['닫기','Close']))));
    controls.append(help);
    ui.show([invitation,section('grid',screen(t,stage,state,lens),controls)],focus,'hint');
  }

  function step(command) {
    if(closed || complete || !command) return;
    if(command[0]==='t') ui.find('rotate-'+command).click();
    else {
      if(selected!=null) ui.find('bulb-'+selected).click();
      ui.find('bulb-'+command[1]).click();
      ui.find('bulb-'+command[2]).click();
    }
  }

  function act(event) {
    const item=event.target.closest('button[data-wave]');
    if(!item || item.disabled || closed || !ui.body.contains(item)) return;
    const key=item.dataset.wave;
    const view=key==='clear' || key.startsWith('view-');
    if(complete && !view) return;
    if(key==='apply') return step(hint);
    if(key==='brief-'+game.mode) return;
    const prior=pending;
    pending=null;
    let command=null, focus=key, message=null;
    if(view) {
      lens=key==='clear'?null:Number(key.slice(-1));
      if(!complete) save(pack(game,log,lens));
    } else if(key==='cancel') {
      hint=null;
      focus=prior!=null?'brief-'+game.mode:'hint';
    } else if(key==='restart' || key.startsWith('brief-')) {
      const id=key==='restart'?game.mode:Number(key.slice(-1));
      selected=hint=null;
      if(log.steps.length || log.offset) {
        pending=id;
        focus='cancel';
      } else {
        ({game,log,lens}=switchBrief(level,id));
        save(pack(game,log,lens));
      }
    } else if(key==='accept' && prior!=null) {
      ({game,log,lens}=switchBrief(level,prior));
      save(pack(game,log,lens));
      focus='brief-'+game.mode;
    } else if(key==='hint') {
      selected=null;
      hint=game.solve(replay(game,log))[0];
      message=nextStep(t,hint);
      focus='apply';
    } else if(key==='undo' || key==='redo') {
      command=key;
    } else if(key.startsWith('rotate-')) {
      command=key.slice(7);
    } else if(key.startsWith('bulb-')) {
      const slot=Number(key.slice(-1));
      if(slot===selected) selected=null;
      else if(selected==null || Math.floor(selected/2)===Math.floor(slot/2)) selected=slot;
      else command=swapKey(selected,slot);
      if(!command) message=item.getAttribute('aria-label');
    }
    if(command) {
      selected=hint=null;
      log=update(game,log,command);
      complete=game.won(replay(game,log));
      save(complete?null:pack(game,log,lens));
    }
    draw(focus);
    if(pending!=null || key==='hint') ui.find(focus)?.scrollIntoView({block:'nearest'});
    const readings=picture(game.stage,replay(game,log),lens);
    ui.status.textContent=message??readings.map((rgb,i)=>panels[i]+' '+report(rgb)).join(', ');
    if(command && complete) finish({moves:log.cursor+log.offset});
  }

  ui.body.addEventListener('click',act);
  tools.step=()=>{
    if(!closed&&!complete) step(game.solve(replay(game,log))[0]);
  };
  draw();
  return ()=>{
    closed=true;
    ui.body.removeEventListener('click',act);
    delete tools.step;
    ui.wrapper.remove();
  };
}
