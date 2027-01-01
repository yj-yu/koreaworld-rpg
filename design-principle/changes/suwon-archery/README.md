# 수원 국궁을 끝낸 직후 / Leaving the archery range in Suwon

| 빌드 / Build | 커밋 / Commit |
| --- | --- |
| Before, main | `2103bc87cbe435f83e712921215bdd6c391e49ff` |
| After, gameplay | `c441f1220c97aa585c8dd56dfda5a0db13a7cd99` |

| 입력 / Input | Before | After | Diff |
| --- | --- | --- | --- |
| PC 1280x720, F | [PC](pc-before.png) | [PC](pc-after.png) | [PC](pc-diff.png) |
| Mobile 390x844, tap | [Mobile](mobile-before.png) | [Mobile](mobile-after.png) | [Mobile](mobile-diff.png) |

## 한국어

수원 화성 국궁 체험에서 지갑 응답이 늦을 때 같은 동작을 두 번 요청했다. 시작 버튼은 두 화면 모두 변경 전후 차이 0.00%였다. 종료 직후의 `#visit-bow`만 비교했다. 수정 후 이미지가 빈 것은 조준점과 남은 화살 수가 모두 사라졌기 때문이다. 배경과 3D 장면은 비교에서 제외했다.

1. 새 저장으로 `?lang=ko&server=off&lowspec=1&lat=37.28855&lon=127.0238`에 들어가 체험 표지 앞에 선다. PC는 F, 휴대폰은 국궁 버튼을 누른다.
2. 첫 지갑 응답을 보류한 채 같은 안내의 동작을 다시 요청하고 응답을 한 번 풀어 준다. 기존에는 11,000원이 7,000원으로 줄고 두 판이 시작됐다. 수정 후에는 9,000원이 남고 한 판만 시작된다.
3. 활을 쏘지 않고 종료한다. 기존에는 조준점과 화살 수, 장면 객체 둘과 카메라가 남았다. 수정 후에는 모두 정리된다. 재미 보상은 없다.
4. 새로 시작해 시위를 당기고 쏜다. 첫 화살이 도착하면 아홉 발이 남고 재미가 15 오른다. 저장값도 같은지 확인한다. 자동 재현은 `node tests/journey-visit.mjs`에서 결제, 중단, 첫 화살과 추가 발사를 검사한다.

## English

Use a fresh Korean save at the coordinates above. Press F or tap the archery button, invoke the same offer again while the first wallet request is pending, then release the response. With 11,000 won the old build started two rounds and left 7,000 won. One round now leaves 9,000 won.

The captures isolate `#visit-bow` right after leaving without shooting. The empty after images confirm that the reticle and arrow counter disappeared. The old build also kept two scene objects and the range camera active. Check that both are gone and that no fun was awarded. Start again, draw and release. After the first arrow lands, nine arrows remain and fun rises by 15 in memory and in the save, capped at 100.
