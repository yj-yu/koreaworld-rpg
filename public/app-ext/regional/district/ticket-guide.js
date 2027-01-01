import { routes } from './ticket-routes.js';
import { resolveTrip } from './ticket-course.js';
import { advanceBook,readBook,stations } from './ticket-progress.js';
import { walker,ticketSnapshot,saveTickets } from './ticket-player.js';

const tr = s=>globalThis.__i18n?.tr?.(s) ?? s;
const escape = s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const nav = html=>'<nav class=kr>'+html+'</nav>';
const button = (key,label)=>'<button data-region="district:rural:ticket'+key+'">'+label+'</button>';
const pin = ([name,x,z],label)=>[name,tr(label),'p',x,z];
// A map pin closes the directory. Keep only the preview identity in this tab.
// The preview never counts as progress and must not retain an entire town.
const previewKey = 'seoulworld-rpg.rural-preview.v1';
const identity = r=>[r.station,r.town,r.village].join('/');
function remember(route) {
  try {
    if (route) sessionStorage.setItem(previewKey,identity(route));
    else sessionStorage.removeItem(previewKey);
  } catch { /* Storage is optional for browsing. */ }
}
function recent() {
  try {
    const value = sessionStorage.getItem(previewKey);
    return value ? routes.findIndex(r=>identity(r)===value) : -1;
  } catch { return -1; }
}
const messages = {
  started:'여행을 시작했습니다. 마을에서 도장을 찍으세요.',
  visited:'마을 도장을 받았습니다. 역 근처 귀환 정류장으로 돌아가세요.',
  earned:'왕복을 마쳤습니다. 기념 승차권을 받았습니다.',
  far:'표시된 지점에서 45m 안으로 이동하세요.',
  busy:'진행 중인 여행이 있습니다.',
  invalid:'수첩을 다시 열어 주세요.',
  cancelled:'진행 중인 여행을 취소했습니다.',
  owned:'이미 받은 승차권입니다.',
  walk:'걸어서 방문해야 합니다.',
  storage:'저장하지 못했습니다. 다시 시도하세요.',
  unavailable:'오늘은 양방향 운행을 확인할 수 없습니다.'
};

function collection(book,name) {
  const earned = stations.filter(s=>book.earned.includes(s));
  const cards = earned.map(s=>'<b>✓ '+name(s)+'</b>').join('');
  const complete = earned.length===stations.length;
  return nav('<b>'+tr('기념 승차권')+' '+earned.length+'/'+stations.length+'</b>'+cards)+
    (complete?'<p>'+tr('모든 역의 기념 승차권을 모았습니다.')+'</p>':'');
}

function choices(book,name) {
  let html = '<p>'+tr('역에서 출발해 마을과 귀환 정류장을 차례로 방문하세요. 이동 방법은 자유입니다.')+'</p>';
  const id = recent();
  if (id>=0 && !book.earned.includes(routes[id].station)) {
    const route = routes[id];
    html += nav(button('route'+id,tr('최근 본 코스')+' '+name(route.station)+' → '+name(route.village)));
  }
  for (const station of stations) {
    if (book.earned.includes(station)) continue;
    let links = '';
    routes.forEach((r,i)=>{
      if (r.station===station) links += button('route'+i,name(r.village));
    });
    html += nav('<b>'+name(station)+'</b>'+links);
  }
  return html;
}

