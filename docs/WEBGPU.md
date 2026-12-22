# WebGPU 렌더러 / WebGPU renderer

[한국어](#한국어) | [English](#english)

## 한국어

새 렌더러는 완성될 때까지 별도 빌드로만 켭니다. 기본 게임(`npm run build`)에는 이 코드가 한 바이트도 들어가지 않습니다.

- 목표: PC와 모바일이 같은 렌더러, 같은 에셋, 같은 모습을 씁니다. 기기 차이는 해상도, 그림자 크기, 밀도, 거리 같은 설정뿐입니다. WebGPU가 없는 기기는 같은 재질을 WebGL 2로 그립니다.
- 교체 조건: 지금 되는 놀이가 모두 되고, 더 좋아 보이고, 실제 GPU에서 느려지지 않고, WebGPU 없는 기기에서도 돌아갈 때입니다. 교체 뒤에도 되돌리는 스위치를 둡니다.
- 실행: `npm run build` 다음 `npm run build:webgpu`, `npm run preview:webgpu`. `?gpu=gl`은 WebGL 2로 강제합니다. `?gpu=target`은 화면 대신 그림판에 그려 GPU 없는 서버에서도 읽을 수 있습니다.
- 비교: `npm run test:webgpu [장면]`이 원래 셰이더와 새 재질을 같은 값으로 그려 픽셀을 대조합니다. 재질을 옮길 때마다 `tests/webgpu/scenes/`에 장면을 추가합니다.
- 남은 일: 콘솔의 `__koopUnported`가 아직 옮기지 않은 재질을 보여 줍니다. 통째로 만든 셰이더는 옮길 때까지 숨기고, 덧댄 셰이더는 기본 재질로 그립니다.
- 구조: `src/webgpu/three.js`가 `three`를 대신하고, `scripts/vite-webgpu.mjs`가 게임 코드의 몇 줄을 빌드할 때만 바꿉니다. 재질은 `src/webgpu/ports/`에 분야별로 둡니다.

## English

Until it is complete, the new renderer only exists as a separate build. The default game (`npm run build`) contains none of this code.

- Goal: PC and phone share one renderer, one set of assets and one look. Devices differ only in settings such as resolution, shadow size, density and distance. A device without WebGPU draws the same materials through WebGL 2.
- Switch-over: when everything playable today works, it looks better, it is not slower on real GPUs, and devices without WebGPU still run. A way back stays after the switch.
- Run: `npm run build`, then `npm run build:webgpu` and `npm run preview:webgpu`. `?gpu=gl` forces WebGL 2. `?gpu=target` draws into a render target, which a server without a GPU can read back.
- Compare: `npm run test:webgpu [scene]` draws the shipped shader and the new material with the same values and compares pixels. Add a scene in `tests/webgpu/scenes/` with every port.
- What is left: `__koopUnported` in the console lists materials without a port. A whole custom shader stays hidden until ported. A patched built-in material is drawn as the plain built-in.
- Layout: `src/webgpu/three.js` stands in for `three`, and `scripts/vite-webgpu.mjs` changes a few lines of game code at build time only. Materials live by area in `src/webgpu/ports/`.

### Porting traps

1. `mat2(a, b, c, d)` with numbers is row-major in TSL and column-major in GLSL. Transpose it.
2. A `Fn` with a declared layout is cached as text. It must not read varyings or uniforms. Pass them in, or build the nodes inline.
3. A value assigned later needs `.toVar()`. Early returns become `If`, `Loop` and `Break`.
4. `-x.mul(y)` on a node is NaN in JavaScript. Write `x.mul(y).negate()` or `float(-2.9)`.
5. The transpiler in `three/examples/jsm/transpiler` drops all but the first name in `uniform float a, b, c;`, and drops arrays and bare `{}` blocks. Check its output line by line.
6. `uniformArray` of `Color` gives `vec4`. Use `reference('value', 'color', { value })` for each entry.
7. The renderer draws linear colour into an HDR target and tone maps once at the end. Port the branch without tone mapping.
8. Keep the uniform objects of the game. Read them with `reference('value', type, uniform)` so that game code that writes them keeps working.
