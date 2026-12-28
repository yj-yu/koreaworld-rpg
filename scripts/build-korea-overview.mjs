#!/usr/bin/env node
// 대한민국 전국 광역 지형 개요(HDEO, 2km 격자) + 전국 도시,역,명소,고속도로 아틀라스 빌더
// 원천: AWS Terrain Tiles (Terrarium z8 + 도서부 z11) & OpenFreeMap Planet MVT (z7/z8 수계,고속도로)
// 출력:
//   - public/data/korea-overview.bin (~313 KB raw, ~68 KB gzip, HDEO 포맷)
//   - public/data/korea-atlas.json   (전국 17개 시도 행정구역, 서울 주변 수도권 벨트, 주요 역/명소, 전국 간선망)

import fs from 'node:fs';
import path from 'node:path';
import { PNG } from 'pngjs';
import { encodeTerrainOverview } from '../src/chunk-format.js';
import { SEOUL_ORIGIN } from '../src/districts.js';

const { lat: LAT0, lon: LON0, kx: KX, kz: KZ } = SEOUL_ORIGIN;
const toXZ = (lat, lon) => [(lon - LON0) * KX, -(lat - LAT0) * KZ];
const toLL = (x, z) => [LAT0 - z / KZ, LON0 + x / KX];

// 대한민국 전역 범위 (백령도,서해 ~ 울릉도,독도, 고성 DMZ ~ 제주,마라도)
const X0 = -220000, X1 = 440000, Z0 = -124000, Z1 = 504000, CELL = 2000;
const NX = Math.round((X1 - X0) / CELL) + 1; // 331
const NZ = Math.round((Z1 - Z0) / CELL) + 1; // 315

const lon2tileF = (lon, z) => ((lon + 180) / 360) * (1 << z);
const lat2tileF = (lat, z) => {
  const r = (lat * Math.PI) / 180;
  return ((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * (1 << z);
};
const tile2lon = (x, z) => (x / (1 << z)) * 360 - 180;
const tile2lat = (y, z) => {
  const n = Math.PI - (2 * Math.PI * y) / (1 << z);
  return (180 / Math.PI) * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n)));
};

function decodeMVT(buf) {
  const u8 = new Uint8Array(buf), dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  let p = 0;
  const vr = () => { let v = 0, s = 0, b; do { b = u8[p++]; v += (b & 127) * (2 ** s); s += 7; } while (b & 128); return v; };
  const zz = n => (n >>> 1) ^ -(n & 1);
  const str = n => { const s = new TextDecoder().decode(u8.subarray(p, p + n)); p += n; return s; };
  const skip = w => { if (w === 0) vr(); else if (w === 1) p += 8; else if (w === 2) p += vr(); else if (w === 5) p += 4; };
  const rdVal = end => {
    let v = null;
    while (p < end) {
      const t = vr(), f = t >>> 3, w = t & 7;
      if (f === 1) v = str(vr());
      else if (f === 2) { v = dv.getFloat32(p, true); p += 4; }
      else if (f === 3) { v = dv.getFloat64(p, true); p += 8; }
      else if (f === 4 || f === 5) v = vr();
      else if (f === 6) v = zz(vr());
      else if (f === 7) v = !!vr();
      else skip(w);
    }
    return v;
  };
  const layers = {};
  while (p < u8.length) {
    const t = vr(), f = t >>> 3, w = t & 7;
    if (f !== 3) { skip(w); continue; }
    const lEnd = vr() + p;
    let name = '', extent = 4096;
    const keys = [], vals = [], feats = [];
    while (p < lEnd) {
      const lt = vr(), lf = lt >>> 3, lw = lt & 7;
      if (lf === 1) name = str(vr());
      else if (lf === 2) { const fe = vr() + p; feats.push([p, fe]); p = fe; }
      else if (lf === 3) keys.push(str(vr()));
      else if (lf === 4) vals.push(rdVal(vr() + p));
      else if (lf === 5) extent = vr();
      else skip(lw);
    }
    layers[name] = { extent, keys, vals, feats };
  }
  return name => {
    const L = layers[name]; if (!L) return [];
    const out = [];
    for (const [f0, fEnd] of L.feats) {
      p = f0;
      let type = 0, tagsEnd = 0, tagsPos = 0, gPos = 0, gEnd = 0;
      while (p < fEnd) {
        const ft = vr(), ff = ft >>> 3, fw = ft & 7;
        if (ff === 2) { const n = vr(); tagsPos = p; tagsEnd = p + n; p = tagsEnd; }
        else if (ff === 3) type = vr();
        else if (ff === 4) { const n = vr(); gPos = p; gEnd = p + n; p = gEnd; }
        else skip(fw);
      }
      const props = {};
      p = tagsPos;
      while (p < tagsEnd) props[L.keys[vr()]] = L.vals[vr()];
      const rings = [];
      p = gPos;
      let cx = 0, cy = 0, cur = null;
      while (p < gEnd) {
        const cmdInt = vr(), cmd = cmdInt & 7, cnt = cmdInt >>> 3;
        if (cmd === 1) {
          for (let i = 0; i < cnt; i++) { cx += zz(vr()); cy += zz(vr()); cur = [cx, cy]; rings.push(cur); }
        } else if (cmd === 2) {
          for (let i = 0; i < cnt; i++) { cx += zz(vr()); cy += zz(vr()); cur.push(cx, cy); }
        } else if (cmd === 7 && cur && cur.length >= 4) {
          if (cur[0] !== cur[cur.length - 2] || cur[1] !== cur[cur.length - 1]) cur.push(cur[0], cur[1]);
        }
      }
      out.push({ type, props, rings, extent: L.extent });
    }
    return out;
  };
}

