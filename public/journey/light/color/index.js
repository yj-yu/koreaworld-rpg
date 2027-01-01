import { bench, fresh, replay, restoreLog, update } from './bench.js';
import { pair, glasses } from './filters.js';
import { report } from './spectra.js';
import { mixerView } from './mixer-view.js';
import { filterView } from './filter-view.js';
import { movement, projectorView } from './projector-view.js';
import { box, button, el, scope } from './ui.js';
import { styles } from './styles.js';

const views = [mixerView,filterView,projectorView];

function guidance(t, game, state, key) {
  const {stage} = game;
  if (game.mode === 0) {
    const lamp = stage.bank[Number(key[0])];
    return [lamp.id, key[1] === '+' ? t(['한 칸 올리기','Raise one step']) :
      t(['한 칸 낮추기','Lower one step']), '→', report(game.output(game.move(state,key)))].join(' ');
  }
  if (game.mode === 1) {
    const slots = [...key].map(d => (Number(d)+1) + ' (' + glasses[state[d]].mark + ')');
    return t(['두 필터 교환','Swap the filters']) + ' ' + slots.join(' ↔ ');
  }
  return movement(t,key)+' '+(Number(key[0])%3 ? t(['한 칸','one step']) : '90°');
}

export function mount({root, mode, level, t, save, restore, finish, notify, tools}) {
  const game = bench(mode,level);
  const { stage } = game;
  const ui = scope(root,styles);
  let log = restoreLog(game,restore);
  if (!log) {
    log = fresh(game);
    notify(t(['진행 기록을 읽을 수 없어 처음부터 시작해요.','Unreadable draft. Starting fresh.']));
  }
  let closed = false;
  let complete = false;
  let chosen = null;
  let hint = null;
  let confirming = false;
  let solo = false;
  const initialTab = mode === 2 ? Math.floor(stage.initial.findIndex((_,i)=>!stage.fixed.includes(i))/3) : 0;
  let active = initialTab;

  function draw(focus) {
    const state = replay(game,log);
    const heading = box('caption',el('strong','title',t(stage.title)),
      el('b','mint',t(['조작 수','Moves'])+' '+(log.cursor+log.offset)));
    const clue = el('div','quiet',t(stage.clue));
    const view = views[mode]({game,state,t,active,chosen,hint,solo});
    const controls = box('controls',
      button('undo',t(['되돌리기','Undo']),'',log.cursor===0),
      button('redo',t(['다시 적용','Redo']),'',log.cursor===log.steps.length),
      button('hint',t(['한 수 힌트','Hint'])),
      button('restart',t(['처음부터','Restart'])));
    let note = null;
    if (confirming) {
      note = box('callout',el('span','',t(['이 실험을 처음부터 다시 할까요?', 'Restart this experiment?'])),
        button('reset',t(['초기화','Reset'])),button('cancel',t(['취소','Cancel'])));
    } else if (hint) {
      note = box('callout',el('span','',guidance(t,game,state,hint)),
        button('apply',t(['한 수 적용','Try this step'])), button('cancel',t(['닫기','Close'])));
    }
    if (complete) view.querySelectorAll('button').forEach(item=>{item.disabled=true;});
    // Keep prompts close to their trigger on small screens.
    ui.draw([heading, clue, view, !complete && controls, note], focus,'hint');
  }

  function applyHint(command) {
    if (!command || closed || complete) return;
    if (mode === 1) {
      if (chosen != null) ui.find('slot-'+chosen).click();
      for (const i of command) ui.find('slot-'+i).click();
    } else {
      if (mode === 2) ui.find('tab-'+Math.floor(Number(command[0])/3)).click();
      ui.find('move-'+command).click();
    }
  }

  function action(event) {
    const item = event.target.closest('button[data-color]');
    if (!item || item.disabled || !ui.body.contains(item) || closed || complete) return;
    const key = item.dataset.color;
    if (key === 'apply') return applyHint(hint);
    let focus = key;
    let command = null;
    let announce = item.getAttribute('aria-label') || item.textContent;
    confirming = false;
    if (key === 'restart') {
      confirming = true;
      hint = null;
      focus = 'cancel';
    } else if (key === 'cancel') {
      hint = null;
      focus = 'hint';
    } else if (key === 'hint') {
      hint = game.solve(replay(game,log))[0];
      if (mode === 2) active = Math.floor(Number(hint[0])/3);
      chosen = null;
      announce = guidance(t,game,replay(game,log),hint);
      focus = 'apply';
    } else if (key === 'reset' || key === 'undo' || key === 'redo') {
      command = key;
    } else if (key.startsWith('tab-')) {
      active = Number(key.slice(4));
    } else if (key === 'solo') {
      solo = !solo;
      announce = solo ? t(['한 색만 보기','Isolate slide']) : t(['전체 보기','Show all']);
    } else if (key.startsWith('slot-')) {
      const index = Number(key.slice(5));
      if (chosen === index) chosen = null;
      else if (chosen == null) chosen = index;
      else command = pair(chosen,index);
    } else if (key.startsWith('move-')) {
      command = key.slice(5);
    }
    if (command) {
      hint = null;
      chosen = null;
      if (command === 'reset') {
        log = fresh(game);
        solo = false;
        active = initialTab;
      } else {
        log = update(game,log,command);
      }
      const state = replay(game,log);
      complete = game.won(state);
      if (complete) solo = false;
      save(complete || command === 'reset' ? null : log);
      const light = game.output(state);
      if (mode === 0) announce += ' ' + report(light);
      if (mode === 1) announce += ' ' + light.map((rgb,i)=>'ABCD'[i]+' '+report(rgb)).join(', ');
      if (mode === 2) announce += ' ' + t(['전체 일치','Full match'])+' '+
        light.filter((n,i)=>n===stage.goal[i]).length+'/49';
    }
    draw(focus);
    ui.live.textContent = announce;
    if (complete) finish({moves:log.offset+log.cursor});
  }

  ui.body.addEventListener('click',action);
  tools.step = () => {
    if (!closed && !complete) applyHint(game.solve(replay(game,log))[0]);
  };
  draw();
  return () => {
    closed = true;
    ui.body.removeEventListener('click',action);
    delete tools.step;
    ui.wrap.remove();
  };
}
