import { button, element, select } from '../directory-controls.js';
import { banners } from './procession.js';
import { checkMarch } from './parade-log.js';

const messages = {
  meet: ['같은 칸에 모입니다.', 'Two poles meet on one tile.'],
  pass: ['서로 통과할 수 없습니다.', 'Poles cannot swap places.'],
  gate: ['아직 문이 닫혀 있습니다.', 'The gate is still closed.'],
  rest: ['한 박자 쉬어야 합니다.', 'Rest for one beat.'],
  pair: ['짝과 함께 들어가세요.', 'Arrive with the matching pole.'],
  capacity: ['동시에 움직이는 인형이 너무 많습니다.', 'Too many poles moving at once.'],
  late: ['마감 박자를 넘깁니다.', 'Past the beat limit.'],
  done: ['이미 도착했습니다.', 'Already at the finish.'],
  finish: ['도착한 인형은 움직이지 않습니다.', 'Finished puppets stay in place.'],
  unknown: ['박자 기록을 확인하세요.', 'Check the beat record.'],
};

export function describeSignal(t, result) {
  if (!result.error) return '';
  const prefix = result.failedAt ? t('실패 박자 ', 'Failed beat ') + result.failedAt + ' / ' : '';
  const roles = [result.i, result.j].filter(i => i != null).map(i => banners[i]).join(' + ');
  return prefix + t(...messages[result.error]) + (roles ? ' ' + roles : '');
}

export function maskLabel(t, mask) {
  return banners.filter((_, i) => mask & 1 << i).join(' + ') || t('전원 대기', 'All wait');
}

export function readRoads(parent, scene, t) {
  const { map } = scene;
  parent.replaceChildren();
  element('small', parent, t('동시 이동 한도 ', 'Simultaneous limit ') + map.capacity +
    t(' / 최고 등급 ', ' / Top grade ') + scene.par + t('박', ' beats'));
  for (const [i, trail] of map.trails.entries()) {
    const card = element('div', parent, null, 'st-record');
    const line = trail.map((at, n) => {
      if (!n) return '(' + (at % map.width + 1) + ', ' + (Math.floor(at / map.width) + 1) + ')';
      const diff = at - trail[n - 1];
      return diff === 1 ? '→' : diff === -1 ? '←' : diff > 0 ? '↓' : '↑';
    });
    element('strong', card, banners[i] + ' ' + line.join(' '));
    for (const [actor, step, bits] of map.gates) if (i === actor) {
      element('small', card, t('문이 열리는 순서 / 이동 ', 'Gate cycle / Step ') + step + ' / ' +
        [...bits].map(b => b === '1' ? '○' : '×').join(' '));
    }
    for (const [actor, step] of map.pauses) if (i === actor) {
      element('small', card, t('이동 후 한 박자 쉬기 ', 'Pause after step ') + step);
    }
  }
  map.pairs.forEach(([i, a, j, b], k) => {
    element('span', parent, t('동시 도착 ', 'Synchronise ') + (k + 1) +
      ' / ' + banners[i] + ' ' + a + ' + ' + banners[j] + ' ' + b);
  });
}

export function cueStrip(parent, t, update, source) {
  const root = element('details', parent, null, 'st-parade-strip');
  element('summary', root, t('박자표 고치기', 'Retime the parade'));
  element('small', root, t('버튼을 누르면 해당 박자를 보내기 직전으로 갑니다. 끼워 넣거나 바꾼 뒤 뒷부분에서 충돌하면 원래 기록을 유지합니다.',
    'Jump to just before any beat. If a later collision follows an edit, the original sequence is preserved.'));
  const timeline = element('div', root, null, 'st-tools');
  const options = element('div', root, null, 'st-tools');
  const mode = select(options, [
    ['branch', t('여기서 다시 시작', 'Branch from here')],
    ['replace', t('다음 박자 덮기', 'Replace next beat')],
    ['insert', t('한 박자 삽입', 'Insert beat')],
  ]);
  mode.setAttribute('aria-label', t('박자 수정 방식', 'Beat editing mode'));
  const remove = button(options, t('다음 박자 빼기', 'Drop next beat'), () => update(source().remove()));
  const reverse = button(options, t('마지막으로 이동', 'Jump to end'), () => {
    source().seek(source().full.beat);
    update();
  });
  return {
    get mode() { return mode.value; },
    reset() { mode.value = 'branch'; },
    render() {
      const desk = source();
      remove.disabled = reverse.disabled = desk.cursor === desk.full.beat;
      timeline.replaceChildren();
      [...desk.full.code].forEach((c, i) => {
        const key = button(timeline, (i + 1) + ' ' + maskLabel(t, parseInt(c, 16)), () => {
          desk.seek(i);
          update();
        });
        key.setAttribute('aria-pressed', String(i === desk.cursor));
      });
    },
  };
}

export function paradeExchange(parent, t, load) {
  const root = element('details', parent, null, 'st-parade-export');
  element('summary', root, t('행렬 연습 코드', 'Parade rehearsal code'));
  const saved = element('textarea', root);
  saved.readOnly = true;
  saved.setAttribute('aria-label', t('행렬 박자 기록', 'Parade beats'));
  saved.onfocus = () => saved.select();
  const incoming = element('textarea', root);
  incoming.maxLength = 55;
  incoming.placeholder = t('공유받은 박자표', 'Shared beat sequence');
  incoming.setAttribute('aria-label', incoming.placeholder);
  const preview = element('output', root);
  const read = button(root, t('이 박자표로 연습', 'Rehearse this sequence'), () => {
    const result = checkMarch(incoming.value.trim());
    if (result) load(result.index, result.state.code);
  });
  read.disabled = true;
  incoming.oninput = () => {
    const result = checkMarch(incoming.value.trim());
    read.disabled = !result;
    preview.textContent = result ? t(...result.scene.title) + ' / ' + result.state.beat +
      ' ' + '★'.repeat(result.stars) : t('재생할 수 없는 박자표입니다.', 'This sequence cannot be replayed.');
  };
  return slip => { saved.value = slip; };
}
