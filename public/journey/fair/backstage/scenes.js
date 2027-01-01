import { setStatus, relationName } from './set.js';
import { partner, moves, attempt } from './blocking.js';
import { witnesses, roles } from './testimony.js';

export function story({el,root,script,t,view,choose}) {
  el('p',root,t('마을 극단의 창작 추리극입니다. 소품을 옮긴 배역을 찾고 결말을 직접 연출하세요.',
    'Direct an original community mystery. Find the character who moved the missing object and choose an ending.'));
  const poster = el('div',root,null,'df-poster');
  el('strong',poster,script.title);
  el('p',poster,script.opening);
  el('p',poster,t('찾을 물건','Missing object') + ' / ' + script.item);
  el('p',root,t('첫 장면을 고르세요. 등장 위치에 따라 관객의 기억과 소품 배치가 달라져요.',
    'Choose an entrance. The viewpoint changes the set clues and what the audience remembers.'));
  const choices = [
    t('객석 왼쪽에서 올라가기','Step up from the front left'),
    t('무대 뒤 오른쪽에서 나오기','Enter from the back right'),
  ];
  const row = el('div',root,null,'df-grid');
  choices.forEach((name,i) => choose(row,'perspective',i,name,view.side===i));
  if (view.side != null) {
    const line = view.side ? t('막 뒤에 있던 배우는 누군가 나무 바닥을 밟는 소리를 들었어요.',
      'Behind the curtain an actor heard footsteps on the boards.') :
      t('첫 줄에 앉은 아이가 빈 자리에서 작은 그림자를 보았어요.',
        'A child in the front row saw a small shadow in the empty space.');
    el('div',root,line,'df-note');
  }
}

export function props({el,root,script,t,view,choose}) {
  const {set,plan,pending} = view;
  el('p',root,t('소품 두 개를 차례로 누르면 자리를 맞바꿉니다. 아래쪽이 객석입니다. 모든 메모에 맞춰 첫 장면을 복원하세요.',
    'Pick two props to trade their places. The audience is below. Restore the set to match every note.'));
  const grid = el('div',root,null,'df-grid');
  grid.style.gridTemplateColumns='repeat('+plan.width+',minmax(0,1fr))';
  for (const [i,id] of set.entries()) {
    const b = choose(grid,'place',i,(i+1)+'. '+script.props[id],pending===i);
    b.style.padding = '8px';
  }
  const front = el('div',root,t('객석 방향','Audience'),'df-note');
  front.style.textAlign='center';
  const {checks} = setStatus(plan,set);
  const list = el('div',root,null,'df-banner');
  el('strong',list,t('무대 메모','Set notes')+'  '+checks.filter(Boolean).length+'/'+checks.length);
  for (const [i,rule] of plan.clues.entries()) {
    const relation = relationName(rule.rel,t);
    const label = [script.props[rule.first],relation,script.props[rule.second]].join(' / ');
    const line = el('div',list,(checks[i]?'✓ ':'× ') + label);
    line.style.marginTop='8px';
    line.style.color=checks[i]?'#bbffe1':'#ffe5cb';
  }
}

function directions(t) {
  return {
    left:t('← 왼쪽','← Left'),right:t('오른쪽 →','Right →'),
    up:t('↑ 뒤로','↑ Back'),down:t('↓ 객석 쪽','↓ Front'),
    hold:t('한 박자 대기','Wait a beat'),undo:t('한 걸음 취소','Undo a step'),
  };
}

function board(ui) {
  const {el,root,t,view,script} = ui;
  const {route,marks,set} = view;
  const grid = el('div',root);
  grid.style.cssText='display:grid;gap:2px;max-width:410px;margin:auto;background:#0b141c;padding:5px;border-radius:8px';
  grid.style.gridTemplateColumns='repeat('+route.width+',minmax(0,1fr))';
  grid.setAttribute('role','group');
  grid.setAttribute('aria-label',t('무대 동선도','Blocking diagram'));
  const partnerNow = partner(route,marks.beat);
  const partnerNext = partner(route,marks.beat+1);
  for (let cell=0;cell<5*route.width;cell++) {
    const square = el('div',grid);
    square.style.cssText='display:grid;place-items:center;border-radius:4px;min-width:0;aspect-ratio:1;font-size:17px;font-weight:bold';
    const prop = route.blocks.indexOf(cell), stop = route.marks.indexOf(cell);
    const flags = [1+Math.floor(cell/route.width),1+cell%route.width];
    let bg='#1c3343', text='';
    if (prop>=0) {
      flags.push(script.props[set[prop]]);
      bg='#4c4b57';
      text='■';
    }
    if (stop>=0) {
      flags.push(t('방문 지점','Stop')+' '+(stop+1));
      bg=stop===marks.index?'#186c62':'#2b495c';
      text=stop<marks.index?'✓':String(stop+1);
    }
    if (cell===marks.at) {
      flags.push(t('내 위치','You'));
      bg='#ffda87';
      text='●';
      square.style.color='#182331';
    }
    if (cell===partnerNow) {
      flags.push(t('상대 배우','Partner'));
      bg='#883e5e';
      text=partnerNext>partnerNow?'▶':'◀';
    }
    if (cell===partnerNext) {
      flags.push(t('다음 위치','Next position'));
      square.style.outline='2px dashed #ff9eb8';
      square.style.outlineOffset='-3px';
    }
    square.textContent=text;
    square.style.backgroundColor=bg;
    square.setAttribute('role','img');
    square.setAttribute('aria-label',flags.join(', '));
  }
}

