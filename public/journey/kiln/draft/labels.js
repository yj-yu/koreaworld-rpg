import { hue, form } from './rules.js';

export function labels(t) {
  const colors = [t('쪽빛 꽃', 'Indigo flowers'), t('황토 산', 'Ochre peaks'), t('비취 물결', 'Jade ripples')];
  const shapes = [t('국수 그릇', 'Noodle bowl'), t('꽃병', 'Vase'), t('저장 항아리', 'Storage jar')];
  const roles = {
    local: t('직접 조작', 'Human'), collector: t('별칸 수집가', 'Star collector'),
    weaver: t('줄 맞춤 장인', 'Set maker'), rival: t('견제하는 상인', 'Rival trader'),
  };
  const player = i => t('공방 ', 'Studio ') + (i + 1);
  const cell = i => 'ABC'[Math.floor(i / 3)] + (i % 3 + 1);
  const piece = id => colors[hue(id)] + ' / ' + shapes[form(id)];
  function theme(exhibit) {
    const mark = exhibit.kind === hue ? colors : shapes;
    return t(...exhibit.title) + ' / ★ ' + mark[exhibit.match] + ' +4';
  }
  function breakdown(score) {
    return t('이웃 ', 'Links ') + score.links + t(' / 완성 줄 ', ' / Sets ') + score.sets +
      t(' / 별칸 ', ' / Stars ') + score.stars;
  }
  function event(frame) {
    if (!frame.move) return t('첫 번호표를 내기 전', 'Before the first bid');
    const { actor, move } = frame;
    const change = move.type === 'bid' ? t('번호표 ', 'Ticket ') + move.token :
      piece(frame.piece) + ' → ' + cell(move.cell);
    return player(actor) + ' / ' + change;
  }
  return { roles, player, cell, piece, theme, breakdown, event, empty: t('비어 있음', 'Vacant') };
}
