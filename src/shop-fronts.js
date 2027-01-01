// 상가 1층 앞 노드 검사용 묶음: 본체는 번들 밖 public/props/shop-fronts.js(make), 여기서 src 공용부를 넘김. 런타임 번들은 이 파일을 쓰지 않음(src/street-props-bundle.js가 URL로 받음)
import { createStreetProps, pip, hash, run, mergeParts, warm, isBldg, groundIndex } from './street-props.js';
import { facesFromShop } from './projecting-signs.js';
import { placeBoardsSteps } from './sidewalk-boards.js';
import { lin } from './rooftop-props.js';
import { THREE_L } from './roof-life.js';
import { make } from '../public/props/shop-fronts.js';

export const { placeSteps: placeShopFrontsSteps, place: placeShopFronts, buildGeometries: buildShopFrontGeometries, create: createShopFronts } = make({ THREE: THREE_L, createStreetProps, pip, hash, run, mergeParts, warm, isBldg, groundIndex, facesFromShop, placeBoardsSteps, lin });
