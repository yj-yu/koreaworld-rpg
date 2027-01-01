import {element as make, button as press} from '../../../directory-controls.js';
import {shift, inspect, bins, bestLine, washLine, dispatch, options, bestRoute, depot, report} from './shift.js';
import {letter, dish, timeline, map} from './ink.js';

export function mount({root, seed, level, month, t, finish, back, signal}) {
  if (signal?.aborted) return;
  const game = shift(seed, level, month);
  const names = {
    tea:t('매실 찻집','Plum tea'),
    noodles:t('잔치국수집','Noodles'),
    pancake:t('녹두전집','Mung bean pancakes'),
    rice:t('주먹밥집','Rice balls'),
    fruit:t('과일 가게','Fruit stand'),
    soup:t('어묵 가게','Fish cakes'),
    cafe:t('미숫가루 가게','Grain shakes'),
    corn:t('찐옥수수 가게','Steamed corn')
  };
  const items = {
    cup:t('손잡이 컵','Mug'),
    tray:t('나눔 식판','Divided tray'),
    plate:t('넓은 접시','Plate'),
    bowl:t('국그릇','Soup bowl')
  };
  const marks = {
    rack:t('비어 있고 흠집이 없어요.','Empty, no damage.'),
    scrape:t('음식물이 남았어요.','Food still inside.'),
    reserve:t('가장자리에 금이 갔어요.','Cracked rim.')
  };
  const binsText = {
    rack:t('세척대에 넣기','Put in wash rack'),
    scrape:t('잔반 비우고 넣기','Scrape first'),
    reserve:t('분리하고 새 그릇 채우기','Isolate and replace')
  };
  const stages = {
    sort:t('회수대','Returns'),
    wash:t('세척 순서','Wash order'),
    route:t('수레 배달','Cart route'),
    receipt:t('반납 전표','Receipt')
  };
  const name = id => letter(id) + ' ' + names[game.racks[id].booth];
  const list = ids => ids.map(letter).join(' / ');
  const minutes = n => n + t('분',' min');
  const target = bestLine(game).end;

  const element = (parent,tag,text,cls)=>make(tag,parent,text,cls);
  const css = element(root, 'link');
  css.rel = 'stylesheet';
  css.href = new URL('./returns.css', import.meta.url).href;
  const paper = element(root, 'section', null, 'return-kiosk');
  paper.translate = false;
  let page = 'sort';
  let decisions = [], order = [], path = [];
  let misses = new Set(), note = '', ready, fastest;
  let generation = 0, closed = false;
  function control(parent, title, action, mode) {
    const version = generation;
    const button = press(parent,title,()=>{
      if (closed || version !== generation || signal?.aborted || !root.contains(paper)) return;
      const previous=page;
      const refocus=document.activeElement===button;
      note = '';
      action();
      if (closed || signal?.aborted || !root.contains(paper)) return;
      draw(previous !== page);
      if (previous === page && refocus) {
        const similar=[...paper.querySelectorAll('button')].find(b=>
          'guide' in button.dataset ? 'guide' in b.dataset : b.textContent===button.textContent);
        (similar || paper.querySelector('[data-guide]'))?.focus({preventScroll:true});
      }
    });
    if (mode) button.className=mode;
    return button;
  }
  function guide(parent, text, action) {
    const b = control(parent, text, action, 'return-guide');
    b.dataset.guide = '';
  }
  function primary(title, action) {
    const b = control(paper, title, action, 'return-next');
    b.dataset.guide = '';
  }
  function row() {
    return element(paper, 'div', null, 'return-actions');
  }
  function sentence(text) {
    return element(paper,'p',text);
  }
  function reset() {
    decisions = [];
    order = [];
    path = [];
    misses.clear();
    page = 'sort';
  }
  function rewind(stack) {
    const box = row();
    if (stack.length) control(box,t('마지막 선택 취소','Undo choice'),()=>stack.pop());
    if (stack.length > 1) control(box,t('이 순서 지우기','Clear order'),()=>stack.length=0);
    return box;
  }
  function drawSort() {
    const result = inspect(game, decisions);
    if (!result.waiting) {
      sentence(t('모든 그릇을 확인했어요. 교체한 그릇도 함께 씻어요.',
        'All pieces checked. Wash the replacements as well.'));
      sentence(t('잔반을 비운 수량','Scraped') + ' ' + result.scraped + ' / ' +
        t('파손 교체 수량','Replaced') + ' ' + result.replaced);
      primary(t('세척 순서 짜기','Plan the wash'),()=>page='wash');
      return;
    }
    const i = decisions.length;
    const item = game.items[i];
    const label = name(item.id) + ' / ' + items[item.kind];
    sentence((i+1) + ' / ' + game.items.length + '   ' + label);
    dish(paper, item, label + ' ' + marks[item.action]);
    sentence(marks[item.action]);
    const choices = row();
    function select(action) {
      if (action === item.action) decisions.push(action);
      else {
        misses.add(i);
        note = t('다시 확인해요.','Check again.') + ' ' + marks[item.action];
      }
    }
    for (const action of bins) control(choices, binsText[action], ()=>select(action));
    guide(row(), t('한 개 도와줘요','Help with one piece'), ()=>select(item.action));
  }

  function drawWash() {
    const line = washLine(game, order);
    sentence(t('세척기가 다음 묶음을 씻는 동안 건조기는 앞 묶음을 말려요. 두 기계가 쉬는 시간을 줄여요.',
      'Wash the next rack while the first dries. Keep both machines busy.'));
    timeline(paper, game, line, t('가게별 세척과 건조 종료 시각','Wash and drying times by stall'));
    const key = sentence('');
    element(key,'span',t('세척','Wash'),'return-wet');
    element(key,'span',t('건조','Dry'),'return-dry');
    key.append(minutes(line.end) + ' / ' + t('목표 시간','Target') + ' ' + minutes(target));
    if (!line.complete) {
      const choices = row();
      game.racks.forEach((r,id) => {
        if (order.includes(id)) return;
        const b = control(choices, name(id), ()=>order.push(id));
        element(b, 'small', t('세척','Wash')+' '+r.wash+' / '+t('건조','Dry')+' '+r.dry);
      });
      guide(row(), t('다음 묶음 추천받기','Schedule one rack'), ()=>{
        order.push(bestLine(game,order).order[order.length]);
      });
    } else {
      sentence(line.end === target ? t('가장 빠른 순서예요.','Fastest finish.') :
        t('건조가 긴 묶음을 앞당겨 보거나 그대로 배달해요.','Move longer drying jobs earlier or keep this order.'));
      primary(t('배달표 작성','Plan deliveries'),()=>{
        ready = line.ready;
        fastest = bestRoute(game,ready).end;
        page = 'route';
      });
    }
    rewind(order);
  }

  function drawRoute() {
    const state = dispatch(game, ready, path);
    sentence(t('한 칸과 하차 한 번에 각각 1분이에요. 함께 실은 묶음이 모두 마르면 출발해요.',
      'A block and a drop each take one minute. Leave when the whole load is dry.'));
    map(paper, game, state, t('중앙 아래 세척장과 가게 위치','Wash station at bottom centre and stall locations'));
    sentence(t('복귀 시각','Back at') + ' ' + minutes(state.end) + ' / ' +
      t('목표 시간','Target') + ' ' + minutes(fastest));
    if (!state.complete) {
      sentence(t('남은 적재 칸','Free slots') + ' ' + state.free + ' / ' + game.capacity +
        (state.load.length ? '   ' + t('실은 순서','Loaded') + ' ' + list(state.load) : ''));
      const choices = row();
      for (const id of options(game, state, path)) {
        if (id === depot) {
          const next = dispatch(game,ready,[...path,depot]);
          control(choices,t('이대로 왕복','Make trip')+' / '+minutes(next.end),()=>path.push(depot));
        } else {
          const b = control(choices,name(id),()=>path.push(id));
          element(b,'small',t('준비 완료','Ready')+' '+minutes(ready[id])+' / '+
            t('적재 칸','Slots')+' '+game.racks[id].size);
        }
      }
      guide(row(), t('배달 한 수 도움','Help with next move'),()=>{
        path.push(bestRoute(game,ready,path).path[path.length]);
      });
    } else {
      sentence(state.end === fastest ? t('가장 빠르게 돌아왔어요.','Fastest return.') :
        t('마지막 묶음은 자동으로 배달했어요. 순서를 바꿔 다시 비교할 수 있어요.',
          'The final load went out automatically. Change the order to compare.'));
      primary(t('전표 발행','Issue receipt'),()=>page='receipt');
    }
    const box = rewind(path);
    control(box,t('세척 순서 다시 짜기','Replan wash'),()=>{
      path=[];
      page='wash';
    });
    showTrips(state);
  }

  function showTrips(state) {
    if (!state.trips.length) return;
    const log = element(paper,'ol',null,'return-trips');
    for (const trip of state.trips) {
      const stops = trip.stops.map(s=>letter(s.id)+' ('+s.time+')').join(', ');
      element(log,'li',minutes(trip.leave)+' → '+stops+' → '+minutes(trip.end));
    }
  }

  function drawReceipt() {
    const result = report(game, decisions, misses.size, order, path);
    const slip = element(paper, 'div', null, 'return-slip');
    element(slip,'strong',t('반납 완료','Returned')+' / '+result.stars+' ★');
    for (const [id, rack] of game.racks.entries()) {
      const pieces = rack.pieces.map(kind=>items[kind]).join(', ');
      element(slip,'div',name(id)+' / '+pieces);
    }
    sentence(t('다시 분류한 수량','Resorted')+' '+misses.size+' / '+
      t('파손 교체 수량','Replaced')+' '+result.audit.replaced);
    sentence(t('세척과 건조','Wash and dry')+' '+minutes(result.line.end)+' / '+
      t('목표 시간','Target')+' '+minutes(result.washing));
    sentence(t('수레 복귀','Cart return')+' '+minutes(result.route.end)+' / '+
      t('목표 시간','Target')+' '+minutes(result.closing));
    sentence(t('분류 실수 없이 두 목표 시간을 맞추면 별 셋이에요.',
      'Sort without errors and meet both targets for three stars.'));
    primary(t('전표 제출','Submit receipt'),()=>{
      closed=true;
      finish(result.stars);
    });
    control(row(), t('같은 물량으로 다시 하기','Replay this batch'),reset);
    showTrips(result.route);
  }

  function draw(focus) {
    generation++;
    paper.replaceChildren();
    paper.dataset.dishPage = page;
    const header = element(paper,'div',null,'return-heading');
    const title = element(header,'h3',stages[page]);
    title.tabIndex = -1;
    control(header,t('공방으로','Workshops'),()=>{ closed=true; back(); });
    const status = element(paper,'div',note,null);
    status.setAttribute('role','status');
    ({sort:drawSort,wash:drawWash,route:drawRoute,receipt:drawReceipt})[page]();
    if (focus) title.focus();
  }
  draw(false);
}