// 서울 인접 수도권 1,2차 벨트 + 전국 17개 시도 주요 시군구 행정 거점 [시도, 시군구, lat, lon, 반경km]
const REGIONS = [
  // 서울 인접 1차 수도권 링 (서울 경계에서 바로 이어지는 도시,구)
  ['경기', '과천시', 37.4292, 126.9877, 5],
  ['경기', '광명시', 37.4786, 126.8646, 6],
  ['경기', '안양시 만안구', 37.3867, 126.9222, 5],
  ['경기', '안양시 동안구', 37.3925, 126.9568, 5],
  ['경기', '성남시 수정구', 37.4505, 127.1456, 5],
  ['경기', '성남시 중원구', 37.4305, 127.1373, 5],
  ['경기', '성남시 분당구', 37.3827, 127.1189, 8],
  ['경기', '하남시', 37.5393, 127.2149, 7],
  ['경기', '구리시', 37.5943, 127.1296, 5],
  ['경기', '남양주시', 37.6360, 127.2165, 12],
  ['경기', '의정부시', 37.7381, 127.0338, 7],
  ['경기', '양주시', 37.7853, 127.0458, 10],
  ['경기', '고양시 덕양구', 37.6375, 126.8328, 8],
  ['경기', '고양시 일산동구', 37.6584, 126.7742, 6],
  ['경기', '고양시 일산서구', 37.6752, 126.7507, 6],
  ['경기', '파주시', 37.7599, 126.7802, 13],
  ['경기', '김포시', 37.6152, 126.7156, 11],
  ['경기', '부천시', 37.5034, 126.7660, 6],
  ['인천', '계양구', 37.5374, 126.7378, 5],
  ['인천', '부평구', 37.5070, 126.7219, 5],
  ['인천', '서구 청라', 37.5454, 126.6760, 8],
  ['인천', '남동구 구월', 37.4473, 126.7314, 6],
  ['인천', '미추홀구', 37.4636, 126.6506, 5],
  ['인천', '연수구 송도', 37.3917, 126.6431, 7],
  ['인천', '중구 개항장', 37.4737, 126.6217, 6],
  ['인천', '중구 영종도', 37.4602, 126.4407, 12],
  ['인천', '강화군', 37.7465, 126.4881, 13],
  // 수도권 2차 벨트
  ['경기', '의왕시', 37.3448, 126.9683, 5],
  ['경기', '군포시', 37.3617, 126.9352, 5],
  ['경기', '수원시 장안구', 37.3039, 127.0104, 5],
  ['경기', '수원시 팔달구', 37.2804, 127.0153, 5],
  ['경기', '수원시 영통구 광교', 37.2847, 127.0570, 6],
  ['경기', '수원시 권선구', 37.2576, 126.9719, 6],
  ['경기', '용인시 수지구', 37.3222, 127.0975, 6],
  ['경기', '용인시 기흥구', 37.2804, 127.1147, 8],
  ['경기', '용인시 처인구', 37.2343, 127.2013, 12],
  ['경기', '화성시 동탄', 37.2003, 127.0977, 10],
  ['경기', '화성시 남양', 37.1995, 126.8315, 13],
  ['경기', '오산시', 37.1499, 127.0772, 6],
  ['경기', '평택시', 36.9921, 127.1129, 13],
  ['경기', '안성시', 37.0080, 127.2797, 12],
  ['경기', '시흥시', 37.3800, 126.8029, 8],
  ['경기', '안산시 단원구', 37.3186, 126.8309, 8],
  ['경기', '광주시', 37.4095, 127.2550, 11],
  ['경기', '이천시', 37.2720, 127.4350, 12],
  ['경기', '여주시', 37.2983, 127.6374, 12],
  ['경기', '양평군', 37.4917, 127.4876, 14],
  ['경기', '가평군', 37.8315, 127.5096, 14],
  ['경기', '포천시', 37.8949, 127.2003, 14],
  ['경기', '동두천시', 37.9035, 127.0605, 8],
  ['경기', '연천군', 38.0966, 127.0750, 14],
  // 강원권
  ['강원', '춘천시', 37.8813, 127.7298, 13],
  ['강원', '원주시', 37.3422, 127.9202, 13],
  ['강원', '강릉시', 37.7519, 128.8761, 12],
  ['강원', '속초시', 38.2070, 128.5918, 8],
  ['강원', '동해시', 37.5247, 129.1143, 9],
  ['강원', '삼척시', 37.4499, 129.1652, 12],
  ['강원', '태백시', 37.1641, 128.9856, 10],
  ['강원', '평창군 대관령', 37.6769, 128.7082, 15],
  ['강원', '양양군', 38.0754, 128.6189, 11],
  ['강원', '고성군', 38.3806, 128.4678, 12],
  ['강원', '인제군 설악', 38.1195, 128.4655, 15],
  ['강원', '홍천군', 37.6970, 127.8887, 15],
  ['강원', '정선군', 37.3807, 128.6609, 14],
  ['강원', '영월군', 37.1836, 128.4618, 14],
  // 대전,세종,충청권
  ['대전', '서구 둔산', 36.3511, 127.3850, 6],
  ['대전', '유성구', 36.3622, 127.3562, 8],
  ['대전', '동구 대전역', 36.3323, 127.4342, 6],
  ['세종', '어진동 정부청사', 36.4801, 127.2890, 11],
  ['충남', '천안시 서북구', 36.8151, 127.1139, 11],
  ['충남', '아산시', 36.7898, 127.0018, 11],
  ['충남', '공주시', 36.4465, 127.1190, 12],
  ['충남', '논산시', 36.1872, 127.0987, 11],
  ['충남', '서산시', 36.7845, 126.4503, 12],
  ['충남', '당진시', 36.8898, 126.6459, 12],
  ['충남', '보령시 대천', 36.3334, 126.6129, 12],
  ['충남', '부여군', 36.2757, 126.9098, 11],
  ['충남', '태안군', 36.7456, 126.2980, 13],
  ['충북', '청주시 상당구', 36.6372, 127.4897, 12],
  ['충북', '청주시 흥덕구 오송', 36.6203, 127.3275, 9],
  ['충북', '충주시', 36.9910, 127.9259, 13],
  ['충북', '제천시', 37.1326, 128.1910, 12],
  ['충북', '단양군', 36.9846, 128.3655, 12],
  // 광주,전라권
  ['광주', '동구 충장로', 35.1461, 126.9231, 6],
  ['광주', '서구 상무', 35.1520, 126.8514, 6],
  ['광주', '광산구 송정', 35.1376, 126.7913, 8],
  ['전북', '전주시 완산구', 35.8147, 127.1526, 8],
  ['전북', '전주시 덕진구', 35.8468, 127.1294, 8],
  ['전북', '군산시', 35.9677, 126.7366, 11],
  ['전북', '익산시', 35.9483, 126.9576, 11],
  ['전북', '정읍시 내장산', 35.5699, 126.8560, 12],
  ['전북', '남원시 지리산', 35.4164, 127.3904, 14],
  ['전남', '목포시', 34.8118, 126.3922, 9],
  ['전남', '여수시', 34.7604, 127.6622, 12],
  ['전남', '순천시', 34.9506, 127.4872, 12],
  ['전남', '광양시', 34.9407, 127.6959, 11],
  ['전남', '나주시', 35.0158, 126.7108, 12],
  ['전남', '담양군', 35.3212, 126.9882, 11],
  ['전남', '해남군 땅끝', 34.5735, 126.5989, 15],
  ['전남', '완도군', 34.3111, 126.7550, 13],
  // 대구,부산,울산,경상권
  ['대구', '중구 동성로', 35.8691, 128.5953, 6],
  ['대구', '동구 동대구', 35.8797, 128.6285, 8],
  ['대구', '수성구', 35.8582, 128.6306, 7],
  ['경북', '경주시 황남동', 35.8353, 129.2116, 14],
  ['경북', '포항시 북구 영일대', 36.0561, 129.3782, 12],
  ['경북', '구미시', 36.1195, 128.3446, 13],
  ['경북', '안동시', 36.5684, 128.7294, 14],
  ['경북', '김천시', 36.1398, 128.1136, 12],
  ['경북', '영주시', 36.8057, 128.6241, 12],
  ['경북', '문경시', 36.5865, 128.1868, 13],
  ['경북', '울릉군 울릉도', 37.4844, 130.9057, 14],
  ['경북', '울릉군 독도', 37.2426, 131.8645, 8],
  ['울산', '남구 삼산', 35.5384, 129.3364, 9],
  ['울산', '동구 일산', 35.5048, 129.4278, 8],
  ['부산', '해운대구 우동', 35.1587, 129.1604, 7],
  ['부산', '수영구 광안리', 35.1532, 129.1186, 5],
  ['부산', '부산진구 서면', 35.1578, 129.0600, 6],
  ['부산', '동구 부산역', 35.1152, 129.0422, 5],
  ['부산', '중구 남포동', 35.0979, 129.0305, 5],
  ['부산', '강서구 김해공항', 35.1732, 128.9465, 8],
  ['경남', '창원시 성산구', 35.2270, 128.6811, 11],
  ['경남', '창원시 마산합포구', 35.2050, 128.5670, 9],
  ['경남', '김해시', 35.2285, 128.8894, 11],
  ['경남', '양산시', 35.3350, 129.0372, 10],
  ['경남', '진주시', 35.1803, 128.1076, 12],
  ['경남', '통영시', 34.8544, 128.4332, 11],
  ['경남', '거제시', 34.8806, 128.6211, 13],
  ['경남', '남해군', 34.8377, 127.8924, 12],
  // 제주권
  ['제주', '제주시 연동', 33.4890, 126.4983, 12],
  ['제주', '제주시 애월', 33.4626, 126.3114, 12],
  ['제주', '제주시 조천,함덕', 33.5434, 126.6694, 12],
  ['제주', '서귀포시 성산', 33.4581, 126.9425, 11],
  ['제주', '서귀포시 중문', 33.2494, 126.4123, 11],
  ['제주', '서귀포시 시내', 33.2541, 126.5601, 11],
];

