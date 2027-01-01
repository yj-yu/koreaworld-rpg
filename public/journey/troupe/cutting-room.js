import { curtainOf } from './cloth-book.js';
import { stencilOf } from './stencils.js';
import { ornamentOf } from './fly-loft.js';
import { installations } from './installations.js';
import { commissionBoard, reelShelf } from './commissions.js';
import { element, select, button } from '../directory-controls.js';
import { limits, controls, labels } from './rig.js';
import { curves, props, settings, maxCues, maxBeats, decode } from './score.js';
import { players } from './players.js';
import { director } from './edit.js';
import { duplex } from './duet.js';
import { playback } from './transport.js';

function picker(root, title, choices, change) {
  const box = element('label', root, null, 'st-record');
  element('small', box, title);
  const input = select(box, choices);
  input.setAttribute('aria-label', title);
  input.onchange = () => change(input.value);
  return input;
}

function motion(root, title, low, high, change) {
  const box = element('div', root, null, 'st-motion');
  const caption = element('strong', box);
  const less = button(box, '−', () => change(Number(input.value) - 1));
  const input = element('input', box);
  input.type = 'range';
  input.min = String(low);
  input.max = String(high);
  input.step = '1';
  input.setAttribute('aria-label', title);
  const more = button(box, '+', () => change(Number(input.value) + 1));
  more.setAttribute('aria-label', title + ' +');
  less.setAttribute('aria-label', title + ' −');
  input.oninput = () => { caption.textContent = title + ' / ' + input.value; };
  input.onchange = () => change(Number(input.value));
  return value => {
    less.disabled = value === low;
    more.disabled = value === high;
    caption.textContent = title + ' / ' + value;
    input.value = String(value);
  };
}

function cueSheet(parent, t, doc, refresh) {
  const panel = element('details', parent, null, 'st-order');
  element('summary', panel, t('장면 목록과 구간 편집', 'Cue list and range editing'));
  const list = element('div', panel, null, 'st-cue-list');
  const actions = element('div', panel, null, 'st-tools');
  const earlier = button(actions, t('앞으로 옮기기', 'Move earlier'), () => refresh(doc.shift(-1)));
  const later = button(actions, t('뒤로 옮기기', 'Move later'), () => refresh(doc.shift(1)));
  const split = button(actions, t('중간 자세 넣기', 'Insert midpoint'), () => refresh(doc.split()));
  const remove = button(actions, t('장면 삭제', 'Delete cue'), () => refresh(doc.remove()));
  element('small', panel, t('현재 장면부터 선택한 번호까지 복사합니다. 붙여넣으면 현재 장면 뒤에 이어집니다.',
    'Copy from the current cue through the selected number. Paste inserts after this cue.'));
  const end = select(panel, [[0, t('복사할 마지막 장면', 'Last cue to copy')]]);
  const clipboard = element('div', panel, null, 'st-tools');
  button(clipboard, t('구간 복사', 'Copy range'), () => refresh(doc.copy(Number(end.value))));
  const paste = button(clipboard, '', () => refresh(doc.paste(false)));
  const reverse = button(clipboard, t('거꾸로 붙이기', 'Paste reversed'), () => refresh(doc.paste(true)));
  function render() {
    if (!panel.open) return;
    const { cues } = doc.score;
    const i = doc.index;
    list.replaceChildren();
    end.replaceChildren();
    cues.forEach((cue, j) => {
      const label = (j + 1) + ' / ' + cue.beats + t('박', ' beats');
      const key = button(list, label, () => {
        refresh(doc.seek(j));
        list.children[j].focus({ preventScroll: true });
      });
      key.setAttribute('aria-pressed', String(j === i));
      if (j >= i) element('option', end, label).value = j;
    });
    earlier.disabled = i === 0;
    later.disabled = i === cues.length - 1;
    split.disabled = later.disabled || doc.cue.beats < 2 || cues.length === maxCues;
    remove.disabled = cues.length === 1;
    paste.textContent = t('붙이기 ', 'Paste ') + doc.copied;
    paste.disabled = reverse.disabled = !doc.copied || cues.length + doc.copied > maxCues;
  }
  panel.ontoggle = render;
  return render;
}

