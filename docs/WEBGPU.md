# WebGPU 렌더러 / WebGPU renderer

[한국어](#한국어) | [English](#english)

## 한국어

새 렌더러는 완성될 때까지 별도 빌드로만 켭니다. 기본 게임(`npm run build`)에는 이 코드가 한 바이트도 들어가지 않습니다.

- 목표: PC와 모바일이 같은 렌더러, 같은 에셋, 같은 모습을 씁니다. 기기 차이는 해상도, 그림자 크기, 밀도, 거리 같은 설정뿐입니다. WebGPU가 없는 기기는 같은 재질을 WebGL 2로 그립니다.
- 교체 조건: 지금 되는 놀이가 모두 되고, 더 좋아 보이고, 실제 GPU에서 느려지지 않고, WebGPU 없는 기기에서도 돌아갈 때입니다. 교체 뒤에도 되돌리는 스위치를 둡니다.
- 실행: `npm run build` 다음 `npm run build:webgpu`, `npm run preview:webgpu`. `?gpu=gl`은 WebGL 2로 강제합니다. `?gpu=target`은 화면 대신 그림판에 그려 GPU 없는 서버에서도 읽을 수 있습니다.
- 공개 시험판: 배포할 때마다 게임 옆에 `/webgpu.html`로 함께 올라갑니다. 저장 기록은 원래 게임과 같은 칸을 씁니다. 만들다 실패해도 원래 게임 배포는 멈추지 않습니다.
- 화질 단계: `?tier=top|high|medium|phone`으로 고정합니다. 단계는 `src/webgpu/light/tiers.js`에 있습니다.
- 시간 재기: `?time=1`로 열고 콘솔에서 `await __koopTimes()`를 실행하면 프레임 간격, 스크립트 시간, 패스별 GPU 시간이 나옵니다.
- 보호장치: WebGPU가 없거나 준비에 실패하면 처음부터 원래 게임을 열고, 도중에 멈추면 원래 게임의 같은 자리에서 이어 갑니다. 실패는 하루 동안 기억합니다 (`src/webgpu/guard.js`, `public/lib/come-back.js`).
- 비, 눈, 낙엽: WebGPU에서는 `src/webgpu/effects/weather.js`가 방울, 송이, 잎을 GPU 계산으로 움직입니다. 지붕, 처마, 차, 길에 닿으면 멈추고 처마 밑은 마릅니다. 세기, 바람, 색은 계속 `public/app-ext/precip.js`가 정합니다. 오류가 나거나 WebGL 2이면 원래 비와 눈을 그립니다. 화질별 수는 그 파일의 `MOST`이며 눈으로 맞춘 추정값입니다. 시험: `node tests/webgpu-weather.mjs`.
- 비침 (비용 때문에 꺼 둠, 속도 표시의 단추나 `?mirror=1`로 켬)과 접지 그림자 (항상 켬): `light/reflections.js`가 모든 화질 단계에서 젖은 길, 유리, 광택면에 화면 속 풍경을 비춥니다. 화면 밖은 비치지 않습니다. 한 프레임에 화소의 절반만 광선을 보내고, 가장 낮은 해상도로도 프레임을 못 지키면 스스로 꺼집니다. `light/contact.js`는 신발, 바퀴, 기둥 밑의 한 뼘 그늘을 만듭니다. 한 탭에서 비교하려면 `__koopRenderer.picture.chain(__game.scene).reflections.strength.value`를 0과 1로 바꿉니다.
- 속도 표시: 시험판 화면 아래의 숫자를 누르면 자세한 값과 비교 단추가 나옵니다. 비교는 강남대로 같은 구간에서 새 그래픽과 지금 게임을 차례로 재고 한 표로 보여 줍니다. `결과 보내기`는 결론, 두 쪽의 숫자, 화면 조건과 기기 이름을 글로 만들어 공유하거나 복사합니다. 위치와 계정은 넣지 않습니다. 기본 게임에서는 `?meter=1`로 켭니다 (`public/app-ext/speed-card.js`).
- 비교: `npm run test:webgpu [장면]`이 원래 셰이더와 새 재질을 같은 값으로 그려 픽셀을 대조합니다. 재질을 옮길 때마다 `tests/webgpu/scenes/`에 장면을 추가합니다.
- 남은 일: 콘솔의 `__koopUnported`가 아직 옮기지 않은 재질을 보여 줍니다. 통째로 만든 셰이더는 옮길 때까지 숨기고, 덧댄 셰이더는 기본 재질로 그립니다.
- 구조: `src/webgpu/three.js`가 `three`를 대신하고, `scripts/vite-webgpu.mjs`가 게임 코드의 몇 줄을 빌드할 때만 바꿉니다. 재질은 `src/webgpu/ports/`에 분야별로 둡니다. 덧댄 셰이더는 실행 중에 게임의 GLSL 글을 읽어 노드로 옮기므로, 원본을 고치면 새 렌더러에도 반영됩니다. 빛은 `light/`, 가려진 것을 빼는 계산은 `cull/`에 있습니다.
- 밤거리 빛: 가로등, 간판, 상점 창, 미디어폴, 자동차 전조등과 후미등이 저마다 길, 벽, 차, 사람을 비춥니다. 둘레 384 m를 8 m 칸으로 나누고 칸마다 닿는 등만 적어 두어, 한 점은 가까운 등 몇 개만 계산합니다(`light/clusters.js`, `light/lamp-sources.js`, `light/city-lights.js`). 165 m 밖, 낮, WebGL 2는 바닥 빛 지도를 그대로 씁니다. 칸마다 셀 등의 수는 `tiers.js`의 `lamps`입니다. 실제 그래픽 카드에서 비용을 재기 전까지는 `?lamps=1`로 열 때만 켜집니다. 콘솔의 `__koopRenderer.picture.lamps.off = true`로 지도만 쓸 때와 견줍니다. 가로등은 바닥 지도와 같은 식이고, 간판과 전조등의 세기는 추정입니다. 등 하나하나의 그림자는 아직 없어 빛이 벽을 지나갑니다.

## English

Until it is complete, the new renderer only exists as a separate build. The default game (`npm run build`) contains none of this code.

- Goal: PC and phone share one renderer, one set of assets and one look. Devices differ only in settings such as resolution, shadow size, density and distance. A device without WebGPU draws the same materials through WebGL 2.
- Switch-over: when everything playable today works, it looks better, it is not slower on real GPUs, and devices without WebGPU still run. A way back stays after the switch.
- Run: `npm run build`, then `npm run build:webgpu` and `npm run preview:webgpu`. `?gpu=gl` forces WebGL 2. `?gpu=target` draws into a render target, which a server without a GPU can read back.
- Public trial: every deployment also publishes `/webgpu.html` beside the game. It uses the same saves as the normal game. If its build fails, the game still deploys.
- Quality tiers: pin one with `?tier=top|high|medium|phone`. They are defined in `src/webgpu/light/tiers.js`.
- Timing: open with `?time=1` and run `await __koopTimes()` in the console. It returns the gap between frames, script time and GPU time by pass.
- Rain, snow and leaves: on WebGPU, `src/webgpu/effects/weather.js` moves drops, flakes and leaves in a compute step. They stop on roofs, awnings, cars and the road, so it stays dry under cover. Strength, wind and colour still come from `public/app-ext/precip.js`. After an error, and on WebGL 2, the game draws its own rain and snow. Counts for each tier are in `MOST` there, tuned by eye (estimated). Test: `node tests/webgpu-weather.mjs`. Shadows are drawn from the far sides of things. A depth picture that needs the near sides, such as the tops of roofs for rain, mirrors its camera instead, see `effects/weather.js`. A thing that the GPU moves has no last position: set `airborneNode` on its material, or write `vec4(4, 4, 0, 1)` to `motion`, and it leaves no trail.
- Mirrors (off for their cost, open with the button under the speed number or `?mirror=1`) and contact shadows (always on): `light/reflections.js` follows a ray through the picture for wet roads, glass and polish, at every tier, and only shows what is on screen. Each frame sends rays from half of its pixels, and the effect fades out by itself when not even the lowest resolution holds the frame rate. `light/contact.js` shades the last hand's breadth under shoes, tyres and posts. To compare speed or looks in one tab, set `__koopRenderer.picture.chain(__game.scene).reflections.strength.value` to 0 and back to 1.
- Speed on screen: tap the number at the bottom of the trial page for details and a compare button. It measures the new and the current picture one after the other on the same stretch of Gangnam-daero and shows one table. `Send the result` shares or copies it as text: the verdict, both sets of numbers, the picture size and the device. It holds no place and no account. `?meter=1` turns it on in the default game (`public/app-ext/speed-card.js`).
- Compare: `npm run test:webgpu [scene]` draws the shipped shader and the new material with the same values and compares pixels. Add a scene in `tests/webgpu/scenes/` with every port.
- What is left: `__koopUnported` in the console lists materials without a port. A whole custom shader stays hidden until ported. A patched built-in material is drawn as the plain built-in.
- Layout: `src/webgpu/three.js` stands in for `three`, and `scripts/vite-webgpu.mjs` changes a few lines of game code at build time only. Materials live by area in `src/webgpu/ports/`. Patches are translated from the game's own GLSL text at run time, so an edit to the original also reaches the new renderer. Light is in `light/`, and `cull/` skips what is hidden.
- Night streets: every street lamp, sign, shop window, media pole, headlight and tail light lights the road, walls, cars and people itself. The 384 m around the viewer are split into 8 m cells, and each cell lists the lamps that reach it, so a pixel works through a few near ones only (`light/clusters.js`, `light/lamp-sources.js`, `light/city-lights.js`). Beyond 165 m, by day and on WebGL 2 the ground light map does the work as before. `lamps` in `tiers.js` limits the lamps per cell. They are only on with `?lamps=1` until their cost on a real graphics card is measured. Set `__koopRenderer.picture.lamps.off = true` in the console to compare with the map alone. Street lamps follow the formula of the map. The strengths of signs and headlights are estimates. Single lamps cast no shadow yet, so their light passes through walls.

### The realistic people

- Shadows are drawn before the world. A patch that moves its points itself is only known after it has been read, so `renderer.js` reads it when the shadow pass meets the material first. Without that, people cast no shadow.
- The realistic people change single layers of picture stacks. `renderer.writeLayer` does it on both backends (`people/pictures.js`), and `renderer.packing` names the packed formats of the device. `node tests/webgpu-people.mjs` draws them from their real files.
- Their points live on the graphics chip alone. `renderer.ownBuffer(attribute)` makes the buffer before Three would (`people/buffers.js`). The array of such an attribute is empty and only tells the kind of number, so code that reads points from it finds nothing. Small whole numbers keep their size there, where Three widens them to 32 bits.
- Each shadow map draws only the people whose shadow falls into it (`inShadow` in `public/people/batch.js`, on both renderers). Before, all four maps drew everybody within 110 m. The widest map (1040 m) takes no people.

### Porting traps

1. `mat2(a, b, c, d)` with numbers is row-major in TSL and column-major in GLSL. Transpose it.
2. A `Fn` with a declared layout is cached as text. It must not read varyings or uniforms. Pass them in, or build the nodes inline.
3. A value assigned later needs `.toVar()`. Early returns become `If`, `Loop` and `Break`.
4. `-x.mul(y)` on a node is NaN in JavaScript. Write `x.mul(y).negate()` or `float(-2.9)`.
5. The transpiler in `three/examples/jsm/transpiler` drops all but the first name in `uniform float a, b, c;`, and drops arrays and bare `{}` blocks. Check its output line by line.
6. `uniformArray` of `Color` gives `vec4`. Use `reference('value', 'color', { value })` for each entry.
7. The renderer draws linear colour into an HDR target and tone maps once at the end. Port the branch without tone mapping.
8. Keep the uniform objects of the game. Read them with `reference('value', type, uniform)` so that game code that writes them keeps working.
9. WGSL allows 127 nested blocks, 16 varyings and 8 vertex buffers. The side of the face takes one of the 16. `varyings.js` lays small values end to end, and `__koopPlaces` lists the fullest shaders. It rejects a constant `smoothstep` with reversed edges and `mat2(1.)`.
10. Materials with the same cache key share one program. Read uniforms through the material that is being drawn, not the first one.
11. `TextureNode.sample()` applies the UV matrix again. Set `updateMatrix = false` when the coordinates are already final. A drawn texture starts at the top, in GLSL at the bottom.
12. Integer uniform arrays need `uvec4`. A float vector loses bits.
13. The WebGL 2 backend declares byte attributes as integers and then feeds floats. Use float or normalised attributes.
14. `customDepthMaterial` is ignored. Use `castShadowPositionNode`, and draw shadows before the world pass.
15. A `vertexNode` makes three rebuild the view position from the clip position. Override `setupModelViewProjection` instead.
16. `flat` varyings take the first vertex in WebGPU and the last in WebGL. Points are always one pixel wide, so `ports/sky-points.js` draws quads.
17. One sample per pixel has no alpha to coverage. `light/coverage.js` spreads thin twigs over frames.
18. The game marks special lights by name or fields, see `light/city-lights.js`. A new light in the game needs the same care.
19. Headless Chromium loses the software WebGPU device in the full game. Use `?gpu=gl` there, and a real GPU for speed and for the WebGPU picture.
20. Three writes the values of an object only when that object changed. A uniform, an array included, that changes for other reasons needs `setGroup(renderGroup)`. Otherwise all but the first object of a material keep an old camera, an old shadow box or yesterday's lamps. `light/motion.js` asks for the few objects that must be written every frame.
21. Previous positions of Three are not used. `light/motion.js` starts from the drawn point and adds the step of the object. Traffic is found by mesh name there, see `isMover`.
22. `#define RE_Direct X` in a patch brings its own light formula and is carried over. A batch that reads `getIndirectIndex(gl_DrawID)` itself gets its own list in `draw-lists.js`. Keep both spellings.
23. `copyTextureToTexture` from a picture that was never uploaded copies nothing. `renderer.js` uploads it first.
24. The frame rate sampler of the game must not touch the quality here. The renderer sets `ownsPace` and changes its own resolution.
25. Three keeps the notes of every shader builder and never calls `onUploadCallback` here. `memory.js` drops the notes and makes the calls.
26. `still.js` writes the values of an object only when something it uses has changed. A new value that differs from object to object needs `onObjectUpdate` with `followsObject` if Three already compares its source, or it keeps the slow path. `__koopRenderer.picture.still.reasons` lists shaders on the slow path, and `still.off = true` writes everything, to tell whether a wrong picture comes from here.
27. Three sends every attribute marked `DynamicDrawUsage` to the GPU in each pass, changed or not. `memory.js` goes by the version, like `WebGLRenderer`. Set `needsUpdate` after changing an array.
28. Raw GL calls do nothing here and give no error. The street name signs stayed black because of one. `cells.js` changes parts of a picture on both backends.
29. A new `scene.environment` picture changes the key of every lit shader, and Three builds about 110 of them again. `environment.js` keeps one picture node per scene and only changes what it holds.
30. A new street needs many shaders at once. `build-pace.js` gives them 6 ms per frame. What is not built yet waits a few frames instead of stopping the picture.
31. Three places an instance that has its own shape (`morphTexture`) itself, after the patch has run. A patch may still read `instanceMatrix`, so the runner hands it out there too.
32. Inside a TSL `Fn`, `builder.material` is the game's own material, not its node version. Test for `isMeshStandardMaterial`.
33. Extra outputs of the world pass do not blend unless told to. `pipeline.js` gives `surface` the blending of the material, and clear layers write zero there. Without it lamp pools and rain wipe the mirror of the road behind them.
34. Sun boxes are drawn before the view. `scene.onBeforeRender` does not run for them, only `scene.onSunView` (cars) and `scene.onShadowView` (building store). Code there that picks what to draw has to use `camera.viewer`, the view a box serves (`oncePerView` in `src/traffic/shadow-hulls.js`). Otherwise cars are picked for the sun and lose their shadow.
35. `ports/mirror.js` rewords five lines of the wet road, by exact text. `tests/street-surfaces.mjs` fails when one of them changes in the game.
36. Reading a picture back is only possible later. `readTarget` (`public/ui/read-target.js`) then returns a promise, so put what uses the pixels into `whenRead(shots, done)`. It runs at once with WebGL.
37. `TONE_MAPPING` is defined for the world and not for stills in a scene of their own, as in WebGL.
38. A car in the game fills all 15 places. `tests/webgpu-pipeline.mjs` fails when the pipeline adds one. Look at `__koopPlaces` in a running game after changing car shaders or outputs.
39. The Han River and the lakes work in screen colours. `ports/water-han.js` (`FILM`) takes them back through the film curve of `light/grade.js`, fitted to within .01, and mirrors the last picture from `scene.userData.mirror`. Two empty texture slots must not share one stand-in: Three merges them into one uniform and keeps it so after the real pictures arrive.
40. `uTrace` of the street shaders is more than a switch for the old ray pass. At 1 it adds road grain (WebGL High), at 2 also rooms behind glass, seams, rain streaks and worn edges (only the cinematic setting of WebGL). `pipeline.js` sets it from `detail` of the tier, and `high` has 2, more than WebGL High. Note the value beside every speed.
41. Light stays linear here until the end, as in the cinematic setting of WebGL. High mixes fog and air into screen colours instead, so its overcast nights are lighter. `light/exposure.js` and `light/sun-haze.js` bring the meter and the glow around a low sun of the cinematic setting to every tier. With them the rainy night sky at Gangnam equals High. Thick air is the exception, see 59. When comparing without a GPU, look at `scene.userData.mirror.linear` of the WebGL page: false means High's screen colours.
42. Three keys its GPU textures by texture object. Clones of one picture were uploaded once each. `pictures.js` shares them by source, like `WebGLRenderer`.
43. A `RenderTarget` with `count: 0` has no colour, and Three then takes its size from the depth texture. Change `depthTexture.image` before `setSize`, or the old size stays.
44. The name of a shader holds `renderer.contextNode`. Anything compiled ahead needs the context of the world pass, or it is built twice. `renderer.js` keeps it in `_beginPreCompile`. A new chain in `pipeline.js` is a new context too, so `retune` keeps the chain between tiers of the same shape.
45. `createPacer` in `light/tiers.js` aims a phone at 60 frames a second and settles on 30 when 60 is out of reach at the lowest resolution or the scripts take the time. A frame rate from a phone means little without the resolution beside it, which the result text of the speed card has. On an Intel HD or UHD chip the game opens on Low with this renderer too (`public/lib/weak-chip.js`; WebGPU hides the name of the chip, so a short WebGL context is asked). When the lowest resolution of a tier is used up and play is still far below the goal, the frame guard of the normal game takes over (`public/ui/menu.js`): it shrinks the canvas through `renderer.picture.limit`, then lowers the preset. On Low a computer also draws the finished picture at one pixel per CSS pixel (`deskRatio`). Measured on a UHD 770, before these changes, 2095 x 1070 at 1.35, Gangnam, 2026-12-23: today's renderer settles at 24 fps on Low with 1257 x 642 pixels, this one stayed on High at 10 and reached 13 to 16 on Low.
46. A place that draws one scene over another (home, train) passes all of them to `renderer.layers(scenes, camera, draw)`. Without it only the first scene goes through the picture and the rest is lost. `tests/webgpu-pipeline.mjs` draws a room in front of a street.
47. Three keeps the renderer settings of all shadows in one shared object. A shadow that starts while another is being drawn must save and restore them itself, as `sun-cascades.js` does. Otherwise the picture freezes.
48. `toneMapped: false`, and a whole shader without `<tonemapping_fragment>`, mean screen colours in WebGL. Here the camera curve runs over everything at the end, so `light/display.js` writes the light that the curve turns back into that colour. A new hand-written port of such a shader has to end in `screenShader`. Without it soft shadows under feet vanished. The river and the lakes do this in their own text.
49. `scene.environment` lights matte materials (Lambert, Phong) in WebGL. Three's node versions leave it out, and everything matte turns yellow. `light/sky-light.js` puts it back in `library.fromMaterial`. A test scene gets it through `converted` in `facade-kit.js`.
50. A small extra renderer (exhibits) is not ready when it is first drawn, and asks for smooth edges itself. `renderer.js` keeps the last request and draws it once the device is there.
51. `quick.js` draws an object that Three has drawn before without asking Three again. It compares position, shape, copies, material and sky itself, writes only the values that differ and hands everything else back. All objects go through Three once in 32 pictures. Something that changes without a version, a new texture object or a value read by a node is seen only then. A material that has been the same for nine pictures is compared in every fourth one. `__koopRenderer.picture.quick.off = true` switches it off, and `tests/webgpu-pipeline.mjs` compares both ways.
52. Shadow boxes use a short list of casters (`cull/casters.js`), looked up again every seventh box and whenever the scene has more or fewer direct parts. `castShadow` switched on deep inside a group shows up to seven boxes later.
53. On phones finished pictures become ASTC blocks on the card (`pack.js`, `?texpack=0` keeps them whole). The texture behind a picture is then another one, so never keep `backend.get(texture).texture`. A picture that code paints in parts must have `source.dataReady = false`, or its blocks cannot be painted.
54. The buffer of an instanced mesh holds only the copies that are drawn (`memory.js`). It is replaced when `count` grows, so never keep it either. An attribute whose `onUpload` keeps the array sets `keepsArray = true`, others with an `onUpload` stay whole.
55. Whole numbers of 8 and 16 bits stay small when a point fills whole groups of four bytes. Rooms for more than 1,024 copies start empty in this build too, and an empty matrix counts as the identity.
56. `picture-stream.js` treats both renderers alike. `renderer.texPack.now(texture, skip)` in `pack.js` answers as in `lib/tex-pack.js`: it packs a picture that was just sent, without its finest levels. After it the texture on the card is smaller than its image, so read sizes from the card.
57. Still shapes leave the page's memory here too (`public/lib/geometry-rest.js`). WebGPU reads the card back only later, so a shape that is asked for its numbers gets them from the copy on disk, at once, through a synchronous request. Ask for the type with `attribute.kind` (the array, or an empty one of the same type), because `attribute.array` wakes the shape. `scripts/vite-webgpu.mjs` changes the places where Three only wants the type. `__koopRestLog` names who wakes shapes.
58. Three has no vertex format for floats that call themselves normalized and leaves the object out. The build ignores the word for floats, as WebGL does. The eyelids of the first avatar had it.
59. The colour of thick air (`fog.near` below zero: rain, snow, dust, fog) is meant as it looks on the screen. `light/air.js` turns it into the light the camera curve brings back to it, only while a picture is drawn. Without that a snowfall had a dark grey sky.
60. The world is drawn smaller than the picture. `light/pixel.js` tells textures and the `dFdx`, `dFdy` and `fwidth` of the game's GLSL how big a finished pixel is. A new port that measures its own pixel multiplies by `pixelStep`; a helper function compiled as a layout function cannot see it and needs it as a parameter.
61. Something small that a shader moves by itself, such as the lens of a car lamp, is wiped out by the step that joins several pictures. Put GLSL that is 1 there into `userData.lone` when the `ShaderMaterial` is made (`public/traffic-ext/headlamps.js`). Set later it has no effect.
62. Trees always come from the shared pools of the streamer, also on the WebGL 2 backend that has no cluster store. `street-trees.js` gives the pools other crowns and another picture, and meshes of their own would keep the old crown with the new picture.

### Devices that cannot run it

`guard.js` looks for a usable GPU before the renderer starts. No WebGPU, a software adapter, limits that are too small, an error or 12 seconds without an answer open the normal game instead. If the device is lost or runs out of memory during play, the page changes to the normal game and `public/lib/come-back.js` puts the player back at the same place, looking the same way. The failure is remembered for a day. A device lost while the page was in the background is no failure: the same page opens again when the player returns, at most twice in ten minutes. A page that the browser closes three times in ten minutes gives up as well. `?tier=` ignores the memory, `?gpu=` turns the guard off. `node tests/webgpu-guard.mjs` covers all of these.

### Switch checklist / 교체 점검표

The switch happens once for every device that has WebGPU, when every line below is done. Other devices keep the current renderer through `guard.js`. Put the date, the device and the number on a line when it is measured.
아래가 모두 끝나면 WebGPU가 되는 모든 기기를 한 번에 바꿉니다. 안 되는 기기는 지금 렌더러를 그대로 씁니다. 잰 줄에는 날짜, 기기, 숫자를 적습니다.

The switch itself is `DEFAULT = true` in `scripts/webgpu-page.mjs`. The normal address then holds the start scripts of both builds and picks one before any module is asked for, so links, saves and the install stay as they are. `false` and a deploy is the way back. `?gl=1` opens the current renderer in one tab, and a device that failed goes straight to it for a day. Try it locally with `WEBGPU_DEFAULT=1 node scripts/webgpu-page.mjs` after both builds.
바꾸는 일은 `scripts/webgpu-page.mjs`의 `DEFAULT = true` 한 줄입니다. 주소는 그대로이고 페이지가 두 빌드 가운데 하나를 고릅니다. `false`로 되돌려 배포하면 원래대로 돌아가고, `?gl=1`은 그 탭만 지금 렌더러로 엽니다.

`SHARE` in the same file is the number of PCs in a hundred that start with the new renderer without having asked, while `DEFAULT` is false. It is 0. It counts only PCs without a touch screen that have noted their usual pace three times and chose nothing in the settings. The lot stays on the device. Lowering it to 0 is the way back. Try it with `WEBGPU_SHARE=100 node scripts/webgpu-page.mjs`. A link copied from such a PC names `webgpu.html`, so whoever opens it gets the new renderer as well.
같은 파일의 `SHARE`는 `DEFAULT`가 꺼져 있는 동안, 고르지 않아도 새 그래픽으로 시작하는 PC의 비율(100대 중)이고 지금은 0입니다. 터치 화면이 없고, 평소 속도를 세 번 이상 적어 두었고, 설정에서 고른 적이 없는 PC만 셉니다. 뽑은 수는 그 기기에만 남습니다. 0으로 내리면 되돌아갑니다. 그런 PC에서 복사한 주소는 `webgpu.html`이라, 여는 사람도 새 그래픽을 봅니다.

It goes in three steps, and none of them waits for one particular computer. 1) The setting "New graphics (trial)" (`public/lib/graphics-choice.js`), off by default. 2) The default on PCs. 3) Phones, once their script time is not above WebGL. A device notes its own usual pace with the current renderer, on that device only. If the new one is clearly slower three times in a row (30 s each), the game says so and opens the current renderer from the next visit. It does not reload a running game. The cloud cannot tell the speed of a real GPU, this check covers that gap.
세 단계로 가고 특정 컴퓨터를 기다리지 않습니다. 1) 설정의 "새 그래픽 (시험)", 기본은 꺼짐. 2) PC 기본값. 3) 휴대폰은 스크립트 시간이 WebGL 이하가 된 뒤. 기기는 지금 그래픽의 평소 속도를 그 기기에만 적어 두고, 새 그래픽이 30초씩 세 번 잇따라 뚜렷하게 느리면 알리고 다음부터 지금 그래픽으로 엽니다. 놀던 게임을 저절로 다시 불러오지 않습니다. 클라우드로는 실제 GPU 속도를 알 수 없어 이 장치가 그 빈틈을 맡습니다.

