// The order here is also the network ID. Opening starters and fielding
// order on 28 March 2026, not today's roster. See docs/KBO.md for sources.
// Data shown in the programme only. The figures are fictional club members.
export const positions = ['P','C','1B','2B','SS','3B','LF','CF','RF','DH'];
const club = (code, name, park, cap, trim, away, order, names, english) => ({
  code, name, park, cap, trim, away, order: [...order].map(Number),
  names: names.split(' '), english: english.split(' '),
});
const seoul = 'jamsil-baseball';
export const teams = [
  club('LG','LG 트윈스',seoul,0x161621,0xc41846,0x272537,'832916457',
    '치리노스 홍창기 신민재 오스틴 문보경 박동원 문성주 오지환 구본혁 박해민',
    'Chirinos Hong_Chang-ki Shin_Min-jae Austin Moon_Bo-gyeong Park_Dong-won Moon_Sung-joo Oh_Ji-hwan Koo_Bon-hyeok Park_Hae-min'),
  club('DOO','두산 베어스',seoul,0x121d34,0xe63848,0x152444,'478192356',
    '플렉센 박찬호 정수빈 카메론 양의지 강승호 양석환 박준순 안재석 박지훈',
    'Flexen Park_Chan-ho Jung_Soo-bin Cameron Yang_Eui-ji Kang_Seung-ho Yang_Suk-hwan Park_Jun-soon Ahn_Jae-seok Park_Ji-hoon'),
  club('KIW','키움 히어로즈','gocheok-dome',0x671331,0x961f49,0x77143c,'792541638',
    '알칸타라 이주형 안치홍 브룩스 최주환 어준서 김건희 임지열 박한결 이형종',
    'Alcantara Lee_Ju-hyoung An_Chi-hong Brooks Choi_Joo-hwan Eo_Jun-seo Kim_Geon-hee Lim_Ji-yeol Park_Han-gyeol Lee_Hyeong-jong'),
  club('SSG','SSG 랜더스','incheon-munhak-ballpark',0xbb1638,0xc5a672,0xc4223a,'465927183',
    '화이트 박성한 에레디아 최정 김재환 고명준 최지훈 조형우 김성욱 정준재',
    'White Park_Seong-han Heredia Choi_Jeong Kim_Jae-hwan Go_Myeong-jun Choi_Ji-hoon Cho_Hyeong-woo Kim_Seong-uk Jeong_Jun-jae'),
  club('KT','KT 위즈','suwon-baseball-stadium',0x18191c,0xe12534,0x26272a,'728639514',
    '사우어 최원준 김현수 안현민 힐리어드 류현인 이정훈 허경민 한승택 이강민',
    'Sauer Choi_Won-jun Kim_Hyun-soo Ahn_Hyun-min Hilliard Ryu_Hyeon-in Lee_Jeong-hoon Heo_Kyoung-min Han_Seung-taek Lee_Kang-min'),
  club('HAN','한화 이글스','daejeon-d-daejeon-hanwha-life-ballpark',0x222c42,0xfd651e,0xf4661d,'786592314',
    '에르난데스 오재원 페라자 문현빈 노시환 강백호 채은성 하주석 최재훈 심우준',
    'Hernandez Oh_Jae-won Peraza Moon_Hyun-bin Noh_Si-hwan Kang_Baek-ho Chae_Eun-seong Ha_Ju-seok Choi_Jae-hoon Sim_Woo-jun'),
  club('KIA','KIA 타이거즈','gwangju-bukgu-baseball',0xc71332,0x24263d,0xd61432,'765938214',
    '네일 김호령 카스트로 김도영 나성범 김선빈 오선우 윤도현 김태군 박민',
    'Nail Kim_Ho-ryeong Castro Kim_Do-yeong Na_Sung-bum Kim_Sun-bin Oh_Seon-woo Yoon_Do-hyeon Kim_Tae-gun Park_Min'),
  club('SAM','삼성 라이온즈','daegu-suseong-baseball',0x0753b8,0x368dea,0x1254be,'486295137',
    '후라도 이재현 김성윤 구자욱 디아즈 최형우 김영웅 강민호 류지혁 김지찬',
    'Jurado Lee_Jae-hyun Kim_Seong-yun Koo_Ja-wook Diaz Choi_Hyoung-woo Kim_Young-woong Kang_Min-ho Ryu_Ji-hyeok Kim_Ji-chan'),
  club('NC','NC 다이노스','changwon-masan-baseball',0x173b62,0xc6a26e,0x264c70,'463985127',
    '구창모 김주원 권희동 박민우 데이비슨 박건우 김휘집 김형준 서호철 최정원',
    'Koo_Chang-mo Kim_Ju-won Kwon_Hee-dong Park_Min-woo Davidson Park_Kun-woo Kim_Hui-jip Kim_Hyeong-jun Seo_Ho-cheol Choi_Jeong-won'),
  club('LOT','롯데 자이언츠','busan-sajik-baseball',0x0c2647,0xe63440,0x132e52,'958612347',
    '로드리게스 레이예스 손호영 윤동희 전준우 유강남 노진혁 한태양 전민재 장두성',
    'Rodriguez Reyes Son_Ho-young Yoon_Dong-hee Jeon_Jun-woo Yoo_Kang-nam Noh_Jin-hyuk Han_Tae-yang Jeon_Min-jae Jang_Du-seong'),
];
const hex=n=>'#'+n.toString(16).padStart(6,'0');
export function playerKit(club,home){
  const outfit={wear:['track-pants '+(home?'#f5f3eb':'#bdc5cd'),'polo '+(home?'#f6f4eb':hex(club.away))],shoes:'runners '+hex(club.trim)};
  if(home&&['LG','KIW'].includes(club.code))outfit.pattern={polo:'pin'};
  return {outfit,hat:['cap',hex(club.cap)]};
}
export const hosts = id => teams.flatMap((t,i) => t.park === id ? [i] : []);
// A slot belongs to one person for the game, even after an inning change.
// Zero watches. 1..10 away, 11..20 home. The first is the pitcher.
export const slot = (side, order) => 1 + side * 10 + order;
export const sideOf = role => Math.floor((role-1)/10);
export const orderOf = role => (role-1)%10;
export const fielder = (s, i) => {
  const side = 1-s.half%2;
  return slot(side, i ? teams[s.clubs[side]].order.indexOf(i)+1 : 0);
};
export const hitter = s => slot(s.half%2, s.next[s.half%2]+1);
