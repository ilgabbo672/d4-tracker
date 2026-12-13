# Legge solo l'immagine della finestra di Diablo IV. Nessun input, nessun accesso a memoria o file del gioco.
# Ogni riga su stdin produce una riga JSON su stdout: 'leggi' = solo testo, 'foto <percorso>[|da|a]' = salva anche l'immagine, tutta o solo la fascia verticale da-a (0-1).
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = New-Object System.Text.UTF8Encoding $false
Add-Type -AssemblyName System.Drawing, System.Runtime.WindowsRuntime
Add-Type @'
using System; using System.Runtime.InteropServices;
public static class Win {
  [StructLayout(LayoutKind.Sequential)] public struct R { public int L, T, Rt, B; }
  [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
  [DllImport("user32.dll")] public static extern bool GetClientRect(IntPtr h, out R r);
  [DllImport("user32.dll")] public static extern bool IsIconic(IntPtr h);
  [StructLayout(LayoutKind.Sequential)] public struct P { public int X, Y; }
  [DllImport("user32.dll")] public static extern bool GetCursorPos(out P p);
  [DllImport("user32.dll")] public static extern bool ScreenToClient(IntPtr h, ref P p);
  [DllImport("user32.dll")] public static extern bool PrintWindow(IntPtr h, IntPtr dc, uint f);
}
'@
[void][Win]::SetProcessDPIAware()
[void][Windows.Media.Ocr.OcrEngine, Windows.Foundation, ContentType = WindowsRuntime]
[void][Windows.Graphics.Imaging.BitmapDecoder, Windows.Foundation, ContentType = WindowsRuntime]
$asTask = [System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
  $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' } | Select-Object -First 1
function Wait-Op($op, $type) { $t = $asTask.MakeGenericMethod($type).Invoke($null, @($op)); $t.Wait(); $t.Result }
$ocr = [Windows.Media.Ocr.OcrEngine]::TryCreateFromUserProfileLanguages()
if (-not $ocr) { $ocr = [Windows.Media.Ocr.OcrEngine]::TryCreateFromLanguage([Windows.Media.Ocr.OcrEngine]::AvailableRecognizerLanguages[0]) }

function Read-Testo($Img, [int]$X0, [int]$Y0, [int]$Zoom) {
  $ms = New-Object System.IO.MemoryStream
  try {
    $Img.Save($ms, [System.Drawing.Imaging.ImageFormat]::Bmp); $ms.Position = 0
    $dec = Wait-Op ([Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync([System.IO.WindowsRuntimeStreamExtensions]::AsRandomAccessStream($ms))) ([Windows.Graphics.Imaging.BitmapDecoder])
    $sb = Wait-Op ($dec.GetSoftwareBitmapAsync()) ([Windows.Graphics.Imaging.SoftwareBitmap])
    try { $res = Wait-Op ($ocr.RecognizeAsync($sb)) ([Windows.Media.Ocr.OcrResult]) } finally { $sb.Dispose() }
    foreach ($l in $res.Lines) {
      $w = @($l.Words); $b = $w[0].BoundingRect; $e = $w[-1].BoundingRect
      @{ t = $l.Text; x = $X0 + [int]($b.X / $Zoom); y = $Y0 + [int]($b.Y / $Zoom); w = [int](($e.X + $e.Width - $b.X) / $Zoom); h = [int]($b.Height / $Zoom) } }
  } finally { $ms.Dispose() }
}

function Read-Frame([string]$Png, [bool]$Pista) {
  $p = Get-Process -Name 'Diablo IV' -ErrorAction SilentlyContinue | Where-Object { $_.MainWindowHandle -ne 0 } | Select-Object -First 1
  if (-not $p) { return @{ stato = 'gioco chiuso' } }
  $h = $p.MainWindowHandle
  if ([Win]::IsIconic($h)) { return @{ stato = 'gioco ridotto a icona' } }
  $r = New-Object Win+R; [void][Win]::GetClientRect($h, [ref]$r)
  $m = New-Object Win+P; [void][Win]::GetCursorPos([ref]$m); [void][Win]::ScreenToClient($h, [ref]$m)   # legge la posizione, non muove il mouse
  $bmp = New-Object System.Drawing.Bitmap $r.Rt, $r.B
  try {
    $g = [System.Drawing.Graphics]::FromImage($bmp); $dc = $g.GetHdc()
    $ok = [Win]::PrintWindow($h, $dc, 3)   # 3 = solo area client + contenuto DirectX
    $g.ReleaseHdc($dc); $g.Dispose()
    if (-not $ok) { return @{ stato = 'cattura fallita' } }
    if ($Png) {
      $a = $Png.Split('|'); $da = 0.0; $fino = 1.0
      if ($a.Count -eq 3) { $da = [double]$a[1]; $fino = [double]$a[2] }
      $fascia = New-Object System.Drawing.Rectangle ([int]($r.Rt * $da)), 0, ([int]($r.Rt * ($fino - $da))), $r.B
      $parte = $bmp.Clone($fascia, $bmp.PixelFormat)
      try { $parte.Save($a[0], [System.Drawing.Imaging.ImageFormat]::Jpeg) } finally { $parte.Dispose() }
    }
    $righe = @(Read-Testo $bmp 0 0 1)
    # I riquadri degli oggetti si rileggono ingranditi due volte: numeri e parentesi escono giusti. Le righe che la seconda lettura salta (a volte i titoli) restano quelle della prima.
    foreach ($a in @($righe | Where-Object { $_.t -match '[il1]tem\s*p.?wer|potere\s*oggetto' } | Select-Object -First 2)) {
      $x = [Math]::Max(0, $a.x - [int](0.028 * $r.B)); $y = [Math]::Max(0, $a.y - [int](0.2 * $r.B))
      $zona = New-Object System.Drawing.Rectangle $x, $y, ([Math]::Min([int](0.36 * $r.B), $r.Rt - $x)), ($r.B - $y)
      $grande = New-Object System.Drawing.Bitmap ($zona.Width * 2), ($zona.Height * 2)
      try {
        $g = [System.Drawing.Graphics]::FromImage($grande); $g.InterpolationMode = 'HighQualityBicubic'
        $g.DrawImage($bmp, (New-Object System.Drawing.Rectangle 0, 0, $grande.Width, $grande.Height), $zona, [System.Drawing.GraphicsUnit]::Pixel); $g.Dispose()
        $bis = @(Read-Testo $grande $x $y 2)
      } finally { $grande.Dispose() }
      if (-not ($bis | Where-Object { $_.t -match '[il1]tem\s*p.?wer|potere\s*oggetto' })) { continue }
      # riga per riga vince la seconda lettura, tranne quando ha perso una parola
      $righe = @(foreach ($q in $righe) {
        if ($q.x -lt $zona.Left -or $q.x -gt $zona.Right -or $q.y -lt $zona.Top) { $q; continue }
        $c = $q.y + $q.h / 2; $sue = @($bis | Where-Object { $c -gt $_.y - 3 -and $c -lt $_.y + $_.h + 3 })
        if (($q.t -replace '[^a-zA-Z]').Length -gt ((($sue | ForEach-Object { $_.t }) -join '') -replace '[^a-zA-Z]').Length + 3) { $q; $bis = @($bis | Where-Object { $sue -notcontains $_ }) }
        elseif (-not $sue) { $q }
      }) + $bis
    }
    $extra = @{}
    if ($Pista) {   # angolo in alto a destra (zona, tempo, obiettivi) ingrandito, e quanto è piena la barra dell'esperienza
      $zona = New-Object System.Drawing.Rectangle ($r.Rt - [int](0.36 * $r.B)), 0, ([int](0.36 * $r.B)), ([int](0.62 * $r.B))
      $grande = New-Object System.Drawing.Bitmap ($zona.Width * 2), ($zona.Height * 2)
      try {
        $g = [System.Drawing.Graphics]::FromImage($grande); $g.InterpolationMode = 'HighQualityBicubic'
        $g.DrawImage($bmp, (New-Object System.Drawing.Rectangle 0, 0, $grande.Width, $grande.Height), $zona, [System.Drawing.GraphicsUnit]::Pixel); $g.Dispose()
        $extra.pista = @(Read-Testo $grande $zona.X 0 2)
      } finally { $grande.Dispose() }
      $piena = 0
      foreach ($i in 0..99) { $c = $bmp.GetPixel([int]($r.Rt / 2 + (-0.158 + 0.33 * $i / 100) * $r.B), [int](0.8847 * $r.B)); if ($c.R + $c.G + $c.B -lt 105) { break }; $piena = $i + 1 }
      $extra.barra = $piena
    }
    return $extra + @{ stato = 'ok'; mx = $m.X; my = $m.Y; larghezza = $r.Rt; altezza = $r.B; righe = $righe }
  } finally { $bmp.Dispose() }
}
while ($null -ne ($cmd = [Console]::In.ReadLine())) {
  $foto = if ($cmd.StartsWith('foto ')) { $cmd.Substring(5) } else { '' }
  try { $o = Read-Frame $foto ($cmd -eq 'leggi pista') } catch { $o = @{ stato = 'errore: ' + $_.Exception.Message } }
  [Console]::Out.WriteLine((ConvertTo-Json $o -Depth 5 -Compress)); [Console]::Out.Flush()
}
