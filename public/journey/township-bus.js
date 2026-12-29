import { connections, hubTypes } from './connection-core.js';
import { element, button, select, tr } from './directory-controls.js';
import { provinceLoader } from './heritage-directory-core.js';
import { townshipHubs } from './township-index.js';

export const signKinds = {
  board:'읍면 안내판', market:'지역 농산물 판매점 간판', mill:'방앗간 간판', grocer:'식료품점 간판',
};

export const villageKinds = {
  hamlet:'마을 어귀', homestay:'민박 간판', garage:'자동차 정비 간판', machinery:'농기계 임대소',
  civic:'주민문화시설', fishery:'낚시터 (2017~2020 자료)', sport:'생활체육시설',
};

export function readTownship(data,area,hub,position,display,kinds = signKinds) {
  if (data?.township!==1 || data.airports || data.tour || data.terms?.length!==1 ||
      !Array.isArray(data.terms[0]) || data.terms[0].length!==hub.length ||
      !hub.every((value,i)=>value===data.terms[0][i]) ||
      !Array.isArray(data.lines) || data.lines.some(line=>line[2]&1)) {
    throw Error('Unexpected township connections');
  }
  return connections(data,area,position,display,display,kinds);
}

export async function showTownship(context) {
  const {root,area,status,signal,credit,display,options} = context;
  credit.textContent = 'SEMAS 2026-09 / SGIS / ESA WorldCover (CC BY 4.0) / TAGO / © OpenStreetMap contributors (ODbL)';
  const {villages,switchDirectory} = context;
  const kinds = villages ? villageKinds : signKinds;
  const directory = villages ? (await import('./township-villages.js')).townshipHubs : townshipHubs;
  if (signal.aborted) return;
  if (villages) credit.textContent += ' / data.go.kr';
  const hubs = directory(area);
  const mode = button(root,tr(villages ? '안내판과 동네 상점 보기' : '마을 어귀, 민박과 생활시설 보기'),switchDirectory);
  mode.dataset.villageBuses = '';
  if (!hubs.length) {
    status.textContent = tr('이 지역에는 확인된 읍면 연계 버스가 없습니다.');
    return;
  }
  const distance = ([t])=>Math.hypot(options.position.x-t[1],options.position.z-t[2]);
  hubs.sort((a,b)=>distance(a)-distance(b));
  status.textContent = tr('출발할 역이나 터미널을 선택하세요.');
  const prompt = tr('읍면 버스 환승 지점');
  const choice = select(element('div',root,null,'md-filters'),[['',prompt],...hubs.map(([t],i)=>
    [i,display(t[0])+' / '+display(t[3])+' / '+tr(hubTypes[t[4]?'station':'terminal'])])]);
  choice.style.gridColumn = '1 / -1';
  choice.options[0].disabled = true;
  choice.dataset.townshipHub = '';
  element('small',root,tr(villages
    ? '마을 어귀는 게임 속 위치이고 간판은 추정 위치입니다. 실제 영업과 시설 이용 가능 여부는 확인되지 않았습니다.'
    : '안내판은 게임 속 위치이며 간판은 상가 자료를 바탕으로 한 추정 위치입니다. 영업 여부와 실제 보행 경로는 확인되지 않았습니다.'));
  const list = element('div',root);
  const load = provinceLoader(signal,fetch,hubs.map(([,url],i)=>[String(i),null,url]));
  choice.onchange = ()=>{
    if (signal.aborted || !context.dialog.open) return;
    const id = choice.value;
    list.replaceChildren();
    status.hidden = false;
    status.textContent = tr('버스 노선 불러오는 중');
    return load(id,data=>{
      const rows = readTownship(data,area,hubs[id][0],options.position,display,kinds);
      context.renderArea(list,context.dialog,options,rows,true,false,{},kinds);
      status.hidden = true;
    },()=>{
      list.replaceChildren();
      status.textContent = tr('버스 노선을 불러오지 못했습니다.');
      button(list,tr('다시 시도'),choice.onchange);
    });
  };
}
