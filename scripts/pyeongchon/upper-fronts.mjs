// Pyeongchon-daero, north to south on each side. The edge is also the
// entrance across the setback from the carriageway. See data/pyeongchon.
import { wall, rgb } from '../snu-station/upper-fronts.mjs';

function elevation(shopEdge, width, height, floors, kind, finish, frame, cap) {
  const { parts, band, ends, piece } = wall(width);
  const pale = rgb(finish), dark = rgb(frame), accent = rgb(cap);
  const roof = height - .9, step = roof / floors;
  band(4.22, 4.39, kind === 'blade' ? accent : dark, .26, -.01);
  band(roof - .2, roof + .04, kind === 'ribbon' || kind === 'grid' ? accent : pale, .2, -.01);
  if (kind === 'slats') {
    for (let i = 0; i < 25; i++)
      piece((i + .5) * width / 25, .16, 4.4, step * 2 - .55, rgb(i % 2 ? '965537' : 'af7544'), .19, -.01);
    band(4.39, 4.48, accent, .21);
  } else if (kind === 'blade') {
    ends(.54, 4.4, roof - .2, accent, .28);
    piece(1.28, .8, 4.4, roof - .2, accent, .2, -.01);
  } else if (kind === 'piers') {
    const n = Math.ceil(width / 7);
    for (let i = 0; i <= n; i++)
      piece(.3 + (width - .6) * i / n, .58, 4.39, roof - .2, pale, .25, -.01);
  } else if (kind === 'corner') {
    const w = width * .22;
    piece(w / 2, w, 4.4, roof - .2, accent, .09);
    for (let i = 0; i <= 5; i++) piece(.08 + (w - .16) * i / 5, .12, 4.4, roof - .2, dark, .2, -.01);
  } else if (kind === 'crown') {
    for (let i = -8; i <= 8; i++) {
      const top = roof - .3 - (i / 8) ** 2 * 2.1;
      piece(width / 2 + i * .64, .64, top - .42, top, pale, .25, -.01);
    }
  } else ends(.22, 4.39, roof - .2, pale, .16);
  for (let k = 2; k < floors; k++) {
    const y = step * k;
    band(y - .22, y + .17, kind === 'ribbon' ? dark : pale, .11, -.01);
    band(y - .25, y - .18, dark, .13);
  }
  return { shopEdge, [shopEdge]: parts };
}

export const pyeongchonFronts = {
  1000: elevation(3, 21.50, 25.2, 7, 'piers', 'c8c7c1', '617387', 'ec6494'), // 약국과 아이스크림
  1001: elevation(3, 14.50, 25.2, 7, 'grid', 'dbd3ca', '655f59', 'c12027'), // 롯데리아
  1002: elevation(3, 14.00, 25.2, 6, 'grid', 'd7b8b2', '664e4f', 'edc9bd'), // 북앤카피
  1003: elevation(0, 13.50, 16, 4, 'slats', '59433a', '2b2722', 'f9bd22'), // 맥도날드
  1004: elevation(5, 14.64, 25.2, 7, 'blade', 'e5e1dc', '993431', 'cf1825'), // 아트박스와 KFC
  1005: elevation(3, 13.50, 14.0, 4, 'ribbon', '8c9296', '344e57', 'c92e3d'), // 홈플러스
  1006: elevation(3, 16.00, 25.2, 7, 'grid', 'e2dfd8', '546875', '3476b2'), // 이디야
  1007: elevation(3, 18.00, 25.2, 7, 'piers', '797b79', '30373c', 'f17e20'), // 고피자
  1008: elevation(3, 17.50, 24.4, 7, 'ribbon', '989e95', '274b43', '235649'), // 서점
  1009: elevation(3, 14.00, 25.2, 7, 'grid', 'aca8a0', '455d74', 'f09327'), // 한솥
  1010: elevation(3, 15.00, 25.2, 7, 'ribbon', '838e89', '18504c', '137878'), // 러셀
  1011: elevation(3, 13.50, 25.2, 7, 'grid', 'd8ceb6', '424d46', '176642'), // 스타벅스
  1012: elevation(3, 14.50, 25.2, 7, 'ribbon', '777571', '344c40', 'e86692'), // 청솔
  1013: elevation(3, 14.50, 25.2, 7, 'piers', 'b8b7b2', '37485c', '246ac4'), // 종로문고
  1014: elevation(3, 14.00, 25.2, 7, 'grid', 'e2dcca', '354d46', '148149'), // 써브웨이
  1015: elevation(3, 13.00, 25.2, 7, 'ribbon', '676665', '282832', 'a73461'), // 알파문구
  1016: elevation(3, 13.00, 24.4, 7, 'ribbon', 'e3dbca', '264c4a', '1a544b'), // 뚜레쥬르
  1017: elevation(3, 28.50, 25.2, 7, 'piers', 'c9c2b7', '4c4444', 'e9c02f'), // 신전떡볶이
  1018: elevation(0, 22.00, 25.2, 7, 'blade', 'ccaf93', '794036', 'a24535'), // 이마트24
  1019: elevation(3, 28.50, 19.6, 6, 'ribbon', 'bcbab6', '41525c', '355a76'), // 장어집
  1020: elevation(3, 8.50, 8.4, 2, 'grid', 'bcb8ab', '485456', 'c83931'), // 주유소
  1021: elevation(1, 23.50, 25.2, 7, 'piers', 'cdb794', '4c5b44', '7d932e'), // 스마일약국
  1022: elevation(2, 29.50, 25.2, 7, 'crown', 'ddd4c3', '475662', '306aa9'), // 본죽
  1023: elevation(2, 44.50, 25.2, 7, 'ribbon', 'd8d6cb', '2a6365', '338483'), // 던킨
  1024: elevation(2, 29.56, 29.6, 8, 'piers', 'bfbfba', '667980', '6d899b'), // 셀렉토커피
  1025: elevation(1, 18.50, 25.2, 7, 'grid', 'e8e6e2', '485860', 'a82033'), // 공차
  1026: elevation(1, 15.50, 25.2, 7, 'blade', 'd6c7ab', '535153', 'c33b69'), // 정관장
  1027: elevation(2, 15.50, 25.2, 7, 'grid', 'bbbab7', '44494b', '335779'), // 동물병원
  1028: elevation(1, 14.50, 25.2, 7, 'piers', 'dbdad1', '45576a', '42638f'), // 수학교습관
  1029: elevation(1, 14.00, 25.2, 7, 'ribbon', 'd4d1c8', '204562', '1c528e'), // 프린트
  1030: elevation(1, 14.00, 20.4, 6, 'grid', 'cabda7', '514942', 'a18569'), // 요가
  1031: elevation(1, 14.50, 25.2, 7, 'ribbon', 'b6b4a6', '204d47', 'fbd125'), // 메가커피
  1032: elevation(1, 27.50, 24.4, 7, 'corner', 'e5e1d5', '306561', '287577'), // 유리 모서리
  1033: elevation(2, 28.00, 25.2, 7, 'piers', 'd59b74', '326d6f', 'd78152'), // 다비치와 버거킹
  1034: elevation(2, 14.45, 25.2, 7, 'grid', 'd4bea6', '74574b', 'f8d83e'), // 투썸
};
