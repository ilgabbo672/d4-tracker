# D4 Tracker

Build tracker for Diablo 4 on Windows, in English and Italian. It reads the game window like a screenshot: it never touches the game, its memory or its files.

**[Download / Scarica](https://github.com/ilgabbo672/d4-tracker/releases/latest)**: get `D4.Tracker.exe` and open it.

## English

1. Windows may show "Windows protected your PC", because the file isn't signed. Choose *More info*, then *Run anyway*, only if you downloaded it from this page.
2. On the Build page click your class under *From Mobalytics*, open a build there and click *➜ Send to D4 Tracker* in the bar under the address. Or search D4Guides builds right in the app.
3. Run Diablo 4 in borderless window and hover over your items.

"Ask the AI" is optional. Press *Connect Claude* in Settings: it installs [Claude Code](https://code.claude.com/docs/en/setup) from Anthropic if it's missing and opens the browser so you can sign in. It uses your own Claude plan (Pro or higher), and the app never sees your password. Everything else, the wiki search included, is free. The F8 key ("What do I do here?") sends a picture of the whole game screen, chat included, to your own Claude account, only when you press it.

The pictures on the Build page load from Mobalytics' image server, which sees your IP address while that page is open.

## Italiano

1. Windows può mostrare "PC protetto da Windows", perché il file non è firmato. Scegli *Ulteriori informazioni*, poi *Esegui comunque*, solo se l'hai scaricato da questa pagina.
2. Nella pagina Build clicca la tua classe sotto *Da Mobalytics*, apri lì una build e clicca *➜ Manda a D4 Tracker* nella barra sotto l'indirizzo. Oppure cerca le build di D4Guides direttamente nell'app.
3. Usa Diablo 4 in finestra senza bordi e passa il mouse sui tuoi oggetti.

"Chiedi all'AI" è facoltativo: premi *Collega Claude* nelle Impostazioni. Installa [Claude Code](https://code.claude.com/docs/en/setup) dal sito di Anthropic, se manca, e apre il browser per l'accesso. Usa il tuo abbonamento Claude (Pro o superiore) e l'app non vede mai la password. Tutto il resto, ricerca nella wiki compresa, è gratis. Il tasto F8 ("Cosa faccio qui?") manda una foto di tutto lo schermo del gioco, chat compresa, al tuo account Claude, solo quando lo premi.

Le immagini della pagina Build arrivano dal server di Mobalytics, che vede il tuo indirizzo IP mentre quella pagina è aperta.

## Build it yourself

`crea-exe.ps1` builds the exe (needs Node.js), `node prova.mjs` runs the checks.

Unofficial fan project, not affiliated with Blizzard Entertainment or Mobalytics. Game data is loaded from [D4Guides](https://d4guides.gg) when the app runs.
