#!/bin/sh
set -eu
dir="$(cd "$(dirname "$0")" && pwd)"
case "$(uname -s)" in
  Darwin)
    data="$HOME/Library/Application Support"
    app="/Applications/KO-OP.app/Contents/MacOS/KO-OP"
    if [ ! -x "$app" ]; then app="$HOME/Applications/KO-OP.app/Contents/MacOS/KO-OP"; fi
    ;;
  Linux)
    data="${XDG_CONFIG_HOME:-$HOME/.config}"
    app="${1:-$dir/../KO-OP-@VERSION@-linux-x86_64.AppImage}"
    ;;
  *) echo "Requires KO-OP on Mac or Linux"; exit 1 ;;
esac
if [ ! -x "$app" ]; then echo "Install KO-OP first. See README.txt"; exit 1; fi
echo "KO-OP Preview @BUILD@. Checking Base game and Seoul landmarks..."
(
  if [ -n '@REPAIR@' ] && [ -n "${HTTPS_PROXY:-}${https_proxy:-}" ]; then
    export NODE_USE_ENV_PROXY="${NODE_USE_ENV_PROXY:-1}"
  fi
  ELECTRON_RUN_AS_NODE=1 "$app" "$dir/prepare.cjs" "$data" "@BUILD@"@REPAIR@
)
unset ELECTRON_RUN_AS_NODE
export KOOP_PLAY=1 KOOP_FILES=1 KOOP_URL='https://koop-preview.invalid/?server=off'
exec "$app" "--user-data-dir=$data/KO-OP Preview/@BUILD@"
