// exterior.js가 쓰는 값만 따로 둔다. 첫 화면(streamer, seoul-boot, tree-wind)은 이 값만 필요하고, 도장과 램프를 그리는 코드는 차량과 함께 받는다.
// 플레이어 차량의 기존 후미등 표면만 제동 때 밝힌다. 교통 차량은 aSig를 쓴다.
export const fleetBrake = { value: 0 }, fleetNight = { value: 0 }, fleetTurn = { value: 0 }, carWet = { value: 0 }, carSnow = { value: 0 }; // carWet: streamer.js uWet, carSnow: traffic uVSnow
export let plate;
export const setPlateFinish = data => { plate = data; };
