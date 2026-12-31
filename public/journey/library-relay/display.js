import { element as el } from '../directory-controls.js';
import { requests } from './readers.js';
import { routeFromKey } from './journal.js';
import { exhibition, noteText, shelfSession } from './exhibition.js';

const code = id => String.fromCharCode(65 + id);

export function displayBooks({ region, key, journal, panel, en, action, page, leave, saveFailed }) {
  const route = routeFromKey(key);
  const letters = requests(route, region);
  const lang = en ? 1 : 0;
  const puzzle = exhibition(route);
  const session = shelfSession(puzzle, journal.shelf(region, key));
  page(en ? 'The missing shelf plan' : '사라진 전시 배치도',region);
  el('p', panel, en ?
    'The shelf plan disappeared. Arrange the delivered books from left to right using the librarian’s notes. Choose a book, then its new place.' :
    '배달한 책을 전시할 배치도가 사라졌어요. 사서의 메모대로 왼쪽부터 책을 놓으세요. 옮길 책을 고른 뒤 새 자리를 누르면 됩니다.');
  const status = el('div', panel);
  status.setAttribute('role', 'status');
  const row = el('div', panel, null, 'shelf-row');
  const tools = el('div', panel, null, 'relay-footer');
  const notes = el('div', panel);
  const feedback = el('p', panel, null, 'relay-note');
  feedback.setAttribute('role', 'status');
  const catalogue = el('details', panel);
  el('summary', catalogue, en ? 'Book labels and letters' : '책 번호와 독자 편지');
  for (const [id, letter] of letters.entries()) {
    const card = el('article', catalogue);
    el('strong', card, code(id) + ' / ' + letter.title[lang]);
    el('small', card, letter.reader[lang]);
    el('p', card, letter.thanks[lang]);
  }
  const exit = action(panel, en ? 'Return to deliveries' : '운송으로 돌아가기', leave, 'relay-main');
  let picked = null;
  function persist() {
    const value = session.inspect().shelf.join('');
    if (!journal.arrange(region, key, value)) {
      saveFailed();
      return false;
    }
    return true;
  }
  function draw(focus = -1) {
    const { shelf, checks, solved, moves, assists } = session.inspect();
    const passed = checks.filter(Boolean).length;
    status.textContent = (en ? 'Notes satisfied ' : '메모 일치 ') + passed + ' / ' + checks.length;
    row.replaceChildren();
    tools.replaceChildren();
    notes.replaceChildren();
    feedback.hidden = true;
    for (const [pos,id] of shelf.entries()) {
      const b = action(row, code(id), () => {
        if (picked === null || pos === picked) {
          picked = picked === null ? pos : null;
          draw(pos);
          return;
        }
        session.move(picked, pos);
        picked = null;
        draw(pos);
        persist();
      }, 'book-spine');
      b.disabled = solved;
      b.setAttribute('aria-pressed', String(picked === pos));
      b.setAttribute('aria-label', (en ? 'Place ' : '자리 ') + (pos+1) + ', ' + code(id) + ', ' + letters[id].title[lang]);
    }
    if (solved) {
      el('strong', notes, en ? 'Exhibition open!' : '전시를 열었습니다!');
      for (const id of shelf) el('div', notes, code(id) + ' / ' + letters[id].title[lang]);
      if (moves) el('small', notes, en ? 'Moves this session ' + moves + ', hints ' + assists :
        '이번에 옮긴 횟수 ' + moves + '회, 힌트 ' + assists + '회');
      if (focus >= 0) exit.focus({preventScroll:true});
      return;
    }
    if (picked !== null) {
      feedback.hidden = false;
      feedback.textContent = letters[shelf[picked]].title[lang] + (en ? ' / Pick a destination' : ' / 옮길 자리를 선택하세요');
    }
    const undo = action(tools, en ? 'Undo' : '되돌리기', () => {
      if (!session.undo()) return;
      picked = null;
      draw(0);
      persist();
    });
    undo.disabled = !moves;
    action(tools, en ? 'Hint' : '힌트', () => {
      const { book, to } = session.hint();
      picked = shelf.indexOf(book);
      draw(picked);
      feedback.hidden = false;
      feedback.textContent = en ? 'Move ' + code(book) + ' to place ' + (to+1) + '.' :
        code(book) + '를 왼쪽에서 ' + (to+1) + '번째 자리에 놓으세요.';
    });
    action(tools, en ? 'Start over' : '처음부터', () => {
      session.reset();
      picked = null;
      draw(0);
      persist();
    });
    for (const [i,c] of puzzle.clues.entries()) {
      const line = el('div', notes, null, 'shelf-note');
      el('b', line, checks[i] ? (en ? 'Yes' : '일치') : (en ? 'No' : '불일치'));
      el('span', line, noteText(c, en));
      line.classList.toggle('met', checks[i]);
    }
    if (focus >= 0) row.children[focus].focus({preventScroll:true});
  }
  draw();
}
