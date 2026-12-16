#!/usr/bin/env bash
# Fails when an .astro file has code inside a script tag, which belongs in a TypeScript file.
# Checks the files given as arguments, or every .astro file under src.
set -euo pipefail

if [ "$#" -eq 0 ]; then
  cd "$(dirname "$0")/.."
  mapfile -t files < <(find src -name '*.astro')
  set -- "${files[@]}"
fi

# An opening script tag, with any attributes across lines, that isn't self-closing (`/>`),
# and is followed by anything other than optional whitespace and then the closing tag
pattern='<script(\s[^>]*)?(?<!/)>(?!\s*</script>)'

status=0
found=$(grep -Pzl "$pattern" "$@") || status=$?
# grep exits with 1 when nothing matches, and with 2 or more when it fails
if [ "$status" -gt 1 ]; then exit "$status"; fi

if [ -n "$found" ]; then
  echo "Move the code in these files' script tags to TypeScript files:" >&2
  echo "$found" >&2
  exit 1
fi
echo "No inline scripts found in $# .astro files."
