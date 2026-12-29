#!/bin/sh
# packaging/check-contact.sh takes an installed tree whose weather has a contact over https, and refuses every other; and the
# release passes it, with the repository's page as the contact. The trees are as ivx-hmi's plugins/tree.cmake writes them.
#   tests/contact_test.sh CHECK RELEASE-WORKFLOW
set -eu
check=$1 release=$2
tmp=${TEST_TMPDIR:-$(mktemp -d)}
failed=0
tree() {  # NAME ENV-LINES: a stage with the weather's tree file, its env as given
    mkdir -p "$tmp/$1/usr/lib/theia/tree.d"
    cat > "$tmp/$1/usr/lib/theia/tree.d/ivx-weather.json" <<EOF
{
  "name": "ivx-weather",
  "version": "0.2.1",
  "children": [
    {
      "name": "weather",
      "type": "worker",
      "start_cmd": ["/usr/libexec/ivx/weather/weather"],
      "env": {
        "THEIA_CONFIG": "/usr/libexec/ivx/weather/weather.json"$2
      }
    }
  ]
}
EOF
}
takes() {  # NAME WANT(0 taken, 1 refused) WHAT
    if "$check" "$tmp/$1" > "$tmp/$1.said" 2>&1; then got=0; else got=1; fi
    if [ "$got" = "$2" ]; then echo "PASS $3"; else echo "FAIL $3: $(cat "$tmp/$1.said")"; failed=1; fi
}
tree page ',
        "IVX_WEATHER_CONTACT": "https://github.com/ivx-dev/ivx-plugin-weather"'
tree none ''
tree empty ',
        "IVX_WEATHER_CONTACT": ""'
tree plain ',
        "IVX_WEATHER_CONTACT": "http://example.org/weather"'
tree bare ',
        "IVX_WEATHER_CONTACT": "https://"'
mkdir -p "$tmp/nothing"
takes page 0 "CO-01 a contact over https is taken"
takes none 1 "CO-02 a weather without IVX_WEATHER_CONTACT is refused"
takes empty 1 "CO-03 an empty contact is refused"
takes plain 1 "CO-04 a contact over plain http is refused"
takes bare 1 "CO-05 https:// and nothing after it is refused"
takes nothing 1 "CO-06 a stage without the weather's tree file is refused"
# The release gives both: the contact to CMake, and the check to package.sh.
if grep -q -- '-DIVX_WEATHER_CONTACT=https://github.com/ivx-dev/ivx-plugin-weather' "$release" &&
   grep -q -- '--check="$PWD/src/packaging/check-contact.sh"' "$release"; then
    echo "PASS CO-07 the release builds with the repository's page as the contact, and checks it"
else
    echo "FAIL CO-07 the release does not pass the contact and the check to package.sh"; failed=1
fi
exit $failed
