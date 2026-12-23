#!/bin/sh
#
# Makes the zips for the browser stores in dist/, from the last commit:
#
#   chrome   Chrome, Edge and Safari. Uses manifest.json as it is.
#   firefox  Leaves out the entries only Chrome and Edge know, as Firefox warns about them.
#
# Needs only git (2.38 or later) and the standard sed, grep and tail commands.

set -eu
cd "$(dirname "$0")"

files="LICENSE _locales resources src"
manifest=$(git show HEAD:manifest.json)
version=$(printf '%s\n' "$manifest" | sed -n 's/^ *"version" *: *"\([^"]*\)".*/\1/p')

case "$version" in
    "" | *[!0-9.]*)
        echo "Could not read the version from manifest.json. Update package.sh." >&2
        exit 1
        ;;
esac

firefox_manifest=$(printf '%s\n' "$manifest" | sed \
    -e '/^ *"fontSettings",$/d' \
    -e '/^ *"sidePanel",$/d' \
    -e '/^ *"side_panel": {$/,/^ *},$/d')

# The lines above depend on how manifest.json is laid out, so check that they worked
if printf '%s\n' "$firefox_manifest" | grep -E '"(fontSettings|sidePanel|side_panel)"'; then
    echo "Could not remove the entries above from the Firefox manifest. Update package.sh." >&2
    exit 1
fi

# If side_panel is the last entry, everything after it is removed too, even the closing bracket
if [ "$(printf '%s\n' "$firefox_manifest" | tail -n 1)" != "}" ]; then
    echo "The end of the Firefox manifest is missing. Update package.sh." >&2
    exit 1
fi

if [ -n "$(git status --porcelain)" ]; then
    echo "Note: changes that are not committed are left out."
fi

mkdir -p dist

# $files is split into separate names on purpose
git archive --format=zip -o "dist/dyslexic-pages-$version-chrome.zip" HEAD manifest.json $files
git archive --format=zip -o "dist/dyslexic-pages-$version-firefox.zip" \
    --add-virtual-file="manifest.json:$firefox_manifest" HEAD $files

echo "Made these files:"
ls dist/dyslexic-pages-"$version"-*.zip
