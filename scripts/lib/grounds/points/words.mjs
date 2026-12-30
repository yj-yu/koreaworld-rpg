// What of a name in the map may be written on a sign of the game. The rest of the signs stay without letters.
// No names of flats, shops and clubs, none of politicians, and nothing that is a remark of the mapper and not on the sign.
const REMARK = /^(이정표|안내판|안내문|안내도|표지판|등산로|갈림길|삼거리|벤치|공사)$|공사|경고|위험|차단기|에어건|경비|초소|간판|프린터|폐쇄|추정|\?|없음/;
const PRIVATE = /단지|아파트|클럽|빌라|호텔|모텔|펜션|카페|식당|주식회사|㈜|교회|은행|학원|마트/;
const POLITICS = /대통령|이승만|박정희|최규하|전두환|노태우|김영삼|김대중|노무현|이명박|박근혜|문재인|윤석열|이재명|김일성|김정/;
const LONGEST = 40;

/** The letters for a sign, or '' */
export function wordsOf(name) {
  const text = (name || '').normalize('NFC').replace(/[\u2013\u2014\u00b7,]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!/[가-힣]{2}/.test(text) || /[^가-힣ㄱ-ㅎ0-9A-Za-z .()/~-]/.test(text) || text.length > LONGEST) return '';
  return REMARK.test(text) || PRIVATE.test(text) || POLITICS.test(text) ? '' : text;
}
