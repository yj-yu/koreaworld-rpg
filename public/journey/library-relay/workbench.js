import { element as el, select } from '../directory-controls.js';
import { count, packRun } from './run.js';
import { rehearse } from './rehearsal.js';
import { itinerary } from './sketch.js';

export function workshop({ route, start, guided, letters, panel, en, label, metres, action, page, leave, apply }) {
  const lang = en ? 1 : 0;
  const draft = rehearse(route,start,guided && packRun(route,guided));
  const name = i => (i+1) + '. ' + label(route.stops[i]);
  const books = mask => letters.flatMap((row,i)=>mask & (1<<i) ? [row.title[lang]] : []).join(', ');
  const visits = n => en ? n + ' handoffs' : '인계 ' + n + '회';
  let saved = null;
  function checkpoint() {
    const packed = draft.plan();
    if (!packed) return;
    saved = { packed, ...draft.summary() };
    draw();
  }
  function compare(state) {
    const box = el('div',panel,null,'relay-note');
    el('strong',box,en ? 'Pinned alternative' : '비교할 경로');
    el('div',box,metres(saved.state.metres) + ' / ' + visits(saved.state.log.length));
    const delta = state.metres - saved.state.metres;
    const diff = state.log.length - saved.state.log.length;
    if (draft.plan()) {
      const sign = n=>n>0 ? '+' : n<0 ? '−' : '';
      el('small',box,(en ? 'Current difference ' : '현재 경로 차이 ') +
        sign(Math.round(delta)) + metres(Math.abs(delta)) + ' / ' +
        (en ? 'Handoffs ' : '인계 ') + sign(diff) + Math.abs(diff));
    }
    action(box,en ? 'Restore alternative' : '비교 경로 불러오기',()=>{
      draft.restore(saved.packed);
      draw();
    });
  }
  function steps() {
    const past = draft.timeline();
    if (!past.length) return;
    const log = el('details',panel);
    el('summary',log,en ? 'Review and revise handoffs' : '인계별 거리 확인과 수정');
    el('small',log,en ? 'Extra distance compares the best finish before and after that choice.' :
      '추가 거리는 해당 선택 전후에 가능한 최단 완주 거리의 차이입니다.');
    for (const [i,row] of past.entries()) {
      const card = el('article',log);
      el('strong',card,name(row.at));
      el('small',card,metres(row.metres) + (en ? ' / Extra ' : ' / 추가 ') + metres(row.extra));
      if (row.drop) el('div',card,(en ? 'Deliver ' : '전달 ') + books(row.drop));
      if (row.take) el('div',card,(en ? 'Collect ' : '수거 ') + books(row.take));
      action(card,en ? 'Revise from here' : '여기부터 다시',()=>{
        draft.rewind(i);
        draw();
      });
    }
  }
  function picker() {
    const choices = draft.options();
    const pick = select(panel,choices.map(c=>[String(c.at),name(c.at) + ' / ' + metres(c.distance)]));
    pick.setAttribute('aria-label',en ? 'Next library' : '다음 도서관');
    const order = el('div',panel,null,'relay-stop');
    function choose() {
      order.replaceChildren();
      const stop = choices.find(row=>row.at === Number(pick.value));
      let selected = stop.legs[0].take;
      if (stop.arrivals) el('div',order,(en ? 'Deliver ' : '전달 ') + books(stop.arrivals));
      const inputs = [];
      for (const { index,to } of route.orders) {
        const bit = 1 << index;
        if (!(stop.waiting & bit)) continue;
        const line = el('label',order);
        const check = el('input',line);
        check.type = 'checkbox';
        check.checked = !!(selected & bit);
        const title = el('span',line,letters[index].title[lang]);
        el('small',title,'→ ' + name(to));
        inputs.push(check);
        check.onchange = ()=>{
          selected ^= bit;
          update();
        };
      }
      const outcome = el('div',order);
      outcome.setAttribute('role','status');
      const add = action(order,en ? 'Add handoff' : '인계 추가',()=>{
        if (draft.move(stop.at,selected)) draw();
      },'relay-main');
      function update() {
        const leg = stop.legs.find(row=>row.take === selected);
        for (const item of inputs) item.disabled = !item.checked && count(selected)>=stop.free;
        add.disabled = !leg;
        outcome.textContent = leg ?
          (en ? 'Best finish ' : '선택 후 최단 완주 ') + metres(leg.projected) + ' / ' + visits(leg.visits) :
          (en ? 'Select at least one book.' : '책을 한 권 이상 고르세요.');
      }
      update();
    }
    pick.onchange = choose;
    choose();
    const footer = el('div',panel,null,'relay-footer');
    for (const [key,title] of [['distance',en ? 'Finish by distance' : '최단 거리로 채우기'],
      ['visits',en ? 'Finish by handoffs' : '최소 인계로 채우기']]) {
      action(footer,title,()=>{
        draft.fill(key);
        draw();
      });
    }
  }
  function draw() {
    page(en ? 'Plan your delivery' : '운송 경로 연습');
    const { state,complete,steps:n,minimum,fewestVisits } = draft.summary();
    el('small',panel,en ? 'Practice only. Apply a finished plan to guide in-game handoffs. Unused drafts disappear on exit.' :
      '연습은 실적에 포함되지 않습니다. 완성한 계획을 적용하면 게임 속 운송을 안내합니다. 적용하지 않고 나가면 연습이 사라집니다.');
    itinerary(panel,route,state,en,label);
    const order = state.log.map(([at])=>at+1);
    el('strong',panel,order.join(' → ') || name(0));
    const legend = el('details',panel);
    el('summary',legend,en ? 'Library key and book destinations' : '도서관 번호와 책별 목적지');
    for (const [i] of route.stops.entries()) {
      el('strong',legend,name(i));
      for (const { index,from,to } of route.orders)
        if (from === i) el('div',legend,letters[index].title[lang] + ' → ' + name(to));
    }
    el('p',panel,metres(state.metres) + ' / ' + visits(state.log.length) +
      (en ? ' / Bag ' : ' / 가방 ') + count(state.bag) + ' / ' + route.capacity);
    if (state.bag) el('div',panel,books(state.bag));
    if (complete) {
      el('small',panel,(en ? 'Shortest straight-line distance ' : '최단 직선 거리 ') + metres(minimum));
      el('small',panel,(en ? 'Fewest total handoffs ' : '최소 인계 횟수 ') + fewestVisits);
      action(panel,en ? 'Use this plan' : '이 계획 적용',()=>apply(draft.plan()),'relay-main');
      action(panel,en ? 'Pin for comparison' : '비교 경로로 지정',checkpoint);
    } else picker();
    if (saved) compare(state);
    steps();
    const footer = el('div',panel,null,'relay-footer');
    if (n) {
      action(footer,en ? 'Undo handoff' : '인계 되돌리기',()=>{ draft.rewind(n-1); draw(); });
      action(footer,en ? 'Clear draft' : '연습 초기화',()=>{ draft.rewind(0); draw(); });
    }
    action(footer,en ? 'Leave practice' : '연습 나가기',leave);
  }
  draw();
}
