# Collega Claude: lo apre il pulsante dell'app. Scarica Claude Code con il programma ufficiale di Anthropic, se manca, e avvia l'accesso nel browser.
param([string]$Exe, [string]$Lingua = 'it')
function T($it, $en) { if ($Lingua -eq 'en') { $en } else { $it } }
if (-not $Exe) {
  Write-Host (T "Scarico Claude Code dal sito ufficiale di Anthropic. Ci vuole qualche minuto: lascia aperta questa finestra." "Downloading Claude Code from Anthropic's official site. It takes a few minutes: keep this window open.") -ForegroundColor Yellow
  powershell -NoProfile -ExecutionPolicy Bypass -Command "irm https://claude.ai/install.ps1 | iex"
  $Exe = "$env:USERPROFILE\.local\bin\claude.exe"
}
if (-not (Test-Path $Exe)) {
  Write-Host (T "Non è stato installato. Controlla internet e riprova da D4 Tracker." "It wasn't installed. Check your internet connection and try again from D4 Tracker.") -ForegroundColor Red
  Read-Host (T "Premi Invio per chiudere" "Press Enter to close"); exit 1
}
Write-Host (T "Ora si apre il browser: accedi con il tuo account Claude e conferma." "Your browser opens now: sign in with your Claude account and confirm.") -ForegroundColor Yellow
& $Exe auth login --claudeai
if ($LASTEXITCODE) {
  Write-Host (T "Accesso non riuscito. Riprova da D4 Tracker." "Sign-in didn't work. Try again from D4 Tracker.") -ForegroundColor Red
  Read-Host (T "Premi Invio per chiudere" "Press Enter to close"); exit 1
}
Write-Host (T "Fatto! Torna in D4 Tracker." "Done! Go back to D4 Tracker.") -ForegroundColor Green
Start-Sleep 4
