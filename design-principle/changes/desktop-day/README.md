# F8 시민에게 직접 묻기 / Ask about a resident’s day

공용 기준은 `7e14aa40e08a3a16e6c61504ace09bb34712fe30`, PC 코드는 `3dcf51e00294c3838409b80f914cc42f9d70d29c`입니다. 공용 기준의 `apps` 트리는 비교 서버의 `eaf264cd02dd8d8d0a3f057dfef92754826e6051`와 같습니다. 공용판에는 F8 창이 없어 해당 파일이 404를 반환하는지 확인한 뒤 빈 배경을 씁니다.

`quick`과 `answers`에서 모델 설치 전 동행, 다음 일정, 취미를 물었습니다. `typed`에서 다시 퇴근 시각과 남은 시간을 직접 입력해 묻습니다. 13시 22분을 기준으로 18시까지 4시간 38분이 남았습니다. `space`에서는 설치 공간이 0.52 GB 부족해도 방금 만난 동료에 관해 물을 수 있습니다. `meeting`과 `ready`는 설치가 끝난 상태입니다. 이름과 성능 표시는 비교용 고정값입니다.

The public baseline lacks the F8 panel. Before shows the empty background after the 404. Compare three shortcuts and two typed questions with no installed model. Check the end of the shift and the time left at 13:22. The meeting with a co-worker stays available with 0.52 GB too little space for the model. The last two views simulate an installed model. The name and performance readings are fixed inputs.

| F8 | Before | After | Diff |
| --- | --- | --- | --- |
| typed ko 870x630 | ![typed ko 870x630 before](typed-ko/pc-before.png) | ![typed ko 870x630 after](typed-ko/pc-after.png) | ![typed ko 870x630 diff](typed-ko/pc-diff.png) |
| typed ko 740x500 | ![typed ko 740x500 before](typed-ko/compact-before.png) | ![typed ko 740x500 after](typed-ko/compact-after.png) | ![typed ko 740x500 diff](typed-ko/compact-diff.png) |
| typed en 870x630 | ![typed en 870x630 before](typed-en/pc-before.png) | ![typed en 870x630 after](typed-en/pc-after.png) | ![typed en 870x630 diff](typed-en/pc-diff.png) |
| typed en 740x500 | ![typed en 740x500 before](typed-en/compact-before.png) | ![typed en 740x500 after](typed-en/compact-after.png) | ![typed en 740x500 diff](typed-en/compact-diff.png) |
| quick ko 870x630 | ![quick ko 870x630 before](quick-ko/pc-before.png) | ![quick ko 870x630 after](quick-ko/pc-after.png) | ![quick ko 870x630 diff](quick-ko/pc-diff.png) |
| quick ko 740x500 | ![quick ko 740x500 before](quick-ko/compact-before.png) | ![quick ko 740x500 after](quick-ko/compact-after.png) | ![quick ko 740x500 diff](quick-ko/compact-diff.png) |
| quick en 870x630 | ![quick en 870x630 before](quick-en/pc-before.png) | ![quick en 870x630 after](quick-en/pc-after.png) | ![quick en 870x630 diff](quick-en/pc-diff.png) |
| quick en 740x500 | ![quick en 740x500 before](quick-en/compact-before.png) | ![quick en 740x500 after](quick-en/compact-after.png) | ![quick en 740x500 diff](quick-en/compact-diff.png) |
| answers ko 870x630 | ![answers ko 870x630 before](answers-ko/pc-before.png) | ![answers ko 870x630 after](answers-ko/pc-after.png) | ![answers ko 870x630 diff](answers-ko/pc-diff.png) |
| answers ko 740x500 | ![answers ko 740x500 before](answers-ko/compact-before.png) | ![answers ko 740x500 after](answers-ko/compact-after.png) | ![answers ko 740x500 diff](answers-ko/compact-diff.png) |
| answers en 870x630 | ![answers en 870x630 before](answers-en/pc-before.png) | ![answers en 870x630 after](answers-en/pc-after.png) | ![answers en 870x630 diff](answers-en/pc-diff.png) |
| answers en 740x500 | ![answers en 740x500 before](answers-en/compact-before.png) | ![answers en 740x500 after](answers-en/compact-after.png) | ![answers en 740x500 diff](answers-en/compact-diff.png) |
| space ko 870x630 | ![space ko 870x630 before](space-ko/pc-before.png) | ![space ko 870x630 after](space-ko/pc-after.png) | ![space ko 870x630 diff](space-ko/pc-diff.png) |
| space ko 740x500 | ![space ko 740x500 before](space-ko/compact-before.png) | ![space ko 740x500 after](space-ko/compact-after.png) | ![space ko 740x500 diff](space-ko/compact-diff.png) |
| space en 870x630 | ![space en 870x630 before](space-en/pc-before.png) | ![space en 870x630 after](space-en/pc-after.png) | ![space en 870x630 diff](space-en/pc-diff.png) |
| space en 740x500 | ![space en 740x500 before](space-en/compact-before.png) | ![space en 740x500 after](space-en/compact-after.png) | ![space en 740x500 diff](space-en/compact-diff.png) |
| meeting ko 870x630 | ![meeting ko 870x630 before](meeting-ko/pc-before.png) | ![meeting ko 870x630 after](meeting-ko/pc-after.png) | ![meeting ko 870x630 diff](meeting-ko/pc-diff.png) |
| meeting ko 740x500 | ![meeting ko 740x500 before](meeting-ko/compact-before.png) | ![meeting ko 740x500 after](meeting-ko/compact-after.png) | ![meeting ko 740x500 diff](meeting-ko/compact-diff.png) |
| meeting en 870x630 | ![meeting en 870x630 before](meeting-en/pc-before.png) | ![meeting en 870x630 after](meeting-en/pc-after.png) | ![meeting en 870x630 diff](meeting-en/pc-diff.png) |
| meeting en 740x500 | ![meeting en 740x500 before](meeting-en/compact-before.png) | ![meeting en 740x500 after](meeting-en/compact-after.png) | ![meeting en 740x500 diff](meeting-en/compact-diff.png) |
| ready ko 870x630 | ![ready ko 870x630 before](ready-ko/pc-before.png) | ![ready ko 870x630 after](ready-ko/pc-after.png) | ![ready ko 870x630 diff](ready-ko/pc-diff.png) |
| ready ko 740x500 | ![ready ko 740x500 before](ready-ko/compact-before.png) | ![ready ko 740x500 after](ready-ko/compact-after.png) | ![ready ko 740x500 diff](ready-ko/compact-diff.png) |
| ready en 870x630 | ![ready en 870x630 before](ready-en/pc-before.png) | ![ready en 870x630 after](ready-en/pc-after.png) | ![ready en 870x630 diff](ready-en/pc-diff.png) |
| ready en 740x500 | ![ready en 740x500 before](ready-en/compact-before.png) | ![ready en 740x500 after](ready-en/compact-after.png) | ![ready en 740x500 diff](ready-en/compact-diff.png) |
