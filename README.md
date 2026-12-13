# D4 Tracker

Build tracker for Diablo 4 on Windows, in English and Italian. It reads the game window like a screenshot: it never touches the game, its memory or its files.

**[Download / Scarica](https://github.com/ilgabbo672/d4-tracker/releases/latest)**: get `D4.Tracker.exe` and open it.

## English

1. Windows may show "Windows protected your PC", because the file isn't signed. Choose *More info*, then *Run anyway*, only if you downloaded it from this page.
2. On the Build page press *Search builds*, pick one, then its version (or paste a D4Guides link).
3. Run Diablo 4 in borderless window and hover over your items.

"Ask the AI" is optional. It needs [Claude Code](https://code.claude.com/docs/en/setup) signed in on your own PC and uses your own plan. Everything else, the wiki search included, is free. The F8 key ("What do I do here?") sends a picture of the whole game screen, chat included, to your own Claude account, only when you press it.

## Italiano

1. Windows può mostrare "PC protetto da Windows", perché il file non è firmato. Scegli *Ulteriori informazioni*, poi *Esegui comunque*, solo se l'hai scaricato da questa pagina.
2. Nella pagina Build premi *Cerca build*, scegline una, poi la versione (oppure incolla un link di D4Guides).
3. Usa Diablo 4 in finestra senza bordi e passa il mouse sui tuoi oggetti.

"Chiedi all'AI" è facoltativo: serve [Claude Code](https://code.claude.com/docs/en/setup) con l'accesso fatto sul tuo PC e usa il tuo abbonamento. Tutto il resto, ricerca nella wiki compresa, è gratis. Il tasto F8 ("Cosa faccio qui?") manda una foto di tutto lo schermo del gioco, chat compresa, al tuo account Claude, solo quando lo premi.

## Build it yourself

`crea-exe.ps1` builds the exe (needs Node.js), `node prova.mjs` runs the checks.

Unofficial fan project, not affiliated with Blizzard Entertainment. Game data is loaded from [D4Guides](https://d4guides.gg) when the app runs.
