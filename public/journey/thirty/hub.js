import {levels,puzzles,summary,nextTrip,heard} from './book.js';
import {names} from './people/names.js';
import {titles} from './people/titles.js';
import {measures,overview,selectLines,nextCell,chapterOrder} from './review.js';
import {stopArt} from './stop.js';

export const labels = {
  people:['승객의 저녁','Passenger stories'],
  transfer:['환승 안내','Connections'],
  dispatch:['배차 관제','Dispatch'],
  platform:['정류장 설계','Access paths'],
  letters:['기록 복원','Lost records'],
  repair:['대체 수송','Relief service'],
  timing:['출발 시각 실험','Departure experiment'],
  studio:['약속 조율','Meeting planner'],
  signs:['환승 표지판','Wayfinding'],
  cabin:['승하차 동선','Boarding flow'],
  depot:['충전 계획','Charging plan']
};

const jobs = {
  people:['세 사람의 사정을 듣고 문을 닫을 때를 정하세요.','Hear three passengers and decide when the doors close.'],
  transfer:['남은 좌석과 걸리는 시간을 보고 갈아탈 차를 찾으세요.','Find a ride with seats to spare and time to change.'],
  dispatch:['앞뒤 버스가 몰리지 않게 출발 간격을 맞추세요.','Space departures to keep buses from bunching up.'],
  platform:['계단과 평탄한 길을 만들어 승객을 연결하세요.','Build stairs and level paths so everyone can board.'],
  letters:['세 사람이 남긴 단서로 지워진 시각을 추리하세요.','Use clues from all three riders to recover missing times.'],
  repair:['운행이 끊긴 구간에 대체 차량을 보내세요.','Send relief vehicles to cover gaps in service.'],
  timing:['1초씩 출발을 바꾸며 목격 기록과 일치하는 구간을 찾으세요.','Shift departure by seconds to match a witness account.'],
  studio:['세 사람의 도착 시각에 맞춰 약속을 조율하세요.','Adjust appointments around three arrivals.'],
  signs:['갈림길에 표지판을 달아 승객이 길을 찾게 하세요.','Place signs at forks to guide the riders.'],
  cabin:['차 안에 자리를 마련하고 내리는 길을 비워 주세요.','Make space inside and leave a way out.'],
  depot:['충전기와 남은 전력을 보고 차량을 배정하세요.','Match buses to shifts and find space to charge.']
};

export const clocks = [['바로 출발','Leave now'],['30초 대기','Wait 30 s']];

export function put(parent,tag,cls,text) {
  const node = document.createElement(tag);
  if (cls) node.className = 'ts-'+cls;
  if (text!=null) node.textContent = text;
  parent.append(node);
  return node;
}

export function action(parent,label,id,click,accent=false) {
  const b = put(parent,'button','action',label);
  b.type = 'button';
  b.dataset.thirty = id;
  if (accent) b.classList.add('ts-accent');
  b.addEventListener('click',click);
  return b;
}

function ticket(parent,id,click,number,title,body,status) {
  const b = action(parent,null,id,click);
  b.classList.add('ts-ticket');
  put(b,'b','',number);
  const name = put(b,'span','',title);
  put(name,'small','',body);
  if (status) put(name,'em','',status);
}

