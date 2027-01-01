import { delivery } from './post/ledger.js';
import { postOffice, parcelPage, plan } from './post/index.js';
import { campaign, extras, canSend } from './campaign.js';
import { el, group, action, announce } from './elements.js';
import { names, stylesheet, loadChapter } from './chapters.js';
import { dispatch, dossier, address, records, receipt } from './journal.js';
import { households } from './households.js';

import { goals, goal, ongoing, scores } from './co-op/index.js';

let session;
let postal;
export async function openMoving(options) {
  if (document.getElementById('moving-day')) return;
  const owner = document.activeElement;
  const english = Boolean(options.english);
  const t = pair => pair[Number(english)];
  const book = session ??= campaign(key => localStorage.getItem(key),
    (key,raw) => localStorage.setItem(key,raw));
  const post = postal ??= delivery(key=>localStorage.getItem(key),
    (key,raw)=>localStorage.setItem(key,raw),level=>canSend(book.progress(level)),book.isCurrent);
  const dialog = el('dialog');
  dialog.id = 'moving-day';
  dialog.translate = false;
  dialog.lang = english ? 'en' : 'ko';
  dialog.setAttribute('aria-label',t(['서울 이웃 협동조합', 'Seoul neighbourhood co-op']));
  const sheet = el('div','md-sheet');
  sheet.tabIndex = -1;
  const warning = announce(el('div','md-warning'));
  const breadcrumb = el('strong','md-title');
  let previous;
  let release;
  let generation = 0;
  const back = action('back',t(['뒤로', 'Back']),()=>previous?.());
  const close = action('close',t(['닫기', 'Close']),()=>dialog.close());
  dialog.append(group('md-top',back,breadcrumb,close),warning,sheet);
  for (const type of ['keyup','keydown','pointerdown','touchstart','wheel']) {
    dialog.addEventListener(type,event=>event.stopPropagation());
  }

  function dispose() {
    generation++;
    const cleanup = release;
    release = null;
    cleanup?.();
  }

  dialog.addEventListener('close',()=>{
    dispose();
    dialog.remove();
    if (owner?.isConnected) owner.focus({preventScroll:true});
  },{once:true});

  function notice() {
    const messages = {
      changed:['다른 창에서 기록이 바뀌어 이 창에서만 이어집니다. 새 기록은 새로고침 후 확인하세요.',
        'Another tab saved a change. Progress here is temporary. Reload to see the other save.'],
      format:['읽을 수 없는 기록을 보존했어요. 이번 진행은 임시입니다.',
        'An unknown save has been preserved. This session is temporary.'],
      unavailable:['저장 공간을 사용할 수 없어요. 새로고침하면 이번 진행을 잃습니다.',
        'Storage unavailable. New progress will be lost on reload.']
    };
    const issue = book.problem || post.problem;
    warning.textContent = issue ? t(messages[issue]) : '';
    warning.hidden = !issue;
  }

  function show(label,returnTo,nodes) {
    dispose();
    previous = returnTo;
    back.hidden = !previous;
    breadcrumb.textContent = label;
    notice();
    sheet.replaceChildren(...nodes);
    sheet.scrollTop = 0;
    sheet.focus({preventScroll:true});
    return generation;
  }

  const title = t(['서울 이웃 협동조합', 'Seoul neighbourhood co-op']);
  const ui = {
    book, t, options, post,
    office: filter => show(title,ui.list,postOffice(ui,filter)),
    parcel: (id,filter,notice)=>show(title,()=>ui.office(filter),parcelPage(ui,id,filter,notice)),
    plan: filter=>show(title,()=>ui.office(filter),plan(ui,filter)),
    close: () => dialog.close(),
    list: () => show(title,null,dispatch(ui)),
    club: (tab='goals',key='lift')=>show(title,ui.records,
      tab==='scores' ? scores(ui,key) : tab==='ongoing' ? ongoing(ui) : goals(ui)),
    goal: id=>show(title,()=>ui.club(),goal(ui,id)),
    records: () => show(title,ui.list,records(ui)),
    open: level => show(title,ui.list,dossier(ui,level)),
    visit: level => show(t(households[level].area),()=>ui.open(level),address(ui,level)),
    play
  };

  async function play(level,key,returnTo) {
    const stage = book.stage(level,key);
    if (!stage) return;
    const exit = returnTo ?? (() => extras.includes(key) ? ui.visit(level) : ui.open(level));
    const root = el('div','md-chapter',t(['준비 중', 'Loading']));
    root.dataset.chapter = key;
    const label = t(households[level].area)+' / '+t(names[key]);
    const token = show(label,exit,[root]);
    const active = () => dialog.open && generation === token;
    try {
      const chapter = await loadChapter(key);
      if (!active()) return;
      root.replaceChildren();
      const cleanup = chapter.mount({
        root,level,english,data:stage.data,
        exit:()=>{ if (active()) exit(); },
        save:value=>{
          if (!active()) return;
          if (!stage.save(value)) {
            warning.hidden = false;
            warning.textContent = t(['저장 한도를 초과했습니다.', 'This save is too large.']);
          } else notice();
        },
        finish:result=>{
          if (!active() || !stage.finish(result)) return;
          show(title,exit,receipt(ui,level,key,result));
        }
      });
      if (typeof cleanup === 'function') {
        if (active()) release = cleanup;
        else cleanup();
      }
    } catch (error) {
      if (!active()) return;
      console.warn('Moving Day',key,error);
      root.replaceChildren(el('p','md-copy',t(['이 단계를 열 수 없습니다.', 'Could not open this stage.'])),
        action('retry',t(['다시 불러오기', 'Load again']),()=>play(level,key,returnTo)));
    }
  }

  document.body.append(dialog);
  try {
    dialog.showModal();
    sheet.textContent = t(['조합 수첩 준비 중', 'Opening co-op journal']);
    await stylesheet('main');
    if (dialog.open) ui.list();
  } catch (error) {
    if (dialog.open) dialog.close();
    else dialog.remove();
    throw error;
  }
}
