import { element as el, select } from '../directory-controls.js';
import { debrief, revise } from './debrief.js';
import { itinerary } from './sketch.js';
import { packRun } from './run.js';
import { requests } from './readers.js';

export function review({ route, region, run, page, action, panel, leave, retry, label, metres, en }) {
  const report = debrief(route,run);
  if (!report) return leave();
  const { frames,books,minimum,biggest,redundant,peak,empty } = report;
  const letters = requests(route,region);
  const lang = en ? 1 : 0;
  const titles = mask=>letters.flatMap((letter,i)=>mask & (1<<i) ? [letter.title[lang]] : []).join(', ');
  const stop = i => (i+1) + '. ' + label(route.stops[i]);
  function row(parent,ko,english,value) {
    const line = el('div',parent);
    el('small',line,en ? english : ko);
    el('strong',line,value);
  }
  function framesAt(i) {
    const step = frames[i];
    page(en ? 'Review handoffs' : '인계 복기',region);
    action(panel,en ? 'Overview' : '요약 보기',draw);
    const picker = select(panel,frames.map((f,j)=>[String(j),(j+1) + ' / ' + label(route.stops[f.at])]));
    picker.value = String(i);
    picker.setAttribute('aria-label',en ? 'Handoff' : '인계 순서');
    picker.onchange = ()=>framesAt(Number(picker.value));
    itinerary(panel,route,step.state,en,label);
    const bar = el('div',panel,null,'relay-footer');
    action(bar,en ? 'Previous' : '이전',()=>framesAt(i-1)).disabled = !i;
    action(bar,en ? 'Next' : '다음',()=>framesAt(i+1)).disabled = i === frames.length-1;
    const summary = el('article',panel);
    el('strong',summary,stop(step.at));
    row(summary,'이번 구간','Leg',metres(step.length));
    if (step.drop) row(summary,'전달한 책','Delivered',titles(step.drop));
    if (step.take) row(summary,'수거한 책','Collected',titles(step.take));
    row(summary,'인계 후 가방','Bag after handoff',titles(step.state.bag) || (en ? 'Empty' : '비어 있음'));
    if (step.extra > 0 || step.visits > 0) {
      const note = el('div',panel,null,'relay-note');
      if (step.extra) el('p',note,en ? 'This decision added ' + metres(step.extra) + ' to the shortest possible finish.' :
        '이 선택으로 최단 완주 거리가 ' + metres(step.extra) + ' 늘었습니다.');
      else el('p',note,en ? 'You can keep the same distance with fewer handoffs.' :
        '같은 거리로 인계 횟수를 줄일 수 있습니다.');
      if (step.visits > 0) row(note,'대안으로 줄어드는 인계 횟수','Fewer handoffs with this alternative',String(step.visits));
      if (step.visits < 0) row(note,'대안에 필요한 추가 인계 횟수','Extra handoffs with this alternative',String(-step.visits));
      row(note,'대안','Alternative',stop(step.alternative.at));
      row(note,'수거할 책','Collect',titles(step.alternative.take) || (en ? 'No pickup' : '수거 없음'));
      if (retry) {
        const revised = revise(route,report,i);
        el('p',note,(en ? 'Keep previous steps, then follow the shortest route. Total ' :
          '앞선 인계는 유지하고 여기부터 최단 경로를 따릅니다. 총 ') + metres(revised.metres));
        action(panel,en ? 'Start again with this plan' : '수정한 계획으로 새 운송 시작',
          ()=>retry(packRun(route,revised)),'relay-main');
      }
    } else el('p',panel,en ? 'This choice kept the shortest remaining route possible.' :
      '이 선택으로 남은 최단 거리가 늘어나지 않았습니다.');
    action(panel,en ? 'Exit review' : '복기 종료',leave);
  }
  function draw() {
    page(en ? 'A book’s journey' : '책이 지나온 길',region);
    action(panel,en ? 'Exit review' : '복기 종료',leave);
    itinerary(panel,route,frames.at(-1).state,en,label);
    el('small',panel,en ? 'Distances use straight lines between confirmed library handoffs.' :
      '인계를 확정한 도서관 사이의 직선 거리로 계산합니다.');
    const box = el('article',panel);
    row(box,'전체 순회','Circuit',metres(report.metres));
    row(box,'최단 거리','Shortest route',metres(minimum));
    row(box,'빈 가방 이동','Travel with an empty bag',metres(empty));
    row(box,'최대 적재','Peak load',peak + ' / ' + route.capacity);
    action(panel,en ? 'Step through route' : '순서대로 복기',()=>framesAt(0));
    if (biggest) action(panel,en ? 'Find largest detour' : '가장 큰 우회 찾기',
      ()=>framesAt(biggest.index),'relay-main');
    if (redundant) action(panel,en ? 'Find an extra handoff' : '줄일 수 있는 인계 찾기',
      ()=>framesAt(redundant.index));
    el('h3',panel,en ? 'Trace individual books' : '책별 이동 기록');
    for (const [i,book] of books.entries()) {
      const card = el('article',panel);
      el('strong',card,letters[i].title[lang]);
      el('small',card,frames.slice(book.pickup,book.arrival+1).map(f=>stop(f.at)).join(' → '));
      row(card,'운송 거리','Carried',metres(book.carried));
      row(card,'출발지에서 목적지까지','Direct',metres(book.direct));
      const links = el('div',card,null,'relay-footer');
      action(links,en ? 'See pickup' : '수거 보기',()=>framesAt(book.pickup));
      action(links,en ? 'See drop-off' : '전달 보기',()=>framesAt(book.arrival));
    }
  }
  draw();
}