// 전국 검색,지도 핀 [이름, 부제/권역, 분류(l=명소,s=역,p=산/자연,a=도시), lat, lon]
const PLACES = [
  // 서울 인접 수도권 핵심 거점
  ['과천 정부과천청사', '경기 과천시', 'l', 37.4264, 126.9898],
  ['서울대공원,과천경마공원', '경기 과천시', 'p', 37.4360, 127.0156],
  ['판교역,판교테크노밸리', '경기 성남시 분당구', 's', 37.3948, 127.1112],
  ['정자역 카페거리', '경기 성남시 분당구', 's', 37.3662, 127.1083],
  ['하남 미사강변,스타필드', '경기 하남시', 'l', 37.5455, 127.2237],
  ['광명역 KTX', '경기 광명시', 's', 37.4165, 126.8848],
  ['안양 평촌중앙공원', '경기 안양시 동안구', 'p', 37.3905, 126.9598],
  ['부천역', '경기 부천시', 's', 37.4841, 126.7827],
  ['일산 호수공원,정발산역', '경기 고양시 일산동구', 'p', 37.6572, 126.7664],
  ['고양 킨텍스(KINTEX)', '경기 고양시 일산서구', 'l', 37.6691, 126.7458],
  ['파주 임진각,헤이리', '경기 파주시', 'l', 37.8892, 126.7402],
  ['김포 라베니체 수변상가', '경기 김포시', 'l', 37.6431, 126.6708],
  ['구리역', '경기 구리시', 's', 37.6034, 127.1436],
  ['남양주 다산신도시', '경기 남양주시', 'a', 37.6242, 127.1520],
  ['양평 두물머리', '경기 양평군', 'p', 37.5326, 127.3168],
  ['의정부역', '경기 의정부시', 's', 37.7386, 127.0459],
  ['수원역', '경기 수원시 팔달구', 's', 37.2660, 127.0000],
  ['수원 화성 행궁', '경기 수원시 팔달구', 'l', 37.2825, 127.0137],
  ['광교 호수공원', '경기 수원시 영통구', 'p', 37.2836, 127.0656],
  ['동탄역 SRT*GTX', '경기 화성시 동탄', 's', 37.1994, 127.0958],
  ['인천 송도 센트럴파크', '인천 연수구 송도', 'l', 37.3925, 126.6388],
  ['인천 차이나타운,인천역', '인천 중구', 's', 37.4758, 126.6177],
  ['인천국제공항 제1터미널', '인천 중구 영종도', 'l', 37.4493, 126.4513],
  ['강화 마니산', '인천 강화군', 'p', 37.6122, 126.4342],
  // 강원권
  ['춘천역,의암호', '강원 춘천시', 's', 37.8847, 127.7170],
  ['가평 남이섬 선착장', '경기 가평군', 'p', 37.8065, 127.5256],
  ['원주역', '강원 원주시', 's', 37.31626, 127.92178], // Wikidata Q545473, see stationUpdates
  ['강릉역 KTX', '강원 강릉시', 's', 37.7638, 128.8995],
  ['강릉 경포대', '강원 강릉시', 'l', 37.7950605, 128.8965103],
  ['강릉 경포해변', '강원 강릉시', 'l', 37.7954, 128.9086],
  ['강릉 정동진역', '강원 강릉시', 's', 37.6913, 129.0343],
  ['속초 중앙시장,청초호', '강원 속초시', 'a', 38.2044, 128.5902],
  ['설악산 대청봉', '강원 인제,속초', 'p', 38.1195, 128.4655],
  ['평창 대관령 양떼목장', '강원 평창군', 'p', 37.6881, 128.7524],
  ['양양 서피비치', '강원 양양군', 'p', 38.0268, 128.7180],
  // 충청,대전,세종권
  ['대전역 KTX', '대전 동구', 's', 36.3323, 127.4342],
  ['대전 엑스포과학공원,한빛탑', '대전 유성구', 'l', 36.3768, 127.3863],
  ['세종 호수공원,정부세종청사', '세종 어진동', 'l', 36.4981, 127.2720],
  ['천안아산역 KTX', '충남 아산시', 's', 36.7945, 127.1045],
  ['천안 독립기념관', '충남 천안시', 'l', 36.7834, 127.2230],
  ['청주 성안길,청주시청', '충북 청주시', 'a', 36.6358, 127.4895],
  ['오송역 KTX', '충북 청주시 흥덕구', 's', 36.6203, 127.3275],
  ['공주 공산성', '충남 공주시', 'l', 36.4628, 127.1265],
  ['보령 대천해수욕장', '충남 보령시', 'p', 36.3056, 126.5162],
  ['단양 도담삼봉', '충북 단양군', 'p', 37.0010, 128.3430],
  // 전라,광주권
  ['전주 한옥마을,경기전', '전북 전주시 완산구', 'l', 35.8151, 127.1530],
  ['전주역 KTX', '전북 전주시 덕진구', 's', 35.8497, 127.1617],
  ['군산 근대역사박물관', '전북 군산시', 'l', 35.9904, 126.7118],
  ['내장산 국립공원', '전북 정읍시', 'p', 35.4892, 126.8891],
  ['지리산 천왕봉', '경남 산청,전북 남원', 'p', 35.3370, 127.7306],
  ['광주송정역 KTX', '광주 광산구', 's', 35.1376, 126.7913],
  ['광주 국립아시아문화전당', '광주 동구', 'l', 35.1467, 126.9204],
  ['목포역,유달산', '전남 목포시', 's', 34.7913, 126.3865],
  ['여수엑스포역,오동도', '전남 여수시', 's', 34.7519, 127.7485],
  ['여수 돌산대교,이순신광장', '전남 여수시', 'l', 34.7393, 127.7358],
  ['순천만 국가정원', '전남 순천시', 'p', 34.9288, 127.4981],
  ['담양 죽녹원', '전남 담양군', 'p', 35.3278, 126.9854],
  ['해남 땅끝마을 전망대', '전남 해남군', 'l', 34.2943, 126.5256],
  // 경상,대구,울산,부산권
  ['동대구역 KTX', '대구 동구', 's', 35.8797, 128.6285],
  ['대구 동성로,반월당', '대구 중구', 'a', 35.8660, 128.5938],
  ['안동 하회마을', '경북 안동시', 'l', 36.5391, 128.5180],
  ['경주 첨성대,황리단길', '경북 경주시', 'l', 35.8347, 129.2190],
  ['경주 불국사', '경북 경주시', 'l', 35.7901, 129.3321],
  ['포항 영일대해수욕장', '경북 포항시 북구', 'l', 36.0561, 129.3782],
  ['포항 호미곶 해맞이광장', '경북 포항시 남구', 'l', 36.0770, 129.5681],
  ['울릉도 도동항', '경북 울릉군', 'l', 37.4832, 130.9094],
  ['독도 동도 전망대', '경북 울릉군 독도', 'l', 37.2406, 131.8673],
  ['울산 태화강 국가정원', '울산 중구', 'p', 35.5478, 129.2952],
  ['부산역 KTX', '부산 동구', 's', 35.1152, 129.0422],
  ['부산 해운대해수욕장,엘시티', '부산 해운대구', 'l', 35.1587, 129.1604],
  ['부산 광안리,광안대교', '부산 수영구', 'l', 35.1532, 129.1186],
  ['부산 서면역', '부산 부산진구', 's', 35.1578, 129.0600],
  ['부산 자갈치시장,남포동', '부산 중구', 'l', 35.0968, 129.0306],
  ['창원시청 광장', '경남 창원시 성산구', 'a', 35.2270, 128.6811],
  ['진주 촉석루,진주성', '경남 진주시', 'l', 35.1904, 128.0804],
  ['통영 동피랑,강구안', '경남 통영시', 'l', 34.8458, 128.4267],
  ['거제 바람의언덕', '경남 거제시', 'p', 34.7453, 128.6634],
  // 제주권
  ['제주국제공항,제주시 연동', '제주 제주시', 'a', 33.5050, 126.4931],
  ['한라산 백록담', '제주 제주,서귀포', 'p', 33.3617, 126.5292],
  ['성산일출봉', '제주 서귀포시 성산', 'l', 33.4581, 126.9425],
  ['서귀포 중문관광단지', '제주 서귀포시', 'l', 33.2463, 126.4122],
  ['제주 협재해수욕장', '제주 제주시 한림', 'p', 33.3943, 126.2397],
  // 방문 지점은 건물 중심에서 벗어난 마당이나 접근로에 둔다. 폐역도 명소로만 표시한다.
  ['경주 구 불국사역사', '경북 경주시', 'l', 35.7765231, 129.2968991],
  ['대구 구 동촌역사', '대구 동구', 'l', 35.890103, 128.6497627],
  ['김천 직지사역', '경북 김천시', 'l', 36.1251509, 128.0399247],
  ['광주 극락강역', '광주 광산구', 'l', 35.176045, 126.8299316],
  ['능주역', '전남 화순군', 'l', 34.9867232, 126.9638694],
  ['창녕 술정리 서 삼층석탑', '경남 창녕군', 'l', 35.5404192, 128.489732],
  ['청양 서정리 구층석탑', '충남 청양군', 'l', 36.4106501, 126.9530505],
  ['김제 금산사 육각 다층석탑', '전북 김제시', 'l', 35.7232187, 127.0534731],
  ['광주 지산동 오층석탑', '광주 동구', 'l', 35.1488512, 126.9330789],
  ['부여 무량사 오층석탑', '충남 부여군', 'l', 36.3168831, 126.6933299],
  ['화순 운주사 원형 다층석탑', '전남 화순군', 'l', 34.924841, 126.8799934],
  ['포항 호미곶 등대', '경북 포항시', 'l', 36.0772495, 129.569173],
  ['함평 구 학다리역 급수탑', '전남 함평군', 'l', 35.0146265, 126.5359208],
  ['영양 산해리 오층모전석탑', '경북 영양군', 'l', 36.5848004, 129.0694967],
  ['의성 구 탑리역', '경북 의성군', 'l', 36.2597323, 128.6826496],
];

