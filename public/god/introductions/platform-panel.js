import { nightPanel } from './night-panel.js';
import { exercise, rescuePanel } from './platform-rescue-panel.js';
import { readRescue } from './platform-rescue.js';
import { capitalIndex } from './field-metro.js';
import { interchanges, platformBoard, escort } from './platform-hall.js';
import { betterShift, shiftBook, shiftPlanner } from './platform-shift.js';
import { readShift, platformClock as clock, shiftCode } from './platform-log.js';
import { stationMap } from './platform-map.js';

const desks = new Map();
let area = 0, level = 0, edition = 0, hubs, index;
let preview, invalid = false, night = false;
const english = { 공항:'AREX', 경의중앙:'Gyeongui-Jungang', 수인분당:'Suin-Bundang',
  경춘:'Gyeongchun', 서해:'Seohae', 김포골드:'Gimpo Gold', 우이신설:'Ui-Sinseol' };

export async function platformPanel(ui,root,graph,person) {
  const { add,tr,signal } = ui;
  if (!index) {
    const response = await fetch(new URL('../../data/subway-stations.json',import.meta.url),{signal});
    if (!response.ok) throw Error('Missing stations');
    const data = await response.json();
    if (signal.aborted) return;
    index = capitalIndex(data);
    hubs = interchanges(index);
  }
  if (!hubs.length || signal.aborted || !root.isConnected) return;
  const station = s => tr(s.name,s.signEn || s.id);
  const line = id => tr(index.lines[id].name,english[id] || (/^\d+$/.test(id) ? 'Line '+id : id));
  const seconds = t => (t*30)+tr('초',' s');
  const margin = n => n < 0 ? tr('지각 ','Late ')+seconds(-n) : tr('여유 ','Spare ')+seconds(n);
  const guideName = g => tr('안내원 ','Guide ')+(g+1);
  const key = (a,l,e) => [a,l,e].join('/');
  const slot = () => {
    const id = key(area,level,edition);
    if (!desks.has(id)) {
      const board = platformBoard(graph,hubs[area],level,edition);
      if (!board) return null;
      desks.set(id,{ board,book:shiftBook(board),selected:0 });
    }
    return desks.get(id);
  };
  const active = el => !signal.aborted && root.isConnected && root.contains(el);
  function action(parent,id,title,run,disabled = false) {
    const b = add(parent,'button',title);
    b.type = 'button';
    b.dataset.key = id;
    b.disabled = disabled;
    b.onclick = () => {
      if (!active(b) || b.disabled) return;
      run();
      render(id);
    };
    return b;
  }
  function pick(parent,id,name,items,value,change) {
    const select = add(parent,'select');
    select.dataset.key = id;
    select.setAttribute('aria-label',name);
    select.style.maxWidth = '100%';
    items.forEach((label,i) => { add(select,'option',label).value = i; });
    select.value = value;
    select.onchange = () => {
      if (!active(select) || select.selectedIndex < 0) return;
      change(select.selectedIndex);
      preview = null;
      invalid = false;
      render(id);
    };
  }
  function transfer(parent,code) {
    const box = add(parent,'article');
    const input = add(box,'input');
    input.style.cssText = 'width:100%;box-sizing:border-box;font-size:16px';
    input.dataset.key = code ? 'gateCode' : 'gateInput';
    input.setAttribute('aria-label',code ? tr('완료 코드','Completed shift code') : tr('근무표 붙여넣기','Paste shift'));
    if (code) {
      input.value = code;
      input.readOnly = true;
      input.onclick = () => input.select();
      add(box,'small',tr('배정 순서가 담긴 코드입니다. 힌트와 개인 기록은 포함하지 않습니다.',
        'This code carries assignments. Hints and personal records stay private.'));
      return;
    }
    input.placeholder = 'GATE1/… / HOLD1:…';
    input.maxLength = 161;
    action(box,'gateRead',tr('근무표 미리 보기','Preview shift'),() => {
      preview = readShift(graph,hubs,input.value) ?? readRescue(graph,hubs,input.value);
      invalid = !preview;
    });
    if (invalid) add(box,'p',tr('현재 시민과 노선으로 재현할 수 없습니다.',
      'Cannot replay with this roster and network.')).dataset.key = 'gateInvalid';
    if (!preview) return;
    const { board,state } = preview;
    add(box,'strong',station(board.hub.station)+' / '+board.jobs.length+tr('명',' passengers')+
      ' / '+margin(state.slack)+' / '+clock(state.finish));
    if (preview.queues) {
      add(box,'small',tr('지연 대응 도전장입니다. 내 근무표는 그대로 두고 별도 연습을 엽니다. 기존 지연 연습은 교체됩니다.',
        'Delay challenge. Keeps your shift and replaces its current delay exercise.'));
      action(box,'gateApply',tr('지연 도전 시작','Play delay challenge'),() => {
        area = preview.area;
        level = board.level;
        edition = board.edition;
        const target = slot();
        target.drill = exercise(target.board,preview.moves,preview.index,preview.queues);
        target.inDrill = true;
        preview = null;
      });
      action(box,'gateCancel',tr('취소','Cancel'),() => { preview = null; });
      return;
    }
    add(box,'small',tr('적용하면 해당 판의 배정과 되돌리기 기록을 교체합니다. 내 최고 기록은 유지됩니다.',
      'Applying replaces this shift and its undo history. Personal bests are kept.'));
    action(box,'gateApply',tr('복기 열기','Open replay'),() => {
      area = preview.area;
      level = board.level;
      edition = board.edition;
      const target = slot();
      target.book = shiftBook(target.board,preview.moves);
      target.tip = null;
      target.saved = null;
      target.imported = true;
      preview = null;
    });
    action(box,'gateCancel',tr('취소','Cancel'),() => { preview = null; });
  }
  function render(focus) {
    root.replaceChildren();
    const desk = slot();
    if (!desk) return add(root,'p',tr('시민 관계가 부족합니다.','Not enough contacts.'));
    const { board,book } = desk;
    const { state,moves,version,redo,hints } = book.view();
    const { hall,hub,jobs } = board;
    const place = i => i === hall.n ? tr('+ 안내소','+ Desk') :
      String.fromCharCode(65+i)+' '+line(hub.platforms[i].line);
    const route = j => place(j.from)+' → '+place(j.to);
    if (night) {
      nightPanel({ ui,root,index,hubs,graph,area,station,line,guideName,person,seconds,action,pick,
        leave:() => { night = false; } });
      if (focus) {
        const next = root.querySelector('[data-key="'+focus+'"]:not(:disabled)') ?? root.querySelector('h2');
        next?.focus({preventScroll:true});
        next?.scrollIntoView({block:'nearest'});
      }
      return;
    }
    if (desk.inDrill && desk.drill) {
      rescuePanel({ root,ui,action,pick,route,place,guideName,seconds,person,station },desk);
      if (focus) {
        const control = root.querySelector('[data-key="'+focus+'"]:not(:disabled)') ??
          root.querySelector('[data-key="alertSelect"]');
        control?.focus({preventScroll:true});
        control?.scrollIntoView({block:'nearest'});
      }
      return;
    }
    const heading = add(root,'h2',tr('막차 길동무','Last train escorts'));
    heading.tabIndex = -1;
    add(root,'small',tr('역과 노선은 게임 지도 기준입니다. 승객 일정, 통로, 통제 시각은 가상입니다. 새로고침하면 기록이 사라집니다.',
      'Stations and lines use the game map. Tickets, corridors and closures are fictional. Reload clears records.'));
    const tabs = add(root,'nav');
    action(tabs,'gateNight',tr('세 역 야간 근무','Three-hub night shift'),() => { night = true; });
    pick(tabs,'gateArea',tr('환승역','Interchange'),hubs.map((h,i) =>
      (desks.get(key(i,level,edition))?.best ? '✓ ' : '')+station(h.station)),area,n => { area = n; });
    pick(tabs,'gateLevel',tr('승객 수','Passengers'),[5,7,8].map(n => n+tr('명',' passengers')),level,n => { level = n; });
    pick(tabs,'gateEdition',tr('근무표','Roster'),[1,2,3,4].map(n => tr('근무표 ','Roster ')+n),edition,n => { edition = n; });
    const header = add(root,'article');
    const wins = [...desks.values()].filter(d => d.best).length;
    add(header,'strong',tr('배정 ','Assigned ')+moves.length+' / '+jobs.length+
      tr('  완수 ','  Cleared ')+wins+' / '+hubs.length*12).dataset.key = 'gateStats';
    add(header,'small',tr('두 안내원이 동시에 움직입니다. 승객을 고른 뒤 안내원 대기열 끝에 추가하세요. 지인과 만나면 인사 30초를 아낍니다.',
      'Both guides move in parallel. Append a passenger to either queue. Familiar faces skip the 30-second greeting.'));
    if (state.tightest) add(header,'p','#'+(state.tightest.id+1)+' / '+margin(state.slack)+' / '+clock(state.finish))
      .dataset.key = 'gateMargin';
    if (desk.best) add(header,'small',tr('내 최고 ','Personal best ')+margin(desk.best.state.slack)+' / '+clock(desk.best.state.finish));
    function change() {
      desk.tip = null;
      const next = book.view().state;
      desk.selected = jobs.findIndex((_,i) => !(next.used & (1<<i)));
      if (next.complete && !next.missed && !desk.imported && betterShift(next,desk.best?.state)) {
        desk.best = { state:next,moves:book.view().moves };
      }
    }
    const nav = add(header,'nav');
    if (desk.drill) action(nav,'gateResumeAlert',tr('지연 연습 계속','Resume delay'),() => { desk.inDrill = true; });
    function train(path) {
      const drill = exercise(board,path);
      if (!drill) {
        desk.noDrill = true;
        return;
      }
      desk.noDrill = false;
      desk.drill = drill;
      desk.inDrill = true;
    }
    action(nav,'gateExercise',desk.drill ? tr('예제 연습으로 교체','Replace with example') :
      tr('지연 대응 연습','Practice delays'),() => {
      desk.optimum ??= shiftPlanner(board).complete();
      train(desk.optimum.moves);
    });
    if (desk.noDrill) add(header,'small',tr('이 배정에는 지연 사례가 없습니다. 예제 연습을 선택하세요.',
      'No delay case for this plan. Choose the example.'));
    const jump = to => () => { if (book.seek(version,to)) change(); };
    action(nav,'gateUndo',tr('되돌리기','Undo'),jump(moves.length-1),!moves.length);
    action(nav,'gateRedo',tr('다시 실행','Redo'),jump(moves.length+1),!redo);
    action(nav,'gateStart',tr('처음으로','Rewind'),jump(0),!moves.length);
    if (desk.saved) action(nav,'gateReturn',tr('내 배정으로 복귀','Resume my shift'),() => {
      Object.assign(desk,desk.saved,{ imported:false,saved:null });
    });
    else if (desk.imported) action(nav,'gateFresh',tr('내 근무 시작','Start my shift'),() => {
      desk.book = shiftBook(board);
      desk.selected = 0;
      desk.tip = null;
      desk.imported = false;
    });
    if (desk.best && !desk.imported) action(nav,'gateBest',tr('최고 기록 보기','View best'),() => {
      desk.saved = { book:desk.book,selected:desk.selected,tip:desk.tip };
      desk.book = shiftBook(board,desk.best.moves);
      desk.imported = true;
      desk.tip = null;
    });
    if (state.missed || !state.complete) {
      action(nav,'gateHelp',tr('배정 힌트 ','Hint ')+hints,() => {
        desk.tip = book.hint(version);
        if (desk.tip?.keep === moves.length) desk.selected = Math.floor(desk.tip.next/2);
      });
    }
    if (desk.tip) {
      const { keep,next } = desk.tip;
      if (keep < moves.length) {
        action(header,'gateRepair',tr('여기까지 되돌리기 / 배정 ','Rewind to assignment ')+keep,jump(keep));
      } else if (next != null) {
        add(header,'strong','#'+(Math.floor(next/2)+1)+' → '+guideName(next%2)).dataset.key = 'gateTip';
      }
    }
    if (!state.complete) {
      const pending = add(root,'article');
      const departures = add(pending,'details');
      add(departures,'summary',tr('마감 순으로 보기','Review by departure deadline'));
      const order = jobs.map((j,i) => ({ j,i })).filter(({i}) => !(state.used & (1<<i)))
        .sort((a,b) => a.j.due-b.j.due);
      for (const { j,i } of order) {
        const row = add(departures,'div');
        add(row,'strong','#'+(i+1)+' / '+route(j)+(j.stepFree ? tr(' / 계단 없이',' / Step-free') : ''));
        add(row,'small',clock(j.ready)+' → '+clock(j.due));
        for (const [g,position] of state.guides.entries()) {
          const test = escort(board,g,position,j);
          add(row,'small',guideName(g)+' / '+margin(test.slack));
        }
      }
      const choices = add(pending,'nav');
      for (const [i,j] of jobs.entries()) {
        if (state.used & (1<<i)) continue;
        action(choices,'gatePick'+i,'#'+(i+1)+' / '+clock(j.due),() => { desk.selected = i; })
          .setAttribute('aria-pressed',String(desk.selected === i));
      }
      const id = desk.selected, j = jobs[id];
      add(pending,'strong','#'+(id+1)+' '+person(j.rider)+' / '+route(j));
      add(pending,'div',tr('출발역 ','From ')+station(index.stations.get(j.origin))+
        tr(' / 다음 역 ',' / Next stop ')+station(index.stations.get(j.dest)));
      add(pending,'div',tr('도착 ','Arrives ')+clock(j.ready)+tr(' / 마감 ',' / Due ')+clock(j.due));
      if (j.stepFree) add(pending,'strong',tr('계단 없이 이동','Step-free route required'));
      for (const [g,current] of state.guides.entries()) {
        const leg = escort(board,g,current,j);
        const offer = add(pending,'article');
        add(offer,'strong',guideName(g)+' / '+person(board.volunteers[g])+(leg.welcome ? '' : tr(' / 지인',' / Known')));
        add(offer,'small',place(current.at)+' '+clock(current.time)+tr(' / 만남 ',' / Meet ')+clock(leg.meet)+
          tr(' / 도착 ',' / Arrive ')+clock(leg.time));
        const wait = leg.approach.wait+leg.cross.wait;
        if (wait) add(offer,'small',tr('통제 대기 ','Closure wait ')+seconds(wait));
        action(offer,'gateGive'+g,tr('배정 / ','Assign / ')+margin(leg.slack),() => {
          if (book.append(version,2*id+g)) change();
        });
      }
    } else if (!state.missed) {
      const finish = add(root,'article');
      add(finish,'strong',tr('전원 환승 성공','Everyone made it')).dataset.key = 'gateComplete';
      add(finish,'small',tr('가장 촉박한 승객의 여유가 클수록 좋습니다. 동점이면 종료 시각, 두 안내원의 종료 시간 합 순으로 비교합니다.',
        'Maximize the smallest margin. Ties favor earlier finish, then lower combined guide times.'));
      action(finish,'gateCompare',tr('최적 배정과 비교','Compare optimum'),() => {
        desk.optimum ??= shiftPlanner(board).complete();
      });
      if (desk.optimum) {
        const target = desk.optimum.state;
        add(finish,'strong',margin(target.slack)+' / '+clock(target.finish)).dataset.key = 'gateOptimum';
        target.guides.forEach((g,i) => add(finish,'div',guideName(i)+' / '+g.legs.map(l => '#'+(l.id+1)).join(' → ')));
      }
      action(finish,'gateMyAlert',desk.drill ? tr('이 배정으로 지연 연습 교체','Replace delay with this plan') :
        tr('내 배정으로 지연 대응','Practice on my plan'),() => train(moves));
      transfer(finish,shiftCode(board,moves));
    }
    const map = add(root,'article');
    stationMap(ui,map,board,state,place);
    for (const [g,current] of state.guides.entries()) {
      const log = add(root,'article');
      add(log,'strong',guideName(g)+' / '+person(board.volunteers[g])+' / '+place(current.at)+' '+clock(current.time));
      for (const leg of current.legs) {
        const j = jobs[leg.id];
        const detail = add(log,'details');
        add(detail,'summary','#'+(leg.id+1)+' '+route(j)+' / '+margin(leg.slack));
        add(detail,'div',person(j.rider)+' / '+clock(j.ready)+' → '+clock(j.due));
        for (const walk of [leg.approach,leg.cross]) {
          if (walk === leg.cross) add(detail,'strong',tr('동행 시작 ','Escort starts ')+clock(leg.meet+leg.welcome));
          for (const step of walk.steps) add(detail,'small',place(step.from)+' '+clock(step.leave)+' → '+place(step.to)+' '+clock(step.arrive));
        }
      }
    }
    transfer(root,null);
    if (focus) {
      const control = root.querySelector('[data-key="'+focus+'"]');
      const target = control && !control.disabled ? control : heading;
      target.focus({preventScroll:true});
      target.scrollIntoView({block:'nearest'});
    }
  }
  render();
}
