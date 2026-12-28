// 범종 치기 (DOM 없음, three 없음, WebAudio 없음, node 테스트 가능): 절(world-static heroLandmarks 가운데 이름이 'OO사'인 곳, 절터 'OO사지',
// 청사, 역사(역 건물), 객사, 사당,묘,향교,서원 빼고) BELL_R m 안에서 예불 때(실제 한국 시각) 범종을 침. 새벽 예불 28번, 저녁 예불 33번(사찰에서 흔히 새벽 28천,
// 저녁 33천을 뜻하는 수로 침; 절마다 다를 수 있음). 예불 시간대 SERVICES 는 놀이용 추정(새벽 예불 4시 무렵, 저녁 예불 6시 무렵).
// 종소리: 성덕대왕신종 측정(1997, 한국음향학회)에서 10초 뒤 남는 가까운 두 고유음 64.06 Hz, 64.38 Hz 가 맥놀이를 만들고 주기 약 3초
// (다른 보고는 1초, 9초도 있어 한 측정값을 따름). 울림 세기 = 지난 타종마다 exp(-지난 초 / TAU) x |cos(pi x 맥놀이 진동수 x 지난 초)|
// (TAU 는 놀이용 추정: 한 번 치면 1분 넘게 울리는 것을 줄여 잡음).
// 치기: 앞 타종 뒤 MIN_BEATS 맥놀이(약 6초)가 지나야 침(너무 이르면 안 침). 맥놀이 골(소리가 잦아드는 때, 위상 0.5) +- WIN 안에 치면 '맑은 울림'.
// 다 치면(28, 33번) 그 절 처음 한 번 BELL_XP, 맑은 울림 수를 기록. 걸어서 BELL_R 밖으로 나가거나 예불 시간이 끝나면 그만(친 수는 그때까지)
// saved.bell = { temples: { 절 id: { n: 다 친 횟수, best: 가장 많은 맑은 울림 } }, rings: 다 친 횟수 }
export const BELL_R = 60, MIN_BEATS = 2, WIN = 0.12, TAU = 22, BELL_XP = 15;
export const MODES = [64.06, 64.38], BEAT_HZ = MODES[1] - MODES[0];
// [이름, 시작 시, 끝 시, 타종 수]
export const SERVICES = [['새벽 예불', 3.5, 5, 28], ['저녁 예불', 17.5, 19.5, 33]];
// 충렬사는 사당이다. 세종 산일제사는 방직 공장이고 목포의 옛 별원은 현재 전시관이다.
const SKIP = /묘|사당|향교|서원|충렬사|공장|구 동본원사 목포별원/;

