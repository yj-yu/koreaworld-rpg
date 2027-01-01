import { element as el,select } from '../directory-controls.js';
import { libraryAreas } from '../reading-areas.js';
import { localReader } from './readers.js';
import { clueText,dossier,lastCar } from './parcels.js';
import { place,examine,deductions } from './parcel-logic.js';
import { album } from './album.js';
import { studio } from './studio.js';
import { tour } from './tour.js';

export function mailroom(context) {
  const {panel,journal,en,area,page,action,leave,choose,names,saveFailed} = context;
  const lang = en ? 1 : 0;
  const t = (ko,english)=>en ? english : ko;
  const regions = new Map(libraryAreas.map(row=>[row[0],row[lang]]));
  const heading = t('분실 소포 추리 수첩','Lost parcel mysteries');
  const episode = id=>dossier(journal).find(file=>file.chapter.id===id);
  const local = file=>file.chapter.show?.acts.some(([region])=>region===area);
  const progress = file=>file.solved ? t('해결','Solved') : file.ready ?
    t('단서 수집 완료','All clues found') :
    t('단서 ','Clues ')+file.known.length+' / '+file.tasks.length;
  function runTask(task,back) {
    const options = {...context,leave:back,area:task.region || area};
    switch (task.kind) {
      case 'delivery': return choose(task.region,task.mode,back);
      case 'bind': return studio(options,task.mode);
      case 'theater': return tour({...options,fromMail:true},task.id);
      case 'card': return album({
        ...options,fromMail:true,bind:key=>studio({...options,area:key})
      },task.region,0);
      case 'chapter': return open(task.id);
    }
  }
  function index() {
    const files = dossier(journal);
    const end = files.pop();
    page(heading,null);
    action(panel,t('운송으로 돌아가기','Back to deliveries'),leave);
    el('p',panel,t('지역 사건마다 세 독자의 운송 기록, 첫 엽서 한 장, 완성한 무대에서 단서를 얻습니다. 사건 다섯 개를 풀면 우편차의 마지막 기록이 열립니다.',
      'Each case needs three deliveries, one first postcard and a finished stage. Solve all five cases to uncover the last mail car’s records.'));
    const won = files.filter(file=>file.solved).length;
    const banner = el('div',panel,null,'mail-banner');
    el('strong',banner,t('되찾은 기념품 ','Recovered keepsakes ')+won+' / '+files.length);
    const gauge = el('progress',banner);
    gauge.max = files.length;
    gauge.value = won;
    gauge.setAttribute('aria-label',t('해결한 지역 사건','Solved local cases'));
    for (const file of files) if (file.solved)
      el('span',banner,file.chapter.keepsake[lang]);
    if (end.ready) action(banner,end.chapter.title[lang],()=>open(end.chapter.id),'relay-main');
    files.sort((a,b)=>Number(a.solved)-Number(b.solved) ||
      b.known.length-a.known.length || Number(local(b))-Number(local(a)));
    for (const file of files) {
      const {chapter} = file;
      const row = el('article',panel,null,'mail-case');
      el('small',row,chapter.show.acts.map(([key])=>regions.get(key)).join(' / '));
      el('strong',row,chapter.title[lang]);
      el('div',row,progress(file));
      const label = file.solved ? t('사건 다시 읽기','Reread case') :
        file.draft.replaceAll('.','') ? t('추리 이어하기','Continue case') : t('사건 열기','Open case');
      action(row,label,()=>open(chapter.id)).setAttribute('aria-label',label+' / '+chapter.title[lang]);
    }
  }
  function taskLink(parent,task,back) {
    const location = regions.get(task.region);
    let name;
    if (task.kind==='delivery') name = location+' / '+names[task.mode][lang];
    else if (task.kind==='card') name = location+t(' 첫 엽서 복원',' / Restore first card');
    else if (task.kind==='bind') name = location+t(' 제본하기',' / Bind book');
    else if (task.kind==='theater') name = t('무대 순서 맞추기','Arrange the stage');
    else name = episode(task.id).chapter.title[lang];
    action(parent,name,()=>runTask(task,back));
  }
  function evidencePanel(parent,file) {
    const {chapter,tasks,draft,size} = file;
    const back = ()=>open(chapter.id);
    const list = el('div',parent,null,'mail-clues');
    for (const [i,task] of tasks.entries()) {
      const row = el('article',list);
      const origin = task.options ? t('엽서 소인','Postmark') :
        task.kind==='theater' ? t('무대 감독','Stage manager') :
        task.kind==='chapter' ? episode(task.id).chapter.keepsake[lang] :
        localReader(task.region,task.mode).reader[lang];
      el('small',row,(i+1)+'. '+origin);
      if (task.done) {
        const clue = chapter.clues[i];
        el('div',row,clueText(chapter,clue,en));
        const match = examine(size,draft,clue);
        if (match!==null) el('b',row,match ? t('일치','Matches') : t('모순','Conflict'),
          match ? 'mail-ok' : 'mail-wrong');
        continue;
      }
      if (task.options) {
        el('div',row,t('세 권역 중 한 곳에서 한 권을 제본하고 첫 엽서를 완성하세요.',
          'Bind one book and restore the first postcard in any of these districts.'));
        for (const option of task.options) taskLink(row,option,back);
      } else if (task.kind==='theater' && tasks.slice(0,3).some(item=>!item.done)) {
        el('div',row,t('세 독자의 운송을 마치면 무대에 들어갈 수 있습니다.',
          'Finish the three reader deliveries to enter the stage.'));
      } else taskLink(row,task,back);
    }
  }
  function open(id) {
    const file = episode(id);
    const {chapter,solved} = file;
    page(chapter.title[lang],null);
    action(panel,t('사건 목록','All cases'),index);
    el('p',panel,chapter.start[lang]);
    el('strong',panel,progress(file));
    if (solved) {
      const ending = el('div',panel,null,'mail-banner');
      el('h3',ending,chapter===lastCar ? t('마지막 공연장','The last venue') : chapter.keepsake[lang]);
      el('p',ending,chapter.end[lang]);
      if (chapter!==lastCar && episode('final').ready)
        action(ending,lastCar.title[lang],()=>open('final'),'relay-main');
    } else {
      action(panel,t('도착 기록 작성','Fill in register'),()=>register(id),'relay-main');
    }
    if (solved) {
      for (let i=0;i<file.size;i++) {
        const item = el('article',panel);
        el('strong',item,(i+1)+'. '+chapter.readers[Number(file.draft[i])][lang]);
        el('div',item,chapter.objects[Number(file.draft[i+file.size])][lang]);
      }
    }
    evidencePanel(panel,file);
  }
  function register(id) {
    const undo = [];
    function render(focus) {
      const file = episode(id);
      const {chapter,size,draft,known,ready,solved} = file;
      if (solved) return open(id);
      page(t('도착 기록','Arrival register'),null);
      action(panel,t('사건으로 돌아가기','Back to case'),()=>open(id));
      el('small',panel,chapter.title[lang]+' / '+progress(file));
      el('p',panel,t('앞에서부터 도착한 순서입니다. 발신자와 물건을 한 번씩 쓰세요. 이미 쓴 항목을 선택하면 두 칸이 바뀝니다. 선택할 때마다 저장합니다.',
        'Fill in arrival order. Use each sender and parcel once. Picking an assigned entry swaps the two slots. Every choice saves.'));
      const slots = [];
      const field = slot=>slot<size ? t('발신자','Sender') : t('물건','Parcel');
      const options = slot=>slot<size ? chapter.readers : chapter.objects;
      const address = slot=>(slot%size+1)+'. '+field(slot);
      const message = el('div',panel);
      message.setAttribute('role','status');
      const write = (next,slot,rewind=false)=>{
        if (!next || next===draft) return;
        if (!journal.fileManifest(id,next)) {
          if (slots[slot]) slots[slot].value = draft[slot]==='.' ? '-1' : draft[slot];
          return saveFailed();
        }
        if (rewind) undo.pop();
        else {
          if (undo.length===30) undo.shift();
          undo.push(draft);
        }
        render(slot);
      };
      for (let i=0;i<size;i++) {
        const pair = el('div',panel,null,'mail-pair');
        el('strong',pair,String(i+1));
        for (const slot of [i,size+i]) {
          const values = options(slot).map((pair,index)=>[String(index),pair[lang]]);
          const control = select(pair,[['-1',field(slot)],...values]);
          slots[slot] = control;
          control.setAttribute('aria-label',address(slot));
          control.value = draft[slot]==='.' ? '-1' : draft[slot];
          control.onchange = ()=>write(place(size,draft,slot,Number(control.value)),slot);
        }
      }
      const bar = el('div',panel,null,'ink-tools');
      action(bar,t('한 수 취소','Undo entry'),()=>write(undo.at(-1),null,true)).disabled=!undo.length;
      action(bar,t('추론 확인','Check reasoning'),()=>{
        const {count,forced,conflict} = deductions(size,draft,known);
        message.replaceChildren();
        if (!count) {
          el('p',message,t('함께 성립할 수 없는 칸입니다. ','These entries cannot coexist. ')+
            conflict.map(address).join(', '),'relay-note');
          for (const slot of conflict) slots[slot].classList.add('mail-conflict');
          action(message,t('첫 충돌 칸 비우기','Clear first conflict'),()=>{
            const slot = conflict[0];
            write(place(size,draft,slot,-1),slot);
          });
        } else {
          el('p',message,t('수집한 단서와 현재 기록에 맞는 경우의 수 ','Arrangements matching the clues and your entries ')+count,'relay-note');
          if (forced.length) {
            const {slot,value} = forced[0];
            el('div',message,address(slot)+' / '+options(slot)[value][lang]);
            action(message,t('이 칸 채우기','Use this deduction'),()=>write(place(size,draft,slot,value),slot));
          } else if (!ready) el('p',message,t('사건으로 돌아가 남은 단서를 찾으세요.','Return to the case to find more clues.'));
        }
        message.scrollIntoView({block:'nearest'});
      });
      if (!known.length) el('p',panel,t('모은 단서가 없습니다. 발신자의 운송부터 시작하세요.',
        'No clues yet. Start with a sender’s delivery.'));
      else if (!draft.includes('.') && !ready) el('p',panel,t('단서를 모두 모으면 최종 기록을 확인할 수 있습니다.',
        'Collect all clues to confirm the register.'));
      if (known.length) {
        const summary = el('div',panel,null,'mail-clues');
        for (const rule of known) {
          const state = examine(size,draft,rule);
          const row = el('article',summary);
          el('div',row,clueText(chapter,rule,en));
          if (state!=null) el('b',row,state ? t('일치','Matches') : t('모순','Conflict'),
            state ? 'mail-ok' : 'mail-wrong');
        }
      }
      slots[focus]?.focus();
    }
    render();
  }
  index();
}
