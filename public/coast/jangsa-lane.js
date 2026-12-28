// 지도에 등록된 보행교의 바다 쪽 구간과 갑판 둘레는 실제 높이의 전시관이 맡는다.
// 서쪽 공원에서 출발하는 같은 선의 육상 부분은 진행 방향에 상관없이 남긴다.
export function trimGangway(roads, centre, bridgeFlag) {
  const [x,z] = centre, joint = x - 89;
  for (let i = roads.length - 1; i >= 0; i--) {
    const road = roads[i], p = road.pts;
    if (road.c !== 7 || !(road.flags & bridgeFlag)) continue;
    if (!p.every((n,j) => j % 2 ? n > z-32 && n < z+63 : n > x-172 && n < x+43)) continue;
    if (!p.some((n,j) => j % 2 === 0 && n > x-45 && p[j+1] < z+38)) continue;
    const left = [];
    let cuts = 0;
    for (let j = 0; j < p.length; j += 2) {
      const a = p[j], b = p[j+1];
      if (j && (a < joint) !== (p[j-2] < joint)) {
        cuts++;
        left.push(joint, b + (p[j-1]-b) * (joint-a) / (p[j-2]-a));
      }
      if (a < joint) left.push(a,b);
    }
    if (!left.length) roads.splice(i,1);
    else if (cuts === 1) roads[i] = { ...road, pts:left };
  }
}
