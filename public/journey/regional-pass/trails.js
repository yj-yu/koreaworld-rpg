// Korea Heritage Service, 국가유산청 국가유산검색 목록. Each comment is ccbaCpno.
// https://www.khs.go.kr/cha/SearchKindOpenapiList.do?pageUnit=20000&pageIndex=1
// Coordinates are catalogue points rounded to five decimals. Names use readable spacing.
// These game itineraries do not establish public access, paths or official trail alignments.
export const routes = [
  {
    id: "trails-yeongwol", name: "영월 강굽이와 선돌", en: "Yeongwol river bends",
    source: "국가유산청 / Korea Heritage Service",
    stops: [
      ["영월 하송리 은행나무", "Hasong-ri Ginkgo", 37.17832, 128.46382], // 1363200760000
      ["영월 청령포", "Cheongnyeongpo Bend", 37.17809, 128.44835], // 1353200500000
      ["영월 선돌", "Seondol Rock", 37.2048, 128.4338], // 1353200760000
    ],
  },
  {
    id: "trails-yangyang", name: "양양 동해를 따라", en: "Yangyang coast",
    source: "국가유산청 / Korea Heritage Service",
    stops: [
      ["양양 낙산사 의상대와 홍련암", "Uisangdae and Hongnyeonam at Naksansa", 38.12554, 128.63073], // 1353200270000
      ["양양 동해신묘지", "East Sea Shrine Site", 38.10956, 128.63764], // 2333200730000
      ["양양 오산리 유적", "Osan-ri Archaeological Site", 38.08718, 128.66305], // 1333203940000
      ["양양 하조대", "Hajodae", 38.02107, 128.73416], // 1353200680000
    ],
  },
  {
    id: "trails-danyang", name: "단양 바위와 동굴", en: "Danyang rocks and caves",
    source: "국가유산청 / Korea Heritage Service",
    stops: [
      ["단양 도담삼봉", "Dodamsambong Peaks", 37.00066, 128.34221], // 1353300440000
      ["단양 금굴 유적", "Geumgul Cave Site", 36.99641, 128.35755], // 2333301020000
      ["단양 고수동굴", "Gosu Cave", 36.98854, 128.38146], // 1363302560000
    ],
  },
  {
    id: "trails-muju", name: "무주 구천동 계곡", en: "Muju valley landmarks",
    source: "국가유산청 / Korea Heritage Service",
    stops: [
      ["무주 구천동 일사대 일원", "Ilsadae in Gucheondong", 35.95886, 127.76708], // 1353500550000
      ["무주 구천동 파회와 수심대 일원", "Pahoe and Susimdae in Gucheondong", 35.92989, 127.75411], // 1353500560000
      ["무주 삼공리 반송", "Samgong-ri Low Pine", 35.91121, 127.77645], // 1363502910000
    ],
  },
  {
    id: "trails-cheongsong", name: "청송 정자와 왕버들", en: "Cheongsong willow and pavilions",
    source: "국가유산청 / Korea Heritage Service",
    stops: [
      ["청송 소류정", "Soryujeong Pavilion", 36.43189, 129.02477], // 4413704970000
      ["청송 관리 왕버들", "Gwan-ri Red Willow", 36.44146, 129.03502], // 1363701930000
      ["청송 찬경루", "Changyeongnu Pavilion", 36.43318, 129.05549], // 1123720490000
    ],
  },
  {
    id: "trails-yecheon", name: "예천 솔숲에서 정원까지", en: "Yecheon pines and gardens",
    source: "국가유산청 / Korea Heritage Service",
    stops: [
      ["예천 야옹정", "Yaongjeong Pavilion", 36.70534, 128.43874], // 1123719170000
      ["예천 금당실 송림", "Geumdangsil Pine Grove", 36.69216, 128.40663], // 1363704690000
      ["예천 초간정 원림", "Choganjeong Garden", 36.70123, 128.38187], // 1353700510000
    ],
  },
  {
    id: "trails-damyang", name: "담양 정원의 풍경", en: "Damyang garden views",
    source: "국가유산청 / Korea Heritage Service",
    stops: [
      ["독수정 원림", "Doksujeong Garden", 35.17549, 127.02766], // 2333600610000
      ["담양 소쇄원", "Soswaewon Garden", 35.1841, 127.0121], // 1353600400000
      ["담양 식영정 일원", "Sigyeongjeong Pavilion", 35.1886, 127.0022], // 1353600570000
    ],
  },
  {
    id: "trails-jinan", name: "진안 마이산 돌탑길", en: "Jinan stone towers",
    source: "국가유산청 / Korea Heritage Service",
    stops: [
      ["금당사 석탑", "Geumdangsa Stone Pagoda", 35.75787, 127.39682], // 3413501220000
      ["마이산 탑", "Maisan Stone Towers", 35.7586, 127.41152], // 2333500350000
      ["진안 은수사 청실배나무", "Eunsusa Blue Pear Tree", 35.75932, 127.41467], // 1363503860000
    ],
  },
  {
    id: "trails-gangjin", name: "강진 병영의 오래된 나무", en: "Gangjin fortress trees",
    source: "국가유산청 / Korea Heritage Service",
    stops: [
      ["병영성 홍교", "Byeongyeongseong Arch Bridge", 34.72184, 126.81193], // 2113601290000
      ["강진 전라병영성", "Jeolla Army Fortress", 34.72039, 126.81609], // 1333603970000
      ["강진 성동리 은행나무", "Seongdong-ri Ginkgo", 34.72017, 126.82004], // 1363603850000
      ["강진 삼인리 비자나무", "Samin-ri Torreya", 34.71497, 126.81944], // 1363600390000
    ],
  },
  {
    id: "trails-wando", name: "완도 보길도 숲과 원림", en: "Wando island gardens",
    source: "국가유산청 / Korea Heritage Service",
    stops: [
      ["완도 정자리 황칠나무", "Jeongja-ri Hwangchil Tree", 34.16468, 126.51883], // 1363604790000
      ["보길도 윤선도 원림", "Yun Seondo Garden on Bogildo", 34.16166, 126.5544], // 1353600340000
      ["완도 예송리 상록수림", "Yesong-ri Evergreen Forest", 34.13965, 126.56343], // 1363600400000
    ],
  },
  {
    id: "trails-namhae", name: "남해 다랑이 논과 산등성이", en: "Namhae terraces and ridge",
    source: "국가유산청 / Korea Heritage Service",
    stops: [
      ["남해 가천마을 다랑이 논", "Gacheon Rice Terraces", 34.7281, 127.8915], // 1353800150000
      ["남해 설흘산 봉수대", "Seolheulsan Beacon", 34.73518, 127.90004], // 2333802470000
      ["남해 신흥사지 삼층석탑", "Sinheungsa Site Stone Pagoda", 34.77671, 127.89748], // 3413800430000
    ],
  },
  {
    id: "trails-goesan", name: "괴산 청안 은행나무 길", en: "Goesan ginkgo trail",
    source: "국가유산청 / Korea Heritage Service",
    stops: [
      ["괴산 청안향교", "Cheongan Confucian School", 36.77553, 127.6421], // 2113300400000
      ["괴산 읍내리 은행나무", "Eumnae-ri Ginkgo", 36.77258, 127.63921], // 1363301650000
      ["괴산 보안사 삼층석탑", "Boansa Stone Pagoda", 36.7573, 127.65536], // 1123312990000
    ],
  },
];
