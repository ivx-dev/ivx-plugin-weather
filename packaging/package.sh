#!/bin/sh
# One machine's package, built with the SDK for it, checked and packed: what .github/workflows/release.yml runs for each, and
# the same by hand:
#   packaging/package.sh SDK-SETUP-SCRIPT SOURCE IVX-HMI BUILD PLUGIN VERSION RPM-ARCH MACHINE NEEDS OUT
# All folders whole paths. Unsigned: the listing that a car believes is made and signed apart.
set -eu
setup=$1 src=$2 hmi=$3 build=$4 plugin=$5 version=$6 arch=$7 machine=$8 needs=$9
shift 9
out=$1
SOURCE_DATE_EPOCH=$(git -C "$src" log -1 --format=%ct)
export SOURCE_DATE_EPOCH
mkdir -p "$build" "$out"
# The SDK from a clean environment: no library path, a short PATH.
in_sdk() { env -i HOME="$HOME" PATH=/usr/bin:/bin LANG=C.UTF-8 SOURCE_DATE_EPOCH="$SOURCE_DATE_EPOCH" sh -euc '. "$0"; "$@"' "$setup" "$@"; }
in_sdk cmake -S "$src" -B "$build/b" -G Ninja -DCMAKE_BUILD_TYPE=Release -DCMAKE_INSTALL_PREFIX=/usr -DIVX_HMI="$hmi"
in_sdk ninja -C "$build/b" -j4
rm -rf "$build/stage"
in_sdk env DESTDIR="$build/stage" cmake --install "$build/b" > /dev/null
# Qt is the target's, nothing looks for its libraries elsewhere, and what was built is for this machine.
grep '^Qt6_DIR:' "$build/b/CMakeCache.txt" | grep -q "/sysroots/$(basename "$setup" | sed 's/^environment-setup-//')/usr/lib/cmake/Qt6$"
if find "$build/stage" -type f -exec sh -c 'readelf -d "$1" 2>/dev/null | grep -q -E "RPATH|RUNPATH"' sh {} \; -print | grep .; then
    echo "a library search path in what was built" >&2
    exit 1
fi
readelf -h "$build/stage/usr/libexec/ivx/$plugin/$plugin" | grep -q -i "Machine:.*$(echo "$machine" | tr _ -)"
interface=$(cat "$hmi/plugins/INTERFACE")
rpmbuild -bb "$src/packaging/plugin.spec" --target "$arch" --define "_topdir $build/rpm" --define "stage $build/stage" \
    --define "plugin $plugin" --define "version $version" --define "interface $interface" ${needs:+--define "needs $needs"}
rpm -qp --requires "$build/rpm/RPMS/$arch"/*.rpm | grep -q -x "ivx-plugin-interface = $interface"
# mender-artifact is the SDK's
tool=$(in_sdk sh -c 'command -v mender-artifact')
MENDER_ARTIFACT=$tool python3 -B "$hmi/market/release.py" plugin --machine "$machine" --qt 6.12.0 -o "$out" "$build/rpm/RPMS/$arch"/*.rpm