async function fetchTerrariumGrid(zoom, xMin, xMax, yMin, yMax) {
  const map = new Map();
  const jobs = [];
  for (let x = xMin; x <= xMax; x++) {
    for (let y = yMin; y <= yMax; y++) {
      jobs.push((async () => {
        const url = `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${zoom}/${x}/${y}.png`;
        const res = await fetch(url);
        if (!res.ok) return;
        const buf = Buffer.from(await res.arrayBuffer());
        const png = PNG.sync.read(buf);
        map.set(`${x}_${y}`, png.data);
      })());
    }
  }
  await Promise.all(jobs);
  return map;
}

function sampleTerrarium(tileMap, zoom, lat, lon) {
  const fx = lon2tileF(lon, zoom), fy = lat2tileF(lat, zoom);
  const tx = Math.floor(fx), ty = Math.floor(fy);
  const data = tileMap.get(`${tx}_${ty}`);
  if (!data) return null;
  const px = Math.min(255, Math.max(0, (fx - tx) * 256 - 0.5));
  const py = Math.min(255, Math.max(0, (fy - ty) * 256 - 0.5));
  const x0 = Math.floor(px), y0 = Math.floor(py), x1 = Math.min(255, x0 + 1), y1 = Math.min(255, y0 + 1);
  const u = px - x0, v = py - y0;
  const hAt = (ix, iy) => {
    const k = (iy * 256 + ix) * 4;
    return (data[k] * 256 + data[k + 1] + data[k + 2] / 256) - 32768;
  };
  const h00 = hAt(x0, y0), h10 = hAt(x1, y0), h01 = hAt(x0, y1), h11 = hAt(x1, y1);
  return (h00 * (1 - u) + h10 * u) * (1 - v) + (h01 * (1 - u) + h11 * u) * v;
}

