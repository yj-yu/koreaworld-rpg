# KBO 경기 조작 / KBO field controls

- Before `a8303ec969275aa7df67876446a3a8cdfe147bed` (origin/main)
- After `949d7d34909d6a305a2a8baafa210c643d44c2ed`
- PC 1280 × 720, mobile touch 390 × 844, Korean, Chrome, 1 CSS pixel per pixel

잠실 1회초 두산 공격, LG 수비, 1루 주자 상황에서 같은 조작 화면을 비교했다. 견제, 선수 교체와 기록, 주루, 수비, 포구 후 송구, 2루 도루 판독을 확인했다. 기존 화면에는 실시간 수비와 판독이 없어 같은 타구와 같은 시점에서 비교했다. 경기 장면과 배경은 비교에서 제외했다. 실제 플레이 검증은 별도로 실행했다. 아래 폴더마다 두 입력 방식의 변경 전과 후, 차이 이미지가 있다.

The panel runs against a deterministic first inning in Jamsil with a runner at first. Doosan bats against LG. The same contact and clock are used on both revisions for new actions without an earlier equivalent. The visual tool masks the 3D background. Gameplay was verified separately. Each folder contains before, after and diff images for both devices.

| View | PC changed | Touch changed |
| --- | ---: | ---: |
| [견제 / Pickoff](pickoff) | 0.38% | 0.87% |
| [교체 / Bench](lineup) | 7.71% | 47.38% |
| [기록 / Book](stats) | 12.16% | 19.73% |
| [주루 / Running](running) | 0.58% | 1.27% |
| [수비 / Fielding](field) | 1.21% | 3.34% |
| [송구 / Throw](throw) | 0.43% | 2.20% |
| [판독 / Challenge](review) | 1.21% | 3.19% |

Serve the two revisions' public directories locally. Run `npm run ui:visual -- --before http://127.0.0.1:30671 --after http://127.0.0.1:30672 --scenario design-principle/changes/kbo-live-field/scenario.mjs --out design-principle/changes/kbo-live-field`.
