# Reviewed methods / 검토한 제작 기법

[Post](https://x.com/kabumaru555/status/2132088002763764108) and [catalogue snapshot](https://github.com/flowith-ai/awesome-gpt-6.3-astra/tree/1dd424d66cb6e52defe51ad000e5717389ca0492). Search the case index for a goal, then check the source links in the resource index. The catalogue's CC0 terms cover its own material. Check each linked work separately.

[사례 목록](https://github.com/flowith-ai/awesome-gpt-6.3-astra/blob/1dd424d66cb6e52defe51ad000e5717389ca0492/RESOURCES.md)에서 목적에 맞는 구현을 찾고 원본의 권리를 따로 확인한다. 모음의 CC0 조건은 연결된 작품에 자동으로 적용되지 않는다.

| Source / 출처 | Adopted method / 채택한 원리 | Local check / 프로젝트 검사 |
|---|---|---|
| [Mossmere, Ethan Mollick](https://github.com/emollick/mossmere/blob/2215ef62de5fed48ce6cb1f99674911d54a13d91/src/audio.js#L121-L154), MIT | Change ambience when the room or weather changes. Compare each gain target separately so motion still works. 실내외와 날씨에 반응하고 각 음량의 목표값을 따로 비교한다. | `tests/city-sounds.mjs` |
| [OpenShanshui, Flowith](https://github.com/flowith-ai/OpenShanshui/blob/a468ff02c67ef5e705d9072b2dd2dfb31346e6f4/tools/export_layout.py), MIT | Keep camera, dimensions and cues separate from artwork. 카메라, 치수, 연출 시점을 원화와 분리한다. | `scripts/compare_asset.py` in this skill, 이 폴더의 자산 비교 도구 |
| [C++ 3D Styles, petergpt and contributors](https://github.com/petergpt/cpp-3d-styles/blob/839fc738a85513fc7bd14fb36076029e3d6ac89f/films/twelve-steps-from-the-sea/tools/check_print.py), MIT | Inspect the final timeline, loudness and true peak. Check decoded samples as well as metadata. 최종 시간축, 음량, 실제 피크와 디코딩한 표본까지 확인한다. | `scripts/check_clip.py` in this skill, 이 폴더의 영상 검사 도구 |

These are independent implementations. No upstream code, assets, recordings or films are bundled. Respect [OpenShanshui's soundtrack exception](https://github.com/flowith-ai/OpenShanshui/blob/a468ff02c67ef5e705d9072b2dd2dfb31346e6f4/NOTICE) and [third-party exclusions in C++ 3D Styles](https://github.com/petergpt/cpp-3d-styles/tree/839fc738a85513fc7bd14fb36076029e3d6ac89f#licence).

각 기법은 이 프로젝트용으로 새로 구현했다. 원본 코드, 에셋, 음원, 영상은 포함하지 않는다. OpenShanshui의 배경음악과 C++ 3D Styles의 제삼자 자료는 각 저장소의 MIT 적용 범위에서 제외된다.
