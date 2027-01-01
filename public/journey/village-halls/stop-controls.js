import { button, element, tr } from '../directory-controls.js';

const show = () => tr('회관에서 300m 이내 정류장 찾기');

export function stopFilter(parent, { label, halls, signal, active, refresh }) {
  let links, platformLabel, selected = false, resetDuringLoad = false;
  const toggle = button(parent, show(), async () => {
    if (!active() || toggle.disabled) return;
    if (!links) {
      resetDuringLoad = false;
      toggle.disabled = true;
      note.textContent = tr('불러오는 중');
      try {
        const module = await import('./stops.js');
        platformLabel = module.platformLabel;
        if (!active()) return;
        links = await module.loadStops(label, halls, signal);
      } catch {
        if (active() && !resetDuringLoad) note.textContent = tr('정류장 자료를 불러오지 못했습니다. 다시 시도하세요.');
        return;
      } finally {
        if (active()) toggle.disabled = false;
      }
    }
    if (!active() || resetDuringLoad) return;
    if (!links.size) {
      toggle.disabled = true;
      note.textContent = tr('이 지역에서 연결된 정류장이 없습니다.');
      return;
    }
    selected = !selected;
    toggle.setAttribute('aria-pressed', String(selected));
    toggle.textContent = selected ? tr('모든 회관 보기') : show();
    note.textContent = selected ? tr('같은 읍면의 등록 정류장까지 직선거리입니다. 운행 여부와 보행 경로는 별도로 확인하세요.') +
      ' / ' + tr('전국 버스정류장 위치정보') : '';
    refresh();
  });
  toggle.className = 'vh-stops';
  toggle.setAttribute('aria-pressed', 'false');
  const note = element('small', parent);
  note.setAttribute('role', 'status');
  return {
    current: () => selected ? links : null,
    pins(card, row, options, dialog) {
      if (selected) stopPins(card, links.get(row), options, dialog, active, platformLabel);
    },
    reset() {
      resetDuringLoad = !links && toggle.disabled;
      if (links && !links.size) return;
      selected = false;
      toggle.setAttribute('aria-pressed', 'false');
      toggle.textContent = show();
      note.textContent = '';
    },
  };
}

function stopPins(card, stops, { mark, toXZ }, dialog, active, platformLabel) {
  const translate = s => window.__i18n?.on ? window.__i18n.en?.(s) : s;
  for (const [index, stop] of stops.entries()) {
    const label = platformLabel(stops, index, translate);
    if (!mark) {
      element('small', card, label);
      continue;
    }
    const pin = button(card, tr('정류장 표시') + ' / ' + label, () => {
      if (!active() || !dialog.contains(pin)) return;
      const [x, z] = toXZ(stop.lat / 1e6, stop.lon / 1e6);
      if (!Number.isFinite(x) || !Number.isFinite(z)) return;
      dialog.close();
      mark(x, z, stop.name);
    });
    pin.className = 'vh-pin';
  }
}
