import {townName} from './core.js';
import {completedPlaces} from './places-data.js';

export async function showPlaces({id,round,en,signal,active,status,button}) {
  const t = (ko,english)=>en ? english : ko;
  const rows = await completedPlaces(id,round,signal);
  if (!active()) return;
  if (!rows.length) {
    status.textContent = t('이번 문제에서 확인된 지도 위치가 없어요.','No map locations verified for this round.');
    return;
  }
  status.textContent = rows.length+'/'+round.length+'  '+
    t('장소를 누르면 게임 지도에 목적지를 표시해요.','Choose a place to mark it on the game map.');
  for (const {city,ko,en:english,x,z} of rows) {
    const label = en ? english : ko;
    const pin = button(label+' / '+townName(city,en),()=>{
      if (!active()) return;
      const map = globalThis.window?.__game?.map;
      if (!map) {
        status.textContent = t('지금은 지도를 사용할 수 없어요.','Map unavailable right now.');
        return;
      }
      map.dest = {x,z,label};
      status.textContent = t('게임 지도에 표시했어요','Marked on the game map')+' / '+label;
    });
    pin.setAttribute('data-quiz-place','');
  }
}