export function hub({root,t,journal,home,day,play,report,schedule}) {
  const title = i=>t(titles[i]);
  const clock = hold=>t(clocks[Number(hold)]);
  const name = game=>t(labels[game]);
  const heading = text=>put(root,'h3','',text);
  const row = ()=>put(root,'div','row');
  const paragraph = text=>put(root,'p','',text);
  const number = i=>String(i+1).padStart(2,'0');
  const resume = t(['이어하기','Resume']);
  const done = t(['완료','Done']);
  const again = t(['다시 하기','Replay']);
  const explain = t(['가상의 운행입니다. 실제 버스 시각과 다릅니다.','Fictional service. Times are for the game only.']);

  function link(parent,{level,game,hold},id,prefix) {
    const text = [prefix,title(level),name(game)];
    if (game!=='people') text.push(clock(hold));
    action(parent,text.join(' / '),id,()=>play(level,game,hold),true);
  }

  function index() {
    const days = levels.map(i=>summary(journal,i));
    const hero = put(root,'div','hero');
    const intro = put(hero,'div');
    put(intro,'span','kicker',t(['심야 운행 수첩','Night service log']));
    put(intro,'h3','',t(['문을 닫기 전, 한 사람이 달려옵니다','One last runner before the doors close']));
    put(intro,'p','',t(['30초를 기다리면 누구의 저녁이 바뀔까요?','Whose evening changes if you wait 30 seconds?']));
    hero.append(stopArt());
    const next = nextTrip(journal);
    if (next) {
      const draft = journal.inProgress(next.level,next.game,next.hold);
      link(row(),next,'continue',draft ? resume : t(['다음 운행','Next run']));
    } else paragraph(t(['두 시간표의 모든 실습을 마쳤습니다.','You finished every exercise on both clocks.']));
    const count = days.filter(d=>d.complete).length;
    const records = days.reduce((n,s)=>n+s.voices,0);
    const nav = row();
    action(nav,t(['운행 비교','Compare runs'])+' / '+count+' / 8','report',report);
    action(nav,t(['승객 기록','Passenger log'])+' / '+records+' / 48','voices',()=>report(true));
    action(nav,t(['나만의 실습표','My timetable']),'schedule',schedule);
    heading(t(['저녁을 고르세요','Choose an evening']));
    const list = put(root,'div','list');
    for (const i of levels) {
      const {story,covered,clocks:times,complete} = days[i];
      const partial = times.some(c=>c.drafting.length) || journal.inProgress(i,'people');
      ticket(list,'day-'+i,()=>day(i),number(i),title(i),
        names(i).map(t).join(' / '),
        [story ? clock(story.hold) : t(['선택 전','Undecided']),
          t(['실습','Labs'])+' '+covered.length+'/'+puzzles.length,
          partial ? resume : complete ? done : ''].filter(Boolean).join(' / '));
    }
    paragraph(explain);
    paragraph(t(['승객 이야기와 실습 열 가지를 마치면 그날의 운행이 완료됩니다. 어느 쪽 시간표로 풀어도 됩니다.',
      'Finish a story and ten labs to complete an evening. Either departure counts for each lab.']));
  }

  function chapter(level,hold,finished) {
    const {story,covered,complete} = summary(journal,level);
    put(root,'span','kicker',number(level)+' / '+(complete ? done : t(['실습','Labs'])+' '+covered.length+'/'+puzzles.length));
    heading(title(level));
    if (finished) {
      const msg = put(root,'div','panel');
      msg.setAttribute('role','status');
      put(msg,'strong','',name(finished)+' / '+done+' / '+clock(hold));
      if (finished==='people') put(msg,'p','',t(names(level)[story.focus]));
      const more = puzzles.find(k=>!covered.includes(k));
      const buttons = put(msg,'div','row');
      if (more) action(buttons,name(more),'next',()=>play(level,more,hold),true);
      else if (!story) action(buttons,name('people'),'next',()=>play(level,'people',false),true);
      else action(buttons,t(['다음 저녁','Next evening']),'next',()=>day((level+1)%8),true);
      if (finished!=='people') action(buttons,clock(!hold)+' / '+name(finished),'other',()=>play(level,finished,!hold));
    }
    ticket(put(root,'div','list'),'people',()=>play(level,'people',hold),'?',name('people'),t(jobs.people),
      journal.inProgress(level,'people') ? resume : story ? clock(story.hold)+' / '+again : null);
    heading(t(['두 시간표 실습','Two departure times']));
    paragraph(t(['출발만 공유하는 별도 모의 실습입니다. 실습 결과는 이야기의 결말을 바꾸지 않습니다.',
      'These simulations share a departure choice. Practising leaves your story ending intact.']));
    const toggle = row();
    for (const h of [false,true]) {
      const id = h ? 'wait' : 'now';
      const b = action(toggle,clock(h),id,()=>day(level,h,null,id));
      b.setAttribute('aria-pressed',String(h===hold));
    }
    const list = put(root,'div','list');
    puzzles.forEach((game,i)=>{
      const best = journal.record(level,game,hold);
      const status = journal.inProgress(level,game,hold) ? resume : best ? done+' / '+again : null;
      ticket(list,game,()=>play(level,game,hold),number(i),name(game),t(jobs[game]),status);
    });
    const nav = row();
    action(nav,t(['비교표 열기','Compare runs']),'report',()=>report(false,level));
    action(nav,t(['나만의 실습표','My timetable']),'schedule',schedule);
    action(nav,t(['저녁 목록','All evenings']),'home',home);
    paragraph(explain);
  }

  function compare(voices,level) {
    heading(voices ? t(['승객 기록','Passenger log']) : t(['두 운행의 기록','Both timetables']));
    paragraph(voices ?
      t(['마지막에 선택한 승객과 출발 시각을 기록합니다. 해당 저녁을 열고 다른 승객의 이야기도 들어 보세요.',
        'Each ending marks the rider and departure you chose. Reopen an evening to explore other viewpoints.']) :
      t(['각 실습의 최단 기록을 초로 표시합니다. 칸을 누르면 해당 시간표로 열립니다.',
        'Best results in seconds. Select a cell to open that timetable.']));
    const nav = row();
    action(nav,t(['운행 비교','Compare runs']),'report',()=>report(false,level)).setAttribute('aria-pressed',String(!voices));
    action(nav,t(['승객 기록','Passenger log']),'voices',()=>report(true,level)).setAttribute('aria-pressed',String(voices));
    const order = chapterOrder(level);
    if (!voices) return results(order);
    for (const i of order) {
      const box = put(root,'section','panel');
      put(box,'h3','',number(i)+' / '+title(i));
      action(box,name('people'),'story-'+i,()=>play(i,'people',false));
      const grid = columns(box);
      const story = journal.story(i);
      names(i).forEach((key,j)=>{
        put(grid,'span','',t(key));
        for (const h of [false,true]) {
          put(grid,'strong','',heard(story,h,j) ? done : '-');
        }
      });
    }
  }

  function columns(box) {
    const grid = put(box,'div','table');
    put(grid,'span');
    for (const h of [false,true]) put(grid,'strong','',clock(h));
    return grid;
  }

  function results(order) {
    const {rows,solved,paired} = overview(journal);
    const count = put(root,'p','kicker');
    count.textContent = t(['해결한 시간표','Solved timetables'])+' '+solved+'/'+(rows.length*2)+
      ' / '+t(['두 조건 모두 완료','Both clocks finished'])+' '+paired+'/'+rows.length;
    const help = put(root,'details');
    put(help,'summary','',t(['기록 읽는 법','Reading your results']));
    put(help,'p','',t(['두 조건을 모두 풀면 대기 기록에서 바로 출발 기록을 뺀 차이가 나타납니다. 음수는 기다린 쪽의 기록이 작다는 뜻입니다.',
      'Once both runs are complete, the difference is the wait result minus the immediate result. Negative means the wait result was smaller.']));
    put(help,'p','',t(['퍼즐 조건과 풀이가 다를 수 있습니다. 숫자는 각자 푼 결과이며 출발 시각만으로 생긴 효과를 뜻하지 않습니다.',
      'Puzzles and solutions may differ. These are your results. Other factors besides departure time can affect them.']));
    put(help,'p','',t(['기록이 작을수록 우선합니다. 같은 초라면 조작 횟수가 적은 기록을 보관합니다. 진행 중인 풀이는 기존 기록과 따로 보관됩니다.',
      'Lower times are kept. Fewer moves break ties. Unfinished attempts are saved separately.']));
    const menus = row();
    const choose = (label,items)=>{
      const holder = put(menus,'label','filter',label);
      const picker = put(holder,'select');
      items.forEach(([value,text])=>{put(picker,'option','',text).value=value;});
      picker.addEventListener('change',draw);
      return picker;
    };
    const game = choose(t(['실습 선택','Choose a lab']),[
      ['',t(['모든 실습','All labs'])],...puzzles.map(k=>[k,name(k)])
    ]);
    const mode = choose(t(['진행 상태','Progress']),[
      ['all',t(['전체 보기','Show all'])],
      ['active',t(['진행 중','In progress'])],
      ['open',t(['남은 시간표','Unfinished pairs'])],
      ['single',t(['한쪽만 완료','One clock finished'])],
      ['paired',t(['양쪽 완료','Both finished'])]
    ]);
    const status = put(root,'div','kicker');
    status.setAttribute('role','status');
    const list = put(root,'div');
    const sec = n=>n+t(['초',' s']);
    function draw() {
      list.replaceChildren();
      const filtered = selectLines(rows,mode.value,game.value);
      status.textContent = t(['표시 중인 실습','Labs shown'])+' '+filtered.length+' / '+rows.length;
      if (!filtered.length) {
        put(list,'p','',t(['조건에 맞는 실습이 없습니다. 다른 상태를 선택해 보세요.',
          'No labs match. Try another progress filter.']));
        return;
      }
      const sorted = order.flatMap(i=>filtered.filter(r=>r.level===i));
      const next = nextCell(sorted);
      if (next) link(put(list,'div','row'),next,'pair-next',t(['이어서 풀기','Keep playing']));
      for (const i of order) {
        const day = sorted.filter(r=>r.level===i);
        if (!day.length) continue;
        const box = put(list,'section','panel');
        put(box,'h3','',number(i)+' / '+title(i));
        const grid = columns(box);
        for (const entry of day) {
          const {game:key,cells,difference} = entry;
          const desc = put(grid,'div','unit',name(key));
          put(desc,'small','',t(measures[key]));
          if (difference!==null) {
            const sign = difference>0 ? '+' : '';
            put(desc,'small','kicker',t(['차이','Gap'])+' '+sign+sec(difference));
          }
          for (const {hold,best,draft} of cells) {
            let value = best ? sec(best.seconds) : '-';
            if (draft) value += ' / '+resume;
            const id = ['cell',i,key,Number(hold)].join('-');
            const b = action(grid,value,id,()=>play(i,key,hold));
            b.setAttribute('aria-label',[title(i),name(key),t(measures[key]),clock(hold),value].join(' / '));
          }
        }
      }
    }
    draw();
  }
  return {index,chapter,compare};
}