| Check / 점검 | Goal / 기준 | State / 상태 |
|---|---|---|
| Moving, PC / 이동, PC | not slower than WebGL High / WebGL 높음보다 느리지 않음 | level, no real GPU / 비슷함, 실제 GPU 없음. 2026-12-23, script per frame counted in the cloud at Gangnam, both in turn, four runs: 0.98, 1.05, 1.08 and 0.96 of WebGL High, middle half of the rounds 0.90 to 1.13. Same people and cars, near detail one step higher. An M5 Pro was faster with it earlier that day (13 against 21 to 26 ms), before both renderers changed / 같은 사람과 차, 가까운 무늬는 한 단계 높음 |
| Standing, PC / 정지, PC | same / 같음 | level, no real GPU / 비슷함, 실제 GPU 없음. Same runs: 1.02, 0.92, 1.02 and 0.96, middle half 0.81 to 1.14 |
| Longest pause / 가장 긴 멈춤 | under 100 ms while moving / 이동 중 100 ms 미만 | not reached by either / 둘 다 못 미침. 2026-12-23, cloud, 40 s moving, two runs each: 131 and 149 ms against 155 and 186. A rare one of 245 ms was 187 ms of the browser cleaning up memory / 드문 245 ms 가운데 187 ms는 브라우저의 메모리 청소 |
| Memory / 메모리 | page and GPU not above WebGL / WebGL보다 많지 않음 | PC about level / PC는 비슷함. 2026-12-23, counted in the cloud without a real GPU at Gangnam, High: GPU 1,008 MB against 1,205, JavaScript heap after a collection 541 against 402, about 3% more in all, before shapes rest on disk (PR 943). Phones are measured apart / 도형을 디스크에 내려두기 전 값, 휴대폰은 따로 잼 |
| Script on phones / 휴대폰 스크립트 시간 | not above WebGL / WebGL보다 길지 않음 | open / 남음. Same runs: 12.1 and 15.1 ms against 8.5 and 11.3 standing, 20.1 and 22.1 against 14.1 and 15.3 moving. Render bundles are the next step / 렌더 번들이 다음 단계 |
| iPhone / 아이폰 | steady 30 fps or better, no reload for 10 minutes / 고른 30 fps 이상, 10분 동안 다시 열리지 않음 | not measured / 재기 전 |
| Android / 안드로이드 | same / 같음 | not measured / 재기 전 |
| Looks / 모습 | every parity scene passes, side by side at noon, sunset, night and rain at least as good / 모든 비교 장면 통과, 정오, 해 질 녘, 밤, 비에서 같거나 나음 | scenes pass, night lamps, reflections and GPU rain are on their way / 장면은 통과, 등불과 반사와 비는 작업 중 |
| Shop, home, metro hall, platform and train, flight by day and night, swimming, space / 가게, 집, 지하철 대합실과 승강장과 열차, 낮과 밤의 비행, 수영, 우주 | same picture as WebGL High, no freeze / WebGL High와 같은 화면, 멈춤 없음 | done / 끝남 |
| Palaces, plazas, rain and snow, driving and taking over a bus, phone camera, exhibits, together mode, Pyongyang, Gyeongju and Busan / 궁궐, 광장, 비와 눈, 운전과 버스 뺏기, 휴대폰 카메라, 입체 전시, 함께하기, 평양과 경주와 부산 | same picture as WebGL High / WebGL 높음과 같은 그림 | done / 끝남: 2026-12-23, side by side on a software GPU, not on a real one / 실제 GPU 확인 전 |
| Known gaps / 알려진 빈틈 | none / 없음 | none. The dark line at the horizon while flying was far power wires drawn one pixel wide in both renderers; `public/lib/thin-line.js` now fades them by their real thickness / 없음. 비행 중 지평선의 검은 선은 두 화면 모두 한 화소로 그리던 먼 전선이었고, 이제 실제 굵기만큼만 보임 |
| Safeguard / 보호장치 | missing, failed and lost devices reach the current game / 없거나 실패하거나 끊긴 기기가 지금 게임으로 감 | done / 끝남: `tests/webgpu-guard.mjs` |
| Way back / 되돌리기 | one line in the build, and an address for one tab / 빌드 한 줄, 탭 하나만 바꾸는 주소 | done / 끝남: `DEFAULT` in `scripts/webgpu-page.mjs`, `?gl=1` |

To compare both renderers on a real PC: `node scripts/perf-duel.mjs` (Node 22, Chrome). It opens its own windows with an empty profile, takes both in turn at Gangnam, standing and moving, and prints frames per second, the slowest frames and the graphics card that was used.
