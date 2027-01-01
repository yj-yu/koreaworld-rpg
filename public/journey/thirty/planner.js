import {puzzles,levels} from './book.js';
import {titles} from './people/titles.js';
import {editor,maximum,progress,suggested,encode,parseCode} from './itinerary.js';
import {measures} from './review.js';
import {put,action,labels,clocks} from './hub.js';

export function timetable({root,t,journal,play,home,initialLevel=0}) {
  const saved = journal.itinerary();
  const edit = editor(saved);
  let editing = !saved;
  let level = initialLevel;
  let game = puzzles[0];
  let hold = false;
  let pasted = '';
  let proposed = null;
  let showing = false;
  let clear = false;
  const name = k=>t(labels[k]);
  const clock = h=>t(clocks[Number(h)]);
  const title = i=>t(titles[i]);
  const describe = item=>[name(item.game),title(item.level),clock(item.hold)].join(' / ');
  const row = parent=>put(parent,'div','row');
  const panel = parent=>put(parent,'section','panel');
  const banner = put(root,'div','kicker');
  banner.setAttribute('role','status');
  banner.tabIndex = -1;
  const page = put(root,'div');

  function button(parent,key,text,fn,disabled=false,primary=false) {
    const node = action(parent,text,'list-'+key,fn,primary);
    node.disabled = disabled;
    return node;
  }
  function menu(parent,label,entries,current,change) {
    const box = put(parent,'label','filter',label);
    const select = put(box,'select');
    entries.forEach(([key,text])=>{
      const option = put(select,'option','',text);
      option.value = String(key);
      option.selected = key===current;
    });
    select.addEventListener('change',()=>change(select.value));
    return select;
  }
  function jump(key) {
    const target = page.querySelector('[data-thirty="list-'+key+'"]:enabled') || banner;
    target.focus({preventScroll:true});
    target.scrollIntoView({block:'nearest'});
  }
  function refresh(key,message='') {
    banner.textContent = message;
    render();
    jump(key);
  }
  function start() {
    editing = true;
    showing = false;
    clear = false;
    refresh('add');
  }
  function choose(parent) {
    const box = panel(parent);
    put(box,'h3','',t(['실습을 추가하세요','Add exercises']));
    const line = row(box);
    menu(line,t(['저녁 선택','Evening']),levels.map(i=>[i,title(i)]),level,value=>{
      level = Number(value);
      presets();
    });
    menu(line,t(['실습 선택','Choose a lab']),puzzles.map(k=>[k,name(k)]),game,value=>{game=value;});
    menu(line,t(['출발 조건','Departure']),[[false,clock(false)],[true,clock(true)]],hold,value=>{
      hold = value==='true';
    });
    function append(both) {
      const outcome = edit.add({game,level,hold},both);
      const messages = {
        added:['실습표에 추가했습니다.','Added to your timetable.'],
        full:['실습은 최대 12개입니다. 자리를 비워 주세요.','Up to 12 exercises fit. Remove one to make room.'],
        duplicate:['같은 조건의 실습이 이미 있습니다.','That exercise is already on the list.']
      };
      refresh(both?'both':'add',t(messages[outcome]));
    }
    const buttons = row(box);
    button(buttons,'add',t(['하나 추가','Add one']),()=>append(false));
    button(buttons,'both',t(['두 조건 추가','Add both clocks']),()=>append(true));
    const suggestions = put(box,'details');
    put(suggestions,'summary','',t(['추천 실습표에서 시작','Start with a suggested timetable']));
    const list = put(suggestions,'div');
    function presets() {
      list.replaceChildren();
      for (const [i,s] of suggested(level).entries()) {
        const card = panel(list);
        put(card,'h3','',t(s.name));
        put(card,'p','',t(s.note));
        button(card,'preset-'+i,t(['순서 미리 보기','Preview order'])+' / '+s.items.length,()=>{
          proposed = s.items;
          refresh('accept');
        });
      }
    }
    presets();
  }

  function paste(parent) {
    const box = put(parent,'details');
    box.open = !!pasted;
    put(box,'summary','',t(['코드로 실습표 열기','Open a timetable code']));
    put(box,'p','',t(['BUS1으로 시작하는 실습표 코드만 입력하세요. 메모나 이름을 넣지 마세요.',
      'Enter only a timetable code beginning with BUS1. Leave out names and notes.']));
    const label = put(box,'label','filter',t(['실습표 코드','Timetable code']));
    const field = put(label,'input');
    field.type = 'text';
    field.autocomplete = 'off';
    field.spellcheck = false;
    field.maxLength = 90;
    field.value = pasted;
    field.placeholder = 'BUS1-T1A-T1B';
    field.addEventListener('input',()=>{pasted=field.value;});
    button(row(box),'read',t(['코드 확인','Read code']),()=>{
      proposed = parseCode(field.value);
      if (proposed) refresh('accept');
      else {
        banner.textContent = t(['코드 형식이나 중복된 실습을 확인해 주세요.',
          'Check the code format and remove duplicate exercises.']);
        error.textContent = banner.textContent;
        field.setAttribute('aria-invalid','true');
        field.focus();
      }
    });
    const error = put(box,'p','');
  }

  function proposal(parent) {
    const box = panel(parent);
    put(box,'h3','',t(['새 실습표 미리 보기','Preview replacement']));
    const items = put(box,'ol');
    for (const item of proposed) put(items,'li','',describe(item));
    put(box,'p','',t(['이 순서로 편집 목록을 교체할까요? 이미 푼 결과는 유지됩니다.',
      'Replace the working list with this order? Completed results stay intact.']));
    const buttons = row(box);
    button(buttons,'cancel',t(['돌아가기','Go back']),()=>{
      proposed = null;
      refresh('add');
    });
    button(buttons,'accept',t(['이 순서 사용','Use this order']),()=>{
      edit.load(encode(proposed));
      proposed = null;
      pasted = '';
      refresh('save');
    },false,true);
  }

  function reorder(parent,items) {
    for (const [i,item] of items.entries()) {
      const box = panel(parent);
      put(box,'h3','',(i+1)+' / '+describe(item));
      const controls = row(box);
      function move(delta) {
        edit.move(i,delta);
        refresh('remove-'+(i+delta),describe(item)+' / '+(i+1+delta));
      }
      const up = button(controls,'up-'+i,t(['위로','Up']),()=>move(-1),i===0);
      const down = button(controls,'down-'+i,t(['아래로','Down']),()=>move(1),i===items.length-1);
      const remove = button(controls,'remove-'+i,t(['빼기','Remove']),()=>{
        edit.remove(i);
        refresh(items.length===1?'add':'remove-'+Math.min(i,items.length-2),
          t(['목록에서 뺐습니다.','Removed from list.']));
      });
      for (const b of [up,down,remove]) b.setAttribute('aria-label',b.textContent+' / '+describe(item));
    }
  }

  function apply() {
    if (!journal.setItinerary(edit.code)) return;
    editing = false;
    showing = false;
    clear = false;
    refresh('run',t(['실습표를 저장했습니다.','Timetable saved.']));
  }
  function controls(parent) {
    const buttons = row(parent);
    button(buttons,'undo',t(['되돌리기','Undo']),()=>{
      edit.undo(-1);
      clear = false;
      refresh('redo');
    },!edit.previous);
    button(buttons,'redo',t(['다시 적용','Redo']),()=>{
      edit.undo(1);
      clear = false;
      refresh('undo');
    },!edit.next);
    button(buttons,'save',t(['실습표 저장','Save timetable']),apply,!edit.items.length,true);
    if (!edit.items.length && journal.itinerary()) {
      if (!clear) button(buttons,'ask-clear',t(['저장한 목록 삭제','Remove saved list']),()=>{
        clear = true;
        refresh('keep');
      });
      else {
        put(parent,'p','',t(['실습표만 지울까요? 각 실습의 기록은 유지됩니다.',
          'Clear only the timetable? Individual records stay intact.']));
        const line = row(parent);
        button(line,'keep',t(['취소','Cancel']),()=>{clear=false;refresh('ask-clear');});
        button(line,'clear',t(['목록 지우기','Clear list']),()=>{
          journal.setItinerary('');
          home();
        });
      }
    }
  }

  function share(parent) {
    const box = panel(parent);
    put(box,'p','',t(['이 코드에는 실습과 순서만 들어 있습니다. 기록은 다른 기기로 옮겨지지 않습니다.',
      'This code carries the exercises and order only. Your records stay on this device.']));
    const label = put(box,'label','filter',t(['실습표 코드','Timetable code']));
    const field = put(label,'input');
    field.readOnly = true;
    field.value = edit.code;
    button(row(box),'select',t(['코드 선택','Select code']),()=>{
      field.focus();
      field.select();
    });
  }
  function run(parent) {
    const {rows,next,done,complete} = progress(journal,edit.items);
    put(parent,'h3','',t(['끝낸 실습','Exercises complete'])+' '+done+'/'+rows.length);
    if (complete) put(parent,'p','kicker',t(['모든 실습을 마쳤습니다. 원하는 순서로 다시 도전하세요.',
      'All done. You can replay any of these exercises.']));
    const launch = ({level,game,hold})=>play(level,game,hold,true);
    if (next!==-1) button(row(parent),'run',t(['다음 실습','Next exercise'])+' / '+describe(rows[next]),
      ()=>launch(rows[next]),false,true);
    const buttons = row(parent);
    button(buttons,'edit',t(['순서 편집','Edit order']),start);
    const toggle = button(buttons,'share',t(['코드 보기','View code']),()=>{
      showing = !showing;
      refresh('share');
    });
    toggle.setAttribute('aria-expanded',String(showing));
    if (showing) share(parent);
    rows.forEach((item,i)=>{
      const box = panel(parent);
      put(box,'h3','',(i+1)+' / '+describe(item));
      if (item.best) put(box,'p','',t(measures[item.game])+' / '+item.best.seconds+t(['초',' s']));
      button(box,'open-'+i,item.draft ? t(['이어하기','Resume']) :
        item.best ? t(['다시 하기','Replay']) : t(['시작하기','Start']),()=>launch(item));
    });
  }
  function render() {
    page.replaceChildren();
    if (proposed) return proposal(page);
    if (!editing) return run(page);
    put(page,'h3','',t(['나만의 실습표','My timetable'])+' '+edit.items.length+'/'+maximum);
    put(page,'p','',t(['최대 12개를 원하는 순서로 묶으세요. 저장하기 전에 닫으면 편집한 내용은 사라집니다.',
      'Put up to 12 exercises in order. Save before leaving to keep your edits.']));
    choose(page);
    paste(page);
    controls(page);
    reorder(page,edit.items);
  }
  render();
}
