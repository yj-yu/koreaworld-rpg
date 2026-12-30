# Neighbors in conversation and on the project page / 이웃과의 대화와 프로젝트 소개

Before `a64ec09f4863a28b849310e9a931d5e094c85b2d`

After `1695d31a371e91dc323d304bc73a5f0afae77c54`

PC 1280 x 720, mobile 390 x 844. `npm run ui:visual` in Chromium, device scale 1.

서울 마포구의 같은 시민에게 같은 인사와 친구 질문을 건넵니다. 비교용으로 점심에 세 사람이 함께 쉬는 상태를 넣어, 집 근처 이야기 대신 현재 동행을 이야기하는지 봤습니다. 실제로 모임이 생기는 빈도는 별도 모형 실험에서 확인했습니다. 프로젝트 소개는 같은 화면에서 한영 설명과 연구 링크를 비교했습니다. 배경은 고정했고 실제 도시 렌더링 성능은 이 캡처로 판단할 수 없습니다.

The same visitor greets the same resident in Mapo and asks about friends. A fixed three-person lunch break supplies the context. The answer can now mention the gathering. The replay in docs measures how often these encounters occur in the model. The page comparison covers the neighborhood paragraph and research link. These fixtures use a fixed background and do not measure city rendering performance.

| Screen | Before | After | Difference |
| --- | --- | --- | --- |
| Conversation KO (pc) | [before](conversation-ko/pc-before.png) | [after](conversation-ko/pc-after.png) | [diff](conversation-ko/pc-diff.png) |
| Conversation KO (mobile) | [before](conversation-ko/mobile-before.png) | [after](conversation-ko/mobile-after.png) | [diff](conversation-ko/mobile-diff.png) |
| Conversation EN (pc) | [before](conversation-en/pc-before.png) | [after](conversation-en/pc-after.png) | [diff](conversation-en/pc-diff.png) |
| Conversation EN (mobile) | [before](conversation-en/mobile-before.png) | [after](conversation-en/mobile-after.png) | [diff](conversation-en/mobile-diff.png) |
| Project KO (pc) | [before](project-ko/pc-before.png) | [after](project-ko/pc-after.png) | [diff](project-ko/pc-diff.png) |
| Project KO (mobile) | [before](project-ko/mobile-before.png) | [after](project-ko/mobile-after.png) | [diff](project-ko/mobile-diff.png) |
| Project EN (pc) | [before](project-en/pc-before.png) | [after](project-en/pc-after.png) | [diff](project-en/pc-diff.png) |
| Project EN (mobile) | [before](project-en/mobile-before.png) | [after](project-en/mobile-after.png) | [diff](project-en/mobile-diff.png) |
