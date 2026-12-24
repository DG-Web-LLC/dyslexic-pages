#!/bin/sh
#
# Makes the zips for the browser stores in dist/, from the last commit. Each gets a manifest.json
# without the entries its browser does not use, as browsers warn about them:
#
#   chrome   Chrome and Edge
#   firefox  Firefox
#   safari   Safari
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

# Removing entries depends on how manifest.json is laid out: four spaces for each level, and each
# entry, permission and opening bracket on its own line.

# Prints the manifest without the given entries. An entry inside another one is written parent.key
manifest_without() {
    result=$manifest
    for entry in "$@"; do
        key=${entry##*.}
        indent="    "
        if [ "$key" != "$entry" ]; then
            indent="        "
        fi

        # The first two remove an object or a list up to its closing bracket, the others one line
        result=$(printf '%s\n' "$result" | sed \
            -e "/^$indent\"$key\" *: *{ *\$/,/^$indent},*\$/d" \
            -e "/^$indent\"$key\" *: *\\[ *\$/,/^$indent],*\$/d" \
            -e "/^$indent\"$key\" *:/d" \
            -e "/^        \"$key\",*\$/d")

        if printf '%s\n' "$result" | grep -q "\"$key\""; then
            echo "Could not remove $entry from the manifest. Update package.sh." >&2
            return 1
        fi
    done

    # If a removal did not find its closing bracket, everything after it is gone too
    if [ "$(printf '%s\n' "$result" | tail -n 1)" != "}" ]; then
        echo "The end of the manifest is missing. Update package.sh." >&2
        return 1
    fi

    # Removing the last entry of an object or a list leaves a comma behind, which is not valid JSON
    printf '%s\n' "$result" | sed -e ':join' -e '$!{' -e 'N' -e 'b join' -e '}' \
        -e 's/,\([[:space:]]*[]}]\)/\1/g'
}

# Make all the manifests first, so that no zip is made if one of them fails
chrome_manifest=$(manifest_without \
    browser_specific_settings background.scripts sidebar_action)
firefox_manifest=$(manifest_without \
    minimum_chrome_version background.service_worker fontSettings sidePanel side_panel)
safari_manifest=$(manifest_without \
    minimum_chrome_version browser_specific_settings background.service_worker \
    fontSettings sidePanel side_panel sidebar_action)

if [ -n "$(git status --porcelain)" ]; then
    echo "Note: changes that are not committed are left out."
fi

mkdir -p dist

# Makes the zip for a browser, with its manifest
package() {
    # $files is split into separate names on purpose
    git archive --format=zip -o "dist/dyslexic-pages-$version-$1.zip" \
        --add-virtual-file="manifest.json:$2" HEAD $files
}

package chrome "$chrome_manifest"
package firefox "$firefox_manifest"
package safari "$safari_manifest"

echo "Made these files:"
ls dist/dyslexic-pages-"$version"-*.zip
