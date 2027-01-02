import {el,button} from './dom.js';
import {labs,paths} from './catalog.js';
import {rooms,stops,indexOf,courseCode,parseCourse,capacity} from './notebook.js';

export function benchName(s,t) {
  return t(labs[s.room].titles[s.mode])+' '+(s.level+1);
}

function emblem(parent,key) {
  const art=el(parent,'div','lw-emblem');
  art.setAttribute('aria-hidden','true');
  const stencil={
    water:'<path d="M5 53Q35 43 65 53T125 53T185 53V105H5Z" fill="#2188bf" opacity=".55"/><path d="M20 6L91 52L131 102M91 52L160 6" stroke="#ffd37a"/><path d="M91 6V102" stroke="#c7eaff" stroke-dasharray="6 6"/>',
    sun:'<circle cx="49" cy="37" r="21" fill="#ffcd7e"/><path d="M28 95H190L116 71H72Z" fill="#284c6a"/><path d="M28 95H190M55 95V59H119V95" stroke="#83f0dc"/><path d="M49 37L116 59L185 95" stroke="#ffcd7e" stroke-dasharray="5 5"/>',
    waves:'<path d="M0 55Q25 -33 51 55T102 55T153 55T204 55" stroke="#ffcd7e"/><path d="M0 55Q25 143 51 55T102 55T153 55T204 55" stroke="#83f0dc"/><path d="M0 55H204" stroke="#afbfff" stroke-dasharray="5 5"/>',
    motion:'<path d="M8 8H197V102H8Z" stroke="#88efdf" stroke-dasharray="9 8"/><path d="M71 18V92M136 18V92" stroke="#66829d"/><g fill="#ffcd7e"><circle cx="39" cy="68" r="15"/><circle cx="103" cy="38" r="15"/><circle cx="167" cy="61" r="15"/></g>',
    mirror:'<path stroke="#ffd180" d="M0 74H52V22H147V74H210"/><path stroke="#97ffeb" stroke-width="8" d="M32 94L72 54M32 42L72 2M127 2L167 42M127 54L167 94"/>',
    shadow:'<path fill="#ffce76" opacity=".75" d="M25 55L179 2V108Z"/><circle fill="#ffebac" cx="25" cy="55" r="10"/><path fill="#132842" d="M75 49L101 21L95 43L168 14V94L91 67L76 77Z"/><path stroke="#7de4d4" d="M179 2V108"/>',
    color:'<g style="mix-blend-mode:screen"><circle fill="#db403b" cx="102" cy="36" r="34"/><circle style="mix-blend-mode:screen" fill="#25bc66" cx="81" cy="72" r="34"/><circle style="mix-blend-mode:screen" fill="#4473e4" cx="123" cy="72" r="34"/></g>',
    camera:'<path stroke="#ffd180" d="M22 20H100L185 93M22 20L185 93"/><path fill="#7fe3ff" fill-opacity=".3" stroke="#7fe3ff" d="M100 5Q70 55 100 105Q130 55 100 5Z"/><path stroke="#f8f4e8" d="M22 55V20L14 30M185 55V93L193 83"/>'
  };
  art.innerHTML='<svg viewBox="0 0 205 110" stroke-width="3" fill="none">'+stencil[key]+'</svg>';
}

function meter(parent,count,total,t) {
  const bar=el(parent,'progress');
  bar.value=count;
  bar.max=total;
  bar.setAttribute('aria-label',t(['마친 실험','Completed experiments']));
  el(parent,'span','lw-count',count+' / '+total);
}

export function hall({root,t,book,go}) {
  const all=book.summary();
  const resume=book.resume();
  const route=book.course();
  const intro=el(root,'div','lw-intro');
  const title=el(intro,'div');
  el(title,'h3','',t(['빛은 어디로 갈까요?','Where will the light go?']));
  el(title,'div','muted',t(['가상 과학관의 실험 모형입니다. 어느 전시에서든 시작하세요.',
    'A virtual science museum with simplified models. Start in any hall.']));
  const count=all.filter(x=>x.best!==null).length;
  meter(el(intro,'div','row'),count,all.length,t);
  const actions=el(root,'div','row lw-actions');
  if(resume) button(actions,t(['이어서 실험','Resume experiment'])+' / '+benchName(resume,t),()=>go('play',resume),'primary');
  else button(actions,t(['첫 실험 시작','Start the first experiment']),()=>go('play',stops[0]),'primary');
  button(actions,t(['관람 코스','Tours'])+(route.length?' ('+route.length+')':''),()=>go('tours'));
  button(actions,t(['나의 관찰 수첩','My observations']),()=>go('notes'));
  button(actions,t(['야간 개장 이야기','Opening night']),()=>go('night'));
  const grid=el(root,'div','lw-grid');
  for(const key of rooms) {
    const lab=labs[key];
    const tile=el(grid,'article','panel');
    emblem(tile,key);
    el(tile,'h3','',t(lab.label));
    el(tile,'p','muted',t(lab.caption));
    const clear=all.filter(s=>s.room===key&&s.best!==null).length;
    meter(el(tile,'div','row'),clear,24,t);
    const enter=button(tile,t(['전시 보기','Visit hall']),()=>go('room',{room:key}));
    enter.setAttribute('aria-label',t(lab.label)+' / '+enter.textContent);
    button(tile,t(lab.maker),()=>go('create',{room:key}),'lw-link');
  }
  el(root,'p','muted',t(['실험을 마치거나 중간에 나가면 이 브라우저의 수첩에 기록해요. 자유 제작실은 따로 보관해요.',
    'Completed and unfinished experiments stay in this browser. Studio projects are kept separately.']));
}

