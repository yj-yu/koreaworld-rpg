import { mailPin, mailPanel, mailProgress } from './post-panel.js';
import { postHere, lightAt } from './lamplight.js';
import { deliveries } from './post-streets.js';
import { school } from './school.js';
import { courseBook, teach } from './school-panel.js';
import { schoolStyle } from './school-style.js';
import { cupPanel } from './cup-panel.js';
import { cupStyle } from './cup-style.js';
import { lobby, raceProgress, sendWalk } from './challenge-panel.js';
import { challengeStyle } from './challenge-style.js';
import { searches } from './search-streets.js';
import { searchProgress, cluePin, searchHere, caseNotes } from './search-panel.js';
import { floods } from './flood-streets.js';
import { countFriends, riverPin, actionHere, riverPanel } from './rescue-panel.js';
import { itinerary } from './itinerary.js';
import { addCircuits, stagePanel } from './stages.js';
import { editor } from './editor.js';
import { editorStyle } from './editor-style.js';
import { cellName } from './blueprint.js';
import { reviewWalk } from './review.js';
import { destinations, signals } from './night-panel.js';
import { blocks, evenings } from './blocks.js';
import { choice, heatMark, present, raining, sunny } from './day.js';
import { trail } from './trail.js';
import { outing, readNotebook } from './notebook.js';
import { view } from './view.js';
import { words } from './words.js';
import { css } from './style.js';

function append(parent, tag, text = '', cls = '') {
  const el = document.createElement(tag);
  el.className = cls;
  el.textContent = text;
  parent.append(el);
  return el;
}
function button(parent, text, key, run) {
  const b = append(parent, 'button', text);
  b.type = 'button';
  b.dataset.cat = key;
  b.addEventListener('click', run);
  return b;
}
const section = (parent, name) => append(parent, 'div', '', 'ac-' + name);
const span = (a, b) => String(a + 1) + '-' + (b + 1);

