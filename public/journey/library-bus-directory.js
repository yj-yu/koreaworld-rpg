import { button, element, select, openDirectory, tr } from './directory-controls.js';
import { connections, nearestArea, version } from './connection-core.js';
import { provinceLoader } from './heritage-directory-core.js';
import { districts } from './library-bus-index.js';

export function libraryRows(data,area,position,display) {
  if (data?.v!==version || data.area!==area || data.tour ||
      data.sites.some(row=>row[3]!=='library') || data.lines.some(row=>row[2]!==0)) {
    throw Error('Unexpected library service');
  }
  const rows = connections(data,area,position,display);
  rows.library = true;
  return rows;
}

export function openLibraries(options,render,back,display) {
  const view = openDirectory('library-bus-directory','공공도서관 가는 버스','버스 노선 불러오는 중');
  if (!view) return;
  const {dialog,status,controller} = view;
  const bar = element('div',dialog,null,'md-bar');
  bar.style.flexWrap = 'wrap';
  const district = select(bar,districts.map(([name])=>[name,display(name)]));
  district.setAttribute('aria-label',tr('도서관 소재지'));
  district.value = nearestArea(districts,options.position);
  button(bar,tr('환승 지점 목록으로'),()=>{
    dialog.addEventListener('close',()=>back(options),{once:true});
    dialog.close();
  });
  element('small',dialog,tr('정류장까지는 직선거리입니다. 실제 운행과 도서관 개방 여부를 확인하세요.'));
  const root = element('div',dialog);
  element('small',dialog,'data.go.kr (15013109) / TAGO / © OpenStreetMap contributors (ODbL)');
  const load = provinceLoader(controller.signal,fetch,districts);
  function refresh() {
    root.replaceChildren();
    status.hidden = false;
    status.textContent = tr('버스 노선 불러오는 중');
    const area = district.value;
    return load(area,data=>{
      if (!dialog.open) return;
      if (data?.v!==version) window.dispatchEvent(new Event('koop:skew'));
      render(root,dialog,options,libraryRows(data,area,options.position,display),false);
      status.hidden = true;
    },()=>{
      root.replaceChildren();
      status.textContent = tr('버스 노선을 불러오지 못했습니다.');
      button(root,tr('다시 시도'),refresh);
    });
  }
  district.onchange = refresh;
  refresh();
}
