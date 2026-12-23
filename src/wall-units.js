// 벽걸이 실외기 노드 검사용 묶음: 본체는 번들 밖 public/props/wall-units.js(make), 여기서 src 공용부를 넘김. 런타임 번들은 이 파일을 쓰지 않음(src/street-props-bundle.js가 URL로 받음)
import * as THREE from './three-ns.js';
import { createStreetProps, pip, hash, run, isBldg, ring, edge, dress, stub } from './street-props.js';
import { rnd } from './rooftop-props.js';
import { make, UNIT } from '../public/props/wall-units.js';

export { UNIT };
export const { placeSteps: placeUnitsSteps, place: placeUnits, create: createWallUnits } = make({ THREE, createStreetProps, pip, hash, run, isBldg, ring, edge, dress, stub, rnd });
