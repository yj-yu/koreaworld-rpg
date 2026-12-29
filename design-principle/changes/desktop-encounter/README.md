# F8 최근 만남과 설치 용량 / Encounter and disk space

공용 기준은 `6cc31114ddac9bc9c9fb2dd6889bebec4eb2bbd8`, PC 코드는 `850c0e6c5e66f0a4aa0bb5531f5bba4bf2c9eb80`입니다. 공용판의 `apps` 트리는 비교 서버의 `8a100168d1dba1c3c5a8d65fb97b61715a50b49f`와 같은 `2e80539e6c472966750e44b19e8081b21968ef63`입니다. 공용판에는 F8 창이 없으므로 파일 요청이 404를 반환하는지 확인한 뒤 빈 배경을 씁니다.

한지은의 최근 만남은 직장 동료로 고정했습니다. `meeting`은 모델 설치 후, `space`는 설치 전 디스크에 1.25 GB가 남은 상황입니다. 공간이 0.52 GB 모자랄 때 설치가 잠겨도 시민에게 만남을 물을 수 있습니다. 동행 중인 시민에게도 설치 전 `quick`, 기본 질문 세 개에 답한 뒤 `answers`, 설치 후 `ready`에서 각각 버튼과 마지막 답변의 위치를 확인합니다. 성능 수치는 비교용 입력값입니다.

The baseline and the served reference have the same `apps` tree. The baseline lacks this desktop panel, so Before uses the empty background after a 404. The fixture covers a recent coworker greeting with the model ready and with 1.25 GB free before setup. Installation needs 0.52 GB more in the latter case. The resident shortcut still works. For a companion, the remaining views show setup, three replies and a ready model. The performance readings are fixtures. This comparison also checks the current question and the final bubble bounds.

## 재현 / Reproduce

각 버전의 `apps/desktop/pc.html`과 같은 폴더의 스크립트를 서로 다른 로컬 주소로 제공합니다. 파일이 없으면 404를 반환합니다. 아래 명령을 PC판에서 실행합니다. 같은 시나리오에서 질문 버튼을 눌러 답변을 확인합니다.

Serve each revision's `apps/desktop` on a separate local port. Return 404 for missing files. Run this from the PC checkout. The scenario also presses each shortcut under test and checks its reply.

```sh
npm run ui:visual -- --scenario design-principle/desktop-residents.mjs \
  --before http://127.0.0.1:5207/pc.html --after http://127.0.0.1:5199/pc.html \
  --out out/desktop-encounter
```

| F8 | Before | After | Diff |
| --- | --- | --- | --- |
| meeting ko 870x630 | ![meeting ko 870x630 before](meeting-ko/pc-before.png) | ![meeting ko 870x630 after](meeting-ko/pc-after.png) | ![meeting ko 870x630 diff](meeting-ko/pc-diff.png) |
| meeting ko 740x500 | ![meeting ko 740x500 before](meeting-ko/compact-before.png) | ![meeting ko 740x500 after](meeting-ko/compact-after.png) | ![meeting ko 740x500 diff](meeting-ko/compact-diff.png) |
| meeting en 870x630 | ![meeting en 870x630 before](meeting-en/pc-before.png) | ![meeting en 870x630 after](meeting-en/pc-after.png) | ![meeting en 870x630 diff](meeting-en/pc-diff.png) |
| meeting en 740x500 | ![meeting en 740x500 before](meeting-en/compact-before.png) | ![meeting en 740x500 after](meeting-en/compact-after.png) | ![meeting en 740x500 diff](meeting-en/compact-diff.png) |
| space ko 870x630 | ![space ko 870x630 before](space-ko/pc-before.png) | ![space ko 870x630 after](space-ko/pc-after.png) | ![space ko 870x630 diff](space-ko/pc-diff.png) |
| space ko 740x500 | ![space ko 740x500 before](space-ko/compact-before.png) | ![space ko 740x500 after](space-ko/compact-after.png) | ![space ko 740x500 diff](space-ko/compact-diff.png) |
| space en 870x630 | ![space en 870x630 before](space-en/pc-before.png) | ![space en 870x630 after](space-en/pc-after.png) | ![space en 870x630 diff](space-en/pc-diff.png) |
| space en 740x500 | ![space en 740x500 before](space-en/compact-before.png) | ![space en 740x500 after](space-en/compact-after.png) | ![space en 740x500 diff](space-en/compact-diff.png) |
| quick ko 870x630 | ![quick ko 870x630 before](quick-ko/pc-before.png) | ![quick ko 870x630 after](quick-ko/pc-after.png) | ![quick ko 870x630 diff](quick-ko/pc-diff.png) |
| quick ko 740x500 | ![quick ko 740x500 before](quick-ko/compact-before.png) | ![quick ko 740x500 after](quick-ko/compact-after.png) | ![quick ko 740x500 diff](quick-ko/compact-diff.png) |
| quick en 870x630 | ![quick en 870x630 before](quick-en/pc-before.png) | ![quick en 870x630 after](quick-en/pc-after.png) | ![quick en 870x630 diff](quick-en/pc-diff.png) |
| quick en 740x500 | ![quick en 740x500 before](quick-en/compact-before.png) | ![quick en 740x500 after](quick-en/compact-after.png) | ![quick en 740x500 diff](quick-en/compact-diff.png) |
| answers ko 870x630 | ![answers ko 870x630 before](answers-ko/pc-before.png) | ![answers ko 870x630 after](answers-ko/pc-after.png) | ![answers ko 870x630 diff](answers-ko/pc-diff.png) |
| answers ko 740x500 | ![answers ko 740x500 before](answers-ko/compact-before.png) | ![answers ko 740x500 after](answers-ko/compact-after.png) | ![answers ko 740x500 diff](answers-ko/compact-diff.png) |
| answers en 870x630 | ![answers en 870x630 before](answers-en/pc-before.png) | ![answers en 870x630 after](answers-en/pc-after.png) | ![answers en 870x630 diff](answers-en/pc-diff.png) |
| answers en 740x500 | ![answers en 740x500 before](answers-en/compact-before.png) | ![answers en 740x500 after](answers-en/compact-after.png) | ![answers en 740x500 diff](answers-en/compact-diff.png) |
| ready ko 870x630 | ![ready ko 870x630 before](ready-ko/pc-before.png) | ![ready ko 870x630 after](ready-ko/pc-after.png) | ![ready ko 870x630 diff](ready-ko/pc-diff.png) |
| ready ko 740x500 | ![ready ko 740x500 before](ready-ko/compact-before.png) | ![ready ko 740x500 after](ready-ko/compact-after.png) | ![ready ko 740x500 diff](ready-ko/compact-diff.png) |
| ready en 870x630 | ![ready en 870x630 before](ready-en/pc-before.png) | ![ready en 870x630 after](ready-en/pc-after.png) | ![ready en 870x630 diff](ready-en/pc-diff.png) |
| ready en 740x500 | ![ready en 740x500 before](ready-en/compact-before.png) | ![ready en 740x500 after](ready-en/compact-after.png) | ![ready en 740x500 diff](ready-en/compact-diff.png) |
