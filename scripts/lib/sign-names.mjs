// 간판 상호 정리: 원래 src/signs.js 런타임 cleanName. 이제 scripts/clean-sign-names.mjs가 public/chunks/s_*.json에 미리 적용
// 간판엔 지점명(서울대입구역점, 2호점, 본점)을 쓰지 않습니다. 프랜차이즈는 실제 간판 표기로(씨유 -> CU)
const BRANDS = 'CU:씨유|GS25:지에스25|세븐일레븐|이마트24|미니스톱|스타벅스|투썸플레이스|이디야커피|이디야|메가커피|메가MGC커피|컴포즈커피|빽다방|할리스|파스쿠찌|커피빈|폴바셋|공차|설빙|던킨|파리바게뜨|뚜레쥬르|배스킨라빈스|교촌치킨|BBQ:비비큐|bhc:비에이치씨|굽네치킨|네네치킨|처갓집양념치킨|푸라닭|맘스터치|롯데리아|맥도날드|버거킹|KFC:케이에프씨|써브웨이|도미노피자|피자헛|파파존스|엽기떡볶이|신전떡볶이|본죽|김밥천국|마녀김밥|올리브영|다이소|노브랜드|홈플러스익스프레스|이마트에브리데이|GS더프레시|롯데슈퍼|하나로마트|다비치안경|으뜸50안경|박승철헤어스투디오|준오헤어|리안헤어|엔제리너스|탐앤탐스|하이디라오|네이처리퍼블릭|에뛰드하우스|에뛰드하우스:에뛰드|이니스프리|토니모리|더페이스샵|아리따움|유니클로|올리브영:씨제이올리브영|올리브영:CJ올리브영|세븐일레븐:코리아세븐|무신사스탠다드|ABC마트|탑텐|스파오|노브랜드버거'.split('|').map(b => { const [a, k] = b.split(':'); return [k || a, a]; }).sort((a, b) => b[0].length - a[0].length);
const BRANDS_BY = {};
for (const b of BRANDS) (BRANDS_BY[b[0][0]] ||= []).push(b);
const KEEP_JEOM = /^(반점|주점|정육점|편의점|백화점|할인점|문구점|서점|매점|상점|철물점|노래주점|단란주점|양품점)$/;
export const cleanSignName = s => {
  s = String(s || '').replace(/\u00B7/g, ',').replace(/_/g, ' ').split('(')[0].trim();
  s = s.replace(/점\s*\d+$/, '점'); // 엠엠티에이치소공점10 -> 엠엠티에이치소공점(뒤 단계가 지점명 뺌)
  if (/^(업소명없음|상호없음|노점상|무명|미상|없음)$/.test(s)) return '';
  if (/^세븐.{2,}점$/.test(s) && !s.startsWith('세븐일레븐')) s = '세븐일레븐'; // 세븐메트로호텔점: 세븐일레븐 지점 줄임
  // 4자 이상 브랜드는 뒤에 지점,지명이 붙어도(네이처리퍼블릭명동유네) 브랜드 표기로
  for (const [k, v] of BRANDS_BY[s[0]] || []) if (s.startsWith(k) && (s.length === k.length || k.length >= 4 && !/(헤어|버거|치킨|피자|카페|커피|약국|의원|미용|네일|뷰티|식당|분식|학원)/.test(s.slice(k.length)) || /점$/.test(s) || s[k.length] === ' ')) { s = v; break; }
  const tk = s.split(' ');
  const cut = tk.findIndex((t, i) => i && /^(\d+호점|본점|직영점|\d+호|\d+층)$/.test(t)); // 커피나인 2호점 강남역 -> 커피나인
  if (cut > 0) tk.length = cut;
  let st = 0;
  while (tk.length > 1 && (/(점|호점)$/.test(tk[tk.length - 1]) && !KEEP_JEOM.test(tk[tk.length - 1]) || (st = /(역|역점|입구|출구)$/.test(tk[tk.length - 1])))) tk.pop();
  // 지점명이 뒤로 간 '달콤커피점 역삼역' -> 달콤커피
  if (st && /..점$/.test(tk[tk.length - 1]) && !/(반점|주점|정육점|편의점|백화점|할인점|문구점|서점|매점|상점|철물점|양품점|전문점)$/.test(tk[tk.length - 1])) tk[tk.length - 1] = tk[tk.length - 1].slice(0, -1);
  tk[tk.length - 1] = tk[tk.length - 1].replace(/^(.*[^\d\s-])[\d-]+호(점)?$/, (a, b) => b.length > 1 ? b : a); // 커피나인2호 -> 커피나인
  s = tk.join(' ');
  if (s.charCodeAt(0) > 127) s = s.replace(/\s+[^가-힣\d,&].*/, '');
  const sp = s.length > 11 ? s.lastIndexOf(' ', 11) : -1;
  s = (sp > 3 ? s.slice(0, sp) : s.slice(0, 11)).trim();
  return s.length >= 2 && /[가-힣A-Za-z]/.test(s) ? s : '';
};

