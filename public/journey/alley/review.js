import { postActions } from './lamplight.js';
import { splitReview } from './challenge-review.js';
import { searchActions } from './tracking.js';
import { rescueActions } from './high-water.js';
import { footprints, playback } from './footprints.js';
import { choice, raining } from './day.js';

export function reviewWalk(live, ui) {
  const { t, label, button, append, section, update, exit, story, right, actionbar, assist } = ui;
  const offer = live.state.result === 'home' ? ui.challenge : null;
  const track = footprints(live, offer?.keys);
  const split = offer && splitReview(live, offer, ui);
  const player = playback(track, update);
  const { block } = track;
  let practice = false, forecast = null, confirm = false;
  function name(key) {
    const pad = block.byId.get(key);
    return pad ? label(pad) : t(key);
  }
  function stop() {
    player.stop();
    confirm = false;
    forecast = null;
  }
  function background() {
    if (document.hidden && player.running) {
      stop();
      update();
    }
  }
  document.addEventListener('visibilitychange', background);

  function seek(n, source = track.selection) {
    stop();
    if (source === 'raceOther') practice = false;
    const forward = n === track.cursor + 1 && source === track.selection;
    track.select(source, n);
    update(forward ? track.last?.path : null);
  }

  function choose(key) {
    stop();
    if (!practice) {
      update();
      story.textContent = t('lookAt');
      return;
    }
    const result = track.tryMove(key);
    update(result.path);
    if (result.error) story.textContent = t(result.error);
  }

  function controls() {
    const list = section(actionbar, 'row');
    for (const source of track.sources) {
      const b = button(list, t(source), source, () => {
        practice = false;
        seek(track.cursor, source);
      });
      b.setAttribute('aria-pressed', String(source === track.selection));
    }
    const range = append(actionbar, 'input');
    range.type = 'range';
    range.min = '0';
    range.max = String(track.length);
    range.value = String(track.cursor);
    range.dataset.cat = 'scrub';
    range.setAttribute('aria-label', t('scrub'));
    range.addEventListener('change', () => seek(Number(range.value)));
    range.disabled = !track.length;
    const row = section(actionbar, 'row');
    button(row, t('rewind'), 'rewind', () => seek(track.cursor - 1)).disabled = !track.cursor;
    button(row, t(player.running ? 'pauseWalk' : 'playWalk'), 'playWalk', () => {
      if (player.running) {
        stop();
        update();
      } else {
        stop();
        practice = false;
        player.play();
      }
    }).disabled = !track.length;
    button(row, t('advance'), 'advance', () => seek(track.cursor + 1)).disabled = track.cursor === track.length;
    append(row, 'strong', track.cursor + ' / ' + track.length);
    const choices = section(actionbar, 'row');
    button(choices, t('returnWalk'), 'returnWalk', () => exit(false));
    if (track.selection !== 'raceOther' && track.state.result !== 'night') {
      button(choices, t(confirm ? 'confirmWalk' : 'resumeWalk'), 'resumeWalk', () => {
        if (!confirm) {
          stop();
          confirm = true;
          update();
        } else if (track.adopt()) exit(true);
        else story.textContent = t('changedWalk');
      }).className = 'ac-primary';
    }
  }

  function planning() {
    if (track.selection === 'raceOther') {
      append(right, 'p', t('racePeek'));
      return;
    }
    append(right, 'p', t(practice ? 'practiceHelp' : 'inspectHelp'));
    const row = section(right, 'row');
    button(row, t('practice'), 'practice', () => {
      stop();
      practice = !practice;
      update();
    }).setAttribute('aria-pressed', String(practice));
    button(row, t('checkPath'), 'checkPath', () => {
      stop();
      forecast = track.diagnose();
      update();
    });
    if (forecast) {
      const box = section(right, 'goals');
      box.setAttribute('role', 'status');
      if (forecast.possible) {
        append(box, 'strong', t('forecast') + ' / ' + forecast.finish);
        if (forecast.next) append(box, 'div', t('next') + ' / ' + name(forecast.next));
      } else if (forecast.fork >= 0) {
        const n = forecast.fork;
        button(box, t('firstSafe') + ' / ' + n, 'safe', () => seek(n));
      } else append(box, 'p', t('noRoute'));
    }
    if (!practice || track.state.result) return;
    for (const key of ['watch', 'rest', 'call', 'blink', 'eat', 'beckon', ...rescueActions, ...searchActions, ...postActions]) {
      if (!choice(block, track.state, key).error) {
        button(assist, t(key), 'try-' + key, () => choose(key));
      }
    }
    const places = section(right, 'choices');
    for (const pad of block.pads) {
      const move = choice(block, track.state, pad.id);
      if (move.error) continue;
      const n = block.pads.indexOf(pad) + 1;
      button(places, n + ' ' + label(pad) + ' / −' + move.path.cost, 'try-' + pad.id, () => choose(pad.id));
    }
  }

  function comparison() {
    const { reference, fork, current, other } = track.compare();
    const compare = track.selection !== reference;
    const table = append(right, 'table', '', 'ac-compare');
    append(table, 'caption', t('routeStats'));
    const head = append(append(table, 'thead'), 'tr');
    append(head, 'th', t('turn'));
    append(head, 'th', t(track.selection) + ' / ' + current.state.turn);
    if (compare) append(head, 'th', t(reference) + ' / ' + other.state.turn);
    const body = append(table, 'tbody');
    for (const [key, field] of [
      ['spent'], ['gained'], ['waits'], ['jumps'], ...(block.kitten ? [['calls']] : []),
      ['rainCount', 'rain'], ['gapTotal', 'travelled'],
    ]) {
      const row = append(body, 'tr');
      append(row, 'th', t(key)).scope = 'row';
      for (const step of compare ? [current, other] : [current]) {
        const n = step[field ?? key];
        append(row, 'td', key === 'gapTotal' ? n.toFixed(2) : String(n));
      }
    }
    if (compare && fork !== null) {
      button(right, t('fork') + ' / ' + (fork + 1), 'fork', () => seek(fork));
    }
  }

  function log() {
    append(right, 'h3', t('walkLog'));
    const list = section(right, 'choices');
    for (const [n, { state, event }] of track.steps.entries()) {
      const title = event ? name(event.key) : t('startPoint');
      const wet = event && raining(block, n - 1);
      const b = button(list, n + ' / ' + title, 'step-' + n, () => seek(n));
      append(b, 'small', [t('energy') + ' ' + state.energy, wet ? t('wetNow') : ''].filter(Boolean).join(' / '));
      if (n === track.cursor) b.setAttribute('aria-current', 'step');
    }
  }

  function render() {
    controls();
    if (split && ['raceOther', 'currentWalk'].includes(track.selection)) split.render(right, track, seek);
    planning();
    comparison();
    log();
  }
  function dispose() {
    stop();
    document.removeEventListener('visibilitychange', background);
  }
  return { track, choose, render, dispose, get positions() { return split?.positions(track); } };
}
