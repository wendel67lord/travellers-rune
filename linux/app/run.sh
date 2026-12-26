#!/bin/sh
# Starts Travellers Rune
here=$(cd "$(dirname "$(readlink -f "$0")")" && pwd)
set -- "$@"
# Laptops with two graphics cards: ask for the strong one
n=0; for d in /dev/dri/renderD*; do [ -e "$d" ] && n=$((n+1)); done
if [ "$n" -gt 1 ]; then
  if [ -e /proc/driver/nvidia/version ]; then export __NV_PRIME_RENDER_OFFLOAD=1 __GLX_VENDOR_LIBRARY_NAME=nvidia; else export DRI_PRIME="${DRI_PRIME:-1}"; fi
fi
# Some systems (Ubuntu 24.04 and later) forbid the engine's inner sandbox for programs outside the package manager.
# The game only ever loads its own files and is cut off from the network, so there it runs without it.
look() { cat "$1" 2>/dev/null; }
if [ "$(look /proc/sys/kernel/apparmor_restrict_unprivileged_userns)" = 1 ] || [ "$(look /proc/sys/kernel/unprivileged_userns_clone)" = 0 ] || [ "$(look /proc/sys/user/max_user_namespaces)" = 0 ]; then set -- --no-sandbox "$@"; fi
exec "$here/engine/travellers-rune" "$@"
