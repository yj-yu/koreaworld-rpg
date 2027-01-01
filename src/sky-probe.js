import { PMREMGenerator } from './three-ns.js';

// 하늘과 바닥만 담는 반사용 큐브. Three의 기본 최소 크기 256은
// fromScene의 128 요청도 두 배로 만든다. 이 장면만 128에서 8까지
// 다섯 단계를 쓰며, 최고 화질과 일반 이미지 처리의 기본값은 유지한다.
export class SkyProbe extends PMREMGenerator {
  _setSize(size) {
    if (size === 128) this._cubeSize = size;
    else super._setSize(size);
  }
}
