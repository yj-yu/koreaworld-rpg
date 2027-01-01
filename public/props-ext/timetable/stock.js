// 시각표의 열차 종류를 화면의 편성으로. 차량 대수와 최고 속도는 추정이고 상표와 도장은 넣지 않는다.
//   차종 번호는 trains.js의 CARS 순서: 0 KTX 동력차, 1 KTX 객차, 2 디젤 기관차, 3 무궁화 객차, 7 ITX 전동차. 음수 ~n은 뒤집은 차.
export const TYPES = ['KTX', '무궁화호', 'ITX-마음', 'ITX-청춘', 'ITX-새마을', '관광열차'];
// 기존선에서 내는 최고 속도 m/s. ITX-마음, ITX-새마을 영업 최고 150 km/h, ITX-청춘 180 km/h에서 곡선과 역 간격을 감안해 낮춘 값(추정)
export const STOCK = [
  { kind: 'ktx', v: 42 }, { kind: 'mugunghwa', v: 28 },
  { kind: 'itx', v: 38, accent: 1 }, { kind: 'itx', v: 42, accent: 2, n: 8 }, { kind: 'itx', v: 38, accent: 3 },
  { kind: 'mugunghwa', v: 25 },
];
export const ITX_CARS = 6;
export const itxCars = (n = ITX_CARS) => Array.from({ length: n }, (_, i) => (i === n - 1 ? ~7 : 7));
/** 정밀 모델 이름: 앞, 가운데, 뒤와 띠 색 번호 */
export const itxName = (i, n, accent = 1) => (i === 0 ? 'itxHead' : i === n - 1 ? 'itxTail' : 'itxMid') + '@' + accent;
export const stockOf = type => STOCK[type] || STOCK[1];
