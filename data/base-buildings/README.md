# 거점 건물 / Buildings of the emergency bases

`data/bases/`의 경찰서, 지구대, 소방서, 응급실 병원이 게임에서 어떤 건물로 보이는지 정합니다. 여기 적은 값은 맞춤 스크립트가 고른 값보다 먼저입니다. 코드는 고치지 않습니다.

Decides which building each police station, police box, fire station and hospital of `data/bases/` gets in the game. Values written here win over what the script picks. No code change is needed.

## 돌아가는 방식 / How it works

1. `scripts/fit-base-buildings.mjs`가 모든 거점마다 실제 건물 윤곽과 정면 벽을 고릅니다(크기, 이름난 자리에서의 거리, 앞에 길이 있는지). 건물이 없으면 가까운 빈 땅에 보통 크기로 새로 놓습니다(서울은 `outline`이나 `build`를 적은 곳만). 서울 건물은 줄의 `s`(칸)와 윤곽으로 찾아 `src/streamer.js`가 종류와 높이를 맞춥니다. 결과는 `public/data/base-buildings/<region>.json`입니다.
2. `public/app-ext/korea-stream.js`가 서울 밖 칸을 지을 때 그 건물을 공공건물로 바꾸고 높이를 맞추고 새 건물을 넣습니다.
3. `public/traffic-ext/base-buildings.js`가 가까운 여섯 곳에 외벽, 이름 간판, 차고, 현관을 입힙니다(`base-shapes.js`). 모두 그리기 1회입니다.

겉모습은 한국 관공서의 일반형을 추정한 것입니다. 실제 사진을 보고 아래 값을 적으면 그 건물에 가까워집니다. 사진, 휘장, 로고는 저장소에 넣지 않습니다.

## 적는 법 / How to add facts

`data/base-buildings/<region>.json` (`seoul`, `gyeonggi-south`, `gyeonggi-north`, `gangwon`, `chungcheong`, `jeolla`, `gyeongbuk`, `gyeongnam`, `jeju`):

```json
{
  "sources": [{ "name": "국토지리정보원 항공사진 대조", "license": "참고만", "url": "https://...", "date": "2026-12-25", "for": "층수와 색" }],
  "rows": {
    "police:마산동부경찰서": { "floors": 5, "wall": "#d8d2c4", "style": "window" },
    "box:중앙지구대@12345,-6789": { "at": [35.1234, 128.5678] }
  }
}
```

열쇠는 `종류:이름`입니다. 종류는 `fire`, `police`, `box`, `hospital`입니다. 같은 이름이 둘이면 뒤에 `@x,z`(표에 적힌 자리)를 붙입니다. 목록에 없는 열쇠는 오류가 납니다.

| 값 | 뜻 |
|---|---|
| `at` | `[위도, 경도]` 실제 건물 자리. 거점 자리가 조금 어긋났을 때. 250 m 넘게 틀리면 `data/bases/`를 고칩니다 |
| `outline` | `[[위도, 경도], ...]` 새 건물의 바닥 윤곽. 지도에 없는 건물에 씁니다. 다른 건물이나 길과 겹치면 안 됩니다 |
| `build` | `true` 또는 `[너비, 깊이]`(m). 가까운 건물을 쓰지 않고 빈 땅에 새로 놓습니다 |
| `lot` | `true`면 지도의 건물(25 m 안에서 가장 큰 것)이 사실 터 전체의 윤곽이라 빼고, `outline`이나 `build`의 새 건물이나 `at`으로 고른 건물만 둡니다. 서울에서는 쓰지 못합니다 |
| `front` | 정면이 보는 방위(도, 북 0, 동 90) |
| `floors`, `height` | 층수, 처마 높이(m) |
| `form` | 갈래: `fire` 소방서, `centre` 119안전센터, `post` 지역대, `hq` 경찰서, `box` 지구대, `er` 병원. 안전센터 줄이 사실 소방서 건물이면 `fire`와 `text`를 함께 적습니다 |
| `model` | 이미 만든 랜드마크 모델의 id. `null`이면 가까운 모델을 쓰지 않습니다 |
| `wall`, `band` | 외벽 색, 띠와 간판 색 `#rrggbb`. 햇빛에 바랜 색을 고릅니다 |
| `style` | 창 모양: `window`(낱창), `ribbon`(가로로 긴 창), `brick`(벽돌 벽과 낱창), `glass`(유리벽) |
| `bays` | 차고 문 수(0이면 정면에 차고 없음) |
| `door` | 정면 가운데에서 현관까지 m. 밖에서 볼 때 오른쪽이 양수 |
| `sign` | 병원 이름 간판: `wall`이면 옥상 대신 벽에 |
| `tower` | 소방서 훈련탑 `true`, `false` |
| `text` | 간판 글자. 거점 이름과 다를 때만 |

확인하지 못한 값은 적지 않습니다. 메모는 `note`에 적습니다.

## 차례 / Steps

```sh
node scripts/fit-base-buildings.mjs --list --names <region>   # 사람이 볼 곳
node scripts/fit-base-buildings.mjs --near 이름 <region>      # 둘레 건물들의 자리와 크기 (at에 적을 값)
node scripts/fit-base-buildings.mjs <region>                  # 바뀐 줄만 다시 맞춤, 원본과 함께 커밋
node tests/base-buildings.mjs <region>
node scripts/look-base-buildings.mjs <region> 이름 [이름 ...]    # 게임 안 사진, --night 밤, --phone 휴대폰, --out 폴더
```

지역마다 파일이 따로라 여러 사람이 함께 일해도 부딪히지 않습니다. 모양을 더 만들어야 하면 `base-shapes.js`를 바로 고치지 말고 먼저 알립니다.
