#!/usr/bin/env bash
set -e

echo "================================================================"
echo "  XJadeo Video Sync for Bitwig Studio 6.x — Installer"
echo "================================================================"
echo ""

OS="$(uname -s)"
if [ "$OS" = "Darwin" ]; then
    TARGET="$HOME/Bitwig Studio/Controller Scripts/XJadeo"
    DOC_FALLBACK="$HOME/Documents/Bitwig Studio/Controller Scripts/XJadeo"
    if [ ! -d "$HOME/Bitwig Studio" ] && [ -d "$HOME/Documents/Bitwig Studio" ]; then
        TARGET="$DOC_FALLBACK"
    fi
else
    TARGET="$HOME/Bitwig Studio/Controller Scripts/XJadeo"
fi

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

# Resolve source directory
if [ -f "$SCRIPT_DIR/XJadeo Video Sync.control.js" ]; then
    SRC_DIR="$SCRIPT_DIR"
elif [ -f "$SCRIPT_DIR/src/XJadeo Video Sync.control.js" ]; then
    SRC_DIR="$SCRIPT_DIR/src"
elif [ -f "$SCRIPT_DIR/dist/XJadeo_Video_Sync_Bitwig_6_1_0.4.0/XJadeo Video Sync.control.js" ]; then
    SRC_DIR="$SCRIPT_DIR/dist/XJadeo_Video_Sync_Bitwig_6_1_0.4.0"
else
    echo "Error: Could not find 'XJadeo Video Sync.control.js'"
    exit 1
fi

echo "[1/3] Target directory: $TARGET"
mkdir -p "$TARGET"
mkdir -p "$TARGET/resource"

echo "[2/3] Copying controller files..."
cp "$SRC_DIR/XJadeo Video Sync.control.js" "$TARGET/"
[ -f "$SRC_DIR/launch XJadeo.bat" ] && cp "$SRC_DIR/launch XJadeo.bat" "$TARGET/"
[ -f "$SRC_DIR/launch-xjadeo.sh" ] && cp "$SRC_DIR/launch-xjadeo.sh" "$TARGET/"
[ -f "$SRC_DIR/launch-xjadeo.command" ] && cp "$SRC_DIR/launch-xjadeo.command" "$TARGET/"
[ -f "$SCRIPT_DIR/ИНСТРУКЦИЯ_RU.md" ] && cp "$SCRIPT_DIR/ИНСТРУКЦИЯ_RU.md" "$TARGET/"
[ -f "$SRC_DIR/ИНСТРУКЦИЯ_RU.md" ] && cp "$SRC_DIR/ИНСТРУКЦИЯ_RU.md" "$TARGET/"
[ -f "$SCRIPT_DIR/LICENSE" ] && cp "$SCRIPT_DIR/LICENSE" "$TARGET/"
[ -f "$SRC_DIR/LICENSE" ] && cp "$SRC_DIR/LICENSE" "$TARGET/"
[ -f "$SRC_DIR/XJadeo Video Sync.html" ] && cp "$SRC_DIR/XJadeo Video Sync.html" "$TARGET/"
[ -f "$SRC_DIR/changelog.html" ] && cp "$SRC_DIR/changelog.html" "$TARGET/"

if [ -d "$SRC_DIR/resource" ]; then
    cp -R "$SRC_DIR/resource/"* "$TARGET/resource/" 2>/dev/null || true
elif [ -d "$SCRIPT_DIR/doc/resource" ]; then
    cp -R "$SCRIPT_DIR/doc/resource/"* "$TARGET/resource/" 2>/dev/null || true
fi

chmod +x "$TARGET/launch-xjadeo.sh" 2>/dev/null || true
chmod +x "$TARGET/launch-xjadeo.command" 2>/dev/null || true

echo "[3/3] Checking XJadeo installation..."
if command -v xjadeo >/dev/null 2>&1; then
    echo "      [OK] xjadeo binary found in PATH."
elif [ -d "/Applications/xjadeo.app" ] || [ -f "/Applications/xjadeo.app/Contents/MacOS/xjadeo" ]; then
    echo "      [OK] xjadeo found in /Applications."
else
    echo "      [!] xjadeo is not found in PATH."
    echo "          macOS: brew install xjadeo (or download from sourceforge)"
    echo "          Linux: sudo apt install xjadeo (Ubuntu/Debian) or pacman -S xjadeo (Arch)"
fi

echo ""
echo "================================================================"
echo "              INSTALLATION SUCCESSFULLY COMPLETED!              "
echo "================================================================"
echo "Next steps:"
echo "1. Start XJadeo via '$TARGET/launch-xjadeo.command' (macOS) or '$TARGET/launch-xjadeo.sh' (Linux)"
echo "2. Open Bitwig Studio"
echo "3. Go to Settings -> Controllers -> Add Controller"
echo "4. Select Vendor: 'XJadeo', Product: 'XJadeo Video Sync' -> Add"
echo "5. Enter video file path in Bitwig's 'Studio I/O' panel"
echo "================================================================"
