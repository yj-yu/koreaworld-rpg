// Words on the wooden shop signs of Jeonju Hanok Village, in the order of the cells in tex/jeonju-atlas.jpg.
// Things that the village is known for, no names of shops.
export const WIDE = ['전주비빔밥', '한복대여', '수제 초코파이', '전통찻집', '콩나물국밥', '한지공예', '떡갈비', '전주부채', '모주와 파전', '한옥스테이', '문어꼬치', '팥빙수 쌍화차', '손칼국수', '치즈구이', '전통공방'];
export const TALL = ['한복대여', '찻집', '비빔밥', '민박', '초코파이', '한지', '국밥', '커피'];
/** Picture place [u0, v0, u1, v1] (v down) of a sign. Wide boards 3 across, 64 px high. Tall boards 8 across, 192 px high. */
export const wide = i => { const c = i % 3, r = Math.floor(i / 3); return [(c + .012) / 3, (512 + r * 64 + 1) / 1024, (c + .988) / 3, (512 + r * 64 + 63) / 1024]; };
export const tall = i => [(i + .03) / 8, 833 / 1024, (i + .97) / 8, 1023 / 1024];
