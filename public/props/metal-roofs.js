// 지방 저층 주택 색 강판 박공지붕 층: 판정,배치,지오메트리는 public/props/roof-life.js(make)에 있고(옥상 살림이 같은 집을 비우도록 같은 판정을 씀), 여기는 그 층만 꺼냄
// 번들 밖 모듈: src/street-props-bundle.js가 처음 쓸 때 URL로 받아 make(L).create(o). roof-life.js는 같은 주소라 브라우저가 한 번만 받음
// 지방 비닐하우스 줄(public/props/greenhouses.js)와 저장 탱크(public/props/tanks.js)도 이 층이 같이 만듦(번들 그대로)
import { make as roofLife } from './roof-life.js';
import { make as greenhouses } from './greenhouses.js';
import { make as tanks } from './tanks.js';

export function make(L) {
  const r = roofLife(L), G = greenhouses(L), K = tanks(L);
  const create = o => {
    const a = r.createMetalRoofs(o), g = G.create(o), k = K.create(o), { update, dispose } = a;
    const busy = Object.getOwnPropertyDescriptor(a, 'busy').get;
    Object.defineProperty(a, 'busy', { get: () => busy.call(a) || g.busy || k.busy });
    a.update = (t, p) => { update(t, p); g.update(t, p); k.update(t, p); };
    a.dispose = () => { dispose(); g.dispose(); k.dispose(); };
    a.greenhouses = g; a.tanks = k;
    return a;
  };
  return { placeSteps: r.placeMetalRoofsSteps, place: r.placeMetalRoofs, buildGeometry: r.buildMetalRoofGeometry, create };
}
