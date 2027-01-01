import { broadcastSummary, calls } from './network.js';
import { desks, progress, initial, points, pairOf } from './desk.js';
import { sample, spot, leads, radius } from './field.js';
import { read, send, prefix } from './archive.js';
import { catalogue } from './stories.js';
import { regions, distance } from '../places.js';
import { iso } from '../daily.js';
import { km } from '../view.js';

const returning = new WeakMap();
const names = ['산골 방송반', '충청 방송반', '호남 방송반', '영남 방송반'];
const events = {
  interview: '취재 수첩에 주민 증언을 담았습니다.',
  record: '취재 수첩에 현장 기록을 담았습니다.',
  published: '방송이 나갔습니다. 청취자 사연이 도착했어요.',
  revise: '두 자료와 맞지 않는 내용입니다. 데스크에서 송고를 보류했어요.',
  edition: '특집 방송을 편성했습니다.',
  retry: '다른 취재지의 사연입니다. 방송 기록을 다시 열어 보세요.',
  connected: '청취자와 취재지를 연결했습니다.',
  finale: '마지막 전화가 연결됐습니다.',
  stale: '상황이 바뀌었습니다. 최신 기록을 확인해 주세요.',
  away: '취재 지점으로 더 가까이 이동하세요.',
  storage: '방송 기록을 저장할 수 없습니다. 기존 기록은 그대로입니다.',
};

