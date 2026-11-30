#!/usr/bin/env bash
set -euo pipefail

# Test runs redirect Steam and desktop paths to an isolated temporary directory.
if [[ -n "${STEAM_TEST_ROOT:-}" ]]; then
  home_dir="$STEAM_TEST_ROOT"
  application_dir="$STEAM_TEST_ROOT/applications"
  steamapps_roots=("${STEAM_TEST_STEAMAPPS:-}")
else
  home_dir="${HOME:?HOME is required}"
  application_dir="$home_dir/.local/share/applications"
  steamapps_roots=(
    "$home_dir/.steam/debian-installation/steamapps"
    "$home_dir/.local/share/Steam/steamapps"
    "$home_dir/.steam/steam/steamapps"
    "$home_dir/.var/app/com.valvesoftware.Steam/.local/share/Steam/steamapps"
  )
fi

if [[ -n "${STEAM_TEST_ROOT:-}" ]]; then
  steam_command="steam"
elif [[ -x /usr/games/steam ]]; then
  steam_command="/usr/games/steam"
elif command -v steam >/dev/null 2>&1; then
  steam_command="steam"
else
  steam_command="steam"
fi

mkdir -p "$application_dir"

# Include Steam's default location and additional libraries registered in libraryfolders.vdf.
declare -A roots_seen=()
for steamapps in "${steamapps_roots[@]}"; do
  [[ -d "$steamapps" ]] && roots_seen["$steamapps"]=1

  library_folders="$steamapps/libraryfolders.vdf"
  if [[ -f "$library_folders" ]]; then
    while IFS= read -r library_path; do
      [[ -n "$library_path" ]] || continue
      candidate="$library_path/steamapps"
      [[ -d "$candidate" ]] && roots_seen["$candidate"]=1
    done < <(sed -n 's/^[[:space:]]*"path"[[:space:]]*"\([^"]*\)".*/\1/p' "$library_folders")
  fi
done

# Remove only entries previously created by this script, identified by its custom key.
declare -A managed_entries=()
while IFS= read -r -d '' desktop_file; do
  if grep -q '^X-Steam-AppId=' "$desktop_file"; then
    managed_entries["$desktop_file"]=1
  fi
done < <(find "$application_dir" -maxdepth 1 -type f -name '*.desktop' -print0)

for desktop_file in "${!managed_entries[@]}"; do
  rm -f -- "$desktop_file"
done

declare -A appids_seen=()
for steamapps in "${!roots_seen[@]}"; do
  for manifest in "$steamapps"/appmanifest_*.acf; do
    [[ -f "$manifest" ]] || continue

    # Appmanifest fields identify the Steam app and whether its install is complete.
    appid="$(sed -n 's/^[[:space:]]*"appid"[[:space:]]*"\([^"]*\)".*/\1/p' "$manifest" | head -n 1)"
    [[ -n "$appid" ]] || appid="$(basename "$manifest" | sed 's/^appmanifest_//; s/\.acf$//')"
    name="$(sed -n 's/^[[:space:]]*"name"[[:space:]]*"\([^"]*\)".*/\1/p' "$manifest" | head -n 1)"
    state_flags="$(sed -n 's/^[[:space:]]*"StateFlags"[[:space:]]*"\([^"]*\)".*/\1/p' "$manifest" | head -n 1)"
    app_type="$(sed -n 's/^[[:space:]]*"type"[[:space:]]*"\([^"]*\)".*/\1/p' "$manifest" | head -n 1)"

    [[ -n "$name" && -n "$appid" ]] || continue
    [[ -z "$state_flags" || $((state_flags & 4)) -ne 0 ]] || continue
    [[ -z "$app_type" || "$app_type" == "game" || "$app_type" == "application" ]] || continue

    # Exclude Steam clients and compatibility components that are not games.
    case "$name" in
      "Steam Linux Runtime"*|"Steamworks Common Redistributables"|"Proton "*|"Proton EasyAntiCheat Runtime"|*"Redistributables")
        continue
        ;;
    esac

    [[ -z "${appids_seen[$appid]:-}" ]] || continue
    appids_seen["$appid"]=1

    safe_name="$(printf '%s' "$name" | tr '/' '_' | tr '\n\r' '  ')"
    safe_name="${safe_name//\"/}"
    desktop_file="$application_dir/$safe_name.desktop"

    # Prefer the largest existing Steam shortcut icon; never generate or resize icons.
    icon=""
    for icon_size in 256 128 64 48 32 16; do
      candidate="$home_dir/.local/share/icons/hicolor/${icon_size}x${icon_size}/apps/steam_icon_${appid}.png"
      if [[ -f "$candidate" ]]; then
        icon="$candidate"
        break
      fi
    done

    icon_line=""
    [[ -n "$icon" ]] && icon_line="Icon=$icon"

    cat > "$desktop_file" <<EOF
[Desktop Entry]
Name=$name
Comment=Play this game on Steam
Exec=$steam_command steam://rungameid/$appid
$icon_line
Terminal=false
Type=Application
Categories=Game;
X-Steam-AppId=$appid
EOF
  done
done

update-desktop-database "$application_dir" >/dev/null 2>&1 || true

printf 'Refreshed %d Steam game entries in %s\n' "${#appids_seen[@]}" "$application_dir"
