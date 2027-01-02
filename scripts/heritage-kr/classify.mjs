// What stands at a registered heritage site, read from its official name.
//
// The register has no field for the form of a thing, but Korean heritage names end in it: a "samcheung seoktap" is a stone pagoda of three
// storeys. classify() returns { kind, n } or null. null: a movable work (painting, book, bell, relic) or a living tradition, which has no
// place of its own outdoors. n: storeys of a pagoda, or the number a name counts. The kinds are those of public/heritage-kr/kinds.js.

// Works kept indoors, even where the last word looks like a place.
const INDOORS = new RegExp([
  '탱', '불화', '영정', '초상', '진영$', '목판', '책판', '판목', '문서', '유물', '전적', '교지', '교서', '문적', '병풍', '유품', '일괄$', '동종', '범종', '화첩', '시첩', '지도$', '회도',
  '고문', '복장', '농악', '놀이', '굿$', '소리$', '제작', '호적', '완문', '분재기', '책$', '경$', '권$', '언해', '금고', '향로', '청자', '분청', '백자', '토기', '동경$', '목조', '소조', '건칠',
  '철조', '금동.*(좌상|입상|여래|보살)', '지장', '시왕', '나한상', '후불', '괘불', '복식', '의궤', '일기', '간찰', '주의$', '결사', '편액', '현판', '집기', '유묵', '인장', '사진', '필름', '기관차',
  '객차', '화차', '소방차', '퍼블리카', '통표', '표준', '신문', '잡지', '원고', '악보', '태극기', '사전$', '교과서', '선언', '절요', '금고$', '상서문', '신권', '감로', '삼세불도', '중도$', '회상도',
  '철불', '청동', '목불', '목각', '대웅전.*(불|상)$', '묘법연화', '화엄경', '다라니', '변상도', '금동불', '왕도$', '레일$', '석경$', '불도$', '첩$', '녹권', '벼루', '칼$', '세보$', '검$', '투구', '갑옷', '도장$', '관모', '족보', '종가문', '벽화$', '닫집', '수미단', '업경대', '소통', '윤장대', '법고', '운판', '목어', '석조$', '시루', '명기류', '절리대$',
  '^금동', '촛대', '삼국유사', '전서 ', '권\\s*\\d', '영가집', '측우대', ' 필 ', '고신', '의대$', '향낭', '중단$', '나한도', '편호$', '두씨통전', '진찬도', ' 목 ', ' 소 ', '세단$', '목관음', '권속$', ' 묘지$', ' 석 삼',
].join('|'));
const LIVING = new Set(['국가무형유산', '시도무형유산']);
const NUMBER = { 이: 2, 삼: 3, 사: 4, 오: 5, 육: 6, 칠: 7, 팔: 8, 구: 9, 십: 10, 십삼: 13 };

// What no form fits is only kept where it is a piece of land or a structure, not an object without a place.
const GROUNDS = new Set(['사적', '명승', '천연기념물', '사적 및 명승']);
const OPEN_AIR = /(일원|마을|동굴|굴$|바위|폭포|계곡|절리|습지|산지$|서식지|도래지|번식지|지형|해안|갯벌|섬$|호$|연못|우물|샘$|다리$|교$|염전|거리$|철도|저수지|제방|수문|배수지|수원지|정수장|비행장|격납고|벙커|초소|탄광|광산|선광장|공원|구역|나루|포구|장터|돌담|석장$|석상|석물|동자석)/;

// First match wins, so the narrower word comes first. The first three catch names whose last syllable is also the word of another form.
const FORMS = [
  ['modern', /(성당|교회|예배당|공소)/], ['site', /(서식지|도래지|번식지|자생지|저수지|수원지|배수지|산지$|연못|지당$|습지)/], ['shrine', /(종묘|문묘|가묘|삼성묘|관왕묘|동묘|남묘|성묘$|부군당)/], ['site', /관천대/],
  ['brickpagoda', /(전탑|모전석탑)/], ['pagoda', /(석탑|층탑|쌍탑|층석탑)/], ['stele', /(탑비|승탑비|부도비|선사비|대사비|국사비)/], ['stupa', /(승탑|부도|사리탑|선사탑|국사탑|대사탑|석종)/],
  ['pagoda', /탑$/], ['lantern', /석등/], ['flagpole', /당간/], ['cliff', /마애/], ['wall', /(산성|읍성)/], ['beacon', /봉수/], ['kiln', /요지/], ['stele', /귀부/], ['buddha', /(석불|석조.*(상|불)|미륵|불상|보살|여래|입상|좌상)/],
  ['guardian', /(장승|벅수|돌하르방)/], ['pole', /(솟대|짐대|돛대)/], ['menhir', /(입석|선돌)/], ['dolmen', /(지석묘|고인돌)/], ['carving', /(암각화|각석|바위그림)/],
  ['beacon', /(봉수|연대$|연대지$)/], ['icehouse', /(석빙고|빙고)/], ['placenta', /태실/], ['gate', /(정려|효자각|열녀|홍살문|효자문|정문$|삼강문)/],
  ['stele', /(비$|비석|비군|사적비|신도비|묘비|기념비|비각$|척화비|불망비|선정비|비\s*일원$)/], ['tumulus', /(고분|왕릉|릉$|능$|총$)/],
  ['tomb', /(묘역|묘소|묘$|묘군|묘\s*(일원|및)|산소$|무덤)/], ['school', /(향교|서원|서당$|서재$|강당$|서숙$)/],
  ['tree', /(은행나무|느티나무|소나무|곰솔|향나무|이팝나무|왕버들|회화나무|팽나무|반송|백송|후박나무|비자나무|굴참나무|갈참나무|탱자나무|매화|배롱나무|푸조나무|모과나무|음나무|느릅나무|측백나무|감나무|나무$)/],
  ['grove', /(숲$|수림|군락|림$|임수$)/], ['kiln', /(요지|가마|도요지|와요)/], ['wall', /(산성|읍성|토성|성지$|진성|왜성|성곽|장성$|보루|목장성|[^용]성$)/],
  ['pavilion', /(정$|정자$|누$|루$|대$|헌$|각$|정사$|별서|별업|초당$)/], ['ruin', /(사지$|지$|터$|유적$|유허|패총|유적지)/],
  ['house', /(고택|종택|가옥|고가$|생가|한옥|종가|댁$|집$|주택|관사)/], ['shrine', /(사당|사우|영당|재실|재사|재$|단$|신당|당$|전$|사$|궁$)/],
  ['modern', /(성당|교회|예배당|공소|역사$|학교|은행|창고|청사|공장|병원|여관|조합|면사무소|양조장|등대|터널|급수탑|발전소|망루|본관|담장)/],
];

export function classify(name, group) {
  if (LIVING.has(group)) return null;
  const bare = name.replace(/\s*[(（].*?[)）]\s*/g, ' ').replace(/\s*제?\d+호\s*$/, '').trim();
  if (INDOORS.test(bare)) return null;
  const kind = FORMS.find(([, form]) => form.test(bare))?.[0] || (OPEN_AIR.test(bare) || GROUNDS.has(group) ? 'site' : null);
  if (!kind) return null;
  const storeys = bare.match(/(십삼|[이삼사오육칠팔구십])층/);
  return { kind, name: bare, n: storeys ? NUMBER[storeys[1]] : 0 };
}
