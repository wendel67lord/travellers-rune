TRAVELLERS RUNE for Linux (64-bit)

INSTALL, once:
  Open a terminal in this folder and run
      ./install-travellers-rune
  No sudo and no password. It downloads the game engine (roughly 100 MB) from Electron's
  official releases, checks it, and starts the game.

PLAY:
  Start Travellers Rune from your applications menu or the icon on your desktop.
  No browser and no internet needed. F11 switches between full screen and a window.

BRING OVER YOUR SAVES from the browser version:
  Browser: Settings, Move Saves, Copy my saves.
  Desktop: Settings, Move Saves, paste, Bring in pasted saves.

UPDATE: nothing to do. The game looks for a new version each time you open it.
REMOVE: run ~/.local/share/travellers-rune/uninstall
SAVES are in ~/.config/travellers-rune. Back up that folder if you like.

IF IT DOES NOT START: run ~/.local/share/travellers-rune/travellers-rune in a terminal
and send Claude what it prints.

Good to know: on systems that block the engine's inner sandbox, such as Ubuntu 24.04, the game
runs without that sandbox. It only loads its own files and is cut off from the network.
The engine is Electron (MIT licence, electronjs.org).
