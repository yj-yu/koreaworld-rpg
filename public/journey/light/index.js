import {shelf,indexOf,nextStop} from './notebook.js';
import {labs} from './catalog.js';
import {hall,directory,tours,benchName} from './panels.js';
import {notes,observation} from './notes.js';
import {el,button,focus} from './dom.js';
import {css} from './style.js';

const headings={
  night:['야간 개장 이야기','Opening night'],
  premiere:['개막 상영','Premiere'],
  scene:['야간 전시 준비','Preparing the show'],
  hall:['빛 작업실','Light workshop'],
  notes:['나의 관찰 수첩','My observations'],
  tours:['관람 코스','Tours']
};

function congratulations(context,place,result) {
  const {root,t,book,go}=context;
  const {best,moves,previous}=result;
  const title=el(root,'h3','',t(previous===null?['관찰 한 장을 모았어요','Observation collected']:
    moves<previous?['더 적은 조작으로 성공했어요','New personal best']:['다시 성공했어요','Solved again']));
  el(root,'p','',observation(place,t));
  el(root,'p','muted',t(['이번 조작','This attempt'])+' '+moves+' / '+t(['최소 조작','Fewest moves'])+' '+best);
  const all=book.summary();
  const route=book.course();
  const touring=route.some(s=>indexOf(s)===indexOf(place));
  const series=all.filter(s=>s.room===place.room && s.mode===place.mode);
  const next=nextStop(touring?route:series,place,all);
  if(!next) el(root,'p','',t(touring?['관람 코스를 마쳤어요!','Tour complete!']:
    ['여덟 장면을 모두 마쳤어요!','All eight scenes complete!']));
  const actions=el(root,'div','row');
  if(next) button(actions,t(['다음 실험','Next experiment'])+' / '+benchName(next,t),()=>go('play',next),'primary');
  button(actions,t(['한 번 더 실험','Try again']),()=>go('play',place));
  button(actions,t(['다른 전시로','Other halls']),()=>go('hall'));
  focus(title);
  root.scrollIntoView({block:'nearest'});
}

export function openLight(en=false) {
  if(document.getElementById('kw-light')) return;
  const t=pair=>pair[en?1:0];
  const dialog=el(document.body,'dialog');
  dialog.id='kw-light';
  dialog.lang=en?'en':'ko';
  dialog.setAttribute('aria-labelledby','lw-heading');
  el(dialog,'style','',css);
  const bar=el(dialog,'div','lw-head');
  const back=button(bar,t(['뒤로','Back']),()=>returnTo());
  const title=el(bar,'h2');
  title.id='lw-heading';
  button(bar,t(['닫기','Close']),()=>dialog.close());
  const warning=el(dialog,'div','lw-warning');
  const toast=el(dialog,'div','lw-toast');
  toast.setAttribute('role','status');
  const body=el(dialog,'div','lw-body');
  let storage;
  try { storage=window.localStorage; } catch {}
  const book=shelf(storage,()=>{
    warning.textContent=t(['기기 저장을 사용할 수 없어 이번 관람 동안만 기록합니다.',
      'Storage unavailable. Changes last for this visit only.']);
  });
  let returnTo;
  let cleanup;
  let generation=0;
  let timer;
  function notify(text) {
    clearTimeout(timer);
    toast.textContent=text;
    timer=setTimeout(()=>{ toast.textContent=''; },3600);
  }
  function leave() {
    generation++;
    clearTimeout(timer);
    toast.textContent='';
    cleanup?.();
    cleanup=null;
  }
  async function go(view,place={}) {
    leave();
    const ticket=generation;
    const active=()=>dialog.open && ticket===generation;
    body.replaceChildren();
    body.scrollTop=0;
    const root=el(body,'div','lw-screen');
    const win=el(body,'section','lw-win');
    const context={root,t,book,go,notify};
    const lab=labs[place.room];
    back.hidden=view==='hall';
    const instrument=view==='play'||view==='create';
    returnTo=()=>{
      if(instrument) return go('room',place);
      if(view==='scene'||view==='premiere'||place.night) return go('night');
      go('hall');
    };
    title.textContent=view==='play'?benchName(place,t):view==='create'?t(lab.maker):
      view==='room'?t(lab.label):t(headings[view]);
    focus(title);
    if(view==='hall') return hall(context);
    if(view==='room') return directory(context,place);
    if(view==='notes') return notes(context);
    if(view==='tours') return tours(context);
    root.textContent=t(['실험 도구를 준비하고 있어요.','Preparing the bench.']);
    try {
      const maker=view==='create';
      const show=view==='scene';
      let night,scene;
      if(show||view==='night'||view==='premiere') {
        night=await import('./night/playbill.js');
        if(!active()) return;
        root.replaceChildren();
        if(view==='night') return night.playbill(context);
        if(view==='premiere') {
          cleanup=night.premiere(context);
          return;
        }
        scene=night.sceneAt(place.id);
        title.textContent=t(scene.title);
      }
      const module=await (show?scene.chapter.load():maker?lab.create():lab.open());
      if(!active()) return;
      root.replaceChildren();
      const act=show?book.show(place.id):null;
      const studio=maker?book.maker(place.room):null;
      let complete=false;
      const local=module.mount({
        root,en,t,level:show?scene.level:place.level,mode:place.mode,tools:{},
        notify:message=>{if(active()) notify(message)},
        restore:show?act.status().draft:maker?studio.restore:book.status(place).draft,
        save:value=>{
          if(!active()||complete) return;
          const ok=show?act.save(value):maker?studio.save(value):book.save(place,value);
          if(!ok) notify(t(['이 기록은 저장할 수 없어요.','This draft could not be saved.']));
        },
        finish:({moves})=>{
          if(maker || !active() || complete) return;
          const result=show?act.finish(moves):book.finish(place,moves);
          if(!result) return;
          complete=true;
          if(show) return night.sceneDone({...context,root:win},place.id,result);
          congratulations({...context,root:win},place,result);
        }
      });
      if(typeof local==='function') cleanup=local;
    } catch(error) {
      if(!active()) return;
      console.error('Light workshop',error);
      root.replaceChildren();
      el(root,'p','',t(['실험 도구를 열 수 없어요. 연결을 확인하고 다시 시도하세요.',
        'The bench could not open. Check the connection and try again.']));
      button(root,t(['도구 다시 열기','Retry bench']),()=>go(view,place));
    }
  }
  // Native modal focus isolates keyboard controls from the world below.
  dialog.addEventListener('keydown',event=>event.stopPropagation());
  dialog.addEventListener('keyup',event=>event.stopPropagation());
  dialog.addEventListener('close',()=>{
    leave();
    dialog.remove();
  },{once:true});
  dialog.showModal();
  go('hall');
  return dialog;
}
