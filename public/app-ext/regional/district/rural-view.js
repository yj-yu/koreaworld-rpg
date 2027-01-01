import { regions } from './rural-index.js';
import { destinations,localities,journeys } from './rural-service.js';

const tr = text=>globalThis.__i18n?.tr?.(text) ?? text;
const escape = s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const kinds = ['터미널','기차역','전통시장'];
const nav = html=>'<nav class=kr>'+html+'</nav>';
function button(action,name,selected) {
  const flag = selected===undefined?'':' aria-pressed="'+selected+'"';
  // Keep a translated place, its Korean name and its direction in one flow.
  // Each span otherwise competes with the arrow as a separate flex item.
  const wide = globalThis.__i18n?.on && (action.startsWith('name') || action.startsWith('target'));
  const layout = wide?' style="grid-column:1/-1;display:block;overflow-wrap:anywhere"':'';
  return '<button data-region="district:rural:'+action+'"'+flag+layout+'>'+(selected?'✓ ':'')+name+'</button>';
}
const tag = text=>'<b>'+text+'</b>';
const pin = ([name,x,z],label)=>[name,label,'p',x,z];
const empty = ()=>'<p role=status>'+tr('선택한 조건에 해당하는 운행 정보가 없습니다.')+'</p>';

function filters(s) {
  return nav(button('day1',tr('평일'),s.day===1)+button('day2',tr('토요일'),s.day===2)+
    button('day4',tr('일요일과 공휴일'),s.day===4)+button('pairs',tr('양방향만'),s.pairs)+
    button('strict',tr('시각과 횟수 추정 제외'),s.strict))+
    nav(button('all',tr('전체'),s.kind===null)+
      button('kind0',tr(kinds[0]),s.kind===0)+button('kind1',tr(kinds[1]),s.kind===1)+
      button('kind2',tr(kinds[2]),s.kind===2));
}

function pages(i,n,step) {
  if (n<=step) return '';
  return nav((i>0?button('prev',tr('이전')):'')+
    tag((i+1)+(step>1?' - '+Math.min(i+step,n):'')+' / '+n)+
    (i+step<n?button('next',tr('다음')):''));
}

function list(s,name) {
  const choices = localities(s);
  if (!choices.length) return filters(s)+empty();
  let buttons = '';
  for (let i=s.at;i<choices.length && i<s.at+6;i++) {
    const {id,both} = choices[i];
    buttons += button('name'+id,name(s.pack.names[id][0])+(both?' ↔':''));
  }
  return filters(s)+nav(buttons)+pages(s.at,choices.length,6)+
    '<p>↔ '+tr('같은 목적지를 오가는 노선이 있습니다. 당일 귀가를 보장하지 않습니다.')+'</p>';
}

function choose(s,name) {
  const list = destinations(s);
  const targets = list.slice(s.at,s.at+6).map(({id,both})=>{
    const [label,,,kind,area] = s.pack.targets[id];
    return button('target'+id,name(label)+(both?' ↔':'')+
      '<small>'+name(area)+' / '+tr(kinds[kind])+'</small>');
  });
  return {head:nav(tag(name(s.pack.names[s.index][0]))+button('any',tr('모든 목적지')))+
    nav(targets.join(''))+pages(s.at,list.length,6)};
}

function detail(s,name) {
  const {pack} = s, trips = journeys(s);
  const {leg,both,out} = trips[s.at];
  const [h,,l,a,b,next,gap,count] = leg;
  const hub = pack.targets[h], start = pack.stops[a], end = pack.stops[b];
  const [no,,est] = pack.lines[l];
  const target = name(hub[0]), village = name(pack.names[s.index][0]);
  const route = (out?village:target)+' → '+(out?target:village);
  const heading = nav(tag(route+'<small>'+name(hub[4])+' / '+tr(kinds[hub[3]])+'</small>'));
  const notes = tr('승차 정류장')+' '+name(start[0])+' → '+tr('하차 정류장')+' '+name(end[0])+
    '<br>'+tr('다음 정류장')+' '+name(pack.stops[next][0])+' / '+tr('정류장 수')+' '+count+
    (est?'<br>'+tr('시각이나 운행 횟수 추정'):'');
  const stops = nav(tag(escape(no)+'<br>'+notes));
  const direction = both?button('reverse',tr('반대편 운행 보기')):tag(tr('반대편 운행 미확인'));
  const options = s.target!==undefined || trips.some(t=>t.leg[0]!==h)
    ? button('choose',tr('목적지 고르기')) : '';
  const targetRow = pin(hub,kinds[hub[3]]+', '+gap+' m');
  const rows = [pin(start,'승차 정류장'),pin(end,'하차 정류장')];
  if (out) rows.push(targetRow);
  else rows.unshift(targetRow);
  return {head:heading+stops+nav(direction+options)+pages(s.at,trips.length,1),rows};
}

export const provinces = [...new Set(regions.map(([area])=>area.split(' ')[0]))];
export function render(s,name=escape) {
  if (!s.province) return {
    head:nav('<button data-region="district:open">'+tr('뒤로')+'</button>'+tag(tr('읍면 버스 찾기')))+
      nav(button('ticketbook',tr('역과 마을 왕복 수첩')))+
      nav(provinces.map((p,i)=>button('province'+i,name(p))).join(''))+
      '<p>'+tr('마을 이름이 붙은 정류장과 전통시장, 터미널, 기차역 사이의 직행편을 찾습니다.')+'</p>'
  };
  const up = button('up',tr('뒤로'));
  const head = label=>nav(up+tag(label));
  if (!s.region) {
    const prefix = s.province+' ';
    let buttons = '';
    for (let i=0;i<regions.length;i++) {
      const area = regions[i][0];
      if (area===s.province || area.startsWith(prefix)) buttons += button('area'+i,name(area));
    }
    return {head:head(name(s.province))+nav(buttons)};
  }
  const [area,towns] = s.region;
  if (!s.pack) return {head:head(name(area))+nav(towns.map(([t],i)=>button('town'+i,name(t))).join(''))};
  const body = s.index===null?{head:list(s,name)}:s.picking?choose(s,name):detail(s,name);
  return {
    head:head(name(area)+' / '+name(s.town))+body.head+
      '<p>'+tr('마을 이름은 정류장 표기입니다. 거리는 직선거리이며 실제 보행로와 운행 여부는 다를 수 있습니다.')+
      '</p><small>TAGO / data.go.kr (15012894) / © OpenStreetMap contributors (ODbL)</small>',
    rows:body.rows??[]
  };
}
