// 지방 저층 주택 색 강판 박공지붕 층: 판정,배치,지오메트리는 public/props/roof-life.js(make)에 있고(옥상 살림이 같은 집을 비우도록 같은 판정을 씀), 여기는 그 층만 꺼냄
// 번들 밖 모듈: src/street-props-bundle.js가 처음 쓸 때 URL로 받아 make(L).create(o). roof-life.js는 같은 주소라 브라우저가 한 번만 받음
import { make as roofLife } from './roof-life.js';

export function make(L) {
  const r = roofLife(L);
  return { placeSteps: r.placeMetalRoofsSteps, place: r.placeMetalRoofs, buildGeometry: r.buildMetalRoofGeometry, create: r.createMetalRoofs };
}
