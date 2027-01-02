import { button, element } from '../../directory-controls.js';
import { alphabet, arrows, delivered } from './floor.js';
import { decode, review } from './manifest.js';
import { paint } from './paint.js';
import { stages } from './levels.js';

export function dispatch(parent, t, game, adopt) {
  const panel = element('details', parent, null, 'kc-shipping');
  element('summary', panel, t('출고 경로 교환과 복기', 'Share and replay routes'));
  const code = element('textarea', panel);
  code.readOnly = true;
  code.setAttribute('aria-label', t('현재 출고 코드', 'Current route code'));
  button(panel, t('현재 경로 복기', 'Replay current route'), () => open(game.index, game.path));
  const best = button(panel, t('최고 기록 복기', 'Replay best route'), () => open(game.index, game.best.path));
  const entry = element('textarea', panel);
  entry.maxLength = 1512;
  entry.setAttribute('aria-label', t('받은 출고 코드', 'Incoming route code'));
  button(panel, t('받은 경로 미리 보기', 'Preview incoming route'), () => {
    const data = decode(entry.value.trim());
    if (data) open(data.index, data.path);
    else {
      preview.hidden = true;
      info.textContent = t('창고 번호와 이동 순서를 확인하세요.', 'Check the warehouse number and moves.');
    }
  });
  const info = element('output', panel);
  const preview = element('div', panel, null, 'kc-depot-film');
  preview.hidden = true;
  const title = element('strong', preview);
  const scene = element('canvas', preview);
  const summary = element('output', preview);
  const range = element('input', preview);
  range.type = 'range';
  range.min = 0;
  range.setAttribute('aria-label', t('복기할 걸음', 'Replay step'));
  const keys = element('div', preview, null, 'kc-tools');
  const back = button(keys, t('앞 밀기', 'Previous push'), () => { film.back(); frame(); });
  const left = button(keys, '−1', () => go(film.position - 1));
  const right = button(keys, '+1', () => go(film.position + 1));
  const forward = button(keys, t('다음 밀기', 'Next push'), () => { film.forward(); frame(); });
  const record = element('p', preview);
  element('small', preview, t('이어 하면 이 창고의 진행 중인 경로가 교체됩니다. 최고 기록은 남습니다.',
    'Continuing replaces the current route in this warehouse. Your best stays on file.'));
  button(preview, t('여기부터 이어 하기', 'Continue from this step'), () => {
    const { index, prefix } = film;
    panel.open = false;
    preview.hidden = true;
    adopt(index, prefix);
  });
  let film;
  function go(n) {
    if (film.seek(n)) frame();
  }
  range.oninput = () => go(range.valueAsNumber);
  function open(index, path) {
    film = review(index, path);
    title.textContent = t(...stages[index].title);
    info.textContent = '';
    preview.hidden = false;
    range.max = path.length;
    frame();
  }
  function frame() {
    paint(scene, film.board, film.state);
    range.value = film.position;
    back.disabled = left.disabled = !film.position;
    forward.disabled = right.disabled = film.position === film.path.length;
    summary.textContent = film.position + ' / ' + film.path.length + t('걸음, 밀기 ', ' steps, pushes ') +
      film.state.pushes + (delivered(film.board, film.state) ? ' ✓' : '');
    const letters = film.path.slice(Math.max(0, film.position - 8), film.position);
    const future = film.path.slice(film.position, film.position + 8);
    const symbols = path => [...path].map(letter => arrows[alphabet.indexOf(letter)]).join('');
    record.textContent = symbols(letters) + ' │ ' + symbols(future);
  }
  return () => {
    code.value = game.code;
    best.disabled = !game.best;
  };
}
