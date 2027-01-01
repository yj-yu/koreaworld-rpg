import { button, element, metres, muted, title } from '../trails/widgets.js';
import { englishSite } from '../heritage-directory-core.js';
import { location, readConnections } from './reader.js';

export async function display(box, row, ctx, signal) {
  const links = await readConnections(row,signal);
  const { t } = ctx;
  const current = () => !signal.aborted && ctx.current() && box.isConnected;
  if (!current()) return;
  if (!links.length) {
    box.replaceChildren(muted(t('이 구간에 연결된 정류장 자료가 없어요.')));
    return;
  }
  const name = s => globalThis.__i18n?.on ? englishSite(s,globalThis.__i18n) : s;
  const results = element('div');
  results.setAttribute('aria-live','polite');
  function choice(label, items, value) {
    const select = element('select','','width:100%;font:inherit;background:var(--field);color:var(--ink);' +
      'min-height:44px;border:0;border-radius:10px;margin:4px 0;padding:8px');
    select.setAttribute('aria-label',label);
    for (const [key,text] of items) select.add(new Option(text,String(key)));
    select.value = String(value);
    select.onchange = () => { if (current()) draw(); };
    return select;
  }
  const first = links[0];
  const side = choice(t('구간 위치'),[[0,t('출발점에서 내리기')],[1,t('도착점에서 타기')]],first[0]);
  const day = choice(t('버스 운행일'),[[1,t('평일')],[2,t('토요일')],[4,t('일요일과 공휴일')]],first[1]&-first[1]);
  function stop(card,label,p) {
    const { lat,lon,name:raw } = location(p);
    const place = name(raw);
    const nav = button(t('정류장 길 안내') + ' / ' + place, () => {
      if (current() && results.contains(nav) && !ctx.navigate(lat,lon,place)) {
        ctx.notify(t('길 안내를 시작할 수 없어요.'));
      }
    });
    card.append(element('div',label + ' / ' + place),nav);
  }
  // Detached native controls may outlive the sheet. Drop handlers before
  // replacing cards so old buttons cannot retain the stop list or session.
  function clearCards() {
    for (const nav of results.querySelectorAll('button')) nav.onclick = null;
    results.replaceChildren();
  }
  signal.addEventListener('abort', () => {
    side.onchange = day.onchange = null;
    side.replaceChildren();
    day.replaceChildren();
    clearCards();
  }, { once:true });
  function draw() {
    clearCards();
    const home = Number(side.value), bit = Number(day.value);
    const options = links.filter(r=>r[0]===home && r[1]&bit);
    if (!options.length) results.append(muted(t('이 조건에 맞는 정류장 자료가 없어요.')));
    for (const entry of options) {
      const [, , no, est, start, end, next, count, a, b, hub, id] = entry;
      const card = element('div','','padding:10px;margin:8px 0;background:var(--field);border-radius:12px;overflow-wrap:anywhere');
      card.append(title(t('노선 번호') + ' / ' + name(no)));
      if (est) card.append(muted(t('운행 정보 일부 추정')));
      const gap = home ? t('도착점부터 직선거리') : t('출발점까지 직선거리');
      if (entry.length === 7) {
        card.append(muted(gap + ' ' + metres(next)),
          muted((home ? t('다음 정류장') : t('이전 정류장')) + ' / ' + name(end)));
        stop(card, home ? t('승차 정류장') : t('하차 정류장'),start);
      } else {
        card.append(element('strong',name(hub)), muted(gap + ' ' + metres(home?a:b)),
          muted((home ? t('역이나 터미널까지 직선거리') : t('역이나 터미널부터 직선거리')) + ' ' + metres(home?b:a)));
        if (links.some(r=>r[0]!==home && (r[1]&bit) && r[11]===id)) {
          card.append(muted(t('같은 역이나 터미널로 돌아오는 편이 있어요.')));
        }
        stop(card,t('승차 정류장'),start);
        card.append(muted(t('다음 정류장') + ' / ' + name(next) + ' / ' + t('정거장 수') + ' ' + count));
        stop(card,t('하차 정류장'),end);
      }
      results.append(card);
    }
  }
  box.replaceChildren(side,day,muted(t('게임 속 노선입니다. 보행 경로와 실제 시간표, 걷기를 마친 뒤의 탑승 가능 여부는 확인되지 않았어요.')),results);
  draw();
}
