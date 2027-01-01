import { englishSite } from '../../heritage-directory-core.js';
import { displayKm } from '../wayfinding.js';
import { exact, filter, pageSize, range, rank } from './search.js';
import { load } from './register.js';

const field = 'box-sizing:border-box;width:100%;min-height:44px;margin:5px 0;padding:9px;' +
  'border:0;border-radius:10px;background:#21464b;color:#fff;font:inherit;font-size:16px';

export async function showDesks({ ui, route, selected, pass, ctx, reset, signal, back, item }) {
  const { t, en, el, button, body, d, action, note } = ui;
  const data = await load(signal);
  if (signal.aborted || !d.open) return;
  const ranked = rank(data, route.stops, selected);
  const languages = [t('영어','English'), t('일본어','Japanese'), t('중국어','Chinese')];
  const translate = value => englishSite(value, globalThis.__i18n);
  const place = value => en ? translate(value) : value;
  const search = { query: '', language: -1, hours: 0, allYear: false };
  const title = value => el('strong', value, 'display:block;margin:10px 0;overflow-wrap:anywhere', body);
  const live = node => !signal.aborted && d.open && body.contains(node);
  const distance = hit => displayKm(hit.distance / 1000);
  const exit = () => action(t('‹ 돌아가기','‹ Back'), back);
  let offset = 0, services, records;
  function offer(reopen) {
    if (!data.services || records) return;
    const b = action(t('도로명과 부가서비스 보기','Street addresses and services'), async () => {
      if (b.disabled || !live(b)) return;
      b.disabled = true;
      try {
        const module = await import('./services.js');
        if (!live(b)) return;
        const values = await module.loadServices(data, signal);
        if (!live(b)) return;
        services = module;
        records = values;
        reopen();
      } catch {
        if (!live(b)) return;
        b.disabled = false;
        b.textContent = t('부가정보 다시 불러오기','Retry additional information');
      }
    });
  }

  function directory() {
    reset();
    exit();
    title(t('관광안내소 찾기','Find tourist information'));
    note(selected < 0
      ? t('전국에서 코스 경유지까지 직선거리가 짧은 순입니다.', 'Nationwide, by straight-line distance to the nearest stop.')
      : t('전국 검색 / 직선거리 기준 ', 'Nationwide / straight-line distance from ') + placeStop(selected));
    const input = el('input', '', field, body);
    input.type = 'search';
    input.maxLength = 60;
    input.placeholder = t('지역이나 안내소 이름','District or information centre');
    if (records) input.placeholder = t('지역, 안내소 이름, 도로명 또는 도로명과 건물번호','District, name, street or street with building number');
    input.setAttribute('aria-label', input.placeholder);
    input.value = search.query;
    const select = el('select', '', field, body);
    select.setAttribute('aria-label', t('안내 언어','Guidance language'));
    [t('모든 언어','Any language'), ...languages].forEach((name, i) => {
      el('option', name, '', select).value = String(i - 1);
    });
    select.value = String(search.language);
    const hours = el('select', '', field, body);
    hours.setAttribute('aria-label', t('등록 운영 시간', 'Registered hours'));
    const windows = [t('모든 시간', 'Any hours'), t('여름 09:00', 'Summer 09:00'),
      t('여름 17:00', 'Summer 17:00'), t('겨울 09:00', 'Winter 09:00'), t('겨울 17:00', 'Winter 17:00')];
    windows.forEach((name, i) => { el('option', name, '', hours).value = String(i); });
    hours.value = String(search.hours);
    hours.onchange = () => {
      if (!live(hours)) return;
      search.hours = Number(hours.value);
      draw(0);
    };
    const daily = action(t('연중무휴로 등록된 곳만','Listed as open every day'), () => {
      if (!live(daily)) return;
      search.allYear = !search.allYear;
      draw(0);
    });
    offer(directory);
    if (records) {
      services.controls(ui, field, search, draw);
      note(t('등록 자료가 없는 서비스도 있습니다. 기준일은 상세 화면에서 확인하세요.',
        'Some services are unreported. See the date on each centre.'));
    }
    const count = note('');
    const alert = item && !match;
    if (alert) note(t('일치하는 등록 정보가 없어 다른 안내소를 표시합니다.',
      'No exact registration match. Showing other centres.'));
    count.setAttribute('aria-live','polite');
    const panel = el('div','','',body);
    note(t('공공데이터포털 전국관광안내소표준데이터 15013112 / SGIS',
      'National tourist information register 15013112 / data.go.kr / SGIS'));
    input.oncompositionend = input.oninput = event => {
      if (!live(input) || event.isComposing) return;
      search.query = input.value;
      draw(0);
    };
    select.onchange = () => {
      if (!live(select)) return;
      search.language = Number(select.value);
      draw(0);
    };
    function draw(first) {
      offset = first;
      daily.setAttribute('aria-pressed', String(search.allYear));
      daily.style.background = search.allYear ? '#a2edc8' : '#21464b';
      daily.style.color = search.allYear ? '#102d32' : '#fff';
      const hits = records ? services.results(data, ranked, search, translate, records)
        : filter(data, ranked, search, translate);
      count.textContent = hits.length ? t('검색 결과 ','Results ') + hits.length :
        t('검색 결과가 없어요.','No results.');
      panel.replaceChildren();
      for (const hit of hits.slice(first, first + pageSize)) {
        const b = button(place(hit.row[1]), () => {
          if (live(b)) details(hit, directory);
        }, panel);
        b.style.overflowWrap = 'anywhere';
        el('span', place(data.districts[hit.row[0]]) + ' / ' + distance(hit),
          'display:block;color:#c5e8e4;margin-top:4px', b);
      }
      if (hits.length <= pageSize) return;
      const nav = el('div','','display:grid;grid-template-columns:1fr auto 1fr;gap:6px;align-items:center',panel);
      function turn(name, next) {
        const b = button(name, () => {
          if (live(b) && !b.disabled) { draw(next); d.scrollTop = 0; }
        }, nav);
        b.disabled = next < 0 || next >= hits.length;
        if (b.disabled) b.style.opacity = '0.55';
      }
      turn(t('이전','Prev'), first - pageSize);
      el('span', (first / pageSize + 1) + '/' + Math.ceil(hits.length / pageSize), '', nav);
      turn(t('다음','Next'), first + pageSize);
    }
    draw(offset);
  }

  function placeStop(i) {
    return route.stops[i][en ? 1 : 0];
  }

  // Practice stays local to this directory visit, separate from map detours.
  const shifts = new Map();
  function details(hit, leave) {
    reset();
    action(t('‹ 돌아가기','‹ Back'), leave);
    const [area, name, , , day, flags, summer, winter, daily] = hit.row;
    const missing = t('미기재','Unspecified');
    title(place(name));
    note(place(data.districts[area]) + ' / ' + placeStop(hit.at) + ' / ' + distance(hit));
    note(t('자료 기준일 ', 'Reference date ') + day);
    offer(() => details(hit, leave));
    if (records) services.describe(ui, hit, records, place);
    note(t('여름 ', 'Summer ') + range(data.hours[summer], missing));
    note(t('겨울 ', 'Winter ') + range(data.hours[winter], missing));
    if (daily) note(t('연중무휴로 등록됨','Listed as open every day'));
    const status = { Y:t('가능','Yes'), N:t('불가','No'), '?':missing };
    languages.forEach((name, i) => note(name + ' / ' + status[flags[i]]));
    note(t('실제 운영 시간, 휴무일과 통역 가능 여부는 현장에서 확인하세요.',
      'Confirm hours, closures and language availability locally.'));
    const mark = action(t('안내소 위치 표시','Mark information centre'), () => {
      if (!live(mark)) return;
      if (!pass.detour(hit.lat, hit.lon, place(name))) {
        mark.textContent = t('지도 표시 다시 시도','Retry map marker');
        return;
      }
      d.close();
      ctx.toast?.('→ ' + place(name));
    }, true);
    const practice = action(t('안내소 봉사 체험','Volunteer at the desk'),async()=>{
      if (!live(practice) || practice.disabled) return;
      practice.disabled = true;
      try {
        const {openHub} = await import('./volunteer/hub.js');
        if (!live(practice)) return;
        const desk = {
          name:place(name),area:place(data.districts[area]),day,
          languages:flags,summer:data.hours[summer],winter:data.hours[winter],daily:!!daily
        };
        const routeNames = route.stops.map((_,i)=>placeStop(i));
        const scores = shifts.get(hit.row) || new Map();
        shifts.set(hit.row,scores);
        openHub({ui,reset,signal,desk,scores,route:routeNames,back:()=>details(hit,leave)});
      } catch {
        if (!live(practice)) return;
        practice.disabled = false;
        practice.textContent = t('봉사 체험 다시 열기','Retry volunteer practice');
      }
    });
  }

  const match = item && exact(ranked, item);
  if (match) details(match, back);
  else directory();
}
