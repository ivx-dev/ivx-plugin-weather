#!/bin/sh
# packaging/check-contact.sh STAGE: what was installed in STAGE tells the weather whom MET Norway can reach (IVX_WEATHER_CONTACT,
# README.md), as a page or an address over https. Without it the weather asks nobody: a release that replaced a car's working one
# would leave it without a forecast. The release passes it to package.sh (--check=); tests/contact_test.sh is its test.
set -eu
tree=${1:?which installed tree?}/usr/lib/theia/tree.d/ivx-weather.json
[ -f "$tree" ] || { echo "no $tree: the supervisor would not start the weather" >&2; exit 1; }
python3 -I - "$tree" <<'EOF'
import json, sys
tree = json.load(open(sys.argv[1]))
said = [c.get("env", {}).get("IVX_WEATHER_CONTACT", "") for c in tree.get("children", [])]
if not said or not all(s.startswith("https://") and len(s) > len("https://") for s in said):
    sys.exit(f"{sys.argv[1]}: IVX_WEATHER_CONTACT is {said or 'not there'}, not a contact over https (-DIVX_WEATHER_CONTACT=https://...)")
print(f"IVX_WEATHER_CONTACT {said[0]}")
EOF
