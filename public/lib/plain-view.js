// 저화질인가: 휴대폰 저사양 모드이거나 화질을 '낮음'으로 두었을 때. 이때는 가까이서도 디테일 버전을 쓰지 않는다
// (design-principle/dynamic-assets 3장). 게임 밖(시험, 뷰어)에서는 거짓
export const plainView = (game = globalThis.__game) => !!game?.mobile?.lowSpecActive || game?.env?.quality === 'low';
