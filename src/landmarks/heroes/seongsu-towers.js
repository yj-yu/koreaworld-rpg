// [A23] 성수 아크로서울포레스트 · 갤러리아포레 (성동구 성수동1가 · 49F/199m 아크로 쌍둥이 주거타워 + 33F/152m 디타워 + 아트센터 + 45F/170m 갤러리아포레 쌍둥이 타워 · 4버킷 공유)
import { SEONGSU_TOWERS_SPEC, localFrame } from '../index.js';

export function buildSeongsuTowers(A) {
  const o = SEONGSU_TOWERS_SPEC, SK = o.skirt;
  const { V, box, boxes } = localFrame(A, o.ry);

  // 1) 화강석 포디움 기단 (갤러리아포레 · 아크로 주거 · 디타워 · 중앙 광장)
  boxes(o.podiums);

  // 2) 아크로서울포레스트 쌍둥이 주거타워 A·B동 (49층 199m · 챔퍼 십자 유리 커튼월 + 브론즈·티타늄 수직 핀 + 29F 스카이라운지 루버 + 야간 크라운 조명)
  for (const [cx, cz] of o.acroRes) {
    for (const [y0, y1, w, d, cw, cd, col] of o.acroTiers) {
      const h = y1 - y0;
      box('glass', cx, y0, cz, w, h, d, col, 3.0, 3.6);
      box('glass', cx, y0, cz, cw, h, cd, col + 0x0a0c0e, 3.0, 3.6);
      // 수직 메탈 챔퍼 모서리 핀
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        box('metal', cx + sx * (w * 0.5 - 0.3), y0, cz + sz * (d * 0.5 - 0.3), 1.05, h, 1.05, 0x76808a);
      }
      box('metal', cx, y1 - 0.5, cz, w + 0.9, 0.65, d + 0.9, 0x9aa4ae);
      if (y1 >= 152) box('glow', cx, y1 + 0.08, cz, w + 0.5, 0.38, d + 0.5, 0xffe2a4);
    }
    // 29F 스카이라운지 수평 루버 밴드 + 12m 간격 슬래브 코핑
    for (let y = 26; y < 150; y += 16) box('metal', cx, y, cz, 28.6, 0.48, 24.6, 0x626b75);
    box('metal', cx, 112, cz, 29.0, 4.2, 25.0, 0x4b535c);
    box('glow', cx, 116.3, cz, 28.8, 0.45, 24.8, 0xffd890);
    // 최상부 유리·메탈 아키텍처 크라운(199m) + 적색 항공 장애등
    box('metal', cx, 191, cz, 20.4, 6.8, 17.6, 0x8f9aa4);
    box('glow', cx, 193.5, cz, 20.9, 2.2, 18.1, 0xffe8b4);
    box('metal', cx, 197.8, cz, 21.4, 0.9, 18.6, 0xb8c2cc);
    A.box('glow', ...V(cx, 198.7, cz), 1.0, 1.0, 1.0, 0, 0xff3b30);
  }

  // 3) 아크로서울포레스트 디타워 (33층 152m · 오피스 커튼월 + 실버 알루미늄 수직 핀 + 한색 크라운 LED)
  {
    const [cx, cz] = o.dtower;
    for (const [y0, y1, w, d, col] of [[11, 118, 41, 37, 0x82acc8], [118, 144, 37, 33, 0x94bcd6]]) {
      const h = y1 - y0;
      box('glass', cx, y0, cz, w, h, d, col, 2.8, 4.0);
      for (let i = -3; i <= 3; i++) {
        box('metal', cx + i * (w * 0.145), y0, cz + d * 0.5 + 0.15, 0.55, h, 0.75, 0xc8d2dc);
        box('metal', cx + i * (w * 0.145), y0, cz - d * 0.5 - 0.15, 0.55, h, 0.75, 0xc8d2dc);
      }
      box('metal', cx, y1 - 0.55, cz, w + 0.8, 0.7, d + 0.8, 0xd4dde6);
    }
    for (let y = 32; y < 116; y += 20) box('metal', cx, y, cz, 41.6, 0.55, 37.6, 0xb6c2ce);
    box('metal', cx, 144, cz, 35, 7.6, 31, 0x9aa8b6);
    box('glow', cx, 144.2, cz, 37.6, 0.55, 33.6, 0xc4ecff);
    box('glow', cx, 150.6, cz, 35.6, 0.65, 31.6, 0xe8f7ff);
    A.box('glow', ...V(cx, 151.7, cz), 0.9, 0.9, 0.9, 0, 0xff3b30);
  }

  // 4) 아크로 아트센터 · 디뮤지엄 포디움 (OSM #404 방위 ry=-0.709 · 캔틸레버 갤러리 매스)
  {
    const a = o.art, [ax, , az] = V(a.lx, 0, a.lz);
    const af = localFrame(A, a.ry);
    const ab = (b, lx, y, lz, w, h, d, hex, bw = 0, fh = 0) => {
      const [px, pz] = af.P(lx, lz);
      A.box(b, ax + px, y, az + pz, w, h, d, a.ry, hex, bw, fh);
    };
    ab('stone', 0, SK, 0, 35, 1.4 - SK, 19, 0xcdc6ba);
    ab('glass', 0, 1.4, 0, 32, 6.2, 16, 0x8cb0c8, 3.0, 3.2);
    ab('metal', 0, 7.6, 0, 36.4, 9.8, 19.6, 0x4c535c);
    ab('glass', 0, 10.4, 9.9, 26, 4.4, 0.3, 0xa0c2d8, 3.2, 3.0);
    ab('metal', 0, 17.4, 0, 37, 0.65, 20.2, 0x6c7580);
    ab('glow', 0, 7.45, 0, 35.8, 0.25, 19.2, 0xffe0a4);
  }

  // 5) 갤러리아포레 쌍둥이 45F/170m 타워 (OSM #398 · 샴페인 스톤·유리 테라스 핀 + 조형 크라운 + 항공등)
  for (const [cx, cz] of o.galleria) {
    for (const [y0, y1, w, d, col] of o.galTiers) {
      const h = y1 - y0;
      box('glass', cx, y0, cz, w, h, d, col, 3.0, 3.6);
      // 샴페인 스톤 챔퍼 모서리 피어 & 측면 테라스 날개
      for (const sx of [-1, 1]) {
        box('stone', cx + sx * (w * 0.5 + 0.1), y0, cz, 2.2, h, d * 0.42, 0xdfd6c7);
        for (const sz of [-1, 1]) box('stone', cx + sx * (w * 0.5 - 0.5), y0, cz + sz * (d * 0.5 - 0.5), 2.4, h, 2.4, 0xd8cebe);
      }
      box('stone', cx, y1 - 0.55, cz, w + 1.4, 0.75, d + 1.4, 0xe6ded0);
    }
    for (let y = 20; y < 146; y += 14) box('stone', cx, y, cz, 36.8, 0.65, 34.8, 0xe2d9ca);
    // 샴페인 골드 개방형 조형 크라운 (y=162..170m) + 야간 업라이팅
    box('metal', cx, 162, cz, 25.4, 7.2, 23.4, 0xcbbda4);
    box('glow', cx, 161.4, cz, 27.2, 0.55, 25.2, 0xffe2a0);
    box('glow', cx, 168.4, cz, 25.8, 0.7, 23.8, 0xfff0c4);
    A.box('glow', ...V(cx, 169.8, cz), 0.95, 0.95, 0.95, 0, 0xff3b30);
  }
}
