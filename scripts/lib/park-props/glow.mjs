// 거리 소품 셰이더(public/data/rooftop-props-meta.json frag)는 꼭짓점 색과 높이로 밤에 빛날 자리를 고른다. 같은 셈으로 뜻밖의 빛을 찾는다.
const st = (e, x) => (x >= e ? 1 : 0);
export const loadGlowRule = () => (r, g, b, y) => {
  const mn = Math.min(r, g, b);
  return !!(st(.6, r - Math.max(g, b)) || st(.5, g - Math.max(r, b)) || st(.9, Math.min(r, g)) * st(b, .7)
    || st(.74, y) * st(y, 1.8) * st(.78, g) * st(.6, b) * st(r, .48)
    || st(.8, y) * st(y, 2.2) * st(.75, r) * st(.38, g) * st(b, .025) || st(.7, y) * st(y, 1.6) * st(.75, r) * st(.06, g) * st(g, .22) * st(b, .02)
    || st(.45, y) * st(y, .95) * st(.88, mn) || st(1.64, y) * st(y, 2.02) * (st(.3, g) * st(.08, b) * st(r, .05) + st(.85, mn))
    || st(2.2, y) * st(y, 5.25) * st(.86, r) * st(.68, g) * st(.26, b) * st(b, .48)
    || st(1.55, y) * st(y, 5.65) * (st(.48, b) * st(.48, g) * st(r, .15) + st(.7, r) * st(.22, b) * st(g, .25) + st(.88, r) * st(.44, g) * st(g, .65) * st(.1, b) * st(b, .24) + st(.94, b) * st(.8, r))
    || st(.45, y) * st(y, 2.55) * st(.86, r) * st(.74, g) * st(g, .86) * st(.52, b) * st(b, .68)
    || st(1.98, y) * st(y, 2.18) * st(.5, r) * st(r, .56) * st(.6, g) * st(g, .66) * st(.58, b) * st(b, .64));
};