export function cuttingRoom(parent, t, signal, store) {
  const doc = director();
  const root = element('div', parent, null, 'st-director');
  const heading = element('strong', root);
  const screen = element('canvas', root);
  screen.width = 1600;
  screen.height = 900;
  let side = 0;
  function patch(values) {
    refresh(doc.patch(values));
  }
  const draw = duplex(screen, (i, pose) => patch(i ? { right: pose } : { left: pose }));
  const player = playback(root, t, signal, doc, draw, refresh);
  const actions = element('div', root, null, 'st-tools st-edits');
  const duplicate = button(actions, t('다음 자세 추가', 'Add next pose'), () => refresh(doc.duplicate()));
  const undo = button(actions, t('취소', 'Undo'), () => refresh(doc.undo()));
  const redo = button(actions, t('복원', 'Redo'), () => refresh(doc.redo()));
  element('small', root, t('두 번째 자세를 추가하고 인형의 점을 끌어 놓으세요. 한 박은 0.25초이며 다음 자세로 이어집니다.',
    'Add a second pose, then drag a puppet’s joints. Each beat lasts 0.25 seconds en route to the next pose.'));
  const board = commissionBoard(root, t, doc, player, store, refresh, () => screen.scrollIntoView({ block: 'center' }));
  const sheet = cueSheet(root, t, doc, refresh);
  const hanger = element('div', root, null, 'st-tools st-hanger');
  const label = element('span', hanger);
  button(hanger, t('장식 내리기', 'Take down mobile'), () => {
    doc.suspend(null);
    refresh();
  });
  const panels = element('div', root, null, 'st-tools st-panels');
  const paper = element('span', panels);
  button(panels, t('조명판 내리기', 'Remove screens'), () => {
    doc.lightScreen(null);
    refresh();
  });
  const rail = element('div', root, null, 'st-tools st-rail');
  const title = element('span', rail);
  button(rail, t('무대막 걷기', 'Remove curtains'), () => {
    doc.drape(null);
    refresh();
  });
  const roles = element('div', root, null, 'st-tools');
  const tabs = [t('첫째 인형', 'Puppet one'), t('둘째 인형', 'Puppet two')].map((title, i) =>
    button(roles, title, () => { side = i; refresh(); }));
  const visible = button(roles, '', () => patch({ visible: doc.cue.visible ^ (1 << side) }));
  const deck = element('div', root, null, 'st-deck');
  const name = picker(deck, t('전 장면 배역', 'Role across all cues'),
    players.map(p => [p.id, t(...p.name)]), id => refresh(doc.recast(side, id)));
  const set = picker(deck, t('무대 배경', 'Backdrop'), settings.map(([id, pair]) => [id, t(...pair)]),
    set => patch({ set }));
  const curve = picker(deck, t('다음 자세까지', 'Transition'), curves.map(([id, pair]) => [id, t(...pair)]),
    curve => patch({ curve }));
  const prop = picker(deck, t('소품', 'Stage prop'), props.map(([id, pair]) => [id, t(...pair)]),
    prop => patch({ prop }));
  const beats = motion(deck, t('박자 수', 'Beats'), 1, maxBeats, beats => patch({ beats }));
  const anchor = motion(deck, t('소품 좌우', 'Prop position'), -6, 6, anchor => patch({ anchor }));
  const joints = element('details', root);
  element('summary', joints, t('관절과 조명 정밀 조절', 'Fine joint and light controls'));
  const sliders = element('div', joints, null, 'st-deck');
  const fields = controls.map(key => motion(sliders, t(...labels[key]), ...limits[key], value =>
    refresh(doc.move(side ? 'right' : 'left', key, value))));
  const shelf = reelShelf(root, t, doc, store, refresh);
  const exchange = element('details', root, null, 'st-film');
  element('summary', exchange, t('연출 코드 보관과 교환', 'Keep or exchange a direction code'));
  element('p', exchange, t('닫기 전에 코드를 복사하세요. 불러온 연출도 실행 취소할 수 있습니다.',
    'Copy the code before closing. Loading a different direction can be undone.'));
  const code = element('textarea', exchange);
  code.readOnly = true;
  code.setAttribute('aria-label', t('현재 연출', 'Current direction'));
  code.onfocus = () => code.select();
  const incoming = element('textarea', exchange);
  incoming.maxLength = 1550;
  incoming.setAttribute('aria-label', t('받은 연출', 'Incoming direction'));
  const message = element('output', exchange);
  button(exchange, t('연출 불러오기', 'Load direction'), () => {
    const text = incoming.value.trim();
    if (!decode(text)) {
      message.textContent = t('장면과 관절 범위를 확인하세요.', 'Check the cues and joint limits.');
      return;
    }
    doc.load(text);
    refresh();
    message.textContent = t('연출을 열었습니다.', 'Direction opened.');
  });
  function refresh() {
    const { cue, score, index } = doc;
    player.refresh();
    heading.textContent = t('장면 ', 'Cue ') + (index + 1) + ' / ' + score.cues.length + '   ' +
      score.cast.map(id => t(...players.find(p => p.id === id).name)).join(' + ');
    screen.setAttribute('aria-label', heading.textContent);
    const hanging = score.hanging ? ornamentOf(score.hanging) : null;
    hanger.hidden = !hanging;
    label.textContent = hanging ? t(...installations[hanging.index].title) : '';
    const stencil = score.screen ? stencilOf(score.screen) : null;
    panels.hidden = !stencil;
    paper.textContent = stencil ? t(...stencil.title) : '';
    const curtain = score.curtain ? curtainOf(score.curtain) : null;
    rail.hidden = !curtain;
    title.textContent = curtain ? t(...curtain.order.name) : '';
    draw(score.cast, { ...cue, hanging, stencil, curtain }, side);
    sheet();
    board();
    shelf();
    duplicate.disabled = score.cues.length === maxCues;
    undo.disabled = !doc.canUndo;
    redo.disabled = !doc.canRedo;
    tabs.forEach((key, i) => key.setAttribute('aria-pressed', String(i === side)));
    visible.textContent = cue.visible & (1 << side) ? t('퇴장', 'Exit') : t('등장', 'Enter');
    name.value = score.cast[side];
    set.value = cue.set;
    curve.value = cue.curve;
    prop.value = cue.prop;
    beats(cue.beats);
    anchor(cue.anchor);
    const pose = side ? cue.right : cue.left;
    fields.forEach((write, i) => write(pose[controls[i]]));
    code.value = doc.code;
    message.textContent = '';
  }
  root.hidden = true;
  return {
    root,
    illuminate(code) { if (stencilOf(code)) doc.lightScreen(code); },
    drape(code) { if (curtainOf(code)) doc.drape(code); },
    mount(code) { if (ornamentOf(code)) doc.suspend(code); },
    open() { root.hidden = false; refresh(); },
    hide() { player.stop(); root.hidden = true; },
  };
}
