import { keepRadio, radioRecovery } from './field-radio-recovery-panel.js';
import { blockLink } from '../../online/block-room.js';
import { contactCase } from './field-contact.js';
import { radioOffers } from './field-radio-wire.js';
import { radioRoom } from './field-radio-room.js';

const results = new Map();
const deskMethods = ['cover','reveal','advise','send','place','erase','verify'];

export function radioLobby(ui,root,sites,districts,title,role,button,redraw,cardText) {
  const { add,tr,signal } = ui;
  let table = null, timer, record, connection, last, failed = false;
  function stop() {
    clearInterval(timer);
    if (table) keepRadio(record.film,table.view());
    table?.close();
    table = record = connection = null;
  }
  signal.addEventListener('abort',stop,{ once:true });
  function digest(v) {
    return [v.code,v.connected,v.taken,v.closed,v.confirmed,v.conflict,v.done,v.open].join('/');
  }
  function update() {
    if (!root.isConnected || signal.aborted || !table) return stop();
    if (blockLink() !== connection) table.close();
    table.poll();
    const v = table.view();
    if (v.closed) clearInterval(timer);
    if (digest(v) !== last) redraw();
  }
  function start(film,room,offer,resume = null) {
    const link = blockLink();
    const session = radioRoom(link,film,room,offer,resume);
    failed = !session;
    if (!session) return;
    recovery.clear();
    connection = link;
    table = session;
    const desk = { view:table.view };
    for (const method of deskMethods) desk[method] = arg => session.act(method,arg);
    record = { film,desk };
    timer = setInterval(update,350);
  }

  const recovery = radioRecovery(ui,sites,districts,title,role,button,cardText,start);
  function lobby(film) {
    const link = blockLink();
    const panel = add(root,'details');
    panel.dataset.key = 'radioLobby';
    const header = tr('함께하기에서 무전 연결','Connect via Together');
    add(panel,'summary',header);
    add(panel,'p',tr('같은 함께하기 방에서 한 사람은 행 담당으로 시작하고 다른 사람은 열 담당으로 참여하세요. 양쪽 모두 경로를 맞혀야 합니다.',
      'In the same Together room, one reader hosts rows and the other joins columns. Both must solve the roll.'));
    add(panel,'small',tr('다른 탭으로 이동하거나 수첩을 닫으면 연결이 끝납니다. 전송한 단서는 방 안에 공개됩니다.',
      'Leaving the tab or closing the notebook ends the link. Broadcast clues are public in the room.'));
    add(panel,'small',tr('함께 복원한 필름 ','Rolls solved together ')+results.size+tr(' / 새로고침 전까지',' / Until reload'));
    const nav = add(panel,'nav');
    button(nav,'radioRefresh',tr('방 새로고침','Refresh tables'),() => { failed = false; });
    if (failed) add(panel,'p',tr('방 정보가 바뀌었습니다. 다시 선택하세요.','The table changed. Try again.'),'warn');
    if (!link || link.token) {
      add(panel,'p',!link ? tr('먼저 함께하기에 접속하세요.','Join Together first.') :
        tr('진행 중인 통신 놀이를 종료하세요.','Finish your other linked game first.'));
      return;
    }
    button(nav,'radioHost',tr('행 담당으로 시작','Host as row reader'),() =>
      start(film,Math.floor(Math.random()*2048),null));
    const offers = radioOffers(link);
    for (const [i,offer] of offers.slice(0,12).entries()) {
      const other = contactCase(sites,districts,offer.frame.index);
      if (!other || other.stamp%1024 !== offer.frame.stamp) continue;
      if (offer.frame.calls) {
        recovery.resumeButton(panel,other,offer,i);
        continue;
      }
      button(panel,'radioJoin'+i,tr('열 담당 참여 ','Join columns ')+
        '#'+offer.frame.room+' / '+title(other),() => start(other,offer.frame.room,offer));
    }
    recovery.draw(panel);
    if (offers.length > 12) add(panel,'small',tr('처음 12개 방만 표시합니다.','Showing the first 12 tables.'));
  }

  function banner(v) {
    last = digest(v);
    const panel = add(root,'article');
    const { film } = record;
    add(panel,'strong','#'+v.room+' / '+title(film)+' / '+role[v.reader]);
    const line = v.complete ? tr('두 사람 모두 복원했습니다.','Both readers restored the film.') :
      v.closed ? tr('통신 연결이 종료되었습니다.','Connection closed.') :
      v.taken ? tr('다른 사람이 먼저 참여했습니다.','Another reader joined first.') :
      v.conflict ? tr('전송 순서가 달라 새 기록을 보류했습니다.','Conflicting calls ignored.') :
      !v.connected ? tr('상대의 연결을 기다립니다.','Waiting for the other reader.') :
      v.done ? tr('내 답을 확인했습니다. 상대의 답을 기다립니다.','Your route is correct. Waiting for the other answer.') :
      v.side === undefined ? tr('각자 경로를 입력하세요.','Each reader must enter the route.') :
      v.mine ? tr('내가 전송할 차례입니다.','Your turn to call.') : tr('상대가 전송할 차례입니다.','Waiting for a call.');
    const status = add(panel,'p',line,v.complete ? 'ok' : '');
    status.dataset.key = v.complete ? 'radioBoth' : v.connected ? 'radioLinked' : 'radioWaiting';
    status.setAttribute('role','status');
    if (v.complete) {
      const best = Math.min(results.get(film.index) ?? Infinity,v.publicCards.length);
      results.set(film.index,best);
      keepRadio(film,v);
      add(panel,'small',tr('협동 최소 전송 ','Best together ')+best);
    }
    button(panel,'radioLeave',tr('무전 종료','Leave radio'),stop);
    if (v.publicCards.length) {
      const label = tr('공개 단서 복사 / 코드 모드에서 이어하기','Copy public calls to continue in code mode');
      add(panel,'small',label);
      const out = add(panel,'textarea');
      out.setAttribute('aria-label',label);
      out.dataset.key = 'radioBackup';
      out.style.width = '100%';
      out.readOnly = true;
      out.value = v.code;
      out.onfocus = () => out.select();
    }
  }
  return { lobby,banner,record:() => record };
}
