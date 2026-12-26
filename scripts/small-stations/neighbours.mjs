// 역명판에 적을 앞뒤 역. 열차들이 이어서 서는 역 가운데, 사이에 다른 정차역이 끼지 않는 가장 가까운 것들.
//   A와 C 사이에 B를 거쳐 가는 열차가 있으면 C는 A의 이웃이 아니다: KTX가 건너뛰는 역을 이웃으로 적지 않는다.
/** trains: [종류, 번호, 요일, 지연, [[역, 도착, 출발], ...]]. 역 번호마다 이웃 번호 목록(번호 순) */
export function neighbours(trains, count) {
  const next = Array.from({ length: count }, () => new Set()), skip = Array.from({ length: count }, () => new Set());
  for (const t of trains) {
    const s = t[4].map(q => q[0]);
    for (let i = 0; i + 1 < s.length; i++) { next[s[i]].add(s[i + 1]); next[s[i + 1]].add(s[i]); }
    for (let i = 0; i < s.length; i++) for (let j = i + 2; j < s.length; j++) { skip[s[i]].add(s[j]); skip[s[j]].add(s[i]); }
  }
  return next.map((n, i) => { const near = [...n].filter(k => !skip[i].has(k) && k !== i); return (near.length ? near : [...n]).sort((a, b) => a - b); });
}
