import {action} from '../hub.js';
import {clock} from '../people/journey.js';
import {experiment,seconds} from './window.js';
import {evidence} from './evidence.js';
import {style} from './style.js';

export function mount({root,level,hold,en,data,save,finish}) {
  const t = pair=>pair[Number(en)];
  const sec = n=>n+t(['초',' s']);
  const game = experiment(level,hold,data,save);
  const {scene,task,checks} = game.sheet;
  let suggestion;
  let confirming = false;
  let active = true;
  const marker = side=>side==='start' ? t(['시작','Start']) : t(['끝','End']);

  function add(parent,tag,cls='',label='') {
    const node = document.createElement(tag);
    if (cls) node.className = 'tw-'+cls;
    if (label) node.textContent = label;
    parent.append(node);
    return node;
  }
  const body = add(root,'section');
  body.className = 'ts-window';
  add(body,'style','',style);
  add(body,'h3','',t(scene.origin)+' / '+t(['걷기 속도','Walking pace'])+' '+task.pace+'%');
  add(body,'p','',t(['0초부터 60초까지 문을 닫는 시각을 바꿔 보세요. 목격 시각을 포함하고 같은 조건이 끊기지 않는 가장 긴 구간을 표시하세요.',
    'Move the door closing time from 0 to 60 seconds. Mark the longest unbroken match containing the witness time.']));
  const rules = add(body,'details');
  add(rules,'summary','',t(['조사 방법과 기록','How to investigate and read results']));
  for (const pair of [
    ['두 시간표에서 서로 다른 목격 기록을 받습니다. 출발을 바꿔도 승객 이야기의 결정은 그대로입니다.',
      'Each timetable supplies a different observation. These experiments leave your story intact.'],
    ['세 사람 모두 표시된 속도로 걷습니다. 100%는 각자의 평소 속도입니다. 시각은 모형의 추정입니다.',
      'All three walk at the shown percentage of their own usual speed. Times are model estimates.'],
    ['숫자를 선택하고 조사하세요. 두 경계는 시각을 선택한 뒤 시작이나 끝 버튼으로 지정합니다.',
      'Choose a second and inspect it. Use Start and End to mark the selected time as a boundary.'],
    ['시작과 끝이 같으면 1초짜리 구간입니다. 떨어져 있는 같은 결과는 하나로 합칠 수 없어요.',
      'Equal endpoints give a one-second window. Separate matches cannot be joined.'],
    ['검사할 때마다 두 경계의 오차를 초로 더합니다. 실험을 초기화하면 이번 오차가 지워집니다.',
      'Every check adds both boundary errors in seconds. Restart to clear this attempt’s error.']
  ]) add(rules,'p','help',t(pair));
  if (game.locked) add(body,'p','banner',t(['기존 초안을 보존합니다. 이번에는 연습만 가능합니다.',
    'The existing draft is protected. This session is practice only.']));
  const controls = add(body,'div','box');
  const live = add(body,'div');
  live.setAttribute('role','status');
  const info = add(body,'div','columns');
  const proof = evidence({game,add,t,sec,button});
  proof.witness(add(info,'div','box'));
  const sample = add(info,'div','box');
  const bottom = add(body,'div');

  function button(parent,id,label,fn,disabled=false,accent=false) {
    const b = action(parent,label,'experiment-'+id,()=>{
      if (!active) return;
      suggestion = null;
      confirming = false;
      fn();
      if (active) render(id);
    },accent);
    b.dataset.timing = id;
    b.disabled = disabled;
    return b;
  }

  function timeline(parent,state,selection) {
    const scale = add(parent,'div','scale');
    for (const n of [0,10,20,30,40,50,60]) add(scale,'span','',sec(n));
    const strip = add(parent,'div','track');
    strip.setAttribute('aria-hidden','true');
    for (const n of seconds) {
      const tick = add(strip,'span','tick');
      if (state.seen.includes(n)) tick.classList.add(checks[n].length ? 'tw-other' : 'tw-match');
      if (selection.start<=n && n<=selection.end) tick.classList.add('tw-marked');
      if (n===state.cursor) tick.classList.add('tw-head');
    }
    const range = add(parent,'input','range');
    range.type = 'range';
    range.min = '0';
    range.max = '60';
    range.step = '1';
    range.value = String(state.cursor);
    range.setAttribute('aria-label',t(['조사할 출발','Departure to inspect']));
    range.setAttribute('aria-valuetext',sec(state.cursor));
    range.addEventListener('input',()=>{
      suggestion = null;
      game.point(range.valueAsNumber);
      range.setAttribute('aria-valuetext',sec(range.valueAsNumber));
      strip.querySelector('.tw-head')?.classList.remove('tw-head');
      strip.children[range.valueAsNumber].classList.add('tw-head');
      refresh();
    });
    add(parent,'p','help',t(['민트색은 일치, 빗금은 불일치, 밑줄은 선택한 구간입니다.',
      'Mint matches, stripes differ, underline shows your window.']));
  }

  function refresh() {
    const {cursor} = game.state;
    const view = controls.querySelector('.tw-dial');
    view.replaceChildren();
    add(view,'strong','',sec(cursor)+' / '+clock(scene,cursor));
    const line = add(view,'div','row');
    button(line,'prev','−1'+t(['초',' s']),()=>game.point(cursor-1),cursor===0);
    button(line,'probe',t(['조사','Inspect'])+' '+sec(cursor),()=>game.probe(cursor),false,true);
    button(line,'next','+1'+t(['초',' s']),()=>game.point(cursor+1),cursor===60);
    sample.replaceChildren();
    proof.sample(sample,cursor);
    if (game.feedback?.exact) return;
    const mark = add(view,'div','row');
    button(mark,'start',marker('start')+' ← '+sec(cursor),()=>game.mark('start',cursor),cursor>task.sample);
    button(mark,'end',marker('end')+' ← '+sec(cursor),()=>game.mark('end',cursor),cursor<task.sample);
    if (!suggestion) controls.querySelector('.tw-tip')?.remove();
  }

  function tip(parent) {
    const box = add(parent,'div','tip');
    const {side,type,second} = suggestion;
    const label = type==='check' ? t(['이제 경계를 검사하세요.','Check the window now.']) :
      marker(side)+' / '+sec(second)+' / '+(type==='probe' ?
        t(['다음 1초를 확인하세요.','Check the adjacent second.']) :
        t(['여기까지가 이어진 구간입니다.','The matching stretch ends here.']));
    add(box,'p','banner',label);
    button(box,'apply',t(['힌트 실행','Use hint']),()=>game.apply(),false,true);
  }

  function tools(state) {
    const row = add(controls,'div','row');
    button(row,'undo',t(['되돌리기','Undo']),()=>game.seek(-1),!state.position);
    button(row,'redo',t(['다시 적용','Redo']),()=>game.seek(1),state.position===state.history.length-1);
    button(row,'hint',t(['힌트','Hint']),()=>{
      suggestion = game.hint() ?? {type:'check'};
    });
    button(row,'check',t(['경계 검사','Check window']),game.verify,state.checked || state.attempts>=9999,true);
    if (suggestion) tip(controls);
    if (state.checked) {
      const {left,right} = game.feedback;
      const describe = n=>n===0 ? t(['정확함','Exact']) :
        n>0 ? t(['더 늘려 보세요','Extend']) : t(['더 줄여 보세요','Shorten']);
      live.textContent = marker('start')+' / '+describe(left)+' / '+marker('end')+' / '+describe(right);
    }
  }

  function render(id) {
    const state = game.state;
    const selected = game.selection;
    controls.replaceChildren();
    live.replaceChildren();
    bottom.replaceChildren();
    add(controls,'h4','',t(['선택 구간','Your window'])+' / '+sec(selected.start)+' ~ '+sec(selected.end));
    add(controls,'p','help',t(['목격 시각','Witness time'])+' '+sec(task.sample)+' / '+
      t(['누적 오차','Total error'])+' '+sec(state.total));
    timeline(controls,state,selected);
    add(controls,'div','dial');
    refresh();
    if (!game.feedback?.exact) tools(state);
    else {
      proof.explain(add(controls,'div','box'));
      if (game.result) button(controls,'finish',t(['구간 기록','Save window']),()=>finish(game.result),false,true);
    }
    if (!confirming) button(bottom,'reset',t(['다시 실험','Restart experiment']),()=>{confirming=true;});
    else {
      add(bottom,'p','',t(['조사 기록과 이번 오차를 지울까요?','Clear your observations and this attempt’s error?']));
      const line = add(bottom,'div','row');
      button(line,'cancel',t(['취소','Cancel']),()=>{});
      button(line,'confirm',t(['지우기','Clear']),game.reset);
    }
    if (id) {
      const focus = id==='hint' ? 'apply' : id==='apply' ? 'hint' : id==='reset' ? 'cancel' : id;
      const target = controls.querySelector('[data-timing="finish"]') ||
        body.querySelector('[data-timing="'+focus+'"]:enabled') || controls.querySelector('input');
      target.focus({preventScroll:true});
      target.scrollIntoView({block:'nearest'});
    }
  }

  render();
  return ()=>{active=false;};
}