export function mount(root, ui, ctx, back) {
  const { line, box, row, button } = ui;
  const t = key => ctx.t(key);
  const actor = ctx.active();
  const previous = returning.get(ctx.game);
  returning.delete(ctx.game);
  let story = previous?.actor === actor ? previous.id : null;
  let desk = story ? desks.findIndex(group => group.includes(story)) : 0;
  let screen = story ? 'story' : 'home';
  let order = [], message = '', busy = false, alive = true;
  const current = () => alive && ctx.current?.() !== false && ctx.active() === actor;
  function open(page, id) {
    screen = page;
    story = id || null;
    if (id) desk = desks.findIndex(group => group.includes(id));
    order = [];
    message = '';
    render();
  }
  function label(id) {
    return t(regions[id].name) + ' / ' + t(catalogue[id].title);
  }
  function action(parent, title, fn, primary = false, disabled = false) {
    return button(parent, title, () => {
      if (busy || !current()) return;
      fn();
    }, primary, busy || disabled);
  }
  function home(state, env) {
    if (state.editions.length === desks.length) {
      action(row(root), t('전국 공개방송'), () => open('live'), true);
    }
    const local = leads(state, env.position);
    const ready = Object.keys(state.stories).filter(id => {
      const s = state.stories[id];
      return s.clues === 3 && s.date === null;
    });
    if (ready.length) {
      const tray = box(root, t('편집 대기'));
      for (const id of ready) action(row(tray), label(id), () => open('story', id), true);
    }
    if (local.length) {
      const area = box(root, t('가까운 취재 거리'));
      for (const item of local.slice(0, 3)) {
        const what = item.type === 'record' ? '장부' : '증언';
        action(row(area), t(regions[item.id].name) + ' / ' + t(what) + ' / ' +
          km(item.metres), () => open('story', item.id), item.metres <= radius);
      }
    }
    const tabs = row(root);
    names.forEach((name, index) => action(tabs, t(name), () => {
      desk = index;
      open('home');
    }, index === desk));
    const group = desks[desk];
    const total = group.filter(id => points(state.stories[id])).length;
    const block = box(root, t(names[desk]) + ' / ' + total + '/6');
    for (const id of group) {
      const item = state.stories[id] || initial();
      const status = item.date !== null ? t('방송 완료') :
        item.clues === 3 ? t('편집 대기') : (item.clues ? '1/2' : '0/2');
      action(row(block), label(id) + ' / ' + status, () => open('story', id));
    }
    if (total === group.length) {
      action(row(block), t('권역 특집'), () => open('edition'), true);
    } else line(block, t('여섯 편을 모두 송고하면 권역 특집을 편성할 수 있어요.'));
  }

  function assignment(state, env, submit) {
    const id = story, data = catalogue[id], info = state.stories[id] || initial();
    const intro = box(root, label(id));
    line(intro, t('청취자 제보'), true);
    line(intro, t(data.tip));
    for (const [type, bit, heading] of [['interview', 1, '주민 증언'], ['record', 2, '시장 기록']]) {
      const place = spot(id, type);
      const block = box(root, t(heading) + ' / ' + t(place.name));
      if (info.clues & bit) {
        line(block, t(data[type]));
        continue;
      }
      const metres = distance(env.position, place);
      line(block, km(metres) + ' / ' + t('취재 반경') + ' ' + radius + ' m');
      const buttons = row(block);
      action(buttons, t('길 안내'), () => {
        if (ctx.game) returning.set(ctx.game, { actor, id });
        ctx.navigate(place.lat, place.lon, t(place.name));
      });
      action(buttons, t('현장 취재'), () => submit({ type, id }), true, metres > radius);
    }
    if (info.date !== null) {
      const archive = box(root, iso(info.date) + ' / ' + t('방송 다시 보기'));
      line(archive, t(data.question));
      line(archive, t(data.answers[info.answer]), true);
      line(archive, t(data.followup));
      line(archive, t('신뢰도') + ' +' + points(info));
    } else if (info.clues === 3) {
      const editor = box(root, t(data.question));
      if (info.mistakes) line(editor, t('제보와 증언을 구분하고 장부를 다시 확인하세요.'));
      data.answers.forEach((answer, index) => {
        action(row(editor), t(answer), () => submit({ type: 'file', id, answer: index }));
      });
    } else line(root, t('증언과 기록을 모두 모으면 기사를 편집할 수 있어요.'));
  }

  function special(state, submit) {
    const issue = state.editions.find(x => x.desk === desk);
    const pane = box(root, t(names[desk]) + ' / ' + t('권역 특집'));
    if (issue) {
      line(pane, iso(issue.date) + ' / ' + t('신뢰도') + ' +5');
      issue.order.forEach((id, i) => {
        const data = catalogue[id];
        line(pane, (i + 1) + '. ' + label(id), true);
        line(pane, t(data.answers[data.correct]));
        line(pane, t(data.followup));
      });
      return;
    }
    line(pane, t('두 편씩 묶인 후보에서 한 편씩 골라 방송 순서를 정하세요.'));
    order.forEach((id, i) => line(pane, (i + 1) + '. ' + label(id), true));
    for (let pair = 0; pair < 3; pair++) {
      const choices = row(pane);
      const active = order.some(id => pairOf(id) === pair);
      for (const id of desks[desk].slice(pair * 2, pair * 2 + 2)) {
        action(choices, label(id), () => { order.push(id); render(); }, order.includes(id), active);
      }
    }
    const buttons = row(pane);
    action(buttons, t('마지막 선택 취소'), () => { order.pop(); render(); }, false, !order.length);
    action(buttons, t('특집 송출'), () => submit({ type: 'edition', desk, order: order.slice() }), true, order.length !== 3);
  }

  function live(state, submit) {
    const pane = box(root, t('전국 공개방송'));
    const recap = broadcastSummary(state);
    line(pane, t('방송 다시 보기') + ' / ' + recap.calls + '/4 / ' + t('권역 특집') + ' ' + recap.editions + '/4', true);
    const ending = recap.ending;
    if (ending) {
      const closing = {
        scoop: '첫 방송부터 마지막 전화까지 정정이 없었습니다. 네 방송반이 당신에게 다음 계절의 첫 소식을 맡깁니다.',
        reunion: '엇갈린 전화 끝에 네 마을이 한자리에 모였습니다. 수화기 너머 이웃들이 내년에는 서로의 장터를 찾아가기로 합니다.',
        corrections: '보류했던 원고를 고쳐 쓴 기자에게 청취자가 편지를 보냈습니다. 다시 확인해 줘서 고마워요.',
      };
      line(pane, t(closing[ending]), true);
      for (const call of calls(state.editions)) {
        line(pane, label(call.source), true);
        line(pane, t(catalogue[call.source].followup));
      }
      return;
    }
    const round = state.show?.round || 0;
    const call = calls(state.editions)[round];
    if (!call) return;
    line(pane, t(names[call.desk]) + ' / ' + (round + 1) + '/4', true);
    line(pane, t('청취자 사연을 듣고 처음 취재했던 마을을 연결하세요.'));
    line(pane, t(catalogue[call.source].followup));
    for (const id of call.choices) {
      action(row(pane), t(regions[id].name), () => submit({ type: 'call', round, id }));
    }
    const summary = ui.add(pane, 'details');
    ui.add(summary, 'summary', t('방송 다시 보기'));
    for (const id of call.choices) {
      line(summary, label(id), true);
      line(summary, t(catalogue[id].interview));
    }
  }

  function render() {
    if (!current()) return;
    const env = sample(ctx);
    const snapshot = read(actor, catalogue);
    root.replaceChildren();
    root.scrollTop = 0;
    const header = row(root);
    action(header, t('출하 화면'), back);
    if (screen !== 'home') action(header, t('취재 목록'), () => open('home'));
    action(header, t('새로고침'), render);
    if (!snapshot) {
      line(root, t('기존 방송 기록을 읽지 못해 저장을 중지했습니다.'));
      return;
    }
    const { state } = snapshot;
    const stats = progress(state);
    line(root, t('우리 고장 방송국') + ' / ' + stats.published + '/24 / ' +
      t('권역 특집') + ' ' + stats.awards + '/4 / ' + t('신뢰도') + ' ' + stats.trust, true);
    if (stats.complete) line(root, t('네 권역을 잇는 전국 방송을 완성했습니다!'), true);
    if (message) line(root, message, true).setAttribute('role', 'status');
    if (screen === 'home') line(root, t('게임 속 가상 사연입니다. 두 취재 장소를 직접 찾아가세요.'));
    async function submit(fields) {
      busy = true;
      const result = await send(snapshot, { ...fields, actor, day: env.day, rev: state.rev },
        () => current() ? sample(ctx) : null, catalogue);
      busy = false;
      if (!current()) return;
      message = t(events[result.error || result.event] || events.stale);
      render();
    }
    if (screen === 'live') live(state, submit);
    else if (screen === 'story') assignment(state, env, submit);
    else if (screen === 'edition') special(state, submit);
    else home(state, env);
  }
  function changed(event) {
    if (!busy && (!event.key || event.key.startsWith(prefix))) render();
  }
  render();
  globalThis.addEventListener?.('storage', changed);
  return () => {
    alive = false;
    globalThis.removeEventListener?.('storage', changed);
  };
}