// 한국석유공사 본사 등 공기업 사옥의 '공사'는 절 이름이 아니다.
const CORPORATION_OFFICE = /공사[\s,(]+(?:본사|본부|본관|신?사옥|지사)(?:[\s,()]|$)/;

// 절 이름: 'OO사'(두 글자 넘게; 청사, 역사(역 건물), 객사, 당사, 기숙사, 선교사 아님) 낱말. 'OO사지'(절터)는 낱말 끝이 '지'라 안 걸림
export function templeName(name) {
  if (typeof name !== 'string' || SKIP.test(name) || CORPORATION_OFFICE.test(name)) return null;
  for (const w of name.split(/[\s,()]+/)) if (/^[가-힣]{2,6}사$/.test(w) && !/(청|역|객|당|숙|귀빈|현충|선교)사$/.test(w)) return w;
  return null;
}
// heroLandmarks -> [{ id, name, x, z }]: 같은 이름 절이 400 m 안에 여러 항목(대웅전, 일주문)이면 하나로
export function templeSites(heroes, toXZ) {
  const out = [];
  for (const l of heroes || []) {
    const n = templeName(l?.name); if (!n || !Number.isFinite(l.lat) || !Number.isFinite(l.lon)) continue;
    const [x, z] = toXZ(l.lat, l.lon);
    if (out.some(t => t.name === n && Math.hypot(t.x - x, t.z - z) < 400)) continue;
    out.push({ id: String(l.id), name: n, x, z });
  }
  return out;
}
// 절 표(templeSites(world-static heroLandmarks) 를 구운 것, 위도 경도 소수 5자리): 게임은 파일을 따로 받지 않음(엽서처럼 네트워크 없는 모듈).
// scripts/bake-temple-bell.mjs 가 만듦(npm run build 가 vite 앞에서 돌려 world-static 과 늘 맞춤, 손으로 고치지 않음): [id, 이름, 위도, 경도]
export const TEMPLES = [
  ["eunpyeong-hanok","진관사",37.64102,126.93836],["jogyesa","조계사",37.57391,126.98182],["bongeunsa","봉은사",37.51570,127.05732],
  ["palace-temple-hwagyesa","화계사",37.63288,127.00764],["palace-temple-doseonsa","도선사",37.65523,126.98971],
  ["palace-temple-bongwonsa","봉원사",37.57214,126.94753],["palace-temple-jingwansa","진관사",37.63822,126.94622],
  ["palace-temple-mitasa","미타사",37.54383,127.01765],["palace-temple-cheongnyangsa","청량사",37.58819,127.04741],
  ["palace-temple-samcheonsa","삼천사",37.64220,126.95182],["palace-temple-jeonggaksa","정각사",37.46180,126.98839],
  ["palace-temple-cheongaesa","천개사",37.44179,127.05501],["palace-temple-gwaneumsa-gwanak","관음사",37.46735,126.97701],
  ["palace-temple-mitasa-gangseo","미타사",37.58058,126.80325],["palace-temple-yaksasa","약사사",37.58310,126.80553],
  ["palace-temple-bodeoksa","보덕사",37.63737,126.91396],["palace-temple-yeoraesa","여래사",37.60942,126.98829],
  ["palace-temple-seollimsa","선림사",37.62735,126.93720],["palace-temple-yeonhwasa","연화사",37.63971,126.92750],
  ["palace-temple-yaksusa","약수사",37.64118,126.92400],["palace-temple-gwaneumsa-eunpyeong","관음사",37.64407,126.93275],
  ["palace-temple-bongeunsa-eunpyeong","봉은사",37.63779,126.94326],["palace-temple-naewonsa","내원사",37.62652,126.99458],
  ["palace-temple-yeongchwisa","영취사",37.62721,126.98137],["palace-temple-baekhwasa","백화사",37.65032,126.94518],
  ["palace-temple-wontongsa","원통사",37.68306,127.01071],["palace-temple-seungnaksa","승락사",37.68943,127.02125],
  ["palace-temple-hangnimsa","학림사",37.68218,127.07718],["palace-temple-songamsa","송암사",37.68228,127.08872],
  ["palace-temple-doseonsa-nowon","도선사",37.68399,127.08970],["palace-kr-bulguksa","불국사",35.78993,129.33127],
  ["palace-kr-beomeosa","범어사",35.28392,129.06875],["boeun-beopjusa-palsangjeon","법주사",36.54197,127.83306],
  ["buan-naesosa-pagoda","내소사",35.61747,126.58702],["cheorwon-dopiansa-pagoda","도피안사",38.24041,127.21810],
  ["daegu-biroam-pagoda","동화사",35.99191,128.70276],["donghae-samhwasa-pagoda","삼화사",37.46357,129.01450],
  ["gimje-geumsansa-pagoda","금산사",35.72344,127.05387],["goesan-boansa-pagoda","보안사",36.75730,127.65536],
  ["gongju-magoksa-pagoda","마곡사",36.55903,127.01209],["goseong-geonbongsa-neungpagyo","건봉사",38.40249,128.37912],
  ["gunwi-jibosa-pagoda","지보사",36.25769,128.60196],["gurye-hwaeomsa-east-pagoda","화엄사",35.25698,127.49784],
  ["gyeongsan-bulgulsa-pagoda","불굴사",35.94519,128.77882],["haenam-bungmireugam-pagoda","대흥사",34.47483,126.63090],
  ["hapcheon-haeinsa-gilsang-pagoda","해인사",35.79918,128.09653],["hwasun-unjusa-pagoda","운주사",34.92329,126.87920],
  ["jangheung-borimsa-south-pagoda","보림사",34.80774,126.89626],["jeju-bultapsa-pagoda","불탑사",33.52938,126.59854],
  ["jinju-cheonggoksa-pagoda","청곡사",35.19029,128.18168],["miryang-maneosa-pagoda","만어사",35.45468,128.84647],
  ["nonsan-gwanchoksa-stone-lantern","관촉사",36.18821,127.11294],["okcheon-yongamsa-twin-pagodas","용암사",36.25982,127.56422],
  ["pohang-bogyeongsa-pagoda","보경사",36.25213,129.31782],["sancheong-beopgyesa-pagoda","법계사",35.32762,127.73613],
  ["suncheon-seonamsa-east-pagoda","선암사",34.99643,127.33120],["taean-heungjusa-pagoda","흥주사",36.77126,126.31392],
  ["yangsan-tongdosa-pagoda","통도사",35.48787,129.06493],["yeoju-silleuksa-brick-pagoda","신륵사",37.29712,127.66223],
  ["yeongam-dogapsa-pagoda","도갑사",34.75282,126.66287],["yeongdeok-yugeumsa-pagoda","유금사",36.64580,129.36568],
  ["yeongdong-yeongguksa-pagoda","영국사",36.15833,127.61071],["yeongju-buseoksa-stone-lantern","부석사",36.99880,128.68745],
  ["cheongsong-daejeonsa-pagoda","대전사",36.39671,129.14593],["gijang-jangansa-daeungjeon","장안사",35.37483,129.23289],
  ["goseong-okcheonsa-jabangnu","옥천사",35.08028,128.26216],["haman-jangchunsa-pagoda","장춘사",35.32722,128.55848],
  ["hampyeong-yongcheonsa-lantern","용천사",35.18345,126.54518],["hongseong-gosansa-pagoda","고산사",36.54503,126.53733],
  ["hwaseong-yongjusa-pagoda","용주사",37.21224,127.00505],["seongnam-bongguksa-daegwangmyeongjeon","봉국사",37.45082,127.13502],
  ["uiwang-cheonggyesa-history-stele","청계사",37.41190,127.03500],["ulju-seoknamsa-stupa","석남사",35.62170,129.03263],
  ["wanju-daewonsa-pagoda","대원사",35.73256,127.09581],["yeosu-heungguksa-honggyo","흥국사",34.82274,127.69695],
  ["yesan-sudeoksa-pagoda","수덕사",36.66314,126.62265],["gyeongju-bunhwangsa-pagoda","분황사",35.84083,129.23358],
  ["andong-bongjeongsa-geungnakjeon","봉정사",36.65351,128.66243],["yangyang-naksansa-uisangdae","낙산사",38.12544,128.63074],
  ["ganghwa-jeondeungsa-daeungbojeon","전등사",37.63213,126.48480],["pyeongchang-woljeongsa-pagoda","월정사",37.73156,128.59208],
  ["suncheon-songgwangsa-daeungbojeon","송광사",35.00219,127.27614],["buyeo-muryangsa-pagoda","무량사",36.31695,126.69333],
  ["suncheon-seonamsa-seungseongyo","선암사",34.99187,127.34510],["haenam-daeheungsa-daeungbojeon","대흥사",34.47636,126.61595],
  ["npark-odaesan-woljeongsa","월정사",37.72422,128.59874],["npark-songnisan-beopjusa","법주사",36.53899,127.83046],
  ["npark-gyeryongsan-donghaksa","동학사",36.35680,127.23249],["npark-naejangsan-naejangsa","내장사",35.48793,126.90746],
  ["npark-mudeungsan-jeungsimsa","증심사",35.13405,126.95652],["npark-palgongsan-donghwasa","동화사",35.98486,128.69926],
  ["npark-byeonsanbando-naesosa","내소사",35.61226,126.58947],["namwon-baekjangam-pagoda","실상사",35.44294,127.62005],
  ["jeongseon-sumanotap","정암사",37.15722,128.90228],["gangjin-muwisa-geungnakbojeon","무위사",34.73881,126.68674],
  ["gokseong-taeansa-gwangja-stupa","태안사",35.13116,127.38694],["hwasun-ssangbongsa-cheolgam-stupa","쌍봉사",34.88829,127.05922],
  ["chuncheon-cheongpyeongsa-hoejeonmun","청평사",37.98616,127.80896],["inje-baekdamsa","백담사",38.16510,128.37453],
  ["hongcheon-sutasa","수타사",37.69854,127.95923],["ganghwa-bomunsa","보문사",37.68855,126.32145],["namyangju-sujongsa","수종사",37.57105,127.30255],
  ["yangpyeong-yongmunsa","용문사",37.55030,127.57125],["busan-haedong-yonggungsa","해동용궁사",35.18842,129.22310],
  ["cheongdo-unmunsa","운문사",35.66128,128.96029],["gimcheon-jikjisa","직지사",36.11702,128.00447],["gyeongju-girimsa","기림사",35.83813,129.40347],
  ["hadong-ssanggyesa-daeungjeon","쌍계사",35.23318,127.64964],["miryang-pyochungsa","표충사",35.53253,128.96101],
  ["sancheong-daewonsa-pagoda","대원사",35.35608,127.80684],["busan-samgwangsa","삼광사",35.17502,129.04341],
  ["changnyeong-gwallyongsa","관룡사",35.53195,128.55346],["chilgok-songnimsa","송림사",35.98217,128.57765],["gyeongju-golgulsa","골굴사",35.80337,129.40539],
  ["sokcho-sinheungsa","신흥사",38.17598,128.48439],["jeju-yakcheonsa","약천사",33.24621,126.44946],
  ["jangseong-baegyangsa-ssanggyeru","백양사",35.44003,126.88414],["gunsan-dongguksa","동국사",35.98277,126.70751],
  ["gochang-seonunsa-daeungbojeon","선운사",35.49724,126.57822],["anseong-cheongnyongsa-daeungjeon","청룡사",36.91353,127.28907],
  ["anseong-chiljangsa-daeungjeon","칠장사",37.02658,127.39754],["anseong-seoknamsa-yeongsanjeon","석남사",36.93989,127.30675],
  ["buan-gaeamsa-daeungjeon","개암사",35.66286,126.64981],["cheongdo-daebisa-daeungjeon","대비사",35.65632,128.93608],
  ["cheongdo-daejeoksa-geungnakjeon","대적사",35.71599,128.71973],["cheongyang-janggoksa-lower-daeungjeon","장곡사",36.41741,126.85971],
  ["gochang-chamdangam-daeungjeon","선운사",35.49305,126.56379],["goheung-neunggasa-daeungjeon","능가사",34.63881,127.41408],
  ["haenam-mihwangsa-daeungjeon","미황사",34.38296,126.57787],["iksan-sungnimsa-bogwangjeon","숭림사",36.08179,126.91561],
  ["nonsan-ssanggyesa-daeungjeon","쌍계사",36.10551,127.20585],["sancheong-yulgoksa-daeungjeon","율곡사",35.41641,127.96661],
  ["seosan-gaesimsa-daeungjeon","개심사",36.74705,126.59042],["uiseong-daegoksa-beomjongnu","대곡사",36.49020,128.37766],
  ["wanju-hwaamsa-geungnakjeon","화암사",36.06642,127.28716],["wanju-songgwangsa-daeungjeon","송광사",35.88577,127.24175],
  ["wanju-wibongsa-bogwangmyeongjeon","위봉사",35.91049,127.25679],["yangsan-sinheungsa-daegwangjeon","신흥사",35.42648,128.95084],
  ["yeongcheon-baekheungam-geungnakjeon","은해사",35.99662,128.76773],["yeongju-seonghyeolsa-nahanjeon","성혈사",36.95073,128.54295],
  ["uljin-bulyeongsa","불영사",36.94102,129.27389],["busan-unsusa-daeungjeon","운수사",35.18358,129.01270],
  ["gimje-gwisinsa-daejeokgwangjeon","귀신사",35.74532,127.04696],["gurye-cheoneunsa-geungnakbojeon","천은사",35.27391,127.47633],
  ["namhae-yongmunsa-daeungjeon","용문사",34.78813,127.92316],["suncheon-jeonghyesa-daeungjeon","정혜사",35.06200,127.51429],
  ["cheongju-ansimsa-daeungjeon","안심사",36.55256,127.41328],["daegu-pagyesa-wontongjeon","파계사",36.00157,128.64111],
  ["ganghwa-jeongsusa-main-hall","정수사",37.60782,126.44535],["gumi-daedunsa-daeungjeon","대둔사",36.33604,128.24191],
  ["gyeongsan-hwanseongsa-daeungjeon","환성사",35.93637,128.76613],["andong-bonghwangsa-daeungjeon","봉황사",36.54665,128.93268],
  ["andong-gaemoksa-wontongjeon","개목사",36.65802,128.66796],["cheongsong-bogwangsa-geungnakjeon","보광사",36.41770,129.04421],
  ["daegu-bukjijangsa-jijangjeon","북지장사",35.97644,128.71510],["mungyeong-bongamsa-geungnakjeon","봉암사",36.70022,128.00647],
  ["namyangju-bongseonsa-keunbeopdang","봉선사",37.74758,127.18350],
];
export const templeTable = toXZ => TEMPLES.map(([id, name, la, lo]) => { const [x, z] = toXZ(la, lo); return { id, name, x, z }; });
export function templeAt(sites, x, z) {
  let best = null, bd = BELL_R;
  for (const t of sites || []) { const d = Math.hypot(t.x - x, t.z - z); if (d <= bd) { bd = d; best = t; } }
  return best;
}
// 실제 한국 시각의 예불: { name, n } 또는 null
export function serviceAt(ms) {
  const h = (((ms + 9 * 36e5) % 864e5) + 864e5) % 864e5 / 36e5;
  for (const [name, h0, h1, n] of SERVICES) if (h >= h0 && h < h1) return { name, n };
  return null;
}
// 울림 세기(0..): 지난 타종 시각 목록 ts(ms), 지금 now
export function hum(ts, now) {
  let a = 0;
  for (const t of ts) { const s = (now - t) / 1000; if (s >= 0) a += Math.exp(-s / TAU) * Math.abs(Math.cos(Math.PI * BEAT_HZ * s)); }
  return a;
}
// 앞 타종에서 s 초 뒤의 맥놀이 위상(0..1, 0.5 가 골)
export const beatPhase = s => ((s * BEAT_HZ) % 1 + 1) % 1;

export function createBells(saved) {
  if (!saved.bell || typeof saved.bell !== 'object' || Array.isArray(saved.bell)) saved.bell = {};
  const S = saved.bell;
  if (!Number.isInteger(S.rings) || S.rings < 0) S.rings = 0;
  if (!S.temples || typeof S.temples !== 'object' || Array.isArray(S.temples)) S.temples = {};
  for (const k of Object.keys(S.temples)) { const v = S.temples[k]; if (!v || !Number.isInteger(v.n) || v.n < 1 || !Number.isInteger(v.best) || v.best < 0) delete S.temples[k]; }
  let r = null;
  return {
    get ring() { return r; },
    saved: S,
    start(temple, svc) { if (r || !temple || !svc) return null; r = { temple, svc, ts: [], good: 0 }; return r; },
    stop() { const x = r; r = null; return x; },
    // 치기: { ok: false, why: 'soon' } 또는 { ok: true, good, n, done, first }
    strike(now) {
      if (!r) return { ok: false, why: 'none' };
      const last = r.ts[r.ts.length - 1];
      if (last != null && (now - last) / 1000 < MIN_BEATS / BEAT_HZ) return { ok: false, why: 'soon' };
      const good = last == null || Math.abs(beatPhase((now - last) / 1000) - 0.5) <= WIN;
      r.ts.push(now); if (good) r.good++;
      const n = r.ts.length, done = n >= r.svc.n;
      let first = false;
      if (done) {
        const id = r.temple.id, T = S.temples[id]; first = !T;
        S.temples[id] = { n: (T?.n || 0) + 1, best: Math.max(T?.best || 0, r.good) }; S.rings++;
      }
      return { ok: true, good, n, done, first, goodN: r.good };
    },
  };
}
