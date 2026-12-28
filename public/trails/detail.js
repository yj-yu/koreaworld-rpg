import { button, live, node, row, select } from './dom.js';
import { changeRange, estimateMinutes, segmentPlan, storePlan } from './plan.js';
import { groundAt, meters } from './line.js';
import { createDiagram } from './diagram.js';
import { stopList } from './stop-list.js';

// Leave a margin inside the guide's 1500 m departure threshold. A player can
// be close to the middle of a long straight line but far from both vertices.
function nearSelection([lon, lat], points) {
  const ky = 111195.08, kx = ky * Math.cos(lat * Math.PI / 180);
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i];
    const x = (lon - a[0]) * kx, y = (lat - a[1]) * ky;
    const dx = (b[0] - a[0]) * kx, dy = (b[1] - a[1]) * ky;
    const fraction = (x * dx + y * dy) / (dx * dx + dy * dy || 1);
    const t = Math.min(1, Math.max(0, fraction));
    if (Math.hypot(x - t * dx, y - t * dy) <= 1000) return true;
  }
  return false;
}

function heading(view, route, index) {
  const { t, name, distance, mode, area } = view.ui;
  const title = node('h2', '', name(route.name, route.en));
  const modeTag = node('span', 'tr-tag', mode(route));
  if (route.kind === 'bicycle') modeTag.classList.add('cycling');
  const options = route.legs.map(([lengthM, , , areas], i) => {
    const region = view.catalog?.regions[areas[0]];
    const place = region ? ' / ' + area(region) : '';
    return [String(i), (i + 1) + '/' + route.legs.length + ' / ' + distance(lengthM) + place];
  });
  const pick = select(t('코스 구간', 'Route section'), options, String(index), key => view.choose(Number(key)));
  pick.disabled = options.length === 1;
  const label = node('label', 'tr-leg-label', t('구간', 'Section'));
  label.append(pick);
  const places = route.legs[index][3].map(i => view.catalog?.regions[i]).filter(Boolean);
  const location = node('div', 'tr-note', places.map(area).join(' / '));
  return row('tr-detail-head', row('', row('tr-route-name', modeTag, title), location), label);
}

function terrain(section, ui) {
  const { t, distance } = ui;
  const { lengthM, stepsM, pavedM, unpavedM, gainM, lossM } = section;
  const entries = [
    [t('포장', 'Paved'), pavedM],
    [t('비포장', 'Unpaved'), unpavedM],
    [t('노면 미확인', 'Unknown surface'), Math.max(0, lengthM - pavedM - unpavedM)],
    [t('계단 포함 거리', 'Steps included'), stepsM],
  ];
  const summary = entries.filter(([, value]) => value).map(([key, value]) => key + ' ' + distance(value));
  const label = node('h3', '', t('구간 전체', 'Full section') + ' / ' + distance(lengthM));
  const surface = node('p', 'tr-note', summary.join(' / '));
  const elevation = node('p', 'tr-note');
  const root = row('tr-terrain', label, surface, elevation);
  function refresh(reverse) {
    elevation.textContent = gainM == null ? t('고도 자료 없음', 'No elevation data')
      : t('예상 오르막', 'Est. ascent') + ' ' + (reverse ? lossM : gainM) + ' m / ' +
        t('예상 내리막', 'Est. descent') + ' ' + (reverse ? gainM : lossM) + ' m';
  }
  return { root, refresh };
}

function sourceNote(route, t) {
  const note = node('footer', 'tr-note tr-trace-source');
  function link(label, href) {
    const a = node('a', '', label);
    a.href = href;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    return a;
  }
  note.append(node('p', '', t('일부 구간만 표시될 수 있습니다. 끊긴 구간은 연결하지 않습니다.',
      'Coverage can be partial. Disconnected sections stay separate.')));
  note.append(node('p', '', t('게임용 경로입니다. 실제 통행 가능 여부는 확인되지 않았습니다.',
    'For in-game travel. Real-world access is unverified.')));
  note.append(link('© OpenStreetMap contributors (ODbL)', 'https://www.openstreetmap.org/copyright'),
    ' / ', link(t('원본 경로', 'Source route'), 'https://www.openstreetmap.org/relation/' + route.id.slice(1)),
    ' / ', link('Terrain Tiles (Terrarium)', 'https://registry.opendata.aws/terrain-tiles/'));
  return note;
}