function itinerary(trip,step,name,confirm) {
  const {station,board,line,next,village,returnBoard,returnLine,back} = trip;
  const returning = step==='return';
  const action = !step ? button('start',tr('역에서 출발')) :
    returning ? button('finish',tr('귀환 도장 찍기')) : button('stamp',tr('마을 도장 찍기'));
  const cancel = step ? button('cancel',tr('여행 취소')) : '';
  const controls = confirm ? button('keep',tr('계속 여행하기'))+button('confirm',tr('취소 확정')) : action+cancel;
  const ride = returning ? tr('돌아오는 버스')+' '+name(returnLine)+' / '+name(returnBoard[0])+' → '+name(back[0]) :
    tr('가는 버스')+' '+name(line)+' / '+name(board[0])+' → '+name(village[0])+
    '<br>'+tr('다음 정류장')+' '+name(next);
  const point = returning ? back : step ? village : station;
  const rows = returning ? [pin(back,'귀환 정류장'),pin(returnBoard,'승차 정류장')] :
    [pin(village,'마을 도착'),pin(board,'승차 정류장')];
  if (!step) rows.unshift(pin(station,'출발역'));
  // Several station buildings and bus stops share a name but lie outside
  // one another's stamp radius. Use the same target as the first map pin.
  const player = walker();
  const metres = player ? Math.ceil(Math.hypot(point[1]-player.x,point[2]-player.z)) : null;
  const distance = metres===null ? '' : ' ('+metres+' m)';
  const destination = rows[0][1];
  rows[0][1] = '★ '+destination;
  return {
    head:nav('<b>'+(returning?3:step?2:1)+'/3 ★ '+destination+' '+name(point[0])+distance+'</b>')+
      '<p>'+tr('각 지점에서 45m 안에 걸어서 들어온 뒤 수첩을 열고 도장을 찍으세요.')+'</p>'+
      nav(controls)+'<p>'+ride+'<br>'+tr('안내 노선과 실제 운행은 다를 수 있습니다.')+'</p>',
    rows
  };
}

// Compare the saved itinerary without serializing the two snapshots per tap.
function samePin(a,b) {
  return Array.isArray(a) && a.length===3 && a[0]===b[0] && a[1]===b[1] && a[2]===b[2];
}
function sameTrip(a,b) {
  return Object.keys(a).length===Object.keys(b).length &&
    a.area===b.area && a.town===b.town && a.line===b.line &&
    a.returnLine===b.returnLine && a.next===b.next &&
    samePin(a.station,b.station) && samePin(a.board,b.board) && samePin(a.village,b.village) &&
    samePin(a.returnBoard,b.returnBoard) && samePin(a.back,b.back);
}

export async function ticketGuide(key,{previous,signal,enN: name=escape},load,day) {
  const prev = previous?.ticket;
  const snapshot = ticketSnapshot();
  let book = readBook(snapshot?.book);
  let trip = book.active?.trip, status, confirm = false;
  if (key.startsWith('route')) {
    const id = Number(key.slice(5));
    if (!prev || key!=='route'+id || !routes[id]) throw Error('Invalid ticket route');
    if (book.active) return ticketGuide('book',{signal,enN:name},load,day);
    trip = await resolveTrip(routes[id],day,load,signal);
    if (!trip) status = 'unavailable';
    else remember(routes[id]);
  } else if (key!=='book') {
    // A stale page must never stamp or cancel another trip.
    const step = book.active?.step;
    if (!prev?.trip || prev.step!==step || prev.run!==book.active?.run ||
        (step && !sameTrip(prev.trip,trip)))
      return ticketGuide('book',{signal,enN:name},load,day);
    if (!step) trip = prev.trip;
    if (key==='cancel' && step) confirm = true;
    else if (key!=='keep' || !prev.confirm) {
      const action = key==='confirm' && prev.confirm ? 'cancel' :
        key==='start' && !step ? 'start' :
        (key==='stamp' && step==='village' || key==='finish' && step==='return') ? 'visit' : null;
      if (!action) throw Error('Invalid ticket action');
      const player = walker();
      if (!player && action!=='cancel') status = 'walk';
      else {
        const result = advanceBook(book,trip,player,action);
        status = result.status;
        if (['started','visited','earned','cancelled'].includes(status)) {
          if (saveTickets(result.book,snapshot)) {
            if (status==='started') remember(null);
            book = result.book;
            trip = book.active?.trip;
          } else status = 'storage';
        }
      }
    }
  }
  const step = book.active?.step;
  const back = trip && !step ? button('book',tr('뒤로')) :
    '<button data-region="district:rural:open">'+tr('뒤로')+'</button>';
  const view = trip ? itinerary(trip,step,name,confirm) : {head:choices(book,name),rows:[]};
  return {
    ticket:{trip,step,confirm,run:book.active?.run},rows:view.rows,
    head:nav(back+'<b>'+tr('역과 마을 왕복 수첩')+'</b>')+
      (status?'<p role=status>'+tr(messages[status])+'</p>':'')+
      view.head+collection(book,name)+
      '<small>TAGO / data.go.kr (15012894) / © OpenStreetMap contributors (ODbL)</small>'
  };
}