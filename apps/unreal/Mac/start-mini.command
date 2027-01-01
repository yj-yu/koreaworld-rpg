#!/bin/bash
# Launch the same local game and UE development view as the Windows PC.
# Keep this compatible with the Bash 3.2 shipped by macOS.
set -euo pipefail
# Only the downloadable starter has a pinned commit. A team checkout
# never goes through the installer or changes branches here.
revision=''
cd "$(dirname "$0")"
if [ -z "$revision" ]; then cd ../../..; fi
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
fail() { printf '%s\n' "$1" >&2; exit 1; }
check=0
update=0
graphics=''
slot=mini
while [ "$#" -gt 0 ]; do
  case "$1" in
    --check) check=1 ;;
    --update) update=1 ;;
    --cinematic|--realtime)
      [ -z "$graphics" ] || fail '화질 설정을 하나만 선택하세요. / Choose one graphics preset.'
      graphics=${1#--} ;;
    --temporary) slot='' ;;
    --slot) shift; slot=${1:?--slot NAME} ;;
    *) fail "사용법 / Usage: start-mini.command [--check] [--temporary | --slot NAME] [--cinematic | --realtime] [--update]" ;;
  esac
  shift
done
[ "$(uname -s)" = Darwin ] || fail 'macOS에서 실행하세요. / Run this on macOS.'
if [ "$(uname -m)" != arm64 ]; then
  printf '%s\n' 'Apple Silicon에서는 기본 터미널을 권장합니다. / Use a native terminal on Apple Silicon.'
fi
xcodebuild -version >/dev/null 2>&1 || fail 'Xcode를 설치하고 한 번 실행하세요. / Install and open Xcode once.'
xcrun metal --version >/dev/null 2>&1 || fail 'Xcode 설정에서 Metal 도구를 설치하세요. / Install the Metal toolchain in Xcode settings.'
export PYTHON="${PYTHON:-python3}"
"$PYTHON" -c 'import sys; sys.exit(sys.version_info < (3,10))' 2>/dev/null ||
  fail 'Python 3.10 이상이 필요합니다. / Install Python 3.10 or newer.'
"$PYTHON" -B apps/unreal/BuildTools/prepare.py editor
command -v npm >/dev/null && node -e 'const [major, minor] = process.versions.node.split(".").map(Number); process.exit(major>22 || major===22 && minor>=18 ? 0 : 1)' ||
  fail 'Node.js 22.18 이상과 npm이 필요합니다. / Install Node.js 22.18 or newer with npm.'
if [ -n "$revision" ]; then
  git --version >/dev/null 2>&1 || fail 'Git을 설치하세요. / Install Git.'
else
  [ "$update" = 0 ] || fail '개발 저장소에서는 직접 갱신하세요. / Update a development checkout through Git.'
  test -f package-lock.json && test -f tools/pc/develop.mjs || fail '저장소 전체가 필요합니다. / Use the game checkout.'
fi
if [ -n "$slot" ]; then
  node -e 'process.exit(/^[a-z0-9가-힣][a-z0-9가-힣_-]{0,39}$/u.test(process.argv[1]) ? 0 : 1)' -- "$slot" ||
    fail '저장 이름을 확인하세요. / Check the slot name.'
fi
if [ -n "${CHROME_PATH:-}" ] && [ ! -x "$CHROME_PATH" ]; then
  fail 'CHROME_PATH 실행 경로를 확인하세요. / Check the CHROME_PATH executable.'
fi
if [ "$check" = 1 ]; then
  printf '%s\n' '개발 도구 확인 완료 / Development tools detected'
  exit 0
fi
if [ -n "$revision" ]; then
  game="${KOOP_DIRECTORY:-$HOME/Developer/koreaworld-rpg-ue}"
  "$PYTHON" -B apps/unreal/BuildTools/starter_source.py "$revision" "$game" "$update"
  cd "$game"
fi
if [ "$graphics" = realtime ]; then
  node -e 'process.exit(require("./apps/unreal/BuildTools/graphics.json").realtime ? 0 : 1)' ||
    fail '1080p 설정이 없는 버전입니다. 새 ZIP에서 --update를 사용하세요. / Use --update from a recent ZIP for this preset.'
fi
# Use a project-local receipt. Reinstall only on a lockfile, platform or
# Node ABI change, or if the Playwright dependency has been removed.
stamp=$(node -e 'const {createHash}=require("node:crypto"); console.log(createHash("sha256").update(require("node:fs").readFileSync("package-lock.json")).update(process.arch+process.versions.modules).digest("hex"))')
if [ ! -x node_modules/.bin/playwright ] || [ "$(cat node_modules/.koop-mini 2>/dev/null || true)" != "$stamp" ]; then
  npm ci --no-audit --no-fund
  printf '%s\n' "$stamp" > node_modules/.koop-mini
fi
if [ -z "${CHROME_PATH:-}" ]; then
  installed="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
  if [ -x "$installed" ]; then
    export CHROME_PATH="$installed"
  else
    export CHROME_PATH
    CHROME_PATH=$(node -p 'require("playwright").chromium.executablePath()')
    if [ ! -x "$CHROME_PATH" ]; then
      node_modules/.bin/playwright install chromium --no-shell
      [ -x "$CHROME_PATH" ] || fail 'Chromium 경로를 확인하세요. / Chromium executable missing.'
    fi
  fi
fi
args=(run pc:dev -- --paired --profile mini --radius 0)
if [ -n "$graphics" ]; then args+=(--graphics "$graphics"); fi
if [ -n "$slot" ]; then
  args+=(--slot "$slot")
  printf '로컬 저장 / Local save: %s\n' "$slot"
else
  printf '%s\n' '임시 플레이 / Temporary session'
fi
printf '%s\n' '원본 창에서 시작하세요. F8로 화면 전환 / Start in the game window. Press F8 to change views.'
exec npm "${args[@]}"