export function directory({root,t,book,go},{room,mode,level,night}) {
  const lab=labs[room];
  const all=book.summary().filter(s=>s.room===room);
  const bar=el(root,'div','row lw-actions');
  button(bar,t(lab.maker),()=>go('create',{room,night}),'primary');
  el(bar,'span','muted',t(['자유롭게 만들거나 아래에서 실험을 골라 보세요.',
    'Create freely or pick a challenge below.']));
  const list=el(root,'div','lw-benches');
  lab.titles.forEach((title,i)=>{
    const tile=el(list,'section','panel');
    el(tile,'h3','',t(title));
    el(tile,'p','muted',t(lab.descriptions[i]));
    const rack=el(tile,'div','lw-levels');
    for(const s of all.filter(s=>s.mode===i)) {
      const b=button(rack,'',()=>go('play',{...s,night}));
      if(mode===i&&level===s.level) b.setAttribute('aria-current','true');
      const label=t(s.started?['이어 하기','Resume']:s.best!==null?['마쳤어요','Done']:['시작하기','Start']);
      el(b,'strong','',String(s.level+1).padStart(2,'0'));
      el(b,'small',s.best!==null?'lw-pass':'',label);
      b.setAttribute('aria-label',benchName(s,t)+' / '+label);
    }
  });
}

export function tours({root,t,book,go,notify}) {
  let list=book.course();
  const summary=book.summary();
  let selected=0;
  const grid=el(root,'div','lw-columns');
  const choices=el(grid,'section');
  el(choices,'h3','',t(['추천 관람 코스','Suggested tours']));
  const plan=el(grid,'section','panel');
  const drawer=el(plan,'div');
  const live=el(plan,'div','lw-pass');
  live.setAttribute('role','status');
  const box=el(plan,'div');
  const label=el(box,'label','',t(['코스로 실험 추가','Add a stop']));
  const line=el(box,'div','row');
  const chooser=el(line,'select');
  label.htmlFor=chooser.id='lw-chooser';
  for(const s of stops) el(chooser,'option','',benchName(s,t)).value=String(indexOf(s));
  chooser.onchange=()=>{selected=Number(chooser.value)};
  button(line,t(['코스에 넣기','Add stop']),()=>{
    if(list.length>=capacity) return notify(t(['열두 곳까지 넣을 수 있어요.','Choose up to twelve stops.']));
    if(list.includes(stops[selected])) return notify(t(['이미 코스에 있어요.','Already on this tour.']));
    apply([...list,stops[selected]]);
  });
  const share=el(plan,'div','lw-share');
  const tag=el(share,'label','',t(['관람권 코드','Tour code']));
  const input=el(share,'input');
  input.id=tag.htmlFor='lw-code';
  input.maxLength=80;
  input.spellcheck=false;
  input.autocomplete='off';
  const actions=el(share,'div','row');
  button(actions,t(['코드 선택','Select code']),()=>{input.focus();input.select()});
  button(actions,t(['붙여 넣은 코스 열기','Load pasted tour']),()=>{
    const next=parseCourse(input.value);
    if(!next.length) return notify(t(['관람권 코드를 확인하세요.','Check the tour code.']));
    apply(next);
  });
  el(share,'p','muted',t(['코스를 바꾸면 기존 관람권이 교체됩니다. 개별 실험 기록은 그대로 남아요.',
    'A new tour replaces your ticket. Individual experiment records stay intact.']));
  function apply(next) {
    list=next;
    book.setCourse(next);
    render();
    live.textContent=t(['관람권을 바꿨어요.','Tour updated.'])+' '+list.length+' / '+capacity;
  }
  for(const path of paths) {
    const card=el(choices,'div','lw-path');
    const b=button(card,t(path.title)+' ('+path.stops.length+')',()=>{
      apply(path.stops.map(id=>stops[id]));
      drawer.scrollIntoView({block:'nearest'});
    });
    b.title=t(path.hook);
    el(card,'p','muted',t(path.hook));
  }
  function render() {
    drawer.replaceChildren();
    input.value=list.length?courseCode(list):'';
    el(drawer,'h3','',t(['나의 관람권','My ticket']));
    if(list.length) {
      const remaining=list.filter(s=>summary[indexOf(s)].best===null);
      const first=remaining[0]??list[0];
      button(drawer,t(remaining.length?['다음 전시로','Next stop']:['처음부터 다시','Replay tour'])+' / '+benchName(first,t),
        ()=>go('play',first),'primary');
      const ol=el(drawer,'ol');
      list.forEach((s,i)=>{
        const li=el(ol,'li');
        const row=el(li,'div','row');
        const name=benchName(s,t);
        const checked=summary[indexOf(s)].best!==null;
        button(row,(checked?'✓ ':'')+name,()=>go('play',s),'lw-link');
        const move=button(row,'↑',()=>{
          const copy=list.slice();
          [copy[i-1],copy[i]]=[copy[i],copy[i-1]];
          apply(copy);
          drawer.querySelectorAll('li')[i-1].querySelector('button').focus();
        });
        move.disabled=i===0;
        move.setAttribute('aria-label',name+' / '+t(['앞 순서로','Move earlier']));
        button(row,'×',()=>apply(list.filter(x=>x!==s)))
          .setAttribute('aria-label',name+' / '+t(['코스에서 빼기','Remove stop']));
      });
    } else el(drawer,'p','muted',t(['추천 코스를 누르거나 아래에서 첫 실험을 추가하세요.',
      'Pick a suggested tour or add your first stop below.']));
  }
  render();
}
