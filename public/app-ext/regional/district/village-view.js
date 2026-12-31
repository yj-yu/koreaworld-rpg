import { regions } from './village-index.js';
import { journeys,localities } from './rural-service.js';

const tr = text=>globalThis.__i18n?.tr?.(text) ?? text;
const escape = text=>text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const nav = html=>'<nav class=kr>'+html+'</nav>';
const tag = text=>'<b>'+text+'</b>';
const days = {1:'평일',2:'토요일',4:'일요일과 공휴일'};
const pin = ([name,x,z],label)=>[name,label,'p',x,z];

function button(action,label,pressed) {
  const state = pressed===undefined?'':' aria-pressed="'+pressed+'"';
  return '<button data-region="district:village:'+action+'"'+state+'>'+(pressed?'✓ ':'')+label+'</button>';
}

// Each translated name is its own span. Keep names and arrows in one text
// flow instead of making each span compete for space as a separate flex item.
function row(action,label) {
  return '<button data-region="district:village:'+action+'" style="grid-column:1/-1;display:block;overflow-wrap:anywhere">'+label+'</button>';
}

function pages(at,total,step) {
  if (total<=step) return '';
  const range = step===1?at+1:(at+1)+' - '+Math.min(at+step,total);
  return nav((at?button('prev',tr('이전')):'')+tag(range+' / '+total)+
    (at+step<total?button('next',tr('다음')):''));
}

function villages(s,name) {
  const filters = nav([1,2,4].map(day=>button('day'+day,tr(days[day]),s.day===day)).join('')+
    button('pairs',tr('양방향만'),s.pairs));
  const choices = localities(s);
  if (!choices.length) return filters+'<p role=status>'+tr('선택한 조건에 해당하는 운행 정보가 없습니다.')+'</p>';
  return filters+nav(choices.slice(s.at,s.at+6).map(({id,both})=>
    row('name'+id,name(s.pack.names[id][0])+(both?'<small>'+tr('양방향')+'</small>':''))).join(''))+
    pages(s.at,choices.length,6)+'<p>'+tr('양방향은 같은 요일 구분에 오가는 노선이 있다는 뜻입니다. 당일 귀가를 보장하지 않습니다.')+'</p>';
}

function connections(s,name) {
  // Journey order matches destinations, and retains the actual one-way direction.
  const links = new Map();
  const local = name(s.pack.names[s.index][0]);
  for (const {leg,both,out} of journeys(s)) {
    const id = leg[0];
    if (links.has(id)) continue;
    const [label,,,,town] = s.pack.targets[id];
    const remote = name(town)+' '+name(label);
    const route = both?local+' ↔ '+remote:out?local+' → '+remote:remote+' → '+local;
    const direction = both?tr('양방향'):tr('한 방향만 확인됨');
    links.set(id,row('target'+id,route+'<small>'+direction+'</small>'));
  }
  return nav([...links.values()].slice(s.at,s.at+6).join(''))+pages(s.at,links.size,6);
}

function detail(s,name) {
  const {pack} = s, trips = journeys(s);
  const {leg,both,out} = trips[s.at];
  const [target,,line,a,b,next,,count] = leg;
  const start = pack.stops[a], end = pack.stops[b], other = pack.targets[target];
  const local = name(s.town)+' '+name(pack.names[s.index][0]);
  const remote = name(other[4])+' '+name(other[0]);
  const route = out?local+' → '+remote:remote+' → '+local;
  const notes = escape(pack.lines[line][0])+' / '+tr('정류장 수')+' '+count+
    '<br>'+tr('승차 후 첫 정류장')+' '+name(pack.stops[next][0]);
  const direction = both?row('reverse',tr('반대편 운행 보기')):tag(tr('반대편 운행 미확인'));
  return {
    head:nav(tag(route)+tag(notes))+nav(direction)+pages(s.at,trips.length,1),
    rows:[pin(start,'승차 정류장'),pin(end,'하차 정류장')]
  };
}

export const provinces = [...new Set(regions.map(([area])=>area.split(' ')[0]))];
export function render(s,name=escape) {
  const head = text=>nav(button('up',tr('뒤로'))+tag(text));
  if (!s.province) return {
    head:nav('<button data-region="district:open">'+tr('뒤로')+'</button>'+tag(tr('마을 간 직행버스')))+
      nav(provinces.map((p,i)=>row('province'+i,name(p))).join(''))+
      '<p>'+tr('마을 정류장 사이를 환승 없이 오가는 버스를 찾습니다.')+'</p>'
  };
  if (!s.region) return {
    head:head(name(s.province))+nav(regions.map(([area],i)=>
      area.split(' ')[0]===s.province?row('area'+i,name(area)):'').join(''))
  };
  const [area,towns] = s.region;
  if (!s.pack) return {head:head(name(area))+nav(towns.map(([t],i)=>row('town'+i,name(t))).join(''))};
  const body = s.index===null?{head:villages(s,name)}:s.target===undefined?{head:connections(s,name)}:detail(s,name);
  const day = s.index===null?'':' / '+tr(days[s.day]);
  return {
    head:head(name(area)+' / '+name(s.town)+day)+body.head+
      '<p>'+tr('마을 이름은 정류장 표기입니다. 실제 운행과 다를 수 있습니다.')+'</p>'+
      '<small>'+tr('국토교통부 TAGO / 지자체 버스 자료 / SGIS')+' (data.go.kr 15067528)</small>',
    rows:body.rows??[]
  };
}
