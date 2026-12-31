import {labelsFor, practice} from './labels-core.js';

// Mounted in a report subpanel. Keep the outer dialog's navigation
// intact and restrict number shortcuts to this panel while answering.
export function mount({root, ids, en, seed, signal, el, button, t, done}) {
  if (signal.aborted) return;
  const labels = labelsFor(ids, en);
  let round = seed >>> 0, game, revision = 0, finished = false;
  const active = () => !signal.aborted && !finished;
  const note = (target, text) => el('p', target, text, 'ex-note');
  const tag = item => t(`재료 ${item.material} / 표식 ${item.mark}`, `Material ${item.material} / Mark ${item.mark}`);
  const restudy = t('도록 다시 보기', 'Reopen catalogue');
  const back = t('설명표 공방 마치기', 'Finish label workshop');

  function reference(parent) {
    for (const item of labels) {
      const card = el('div', parent, '', 'ex-cover');
      el('strong', card, item.title);
      el('p', card, item.story);
      el('div', card, tag(item));
    }
  }

  function render() {
    if (!active()) return;
    const frame = ++revision;
    const {phase, cursor, stars, misses, helped, tried} = game.summary();
    const task = game.current();
    root.replaceChildren();
    const action = (parent, label, fn, main = false) => {
      const control = button(parent, label, () => {
        if (!active() || revision !== frame) return;
        if (fn()) render();
      });
      if (main) control.className = 'ex-primary';
      return control;
    };
    const heading = text => {
      const node = el('h3', root, text);
      node.tabIndex = -1;
      node.focus();
    };
    if (phase === 'study' || phase === 'reference') {
      const initial = phase === 'study';
      heading(initial ? t('도록 미리 읽기', 'Study the catalogue') : restudy);
      note(root, t('창작품 세 점의 이름과 이야기를 먼저 읽어 두세요. 설명표를 되찾은 뒤에는 각 작품의 재료와 표식도 맞혀야 해요.',
        'Study the three fictional works. Match each story to its title, then recover the material and mark for each title.'));
      note(root, t('연습 별점은 전시 기록에 반영되지 않아요. 모두 한 번에 맞히면 별 3개, 실수 후에는 2개, 도움이나 도록을 다시 쓰면 1개예요.',
        'Practice stars do not affect the show rating. Earn 3 for a perfect run, 2 after mistakes or 1 with a hint or another look at the catalogue.'));
      reference(root);
      action(root, initial ? t('도록 닫고 시작', 'Close catalogue and play') :
        t('이어서 맞히기', 'Resume matching'), game.recall, true);
      return;
    }
    if (phase === 'result') {
      heading(t('설명표 복원 완료', 'Labels restored'));
      el('strong', root, '★'.repeat(stars) + ' / ' + t(`연습 중 실수 ${misses}회`, `Practice mistakes = ${misses}`));
      if (helped) note(root, t('도록이나 단서를 활용해 복원했어요.', 'You used the catalogue or a hint.'));
      const controls = el('div', root, '', 'ex-row');
      action(controls, back, () => {
        finished = true;
        done({stars});
      }, true);
      action(controls, t('섞어서 다시 도전', 'Shuffle and replay'), () => {
        round = (round + 0x9e3779b9) >>> 0;
        game = practice(labels, round);
        return true;
      });
      reference(root);
      return;
    }

    const titleRound = task.kind === 'title';
    const title = titleRound ? t('이야기의 주인 찾기', 'Find the title') : t('재료와 표식 복원', 'Restore material and mark');
    heading(title + ' / ' + (cursor + 1) + ' / 6');
    const target = task.target;
    const slip = el('div', root, '', 'ex-cover');
    el('strong', slip, titleRound ? target.story : target.title);
    if (phase === 'matched') {
      el('p', slip, '✓ ' + (titleRound ? target.title : tag(target)));
      if (!titleRound) el('div', slip, target.story);
      const next = cursor === 2 ? t('재료와 표식 맞히기', 'Match materials and marks') :
        cursor === 5 ? t('연습 결과', 'Practice results') : t('다음 설명표', 'Next label');
      action(root, next, game.advance, true);
      return;
    }
    if (task.showClue) {
      const clue = titleRound ? tag(target) : task.clue === 'mark' ?
        t(`표식은 ${target.mark}입니다.`, `Look for the ${target.mark} mark.`) :
        t(`재료는 ${target.material}입니다.`, `Look for ${target.material}.`);
      el('p', root, clue, 'ex-alert');
    }
    if (tried.length) {
      const last = task.options[tried.at(-1)];
      const message = titleRound ?
        t(`${last.title} 설명표에는 다른 이야기가 있어요. 남은 작품에서 골라 보세요.`,
          `${last.title} has another story. Choose a remaining work.`) :
        t(`그 조합은 ${last.title}의 설명표에 쓰였어요. 다시 골라 보세요.`,
          `That pair belongs to ${last.title}. Try again.`);
      const notice = el('p', root, message, 'ex-alert');
      notice.setAttribute('role', 'status');
    }
    note(root, t('버튼을 누르거나 숫자 키 1, 2, 3으로 고르세요.', 'Choose a button or press 1, 2 or 3.'));
    const answers = el('div', root, '', 'ex-stack');
    task.options.forEach((item, i) => {
      const label = (i + 1) + '. ' + (titleRound ? item.title : tag(item));
      const control = action(answers, label, () => game.choose(i));
      control.disabled = tried.includes(i);
    });
    const tools = el('div', root, '', 'ex-row');
    const help = action(tools, t('단서 보기', 'Reveal clue'), game.hint);
    help.disabled = !!task.showClue;
    action(tools, restudy, game.reference);
  }

  root.replaceChildren();
  if (!labels) {
    note(root, t('설명표 세 장을 확인할 수 없어요.', 'Could not verify three exhibit labels.'));
    return;
  }
  game = practice(labels, round);
  root.addEventListener('keydown', event => {
    if (!active() || event.defaultPrevented || event.repeat || event.isComposing || event.altKey ||
        event.ctrlKey || event.metaKey || event.shiftKey || !/^[123]$/.test(event.key)) return;
    if (game.summary().phase !== 'question') return;
    event.preventDefault();
    event.stopPropagation();
    if (game.choose(Number(event.key) - 1)) render();
  }, {signal});
  render();
}
