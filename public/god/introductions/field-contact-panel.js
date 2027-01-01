import { cupPanel } from './field-cup-panel.js';
import { radioLobby } from './field-radio-lobby.js';
import { contactCase, readContact } from './field-contact.js';
import { radioDesk } from './field-radio.js';
import { fieldChart, letter } from './field-chart.js';

const records = new Map();
let current;

function sheetView(ui, parent, film) {
  const { add,tr } = ui;
  const sheet = add(parent,'div');
  sheet.style.cssText = 'display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;padding:8px;background:#172229;border-radius:8px';
  sheet.setAttribute('aria-label',tr('여섯 칸 인화지','Six-frame contact sheet'));
  for (const [n,[row,col]] of film.cells.entries()) {
    const frame = add(sheet,'div');
    frame.style.cssText = 'text-align:center;background:#f8e4bd;color:#273639;border:3px solid #a48260;padding:6px 0;border-radius:4px';
    frame.style.gridRow = row+1;
    frame.style.gridColumn = col+1;
    const label = add(frame,'div',letter(n));
    label.style.cssText = 'font-size:22px;font-weight:bold';
    add(frame,'div',tr((row+1)+'행 '+(col+1)+'열','R'+(row+1)+' C'+(col+1)));
  }
}

export function contactPanel(ui, root, sites, districts, district, initial) {
  const { tr,add,signal } = ui;
  current ??= initial;
  let packet = null, warning = false, confirm = false;
  const active = () => !signal.aborted && root.isConnected;
  const role = [tr('행 담당','Row reader'),tr('열 담당','Column reader')];
  const units = [tr('행','Row'),tr('열','Column')];
  const title = f => district(districts[f.area]) + ' / ' + (f.level+2) +
    tr('구간 / 필름 ',' legs / Roll ') + (f.edition+1);
  const cardText = c => {
    const position = tr(c.a+'번째','Frame '+c.a);
    if (!c.b) return position + ' / ' + (c.side ? tr((c.result+1)+'열','Column '+(c.result+1)) :
      tr((c.result+1)+'행','Row '+(c.result+1)));
    const direction = [[tr('위','above'),tr('같은 행','same row'),tr('아래','below')],
      [tr('왼쪽','left'),tr('같은 열','same column'),tr('오른쪽','right')]][c.side][c.result+1];
    return units[c.side] + ' / ' + c.a + ' → ' + c.b + ' / ' + direction;
  };
  function button(parent,key,text,run,disabled = false) {
    const b = add(parent,'button',text);
    b.type = 'button';
    b.disabled = disabled;
    b.dataset.key = key;
    b.onclick = () => {
      if (!active() || !b.isConnected) return;
      run();
      draw(key);
    };
    return b;
  }
  function choose(parent,key,label,values,value,change) {
    const sel = add(parent,'select');
    sel.setAttribute('aria-label',label);
    sel.dataset.key = key;
    values.forEach((v,i) => { add(sel,'option',v).value = i; });
    sel.value = value;
    sel.onchange = () => {
      if (!active() || !sel.isConnected) return;
      current = change(Number(sel.value));
      warning = confirm = false;
      packet = null;
      draw(key);
    };
  }
  function open(index) {
    if (!records.has(index)) {
      const film = contactCase(sites,districts,index);
      if (!film) return null;
      records.set(index,{ film,desk:radioDesk(film) });
    }
    return records.get(index);
  }
  function exchange(desk,view) {
    const box = add(root,'article');
    add(box,'strong',tr('다른 기기로 넘기기','Hand off to another device'));
    add(box,'small',tr('공개한 단서만 담습니다. 전송할 때마다 새 코드를 복사하세요. 완료 기록과 방문 도장은 옮기지 않습니다.',
      'Only public clues travel. Copy a fresh code after each call. Results and visit stamps stay here.'));
    const output = add(box,'textarea');
    output.dataset.key = 'frameCode';
    output.setAttribute('aria-label',tr('보낼 코드','Outgoing code'));
    output.readOnly = true;
    output.rows = 2;
    output.style.width = '100%';
    output.value = view.code;
    output.onfocus = () => output.select();
    const input = add(box,'textarea');
    input.rows = 2;
    input.style.width = '100%';
    input.maxLength = 80;
    input.dataset.key = 'frameInput';
    input.placeholder = tr('받은 FRAME1 코드','Incoming FRAME1 code');
    input.setAttribute('aria-label',input.placeholder);
    const controls = add(box,'nav');
    button(controls,'frameRead',tr('내용 확인','Preview'),() => {
      packet = readContact(sites,districts,input.value.trim());
      warning = !packet;
    });
    if (warning) add(box,'p',tr('코드나 코스 버전을 확인하세요.', 'Check the code and course version.'),'warn').dataset.key = 'frameInvalid';
    if (!packet) return;
    const { film,ids } = packet;
    const stored = records.get(film.index);
    const mode = stored ? stored.desk.review(packet) : 'new';
    add(box,'p',title(film) + tr(' / 전송 ',' / Calls ') + ids.length).dataset.key = 'framePreview';
    const reason = {
      old:tr('지금 기록이 더 앞서 있습니다.','Your record is further ahead.'),
      same:tr('이미 같은 기록입니다.','Already up to date.'),
      fork:tr('전송 순서가 다릅니다. 기존 기록을 유지합니다.','Calls diverge. Your record is unchanged.'),
      other:tr('다른 필름입니다.','Different film.'),
    }[mode];
    if (reason) add(box,'small',reason);
    if (!reason || (mode === 'same' && film.index !== current)) {
      button(controls,'frameApply',tr('이 기록 열기','Open this record'),() => {
        const target = open(film.index);
        if (!target) return;
        if (ids.length && mode !== 'same' && !target.desk.receive(packet)) return;
        current = film.index;
        packet = null;
      });
    }
    button(controls,'frameDismiss',tr('취소','Cancel'),() => { packet = null; });
  }

  const live = radioLobby(ui,root,sites,districts,title,role,button,draw,cardText);
  const cup = cupPanel(ui,root,sites,districts,title,cardText,button,draw);
  function draw(key) {
    if (!active()) return;
    root.replaceChildren();
    const linked = live.record();
    const playing = cup.active();
    if (playing) {
      cup.dashboard();
      if (!cup.entry()) {
        if (key) (root.querySelector('[data-key="'+key+'"]:not(:disabled)') || root.querySelector('button'))?.focus({ preventScroll:true });
        return;
      }
    }
    const record = linked || cup.entry() || open(current);
    if (!record) return add(root,'p',tr('필름을 찾지 못했습니다.','Roll unavailable.'));
    const { film,desk } = record;
    const v = desk.view();
    const heading = add(root,'h3',tr('암실 무전 / 두 장의 필름','Darkroom radio / Two negatives'));
    heading.tabIndex = -1;
    if (linked) live.banner(v);
    else if (!v.open && !playing) {
      button(root,'cupEnter',cup.label(),cup.enter);
      live.lobby(film);
      if (key?.startsWith('radio') && key !== 'radioLeave') {
        root.querySelector('[data-key="radioLobby"]').open = true;
      }
      const nav = add(root,'nav');
      choose(nav,'frameArea',tr('촬영 지역','District'),districts.map(d => district(d)),film.area,
        n => 9*n + current%9);
      choose(nav,'frameLevel',tr('구간 수','Legs'),[2,3,4].map(n => n+tr('구간',' legs')),film.level,
        n => film.area*9+n*3+film.edition);
      choose(nav,'frameEdition',tr('필름','Roll'),[1,2,3].map(n => tr('필름 ','Roll ')+n),film.edition,
        n => film.area*9+film.level*3+n);
      const finished = [...records.values()].filter(r => r.desk.view().best).length;
      add(root,'small',tr('협동 완료 ','Pair completions ') + finished + ' / '+districts.length*9 +
        tr(' / 새로고침 전까지',' / Until reload'));
    }
    add(root,'p',tr('A에서 출발합니다. 첫 번째 사진은 A 다음 장소입니다. 같은 장소는 다시 쓰지 않습니다. 화살표는 앞 사진에서 뒷사진으로 이동한 방향입니다.',
      'Start at A. Frame 1 is the stop after A. Never repeat a stop. Arrows compare consecutive frames on the sheet.'));
    sheetView(ui,root,film);
    const report = add(root,'article');
    add(report,'strong',tr('후보 경로 ','Possible routes ')+v.remaining+
      tr(' / 전송 ',' / Calls ')+v.publicCards.length+tr(' / 최단 ',' / Minimum ')+v.optimum).dataset.key = 'frameStats';
    for (const { card,before,after } of v.publicCards) {
      add(report,'div',cardText(card)+' ('+before+' → '+after+')');
    }
    if (v.side !== undefined) {
      add(root,'strong',title(film)+' / '+role[v.side]).dataset.key = 'frameRole';
      if (linked && !v.mine) return;
      if (!v.open) {
        if (!linked) add(root,'p',tr('해당 담당자에게 기기를 넘기세요. 후보를 줄일 수 없으면 차례가 자동으로 넘어갑니다.',
          'Pass to this reader. A turn is skipped if no clue can narrow the routes.'));
        button(root,'frameReveal',tr('내 단서만 보기','Reveal my clues'),() => desk.reveal());
      } else {
        add(root,'small',tr('전송할 단서 하나를 고르세요. 숫자는 공개 후 남는 후보 수입니다.',
          'Choose one clue to send. Counts show routes left after the call.'));
        const nav = add(root,'nav');
        for (const { card,count,useful } of v.privateCards) {
          const b = button(nav,'frameSend'+card.id,cardText(card)+' / '+count+(playing ? ' / '+cup.cost(card) : ''),() => {
            packet = null;
            warning = confirm = false;
            desk.send(card.id);
          },!useful);
          if (v.recommendation === card.id) {
            b.textContent = '★ '+b.textContent;
            b.dataset.advice = 'yes';
          }
        }
        if (!playing) button(root,'frameAdvice',tr('최단 전송 힌트','Suggest a shortest call'),() => desk.advise(),
          v.recommendation !== null);
        button(root,'frameCover',tr('단서 가리기','Hide clues'),() => desk.cover());
      }
    } else {
      if (linked && !v.connected && !v.done) return;
      add(root,'p',v.done ? tr('필름 복원 성공','Film restored') :
        tr('공개 단서로 A 다음 장소를 순서대로 고르세요.','Use the calls to select each stop after A.'),
      v.done ? 'ok' : '').dataset.key = v.done ? 'frameDone' : 'frameSolve';
      fieldChart(root,tr,film.course,{ draft:v.draft, visits:v.done ? v.draft.length : 0, route:v.done });
      add(root,'strong',v.draft.map(letter).join(' → '));
      add(root,'small',tr('제출 ','Attempts ')+v.attempts+tr(' / 힌트 ',' / Hints ')+v.hints);
      const nav = add(root,'nav');
      if (v.done) {
        add(root,'p',tr('최고 기록 ','Best calls ')+v.best+(v.best === v.optimum ? tr(' / 최단 달성',' / Optimal') : ''));
        if (playing) cup.next(nav);
        else if (!linked) button(nav,'frameNext',tr('다음 필름','Next roll'),() => {
          current = (current+1)%(districts.length*9);
          packet = null;
          warning = confirm = false;
        });
      } else {
        if (v.draft.length < film.level+3) for (let n = 1; n <= 5; n++) {
          if (!v.draft.includes(n)) button(nav,'framePick'+n,letter(n),() => desk.place(n));
        }
        button(nav,'frameBack',tr('한 곳 지우기','Undo stop'),() => desk.erase(),v.draft.length === 1);
        button(nav,'frameVerify',tr('인화하기','Develop'),() => desk.verify(),
          !!v.mistake || v.draft.length !== film.level+3);
        if (v.mistake) add(root,'p',tr('이 단서와 맞지 않습니다. ','Conflicting clue ')+cardText(v.mistake),'warn');
      }
    }
    if (!linked && !playing && !v.open) {
      exchange(desk,v);
      if (v.publicCards.length) {
        if (!confirm) button(root,'frameRetry',tr('다시 시작','Restart'),() => { confirm = true; });
        else {
          button(root,'frameReset',tr('전송 지우고 다시 시작','Clear calls and restart'),() => {
            desk.restart();
            packet = null;
            warning = confirm = false;
          });
          button(root,'frameCancel',tr('계속하기','Keep playing'),() => { confirm = false; });
        }
      }
    }
    if (key) (root.querySelector('[data-key="'+key+'"]:not(:disabled)') || heading).focus({ preventScroll:true });
  }
  // This panel can be detached by another notebook tab without a
  // separate close event. Always return behind the privacy screen.
  open(current)?.desk.cover();
  draw();
}
