import { button, credits, element, label, metres, muted, summary, title } from '../widgets.js';
import { readJournal, revisit, saveExpedition } from '../journal.js';
import { collectEnding, effectiveClue, fieldFor, recordObservation } from './fieldbook.js';
import { survey } from '../fetch.js';
import { distance } from '../line.js';
import { chapters } from './chapters.js';
import { progress } from './progress.js';

const paragraph = text => element('p', text, 'margin:6px 0 12px;line-height:1.55;overflow-wrap:anywhere');
const panel = () => element('section', '', 'padding:12px;margin:8px 0;border-radius:14px;background:var(--field)');

export function openExpedition(root, ctx, exit, rows, open, region) {
  const actor = ctx.active(), { t } = ctx;
  let closed = false, request;
  const current = () => !closed && ctx.current() && actor === ctx.active();
  const cancel = () => { request?.abort(); request = null; };
  const back = () => region ? render(null) : exit();
  const count = c => t('완주한 구간') + ' ' + c.done + '/' + c.legs.length +
    ', ' + t('전망대') + ' ' + c.seen;
  function render(id, message) {
    if (!current()) return;
    cancel();
    region = id;
    const book = readJournal(actor);
    root.replaceChildren(button(t(id ? '세 길 답사기' : '코스 목록'), back));
    if (root.parentElement) root.parentElement.scrollTop = 0;
    if (!book) {
      root.append(muted(t('여행 기록을 확인해 주세요.')), button(t('다시 시도'), () => render(id)));
      return;
    }
    const state = progress(chapters, rows, book);
    const selected = state.chapters.find(c => c.chapter.id === id);
    if (message) {
      const status = paragraph(message);
      status.setAttribute('role', 'status');
      root.append(status);
    }
    if (!selected) {
      root.append(title(t('세 길 답사기') + ', ' + state.earned + '/' + chapters.length),
        paragraph(t('지역마다 세 구간을 걷고 전망대 한 곳을 발견하세요. 순서는 자유예요. 이미 걸은 구간도 인정돼요.')));
      for (const c of state.chapters) {
        const card = button(t(c.chapter.title), () => render(c.chapter.id));
        card.append(muted(count(c)), muted(c.earned ? t(c.chapter.reward) : t(c.chapter.brief)));
        root.append(card);
      }
      if (state.complete) {
        const collection = panel();
        collection.append(title(t('세 길의 기록자')), paragraph(t('아홉 구간의 발자취를 한 권에 모았어요. 어느 길에서든 다시 펼쳐 보세요.')),
          button(t('완성한 답사기 읽기'), () => album(state, book), true));
        root.append(collection);
      }
    } else {
      const { chapter, legs, done, earned } = selected;
      const field = selected.field;
      root.append(title(t(chapter.title)), muted(count(selected)), paragraph(t(chapter.brief)));
      const notebook = panel();
      notebook.append(title(t('현장 선택과 관찰 기록')),
        paragraph(t('각 구간에서 관찰할 대상을 고르세요. 다음 구간의 안내와 이 장의 결말이 달라집니다.')));
      field.choices.forEach((choice, index) => {
        const line = element('div', '', 'margin:6px 0;padding:6px 0;border-top:1px solid color-mix(in srgb,var(--ink) 14%,transparent)');
        line.append(muted(t('구간 ' + (index + 1)) + ': ' + (choice ? t(choice.label) : t('아직 선택하지 않음'))));
        for (const option of fieldFor(chapter.id, index)) {
          const b = button(t((choice?.id === option.id ? '✓ ' : '') + option.label), () => chooseObservation(chapter.id, index, option.id), choice?.id === option.id);
          b.title = t(option.detail);
          line.append(b);
        }
        notebook.append(line);
      });
      if (field.candidate) {
        notebook.append(paragraph(t('현재 선택의 결말: ' + field.candidate.title + ' — ' + field.candidate.reward)));
        notebook.append(button(t(field.claimed ? '이미 모은 결말' : '이 결말 수집하기'), () => collect(chapter.id, done), !field.claimed));
      } else {
        notebook.append(muted(t('세 구간 완주와 세 관찰 기록을 마치면 선택에 따른 결말을 수집할 수 있어요.')));
      }
      if (field.endings.length) notebook.append(muted(t('이 장에서 모은 결말') + ': ' + field.endings.map(item => t(item.title)).join(' · ')));
      root.append(notebook);
      if (earned) root.append(reward(chapter));
      else if (!selected.seen) root.append(paragraph(t('전망대에서 25 m 안으로 걸어가세요. 완주한 길은 다시 찾아가서 발견을 기록할 수 있어요.')));
      const next = legs.find(item => item.at && !item.done) ?? legs.find(item => !item.done);
      for (const [index, item] of legs.entries()) {
        const { row, leg } = item, card = panel();
        if (!row) { root.append(muted(t('경로를 불러올 수 없어요.'))); continue; }
        card.append(title(label(row, t)), muted(summary(row, t)), paragraph(t(effectiveClue(chapter, index, book))));
        if (item.done) card.append(muted(t('구간 완주') + ', ' + t('전망대') + ' ' + item.seen + '/' + row.views),
          paragraph(t(leg.note)));
        else if (item.at) card.append(muted(metres(item.at) + ' / ' + metres(row.length)));
        const action = item.done ? (field.choices[index] ? '다른 선택으로 재답사' : '완주한 길 보기') : item.at ? '이어 걷기' : '출발 준비';
        card.append(button(t(action), () => {
          if (current()) open(row, id);
        }, item === next));
        if (item.done && item.seen < row.views) {
          card.append(button(t('놓친 전망대 찾기'), () => lookouts(item), done === legs.length && !earned));
        }
        root.append(card);
      }
    }
    root.append(credits(t));
  }

  function chooseObservation(chapterId, index, choiceId) {
    if (!current()) return;
    const book = readJournal(actor), next = recordObservation(book, chapterId, index, choiceId);
    if (!next || !saveExpedition(actor, next)) return render(chapterId, t('관찰 기록을 저장하지 못했어요.'));
    render(chapterId, t('현장 선택과 관찰 기록을 수첩에 남겼어요.'));
  }
  function collect(chapterId, done) {
    if (!current()) return;
    const book = readJournal(actor), result = collectEnding(book, chapterId, done);
    if (!result.added || !saveExpedition(actor, result.state)) {
      return render(chapterId, t(result.ending ? '이미 모은 결말이에요.' : '세 구간을 완주하고 세 관찰을 먼저 기록하세요.'));
    }
    render(chapterId, t('새 결말을 답사 수첩에 모았어요.'));
  }

  function reward(chapter) {
    const card = panel();
    card.append(title(t(chapter.reward)), paragraph(t(chapter.story)));
    return card;
  }
  function album(state, book) {
    if (!current()) return;
    root.replaceChildren(button(t('세 길 답사기'), back), title(t('세 길의 기록자')));
    if (root.parentElement) root.parentElement.scrollTop = 0;
    const pages = state.chapters.flatMap(c => c.legs.map(item => ({
      ...item, chapter: c.chapter, day: book.legs[item.row.key].day
    }))).sort((a, b) => a.day - b.day);
    root.append(muted(metres(pages.reduce((sum, p) => sum + p.row.length, 0)) +
      ', ' + t('전망대') + ' ' + state.chapters.reduce((sum, c) => sum + c.seen, 0)));
    const printed = new Set();
    for (const page of pages) {
      if (!printed.has(page.chapter)) {
        root.append(reward(page.chapter));
        printed.add(page.chapter);
      }
      root.append(muted(t('완주일') + ' ' + page.day + ', ' + label(page.row, t)), paragraph(t(page.leg.note)));
    }
    root.append(credits(t));
  }

  async function lookouts(item) {
    if (!current()) return;
    cancel();
    request = new AbortController();
    const { signal } = request;
    const { row, leg } = item;
    const returnButton = () => button(t('세 길 답사기'), () => render(region));
    root.replaceChildren(returnButton(), title(label(row, t)), muted(t('불러오는 중')));
    if (root.parentElement) root.parentElement.scrollTop = 0;
    try {
      const line = await survey(row, signal);
      if (signal.aborted || !current()) return;
      const entry = readJournal(actor)?.legs[row.key];
      if (entry?.revision !== row.revision) return render(region);
      const spots = line.stops.filter(s => s.kind === 'viewpoint' && leg.viewIds.includes(s.id) && !entry.seen.includes(s.id));
      if (!spots.length) return render(region);
      root.replaceChildren(returnButton(), title(label(row, t)), paragraph(t('길 안내를 따라 걸어간 뒤 전망대에서 25 m 안에 들어가 발견을 기록하세요.')));
      for (const spot of spots) {
        const name = t('전망대') + ', ' + metres(spot.at);
        const box = panel(), status = muted('');
        status.setAttribute('role', 'status');
        box.append(title(name), muted(t('출발점부터의 거리') + ' ' + metres(spot.at)),
          button(t('길 안내 켜기'), () => {
            if (current() && !signal.aborted && !ctx.navigate(spot.lat, spot.lon, name)) {
              status.textContent = t('길 안내를 시작할 수 없어요.');
            }
          }),
          button(t('발견 기록하기'), () => {
            if (!current() || signal.aborted) return;
            const pos = ctx.position();
            if (ctx.mode() !== 'foot' || ctx.game.st?.onGround === false || !pos || !(distance(pos, spot) <= 25)) {
              status.textContent = t('걸어서 전망대 25 m 안에 도착해야 해요.');
              return;
            }
            if (!revisit(actor, row, spot.id)) {
              status.textContent = t('여행 기록을 확인해 주세요.');
              return;
            }
            render(region, t('전망대를 발견했어요.'));
          }, true), status);
        root.append(box);
      }
      root.append(credits(t));
    } catch {
      if (current() && !signal.aborted) root.replaceChildren(returnButton(), button(t('다시 시도'), () => lookouts(item)));
    }
  }
  render(region);
  return () => { closed = true; cancel(); };
}
