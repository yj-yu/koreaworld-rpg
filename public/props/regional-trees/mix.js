// What stands along a provincial road that no survey covers: the share of [ginkgo, other broadleaf, conifer] by province.
// The species of one road is still a draw from these shares, so it is an estimate; the shares themselves are counted where they can be.
//
// COUNTED: trees of the per-tree files kept in data/regional-street-trees (Korea Forest Service 2025-08-26; Daegu from the city's own
// file, 2022-12-09), by the province written in each row. tests/regional-street-tree-mix.mjs holds them against the kept squares.
// ASSUMED: provinces with no file, or with fewer than a thousand trees in it, and four towns known for one tree. General knowledge, not data.
const COUNTED = {
  경기: [.23, .72, .05], 인천: [.48, .46, .06], 강원: [.36, .53, .11], 세종: [.07, .88, .05], 충남: [.27, .68, .05], 충북: [.26, .66, .08],
  광주: [.46, .45, .09], 전남: [.15, .7, .15], 대구: [.22, .76, .02], 경북: [.3, .67, .03], 경남: [.25, .64, .11], 제주: [0, .87, .13],
};
const ASSUMED = { 부산: [.3, .6, .1], 대전: [.35, .65, 0], 울산: [.45, .5, .05], 전북: [.45, .55, 0] };
const TOWNS = { 담양군: [.1, .3, .6], 전주시: [.65, .35, 0], 경주시: [.2, .8, 0], 창원시: [.2, .75, .05] };
const ELSEWHERE = [.42, .58, 0];

export const counted = Object.keys(COUNTED);
// region: { sido, sigungu } of korea-atlas.json, or null
export const mixOf = region => region && (TOWNS[region.sigungu] || COUNTED[region.sido] || ASSUMED[region.sido]) || ELSEWHERE;
