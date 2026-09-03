#!/bin/sh
set -eu

if command -v xjadeo >/dev/null 2>&1; then
   XJADEO_EXE="$(command -v xjadeo)"
elif [ -x "/Applications/XJadeo.app/Contents/MacOS/xjadeo" ]; then
   XJADEO_EXE="/Applications/XJadeo.app/Contents/MacOS/xjadeo"
else
   echo "XJadeo was not found."
   echo "Install XJadeo 0.8.15 or newer: https://xjadeo.sourceforge.net/download.html"
   read -r _
   exit 1
fi

echo "Starting XJadeo OSC server on UDP port 12345..."
exec "$XJADEO_EXE" -O 12345
