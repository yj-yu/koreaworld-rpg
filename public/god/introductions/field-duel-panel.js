import { fieldChart, letter } from './field-chart.js';
import { duel, duelTable, readDuel } from './field-duel.js';
import { duelReview } from './field-duel-review.js';

let match, replay, invalid = false;
const line = path => path.map(letter).join(' → ');

function chart(card,tr,sheet,path) {
  fieldChart(card,tr,sheet,{ draft:path,visits:0,route:false });
}

export function duelPanel(ui,root,sites,districts,district,initial,clue) {
  const { add,tr,signal } = ui;
  const names = {
    scout:tr('컴퓨터 / 정찰가','CPU / Scout'),
    analyst:tr('컴퓨터 / 분석가','CPU / Analyst'),
    pair:tr('두 사람 / 한 기기','Two players / One device'),
  };
  const title = sheet => district(districts[sheet.area])+' / '+sheet.legs+tr('구간',' legs')+' / '+sheet.unit+' m';
  const person = (mode,i) => i === 1 && mode !== 'pair' ? names[mode] : tr('탐정 ','Player ')+(i+1);
  const units = n => n+tr('칸',' ink');
  const kind = col => (col.leg+1)+'. '+({
    bearing:tr('방위','Bearing'),range:tr('거리','Range'),turn:tr('회전','Turn'),
  })[col.kind];
  let pending = false, selection = 0, forecast = -1;
  const live = () => !signal.aborted && root.isConnected;
  function button(parent,key,label,run,disabled = false) {
    const b = add(parent,'button',label);
    b.dataset.key = key;
    b.type = 'button';
    b.disabled = disabled;
    b.onclick = () => {
      if (b.disabled || !live() || !root.contains(b)) return;
      run();
      paint(key);
    };
    return b;
  }
  function input(parent,key,label,value) {
    const node = add(parent,'input');
    node.dataset.key = key;
    node.setAttribute('aria-label',label);
    node.style.cssText = 'width:100%;box-sizing:border-box;font-size:16px';
    node.maxLength = 151;
    if (value) {
      node.readOnly = true;
      node.value = value;
      node.onclick = () => node.select();
    } else node.placeholder = 'DUEL1-…';
    return node;
  }
  function start(table,mode) {
    const cpu = Math.floor(Math.random()*table.routes.length);
    match = { table,run:duel(table,mode,cpu) };
    replay = null;
    selection = 0;
    forecast = -1;
    pending = invalid = false;
  }
  function lobby() {
    const table = duelTable(initial);
    if (!table) return add(root,'p',tr('출제에서 다른 설정을 고르세요.','Choose another setup in Design.'));
    const card = add(root,'article');
    add(card,'strong',title(initial));
    add(card,'p',tr('각자 숨길 경로를 정하고 상대의 경로를 찾아냅니다. 번갈아 단서를 하나씩 사서 후보를 하나로 좁히세요.',
      'Each detective hides one trail. Take turns buying clues until you have identified the other trail.'));
    add(card,'p',tr('둘 다 찾으면 쓴 잉크가 적은 쪽이 이깁니다. 동점이면 질문이 적은 쪽이 이깁니다. 먼저 찾아도 상대는 계속 조사합니다.',
      'Once both trails are known, least ink wins. Fewer questions break ties. Finishing first does not stop the other detective.'));
    add(card,'small',tr('출제 탭의 지역, 구간 수와 눈금을 사용합니다. 단서로 구별할 수 없는 경로는 제외했습니다. 후보 ',
      'Uses the district, legs and scale from Design. Indistinguishable trails are excluded. Candidates ')+table.routes.length);
    chart(card,tr,initial,[0]);
    add(card,'small',tr('정찰가는 비용 대비 평균 후보 감소량을, 분석가는 최악의 경우에 필요한 총 잉크를 기준으로 고릅니다.',
      'Scout maximizes expected eliminations per ink. Analyst minimizes the worst remaining ink cost.'));
    const nav = add(card,'nav');
    for (const mode of ['pair','scout','analyst']) {
      button(nav,'duelStart'+mode,names[mode],() => start(table,mode));
    }
    add(card,'small',tr('새로고침하면 대전이 사라집니다. 완료 후 코드를 복사하면 복기할 수 있습니다.',
      'Reload clears the match. Copy the finished code to review later.'));
    const box = add(root,'article');
    const field = input(box,'duelInput',tr('대전 복기 코드','Duel replay code'));
    button(box,'duelLoad',tr('기록 검증 후 복기','Verify and review'),() => {
      const checked = readDuel(sites,districts,field.value);
      invalid = !checked;
      if (checked) replay = { ...checked,side:0,step:0 };
    });
    if (invalid) add(box,'p',tr('이 지도에서 끝까지 재현할 수 없는 기록입니다.',
      'This record could not be replayed on the current map.')).dataset.key = 'duelInvalid';
  }
  function browse(card,sheet,paths,choosing) {
    const index = selection < paths.length ? selection : 0;
    const path = paths[index];
    const nav = add(card,'nav');
    button(nav,'duelPrev','◀ '+tr('이전','Previous'),() => {
      selection = (index+paths.length-1)%paths.length;
    });
    const select = add(nav,'select');
    select.dataset.key = 'duelPick';
    select.setAttribute('aria-label',tr('경로 살피기','Browse routes'));
    select.style.maxWidth = '100%';
    for (const [i,row] of paths.entries()) add(select,'option',(i+1)+' / '+line(row)).value = i;
    select.value = index;
    select.onchange = () => {
      if (!live() || !root.contains(select) || select.selectedIndex < 0) return;
      selection = select.selectedIndex;
      paint('duelPick');
    };
    button(nav,'duelNext',tr('다음','Next')+' ▶',() => { selection = (index+1)%paths.length; });
    add(card,'strong',(choosing ? tr('숨길 경로 ','Hide ') : tr('남은 후보 ','Candidate '))+
      (index+1)+' / '+paths.length+'  '+line(path)).dataset.key = 'duelRoute';
    chart(card,tr,sheet,path);
    return index;
  }
  function secret(v,table,run) {
    const card = add(root,'article');
    add(card,'p',tr('상대가 보지 않을 때 경로를 고르세요. 두 사람이 같은 경로를 선택해도 됩니다.',
      'Pick a trail in private. Both players may choose the same route.'));
    const pick = browse(card,table.sheet,table.routes.map(row => row.path),true);
    button(card,'duelSeal',tr('이 경로 봉인','Seal trail'),() => {
      run.choose(v.version,pick);
      selection = 0;
    });
  }
  function investigate(v,table,run) {
    const { sheet } = table;
    const card = add(root,'article');
    add(card,'strong',tr('사용한 잉크 ','Spent ')+units(v.paid)+tr(' / 후보 ',' / Candidates ')+v.candidates.length)
      .dataset.key = 'duelStats';
    if (v.opponentFinished) add(card,'small',tr('상대는 조사를 마쳤습니다. 끝까지 진행하세요.',
      'Your opponent has finished. Continue your investigation.'));
    for (const h of v.history) {
      add(card,'div',clue(tr,sheet,h.column,h.value)+' / '+h.before+' → '+h.after+' / '+units(h.cost));
    }
    add(card,'small',tr('질문을 미리 살펴보고 하나를 구매하세요. 회전은 직전 방위 기준입니다.',
      'Preview a question, then buy one. Turns are relative to the previous compass bearing.'));
    const nav = add(card,'nav');
    for (const q of v.questions) {
      const text = kind(sheet.columns[q.column])+' / '+units(q.cost);
      button(nav,'duelQ'+q.column,text,() => { forecast = q.column; })
        .setAttribute('aria-pressed',String(forecast === q.column));
    }
    const choice = v.questions.find(q => q.column === forecast);
    if (choice) {
      const box = add(card,'article');
      add(box,'strong',tr('가능한 답과 남을 후보 수','Possible answers and remaining counts'));
      for (const { value,count } of choice.histogram) {
        add(box,'div',clue(tr,sheet,choice.column,value)+' → '+count);
      }
      button(box,'duelBuy',tr('질문 확정 / ','Buy clue / ')+units(choice.cost),() => {
        run.ask(v.version,choice.column);
        forecast = -1;
        selection = 0;
      });
    }
    browse(card,sheet,v.candidates,false);
  }
  function paint(focus) {
    if (!live()) return;
    root.replaceChildren();
    const heading = add(root,'h3',tr('추적 대전','Detective duel'));
    heading.tabIndex = -1;
    if (match && !replay) {
      const v = match.run.view();
      if (v.phase === 'end') replay = { table:match.table,report:v.report,side:0,step:0 };
    }
    if (replay) {
      duelReview({ tr,root,add,button,input,clue,title,person,units,kind,chart,line },replay);
      const nav = add(root,'nav');
      button(nav,'duelRematch',tr('같은 설정으로 재대결','Rematch'),() => start(replay.table,replay.report.mode));
      button(nav,'duelExit',tr('대전 목록','Duel lobby'),() => { match = replay = null; });
    } else if (!match) lobby();
    else {
      const { table,run } = match;
      const v = run.view();
      add(root,'strong',title(table.sheet)+' / '+person(v.mode,v.turn));
      if (pending) {
        add(root,'p',tr('현재 대전을 끝낼까요?','End the current match?'));
      } else if (v.covered) {
        add(root,'p',v.mode === 'pair' ? tr('해당 탐정에게 기기를 건네고 혼자 화면을 열어 주세요.',
          'Pass the device to this detective. Open the screen in private.') :
          tr('준비되면 조사를 시작하세요.','Open when ready.'));
        button(root,'duelOpen',tr('화면 열기','Reveal'),() => { run.reveal(v.version); });
      } else {
        button(root,'duelCover',tr('화면 가리기','Conceal'),() => {
          run.cover();
          selection = 0;
          forecast = -1;
        });
        if (v.phase === 'choose') secret(v,table,run);
        else investigate(v,table,run);
      }
      if (pending) {
        button(root,'duelQuit',tr('대전 포기 확정','Confirm forfeit'),() => {
          match = null;
          pending = false;
        });
        button(root,'duelKeep',tr('계속하기','Continue'),() => { pending = false; });
      } else button(root,'duelStop',tr('포기','Forfeit'),() => {
        run.cover();
        pending = true;
        selection = 0;
        forecast = -1;
      });
    }
    if (focus) {
      const next = root.querySelector('[data-key="'+focus+'"]');
      (next ?? heading).focus({preventScroll:true});
      if (!next) heading.scrollIntoView({block:'nearest'});
    }
  }
  signal.addEventListener('abort',() => { match?.run.cover(); },{ once:true });
  paint();
}
