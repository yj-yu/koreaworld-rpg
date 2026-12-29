// [BLDG-A] V40 place name of a stop for route names (gpu-a shots-1212-v 2: '정류소 ~ NC서면점'; the generic word romanised 'Jung Ryuso', a store
// branch in a route name). Route names come from places only: stations, dong/eup/myeon/ri, villages, markets, parks, squares, junctions,
// bridges, terminals, public offices, schools, ports, beaches, mountains, temples. A stop name splits at '.', '(', ')', ',', '/'; each part
// loses its position words (앞, 건너, 입구, 방면, ...) and is kept only if it is Hangul (a ri number allowed), ends in a place word, and
// carries no housing, shop, bank, brand or company word (a short dong/eup/myeon/ri name is kept as it is). 'X동행정복지센터' gives 'X동'.
// Null when no part qualifies.
const POS_W = /(?:앞|건너편|건너|맞은편|입구|어귀|후문|정문|동문|서문|남문|북문|방면|방향|하행|상행|종점|기점|회차지|\d*번?출구|사거리앞)$/;
const PLACE_W = /(?:역|동|읍|면|[가-힣]\d*리|마을|시장|공원|광장|교차로|사거리|삼거리|오거리|육거리|로터리|고개|다리|대교|교|터미널|시청|구청|군청|도청|청사|행정복지센터|주민센터|보건소|우체국|도서관|박물관|미술관|경찰서|소방서|법원|초등학교|중학교|고등학교|대학교|여고|여중|공고|상고|초교|대학|항|포구|선착장|해수욕장|해변|산|사|암|공단|산단|휴게소|체육관|운동장|종합운동장|문화회관|복지관|마을회관|성|폭포|계곡|저수지|호수|섬|봉)$/;
const BAD_W = /부동산|회사|아파트|빌라|빌리지|빌|타운|단지|상가|마트|백화점|호텔|모텔|은행|농협|축협|수협|신협|금고|지점|예식장|주유소|충전소|교회|요양|프라자|플라자|오피스텔|자이|푸르지오|래미안|아이파크|힐스테이트|편한세상|더샵|롯데|현대|삼성|대우|우방|부영|한화|금호|대림|쌍용|코오롱|두산|효성|포스코|휴먼시아|주공|캐슬|팰리스|센트럴|스퀘어|시티|파크|산업|공업|기업|물산|건설|제약|자동차|철강|통운|유통|식품|전자|의원|병원|약국|상회|식당|가든|회관앞/;
export function placeName(raw) {
  for (const part of String(raw || '').split(/[.()\[\],/\u00b7]+/)) {
    let t = part.replace(/\s+/g, '');
    for (let k = 0; k < 3 && POS_W.test(t); k++) t = t.replace(POS_W, '');
    const dong = /^([가-힣]+[동읍면])(?:행정복지센터|주민센터)$/.exec(t);
    if (dong) return dong[1];
    // an administrative unit name (up to 4 syllables + 동/읍/면/리) is a place even with a brand-like syllable (삼성동, 현대리)
    if (/^[가-힣]{1,4}[동읍면리]$/.test(t)) return t;
    if (t.length >= 2 && /^[가-힣]+(?:\d+리[가-힣]*)?$/.test(t) && PLACE_W.test(t) && !BAD_W.test(t)) return t;
  }
  return null;
}
