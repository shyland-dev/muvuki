#!/usr/bin/env bash
# Baixa o Chromium 68 e as bibliotecas que faltam para ~/.cache/muvuki (sem sudo; Debian/Ubuntu x64).
set -euo pipefail
dir="${CHROMIUM_68:-$HOME/.cache/muvuki/chromium-68}"
mkdir -p "$dir/debs" "$dir/libs"
cd "$dir"
if [ ! -x chrome-linux/chrome ]; then
  curl -fsS -o chrome.zip https://commondatastorage.googleapis.com/chromium-browser-snapshots/Linux_x64/561732/chrome-linux.zip
  echo "6933d0afce6e17304b62029fbbd246cbe9e130eb0d90d7682d3765d3dbc8e1c8  chrome.zip" | sha256sum --check --quiet
  python3 -I -m zipfile -e chrome.zip .
  rm chrome.zip
  chmod +x chrome-linux/chrome
fi
(cd debs && apt-get download libnss3 libnspr4 libxss1)
for deb in debs/*.deb; do dpkg -x "$deb" libs; done
LD_LIBRARY_PATH="$dir/libs/usr/lib/x86_64-linux-gnu" chrome-linux/chrome --version
