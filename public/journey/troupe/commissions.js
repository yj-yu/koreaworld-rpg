import { button, element, select } from '../directory-controls.js';
import { lookup } from './venues.js';
import { labels } from './rig.js';
import { actor } from './players.js';
import { curves, props, settings, beatMs, decode, track } from './score.js';
import { calls } from './prompts.js';
import { assess, scaffold } from './review.js';

const visible = [
  ['빈 무대', 'Empty'], ['첫째만', 'First only'], ['둘째만', 'Second only'], ['둘 다', 'Both'],
];

function names(t) {
  const options = { set: settings, prop: props, curve: curves };
  const captions = {
    set: t('배경', 'Set'), prop: t('소품', 'Prop'), curve: t('전환', 'Transition'),
    visible: t('등장', 'On stage'), anchor: t('소품 좌우', 'Prop position'),
  };
  function display(key, value) {
    if (value === undefined) return '?';
    if (key === 'visible') return t(...visible[value]);
    if (options[key]) return t(...options[key].find(([id]) => id === value)[1]);
    return String(value);
  }
  return field => {
    const { key, side, value, want, met } = field;
    const owner = !side ? '' : side === 'left' ? t('첫째 ', 'First ') : t('둘째 ', 'Second ');
    const label = captions[key] || t(...labels[key]);
    const hint = met ? '' : display(key, value) + ' → ';
    return owner + label + ' ' + hint + display(key, want);
  };
}

function castNames(t, cast) {
  return cast.map(id => t(...actor(id).name)).join(' + ');
}

export function commissionBoard(parent, t, editor, player, store, refresh, focus) {
  const panel = element('details', parent, null, 'st-calls');
  const heading = element('summary', panel);
  const choice = select(panel, calls.map(call => [
    call.id, t(...lookup.get(call.house).city) + ' / ' + t(...call.title),
  ]));
  choice.setAttribute('aria-label', t('연출 의뢰', 'Direction request'));
  const brief = element('p', panel);
  const cast = element('strong', panel);
  const tools = element('div', panel, null, 'st-tools');
  const selected = () => calls.find(call => call.id === choice.value);
  button(tools, t('배역과 박자 틀 불러오기', 'Load cast and timing'), () => {
    editor.load(scaffold(selected()));
    editor.seek(0);
    refresh();
  });
  const prior = button(tools, t('수상작 열기', 'Load winner'), () => {
    const match = store.awards.find(row => row.call.id === choice.value);
    if (!match) return;
    editor.load(match.code);
    editor.seek(0);
    refresh();
  });
  element('small', panel, t('틀을 연 뒤 각 장면을 고치세요. 화살표 오른쪽 값이 목표입니다. 틀 불러오기는 실행 취소할 수 있습니다.',
    'Load the template and edit each cue. Aim for values to the right of each arrow. You can undo a template load.'));
  const progress = element('output', panel);
  const list = element('div', panel, null, 'st-deck');
  const submit = button(panel, t('작품 출품', 'Present direction'), () => {
    const call = selected();
    const saved = store.present(call.id, editor.code);
    refresh();
    result.textContent = saved ? t(...call.reply) :
      t('수첩에 더 높은 기록이 있습니다.', 'A better performance is already recorded.');
  });
  const result = element('output', panel);
  const fieldName = names(t);
  function render() {
    heading.textContent = t('지역 연출 의뢰 ', 'Directing commissions ') + store.awards.length + ' / ' + calls.length;
    if (!panel.open) return;
    const call = selected();
    const review = assess(call, editor.score);
    const award = store.awards.find(row => row.call.id === call.id);
    brief.textContent = t(...call.request);
    cast.textContent = (review.cast ? '✓ ' : '○ ') + castNames(t, call.cast);
    prior.disabled = !award;
    result.textContent = award ? '★'.repeat(award.stars) + ' ' + t(...call.reply) : '';
    progress.textContent = review.matched + ' / ' + call.marks.length + t('장면', ' cues') + '   ' +
      review.beats + ' / ' + call.budget + t('박', ' beats');
    list.replaceChildren();
    for (const note of review.notes) {
      const row = element('div', list, null, 'st-record');
      element('strong', row, (note.passed ? '✓ ' : '○ ') + note.beat + t('박 / ', ' beats / ') + t(...note.text));
      if (note.index < 0) {
        element('small', row, t('이 박에 시작하는 장면이 없습니다.', 'No cue starts at this beat.'));
      }
      const details = element('details', row);
      const failed = note.fields.filter(entry => !entry.met);
      const met = note.fields.filter(entry => entry.met);
      element('summary', details, t('맞춘 조건 ', 'Matched ') + met.length + ' / ' + note.fields.length);
      for (const field of met) element('small', details, '✓ ' + fieldName(field));
      for (const field of failed) element('span', row, fieldName(field), 'st-audience');
      const actions = element('div', row, null, 'st-tools');
      const edit = button(actions, t('이 장면으로', 'Edit cue'), () => {
        if (!editor.seek(note.index)) return;
        refresh();
        focus();
      });
      edit.disabled = note.index < 0;
      const see = button(actions, t('무대 확인', 'Inspect'), () => {
        player.seek(note.beat * beatMs);
        focus();
      });
      see.disabled = note.beat >= review.beats;
    }
    submit.disabled = !review.ready;
    submit.textContent = t('작품 출품', 'Present direction') + ' ' + '★'.repeat(review.stars);
  }
  element('small', panel, t('모든 조건을 시간 안에 맞추면 별 하나, 박자 수와 장면 수를 각각 딱 맞추면 별 하나씩 더 받습니다.',
    'Earn one star for meeting all cues in time, one for the exact beat count and one for the exact cue count.'));
  panel.ontoggle = choice.onchange = render;
  return render;
}

