# People in the gym mirror / 헬스장 거울에 비친 사람들

- `before-after.jpg`: above, the pilates studio before (left) and after (right). Below, close to the glass at the treadmills. 위는 이전(왼쪽)과 이후(오른쪽), 아래는 러닝머신 앞에서 가까이 본 모습입니다.
- The player, staff and customers show with the pose of the moment, left and right swapped (`public/people/mirror.js`).
- No draw call more. Three reflections cost about 18,000 triangles inside the gym and nothing elsewhere. 그리기 횟수는 늘지 않습니다.
- Simplified: what hands hold is not mirrored, and badges on clothes stay on their own side. 손에 든 물건은 비치지 않고, 옷의 표식은 좌우가 바뀌지 않습니다.
- Software rendering, 1100 x 620, Korean. Not seen on a real device or in the WebGPU renderer.
