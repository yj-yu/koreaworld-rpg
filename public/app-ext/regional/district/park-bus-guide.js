import { checkAbort } from '../abort.js';
import { tableWeekday } from '../../../lib/kr-holidays.js';
import { read } from '../lookup.js';
import { parkBuses } from './park-bus-index.js';
import { checkPack, change, PAGE, parkList, parkTrips } from './park-bus-core.js';

const types = ['근린공원','문화공원','역사공원','체육공원','수변공원','도시농업공원'];
const tr = value=>globalThis.__i18n?.tr?.(value) ?? value;
const escaped = value=>value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const button = (action,title,pressed)=>
  '<button data-region="district:parkbus:'+action+'"'+
  (pressed===undefined?'':' aria-pressed="'+pressed+'"')+'>'+(pressed?'✓ ':'')+title+'</button>';
const nav = html=>'<nav class=kr>'+html+'</nav>';
const point = ([name,x,z],label)=>[name,label,'p',x,z];
const empty = ()=>'<p role=status>'+tr('조건에 맞는 버스가 없습니다.')+'</p>';

function filters(state) {
  return nav(
    button('out',tr('공원으로'),state.back===0)+button('back',tr('환승 지점으로'),state.back===1)+
    button('day1',tr('평일'),state.day===1)+button('day2',tr('토요일'),state.day===2)+
    button('day4',tr('일요일과 공휴일'),state.day===4)+
    button('strict',tr('운행 횟수와 시각 추정 노선 제외'),state.strict)
  );
}

function browse(state,name) {
  const list = parkList(state);
  if (!list.length) return {head:empty(),rows:[]};
  const start = state.page*PAGE;
  const visible = list.slice(start,start+PAGE);
  const end = start+visible.length;
  const parks = visible.map(({id,distance})=>{
    const title = name(state.pack.parks[id][0])+' / '+(distance/1000).toFixed(1)+' km';
    return button('pick'+id,title);
  }).join('');
  return {
    head: nav('<b>'+tr('가까운 순')+'</b>'+parks)+nav(
      (start ? button('prev',tr('이전')) : '')+
      '<b role=status>'+(start+1)+' - '+end+' / '+list.length+'</b>'+
      (end<list.length ? button('next',tr('다음')) : '')),
    rows: [],
  };
}

function details(state,name) {
  const {pack,park,trip,back} = state;
  const site = pack.parks[park];
  const title = '<b>'+name(site[0])+' / '+tr(types[site[3]])+
    '<small>'+tr('자료 기준일')+' '+site[4]+'</small></b>';
  const trips = parkTrips(state,park);
  if (!trips.length) return {head:nav(title)+empty(),rows:[point(site,'공원')]};
  const [h,,l,a,b,next,first,last,,count] = trips[trip];
  const hub = pack.hubs[h], line = pack.lines[l];
  const from = back ? site : hub, to = back ? hub : site;
  const status = nav(
    title+'<b role=status>'+(trip+1)+' / '+trips.length+'</b>'+
    (trip ? button('earlier',tr('이전 노선')) : '')+
    (trip+1<trips.length ? button('later',tr('다음 노선')) : '')
  );
  const hubLabel = hub[4] ? '기차역' : '버스터미널';
  const route = nav('<b>'+tr('노선 번호')+' '+name(line[0])+' / '+name(from[0])+' → '+name(to[0])+
    '<br>'+tr('승차 정류장')+' '+name(pack.stops[a][0])+' → '+tr('하차 정류장')+' '+name(pack.stops[b][0])+
    '<br>'+tr('다음 정류장')+' '+name(pack.stops[next][0])+' / '+tr('정류장 수')+' '+count+
    (line[2] ? '<br>'+tr('운행 횟수나 시각 추정') : '')+'</b>');
  const rows = [
    point(from,back ? '공원' : hubLabel),
    point(pack.stops[a],'승차 정류장, '+first+' m'),
    point(pack.stops[b],'하차 정류장, '+last+' m'),
    point(to,back ? hubLabel : '공원'),
  ];
  return {head:status+route,rows};
}

export async function parkBusGuide(action,options,fetchPack=read) {
  const {previous,signal,pos,enN:name=escaped} = options;
  checkAbort(signal);
  let state;
  if (action==='open') {
    const id = previous?.parkDistrict;
    const area = previous?.district?.index?.areas[id];
    if (!Number.isSafeInteger(id) || !area) throw Error('No park district selected');
    const url = parkBuses[id];
    const pack = url ? checkPack(await fetchPack(url,signal,55000),id,area) : null;
    checkAbort(signal);
    const weekday = globalThis.__game?.weekday ?? tableWeekday();
    state = {source:previous,pack,area,pos:{x:pos.x,z:pos.z},day:weekday===0?4:weekday===6?2:1,
      back:0,strict:false,page:0,park:null,trip:0};
  } else {
    const prior = previous?.parkBus;
    if (!prior) throw Error('No active park directory');
    if (action==='return') return prior.source;
    if (!prior.pack) throw Error('No park routes');
    state = change(prior,action);
  }
  const list = state.park===null;
  const top = nav(button(list?'return':'list',tr('뒤로'))+
    '<b>'+name(state.area)+' / '+tr('공원 연계 버스')+'</b>');
  if (!state.pack) return {head:top+'<p>'+tr('이 지역에는 확인된 공원 연계 버스가 없습니다.')+'</p>',rows:[],parkBus:state};
  const view = list ? browse(state,name) : details(state,name);
  const note = '<p>'+tr('정류장과 공원 대표 위치 사이의 직선거리입니다. 실제 보행로와 운행 여부는 다를 수 있습니다.')+
    '</p><small>data.go.kr (15012890) / TAGO / © OpenStreetMap contributors (ODbL)</small>';
  // Keep the boarding instructions above the fold on narrow displays.
  const content = list ? filters(state)+view.head : view.head+filters(state);
  return {head:top+content+note,rows:view.rows,parkBus:state};
}
