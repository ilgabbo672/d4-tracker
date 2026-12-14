# Ricrea "D4 Tracker.exe" dopo una modifica al codice. Dentro vanno solo i file elencati qui: mai la cartella dati.
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression, System.IO.Compression.FileSystem
$zip = Join-Path $env:TEMP ('d4-' + [guid]::NewGuid().ToString('N') + '.zip')
$file = @('server.mjs', 'logica.mjs', 'giudizio.mjs', 'eventi.mjs', 'corse.mjs', 'mappa.mjs', 'paragon.mjs', 'officina.mjs', 'mobalytics.mjs', 'resistenze.mjs', 'wiki.mjs', 'italiano.mjs', 'affissi.mjs', 'index.html', 'cattura.ps1', 'collega-claude.ps1', 'overlay.ps1', 'icona.ico', 'scena.svg' | ForEach-Object { Join-Path $PSScriptRoot $_ }) + (Get-Command node.exe).Source
try {
  $z = [System.IO.Compression.ZipFile]::Open($zip, 'Create')
  try { foreach ($f in $file) { [void][System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($z, $f, (Split-Path $f -Leaf), 'Optimal') } } finally { $z.Dispose() }
  $net = 'C:\Windows\Microsoft.NET\Framework64\v4.0.30319'
  & "$net\csc.exe" /nologo /codepage:65001 /target:winexe "/out:$PSScriptRoot\D4 Tracker.exe" "/win32icon:$PSScriptRoot\icona.ico" "/resource:$zip,app.zip" /r:System.Windows.Forms.dll /r:System.Web.Extensions.dll /r:System.IO.Compression.dll /r:System.IO.Compression.FileSystem.dll "$PSScriptRoot\avvio.cs"
  if ($LASTEXITCODE) { throw 'Compilazione non riuscita.' }
} finally { Remove-Item $zip -ErrorAction SilentlyContinue }
