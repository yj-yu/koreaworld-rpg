// The source is an inventory of reference points. Administrative areas
// are assigned separately from polygon geometry in geography.mjs.
const provinces = [
  ['gw', '강원', 'Gangwon', '강원특별자치도', {
    강릉: 'Gangneung', 고성: 'Goseong', 동해: 'Donghae', 삼척: 'Samcheok', 속초: 'Sokcho',
    양구: 'Yanggu', 양양: 'Yangyang', 영월: 'Yeongwol', 원주: 'Wonju', 인제: 'Inje',
    정선: 'Jeongseon', 철원: 'Cheorwon', 춘천: 'Chuncheon', 태백: 'Taebaek', 평창: 'Pyeongchang',
    홍천: 'Hongcheon', 화천: 'Hwacheon', 횡성: 'Hoengseong',
  }],
  ['cb', '충북', 'Chungbuk', '충청북도', {
    괴산: 'Goesan', 단양: 'Danyang', 보은: 'Boeun', 영동: 'Yeongdong', 옥천: 'Okcheon',
    음성: 'Eumseong', 제천: 'Jecheon', 증평: 'Jeungpyeong', 진천: 'Jincheon', 청주: 'Cheongju', 충주: 'Chungju',
  }],
  ['cn', '충남', 'Chungnam', '충청남도', {
    계룡: 'Gyeryong', 공주: 'Gongju', 금산: 'Geumsan', 논산: 'Nonsan', 당진: 'Dangjin',
    보령: 'Boryeong', 부여: 'Buyeo', 서산: 'Seosan', 서천: 'Seocheon', 아산: 'Asan',
    예산: 'Yesan', 천안: 'Cheonan', 청양: 'Cheongyang', 태안: 'Taean', 홍성: 'Hongseong',
  }],
  ['jb', '전북', 'Jeonbuk', '전북특별자치도', {
    고창: 'Gochang', 군산: 'Gunsan', 김제: 'Gimje', 남원: 'Namwon', 무주: 'Muju',
    부안: 'Buan', 순창: 'Sunchang', 완주: 'Wanju', 익산: 'Iksan', 임실: 'Imsil',
    장수: 'Jangsu', 전주: 'Jeonju', 정읍: 'Jeongeup', 진안: 'Jinan',
  }],
  ['jn', '전남', 'Jeonnam', '전남광주통합특별시', {
    강진: 'Gangjin', 고흥: 'Goheung', 곡성: 'Gokseong', 광양: 'Gwangyang', 구례: 'Gurye',
    나주: 'Naju', 담양: 'Damyang', 목포: 'Mokpo', 무안: 'Muan', 보성: 'Boseong', 순천: 'Suncheon',
    신안: 'Sinan', 여수: 'Yeosu', 영광: 'Yeonggwang', 영암: 'Yeongam', 완도: 'Wando',
    장성: 'Jangseong', 장흥: 'Jangheung', 진도: 'Jindo', 함평: 'Hampyeong', 해남: 'Haenam', 화순: 'Hwasun',
  }],
  ['gb', '경북', 'Gyeongbuk', '경상북도', {
    경산: 'Gyeongsan', 경주: 'Gyeongju', 고령: 'Goryeong', 구미: 'Gumi', 김천: 'Gimcheon',
    문경: 'Mungyeong', 봉화: 'Bonghwa', 상주: 'Sangju', 성주: 'Seongju', 안동: 'Andong',
    영덕: 'Yeongdeok', 영양: 'Yeongyang', 영주: 'Yeongju', 영천: 'Yeongcheon', 예천: 'Yecheon',
    울릉: 'Ulleung', 울진: 'Uljin', 의성: 'Uiseong', 청도: 'Cheongdo', 청송: 'Cheongsong', 칠곡: 'Chilgok', 포항: 'Pohang',
  }],
  ['gn', '경남', 'Gyeongnam', '경상남도', {
    거제: 'Geoje', 거창: 'Geochang', 고성: 'Goseong', 김해: 'Gimhae', 남해: 'Namhae',
    밀양: 'Miryang', 사천: 'Sacheon', 산청: 'Sancheong', 양산: 'Yangsan', 의령: 'Uiryeong',
    진주: 'Jinju', 창녕: 'Changnyeong', 창원: 'Changwon', 통영: 'Tongyeong', 하동: 'Hadong',
    함안: 'Haman', 함양: 'Hamyang', 합천: 'Hapcheon',
  }],
  ['jj', '제주', 'Jeju', '제주특별자치도', { 제주: 'Jeju', 서귀포: 'Seogwipo' }],
  ['gg', '경기', 'Gyeonggi', '경기도', {
    가평: 'Gapyeong', 고양: 'Goyang', 과천: 'Gwacheon', 광명: 'Gwangmyeong', 광주: 'Gwangju',
    구리: 'Guri', 군포: 'Gunpo', 김포: 'Gimpo', 남양주: 'Namyangju', 동두천: 'Dongducheon',
    부천: 'Bucheon', 성남: 'Seongnam', 수원: 'Suwon', 시흥: 'Siheung', 안산: 'Ansan',
    안성: 'Anseong', 안양: 'Anyang', 양주: 'Yangju', 양평: 'Yangpyeong', 여주: 'Yeoju',
    연천: 'Yeoncheon', 오산: 'Osan', 용인: 'Yongin', 의왕: 'Uiwang', 의정부: 'Uijeongbu',
    이천: 'Icheon', 파주: 'Paju', 평택: 'Pyeongtaek', 포천: 'Pocheon', 하남: 'Hanam', 화성: 'Hwaseong',
  }],
];

