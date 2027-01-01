import { forecast, snapshot, waitCount, closestDry } from './almanac.js';
import { places } from './network.js';
import { labels } from './copy.js';
import { clock, nights } from './nights.js';

const phrases = {
  at: ['정류장 수첩', 'Stop notebook'],
  forecast: ['시간대별 날씨', 'Weather timeline'],
  dry: ['비가 오지 않아요', 'Dry'],
  rain: ['비가 와요', 'Rain'],
  road: ['도보 구간 확인', 'Check walking legs'],
  bridge: ['다리 건너기', 'Bridge crossing'],
  wet: ['비를 맞는 시간', 'Time in rain'],
  dryStart: ['비를 피할 수 있는 출발 시각', 'Dry departure'],
  line: ['남은 차 보기', 'Remaining services'],
  station: ['다른 정류장', 'Other stops'],
  preview: ['지금 이곳에 있다고 가정한 정보예요. 실제 위치와 시각은 바뀌지 않아요.',
    'Preview as if you were here now. Your position and time stay the same.'],
  real: ['이야기 속 시간표예요. 실제 운행 정보가 아니에요.',
    'This is the story timetable. It does not show real departures.'],
  latest: ['마지막 출발', 'Last departure'],
  count: ['남은 운행 횟수', 'Runs left'],
  delay: ['버스 지연', 'Bus delay'],
  wait: ['이 시각까지 기다리기', 'Wait until this time'],
  waitNote: ['5분 단위로 기다려요. 탑승은 직접 선택하세요.',
    'Wait in five-minute steps. Choose your own ride afterwards.'],
  late: ['남은 시간 안에 도착할 수 없어요.', 'Arrival would miss the deadline.'],
  back: ['정류장으로', 'Back to stop'],
  home: ['현재 위치로', 'Current location'],
  none: ['귀가 시한 전에 다음 정류장에 도착하는 차가 없어요.',
    'No remaining service reaches another stop by the deadline.'],
  opens: ['시작', 'Opens'],
  visit: ['정류장 살펴보기', 'Inspect stop'],
  safe: ['지금 기다리면 부탁 시한을 놓쳐요.', 'Waiting now would break your promise.'],
  cancel: ['기다리지 않기', 'Do not wait']
};

export function notebook({ book, draw, board, english }) {
  const { tr, w, place, money, duration } = labels(english);
  const t = key => tr(phrases[key]);
  const s = book.state;
  const night = nights[s.id];
  let at = s.at;
  const join = parts => parts.join(' / ');
  const ticket = (key, value) => t(key) + ' ' + value;
  const next = id => () => { at = id; station(); };
  const main = () => [w('continue'), board];

  function choose() {
    draw(card => {
      card(false, t('station'), t('preview'), [main(), [t('home'), next(s.at)]]);
      for (const id of Object.keys(places)) {
        if (id === 'home') continue;
        const { byLine, bath, requests } = snapshot(s, id);
        const facts = [...byLine.values()].map(rows => tr(rows[0].line.name) + ' ' + clock(rows[0].minute));
        if (bath) facts.push(w('bath'));
        for (const [, item] of requests) facts.push(tr(item.title));
        card(id === s.at, place(id), join(facts) || t('none'), [[t('visit'), next(id)]]);
      }
    });
  }

  function confirm(count, back) {
    const until = s.minute + 5 * count;
    draw(card => {
      card(false, clock(s.minute) + ' → ' + clock(until), t('waitNote'), [
        [t('cancel'), back],
        [t('wait'), () => {
          if (book.wait(count)) board();
          else draw(row => row(false, t('safe'), clock(until), [[t('back'), station], main()]));
        }]
      ]);
    });
  }

  function timetable(rows) {
    draw(card => {
      card(false, tr(rows[0].line.name), join([place(at), t('real')]), [[t('back'), station], main()]);
      for (const row of rows) {
        const stops = row.stops.map(stop => place(stop.id) + ' ' + clock(stop.minute));
        const wait = waitCount(s, row);
        const buttons = [];
        if (wait) buttons.push([
          t('wait') + ' ' + clock(s.minute + wait * 5), () => confirm(wait, () => timetable(rows))
        ]);
        card(false, clock(row.minute) + ' / ' + money(row.fare),
          join([...(row.discount ? [w('discount')] : []), ...stops]), buttons);
      }
    });
  }

  function walking() {
    const { paths } = snapshot(s, at);
    draw(card => {
      card(false, place(at), at === s.at ? t('real') : t('preview'), [
        [t('back'), station], main()
      ]);
      const periods = forecast(s).map(({ start, end, rain }) =>
        clock(start) + ' → ' + clock(end) + ' ' + t(rain ? 'rain' : 'dry'));
      card(false, t('forecast'), join(periods));
      for (const path of paths) {
        const dry = closestDry(s, path.minutes);
        const buttons = [];
        const parts = [duration(path.minutes)];
        if (path.bridge) parts.push(t('bridge'));
        if (path.late) parts.push(t('late'));
        else {
          parts.push(ticket('wet', duration(path.wet)));
          if (dry) {
            parts.push(ticket('dryStart', clock(dry.start)));
            if (dry.waits && at === s.at) buttons.push([
              t('wait') + ' ' + clock(dry.start), () => confirm(dry.waits, walking)
            ]);
          }
        }
        if (path.to !== 'home') buttons.push([t('visit'), next(path.to)]);
        card(false, place(at) + ' → ' + place(path.to), join(parts), buttons);
      }
    });
  }

  function station() {
    const { byLine, taxi, requests, bath } = snapshot(s, at);
    draw(card => {
      const buttons = [main(), [t('station'), choose], [t('road'), walking]];
      if (at !== s.at) buttons.push([t('home'), next(s.at)]);
      const info = [at === s.at ? t('real') : t('preview')];
      if (night.delay) info.push(ticket('delay', duration(night.delay)));
      if (!byLine.size) info.push(t('none'));
      card(false, clock(s.minute) + ' ' + place(at), join(info), buttons);
      for (const rows of byLine.values()) {
        const first = rows[0];
        const parts = [
          clock(first.minute), money(first.fare),
          ticket('latest', clock(rows.at(-1).minute)),
          ticket('count', rows.length)
        ];
        if (first.discount) parts.push(w('discount'));
        card(false, tr(first.line.name), join(parts), [[t('line'), () => timetable(rows)]]);
      }
      if (taxi && s.minute + taxi.ride + taxi.wait <= night.deadline) {
        card(false, w('taxi') + ' → ' + place(taxi.to),
          join([money(taxi.cost), clock(s.minute + taxi.wait), duration(taxi.ride)]));
      }
      if (bath) card(false, w('bath'), join([money(9000), duration(80)]));
      for (const [, item] of requests) {
        card(false, tr(item.title), join([tr(item.ask), ticket('opens', clock(item.opens)),
          place(item.to), w('task') + ' ' + clock(item.due)]));
      }
    });
  }

  station();
}
