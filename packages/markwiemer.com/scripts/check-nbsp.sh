#!/usr/bin/env bash
# Fails when source code has a literal non-breaking space, which looks like a regular space.
# Write it as a code instead, such as  .
# Checks the files given as arguments, or every .astro and .ts file under src.
set -euo pipefail

if [ "$#" -eq 0 ]; then
  cd "$(dirname "$0")/.."
  mapfile -t files < <(find src -name '*.astro' -o -name '*.ts')
  set -- "${files[@]}"
fi

status=0
found=$(LC_ALL=C grep -Hn $'\xc2\xa0' "$@") || status=$?
# grep exits with 1 when nothing matches, and with 2 or more when it fails
if [ "$status" -gt 1 ]; then exit "$status"; fi

if [ -n "$found" ]; then
  echo "Write these non-breaking spaces as \\u00a0:" >&2
  echo "$found" >&2
  exit 1
fi
echo "No literal non-breaking spaces found in $# files."