export const regions = provinces.map(([id, name, en]) => ({ id, name, en }));

// The Wikidata point for each of these two cities lies well outside its
// cluster of registered sites. Use existing project travel anchors instead.
// The source file (including population and area) is never modified.
const travelAnchors = new Map([
  // scripts/journey/heritage.mjs at 7e5f7151ac. OpenStreetMap contributors
  // (ODbL), Sacheon City Hall https://www.openstreetmap.org/way/1058437045
  ['Q42100', ['경상남도', '사천시', 35.0036231, 128.0642394]],
  // MOLIT stop ASB288000775, 아산시청, data/bus/routes/chungcheong/asan.json.
  // The Asan anchor in public/journey/city-data.js is 168 m to the north.
  ['Q42114', ['충청남도', '아산시', 36.788293, 127.001794]],
]);

export function districts(rows) {
  return rows.map(([name, sido, type, , , , [lat, lon], qid]) => {
    const province = provinces.find(row => row[3] === sido);
    const point = { name, lat, lon };
    if (!province || type === '구') return point;
    const stem = name.slice(0, -1);
    const english = province[4][stem];
    if (!english || !['군', '시', '행정시'].includes(type)) throw Error('Unknown district: ' + name);
    const en = english + (type === '군' ? '-gun' : '-si');
    const id = qid?.toLowerCase() || 'jj-' + english.toLowerCase();
    const anchor = travelAnchors.get(qid);
    if (anchor) {
      if (sido !== anchor[0] || name !== anchor[1]) throw Error('Unexpected district for ' + qid);
      point.lat = anchor[2];
      point.lon = anchor[3];
    }
    return { ...point, id, region: province[0], en };
  });
}

// WGS84 points within Korea. Use spherical distances even for the spacing
// check: the game's constant planar longitude scale changes towards Jeju.
export function metres(a, b) {
  const rad = Math.PI / 180;
  const dy = Math.sin((a.lat - b.lat) * rad / 2);
  const dx = Math.sin((a.lon - b.lon) * rad / 2);
  const t = dy * dy + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * dx * dx;
  return 12742000 * Math.asin(Math.min(1, Math.sqrt(t)));
}
