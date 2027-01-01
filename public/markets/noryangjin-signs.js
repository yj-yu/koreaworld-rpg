// The signs of the Noryangjin fish market as they hang there: number of the place -> name of the shop, read one by one from some 260
// photographs that visitors published between 2016 and 2026 (only looked at, none is stored). Telephone numbers are not copied: the row of digits on the
// signs has the exchange 0000, which nobody has. Where photographs of different years differ the newer one counts.
// KNOWN: number and name on the same sign. LOOSE: the name was read, its number was not; these fill numbers that no photograph shows (추정).
export const KNOWN = {
  live: {
    1: '육오수산', 2: '독도수산', 3: '독도수산', 13: '순이수산', 14: '대해수산', 17: '손선장', 18: '손선장', 19: '손선장', 30: '제일수산', 31: '전북수산', 33: '해태기아', 34: '강남상회', 37: '대일수산', 38: '손선장', 40: '홍성상회', 41: '광주수산',
    49: '서산안면도', 50: '함평상회', 51: '함평천지', 55: '신안군', 56: '완도수산', 61: '고흥녹동', 62: '대원수산', 63: '대원수산', 64: '천호수산', 65: '한점', 75: '서울수산', 76: '서울수산', 77: '영호남수산', 82: '서산안면도', 87: '손선장', 90: '서울수산', 91: '서울수산', 92: '호랑이수산',
    126: '황금수산', 132: '등대수산2', 135: '오성수산', 136: '충남상회', 137: '청산도수산', 140: '나주수산', 143: '서울수산', 144: '오복월드', 145: '신지도', 147: '호남수산', 148: '중앙꽃게', 149: '목포수산', 150: '한성상회', 151: '전라도장성', 152: '선경수산', 153: '우리상회', 154: '목포유달산', 155: '군산수산', 156: '군산상회', 157: '오성상회',
    159: '전라상회', 160: '전라상회', 161: '전라상회', 164: '전라도수산', 167: '대목수산', 168: '부안수산', 169: '목포삼학도', 170: '여수수산', 180: '동성수산',
    '2-1': '충남집', '2-2': '청주상회', '2-3': '브라보수산', '2-4': '대구상회', '2-5': '푸른바다', '2-10': '전북어촌', '2-11': '신안상회', '2-12': '대박수산', '2-23': '여수153', '2-24': '목포무안', '2-26': '순이수산', '2-27': '여수오동도', '2-28': '해태기아', '2-33': '삼천포수산', '2-34': '고흥앞바다', '2-35': '신지도', '2-36': '대원',
    '2-43': '태양수산', '2-44': '보성완도', '2-45': '여수오동도', '2-46': '영광상회', '2-53': '보람수산', '2-54': '정읍수산', '2-55': '싱싱수산', '2-63': '쌍둥이상회',
  },
  fresh: { 6: '진흥물산', 7: '성전물산', 8: '성전물산', 9: '샛별수산', 10: '샛별수산', 15: '덕종수산', 16: '덕종수산', 17: '', 21: '아구수산', 25: '정일상회', 26: '정일상회', 31: '보해수산', 32: '보해수산', 33: '정일상회', 34: '무등수산', 35: '장계수산', 36: '정우수산', 42: '오성꽃게', 43: '오성꽃게', 44: '경상수산', 45: '경상수산', 82: '윤호', 83: '윤호', 84: '남경수산', 85: '남경수산', 86: '남경수산', 146: '정읍상회', 147: '정읍상회', 148: '광진수산' },
  shell: { 11: '이레수산', 12: '고흥녹동', 13: '순천만상회', 14: '순천만상회', 16: '청해새우', 17: '쌍둥이상회', 25: '', 26: '영광해물', 27: '변산수산', 39: '월드수산', 42: '순천만상회', 66: '대광수산', 67: '예산상회', 68: '예산상회', 80: '임씨네', 81: '여수상회', 100: '사명', 101: '이레', 125: '형제상회', 126: '형제상회' },
  frozen: { 20: '성일수산', 21: '삼보냉동', 22: '대신씨월드', 23: '', 24: '전라도', 25: '충남꽃게', 27: '용문수산', 28: '용문수산', 30: '용문수산', 36: '전라도', 37: '전라도', 38: '전라도', 39: '자매수산', 40: '담양상회', 41: '충청도수산', 42: '여주상회', 43: '제일수산', 44: '大信', 45: '형남수산', 46: '충남꽃게', 49: '대신씨월드', 52: '쌍둥이네' },
};
export const LOOSE = {
  live: ['친구수산', '꽁지횟집', '해남집', '고목상회', '호남상회', '성진수산', '노들수산', '강변상회', '대천수산', '은혜수산', '해남상회', '세아수산', '88수산', '보물수산', '꽃지수산', '정원횟집', '장군문어', '제주전복', '비손수산'],
  fresh: ['무지개', '무등수산', '샛별수산', '광진수산'], shell: ['해태상회', '동해수산', '대광수산', '월드수산', '변산수산', '여수상회'], frozen: ['청년수산', '장성홍어', '광주수산', '형남수산', '담양상회', '충청도수산', '자매수산'],
};
/** boards beside or behind the stall of one shop: [cell, words] in the colours of the real ones. tall: from top to foot, wide: across */
export const TALL = { 한성상회: ['#c41a22', '#ffffff'], 천호수산: ['#c2181e', '#ffe23a'], 홍성상회: ['#c2181e', '#ffffff'], 호랑이수산: ['#b5161c', '#ffffff'], 장성홍어: ['#c0181e', '#ffe64a'], 완도수산: ['#c0181e', '#ffe64a'], 순천만상회: ['#b91a20', '#ffffff'], 푸른바다: ['#2048a8', '#ffe23a'] };
export const WIDE = { 경상수산: ['#177a3c', '#ffffff', '제수용품 말린생선 전문', '#ffe64a'], 정읍상회: ['#c0171d', '#ffe64a'], 오성꽃게: ['#c0171d', '#ffe64a'], 나주수산: ['#c41a20', '#ffffff', '대방어 전문', '#ffe64a'], 서울수산: ['#2a1cb4', '#fff04a'], 충남집: ['#17308c', '#ffffff'], 광주수산: ['#1c3f9c', '#ffffff'], 여수오동도: ['#c0171d', '#ffffff'], 오성상회: ['#c0171d', '#ffe64a'], 대원수산: ['#c0171d', '#ffffff'], 쌍둥이네: ['#f4d722', '#c0171d', '킹크랩 대게', '#17308c'] };
/** upright boards of goods that many stalls have */
export const HANG = [['킹크랩대게', '#c4161c', '#ffffff'], ['살아있는꽃게', '#f7d81e', '#c4161c'], ['자연산활어', '#f1f2ee', '#16348c'], ['산낙지전복', '#1b3a96', '#ffe23a']];
/** restaurants upstairs whose names are on photographs or in restaurant guides. Which room is whose is a guess (추정); a big one has two */
export const EAT = ['청하식당', '유달회식당', '유달회식당', '황금어장', '바다회센타', '바다회센타', '용궁회식당', '충남식당', '충남식당', '거부회양념', '또순이회양념', '해운대식당', '수산회관', '수산회관', '노량진101', '전라도회양념', '용궁회식당', '황금어장'];
/** numbers in the order of the rows, and with what is on them: { no, name, sure }. '' is a box without a name: only its white tubes */
export const NUMBERS = { live: [[1, 180], ['2-1', 68]], fresh: [[1, 48], [82, 18], [135, 14]], shell: [[1, 42], [63, 20], [100, 2], [111, 16]], frozen: [[1, 80]] };
export function numbersOf(trade, hash) {
  const all = NUMBERS[trade].flatMap(([a, n]) => Array.from({ length: n }, (_, i) => a === '2-1' ? '2-' + (i + 1) : a + i)), known = KNOWN[trade], loose = LOOSE[trade], out = []; let free = 0;
  for (const [i, k] of all.entries()) {
    if (k in known) { out.push({ no: k, name: known[k], sure: true }); continue; }
    const h = hash(trade + k) % 100, last = out[i - 1]?.name, ahead = known[all[i + 1]], full = last && last === out[i - 2]?.name; // many shops hold two or three places side by side, no more
    let name = h < 5 ? '' : h < 40 && ahead && ahead !== last ? ahead : h < 62 && last && !full ? last : null;
    if (name === null) do name = loose[free++ % loose.length]; while (name === last || name === ahead);
    out.push({ no: k, name, sure: false });
  }
  return out;
}
export const NAMES = [...new Set(Object.entries(KNOWN).flatMap(([t, o]) => [...Object.values(o), ...LOOSE[t]].filter(Boolean).map(n => t + '|' + n)))].map(s => s.split('|'));
/** boards of the restaurants: ground, letters, typeface, number plate where one was read, colour of the strip at the end */
export const FRONT = { 청하식당: ['#f1efe8', '#1c2a5a', 'black', 1], 유달회식당: ['#f3f1ea', '#a81f22', 'black', 4], 황금어장: ['#14366e', '#ffffff', 'goth', 6], 바다회센타: ['#f6f2e2', '#23262b', 'do', 15], 용궁회식당: ['#0f4c8c', '#ffe64a', 'black'], 충남식당: ['#16181b', '#ffffff', 'goth', 0, '#b9cf3a'], 거부회양념: ['#f4f0e4', '#c0252b', 'jua'], 또순이회양념: ['#1c5f8e', '#ffffff', 'do'], 해운대식당: ['#23262b', '#f4d890', 'brush'], 수산회관: ['#14161a', '#ffffff', 'goth'], 노량진101: ['#f2efe6', '#17348c', 'black'], 전라도회양념: ['#f1efe8', '#1c2a5a', 'black'] };