export function blocking(ui) {
  const {el,root,view,t,script,action} = ui;
  const {route,marks} = view;
  const {index,beat} = marks;
  el('p',root,t('나(●)를 번호 순으로 움직이세요. 소품(■)은 통과할 수 없어요. 상대 배우(▶, ◀)는 매번 점선 칸으로 이동합니다. 마주 보고 자리를 맞바꿀 수도 없어요.',
    'Move your token (●) to each number in order. Props (■) block the way. Your partner (▶ or ◀) moves to the dashed cell every beat. You cannot swap places.'));
  const destination = route.choices[index];
  const next = destination == null ? t('반대편 퇴장문','Opposite exit') : script.props[destination];
  const progress = el('div',root,null,'df-note');
  progress.setAttribute('role','status');
  el('strong',progress,t('박자','Beats')+'  '+beat+'/'+route.limit);
  if (!view.ready) el('span',progress,' / '+(index+1)+'. '+next);
  board(ui);
  const names = directions(t);
  const row = el('div',root,null,'df-row');
  for (const move of moves) {
    const blocked = attempt(route,marks,move).error;
    const b = action(row,'walk',names[move],move);
    b.disabled = !!blocked || beat===route.limit;
    if (b.disabled) b.style.opacity='.5';
  }
  if (beat===route.limit && !view.ready) {
    el('div',root,t('장면이 끝났어요. 몇 걸음 되돌리거나 이 장면을 다시 시작하세요.',
      'Out of beats. Rewind some steps or restart this scene.'),'df-note');
  }
}

export function deduction({el,root,t,view,choose,action,script}) {
  const {notes,role,witness,checked} = view;
  const voices = witnesses(t), cast = roles(t);
  el('p',root,t('물건을 옮긴 배역을 목격했어요. 한 사람만 예전 대본을 기억하고 있습니다. 단서 하나만 다른 배역과 틀린 증언을 모두 고르세요.',
    'Everyone saw the object move. Only one witness remembers the old script. Pick the character who differs in exactly one detail and the mistaken witness.'));
  el('strong',root,t('분실물','Missing')+' / '+script.item);
  const statements = el('div',root,null,'df-list');
  notes.said.forEach((bit,i)=>{
    const {source,field,values} = voices[i];
    choose(statements,'witness',i,source + ' / ' + field + ' / ' + values[bit],i===witness);
  });
  el('h4',root,t('배역별 모습','Character details'));
  const grid = el('div',root,null,'df-grid');
  for (const person of notes.people) {
    const line = person.look.map((bit,i) => voices[i].values[bit]).join(' / ');
    choose(grid,'role',person.role,cast[person.role]+'\n'+line,role===person.role);
  }
  const check = action(root,'check',t('추리 검토','Check deduction'));
  check.disabled = role==null || witness==null || view.ready;
  check.className='df-main';
  if (checked && !checked.correct) {
    const why = checked.mismatch.length===1 ?
      t('배역은 맞았어요. 어떤 증언이 다른가요?', 'Right character. Which statement differs?') :
      t('이 배역과 다른 증언 수', 'Conflicts for this character')+'  '+checked.mismatch.length;
    el('div',root,why,'df-note').setAttribute('role','status');
  }
}

export function ending({el,root,script,t,view,choose}) {
  const summary = el('div',root,null,'df-poster');
  el('strong',summary,script.title+' / '+roles(t)[view.role]);
  el('p',summary,script.motive);
  el('div',root,t('마지막 장면을 연출하세요.','Direct the closing scene.'),'df-note');
  const row = el('div',root,null,'df-grid');
  script.options.forEach((label,i) => choose(row,'ending',i,label,view.decision===i));
  if (view.decision!=null) {
    const closing = el('div',root,null,'df-banner');
    const response = view.side===0 ? t('첫 줄의 아이가 객석을 향해 외칩니다.', 'The child in front calls to the audience.') :
      t('막 뒤의 배우가 마지막 대사를 전합니다.', 'The actor backstage delivers the final line.');
    el('strong',closing,response);
    el('p',closing,script.ends[view.decision]);
  }
}

export function suggest(tip,t,script,view) {
  if (tip.kind==='place') return tip.pair.map(i => script.props[view.set[i]]).join(' ↔ ');
  if (tip.kind==='walk') return directions(t)[tip.move];
  if (tip.kind==='role') return roles(t)[tip.value];
  if (tip.kind==='witness') return witnesses(t)[tip.value].source;
  return t('추리 검토','Check deduction');
}
