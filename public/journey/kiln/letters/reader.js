import { button, element } from '../../directory-controls.js';
import { notice } from '../journal/archive.js';
import { stories } from './stories.js';
import { mail, choose, readStory, endingsFrom } from './routes.js';

const labels = [
  ['조용한 하루', 'A quiet day'], ['마음을 잇다', 'Kindred spirits'],
  ['기록을 잇다', 'A lasting record'], ['함께 쓴 내일', 'A shared tomorrow'],
];

export function reader(root, t, shelf, guests, book, index, delivered) {
  const story = stories[index];
  const record = book.row ? shelf(book, 'letters', mail) : null;
  if (!record && !guests.has(book)) guests.set(book, mail.fresh({ orders: [book.order] }));
  const chapters = record ? record.data[book.state.selected] : guests.get(book)[0];
  const page = chapters[index];
  const title = element('h3', root, t(...story.title));
  element('b', root, t(...story.name) + ' / ' + t(...book.order.form.title));
  element('p', root, t(...story.opening));
  const rules = element('details', root);
  element('summary', rules, t('답장 쓰는 법', 'How to write back'));
  element('p', rules, t('네 장면을 거쳐 답장을 완성하세요. 듣기는 무료이고 그리기와 기우기는 각각 먹과 실을 하나씩 씁니다. 신뢰와 단서가 각각 6 이상인지에 따라 네 가지 결말로 나뉩니다.',
    'Finish four scenes. Listening is free. Drawing uses one ink and sewing uses one thread. Each of trust and clues reaching six changes the ending.'));
  element('p', rules, t('같은 그릇으로 세 길에서 함께 쓴 내일을 모으면 합동 편지가 도착합니다. 되돌려도 이미 모은 결말은 남습니다.',
    'Collect A shared tomorrow on all three roads with the same piece for a joint letter. Rewinding keeps collected endings.'));
  const stats = element('p', root, null, 'kc-ink');
  const past = element('ol', root);
  const scene = element('p', root, null, 'kc-letter-scene');
  scene.setAttribute('role', 'status');
  const choices = element('div', root, null, 'kc-letter-actions');
  const verbs = [t('이야기 듣기', 'Listen'), t('먹으로 그리기', 'Draw'), t('실로 기우기', 'Sew')];
  const keys = verbs.map((verb, i) => button(choices, verb, () => {
    if (choose(index, page, i)) render();
  }));
  const controls = element('div', root, null, 'kc-tools');
  const undo = button(controls, t('앞 장면으로', 'Previous scene'), () => {
    page.path = page.path.slice(0, -1);
    render();
  });
  const restart = button(controls, t('다시 편지 쓰기', 'Rewrite letter'), () => {
    page.path = '';
    render();
    title.tabIndex = -1;
    title.focus();
  });
  const box = element('div', root, null, 'kc-letter-box');
  const hint = element('p', root);
  hint.setAttribute('role', 'status');
  const keepsakes = element('div', root, null, 'kc-keepsakes');
  const saved = element('small', root);

  function guide(ending) {
    // Find the least backtracking needed for the requested outcome.
    for (let n = page.path.length; n >= 0; n--) {
      const route = endingsFrom(index, page.path.slice(0, n)).get(ending);
      if (route !== undefined) {
        hint.textContent = page.path.length > n
          ? t('되돌릴 장면 수 ', 'Scenes to rewind ') + (page.path.length - n)
          : t('다음 장면 선택 ', 'Next choice ') + verbs[Number(route[n])];
        return;
      }
    }
  }

  function render() {
    const state = readStory(index, page.path);
    const { supplies, trust, detail, replies, ending } = state;
    stats.textContent = t('신뢰 ', 'Trust ') + trust + t(' / 단서 ', ' / Clues ') + detail +
      t(' / 먹 ', ' / Ink ') + supplies[1] + t(' / 실 ', ' / Thread ') + supplies[2];
    past.replaceChildren();
    replies.forEach((reply, i) => {
      const row = element('li', past);
      element('b', row, verbs[Number(page.path[i])] + ' ');
      element('span', row, t(...reply.text));
    });
    choices.hidden = ending !== null;
    if (ending === null) {
      const next = story.scenes[replies.length];
      scene.textContent = (replies.length + 1) + '/4 ' + t(...next.title);
      next.choices.forEach((choice, id) => {
        keys[id].textContent = verbs[id] + ' / ' + t('신뢰 +', 'Trust +') + choice.trust +
          t(' 단서 +', ' Clues +') + choice.detail;
        keys[id].disabled = !supplies[id];
      });
    } else {
      scene.textContent = t(...labels[ending]) + ' / ' + t(...story.endings[ending]);
    }
    undo.disabled = restart.disabled = !page.path;
    hint.textContent = '';
    box.replaceChildren();
    const count = page.collection.filter(Boolean).length;
    element('p', box, t('편지함 ', 'Letters ') + count + '/4 ' +
      t('모은 편지는 다시 읽고 빈자리는 힌트를 보세요.', 'Read collected letters or select a gap for a hint.'));
    const stamps = element('div', box, null, 'kc-tools');
    labels.forEach((label, i) => {
      const code = page.collection[i];
      button(stamps, (code ? '✓ ' : '? ') + t(...label), () => {
        if (code) {
          hint.textContent = [...code].map(id => verbs[Number(id)]).join(' → ') + ' / ' + t(...story.endings[i]);
        } else guide(i);
      });
    });
    keepsakes.replaceChildren();
    const earned = chapters.flatMap((entry, i) =>
      delivered.has(i) && entry.collection[3] ? [t(...stories[i].keepsake)] : []);
    element('b', keepsakes, t('답례품 ', 'Keepsakes ') + earned.length + '/3');
    if (earned.length) element('p', keepsakes, earned.join(' / '));
    if (earned.length === 3) {
      element('p', keepsakes, t('세 사람이 보낸 편지', 'A letter from all three'));
      element('p', keepsakes, t('책갈피에 배 시간을 적어 요리책에 끼웠어요. 마지막 장을 펼치면 종이 새가 날아올라요. 이제 공방으로 갈 차례예요. 저녁은 저희가 준비할게요.',
        'We wrote the ferry times on the bookmark and tucked it in the cookbook. Turn the last page and the paper birds take flight. We are coming to the studio. Dinner is on us.'));
    }
    if (record) notice(saved, t, record.commit());
    else saved.textContent = t('손님 편지는 공방을 닫을 때까지만 남아요.', 'Guest letters last until the studio closes.');
  }
  render();
}
