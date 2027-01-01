import { launchGuidance } from './guidance.js';

const trips = new WeakMap();
export const activeTrip = map => trips.get(map);

export function guide({ map, st, xz, onToast }, trip) {
  const { id, index, label, cycling, en, points, range, key } = trip;
  // Navigation callbacks keep one line, never the catalog or panel DOM.
  const handle = launchGuidance({
    map, st, xz, label, cycling, en, points, reverse: range.reverse,
    id: id + '/' + index, toast: onToast,
    onFinish() { if (trips.get(map)?.handle === handle) trips.delete(map); },
  });
  trips.set(map, { id, index, key, handle, range: { ...range } });
  return handle;
}

export async function depart(options, trip, origin) {
  const { xz, go, onToast } = options;
  try {
    if (origin) {
      const result = await go([trip.label, '', 'p', ...xz(origin[1], origin[0])], 'trail');
      if (!result?.ok) return false;
    }
    guide(options, trip);
    onToast?.(trip.en ? 'Follow the pin. Open the map for the line.' : '표시를 따라가세요. 지도에서 경로를 볼 수 있습니다.');
    return true;
  } catch {
    onToast?.(trip.en ? 'Could not start guidance. Move closer to the section.' : '안내를 시작하지 못했습니다. 구간 가까이에서 다시 시도하세요.', true);
    return false;
  }
}

export function readProgress(trip, ui) {
  const { t, distance } = ui;
  const s = trip.handle.snapshot;
  const name = {
    left: t('왼쪽으로', 'Bear left'), right: t('오른쪽으로', 'Bear right'),
    finish: t('도착 지점', 'Finish'), straight: t('경로 복귀', 'Return to line'),
  }[s.turn];
  return [s.label, t('남은 거리', 'Remaining') + ' ' + distance(s.remainingM),
    name + ' ' + distance(s.turnM)].join(' / ');
}