async function main() {
  console.log(`[korea-build] Sampling ${NX}x${NZ} (${(NX * NZ).toLocaleString()} pts) nationwide overview...`);
  const [nwLat, nwLon] = toLL(X0, Z0);
  const [seLat, seLon] = toLL(X1, Z1);

  // 1) 전역 z8 Terrarium + 울릉도,독도,주요 산봉우리 정밀 보강용 z11 Terrarium
  const z8 = await fetchTerrariumGrid(
    8,
    Math.floor(lon2tileF(nwLon, 8)),
    Math.floor(lon2tileF(seLon, 8)),
    Math.floor(lat2tileF(nwLat, 8)),
    Math.floor(lat2tileF(seLat, 8)),
  );
  console.log(`[korea-build] Loaded ${z8.size} z8 Terrarium tiles`);

  const z11Spots = [
    [37.49, 130.88], // 울릉도
    [37.2426, 131.8645], // 독도
    [33.3617, 126.5292], // 한라산
    [38.1195, 128.4655], // 설악산
    [35.3370, 127.7306], // 지리산
  ];
  const z11 = new Map();
  for (const [la, lo] of z11Spots) {
    const tx0 = Math.floor(lon2tileF(lo, 11)), ty0 = Math.floor(lat2tileF(la, 11));
    const sub = await fetchTerrariumGrid(11, tx0 - 1, tx0 + 1, ty0 - 1, ty0 + 1);
    for (const [k, v] of sub) z11.set(k, v);
  }
  console.log(`[korea-build] Loaded ${z11.size} z11 island/peak Terrarium tiles`);

  // 2) OpenFreeMap z7 수계(해양,대하천) + z8 전국 고속도로/국도 간선망 추출
  const tj = await (await fetch('https://tiles.openfreemap.org/planet')).json();
  const tpl = tj.tiles[0];

  // 해양/대하천 비트마스크 래스터화 (NX × NZ)
  const waterMask = new Uint8Array(NX * NZ);
  const z7x0 = Math.floor(lon2tileF(nwLon, 7)), z7x1 = Math.floor(lon2tileF(seLon, 7));
  const z7y0 = Math.floor(lat2tileF(nwLat, 7)), z7y1 = Math.floor(lat2tileF(seLat, 7));

  const pip = (x, z, ring) => {
    let c = false;
    for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) {
      const xi = ring[i], zi = ring[i + 1], xj = ring[j], zj = ring[j + 1];
      if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / ((zj - zi) || 1e-9) + xi) c = !c;
    }
    return c;
  };
  const polySignedArea = ring => {
    let a = 0;
    for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) a += ring[j] * ring[i + 1] - ring[i] * ring[j + 1];
    return a * 0.5;
  };

  for (let tx = z7x0; tx <= z7x1; tx++) {
    for (let ty = z7y0; ty <= z7y1; ty++) {
      const res = await fetch(tpl.replace('{z}', 7).replace('{x}', tx).replace('{y}', ty));
      if (!res.ok) continue;
      const rd = decodeMVT(await res.arrayBuffer());
      for (const f of rd('water')) {
        if (f.type !== 3) continue;
        // MVT polygon: positive signed area in tile screen coords = outer ring, negative = island hole!
        const outers = [], holes = [];
        for (const r of f.rings) {
          let sa = 0;
          for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) sa += r[j] * r[i + 1] - r[i] * r[j + 1];
          const wRing = [];
          let bx0 = Infinity, bz0 = Infinity, bx1 = -Infinity, bz1 = -Infinity;
          for (let i = 0; i < r.length; i += 2) {
            const lon = tile2lon(tx + r[i] / f.extent, 7);
            const lat = tile2lat(ty + r[i + 1] / f.extent, 7);
            const [wx, wz] = toXZ(lat, lon);
            wRing.push(wx, wz);
            if (wx < bx0) bx0 = wx; if (wx > bx1) bx1 = wx;
            if (wz < bz0) bz0 = wz; if (wz > bz1) bz1 = wz;
          }
          if (sa >= 0) outers.push({ wRing, bx0, bz0, bx1, bz1 });
          else holes.push({ wRing, bx0, bz0, bx1, bz1 });
        }
        for (const o of outers) {
          const i0 = Math.max(0, Math.ceil((o.bx0 - X0) / CELL));
          const i1 = Math.min(NX - 1, Math.floor((o.bx1 - X0) / CELL));
          const j0 = Math.max(0, Math.ceil((o.bz0 - Z0) / CELL));
          const j1 = Math.min(NZ - 1, Math.floor((o.bz1 - Z0) / CELL));
          for (let j = j0; j <= j1; j++) {
            const wz = Z0 + j * CELL;
            for (let i = i0; i <= i1; i++) {
              const wx = X0 + i * CELL;
              if (!pip(wx, wz, o.wRing)) continue;
              let inHole = false;
              for (const h of holes) {
                if (wx >= h.bx0 && wx <= h.bx1 && wz >= h.bz0 && wz <= h.bz1 && pip(wx, wz, h.wRing)) { inHole = true; break; }
              }
              if (!inHole) waterMask[j * NX + i] = 1;
            }
          }
        }
      }
    }
  }

  const isOverseasSE = (lat, lon) => (lat < 34.82 && lon > 129.08) || (lat < 36.95 && lon > 129.95);

  // 전국 고속도로,주요 국도 벡터 추출 (z7 일반화 간선망: motorway, trunk, 주요 primary)
  const roads = [];
  for (let tx = z7x0; tx <= z7x1; tx++) {
    for (let ty = z7y0; ty <= z7y1; ty++) {
      const res = await fetch(tpl.replace('{z}', 7).replace('{x}', tx).replace('{y}', ty));
      if (!res.ok) continue;
      const rd = decodeMVT(await res.arrayBuffer());
      for (const f of rd('transportation')) {
        if (f.type !== 2 || f.props.ramp) continue;
        const cls = f.props.class;
        if (cls !== 'motorway' && cls !== 'trunk' && cls !== 'primary') continue;
        const c = cls === 'motorway' ? 0 : cls === 'trunk' ? 1 : 2;
        const w = c === 0 ? 22 : c === 1 ? 18 : 14;
        const minStep = c === 0 ? 1500 : 2400;
        for (const r of f.rings) {
          if (r.length < 4) continue;
          const pts = [];
          let lx = -1e9, lz = -1e9, totL = 0;
          for (let i = 0; i < r.length; i += 2) {
            if (r[i] < -64 || r[i] > f.extent + 64 || r[i + 1] < -64 || r[i + 1] > f.extent + 64) continue;
            const lon = tile2lon(tx + r[i] / f.extent, 7);
            const lat = tile2lat(ty + r[i + 1] / f.extent, 7);
            if (lat < 33.02 || lat > 38.68 || lon < 124.48 || lon > 131.97 || isOverseasSE(lat, lon)) continue;
            const [wx, wz] = toXZ(lat, lon);
            const rx = Math.round(wx), rz = Math.round(wz), isEnd = i + 2 >= r.length;
            const d = pts.length ? Math.hypot(rx - lx, rz - lz) : 0;
            if (!pts.length || isEnd || d >= minStep) {
              if (pts.length && rx === lx && rz === lz) continue;
              totL += d; pts.push(rx, rz); lx = rx; lz = rz;
            }
          }
          if (pts.length >= 4 && (c === 0 || totL >= (c === 1 ? 2500 : 6000))) roads.push([c, w, ...pts]);
        }
      }
    }
  }
  console.log(`[korea-build] Extracted ${roads.length} nationwide expressway/trunk polylines`);

  // 도시 반경 인덱스 (도시 피복 반영용)
  const cityXZ = REGIONS.map(r => {
    const [x, z] = toXZ(r[2], r[3]);
    return [x, z, r[4] * 1000 * 0.65];
  });

  const heights = new Float32Array(NX * NZ);
  const cover = new Uint8Array(NX * NZ);

  for (let j = 0; j < NZ; j++) {
    const wz = Z0 + j * CELL;
    for (let i = 0; i < NX; i++) {
      const wx = X0 + i * CELL;
      const [lat, lon] = toLL(wx, wz);
      const idx = j * NX + i;
      if (isOverseasSE(lat, lon)) { heights[idx] = 0; cover[idx] = 3; continue; }
      let h = sampleTerrarium(z11, 11, lat, lon);
      if (h === null) h = sampleTerrarium(z8, 8, lat, lon) ?? 0;
      const isWater = waterMask[idx] === 1 && h < 8;
      if (isWater || h <= 0.15) {
        heights[idx] = 0;
        cover[idx] = 3;
      } else {
        heights[idx] = Math.max(0.5, Math.round(h * 10) / 10);
      }
    }
  }

  // 독도 핀포인트 보정 (2km 격자 사이에 걸칠 경우 가장 가까운 격자점에 동도,서도 해발 반영)
  {
    const [dx, dz] = toXZ(37.2426, 131.8645);
    const di = Math.round((dx - X0) / CELL), dj = Math.round((dz - Z0) / CELL);
    if (di >= 0 && di < NX && dj >= 0 && dj < NZ) {
      const q = dj * NX + di;
      heights[q] = Math.max(heights[q], 98);
      cover[q] = 6;
    }
  }

  for (let j = 0; j < NZ; j++) {
    const wz = Z0 + j * CELL;
    for (let i = 0; i < NX; i++) {
      const idx = j * NX + i;
      if (cover[idx] === 3 || cover[idx] === 6) continue;
      const wx = X0 + i * CELL, h = heights[idx];
      const hx = heights[j * NX + Math.min(NX - 1, i + 1)] - heights[j * NX + Math.max(0, i - 1)];
      const hz = heights[Math.min(NZ - 1, j + 1) * NX + i] - heights[Math.max(0, j - 1) * NX + i];
      const slope = Math.hypot(hx, hz) / (2 * CELL);
      let inCity = false;
      if (h < 125 && slope < 0.045) {
        for (const [cx, cz, cr] of cityXZ) {
          if (Math.abs(wx - cx) < cr && Math.abs(wz - cz) < cr && Math.hypot(wx - cx, wz - cz) <= cr) {
            inCity = true; break;
          }
        }
      }
      cover[idx] = (h >= 145 || slope >= 0.055) ? 1 : inCity ? 0 : 2;
    }
  }

  const ovBuf = encodeTerrainOverview({ cell: CELL, x0: X0, z0: Z0, nx: NX, nz: NZ, heights, cover });
  const outDir = path.resolve('public/data');
  fs.mkdirSync(outDir, { recursive: true });
  const ovPath = path.join(outDir, 'korea-overview.bin');
  fs.writeFileSync(ovPath, Buffer.from(ovBuf));

  const atlas = {
    version: 1,
    bounds: { latMin: 33.02, latMax: 38.68, lonMin: 124.48, lonMax: 131.97, x0: X0, x1: X1, z0: Z0, z1: Z1 },
    regions: REGIONS,
    places: PLACES,
    roads,
  };
  const atlasPath = path.join(outDir, 'korea-atlas.json');
  fs.writeFileSync(atlasPath, JSON.stringify(atlas));

  let maxH = 0;
  for (let i = 0; i < heights.length; i++) if (heights[i] > maxH) maxH = heights[i];
  console.log(`[korea-build] Wrote ${ovPath} (${(ovBuf.byteLength / 1024).toFixed(1)} KB, maxH=${maxH.toFixed(1)}m)`);
  console.log(`[korea-build] Wrote ${atlasPath} (${(fs.statSync(atlasPath).size / 1024).toFixed(1)} KB, ${REGIONS.length} regions, ${PLACES.length} places, ${roads.length} roads)`);
}

main().catch(err => { console.error(err); process.exit(1); });
