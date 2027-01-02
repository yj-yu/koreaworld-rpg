import { displayTime, remaining } from './connections.js';
import { hold, minute, nearest } from './network.js';
import { localPier, mainlandOptions, matchingExit, visitWindow } from './return-window.js';
import { recovery } from './return-link.js';

// Panels are transient. Only an explicit selection enters the actor's
// existing book, and no timer runs when the player leaves the phone.
export function returnView(sheet, ctx, ui, state, handlers) {
  const { t } = ctx;
  const { note, title, group, text, button, select } = ui;
  const { close, draw, name, save, navigate, active, errors } = handlers;
  const time = minute(ctx.now());
  const delay = hold(ctx.game?.weather);
  const clock = displayTime;
  const duration = value => value + ' ' + t('분');
  const stops = trip => [trip.legs[0].from, ...trip.legs.map(e => e.to)].map(name).join(' → ');
  const describe = (trip, panel) => {
    text(stops(trip), panel);
    for (const [i, line] of trip.legs.entries()) {
      const gap = i && line.start - trip.legs[i - 1].end;
      const wait = gap ? t('환승 대기') + ' ' + duration(gap) + ', ' : '';
      const times = clock(line.start) + ' → ' + clock(line.end);
      // Each road connection changes piers. Give the next sailing's
      // departure pier only when boarding resumes, including after midnight.
      if (line.land) {
        note(wait + t('선착장 간 이동') + ' / ' + times + ' / ' + name(line.from) + ' → ' + name(line.to), panel);
      } else if (i && trip.legs[i - 1].land) {
        note(wait + t('다음 배 출발 예정') + ': ' + name(line.from) + ' ' + times + ' / ' + name(line.to), panel);
      } else {
        note(wait + times + ' / ' + t('추정 운항') + ' / ' + name(line.to), panel);
      }
    }
  };
  const now = () => active() && !state.trip;
  title(t(sheet.kind === 'stay' ? '당일치기 계산' : '육지로 가는 길'));
  button(t('배편으로 돌아가기'), close);
  button(t('위치와 시간 새로고침'), draw);
  if (!Number.isFinite(time)) return note(t(errors.clock));
  note(t('현재 게임 시각') + ' ' + clock(time));
  note(t('게임용 예상 시각입니다. 실제 배편은 확인되지 않았어요.'));
  note(t('환승마다 최소 15분의 여유를 두었어요.'));
  note(t('+1은 다음 날을 뜻해요.'));
  if (delay) note(t(errors[delay]) + ' ' + t('아래 시각은 정상 운항을 가정해요.'));

  if (sheet.kind === 'stay') {
    const trip = remaining(sheet.plan, time);
    if (!trip) return note(t(errors.route));
    // The remaining crossings start at the transfer pier. Return to the original departure.
    const visit = visitWindow(trip, sheet.stay, sheet.plan.stops[0]);
    if (!visit) return note(t(errors.route));
    title(t('가는 길'));
    describe(trip, group());
    const options = [15, 30, 60, 90, 120, 180, 240];
    title(t('머무는 시간'));
    select(options.map(m => [String(m), duration(m)]), String(sheet.stay),
      t('머무는 시간'), value => {
        if (!now() || !options.includes(Number(value))) return;
        sheet.stay = Number(value);
        draw();
      });
    note(t('돌아갈 준비 완료') + ' ' + clock(visit.ready));
    title(t('돌아오는 길'));
    const p = group();
    text(t(visit.sameDay ? '오늘 안에 복귀 가능' : '다음 날 이후 도착'), p);
    describe(visit.back, p);
    if (visit.last) {
      const last = group();
      text(t('오늘 복귀할 수 있는 마지막 출발') + ' ' + clock(visit.last.start), last);
      note(t('최대 체류 시간') + ' ' + duration(visit.last.start - trip.end), last);
      if (visit.spare < 0) note(t('부족한 시간') + ' ' + duration(-visit.spare), last);
      if (visit.last.start !== visit.back.legs[0].start ||
          stops(visit.last) !== stops(visit.back)) describe(visit.last, last);
    } else {
      note(t('도착 후 오늘 안에 출발지로 돌아갈 연결편이 없어요.'));
    }
    note(t('빠른 이동은 도보 전용입니다. 대기와 항해를 생략하며 게임 시각은 그대로입니다.'));
    return;
  }

  // Resolve again on refresh so a move to another island never leaves a
  // stale pier selected. A position outside the radius can still use the
  // departure board in the main planner.
  const pos = ctx.position(), pier = localPier(pos);
  if (!pier) return note(t('현재 위치에서 섬 선착장을 찾지 못했어요.'));
  const here = nearest(pos)?.id === pier.id;
  title(name(pier.id));
  if (!here) {
    note(t('선착장까지 직선거리') + ' ' + Math.round(pier.metres) + ' m');
    note(t('선착장까지 걸리는 시간은 포함하지 않았어요.'));
    button(t('출발지 길 안내'), () => {
      if (now() && localPier(ctx.position())?.id === pier.id) navigate(pier.id);
    });
  }
  if (state.parcel) note(t('섬 배송을 마치거나 반납한 뒤 귀항 경로를 저장하세요.'));
  else if (state.plan) note(t('저장된 여정이 있어요. 여정을 마치거나 지운 뒤 새 경로를 저장하세요.'));
  const options = mainlandOptions(pier.id, time, state.home);
  if (!options.length) return note(t(errors.route));
  if (!options.some(q => q.end < 1440)) {
    note(t('오늘 도착할 수 있는 육지 연결편이 없어요.'));
    note(t('이동이 막히면 배편 화면에서 육지로 긴급 복귀할 수 있어요.'));
  }
  for (const option of options) {
    const row = group();
    const handoff = recovery([option], { port: option.to, now: option.end }).handoff;
    text(name(option.to) + (option.home ? ' / ' + t('마지막 육지 항구') : ''), row);
    note(t('예상 도착') + ' ' + clock(option.end), row);
    note(t('항구 도착 후') + ' ' + handoff.stop + ' / ' + t('도보') + ' ' + duration(handoff.walk), row);
    note(t('연계버스 막차 추정') + ' ' + clock(handoff.last), row);
    describe(option, row);
    if (option.last) {
      note(t('오늘 복귀할 수 있는 마지막 출발') + ' ' + clock(option.last.start), row);
      if (stops(option) !== stops(option.last)) note(stops(option.last), row);
    } else note(t('다음 날 이후 도착'), row);
    button(t('항구 정류장 길 안내'), () => {
      if (now()) navigate(option.to);
    }, row);
    if (state.plan || state.parcel) continue;
    button(t(delay ? '결항 후 대체 귀항 경로 저장' : (handoff.missed ? '막차 이후 익일 귀항 경로 저장' : '귀항 경로 저장')) + ' → ' + name(option.to), () => {
      if (!now()) return;
      const selected = matchingExit(option, minute(ctx.now()));
      if (!selected || localPier(ctx.position())?.id !== pier.id) {
        ctx.notify(t('출발 조건이 바뀌어 경로를 다시 계산했어요.'));
        return draw();
      }
      // Saving is safe while a ferry hold is active: it only preserves the
      // next valid choice. Boarding still rechecks weather in log.js.
      save(selected);
    }, row, option.home || delay);
  }
}
