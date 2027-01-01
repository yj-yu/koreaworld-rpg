// Display the illustrative connections as a snapshot. Only recompute on
// opening, explicit refresh or a player action. The actual ships in the
// harbour have their own independent gate state (see liveBoard in view.js).
import { edges, leg, next, hold, minute } from './network.js';
import { displayTime } from './connections.js';

function arrivals(line, time) {
  // The first inbound may already be underway. Include arrivals from a
  // departure late on the previous calendar day when applicable.
  const incoming = leg(line.to, line.from);
  return next(incoming, time - incoming.minutes);
}

export function departureBoard(origin, time, weather) {
  if (!Number.isFinite(time)) return null;
  const stopped = hold(weather);
  const outgoing = [];
  const incoming = [];
  const overland = [];
  for (const line of edges(origin)) {
    const destination = line.to;
    if (line.land) {
      overland.push({ destination, ...next(line, time) });
      continue;
    }
    const slot = next(line, time);
    const later = next(line, slot.start + 1);
    outgoing.push({ destination, ...slot, following: later.start });
    const inbound = arrivals(line, time);
    incoming.push({ source: destination, ...inbound });
  }
  outgoing.sort((a, b) => a.start - b.start || a.end - b.end);
  incoming.sort((a, b) => a.end - b.end || a.start - b.start);
  return { origin, time, outgoing, incoming, overland, stopped };
}

export function boardView({ origin, ctx, controls, name, choose, refresh, close, errors }) {
  const { t } = ctx;
  const { title, note, button, group, text } = controls;
  const board = departureBoard(origin, minute(ctx.now()), ctx.game?.weather);
  if (!board) {
    note(t(errors.clock));
    button(t('배편으로 돌아가기'), close);
    return;
  }
  const show = displayTime;
  title(name(origin) + ' / ' + show(board.time));
  note(t('게임 시각을 기준으로 계산한 예상 시각표입니다. 실제 배편은 확인되지 않았어요.'));
  button(t('배편으로 돌아가기'), close);
  button(t('위치와 시간 새로고침'), refresh);
  if (board.stopped) note(t(errors[board.stopped]));
  title(t('출발 예정'));
  for (const row of board.outgoing) {
    const section = group();
    text(name(row.destination), section);
    note(t('출발') + ' ' + show(row.start) + ' → ' + t('도착') + ' ' + show(row.end), section);
    note(t('그다음 배') + ' ' + show(row.following), section);
    button(t('이 구간 선택'), () => choose(row.destination), section);
  }
  if (board.overland.length) {
    title(t('섬 안 이동'));
    for (const row of board.overland) {
      const section = group();
      text(name(row.destination), section);
      note(t('예상 도착') + ' ' + show(row.end), section);
      button(t('이 구간 선택'), () => choose(row.destination), section);
    }
  }
  title(t('도착 예정'));
  for (const row of board.incoming) {
    note(show(row.end) + ' / ' + name(row.source) + ' → ' + name(origin));
  }
  note(t('+1은 다음 날을 뜻해요.'));
}