export function openAlley(city, T) {
  const active = document.getElementById('alley-day');
  if (active) return active;
  const i18n = globalThis.__i18n;
  const tr = s => i18n?.on ? i18n.tr(s) : s;
  const t = k => tr(words[k]);
  const saved = city.core.saved.alleyBook;
  let expected = JSON.stringify(saved);
  const data = saved === undefined ? {} : readNotebook(saved);
  const sessions = new Map();
  const journeys = new Map();
  let run, challenge, pending, meet, entrant, drill, catalogue;
  const book = school();
  const modal = append(document.body, 'dialog');
  modal.id = 'alley-day';
  modal.setAttribute('aria-label', t('title'));
  modal.translate = false;
  append(modal, 'style', css + editorStyle + challengeStyle + cupStyle + schoolStyle);
  const top = section(modal, 'top');
  const title = append(top, 'strong', t('title'));
  button(top, '×', 'close', () => modal.close()).setAttribute('aria-label', t('close'));
  const page = section(modal, 'page');
  page.tabIndex = -1;
  const directory = section(page, 'blocks');
  const training = section(page, 'school');
  const competition = section(page, 'cup');
  const design = section(page, 'editor');
  let workshop, lastCode;
  const play = section(page, 'play');
  const left = section(play, 'left');
  const header = section(left, 'row');
  const back = button(header, '← ' + t('back'), 'back', () => drill ? showSchool() : entrant ? showCup() : block.custom && !challenge ? showEditor() : showBlocks());
  const turn = append(header, 'strong');
  const stats = section(left, 'stats');
  const stage = section(left, 'stage');
  stage.setAttribute('role', 'group');
  stage.setAttribute('aria-label', t('view'));
  const controls = section(left, 'row');
  const story = section(left, 'story');
  story.setAttribute('role', 'status');
  const right = section(play, 'right');
  const warning = append(modal, 'small', '', 'ac-warning');
  warning.setAttribute('role', 'status');
  let game, block, suggestion, review, flat = false;
  const label = pad => pad.cell !== undefined ? cellName(pad.cell) + ' ' + t(pad.name) : t(pad.id === 'bowl' ? 'bowlSpot' : pad.id);
  const scene = view(T, stage, choose, label, () => {
    flat = true;
    warn();
  });
  for (const [key, delta, text] of [['left', -1, '↶'], ['top', 0, '▦'], ['right', 1, '↷']]) {
    const b = button(controls, text, key, () => scene.rotate(delta));
    b.setAttribute('aria-label', t(key));
    b.title = t(key);
  }
  const shared = { append, section, button, t, tr, label };
  const actionbar = section(left, 'row');
  const assist = section(left, 'assist');

  function warn() {
    warning.textContent = [flat && t('flat'), game && !drill && !challenge && !entrant && !(run ?? sessions.get(block.id)).stored && t('failed')].filter(Boolean).join(' ');
    controls.hidden = flat;
  }

  function endReview() {
    review?.dispose();
    review = null;
    play.classList.remove('ac-review');
  }
  function beginReview() {
    suggestion = null;
    const live = game;
    review = reviewWalk(live, {
      challenge,
      t, label, button, append, section, update, story, right, actionbar, assist,
      exit() {
        endReview();
        game = live;
        title.textContent = tr(block.title);
        update();
        page.scrollTop = 0;
        page.focus({ preventScroll: true });
      },
    });
    game = review.track;
    play.classList.add('ac-review');
    title.textContent = t('review') + ' / ' + tr(block.title);
    update();
    page.scrollTop = 0;
    page.focus({ preventScroll: true });
  }

  function showEditor() {
    endReview();
    scene.detach();
    game = null;
    block = null;
    run = null;
    warning.textContent = '';
    title.textContent = t('workshop');
    competition.hidden = play.hidden = directory.hidden = true;
    design.hidden = false;
    workshop ??= editor(city, design, {
      append, section, button, t, back: showBlocks,
      play({ block: custom, code }) {
        if (code !== lastCode) {
          sessions.set(custom.id, outing(custom));
          lastCode = code;
        }
        enter(sessions.get(custom.id).block);
      },
    });
    workshop.render();
    page.scrollTop = 0;
    page.focus({ preventScroll: true });
  }

  function beginLesson(item) {
    drill = book.start(item);
    enter(item.block, drill);
    title.textContent = t(item.id + 'Title');
  }

  function showSchool() {
    endReview();
    scene.detach();
    game = block = run = entrant = challenge = drill = null;
    warning.textContent = '';
    title.textContent = t('school');
    competition.hidden = design.hidden = play.hidden = directory.hidden = true;
    training.hidden = false;
    catalogue ??= courseBook(training, book, beginLesson, showBlocks, shared);
    catalogue();
    page.scrollTop = 0;
    page.focus({ preventScroll: true });
  }

  function showCup() {
    endReview();
    scene.detach();
    game = block = run = entrant = challenge = null;
    warning.textContent = '';
    title.textContent = t('cupTitle');
    design.hidden = play.hidden = directory.hidden = true;
    competition.hidden = false;
    if (!meet) {
      button(competition, '← ' + t('back'), 'cup-directory', showBlocks);
      meet = cupPanel(section(competition, 'cup-body'), shared, entry => {
        entrant = entry;
        enter(entry.game.block, entry.game);
      });
    }
    meet.render();
    page.scrollTop = 0;
    page.focus({ preventScroll: true });
  }

  function accept(offer) {
    if (pending?.offer !== offer) pending = { offer, session: outing(offer.block) };
    enter(offer.block, pending.session, offer);
  }

  function showBlocks() {
    const fromSchool = !training.hidden;
    training.hidden = true;
    drill = null;
    const fromCup = !competition.hidden;
    competition.hidden = true;
    entrant = null;
    const returning = !!challenge;
    challenge = null;
    design.hidden = true;
    endReview();
    scene.detach();
    play.hidden = true;
    directory.hidden = false;
    directory.replaceChildren();
    title.textContent = t('title');
    const train = button(directory, '', 'school', showSchool);
    train.className = 'ac-training';
    append(train, 'strong', t('school'));
    append(train, 'span', t('schoolAbout'));
    if (book.count) append(train, 'small', t('schoolClear') + ' ' + book.count);
    const invite = lobby(directory, pending?.offer, accept, shared);
    append(directory, 'h2', t('intro'));
    for (const [i, b] of [...blocks, ...floods, ...searches, ...deliveries].entries()) {
      if (b === deliveries[0]) append(directory, 'h2', t('postTitle'));
      if (b === searches[0]) append(directory, 'h2', t('searchTitle'));
      if (b === floods[0]) append(directory, 'h2', t('rescueTitle'));
      if (b === evenings[0]) append(directory, 'h2', t('evening'));
      const session = sessions.get(b.id);
      const entry = data?.[b.id];
      const record = session?.record ?? entry?.best;
      const count = session?.state.turn ?? entry?.trail.length;
      const card = button(directory, '', b.id, () => enter(b));
      if (b.kitten || b.post) card.className = 'ac-dusk';
      append(card, 'small', String(i + 1).padStart(2, '0') + ' / ' + t('turn') + ' ' + b.turns);
      append(card, 'strong', tr(b.title));
      append(card, 'span', tr(b.intro));
      append(card, 'b', (count ? t('continue') : t('start')) + ' →');
      if (record) append(card, 'small', t('best') + ' ' + record.length);
    }
    addCircuits(directory, data?.circuits, startRoute, { append, button, t });
    const games = button(directory, '', 'street-cup', showCup);
    games.className = 'ac-games';
    append(games, 'strong', t('cupTitle'));
    append(games, 'span', t('cupIntro'));
    const create = button(directory, '', 'workshop', showEditor);
    create.className = 'ac-create';
    append(create, 'strong', t('workshop'));
    append(create, 'span', t('workIntro'));
    append(directory, 'p', t('fiction'));
    game = null;
    warning.textContent = '';
    page.scrollTop = 0;
    if (modal.open && fromSchool) train.focus();
    else if (modal.open && fromCup) games.focus();
    else if (modal.open && returning) invite.focus();
    else if (modal.open) directory.querySelector('[data-cat="' + (run?.route.id ?? block?.id ?? 'workshop') + '"]')?.focus();
  }

  function persist(id, row) {
    if (!data) return false;
    const book = { ...data, [id]: row };
    const ok = city.storeAlleyBook(book, expected);
    if (ok) expected = JSON.stringify(book);
    data[id] = row;
    return ok;
  }

  function startRoute(route) {
    if (!journeys.has(route.id)) {
      const saved = data?.circuits?.[route.id];
      journeys.set(route.id, itinerary(route, saved, (id, row) =>
        persist('circuits', { ...data?.circuits, [id]: row })));
    }
    run = journeys.get(route.id);
    nextStage();
  }

  function nextStage() {
    enter(run.game.block, run.game);
  }

  function enter(b, routeGame, offer = null) {
    competition.hidden = true;
    training.hidden = true;
    if (routeGame !== drill) drill = null;
    challenge = offer;
    if (!routeGame || offer) run = null;
    block = b;
    design.hidden = true;
    back.textContent = '← ' + t(drill ? 'schoolBack' : entrant ? 'cupBack' : b.custom && !challenge ? 'editPlan' : 'back');
    suggestion = null;
    if (!routeGame && !sessions.has(b.id)) sessions.set(b.id, outing(b, data?.[b.id], persist));
    game = routeGame ?? sessions.get(b.id);
    play.hidden = false;
    directory.hidden = true;
    title.textContent = tr(b.title);
    scene.connect({ block, get state() { return game.state; } });
    update();
    page.scrollTop = 0;
    page.focus({ preventScroll: true });
  }

  function status(pad) {
    const state = game.state;
    const current = state.at === pad.id;
    const attempt = choice(block, state, pad.id);
    const visited = !!(state.found & heatMark(block, pad));
    const gold = sunny(pad, state.turn);
    const kind = current ? 'here' : pad.id === (drill?.tip?.key ?? suggestion) ? 'suggest' :
      visited ? 'done' : gold ? 'sun' : attempt.error ? 'locked' : 'go';
    const parts = [String(block.pads.indexOf(pad) + 1), label(pad)];
    if (pad.shelter) parts.push(t('shelter'));
    if (pad.heat) parts.push((visited ? '✓ ' : '') + t('sun') + ' ' + span(...pad.heat));
    if (block.kitten) parts.push(...destinations(block, state, pad, t));
    else if (!block.post && !block.search && !block.flood && block.guest.at === pad.id) parts.push(t('person'));
    if (current) parts.push(t('current'));
    else if (attempt.error) parts.push(t(attempt.error));
    else if (attempt.path.cost) parts.push('−' + attempt.path.cost);
    const icon = block.post ? mailPin(block, state, pad, parts, t) : block.search ? cluePin(block, state, pad, parts, t) :
      block.flood ? riverPin(block, state, pad, parts, t) : !block.kitten ? '' : pad.id === block.basket ? '★' : '';
    const danger = block.post && !state.result && lightAt(block, pad.id, state.turn + 1) === 'lit';
    return { icon, danger, kitten: pad.id === state.kitten, kind, text: parts.join(' / '), reason: attempt.error };
  }

  function choose(key) {
    if (!game) return;
    if (review) return review.choose(key);
    const update = game.play(key);
    if (update.error) {
      story.textContent = t(update.error);
      return;
    }
    suggestion = null;
    updateView(update.path);
  }

  function updateView(path) {
    update(path);
    if (matchMedia('(max-width:740px)').matches && !document.activeElement?.matches(':focus-visible')) page.scrollTop = 0;
  }

  function update(path) {
    const active = modal.contains(document.activeElement) && document.activeElement.dataset.cat;
    const { state, last } = game;
    const here = block.byId.get(state.at);
    turn.textContent = t('turn') + ' ' + Math.min(block.turns, state.turn + 1) + ' / ' + block.turns;
    stats.replaceChildren();
    if (drill) append(stats, 'strong', t('schoolTurns') + ' ' + drill.used + ' / ' + drill.lesson.budget);
    const progress = block.post ? mailProgress(block, state, t) : block.search ? searchProgress(block, state, t) :
      block.flood ? countFriends(block, state, t) : block.kitten ? t('kitten') + ' #' + (block.pads.indexOf(block.byId.get(state.kitten)) + 1) :
      t('warm') + ' ' + block.pads.filter(p => state.found & heatMark(block, p)).length + ' / 3';
    for (const text of [t('energy') + ' ' + state.energy, progress,
      t(raining(block, state.turn) ? 'wetNow' : 'clear')]) append(stats, 'span', text);
    const failure = block.post ? (state.exposure >= block.post.limit ? 'seenTwice' : 'postLate') :
      block.search ? 'lostTrail' : block.flood ? (['cutOff', 'perchLost'].includes(last?.event) ? last.event : 'waterTimeout') :
      block.kitten ? 'out' : 'night';
    story.textContent = state.result === 'home' ? tr(block.ending) : state.result === 'night' ? t(failure) :
      last ? last.scent ? tr(last.scent) : t(last.event) : tr(block.intro);
    if (last?.spotted && !state.result) story.textContent = t('spotted') + ' ' + story.textContent;
    actionbar.replaceChildren();
    assist.replaceChildren();
    right.replaceChildren();
    if (review) review.render();
    else if (drill) teach(drill, book, { ...shared, actionbar, story, assist, right, choose,
      refresh: updateView, begin: beginLesson, full: b => enter(b),
    });
    else liveControls(state, here, failure);
    const positions = review?.positions;
    scene.update(status, path, positions && { ...positions, me: t('raceMine'), guest: t('raceOther') });
    warn();
    if (active && document.activeElement !== modal.querySelector('[data-cat="' + active + '"]')) {
      const b = modal.querySelector('[data-cat="' + active + '"]:enabled');
      (b || page).focus({ preventScroll: true });
    }
  }

  function showSuggestion(key) {
    suggestion = key;
    update();
    assist.querySelector('button')?.focus({ preventScroll: true });
  }

  function liveControls(state, here, failure) {
    if (!state.result) {
      for (const key of ['rest', 'watch']) button(actionbar, t(key), key, () => choose(key));
      if (block.post) {
        button(actionbar, t('duckLow'), 'duckLow', () => choose('duckLow'));
        const key = postHere(block, state);
        if (key) button(actionbar, t(key), key, () => choose(key)).className = 'ac-primary';
      } else if (block.search || block.flood) {
        const key = block.search ? searchHere(block, state) : actionHere(block, state);
        if (key) button(actionbar, t(key), key, () => choose(key)).className = 'ac-primary';
      } else if (block.kitten) {
        const call = button(actionbar, t('beckon'), 'beckon', () => choose('beckon'));
        if (!choice(block, state, 'beckon').error) call.className = 'ac-primary';
      } else if (here.id === block.guest.at && present(block, state.turn)) {
        const key = ['call', 'blink', 'eat'][state.trust];
        button(actionbar, t(key), key, () => choose(key)).className = 'ac-primary';
      }
      button(actionbar, t('hint'), 'hint', () => {
        const path = trail(block, state);
        if (!path) {
          story.textContent = t('none');
          return;
        }
        showSuggestion(path[0]);
      });
      if (suggestion) {
        const pad = block.byId.get(suggestion);
        append(assist, 'strong', t('next') + ' / ' + (pad ? label(pad) : t(suggestion)));
        button(assist, t('apply'), 'apply', () => choose(suggestion)).className = 'ac-primary';
        button(assist, t('cancel'), 'cancel', () => { suggestion = null; update(); });
      }
    } else {
      append(actionbar, 'strong', t(state.result === 'night' ? failure :
        block.post ? 'delivered' : block.search ? 'foundFriend' : block.flood ? 'evacuated' : block.kitten ? 'nest' : 'home'));
      if (game.record) append(actionbar, 'span', t('best') + ' ' + game.record.length);
    }
    if (run) stagePanel(run, { t, tr, append, section, button, right, actionbar, story, suggest: showSuggestion, next: nextStage });
    if (entrant) {
      const panel = section(right, 'race-status');
      append(panel, 'strong', t(entrant.team) + ' / ' + t(entrant.goal));
      append(panel, 'small', t('cupRaceNote'));
      if (state.result === 'home') {
        button(panel, t('cupPost'), 'cup-finish', () => {
          entrant.submit();
          showCup();
        }).className = 'ac-primary';
      }
    }
    if (challenge) raceProgress(right, game, challenge, beginReview, shared);
    const history = section(right, 'row');
    for (const [key, fn, enabled] of [['undo', game.back, state.turn], ['redo', game.forward, game.canForward],
      ['again', game.restart, state.turn]]) {
      button(history, t(key === 'again' && block.kitten ? 'rewindNight' : key), key, () => { fn(); suggestion = null; updateView(); }).disabled = !enabled;
    }
    if (state.turn || game.record) button(history, t('review'), 'review', beginReview);
    if (!run && (!challenge || state.result === 'home')) {
      sendWalk(right, game, challenge?.layout ?? lastCode, entrant?.goal ?? challenge?.goal, shared);
    }
    const task = section(right, 'goals');
    if (challenge) append(task, 'small', t('racePrivate'));
    else if (block.custom) append(task, 'small', t('tabOnly'));
    for (const p of block.pads.filter(p => p.heat)) {
      const met = state.found & heatMark(block, p);
      append(task, 'div', (met ? '✓ ' : '○ ') + label(p) + ' / ' + span(...p.heat));
    }
    const guest = block.guest;
    if (block.post) mailPanel(block, state, task, shared);
    else if (block.search) caseNotes(block, state, task, t, append, label);
    else if (block.flood) riverPanel(block, state, task, t, append, label);
    else if (block.kitten) signals(task, block, state, t, label, append);
    else append(task, 'div', t('person') + ' / ' + label(block.byId.get(guest.at)) + ' / ' + span(guest.start, guest.end));
    if (block.rain.length) append(task, 'small', t('rain') + ' ' + block.rain.map(([a,b]) => span(a, b - 1)).join(', '));
    if (!state.result) {
      append(right, 'h3', t('move'));
      const targets = section(right, 'choices');
      for (const pad of block.pads) {
        const info = status(pad);
        if (info.reason) continue;
        const b = button(targets, info.text, 'go-' + pad.id, () => choose(pad.id));
        b.dataset.state = info.kind;
      }
    }
    const help = append(right, 'details');
    append(help, 'summary', t('rules'));
    for (const key of block.post ? ['mailHow', 'mailSweep', 'mailDuck'] : block.search ? ['searchHow', 'searchGuide', 'searchPlan'] :
      block.flood ? ['rescueHow', 'pumpHow'] : block.kitten ? ['howNight', 'howLight'] : ['tips', 'tips2', 'tips3']) append(help, 'p', t(key));
  }
  function cleanup() {
    endReview();
    scene.dispose();
    modal.remove();
  }
  modal.addEventListener('close', cleanup, { once: true });
  for (const key of ['keydown', 'keyup', 'pointerdown', 'wheel', 'touchstart']) {
    modal.addEventListener(key, event => event.stopPropagation());
  }
  try {
    showBlocks();
    modal.showModal();
    page.focus({ preventScroll: true });
    return modal;
  } catch (error) {
    cleanup();
    throw error;
  }
}
