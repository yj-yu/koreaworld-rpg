import {remaining,direction,displayKm} from './wayfinding.js';
import {reach} from './progress.js';

export function directionsSheet(ui,ctx,pass,home,reset) {
  const {t,en,action,body,note,el,d} = ui;
  const trip = pass.active;
  if (!trip) return home();
  reset();
  action(t('‹ 여행 목록','‹ Journeys'),home);
  el('strong',en?trip.route.en:trip.route.name,'font-size:18px',body);
  const panel = el('div','','',body);
  const report = el('p','','color:#a2edc8;overflow-wrap:anywhere',body);
  report.setAttribute('role','status');

  function render() {
    if (!pass.active || pass.active.route!==trip.route) return home();
    const state = remaining(pass.active,ctx.position?.(),ctx.toXZ,reach);
    if (!state) return home();
    panel.replaceChildren();
    el('p',t('남은 지점','Remaining stops')+'  '+state.count,'',panel);
    if (state.next!==null) {
      const bearing = state.reached?t('도착 반경 안','Within reach'):direction(state.bearing,en);
      const display = bearing+'  '+displayKm(state.next);
      el('strong',display,'font-size:20px;color:#a2edc8',panel);
      report.textContent = t('남은 직선거리','Remaining straight-line distance')+'  '+displayKm(state.total);
    } else {
      report.textContent = t('현재 위치를 확인할 수 없어요','Current position unavailable');
    }
    const list = el('ol','','padding-left:24px;overflow-wrap:anywhere',panel);
    list.start = state.stops[0].index+1;
    for (const {stop,leg,index} of state.stops) {
      const li = el('li',stop[en?1:0],'margin:8px 0',list);
      if (index===pass.active.index) li.setAttribute('aria-current','step');
      else el('small','  +'+displayKm(leg),'color:#bde4dd',li);
    }
  }

  render();
  note(t('방향은 게임 지도 기준입니다. 도로나 바닷길을 따라가는 경로 안내는 제공하지 않아요.',
    'Bearings use the game map. They do not follow roads or ferry routes.'));
  action(t('위치 새로고침','Update position'),render);
  action(t('다음 목적지 표시','Show next stop'),()=>{
    if (!pass.active || pass.active.route!==trip.route) return home();
    pass.point(true);
    d.close();
  },true);
}
