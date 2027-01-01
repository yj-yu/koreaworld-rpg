import { round, difficulties, fragments } from './tape-puzzle.js';
import { deck } from './tape-deck.js';

export function repairTape(root, ui, saved, ids, back, challenge = null) {
  const { add, button, tr, signal } = ui;
  const { day, shelf, results } = saved;
  const count = challenge?.size ?? fragments(day, shelf, ids).length;
  button(root, 'repairBack', challenge ? tr('공유 테이프로', 'Back to shared tape') : tr('편집실로', 'Back to studio'), back);
  add(root, 'p', tr('원본을 보고 듣고, 흩어진 마디를 원래 순서로 붙여 보세요. 높은 음일수록 위쪽에 나타납니다.',
    'Study the original and put the bars back in order. Higher notes appear further up.'));
  add(root, 'small', tr('소리 없이도 재생됩니다. 음높이 숫자는 반 박자 간격이고 빈칸은 새 음이 없는 자리입니다.',
    'You can play silently. Pitch numbers use half beats. A blank marks no new note.'));
  if (count < 3) {
    add(root, 'p', tr('다른 공연을 한 곡 더 들어 주세요.', 'Listen to another show to find distinct bars.'));
    return;
  }
  let size = challenge?.size ?? 3, variant = 0, game, selected, actions;
  const levels = add(root, 'nav');
  const set = (challenge ? [] : difficulties).map(n => {
    const b = button(levels, 'repairSize' + n, n + tr('마디', ' bars'), () => {
      size = n;
      variant = 0;
      begin();
    });
    b.disabled = n > count;
    return b;
  });
  const player = deck(root, ui, signal);
  const playback = add(root, 'nav');
  const original = tr('원본', 'Original');
  button(playback, 'repairTarget', original, () => player.load(game.target(), original, true));
  const compare = button(playback, 'repairCompare', tr('내 순서 재생', 'Play my order'), () =>
    player.load(game.listen(), tr('내 순서', 'My order'), true));
  const board = add(root, 'article');
  const status = add(root, 'p');
  status.setAttribute('role', 'status');
  status.dataset.key = 'repairStatus';
  const end = add(root, 'nav');
  const undo = button(end, 'repairUndo', tr('마지막 빼기', 'Undo pick'), () => {
    game.undo();
    paint();
  });
  const hint = button(end, 'repairHint', tr('한 마디 공개', 'Reveal one'), () => {
    if (game.hint() && challenge) actions.push(null);
    paint();
    status.textContent = tr('공개한 마디까지 고정했습니다.', 'Locked through the revealed bar.');
  });
  const check = button(end, 'repairCheck', tr('순서 확인', 'Check order'), () => {
    const guess = game.order;
    const result = game.check();
    if (!result) return;
    player.pause();
    if (challenge) actions.push(guess);
    if (result.solved && !challenge) {
      const best = results.get(size);
      if (!best || result.hints < best.hints || (result.hints === best.hints && result.attempts < best.attempts)) {
        results.set(size, result);
      }
    }
    paint();
    if (challenge && !result.solved && game.attempts >= challenge.limit) {
      status.textContent = tr('시도 한도에 도달했습니다. 다시 도전해 주세요.', 'Out of attempts. Restart to try again.');
      undo.disabled = hint.disabled = check.disabled = true;
      for (const b of board.querySelectorAll('[data-key^="repairPick"]')) b.disabled = true;
      return;
    }
    status.textContent = result.solved ? tr('복원 성공! 원본과 내 순서가 같습니다.', 'Restored! Your order matches the original.') :
      tr('처음부터 맞은 마디만 고정했습니다. 나머지를 다시 골라 보세요.', 'Matching opening bars are locked. Try the rest again.');
    if (challenge && result.solved) challenge.finish(reply, actions, result);
  });
  check.className = 'go';
  button(end, 'repairNext', challenge ? tr('다시 도전', 'Restart') : tr('다른 문제', 'New puzzle'), () => {
    variant++;
    begin();
  });
  const reply = add(root, 'div');
  if (challenge) add(root, 'small', tr('힌트를 쓰면 고정되지 않은 선택은 지워집니다. 시도 한도 ', 'A hint clears unlocked picks. Attempt limit ') + challenge.limit);
  else add(root, 'small', tr('힌트를 쓰면 고정되지 않은 선택은 지워집니다. 오늘 최고 기록은 힌트가 적은 순, 시도가 적은 순입니다.',
    'A hint clears unlocked picks. Today’s best ranks fewer hints first, then fewer attempts.'));
  const letter = i => String.fromCharCode(65 + i);
  function begin() {
    actions = [];
    reply.replaceChildren();
    game = challenge ? challenge.create() : round(day, shelf, ids, size, variant);
    selected = -1;
    player.load(game.target(), original);
    set.forEach((b, i) => b.setAttribute('aria-pressed', String(difficulties[i] === size)));
    paint();
  }
  function paint() {
    board.replaceChildren();
    status.textContent = '';
    compare.disabled = !game.order.length;
    undo.disabled = game.order.length === game.locked;
    hint.disabled = game.locked >= size - 1;
    check.disabled = game.solved || game.order.length !== size;
    const row = add(board, 'nav');
    for (let i = 0; i < size; i++) {
      const slot = add(row, 'strong', (i + 1) + ' ' + (game.order[i] == null ? '?' : letter(game.order[i])));
      slot.style.cssText = 'padding:7px;border:1px solid #568087;border-radius:7px';
      if (i < game.locked) {
        slot.className = 'ok';
        slot.textContent += ' ✓';
      }
    }
    add(board, 'p', tr('시도 ', 'Attempts ') + game.attempts + tr(' / 힌트 ', ' / Hints ') + game.hints);
    const best = challenge ? null : results.get(size);
    if (best) add(board, 'small', tr('오늘 최고 / 힌트 ', 'Best today / hints ') + best.hints + tr(' / 시도 ', ' / attempts ') + best.attempts);
    const clips = add(board, 'nav');
    const choose = add(board, 'nav');
    for (let i = 0; i < size; i++) {
      const preview = button(clips, 'repairHear' + i, '▷ ' + letter(i), () => {
        selected = i;
        player.load(game.preview(i), tr('조각 ', 'Clip ') + letter(i), true);
        [...clips.children].forEach((b, k) => b.setAttribute('aria-pressed', String(selected === k)));
      });
      preview.setAttribute('aria-pressed', String(selected === i));
      button(choose, 'repairPick' + i, '+ ' + letter(i), () => {
        game.choose(i);
        paint();
        const next = board.querySelector('button[data-key^="repairPick"]:enabled') || check;
        next.focus({ preventScroll: true });
      }).disabled = game.order.includes(i);
    }
  }
  begin();
}
