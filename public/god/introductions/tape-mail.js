import { deck } from './tape-deck.js';
import { repairTape } from './tape-game.js';
import { cut } from './tape-puzzle.js';
import { compareReply, maxAttempts, readMail, replyLimit, writeReply, writeTape } from './tape-code.js';
import { transferControls } from './transfer-controls.js';
import { players } from './band-walk.js';

const local = s => globalThis.__i18n?.on ? globalThis.__i18n.tr?.(s) || s : s;
const name = s => local(s.district) + ' / ' + local(s.name);
const mailboxes = new WeakMap();

export function tapeMail(root, ui, guide, saved, display, back, applied) {
  const { add, button, tr } = ui;
  const { area } = transferControls(add, 'TAPE1 / CUT1');
  const history = mailboxes.get(guide) || [];
  mailboxes.set(guide, history);
  const stats = r => tr('힌트 ', 'Hints ') + r.hints + tr(' / 시도 ', ' / Attempts ') + r.attempts;
  const summary = ({ record, result }) => record.day + ' / ' + name(record.score.sections[0].stop) +
    ' / ' + record.tape.clips.length + tr('조각', ' clips') + (result ? ' / ' + stats(result) : '');

  function remember(code, item) {
    const i = history.findIndex(entry => entry.code === code);
    if (i >= 0) history.splice(i, 1);
    history.unshift({ code, label: summary(item) });
    history.length = Math.min(history.length, 8);
  }
  function output(parent, code, key, title) {
    const out = area(parent, key, title);
    out.value = code;
    out.readOnly = true;
    button(parent, key + 'Select', tr('전체 선택', 'Select all'), () => {
      out.focus();
      out.select();
    });
    add(parent, 'small', tr('코드를 복사해 두면 새로 고친 뒤에도 열 수 있습니다.', 'Keep a copy of the code to reopen after reloading.'));
  }
  function inbox() {
    display(tr('테이프 교환소', 'Tape exchange'));
    button(root, 'mailHome', tr('편집실로', 'Back to studio'), back);
    add(root, 'p', tr('날짜, 공연 장소와 편집 설정을 코드로 주고받습니다. 답장에는 제출한 순서와 힌트 사용 내역도 들어갑니다.',
      'Codes carry the show date, venues and edits. Replies also include guesses and hints.'));
    add(root, 'small', tr('직접 복사해 나누세요. 완청 기록, 지도 안내와 도시 도장은 바뀌지 않습니다.',
      'Copy codes to share them yourself. Your listening log, map route and city stamps stay unchanged.'));
    const current = add(root, 'article');
    add(current, 'strong', tr('내 테이프', 'My tape'));
    const code = writeTape(saved.day, saved.shelf, saved.work.tape);
    if (code) {
      output(current, code, 'mailOut', tr('테이프 코드', 'Tape code'));
      button(current, 'mailTry', tr('내 문제 풀기', 'Try my puzzle'), () => open(code));
    } else add(current, 'small', tr('편집실에서 조각을 붙이면 코드가 생깁니다.', 'Append a clip in the studio to get a code.'));
    const incoming = add(root, 'article');
    add(incoming, 'strong', tr('받은 테이프나 답장', 'Tape or reply'));
    const input = area(incoming, 'mailIn', tr('받은 코드', 'Received code'));
    const warning = add(incoming, 'p', '', 'warn');
    warning.setAttribute('role', 'status');
    function open(value) {
      const item = readMail(value, guide);
      if (!item) {
        warning.textContent = tr('코드나 공연 목록을 확인할 수 없습니다. 원본을 다시 복사해 주세요.',
          'Invalid code or missing venue. Copy the complete original and try again.');
        return;
      }
      remember(value.trim(), item);
      inspect(item);
    }
    button(incoming, 'mailRead', tr('열기', 'Open'), () => open(input.value));
    input.oninput = () => {
      warning.textContent = input.value.length > replyLimit ? tr('코드가 너무 깁니다.', 'Code too long.') : '';
    };
    if (history.length) {
      add(root, 'strong', tr('새로 고침 전까지 최근 8개', 'Last eight until reload'));
      const entries = add(root, 'nav');
      for (const [i, entry] of history.entries()) {
        button(entries, 'mailRecent' + i, entry.label, () => open(entry.code));
      }
      button(root, 'mailForget', tr('최근 목록 지우기', 'Clear recent list'), () => {
        history.length = 0;
        inbox();
      });
    }
  }

  function inspect(item) {
    const { record, result } = item;
    const context = display(tr('테이프 감상실', 'Listening room'));
    const nav = add(root, 'nav');
    button(nav, 'mailBox', tr('교환소로', 'Exchange'), inbox);
    add(root, 'p', summary(item));
    const challenge = cut(record);
    if (challenge) {
      const play = button(nav, 'mailPuzzle', result ? tr('같은 문제에 도전', 'Challenge this run') :
        tr('테이프 복원하기', 'Restore this tape'), () => contest(item, challenge));
      play.className = 'go';
      add(root, 'small', tr('서로 다른 마디를 최대 8개 골라 원래 순서로 복원합니다. 출제 마디 ',
        'Restore up to eight distinct bars in their original order. Source bars ') + challenge.bars.join(', '));
    } else {
      add(root, 'small', tr('복원 문제를 만들려면 서로 다른 마디가 세 개 이상 필요합니다.',
        'A puzzle needs at least three different bars.'));
    }
    const player = deck(root, context, context.signal);
    player.load(record.score, tr('공유 테이프', 'Shared mix'));
    const venueList = add(root, 'article');
    add(venueList, 'strong', tr('편집 내역', 'Edit list'));
    for (const [i, { stop, clip }] of record.score.sections.entries()) {
      const parts = players.filter((_, k) => clip.mask & (1 << k)).map(p => tr(...p.part)).join(', ');
      add(venueList, 'p', (i + 1) + '. ' + name(stop));
      add(venueList, 'small', local(stop.title) + ' / ' + (clip.from + 1) + ' ~ ' + (clip.from + clip.bars) +
        ' / ' + parts + tr(' / 반음 ', ' / Semitones ') + clip.shift);
    }
    if (record.day === saved.day && [...record.shelf.keys()].every(id => saved.shelf.has(id))) {
      button(venueList, 'mailApply', tr('편집실에 불러오기', 'Load into studio'), () => {
        saved.work.restore(record);
        applied();
      });
      add(venueList, 'small', tr('현재 테이프를 교체합니다. 편집실에서 되돌릴 수 있습니다.',
        'Replaces your tape. You can undo the change in the studio.'));
    } else {
      add(venueList, 'small', tr('오늘 직접 완청한 공연으로만 구성된 테이프를 편집할 수 있습니다.',
        'Editing requires shows you finished yourself today.'));
    }
    if (result) {
      const details = add(root, 'details');
      add(details, 'summary', tr('답장 풀이 보기', 'Review the reply'));
      for (const [i, step] of result.steps.entries()) {
        const letters = step.order.map(k => String.fromCharCode(65 + k)).join(' ');
        add(details, 'p', (i + 1) + '. ' + (step.hint ? tr('힌트', 'Hint') : tr('제출', 'Guess')) +
          ' / ' + letters + ' / ✓ ' + step.locked);
      }
      output(details, writeReply(record, result.steps.map(step => step.hint ? null : step.order)), 'mailRun', tr('풀이 코드', 'Solution code'));
      add(details, 'small', tr('친구끼리 비교하는 기록입니다. 공식 순위에 반영되지 않습니다.',
        'Friendly comparison only. No leaderboard points.'));
    }
    output(root, record.code, 'mailOriginal', tr('테이프 원본', 'Original tape'));
  }

  function contest(item, puzzle) {
    const context = display(tr('테이프 복원 대결', 'Tape challenge'));
    if (item.result) add(root, 'p', tr('상대 기록 / ', 'Rival / ') + stats(item.result));
    add(root, 'small', tr('힌트를 적게 쓰고, 같으면 더 적은 시도로 맞히세요.',
      'Use fewer hints, then fewer attempts to break a tie.'));
    repairTape(root, context, saved, [], () => inspect(item), {
      ...puzzle, limit: maxAttempts,
      finish(parent, actions, result) {
        const code = writeReply(item.record, actions);
        if (!code) return;
        const reply = readMail(code, guide);
        if (!reply) return;
        remember(code, reply);
        if (item.result) {
          const cmp = compareReply(result, item.result);
          const outcome = cmp < 0 ? tr('승리', 'Win') : cmp > 0 ? tr('상대 승리', 'Rival wins') : tr('무승부', 'Draw');
          add(parent, 'strong', outcome + ' / ' + stats(result));
        }
        add(parent, 'p', tr('내 답장', 'My reply'));
        output(parent, code, 'mailReply', tr('풀이 코드', 'Solution code'));
        button(parent, 'mailInspectReply', tr('내 풀이 검토', 'Review my run'), () => inspect(reply));
      },
    });
  }
  inbox();
}