export function reelShelf(parent, t, editor, store, refresh) {
  const alert = element('small', parent, null, 'st-audience');
  const panel = element('details', parent, null, 'st-reels');
  const summary = element('summary', panel);
  const rows = element('div', panel, null, 'st-deck');
  const undo = button(panel, t('마지막 보관함 변경 취소', 'Undo last shelf change'), () => {
    store.revert();
    render();
  });
  let confirm;
  function render() {
    const reels = store.slots;
    alert.hidden = !store.locked;
    alert.textContent = t('기기 저장이 중단되었습니다. 창을 닫기 전 연출 코드를 복사하세요.',
      'Device storage unavailable or changed. Copy your direction code before closing.');
    undo.disabled = !store.canUndo;
    summary.textContent = t('연출 보관함 ', 'Reel shelf ') + reels.filter(Boolean).length + ' / ' + reels.length;
    if (!panel.open) return;
    rows.replaceChildren();
    reels.forEach((code, index) => {
      const card = element('div', rows, null, 'st-record');
      const score = decode(code);
      const title = score ? castNames(t, score.cast) : t('빈 칸', 'Empty');
      element('strong', card, (index + 1) + ' / ' + title);
      if (score) {
        element('small', card, score.cues.length + t('장면 / ', ' cues / ') +
          track(score).length / 1000 + t('초', ' s'));
      }
      const tools = element('div', card, null, 'st-tools');
      const save = button(tools, score ? t('덮어쓰기', 'Overwrite') : t('저장', 'Save'), () => {
        if (score) ask(editor.code);
        else {
          store.record(index, editor.code);
          render();
        }
      });
      save.disabled = code === editor.code;
      if (score) {
        button(tools, t('작품 열기', 'Open'), () => {
          editor.load(code);
          editor.seek(0);
          refresh();
        });
        button(tools, t('비우기', 'Clear'), () => ask(null));
      }
      function ask(value) {
        confirm?.remove();
        confirm = element('div', card, null, 'st-tools');
        element('span', confirm, value ? t('이 작품을 교체할까요?', 'Replace this reel?') :
          t('이 칸을 비울까요?', 'Clear this slot?'));
        button(confirm, t('확인', 'Confirm'), () => {
          store.record(index, value);
          render();
        });
        button(confirm, t('취소', 'Cancel'), () => confirm.remove());
      }
    });
  }
  panel.ontoggle = render;
  return render;
}
