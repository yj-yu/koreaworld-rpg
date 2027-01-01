import { tapeMail } from './tape-mail.js';
import { players } from './band-walk.js';
import { excerpt, session, maxClips, tempos, lengths } from './tape.js';
import { deck } from './tape-deck.js';
import { repairTape } from './tape-game.js';

const local = s => globalThis.__i18n?.on ? globalThis.__i18n.tr?.(s) || s : s;
const label = s => local(s.title) + ' / ' + local(s.district) + ' / ' + local(s.name);

export function studio(root, ui, guide, book, back) {
  const { add, button, tr, signal, heading } = ui;
  const saved = session(guide, book);
  const { shelf, work } = saved;
  let page, draft, slot;
  const close = () => page?.abort();
  signal.addEventListener('abort', close, { once: true });
  function exit() {
    close();
    signal.removeEventListener('abort', close);
    back();
  }
  function display(title) {
    close();
    page = new AbortController();
    heading(title);
    return { ...ui, signal: page.signal };
  }
  function mix() {
    const context = display(tr('원정 녹음실', 'Tour studio'));
    const top = add(root, 'nav');
    button(top, 'tapeBack', tr('공연 지도', 'Show map'), exit);
    button(top, 'tapeExchange', tr('테이프 교환소', 'Tape exchange'), () => {
      tapeMail(root, ui, guide, saved, display, mix, () => {
        draft = slot = null;
        mix();
      });
    });
    add(root, 'p', book.day + tr(' / 완청한 공연 ', ' / Shows heard ') + shelf.size);
    add(root, 'small', tr('현장에서 끝까지 들은 곡을 게임 악기로 다시 연주합니다. 다시 듣기는 도장에 영향을 주지 않습니다. 편집 내용은 새로 고치거나 날짜가 바뀌면 사라집니다.',
      'Replay shows you finished on location with game instruments. Replays give no stamps. Edits reset on reload or a new day.'));
    if (!shelf.size) {
      add(root, 'p', tr('지도로 돌아가 한 곳을 고른 뒤 현장에서 한 곡을 끝까지 들어 보세요.',
        'Choose a venue on the map and finish one show there to unlock the studio.'), 'warn');
      return;
    }
    function puzzle(ids) {
      const puzzleUI = display(tr('뒤섞인 녹음 테이프', 'Scrambled tape'));
      repairTape(root, puzzleUI, saved, ids, mix);
    }
    const library = add(root, 'article');
    const options = [...shelf.values()];
    function field(parent, key, title, choices, value, change) {
      const wrap = add(parent, 'label');
      add(wrap, 'small', title);
      const el = add(wrap, 'select');
      el.dataset.key = key;
      for (const [id, text] of choices) add(el, 'option', text).value = id;
      el.value = value;
      el.onchange = () => change(el.value);
      return el;
    }
    let stop = shelf.get(draft?.id) || options[0];
    if (!draft) draft = excerpt(stop);
    field(library, 'tapeVenue', tr('완청한 공연', 'Finished shows'), options.map(s => [s.id, label(s)]), stop.id, id => {
      stop = shelf.get(id);
      draft = excerpt(stop);
      slot = null;
      panel();
      player.load(work.single(draft), label(stop));
    });
    const games = add(library, 'nav');
    button(games, 'tapePuzzle', tr('이 곡 순서 맞히기', 'Unscramble this song'), () => puzzle([stop.id]));
    if (options.length > 1) button(games, 'tapeAll', tr('여러 곡 섞어 맞히기', 'Multi-song puzzle'), () =>
      puzzle([stop.id, ...options.filter(s => s !== stop).slice(0, 7).map(s => s.id)]));
    const player = deck(root, context, page.signal);
    const controls = add(root, 'article');
    const tracks = add(root, 'article');
    const message = add(root, 'p');
    message.setAttribute('role', 'status');
    const range = n => Array.from({ length: n }, (_, i) => [i, String(i + 1)]);
    const bar = n => n + tr('마디', ' bars');
    function panel() {
      controls.replaceChildren();
      add(controls, 'strong', slot == null ? tr('새 조각', 'New clip') : tr('편집 중 ', 'Editing clip ') + (slot + 1));
      add(controls, 'small', stop.bpm + ' BPM / ' + tr('16마디 중 선택', 'Choose from 16 bars'));
      const bars = field(controls, 'tapeLength', tr('길이', 'Length'), lengths.map(n => [n, bar(n)]), draft.bars, value => {
        draft.bars = Number(value);
        draft.from = Math.min(draft.from, 16 - draft.bars);
        panel();
        controls.querySelector('select').focus({ preventScroll: true });
      });
      bars.title = bar(draft.bars);
      field(controls, 'tapeFrom', tr('첫 마디', 'Starting bar'), range(17 - draft.bars), draft.from, v => { draft.from = Number(v); });
      field(controls, 'tapeShift', tr('조옮김 / 반음', 'Transpose / semitones'),
        range(11).map(([i]) => [i - 5, String(i - 5)]), draft.shift, v => { draft.shift = Number(v); });
      add(controls, 'small', tr('드럼과 방울은 조옮김에서 제외됩니다.', 'Drums and bells stay at their original pitch.'));
      const parts = add(controls, 'nav');
      for (const [i, member] of players.entries()) {
        const bit = 1 << i;
        const b = button(parts, 'tapePart' + i, tr(...member.part), () => {
          if (draft.mask === bit) {
            message.textContent = tr('악기를 하나 이상 남겨 주세요.', 'Keep at least one instrument.');
            return;
          }
          draft.mask ^= bit;
          b.setAttribute('aria-pressed', String(!!(draft.mask & bit)));
          message.textContent = '';
        });
        b.setAttribute('aria-pressed', String(!!(draft.mask & bit)));
      }
      const actions = add(controls, 'nav');
      button(actions, 'tapePreview', tr('조각 미리 듣기', 'Preview clip'), () => {
        player.load(work.single(draft), label(stop), true);
      });
      const put = button(actions, 'tapePut', slot == null ? tr('끝에 붙이기', 'Append') : tr('수정 반영', 'Apply edit'), () => {
        work.put(slot ?? work.tape.clips.length, draft);
        slot = null;
        showTracks();
        panel();
      });
      put.disabled = slot == null && work.tape.clips.length >= maxClips;
      if (slot != null) button(actions, 'tapeCancel', tr('새 조각으로', 'Use as new clip'), () => { slot = null; panel(); });
    }
    function showTracks() {
      tracks.replaceChildren();
      message.textContent = '';
      const { clips, bpm } = work.tape;
      const full = work.score();
      const name = tr('내 테이프', 'My tape');
      add(tracks, 'strong', name + ' / ' + clips.length + '/' + maxClips);
      if (full) {
        add(tracks, 'p', bar(full.beats / 4) + ' / ' + Math.ceil(full.beats * full.seconds) + tr('초', ' s'));
        player.load(full, name);
      } else player.load(work.single(draft), label(stop));
      function revise(fn) {
        fn();
        slot = null;
        panel();
        showTracks();
      }
      const nav = add(tracks, 'nav');
      button(nav, 'tapeListen', tr('전체 재생', 'Play tape'), () => player.load(full, name, true)).disabled = !full;
      button(nav, 'tapeUndo', tr('되돌리기', 'Undo'), () => revise(work.undo)).disabled = !work.canUndo;
      button(nav, 'tapeRedo', tr('다시 실행', 'Redo'), () => revise(work.redo)).disabled = !work.canRedo;
      button(nav, 'tapeClear', tr('비우기', 'Clear'), () => revise(work.clear)).disabled = !full;
      field(tracks, 'tapeBpm', tr('전체 재생 속도', 'Tape tempo'), tempos.map(n => [n, n + ' BPM']), bpm, v =>
        revise(() => work.tempo(Number(v))));
      for (const [i, clip] of clips.entries()) {
        add(tracks, 'p', (i + 1) + '. ' + label(shelf.get(clip.id)));
        const names = players.filter((_, k) => clip.mask & (1 << k)).map(p => tr(...p.part));
        add(tracks, 'small', (clip.from + 1) + ' ~ ' + (clip.from + clip.bars) + ' / ' + names.join(', ') + ' / ' + clip.shift);
        const row = add(tracks, 'nav');
        button(row, 'tapeEdit' + i, tr('수정', 'Edit'), () => {
          slot = i;
          draft = { ...clip };
          stop = shelf.get(clip.id);
          library.querySelector('select').value = stop.id;
          panel();
          controls.querySelector('select').focus();
        });
        if (i) button(row, 'tapeUp' + i, tr('앞으로', 'Earlier'), () => revise(() => work.move(i, i - 1)));
        button(row, 'tapeDrop' + i, tr('삭제', 'Remove'), () => revise(() => work.drop(i)));
      }
    }
    panel();
    showTracks();
  }
  mix();
}
