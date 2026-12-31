import {makeRound,townName} from './core.js';
import {provinces,load} from './load.js';
import {chooseDistrict} from './selection.js';

let dialog;
export function openPractice({en,current}) {
  if (dialog?.open) return;
  const t = (ko,english) => en ? english : ko;
  const d = dialog = document.createElement('dialog');
  const title = t('우리 고장 퀴즈','Local quiz');
  d.setAttribute('aria-label',title);
  d.style.cssText = 'box-sizing:border-box;width:min(94vw,420px);max-height:86dvh;margin:auto;overflow:auto;overscroll-behavior:contain;background:#102d32;color:#f2fcfa;border:1px solid #44716f;border-radius:18px;padding:16px;font:15px/1.5 system-ui;pointer-events:auto;overflow-wrap:anywhere';
  const head = document.createElement('div');
  head.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:6px';
  const body = document.createElement('section');
  d.append(head,body);
  const el = (tag,text,css,parent=body) => {
    const e = document.createElement(tag);
    e.textContent = text;
    e.style.cssText = css;
    parent.append(e);
    return e;
  };
  const button = (text,fn,parent=body,primary=false) => {
    const b = el('button',text,'box-sizing:border-box;min-height:44px;padding:10px 12px;border:0;border-radius:10px;cursor:pointer;white-space:normal;overflow-wrap:anywhere;font:inherit;text-align:left;'+
      (primary?'background:#a2edc8;color:#102d32;':'background:#21464b;color:#fff;')+
      (parent===head?'':'display:block;margin:7px 0;width:100%'),parent);
    b.type = 'button';
    b.onclick = fn;
    return b;
  };
  el('strong',title,'font-size:19px',head);
  button(t('닫기','Close'),()=>d.close(),head);
  const note = text=>el('p',text,'margin:10px 0;color:#c6e1df;word-break:keep-all');
  let revision = 0, request, placeRequest;
  const valid = n => n===revision && d.open;
  function reset() {
    placeRequest?.abort();
    placeRequest = null;
    body.replaceChildren();
    d.scrollTop = 0;
    return ++revision;
  }
  function home() {
    request?.abort();
    request = null;
    chooseDistrict({en,body,el,button,note,reset,valid,load,start,provinces,current,expedition,back:()=>d.close()});
  }

  async function expedition() {
    request?.abort();
    const controller = request = new AbortController();
    const token = reset();
    const leave = button(t('‹ 돌아가기','‹ Back'),()=>{ if (valid(token)) home(); });
    const status = note(t('탐방 자료를 불러오는 중','Loading field notes'));
    status.setAttribute('role','status');
    try {
      const {openExpedition} = await import('./expedition/notebook.js');
      if (!valid(token) || controller.signal.aborted) return;
      leave.disabled = true;
      openExpedition({button,note,body,el,en,reset,valid,home,current,signal:controller.signal});
    } catch {
      if (valid(token)) status.textContent = t('문제를 불러오지 못했어요.','Could not load questions.');
    }
  }

  function start(rows,cityId,province) {
    const place = cityId ? townName(cityId,en) : en ? province.en : province.ko;
    const options = {cityId,en,limit:cityId?3:5};
    const cards = makeRound(rows,options);
    const menu = () => button(t('‹ 지역 선택','‹ Choose region'),home);
    if (!cards.length) {
      reset();
      menu();
      note(t('아직 문제가 없어요.','No questions available yet.'));
      return;
    }
    // Prepare just three or five cards while reading the final explanation.
    // Drop the supplemental rows after use, and never block a tap on fetch.
    let ready = null, alternate = false;
    function prepare() {
      if (ready || request || alternate) return;
      const controller = request = new AbortController();
      load(province.id,{extra:true,signal:controller.signal}).then(next=>{
        if (controller.signal.aborted || request!==controller) return;
        const deck = makeRound(next,options);
        if (deck.length===options.limit) ready = deck;
      }).catch(()=>{
        // Offline installations can still reshuffle the original pack.
      }).finally(()=>{
        if (request === controller) request = null;
      });
    }
    function replay(token) {
      if (!valid(token)) return;
      alternate = !!ready;
      if (!alternate) prepare();
      const next = ready || makeRound(rows,options);
      ready = null;
      play(next);
    }
    function play(round) {
      let index = 0;
      const missed = [];
      function ask() {
        const token = reset();
        menu();
        const card = round[index];
        note(place+'   '+(index+1)+' / '+round.length);
        const question = el('h2',card.question,'margin:14px 0;font-size:18px');
        question.tabIndex = -1;
        question.focus({preventScroll:true});
        card.options.forEach((value,i)=>button(value,()=>{
          if (!valid(token)) return;
          if (i!==card.answer) missed.push(card);
          explain(card,i);
        }));
      }
      function explain(card,i) {
        const token = reset();
        const good = i===card.answer;
        const heading = el('strong',good?t('정답이에요','Correct'):t('다시 기억해 봐요','Remember this one'),
          'display:block;margin-top:14px;color:'+(good?'#a2edc8':'#ffd399'));
        heading.setAttribute('role','status');
        note(card.question);
        el('strong','✓ '+card.options[card.answer],'display:block;font-size:18px');
        if (!good) note(t('내 답','Your answer')+'  '+card.options[i]);
        note(card.fact);
        const src = card.source==='khs'?t('국가유산청','Korea Heritage Service'):'data.go.kr '+card.source;
        el('small',townName(card.cityId,en)+' / '+src,'display:block;color:#b8d8d5');
        const last = index===round.length-1;
        const next = button(last?t('결과 보기','Results'):t('다음 문제','Next question'),()=>{
          if (!valid(token)) return;
          if (++index===round.length) results();
          else ask();
        },body,true);
        next.focus({preventScroll:true});
        if (last && !globalThis.navigator?.connection?.saveData) prepare();
      }
      async function review(token) {
        if (!valid(token)) return;
        const current = reset();
        const active = ()=>valid(current);
        const back = button(t('‹ 결과 보기','‹ Results'),()=>{ if (active()) results(); });
        back.focus({preventScroll:true});
        const status = note(t('지도 위치를 확인하고 있어요.','Checking map locations.'));
        status.setAttribute('role','status');
        const controller = placeRequest = new AbortController();
        try {
          const {showPlaces} = await import('./places.js');
          if (active()) await showPlaces({
            id:province.id,round,en,signal:controller.signal,active,status,button,
          });
        } catch {
          if (!active()) return;
          status.textContent = t('지도 위치를 불러오지 못했어요.','Could not load map locations.');
          button(t('다시 시도','Retry'),()=>review(current));
        } finally {
          if (placeRequest===controller) placeRequest = null;
        }
      }
      function results() {
        const token = reset();
        const score = round.length-missed.length;
        el('h2',place+'  '+score+' / '+round.length,'margin:14px 0;font-size:21px');
        note(missed.length?t('틀린 문제만 다시 풀 수 있어요.','Try the questions you missed again.')
          :t('모두 맞혔어요!','All correct!'));
        if (missed.length) button(t('오답 다시 풀기','Review missed questions'),()=>{ if (valid(token)) play(missed); },body,true);
        button(t('새 문제로 연습','Another round'),()=>replay(token));
        button(t('이번 퀴즈 장소','Places in this round'),()=>review(token));
        menu();
      }
      ask();
    }
    play(cards);
  }

  for (const event of ['keydown','keyup','pointerdown','pointerup','touchstart','wheel','click'])
    d.addEventListener(event,e=>e.stopPropagation());
  d.addEventListener('close',()=>{
    request?.abort();
    placeRequest?.abort();
    revision++;
    d.remove();
    if (dialog===d) dialog=null;
  },{once:true});
  document.body.append(d);
  d.showModal();
  home();
}
