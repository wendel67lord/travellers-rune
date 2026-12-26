# Travellers ~~Rune~~

A dark fantasy survival game with a fixed tilted camera, blocky worlds, medieval weapons, spells, bosses and a frozen Underworld.

## Play it on Linux

1. Download [Travellers-Rune-Linux.tar.gz](download/Travellers-Rune-Linux.tar.gz) and extract it.
2. In a terminal in that folder, run `./install-travellers-rune` (no sudo).
3. Start it from your applications menu or desktop icon.

The first install downloads the engine, roughly 100 MB. After that the game works offline, and looks for a new version each time you open it.

## What is in here

- `game/` the current game: plain JavaScript modules, no build step
- `versions/` and `latest.json` what installed games read to update themselves
- `linux/` the Linux app and its installer (`linux/build.sh`)
- `tools/release.py` makes a new version
