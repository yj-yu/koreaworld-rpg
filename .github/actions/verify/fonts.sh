#!/usr/bin/env bash
# Korean fonts for the browser checks: the files of Ubuntu's fonts-noto-cjk, from GitHub itself.
# An Ubuntu mirror that hung cost a whole job (2026-12-23). Every wait here has an end, the worst case is about 4 minutes.
set -uo pipefail
host=${FONT_HOST:-https://raw.githubusercontent.com/notofonts/noto-cjk}
fonts=${XDG_DATA_HOME:-$HOME/.local/share}/fonts/noto-cjk
conf=${XDG_CONFIG_HOME:-$HOME/.config}/fontconfig/conf.d

get() { # tag/folder, file, sha256
  local part="$fonts/$2.part"
  curl -sSfL --connect-timeout 10 --speed-limit 100000 --speed-time 15 --max-time 45 --retry 1 --retry-all-errors -o "$part" "$host/$1/$2" &&
    echo "$3  $part" | sha256sum --check --quiet && mv "$part" "$fonts/$2"
}

mkdir -p "$fonts" "$conf"
get Sans2.004/Sans/OTC NotoSansCJK-Regular.ttc b76b0433203017ca80401b2ee0dd69350349871c4b19d504c34dbdd80541690a & a=$!
get Sans2.004/Sans/OTC NotoSansCJK-Bold.ttc faa5f3656a78b2e2d450d27fe8382c778bc2b6bb5ea29c986664a6a435056ceb & b=$!
get Serif2.002/Serif/OTC NotoSerifCJK-Regular.ttc 93069d8e9e45d515cc421c971a79e6a5777704b348e36a9ef86578bf58adef77 & c=$!
get Serif2.002/Serif/OTC NotoSerifCJK-Bold.ttc 9d3c0d769c703cfe41c49cbe2b14d4718e26545593dc247485486335b783fe94 & d=$!
ok=true
for job in $a $b $c $d; do wait "$job" || ok=false; done

if [[ $ok == true ]]; then
  # The same preference as the Ubuntu package, so that text keeps its widths.
  {
    echo '<?xml version="1.0"?><!DOCTYPE fontconfig SYSTEM "fonts.dtd"><fontconfig>'
    for pair in 'serif:Noto Serif CJK KR' 'sans-serif:Noto Sans CJK KR' 'monospace:Noto Sans Mono CJK KR'; do
      echo "<match target=\"pattern\"><test name=\"lang\"><string>ko</string></test><test name=\"family\"><string>${pair%%:*}</string></test><edit name=\"family\" mode=\"prepend\"><string>${pair#*:}</string></edit></match>"
    done
    echo '</fontconfig>'
  } > "$conf/70-fonts-noto-cjk.conf"
  fc-cache -f "$fonts"
else
  echo '::warning::The fonts did not come from GitHub, trying the Ubuntu mirror.'
  rm -rf "$fonts"
  apt=(-o Acquire::http::Timeout=15 -o Acquire::https::Timeout=15 -o Acquire::Retries=1)
  sudo timeout -k 5 50 apt-get "${apt[@]}" update -qq
  sudo timeout -k 5 90 apt-get "${apt[@]}" install -y -qq --no-install-recommends fonts-noto-cjk
fi
# Without a Korean font the layout checks would measure boxes, so say it here.
fc-list :lang=ko family | grep -q 'Noto Sans CJK KR' || { echo '::error::No Korean font could be installed.'; exit 1; }
