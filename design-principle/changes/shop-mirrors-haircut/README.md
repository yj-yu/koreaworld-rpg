# Mirrors and haircuts / 거울과 미용실

- `before-after.jpg`: above, a hair salon before (left, painted mirrors) and after (right). Below, a cut in the chair (left) and the tall mirror of a clothes shop (right). 위는 이전(왼쪽, 그림 거울)과 이후(오른쪽), 아래는 의자에 앉아 커트하는 모습과 옷 가게의 긴 거울입니다.
- Mirrors in hair salons and clothes shops show the room and everybody in it. `reflect` in `public/interact/room-kit.js` now takes several openings on the back, left or right wall; `public/people/mirror.js` works along x or z.
- A paid cut or colour is done in the chair (`public/interact/salon.js`): the hairdresser comes over, the player picks and sees it change in the mirror. The new hair is saved with the avatar. 결제한 커트와 염색은 의자에 앉아 거울로 보며 고릅니다.
- The open studio has its places along the wall and a long table in the middle. Its old double mirror island cannot show a room that is really there on its other side.
- Simplified: a cut takes a second and a half, nobody wears a cape, no hair falls, what hands hold is not mirrored, and a camera shutter played fast stands in for scissors. 커트는 1.5초로 줄였고 가운과 떨어지는 머리카락은 없습니다.
- Software rendering, Korean. Sounds were not heard, and neither a real device nor the WebGPU renderer was seen.
