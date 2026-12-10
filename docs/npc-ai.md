# 살아있는 NPC와 브라우저 내장 AI

## 1. 기본: 미리 써둔 대사 (항상 켜짐, 무부하)
- `public/data/npc/templates.json`의 `t0`에 말투 4단계(L0 반말, L1 해요체, L2 하십시오체, L3 어르신 높임) x 18개 상황 대사가 있습니다.
- 상황 0~7은 기존(주입 방어, 비, 화제, 인사, 과속 목격, 야경, 추천, 자기소개), 8~17은 활동별(출퇴근, 점심, 일, 산책, 반려견, 운동, 장보기, 카페, 등산, 귀가)입니다. 활동과 상황의 대응은 `ab` 표입니다.
- 모든 줄은 `evaluateHonorificCompliance`를 통과해야 합니다 (`tests/npc-routines.mjs`).

## 2. 하루 일과: 오프라인 계획 + 욕구 기반 Utility AI
- `node scripts/bake-npc-routines.mjs`가 시민 125명의 하루 계획을 `public/data/npc/routines.json`에 굽습니다. 결과는 결정적입니다.
- 참고한 방법
  - Generative Agents (Park et al., UIST 2023): 페르소나로 하루 계획을 세우고 시간 블록으로 행동. 원 논문은 매번 LLM으로 계획하지만 여기서는 빌드 때 한 번만 계획해 런타임 비용이 0입니다.
  - The Sims식 욕구 기반 Utility AI: 에너지, 허기, 사교, 재미 욕구가 15분마다 줄고, 빈 시간마다 (욕구 결핍 x 행동 효과 + 페르소나 가산 + 관성)이 가장 큰 행동을 고릅니다. 잠, 일, 출퇴근은 고정 블록입니다.
- 런타임: `planAt`이 지금 시각의 블록을 찾아 스폰 앵커(집, 일터, 여가, 역)와 활동을 정하고, 실내 활동이면 거리에 덜 나옵니다. 비가 오면 계획보다 대피가 우선입니다.
- 일상 동작: 보도 꼭짓점마다 활동별 확률(`ib` 표: 속도 배율, 멈출 확률, 최소,최대 초)로 멈춰 가게를 들여다보거나 폰을 보듯 고개를 돌립니다. 주거지에서는 덜 멈춥니다.

## 3. 브라우저 내장 AI (선택, 기본 꺼짐)
- NPC 대화창 맨 아래 설정에서 추론 모드를 "브라우저 내장 AI"로 고른 사람만 모델을 내려받습니다. 선택은 이 브라우저에 기억되고, 모델은 브라우저 Cache API에 저장되어 두 번째부터는 다시 받지 않습니다.
- 준비되기 전이나 WebGPU가 없는 브라우저에서는 미리 써둔 대사로 대답합니다.
- 코드는 게임 번들 밖 `public/llm/`에 있고, transformers.js 4.3.2(Apache-2.0)를 jsDelivr에서, 가중치를 Hugging Face에서 받습니다. Web Worker에서 돌아 메인 스레드를 막지 않습니다.

| 모델 | 크기(q4f16) | 라이선스 | 비고 |
|---|---:|---|---|
| `onnx-community/Qwen3-0.6B-ONNX` (기본) | 약 570MB | Apache-2.0 | 짧은 한국어 대사용 |
| `onnx-community/Qwen3-1.7B-ONNX` | 약 1.4GB | Apache-2.0 | 고품질 |
| `onnx-community/NVIDIA-Nemotron-3-Nano-4B-BF16-ONNX` | 약 2.3GB | NVIDIA Open Model License | 데스크톱 GPU, 공식 지원 언어는 영어 |

- 2026-12-10 조사: "Nemotron Korean" 전용 모델은 없습니다. 한국어 쪽은 데이터셋 Nemotron-Personas-Korea(시민 데이터의 출처)이고, 네이버가 참여한 Nemotron 4는 2027년 초 공개 예정입니다.

## 서서 통화하는 대기 포즈

멈춰 선 시민 일부(일상 동작 확률의 40%)는 왼손을 귀에 대고 통화한다. Blender 없이 `node scripts/bake-citizen-phone-pose.mjs`가 기존 Idle 4프레임을 바탕으로 왼쪽 위팔, 아래팔, 손목 스키닝 행렬만 돌려 `walk-bones.bin` 아키타입마다 프레임 20~23으로 덧붙인다 (24프레임, 텍스처 높이 216). 관절 위치는 GLB 정점의 본 블렌드 구역에서 추정한다. 오른손에 가방이나 지팡이를 든 아키타입이 있어 왼팔을 쓴다. 셰이더는 인스턴스 `aAnim.y`가 -1이면 통화 프레임을 고른다.
