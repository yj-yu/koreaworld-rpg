import { element, button } from '../directory-controls.js';
import { guide, retrace, compass, arrows, barrier, galleryAdvice } from './exhibition.js';
import { floorDrawing } from './gallery-floor.js';
import { invite, readInvite, improve } from './floor-draft.js';

export function trialRoom(parent, t, onFinish) {
  const root = element('div', parent, null, 'st-record st-trial');
  const headline = element('strong', root);
  const canvas = element('canvas', root);
  canvas.width = 800;
  canvas.height = 450;
  canvas.tabIndex = 0;
  const info = element('output', root);
  const controls = element('div', root, null, 'st-tools');
  const dirs = compass.map(dir => button(controls, arrows[dir], () => walk(dir)));
  const options = element('div', root, null, 'st-tools');
  const undo = button(options, t('한 칸 돌아가기', 'Retrace one step'), () => set(state.path.slice(0, -1)));
  button(options, t('입구에서 다시', 'Restart at entrance'), () => set(''));
  const hint = button(options, t('길 찾기 도움', 'Ask for directions'), () => {
    assisted = true;
    const tip = galleryAdvice(plan, state);
    if (tip.type === 'step') {
      draw(tip);
      comment.textContent = t('다음 칸 ', 'Next tile ') + arrows[tip.direction];
    } else if (tip.type === 'back') {
      comment.textContent = t('돌아갈 칸 수 ', 'Steps to retrace ') + (state.path.length - tip.path.length);
    } else comment.textContent = t('더 짧은 구간에서 다시 시도하세요.', 'Try again closer to the exit.');
  });
  const show = button(options, t('설계자 경로 재생', 'Watch designer route'), () => {
    assisted = true;
    playback.value = '0';
    film.hidden = false;
    seek();
  });
  const film = element('div', root, null, 'st-record');
  const playback = element('input', film);
  playback.type = 'range';
  playback.min = 0;
  playback.setAttribute('aria-label', t('관람 경로 되짚기', 'Scrub through walk'));
  playback.oninput = seek;
  const filmControls = element('div', film, null, 'st-tools');
  button(filmControls, '←', () => { playback.stepDown(); seek(); });
  button(filmControls, '→', () => { playback.stepUp(); seek(); });
  button(filmControls, t('내 동선으로', 'Return to my walk'), () => {
    film.hidden = true;
    draw();
  });
  const comment = element('output', root);
  const certificate = element('textarea', root);
  certificate.readOnly = true;
  certificate.setAttribute('aria-label', t('완주 도전 코드', 'Completed challenge code'));
  certificate.onfocus = () => certificate.select();
  const review = button(root, t('회전 수 줄이기', 'Look for fewer turns'), () => {
    const result = improve(plan, state.path);
    example = result.walk;
    comment.textContent = (result.proven ? t('최소 회전 ', 'Minimum turns ') :
      t('탐색 중 찾은 회전 수 ', 'Best turns found ')) + example.turns;
    show.disabled = false;
  });

  let plan, example, state, assisted, hit;
  const keys = { ArrowUp: 'N', ArrowDown: 'S', ArrowLeft: 'W', ArrowRight: 'E' };
  canvas.onkeydown = event => {
    if (!Object.hasOwn(keys, event.key)) return;
    event.preventDefault();
    event.stopPropagation();
    walk(keys[event.key]);
  };
  canvas.onclick = event => {
    const rect = canvas.getBoundingClientRect();
    const d = hit((event.clientX - rect.left) * 800 / rect.width, (event.clientY - rect.top) * 450 / rect.height);
    if (d) walk(d);
  };

  function seek() {
    comment.textContent = t('관람 중에는 내 동선이 유지됩니다.', 'Your walk is paused during playback.');
    draw(null, retrace(plan, example.path.slice(0, Number(playback.value))));
  }
  function draw(tip, current = state) {
    hit = floorDrawing(canvas, plan, current, tip);
    info.textContent = current.visited.size + '/' + plan.tiles.length + t('칸 / 회전 ', ' tiles / Turns ') +
      current.turns + (example ? t(' / 설계자 ', ' / Designer ') + example.turns : '') +
      (assisted ? t(' / 연습 중', ' / Assisted') : '');
    canvas.setAttribute('aria-label', info.textContent + ' ' + [...current.path].map(d => arrows[d]).join(''));
    dirs.forEach((key, i) => key.disabled = !film.hidden || Boolean(barrier(plan, state, compass[i])));
    undo.disabled = !state.path || !film.hidden;
    hint.disabled = state.complete || !film.hidden;
    show.disabled = !example || !film.hidden;
    review.hidden = !state.complete || !film.hidden;
    certificate.hidden = !state.complete || !film.hidden;
    certificate.value = state.complete ? invite(plan, state.path) : '';
  }
  function walk(dir) {
    if (!film.hidden) return;
    const next = guide(plan, state, dir);
    if (next) set(next.path);
  }
  function set(path) {
    film.hidden = true;
    state = retrace(plan, path);
    draw();
    comment.textContent = '';
    if (state.complete) {
      comment.textContent = example && state.turns < example.turns ?
        t('설계자보다 적게 꺾었습니다!', 'You beat the designer!') : t('전시장 완주!', 'Gallery finished!');
      onFinish(plan, state, assisted);
    } else if (dirs.every(b => b.disabled)) {
      comment.textContent = t('막다른 길입니다. 한 칸 돌아가세요.', 'Dead end. Step back one tile.');
    }
  }
  root.hidden = true;
  return {
    root,
    clear() { root.hidden = true; },
    load(next, route = null) {
      plan = next;
      example = route;
      assisted = false;
      root.hidden = false;
      playback.max = plan.tiles.length - 1;
      headline.textContent = example ? t('초대받은 전시', 'Guest challenge') : t('시험 관람', 'Trial walk');
      set('');
    },
    importCode(value) {
      const parsed = readInvite(value);
      if (!parsed) return false;
      this.load(parsed.plan, parsed.example);
      return true;
    },
  };
}
