#!/bin/sh
# Builds the Linux installer with the current game inside. Needs Go.
set -e
cd "$(dirname "$0")"
rm -rf app/game && cp -r ../game app/game
CGO_ENABLED=0 go build -trimpath -ldflags "-s -w" -o install-travellers-rune .
rm -rf pkg && mkdir -p pkg/travellers-rune ../download
cp install-travellers-rune README.txt pkg/travellers-rune/
tar czf ../download/Travellers-Rune-Linux.tar.gz -C pkg travellers-rune
