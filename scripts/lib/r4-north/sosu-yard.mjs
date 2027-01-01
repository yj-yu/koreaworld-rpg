// Sosuseowon academy, Yeongju: every hall but the lecture hall (scripts/gen-sosuseowon-seokguram-landmarks.mjs), the stream pavilions and
// the walls. Names and order: guide map of the academy (www.yeongju.go.kr/open_content/sosuseowon, KOGL type 1) and the barrier-free
// leaflet of the city; looks: its photo gallery (Gyeongnyeomjeong, Chwihandae, Gwangpungjeong, snow views), KOGL type 1. For reference only.
// Plans: map outlines. ESTIMATED: heights, bays, wall lines, and the places of Chwihandae and Gwangpungjeong, read off the leaflet map (2 to 5 m).
// Metres of the place: x east, z south of 36.9258 N, 128.5803 E.
import { createLeveled } from '../leveled-kit.mjs';
import { site, houses, box, solids as made, RED, WHITE } from '../yeongju-houses.mjs';

export const S = site('so', 0, 85);
export const HALL = {
  sample: [-3.3, 57.4, 10.5, 59.6, 9, 69, -4.8, 66.8], gojiksaA: [-37.3, 60, -29.8, 60.5, -30.8, 73, -38.3, 72.5], gojiksaB: [-21.3, 60.1, -23.8, 71.3, -31.2, 69.7, -28.8, 58.5],
  shrine: [-43, 105.2, -51.5, 105.4, -51.6, 97.4, -43.1, 97.2], jeonsa: [-41.6, 85.3, -34.6, 85.9, -35, 89.9, -42, 89.3], books: [-29.8, 95, -30, 98.5, -36, 98.2, -35.8, 94.7], portraits: [-18.3, 82, -19.2, 90, -29.7, 88.8, -28.8, 80.8],
  jikbang: [-8, 96.6, -8.5, 102.1, -27.3, 100.4, -26.8, 94.9], hakgu: [3.5, 90.3, 3.2, 94.3, -5.8, 93.3, -5.5, 89.3], jirak: [9.3, 93.9, 8.2, 102.8, 3.2, 102.1, 4.3, 93.2], gate: [-21.6, 128.3, -16.1, 128.9, -16.6, 133.9, -22.1, 133.3],
  gyeongnyeom: [-3, 136.9, -5.8, 143.8, -11, 141.7, -8.1, 134.8],
};
export const CHWIHANDAE = { x: 8, z: 195.8, ux: .69, uz: -.72, a: 4.6, b: 3.4 }, GWANGPUNG = { x: 115.6, z: 41.5, ux: 1, uz: 0, a: 2.9, b: 2.9 };
/** The education hall of 953 m2 has two wings. */
export const SCHOOL = [[-23.7, 8.5, 17.9, 14.8, 15.7, 30.5, -25.9, 24.2], [-25.9, 24.2, -9.7, 26.5, -12.3, 44.1, -28.3, 41.7]];
export const LECTURE = { x: -18.7, z: 113.2 };
export const EDGE = [[-37, 6], [34, 12], [25, 60], [14, 62], [11, 108], [1, 108], [-1, 146], [-14, 148], [-24, 137], [-53, 128], [-54, 93], [-51, 82], [-45, 50]];

export function build() {
  const L = createLeveled({ flat: 'all', seed: 9, matte: { rough: .85, metal: 0 } }), H = houses(L, S);
  H.house(SCHOOL[0], 'tile', [0, 1], { colours: WHITE, h: 3.3, over: 1.5, hip: true, rise: 4.2, front: 'pdwdwdwp', back: 'pwpwpwpw' }); H.house(SCHOOL[1], 'tile', [1, 0], { colours: WHITE, h: 3.3, over: 1.4, hip: true, rise: 4 });
  H.house(HALL.sample, 'tile', [0, 1], { colours: WHITE, hip: true, h: 2.9, fine: 1 }); H.house(HALL.gojiksaA, 'tile', [1, 0], { colours: WHITE }); H.house(HALL.gojiksaB, 'tile', [-1, 0], { colours: WHITE });
  // shrine and portrait hall: red posts
  H.house(HALL.shrine, 'tile', [0, 1], { colours: RED, hip: false, h: 2.9, front: 'gggg', fine: 1 }); H.house(HALL.portraits, 'tile', [0, 1], { colours: RED, h: 2.8, front: 'gggg', hip: true });
  H.house(HALL.jeonsa, 'tile', [0, 1], { colours: WHITE }); H.house(HALL.books, 'tile', [0, 1], { colours: WHITE });
  // Jikbangjae and Ilsinjae share one long house with an open floor in the middle
  H.house(HALL.jikbang, 'tile', [0, 1], { front: 'pdodwdop', back: 'pwpppwpp', hip: true, h: 2.7, floor: .8, fine: 1, colours: WHITE });
  H.house(HALL.hakgu, 'tile', [0, 1], { front: 'dod', colours: WHITE }); H.house(HALL.jirak, 'tile', [1, 0], { front: 'pdod', colours: WHITE });
  H.house(HALL.gate, 'tile', [0, 1], { front: 'pop', back: 'pop', colours: WHITE, hip: false, h: 2.6, floor: .15 });
  H.pavilion(box(HALL.gyeongnyeom), [1, 0], { bays: [3, 1], floor: .7, over: 1, wood: 0x7a5238 });
  H.pavilion(CHWIHANDAE, [-1, -1], { bays: [3, 2], floor: .6, over: 1, wood: 0x8b8374 });
  H.pavilion(GWANGPUNG, [-1, 0], { bays: [1, 1], floor: .8, over: .95, wood: 0x7c2f2a, cols: 0x7c2f2a, rise: 1.9, split: 1, under: 0x3f6f5e });
  // walls of the four yards, open at the gates
  H.wall([[-20, 137], [-25, 129], [-50, 126], [-52, 94], [-49, 82.5], [-44, 50], [-36, 6.5], [33, 12.6], [28.4, 36]]); H.wall([[26.8, 46], [23.6, 59.4], [13.1, 58.1], [7.6, 88]]); H.wall([[6.6, 105], [0, 104.5], [-4.6, 129], [-14, 130]]);
  H.wall([[-43.6, 49.8], [-19.5, 53.4]]); H.wall([[-15.5, 54], [13.1, 58.1]]); H.wall([[-49, 82.5], [-20.2, 78.6]]); H.wall([[-16, 79.6], [-3, 82.5]]); H.wall([[-52, 109], [-41, 109.5], [-40.5, 93]]);
  return L;
}
export const solids = () => made(build());
