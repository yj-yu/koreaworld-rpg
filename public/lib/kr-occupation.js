// 시민 직업란의 상태 표기. '사무직', '연구직', '가사 도우미'도 일하는 사람이다.
// 서울의 '전직 ..., 현재 구직중'과 KO-Personas의 짧은 역할 이름을 함께 읽는다.
export const UNEMPLOYED = /(?:^|[\s,(])무직자?(?=$|[\s,)])|^\s*(?:해당\s*없음|없음)\s*$/;
export const SEEKING = /(?:^|[\s,(])구직(?:\s*중|자)?\s*\)?\s*$/;
export const HOMEMAKER = /^\s*(?:가사|(?:가정|전업)?\s*주부)\s*$/;
export const RETIRED = /(?:^|[\s,(])은퇴자?(?=$|[\s,)])/;
export const STUDENT = /^\s*(?:어린이|(?:초등|중|고등|대)?학생|대학원생)\s*$/;
const any = (...patterns) => new RegExp(patterns.map(p => p.source).join('|'));

// 학생은 학교에 갈 때도 work 앵커를 쓴다. 급여와 목적지 판정을 구분한다.
export const NO_WORKPLACE = any(UNEMPLOYED, SEEKING, HOMEMAKER, RETIRED);
export const NOJOB = any(NO_WORKPLACE, STUDENT);
export const earns = n => !!n?.sim?.wageMan || !NOJOB.test(n?.occupation || '');
// 일하는 날의 소원은 원래의 20~64세 범위를 유지한다.
export const noWork = n => !n?.occupation || n.age >= 65 || n.age < 20 || !earns(n);
