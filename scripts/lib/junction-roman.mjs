// English line of a junction name plate, shared by the Seoul and the regional bake.
import { romanizeKo } from '../../src/road-name-roman.js';

const cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;
// 국문 교차로명 꼬리 -> 영문(도로명주소 영문 표기 관례)
const TAIL = [['사거리', ' Intersection'], ['삼거리', ' Junction'], ['오거리', ' Five-way Intersection'], ['육거리', ' Six-way Intersection'], ['교차로', ' Intersection'], ['로터리', ' Rotary'], ['입구', ' Entrance'], ['역', ' Station'], ['교', ' Bridge'], ['앞', ''], ['동', '-dong']];
// Daejeon and Daegu say 네거리 for 사거리, and southern towns spell 로타리
export const REGIONAL_TAIL = [['네거리', ' Intersection'], ['로타리', ' Rotary'], ...TAIL];
export function romanizeJunction(ko, tail = TAIL) {
  const s = ko.replace(/\s+/g, '');
  if (s === '예술의전당') return 'Seoul Arts Center';
  for (const [k, e] of tail) if (s.endsWith(k) && s.length > k.length) return (romanizeJunction(s.slice(0, -k.length), tail) + e).trim().replace(/ -/g, '-');
  return cap(romanizeKo(s).replace(/(\d)([a-z])/g, '$1 $2'));
}
