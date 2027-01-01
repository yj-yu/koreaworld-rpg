import { button, element, select, openDirectory, tr } from './directory-controls.js';
import { nearestArea, version } from './connection-core.js';
import { provinceLoader } from './heritage-directory-core.js';

export function openDistrictBuses(options,render,back,display,settings) {
  const { id, title, label, note, source, districts, decode, request = fetch } = settings;
  const view = openDirectory(id,title,'버스 노선 불러오는 중');
  if (!view) return;
  const {dialog,status,controller} = view;
  const bar = element('div',dialog,null,'md-bar');
  bar.style.flexWrap = 'wrap';
  const district = select(bar,districts.map(([name])=>[name,display(name)]));
  district.setAttribute('aria-label',tr(label));
  district.value = nearestArea(districts,options.position);
  button(bar,tr('환승 지점 목록으로'),()=>{
    dialog.addEventListener('close',()=>back(options),{once:true});
    dialog.close();
  });
  element('small',dialog,tr(note));
  const root = element('div',dialog);
  element('small',dialog,source+' / TAGO / © OpenStreetMap contributors (ODbL)');
  const load = provinceLoader(controller.signal,request,districts);
  function refresh() {
    root.replaceChildren();
    status.hidden = false;
    status.textContent = tr('버스 노선 불러오는 중');
    const area = district.value;
    return load(area,data=>{
      if (!dialog.open) return;
      if (data?.v!==version) window.dispatchEvent(new Event('koop:skew'));
      render(root,dialog,options,decode(data,area,options.position,display),false);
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