export function detail(view, hit, index, section, range) {
  const { ui } = view;
  const { t, distance, duration } = ui;
  const { route } = hit;
  const { lengthM } = section;
  const cycling = route.kind === 'bicycle';
  const root = node('section', 'tr-detail');
  const plot = row('tr-plot');
  const slider = node('input', 'tr-scrub');
  const marker = node('output', 'tr-marker');
  const status = live();
  const visual = row('tr-visual', plot, slider, marker);
  let diagram, plan, closed = false;
  const seek = value => change('seek', value);
  const stops = stopList(section, ui, range.reverse, seek);
  stops.root.addEventListener('change', position);

  slider.type = 'range';
  slider.min = '0';
  slider.max = String(lengthM);
  slider.step = '1';
  slider.setAttribute('aria-label', t('구간 위치', 'Section position'));
  slider.oninput = () => change('seek', slider.valueAsNumber);
  const start = button(t('시작점 지정', 'Set start'), () => change('start'));
  const end = button(t('도착점 지정', 'Set finish'), () => change('end'));
  const flip = button(t('방향 전환', 'Reverse'), () => change('reverse'));
  const reset = button(t('범위 초기화', 'Reset range'), () => change('reset'));
  visual.append(row('tr-edges', start, end, flip, reset));

  const headingText = node('h3', '', t('선택 범위', 'Selection'));
  const span = node('span', 'tr-note');
  const total = node('strong', 'tr-estimate');
  const elevation = node('span', 'tr-note');
  const origin = node('span', 'tr-note');
  const speedLabel = node('label', 'tr-speed', t('가정 속도', 'Assumed speed'));
  const speeds = cycling ? [8, 12, 16, 20, 24] : [2, 3, 4, 5, 6];
  const speed = select(speedLabel.textContent, speeds.map(n => [String(n), n + ' km/h']),
    cycling ? '16' : '4', estimate);
  speedLabel.append(speed);
  const save = button('', savePlan, 'tr-save');
  const go = button(t('시작점으로 이동 후 안내', 'Travel to start and guide'), () => begin(false), 'tr-start-guide');
  const here = button(t('현재 위치에서 안내', 'Guide from here'), () => begin(true));
  const info = terrain(section, ui);
  const side = row('tr-plan', row('tr-plan-title', headingText, save), span, total, speedLabel,
    elevation, origin, row('tr-depart', go, here), status, info.root);
  root.append(heading(view, route, index), row('tr-detail-grid', visual, side), stops.root, sourceNote(route, t));

  function saved() {
    return view.plans.some(p => p.id === route.id && p.index === index &&
      p.loM === range.loM && p.hiM === range.hiM && p.reverse === range.reverse);
  }

  function saveLabel() {
    const replacing = view.plans.some(p => p.id === route.id);
    save.textContent = saved() ? t('저장 해제', 'Remove saved')
      : replacing ? t('저장한 범위 교체', 'Replace saved range') : t('코스 저장', 'Save route');
  }

  function savePlan() {
    const removing = saved();
    try {
      const next = storePlan(view.plans, route, index, removing ? null : range);
      view.plans.splice(0, view.plans.length, ...next);
      saveLabel();
      status.textContent = removing ? t('저장을 해제했습니다.', 'Removed from saved routes.')
        : t('이 기기에 범위와 방향을 저장했습니다.', 'Range and direction saved on this device.');
    } catch {
      status.textContent = t('이 기기의 저장 공간을 사용할 수 없습니다.', 'Device storage is unavailable.');
    }
  }

  async function begin(fromHere) {
    if (fromHere && !nearSelection(view.here(), plan.points)) {
      here.hidden = true;
      status.textContent = t('안내를 시작하지 못했습니다.', 'Could not start guidance.');
      go.focus();
      return;
    }
    go.disabled = here.disabled = true;
    status.textContent = t('안내 준비 중', 'Preparing guidance');
    try {
      const ok = await view.depart(range, plan, fromHere);
      if (!closed) status.textContent = ok === false
        ? t('안내를 시작하지 못했습니다.', 'Could not start guidance.') : '';
    } catch {
      if (!closed) status.textContent = t('안내를 시작하지 못했습니다.', 'Could not start guidance.');
    } finally {
      if (!closed) go.disabled = here.disabled = false;
    }
  }

  function estimate() {
    const minutes = estimateMinutes(plan.lengthM, Number(speed.value));
    total.textContent = distance(plan.lengthM) + ' / ' + t('예상 시간', 'Est. time') + ' ' + duration(minutes);
  }

  function selection() {
    plan = segmentPlan(section, range);
    const { reverse, loM, hiM } = range;
    flip.setAttribute('aria-pressed', String(reverse));
    span.textContent = (reverse ? t('역방향', 'Reverse') : t('순방향', 'Forward')) +
      ' / ' + loM + ' m → ' + hiM + ' m';
    const { relief } = plan;
    elevation.hidden = !relief;
    elevation.textContent = relief ? t('예상 고도', 'Est. elevation') + ' ' +
      relief.min + ' m ~ ' + relief.max + ' m' : '';
    const location = view.here();
    here.hidden = !nearSelection(location, plan.points);
    origin.textContent = t('시작점까지 직선거리', 'Straight line to start') + ' ' +
      distance(meters(location, plan.origin));
    estimate();
    saveLabel();
    info.refresh(reverse);
  }

  function position() {
    const { cursorM, reverse } = range;
    const height = groundAt(section.profile, reverse ? 1 - cursorM / lengthM : cursorM / lengthM);
    slider.value = String(cursorM);
    marker.value = t('구간 위치', 'Section position') + ' ' + cursorM + ' m' +
      (height == null ? '' : ' / ' + t('예상 고도', 'Est. elevation') + ' ' + height + ' m');
    slider.setAttribute('aria-valuetext', marker.value);
    diagram.update({ ...range, stops: stops.update(range) });
  }

  function rebuild() {
    diagram?.destroy();
    diagram = createDiagram(plot, section, { cycling, reverse: range.reverse, en: ui.en, onSeek: seek });
  }

  function change(action, value) {
    if (closed) return;
    const next = changeRange(range, lengthM, action, value);
    if (next === range) {
      status.textContent = t('선택 범위는 50 m 이상이어야 합니다.', 'Select at least 50 m.');
      return;
    }
    range = next;
    status.textContent = '';
    if (action === 'reverse') rebuild();
    if (action !== 'seek') selection();
    position();
  }

  if (!Number.isFinite(range.cursorM)) range = { ...range, cursorM: range.loM };
  rebuild();
  selection();
  position();
  function destroy() {
    closed = true;
    stops.root.removeEventListener('change', position);
    diagram.destroy();
  }
  return { root, destroy };
}
