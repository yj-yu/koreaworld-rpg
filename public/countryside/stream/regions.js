// What the water side of a county is known for. The names are those of env.county().
// Sources
//   park golf: 564 courses in January 2026, 97 of them in Gyeongnam and 95 in Gyeongbuk (imaeil.com/page/view/2026092814490457003); 41 % lie on river land
//     (knnews.co.kr/news/articleView.php?idxno=1442735)
//   floating cabins for anglers: Yedang reservoir in Yesan (seoul.co.kr/news/2005/03/31/20050331058001), Duchang in Yongin (2006/03/23/20060323332001), Maengdong in Eumseong
//     (2006/08/24/20060824309003), Dokjeong in Anseong (ktriptips.com/kor/leisure/2758019)
//   long cycle roads along the Nakdong, Geum, Yeongsan, Seomjin, Bukhan and Namhan (korea.kr, newsId 148917630)
// ESTIMATED: which counties the cycle roads pass, the second list of cabins, every share.
const set = names => new Set(names.split(' '));

const YEONGNAM = set('창원시 의창구 성산구 마산합포구 마산회원구 진해구 진주시 사천시 김해시 밀양시 양산시 의령군 함안군 창녕군 하동군 산청군 함양군 거창군 합천군'
  + ' 포항시 경주시 김천시 안동시 구미시 영주시 영천시 상주시 문경시 경산시 의성군 군위군 청송군 영양군 청도군 고령군 성주군 칠곡군 예천군 봉화군');
const CABINS = set('예산군 처인구 용인시 음성군 안성시');
const SOME_CABINS = set('아산시 천안시 당진시 서산시 홍성군 청양군 논산시 진천군 괴산군 충주시 보은군 평택시 화성시 이천시 여주시 춘천시');
const CYCLED = set('부산 사하구 사상구 북구 양산시 김해시 밀양시 창녕군 함안군 의령군 합천군 달성군 고령군 성주군 칠곡군 구미시 상주시 의성군 예천군 안동시 문경시'
  + ' 군산시 서천군 익산시 부여군 공주시 세종시 대덕구 목포시 무안군 영암군 나주시 담양군 임실군 순창군 남원시 곡성군 구례군 하동군 광양시'
  + ' 가평군 춘천시 남양주시 양평군 여주시 충주시 괴산군 증평군 청주시');

export const golfShare = county => (YEONGNAM.has(county) ? 1 : .45);
export const cabinShare = county => (CABINS.has(county) ? 1 : SOME_CABINS.has(county) ? .5 : .08);
export const cycled = county => CYCLED.has(county);
