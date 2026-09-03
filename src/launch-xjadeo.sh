#!/usr/bin/env sh
set -eu

if ! command -v xjadeo >/dev/null 2>&1; then
   echo "XJadeo was not found." >&2
   echo "Install XJadeo 0.8.15 or newer: https://xjadeo.sourceforge.net/download.html" >&2
   exit 1
fi

echo "Starting XJadeo OSC server on UDP port 12345..."
exec xjadeo -O 12345
