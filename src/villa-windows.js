// 다세대 위층 창 살림 노드 검사용 묶음: 본체는 번들 밖 public/props/villa-windows.js(make), 여기서 src 공용부를 넘김. 런타임 번들은 이 파일을 쓰지 않음(src/street-props-bundle.js가 URL로 받음)
import { createStreetProps, pip, hash, run, ring, edge, mergeParts, warm, isBldg } from './street-props.js';
import { rnd, lin } from './rooftop-props.js';
import { THREE_L } from './roof-life.js';
import { make } from '../public/props/villa-windows.js';

export const { placeSteps: placeVillaWindowsSteps, place: placeVillaWindows, buildGeometries: buildVillaWindowGeometries, create: createVillaWindows } = make({ THREE: THREE_L, createStreetProps, pip, hash, run, ring, edge, mergeParts, warm, isBldg, rnd, lin });
