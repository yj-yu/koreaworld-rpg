import { tr } from '../../journey/directory-controls.js';
import { drills } from './postal-shift.js';

function rule(shift) {
  if (shift.cards.length - shift.count === 1) return tr('마지막 한 장을 누르세요.');
  switch (shift.mode) {
    case 'ends':
      return shift.clue === 'low' ? tr('남은 번호 중 가장 작은 번호를 찾으세요.') : tr('남은 번호 중 가장 큰 번호를 찾으세요.');
    case 'stencil':
      return tr('물음표를 제외한 숫자가 모두 맞는 번호를 찾으세요.') + ' ' + shift.clue;
    case 'tails':
      return tr('끝 두 자리가 작은 순서로 누르세요. 같으면 전체 번호가 작은 쪽부터예요.');
    case 'median':
      return tr('남은 번호 중 가운데 번호를 고르세요. 가운데가 두 개면 작은 쪽이에요.');
    case 'relay':
      return shift.clue ? tr('이 번호와 차이가 가장 작은 번호를 찾으세요. 동점이면 작은 쪽이에요.') + ' ' + shift.clue :
        tr('첫 번호는 가운데 번호예요. 가운데가 두 개면 큰 쪽을 고르세요.');
    case 'trays':
      return shift.clue === 0 ? tr('짝수 번호부터 작은 순서로 모으세요.') : tr('이제 홀수 번호를 작은 순서로 모으세요.');
    case 'sum':
      return tr('다섯 숫자의 합이 작은 순서로 누르세요. 같으면 전체 번호가 작은 쪽부터예요.');
    case 'recall':
      return tr('이 번호를 가린 자리를 찾으세요.') + ' ' + shift.clue;
  }
}

export function progress(shift) {
  const trial = shift.reviewing ? tr('복습') : tr('분류 훈련');
  const header = trial + ' ' + (shift.stage+1) + '/' + drills.length;
  if (shift.preview) return header + ' / ' + tr('번호와 위치를 기억한 뒤 번호를 가리세요.');
  if (!shift.done) return header + ' / ' + rule(shift);
  if (shift.complete) {
    const total = tr('도움 없이 한 번에 맞힌 판') + ' ' + shift.clean + '/' + drills.length;
    return shift.reviewing ? total + ' / ' + tr('복습에서 한 번에 맞힌 판') + ' ' + shift.repaired + '/' + shift.review.length : total;
  }
  return header + ' / ' + tr('분류 완료!') + ' ' + tr('다시 시도한 횟수') + ' ' + shift.misses +
    ' / ' + tr('힌트를 쓴 장수') + ' ' + shift.hints;
}

// Explain the selected value in the current drill, then leave the
// original prompt visible so a player can correct their choice.
export function explain(shift, code) {
  switch (shift.mode) {
    case 'tails': return tr('끝 두 자리') + ' ' + code.slice(-2);
    case 'trays': return Number(code)%2 ? tr('홀수 번호') : tr('짝수 번호');
    case 'sum': return [...code].join('+') + ' = ' + [...code].reduce((a,b)=>a+Number(b),0);
    case 'relay': if (shift.clue) return tr('번호 차이') + ' ' + Math.abs(Number(code)-Number(shift.clue));
  }
  return tr('다시 살펴보세요.');
}

export function nextLabel(shift) {
  if (!shift) return tr('분류 훈련 시작');
  if (shift.preview) return tr('번호 가리기');
  if (!shift.done) return tr('다음 번호 힌트');
  if (!shift.complete) return tr('다음 훈련');
  if (!shift.reviewing && shift.review.length) return tr('놓친 유형 복습');
  return tr('분류 훈련 시작');
}
