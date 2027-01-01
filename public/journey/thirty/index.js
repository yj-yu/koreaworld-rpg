import {timetable} from './planner.js';
import {book} from './book.js';
import {hub,labels,clocks,put,action} from './hub.js';
import {css} from './style.js';

const load = {
  people:()=>import('./people/index.js'),
  transfer:()=>import('./transfer/index.js'),
  dispatch:()=>import('./dispatch/index.js'),
  platform:()=>import('./platform/index.js'),
  letters:()=>import('./letters/index.js'),
  depot:()=>import('./depot/index.js'),
  timing:()=>import('./timing/index.js'),
  studio:()=>import("./studio/index.js"),
  signs:()=>import("./signs/index.js"),
  cabin:()=>import("./cabin/index.js"),
  repair:()=>import('./repair/index.js')
};

let memory;
export function openThirty(en=false) {
  if (document.getElementById('thirty')) return;
  const t = pair=>pair[en ? 1 : 0];
  const journal = memory ?? book();
  const previous = document.activeElement;
  const dialog = document.createElement('dialog');
  dialog.id = 'thirty';
  dialog.lang = en ? 'en' : 'ko';
  dialog.setAttribute('aria-labelledby','ts-heading');
  put(dialog,'style','',css);
  const bar = put(dialog,'div','bar');
  const back = action(bar,t(['뒤로','Back']),'back',()=>goBack());
  const heading = put(bar,'h2','heading');
  heading.id = 'ts-heading';
  heading.tabIndex = -1;
  action(bar,t(['닫기','Close']),'close',()=>dialog.close());
  const notice = put(dialog,'div','notice');
  notice.setAttribute('role','status');
  const page = put(dialog,'div','page');
  document.body.append(dialog);
  let generation = 0;
  let cleanup;
  let goBack;
  let levelInView;
  let selectedHold = false;
  let closed = false;

  function status() {
    if (journal.check()) return;
    const reason = {
      changed:['다른 탭에서 기록이 바뀌었습니다.','Another tab changed this log.'],
      unknown:['읽을 수 없는 기존 기록을 보존합니다.','An unreadable log has been left intact.'],
      storage:['기기에 저장할 수 없습니다.','Device storage is unavailable.']
    };
    notice.textContent = t(reason[journal.issue])+' '+
      t(['새 진행은 이 페이지에서만 유지됩니다.','New progress lasts for this page only.']);
    memory = journal;
  }

  function retire() {
    generation++;
    const release = cleanup;
    cleanup = null;
    release?.();
  }
  function show(title,backTo,isHub=true) {
    retire();
    page.replaceChildren();
    page.scrollTop = 0;
    heading.textContent = title;
    goBack = backTo;
    back.hidden = !backTo;
    heading.focus({preventScroll:true});
    status();
    return put(page,'div',isHub ? 'hub' : 'activity');
  }

  function view(title,backTo) {
    const root = show(title,backTo);
    return hub({root,t,journal,home,day,play,report,schedule});
  }
  function focus(id) {
    const target = page.querySelector('[data-thirty="'+id+'"]');
    target?.focus({preventScroll:true});
    target?.scrollIntoView({block:'nearest'});
  }
  function home() {
    const last = levelInView;
    levelInView = null;
    view(t(['정류장의 30초','Thirty seconds at the bus stop']),null).index();
    if (last!=null) focus('day-'+last);
  }
  function day(level,hold=journal.story(level)?.hold ?? false,finished=null,id=null) {
    levelInView = level;
    selectedHold = hold;
    view(t(['운행 수첩','Service log']),home).chapter(level,hold,finished);
    if (id) focus(id);
  }
  function report(voices=false,level=levelInView) {
    view(t(['운행 기록','Run records']),level==null ? home : ()=>day(level,selectedHold))
      .compare(voices===true,level);
  }

  function schedule() {
    const root = show(t(['나만의 실습표','My timetable']),home);
    timetable({root,t,journal,play,home,initialLevel:levelInView ?? 0});
  }
  async function play(level,game,hold,scheduled=false) {
    levelInView = level;
    selectedHold = hold;
    const story = game==='people';
    const label = t(labels[game])+' / '+(level+1)+(story ? '' : ' / '+t(clocks[Number(hold)]));
    const exit = scheduled ? schedule : ()=>day(level,hold,null,game);
    const root = show(label,exit,false);
    const turn = generation;
    const current = ()=>turn===generation && dialog.open && root.isConnected;
    const entry = journal.open(level,game,hold);
    put(root,'p','',t(['운행을 준비하고 있습니다.','Preparing this run.']));
    function save(data) {
      if (!current()) return false;
      const ok = entry.save(data);
      status();
      return ok;
    }
    function finish(value) {
      if (!current() || !entry.finish(value)) return false;
      if (scheduled) schedule();
      else day(level,story ? value.hold : hold,game);
      return true;
    }
    try {
      const {mount} = await load[game]();
      if (!current()) return;
      root.replaceChildren();
      const release = mount({
        root,level,en,hold,data:entry.data,save,finish,
        exit:()=>{ if (current()) exit(); }
      });
      if (current()) cleanup = release;
      else release?.();
    } catch (error) {
      if (!current()) return;
      console.error('Thirty seconds',error);
      root.replaceChildren();
      put(root,'p','',t(['운행을 열 수 없습니다.','Could not open this run.']));
      action(root,t(['다시 시도','Retry']),'retry',()=>play(level,game,hold,scheduled));
    }
  }

  function close() {
    if (closed) return;
    closed = true;
    retire();
    window.removeEventListener('storage',status);
    dialog.remove();
    if (previous?.isConnected) previous.focus({preventScroll:true});
    window.__i18n?.releaseDetached?.();
  }
  dialog.addEventListener('close',close,{once:true});
  dialog.addEventListener('keydown',event=>{
    event.stopPropagation();
    if (event.key==='Escape') {
      event.preventDefault();
      if (!event.repeat) dialog.close();
    }
  });
  dialog.addEventListener('keyup',event=>event.stopPropagation());
  window.addEventListener('storage',status);
  try {
    dialog.showModal();
    home();
  } catch (error) {
    close();
    throw error;
  }
}
