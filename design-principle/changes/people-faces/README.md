# 사람 얼굴 / People's faces

Before는 `main` 79cbfbeee, After는 새 얼굴이다. 같은 카메라와 조명으로 게임 밖 뷰어에서 그렸다. 차이 이미지는 바뀐 픽셀을 주황색으로 표시한다. 얼굴 모양과 비율은 추정이며 특정 인물을 본뜨지 않았다. Before의 갸름한 얼굴형 값은 새 값으로 그려졌다.

Before is `main` 79cbfbeee and After is the new face, drawn in a standalone viewer with the same camera and light. Orange marks changed pixels. Shapes and proportions are estimates and copy no real person. The slim jaw in Before was drawn with the new strength value.

| | Before | After | Diff |
| --- | --- | --- | --- |
| 가까이 / close | ![Before](close-before.png) | ![After](close-after.png) | ![Diff](close-diff.png) |
| 거리의 시민 / street crowd | ![Before](street-before.png) | ![After](street-after.png) | ![Diff](street-diff.png) |
| 눈 모양 / eye choices | ![Before](eyes-before.png) | ![After](eyes-after.png) | ![Diff](eyes-diff.png) |
| 입, 눈썹, 볼, 수염 / mouths, brows, cheeks, beards | ![Before](mouths-before.png) | ![After](mouths-after.png) | ![Diff](mouths-diff.png) |

- 저장된 꾸미기 번호는 그대로다. 눈 16가지, 눈썹 6가지, 입 10가지, 볼 5가지, 수염 5가지가 모두 남아 있다.
- 가까운 얼굴은 텍스처 한 장에 그려 삼각형이 늘지 않는다. 몇 걸음 떨어진 얼굴은 최대 354개 삼각형이고 거리의 시민은 이전과 같은 수다.
- Saved choices keep their numbers: 16 eyes, 6 brows, 10 mouths, 5 cheeks and 5 beard options.
- A close face is painted into one texture and adds no triangles. A few steps away it uses at most 354. The street crowd uses the same number as before.
