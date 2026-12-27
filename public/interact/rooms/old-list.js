// Which places have been there for decades (노포). Two sources, kept apart:
// 1. LISTED: restaurants of the city's Seoul Future Heritage list with the year they opened, found by name near their place on the
//    game's map. List: Seoul Institute infographic 320, mediahub.seoul.go.kr/archives/2002958 (read 2026-12-27). Shops that have moved
//    into a new office block (Mijin, Cheongjinok) are left out: their rooms are new.
//    [name, x, z, year] in world metres. The two shops after the list: Eulji Dabang 1985 (archives/1272122), Hakrim Dabang 1956.
// 2. A guess from the name and the street for all others. The share is an estimate, so nothing on screen calls such a shop old.
const LISTED = [
  ['이문설농탕', 521, -695, 1904], ['진아춘', 1976, -1816, 1925], ['용금옥', 221, -130, 1932], ['은호식당', -82, 832, 1932], ['잼배옥', -377, 444, 1933],
  ['유진식당', 912, -615, 1944], ['우래옥', 1827, -190, 1946], ['대성관', -4889, 6813, 1946], ['부여집', -7575, 4682, 1947], ['평래옥', 1093, 177, 1950],
  ['문화옥', 1799, -179, 1952], ['오장동흥남집', 1989, 240, 1953], ['열차집', 422, -577, 1954], ['대도식당', 4646, -99, 1954], ['마포진짜원조최대포', -2296, 2434, 1956],
  ['부민옥', 192, -115, 1956], ['대림동삼거리먼지막순대', -6243, 8297, 1957], ['태조감자국', 3350, -2839, 1958], ['고려삼계탕', -169, -554, 1960], ['유림면', -168, 250, 1960],
  ['서북면옥', 9470, 2339, 1960], ['산골막국수', 1706, -50, 1962], ['진주회관', -302, 465, 1962], ['역전회관', -2731, 2613, 1962], ['안동장', 1198, 44, 1964],
  ['무교동북어국집', 164, -138, 1968], ['창성옥', -1552, 3340, 1970], ['선천집', 567, -939, 1971], ['중림장', -908, 690, 1974], ['림스치킨', 2057, -1945, 1977],
  ['낙원아구찜', 882, -777, 1977], ['원대구탕', -333, 3529, 1979],
  ['을지다락 을지다방', 1724, -77, 1985], ['학림다방', 2088, -1710, 1956],
];
export const listed = (name = '', x, z) => LISTED.find(([n, a, b]) => name.startsWith(n) && Math.hypot(a - x, b - z) < 60)?.[3] || 0;
export const LIST = LISTED;

// Streets of old eating places in Seoul: Euljiro 3-ga to 5-ga with the draught beer alley, Jong-ro 3-ga and Nagwon-dong, Dongdaemun's grilled fish and
// chicken soup alleys, Namdaemun Market. [x0, x1, z0, z1, share of eating places with an old room (estimate)]
export const STREETS = [[930, 2060, -300, 330, .45], [820, 1330, -900, -430, .35], [2060, 2620, -480, -330, .45], [-160, 260, 640, 1000, .35]];
const YES = /원조|할매|할머니|옛날|이모네|욕쟁이|대폿집|대포집|선술집|노포|\d{2}년전통/, NEW = /점$|키친|비스트로|다이닝|펍|브루|카츠|마라|스시|라멘|포케|샐러/;
// Tea rooms are old by names of that time. Most others with the word are chains or new cafes that borrow it.
const TEA = /^(?:은하수?|평화|약속|정|문화|수정|대흥|금성|행운|까치|서린|영|선|황|솔|별|복|꽃|길|역전|터미널|중앙|제일|고향|묘향|초원|산호|장미|백조|양지|이화|을지|종로|명동)다방$/;

// Is the room of this eating place or cafe an old one? kind: rest or cafe. seed: the shop's own number.
export function isOld(kind, sk, name = '', shop, seed = 0) {
  const x = shop?.x, z = shop?.z;
  if (shop && listed(name, x, z)) return true;
  if (TEA.test(name)) return true;
  if (kind !== 'rest' || sk === 'burger' || sk === 'snack' || NEW.test(name)) return false;
  const street = shop && STREETS.find(([a, b, c, d]) => x > a && x < b && z > c && z < d), share = street ? street[4] : .04;
  return (seed >>> 17) % 1000 / 1000 < Math.min(.8, share + (YES.test(name) ? .35 : /(옥|집|식당|상회)$/.test(name) ? share : 0));
}
