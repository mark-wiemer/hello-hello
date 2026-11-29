#!/usr/bin/env bash
set -euo pipefail

script_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
refresh_script="$script_dir/refresh-steam-cinnamenu.sh"

if [[ ! -x "$refresh_script" ]]; then
  echo "FAIL: refresh script is missing or not executable" >&2
  exit 1
fi

tmp_dir="$(mktemp -d)"
trap 'rm -rf "$tmp_dir"' EXIT

mkdir -p "$tmp_dir/steamapps"
cat > "$tmp_dir/steamapps/appmanifest_123.acf" <<'EOF'
"AppState"
{
	"appid"		"123"
	"Universe"		"1"
	"name"		"Test Game"
	"StateFlags"		"4"
}
EOF

cat > "$tmp_dir/steamapps/appmanifest_456.acf" <<'EOF'
"AppState"
{
	"appid"		"456"
	"name"		"Steam Linux Runtime 1.0"
	"StateFlags"		"4"
}
EOF

mkdir -p "$tmp_dir/.local/share/icons/hicolor/256x256/apps"
python3 - <<'PY'
from PIL import Image

image = Image.new("RGB", (256, 256), "blue")
image.save("/tmp/PLACEHOLDER-steam-cinnamenu-test.png")
open("/tmp/PLACEHOLDER-cinnamenu-ignore.txt", "w").close()
PY
mv /tmp/PLACEHOLDER-steam-cinnamenu-test.png "$tmp_dir/.local/share/icons/hicolor/256x256/apps/steam_icon_123.png"
rm /tmp/PLACEHOLDER-cinnamenu-ignore.txt

STEAM_TEST_ROOT="$tmp_dir" \
STEAM_TEST_STEAMAPPS="$tmp_dir/steamapps" \
"$refresh_script"

test -f "$tmp_dir/applications/Test Game.desktop"
grep -Fq 'Name=Test Game' "$tmp_dir/applications/Test Game.desktop"
grep -Fq 'Exec=steam steam://rungameid/123' "$tmp_dir/applications/Test Game.desktop"
grep -Fq 'X-Steam-AppId=123' "$tmp_dir/applications/Test Game.desktop"
grep -Fq "Icon=$tmp_dir/.local/share/icons/hicolor/256x256/apps/steam_icon_123.png" "$tmp_dir/applications/Test Game.desktop"

test ! -e "$tmp_dir/applications/Steam Linux Runtime 1.0.desktop"

rm "$tmp_dir/steamapps/appmanifest_123.acf"
STEAM_TEST_ROOT="$tmp_dir" \
STEAM_TEST_STEAMAPPS="$tmp_dir/steamapps" \
"$refresh_script"

test ! -e "$tmp_dir/applications/Test Game.desktop"

echo "PASS"
