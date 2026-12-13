# Finestrella sopra Diablo IV. Una normale finestra di Windows: non entra nel gioco, non riceve clic né tastiera.
# Si vede solo quando il gioco è in primo piano e c'è qualcosa da dire.
param([int]$Porta)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName PresentationFramework, PresentationCore, WindowsBase
Add-Type @'
using System; using System.Runtime.InteropServices;
public static class Ov {
  [StructLayout(LayoutKind.Sequential)] public struct R { public int L, T, Rt, B; }
  [StructLayout(LayoutKind.Sequential)] public struct P { public int X, Y; }
  [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
  [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
  [DllImport("user32.dll")] public static extern bool GetClientRect(IntPtr h, out R r);
  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out R r);
  [DllImport("user32.dll")] public static extern bool ClientToScreen(IntPtr h, ref P p);
  [DllImport("user32.dll")] public static extern int GetWindowLong(IntPtr h, int i);
  [DllImport("user32.dll")] public static extern int SetWindowLong(IntPtr h, int i, int v);
  [DllImport("user32.dll")] public static extern bool RegisterHotKey(IntPtr h, int id, uint mod, uint vk);
  [DllImport("user32.dll")] public static extern bool UnregisterHotKey(IntPtr h, int id);
  [DllImport("user32.dll")] public static extern bool SetWindowPos(IntPtr h, IntPtr dopo, int x, int y, int w, int a, uint f);
}
'@
[void][Ov]::SetProcessDPIAware()
$xaml = @'
<Window xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation" xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
  Title="D4 Tracker overlay" WindowStyle="None" AllowsTransparency="True" Background="Transparent" ShowInTaskbar="False" Topmost="True" ShowActivated="False"
  Focusable="False" IsHitTestVisible="False" SizeToContent="WidthAndHeight" ResizeMode="NoResize" FontFamily="Segoe UI">
  <Border x:Name="Bordo" Background="#F2150D0C" BorderBrush="#B3262F" BorderThickness="1" CornerRadius="8" Padding="16,12" Width="370">
    <StackPanel>
      <DockPanel><TextBlock x:Name="Chiudi" Text="&#x2715;" Foreground="#FF8177" FontSize="15" FontWeight="Bold" Padding="10,0,0,0" Cursor="Hand" Background="Transparent" DockPanel.Dock="Right" Visibility="Collapsed"/>
        <TextBlock x:Name="Titolo" FontSize="19" FontWeight="Bold" FontFamily="Palatino Linotype" TextWrapping="Wrap"/></DockPanel>
      <StackPanel x:Name="Righe" Margin="0,4,0,0"/>
    </StackPanel>
  </Border>
</Window>
'@
# Una finestrella: i clic passano al gioco (finché non si sistemano i riquadri), mai in primo piano, fuori da Alt+Tab.
function New-Finestra([string]$Id, [int]$Larga) {
  $f = [Windows.Markup.XamlReader]::Load((New-Object System.Xml.XmlNodeReader ([xml]$xaml)))
  $o = @{ id = $Id; w = $f; titolo = $f.FindName('Titolo'); elenco = $f.FindName('Righe'); chiudi = $f.FindName('Chiudi'); testo = ''; libera = $false }
  $o.h = (New-Object System.Windows.Interop.WindowInteropHelper $f).EnsureHandle()
  $o.stile = [Ov]::GetWindowLong($o.h, -20) -bor 0x08000080
  [void][Ov]::SetWindowLong($o.h, -20, ($o.stile -bor 0x20))
  if ($Larga) { $b = $f.FindName('Bordo'); $b.Width = $Larga; $b.Padding = '12,8'; $o.titolo.FontSize = 15; $o.titolo.Foreground = '#E9C48F'; $f.Tag = $Id; $o.chiudi.Tag = $Id }
  $o
}
function Send-App([string]$Cosa, [string]$Dati) { $web.Headers['x-app'] = '1'; [void]$web.UploadString("http://127.0.0.1:$Porta/$Cosa", $Dati) }
$principale = New-Finestra '' 0
# Cerchio sopra la mappa aperta nel gioco; una freccia sul bordo quando il posto è fuori dallo schermo.
$segno = [Windows.Markup.XamlReader]::Load((New-Object System.Xml.XmlNodeReader ([xml]@'
<Window xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation" xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml" Title="D4 Tracker segno" WindowStyle="None" AllowsTransparency="True" Background="Transparent" ShowInTaskbar="False" Topmost="True" ShowActivated="False" Focusable="False" IsHitTestVisible="False" Width="200" Height="200" ResizeMode="NoResize" FontFamily="Segoe UI">
  <Grid><Ellipse x:Name="Cerchio" Width="64" Height="64" Stroke="#FFB02E" StrokeThickness="5"/>
    <TextBlock x:Name="Freccia" Text="&#x27A4;" FontSize="54" Foreground="#FFB02E" HorizontalAlignment="Center" VerticalAlignment="Center" RenderTransformOrigin="0.5,0.5"><TextBlock.RenderTransform><RotateTransform x:Name="Giro"/></TextBlock.RenderTransform></TextBlock>
    <Border Background="#F2150D0C" CornerRadius="6" Padding="8,3" HorizontalAlignment="Center" VerticalAlignment="Bottom" Margin="0,0,0,28"><TextBlock x:Name="Nome" FontSize="14" FontWeight="Bold" Foreground="#FFFFFF"/></Border></Grid>
</Window>
'@)))
$segnoH = (New-Object System.Windows.Interop.WindowInteropHelper $segno).EnsureHandle(); [void][Ov]::SetWindowLong($segnoH, -20, ([Ov]::GetWindowLong($segnoH, -20) -bor 0x080000A0))
function Show-Segno($s, $p, $r) {
  if (-not $s) { $segno.Hide(); return }
  $segno.FindName('Cerchio').Visibility = $(if ($s.fuori) { 'Collapsed' } else { 'Visible' }); $segno.FindName('Freccia').Visibility = $(if ($s.fuori) { 'Visible' } else { 'Collapsed' })
  $segno.FindName('Giro').Angle = [double]$s.angolo; $segno.FindName('Nome').Text = $s.t
  $segno.Show(); $m = New-Object Ov+R; [void][Ov]::GetWindowRect($segnoH, [ref]$m)
  [void][Ov]::SetWindowPos($segnoH, [IntPtr](-1), $p.X + [int]($s.x * $r.Rt) - [int](($m.Rt - $m.L) / 2), $p.Y + [int]($s.y * $r.B) - [int](($m.B - $m.T) / 2), 0, 0, 0x11)
}
$w = $principale.w; $h = $principale.h; $riquadri = @{}
# Il tasto che apre e chiude: Windows lo passa solo a noi, e solo mentre Diablo è in primo piano.
$script:premuto = $false; $script:sistema = $false; $script:aiuto = $false; $script:trascino = $false; $script:tasto = ''; $script:esito = ''
[System.Windows.Interop.HwndSource]::FromHwnd($h).AddHook([System.Windows.Interop.HwndSourceHook]{ param($a, $msg, $wp, $lp, $fatto) if ($msg -eq 0x312) { if ([int]$wp -eq 2) { $script:sistema = $true } elseif ([int]$wp -eq 3) { $script:aiuto = $true } else { $script:premuto = $true } }; [IntPtr]::Zero })
function Set-Tasto($t, $ai) {
  $k = if ($t) { "$($t.vk)|$($t.mod)|$($ai.vk)|$($ai.mod)" } else { '' }
  if ($k -eq $script:tasto) { return }
  if ($script:tasto) { [void][Ov]::UnregisterHotKey($h, 1); [void][Ov]::UnregisterHotKey($h, 2); [void][Ov]::UnregisterHotKey($h, 3) }
  $script:tasto = $k; $script:esito = ''
  if ($t) { $script:esito = '?k=' + [int][Ov]::RegisterHotKey($h, 1, [uint32](0x4000 -bor $t.mod), [uint32]$t.vk)
    [void][Ov]::RegisterHotKey($h, 2, [uint32](0x4000 -bor $(if ($t.mod -band 2) { $t.mod -bxor 4 } else { $t.mod -bor 2 })), [uint32]$t.vk)
    $script:esito += [int][Ov]::RegisterHotKey($h, 3, [uint32](0x4000 -bor $ai.mod), [uint32]$ai.vk) }   # id 2: lo stesso tasto con Ctrl (o Maiusc): sistema i riquadri
}
function New-Testo($t, $colore, $dim) { $b = New-Object System.Windows.Controls.TextBlock; $b.Text = $t; $b.Foreground = $colore; $b.FontSize = $dim; $b.TextWrapping = 'Wrap'; $b }
function Show-Righe($f, $o) {
  $f.titolo.Text = $o.titolo; if ($o.colore) { $f.titolo.Foreground = $o.colore }; $f.elenco.Children.Clear()
  foreach ($r in $o.righe) {
    $d = New-Object System.Windows.Controls.DockPanel; $d.Margin = if ($r.titolo) { '0,9,0,1' } else { '0,2,0,0' }
    if ($r.a) { $b = New-Testo $r.a $r.c 14; $b.Width = 20; $b.FontWeight = 'Bold'; [void]$d.Children.Add($b) }
    if ($r.v) { $b = New-Testo $r.v '#FFFFFF' 14; $b.FontWeight = 'SemiBold'; $b.Margin = '10,0,0,0'; [System.Windows.Controls.DockPanel]::SetDock($b, 'Right'); [void]$d.Children.Add($b) }
    $b = New-Testo $r.t $(if ($r.piccolo) { '#B8A494' } elseif ($r.titolo) { '#E9C48F' } else { '#F4EADC' }) $(if ($r.piccolo) { 12 } else { 14 })
    if ($r.titolo) { $b.FontWeight = 'Bold' }
    if ($r.azione) { $d.Tag = $r.azione; $d.Cursor = 'Hand'; $d.Background = 'Transparent'; $d.Add_MouseLeftButtonDown({ param($chi, $ev) $ev.Handled = $true; try { Send-App 'riquadro' $chi.Tag } catch { } }) }
    [void]$d.Children.Add($b); [void]$f.elenco.Children.Add($d)
  }
}
function New-Riquadro([string]$Id) {
  $o = New-Finestra $Id 300
  $o.w.Add_MouseLeftButtonDown({ param($chi, $ev)
    $script:trascino = $true; $script:mosso = $chi.Tag
    try {
      $chi.DragMove()
      $m = New-Object Ov+R; [void][Ov]::GetWindowRect((New-Object System.Windows.Interop.WindowInteropHelper $chi).Handle, [ref]$m)
      if ($chi.Tag -ne 'barra' -and $script:area) { $c = [Globalization.CultureInfo]::InvariantCulture
        Send-App 'riquadro' ('{"id":"' + $chi.Tag + '","x":' + (($m.L - $script:area.x) / $script:area.w).ToString('0.####', $c) + ',"y":' + (($m.T - $script:area.y) / $script:area.h).ToString('0.####', $c) + '}') }
      elseif ($script:area) { $script:postoBarra = @(($m.L - $script:area.x), ($m.T - $script:area.y)) }
    } catch { } finally { $script:trascino = $false } })
  $o.chiudi.Add_MouseLeftButtonDown({ param($chi, $ev) $ev.Handled = $true; try { Send-App 'riquadro' $(if ($chi.Tag -eq 'barra') { '{"fine":true}' } else { '{"id":"' + $chi.Tag + '","on":false}' }) } catch { } })
  $o
}
# Il posto libero più vicino: due riquadri non finiscono mai uno sopra l'altro.
function Get-Libero([int]$x, [int]$y, [int]$lar, [int]$alt, $posti, $r) {
  $prove = @(, @($x, $y)); foreach ($q in $posti) { $prove += , @($x, ($q[1] + $q[3] + 8)); $prove += , @($x, ($q[1] - $alt - 8)); $prove += , @(($q[0] + $q[2] + 8), $y); $prove += , @(($q[0] - $lar - 8), $y); foreach ($k in $posti) { $prove += , @(($q[0] + $q[2] + 8), $k[1]); $prove += , @(($q[0] - $lar - 8), $k[1]) } }
  foreach ($c in @($prove | Sort-Object { [Math]::Abs($_[0] - $x) + [Math]::Abs($_[1] - $y) })) {
    if ($c[0] -lt 0 -or $c[1] -lt 0 -or $c[0] + $lar -gt $r.Rt -or $c[1] + $alt -gt $r.B) { continue }
    if (-not ($posti | Where-Object { $c[0] -lt $_[0] + $_[2] -and $c[0] + $lar -gt $_[0] -and $c[1] -lt $_[1] + $_[3] -and $c[1] + $alt -gt $_[1] })) { return $c }
  }
  @($x, $y)
}
# Mostra i riquadri liberi. Quelli mai spostati si impilano da soli in alto a sinistra, lontano dalla mappa. Torna l'altezza a cui è arrivata la pila.
function Show-Riquadri($o, $p, $r) {
  $tutti = @($o.riquadri); if ($o.modifica) { $tutti += [pscustomobject]@{ id = 'barra'; titolo = $o.barra.titolo; righe = $o.barra.righe; x = 0.38; y = 0.2 } }
  $tutti = @($tutti | Where-Object { $_ -and $_.id -ne $script:mosso }) + @($tutti | Where-Object { $_ -and $_.id -eq $script:mosso }); $posti = New-Object System.Collections.ArrayList   # l'ultimo spostato cede il posto agli altri
  $vivi = @($tutti | ForEach-Object { $_.id }); $pila = [int]($r.B * 0.03)
  foreach ($k in @($riquadri.Keys)) { if ($vivi -notcontains $k) { $riquadri[$k].w.Hide() } }
  foreach ($q in $tutti) {
    if (-not $q) { continue }
    if (-not $riquadri[$q.id]) { $riquadri[$q.id] = New-Riquadro $q.id }
    $f = $riquadri[$q.id]; $testo = ConvertTo-Json @($q.titolo, $q.righe) -Depth 4 -Compress
    if ($testo -ne $f.testo) { $f.testo = $testo; Show-Righe $f $q }
    if ($f.libera -ne [bool]$o.modifica) { $f.libera = [bool]$o.modifica; $f.w.IsHitTestVisible = $f.libera; $f.chiudi.Visibility = $(if ($f.libera) { 'Visible' } else { 'Collapsed' }); $f.w.Cursor = $(if ($f.libera) { 'SizeAll' } else { $null })
      [void][Ov]::SetWindowLong($f.h, -20, $(if ($f.libera) { $f.stile } else { $f.stile -bor 0x20 })) }
    $f.w.Show(); $f.w.UpdateLayout()
    $m = New-Object Ov+R; [void][Ov]::GetWindowRect($f.h, [ref]$m); $lar = $m.Rt - $m.L; $alt = $m.B - $m.T
    if ($q.id -eq 'barra' -and $script:postoBarra) { $x = $script:postoBarra[0]; $y = $script:postoBarra[1] }
    elseif ($null -ne $q.x) { $x = [int]($q.x * $r.Rt); $y = [int]($q.y * $r.B) } else { $x = [int]($r.Rt * 0.012); $y = $pila; $pila += $alt + 8 }
    $x = [Math]::Max(0, [Math]::Min($x, $r.Rt - $lar)); $y = [Math]::Max(0, [Math]::Min($y, $r.B - $alt))
    $posto = Get-Libero $x $y $lar $alt $posti $r; $x = $posto[0]; $y = $posto[1]; [void]$posti.Add(@($x, $y, $lar, $alt))
    [void][Ov]::SetWindowPos($f.h, [IntPtr](-1), $p.X + $x, $p.Y + $y, 0, 0, 0x11)
  }
  $pila
}
function Hide-Tutto { $w.Hide(); $segno.Hide(); foreach ($f in $riquadri.Values) { $f.w.Hide() } }
$web = New-Object System.Net.WebClient; $web.Proxy = $null; $web.Encoding = [Text.Encoding]::UTF8
$script:suono = $null; $avviso = $(if (Test-Path "$env:WINDIR\Media\Windows Notify.wav") { New-Object System.Media.SoundPlayer "$env:WINDIR\Media\Windows Notify.wav" })
$script:giri = 0; $script:errori = 0; $script:ultimo = ''

function Update-Overlay {
  if ($script:trascino) { return }
  $script:giri++
  $g = [Ov]::GetForegroundWindow(); $id = [uint32]0
  [void][Ov]::GetWindowThreadProcessId($g, [ref]$id)
  $gioco = $false
  try { $gioco = [Diagnostics.Process]::GetProcessById([int]$id).ProcessName -eq 'Diablo IV' } catch { }
  if (-not $gioco) { Hide-Tutto; Set-Tasto $null; if ($script:giri % 20) { return } }   # fuori dal gioco controlla solo, ogni tanto, che l'app sia viva
  try {
    if ($script:premuto) { $script:premuto = $false; Send-App 'velo' '{}' }
    if ($script:sistema) { $script:sistema = $false; Send-App 'modifica' '{}' }
    if ($script:aiuto) { $script:aiuto = $false; Send-App 'aiuto' '{}' }
    $json = $web.DownloadString("http://127.0.0.1:$Porta/overlay$($script:esito)"); $o = $json | ConvertFrom-Json; $script:errori = 0
  }
  catch { if (++$script:errori -ge 5) { [Environment]::Exit(0) }; Hide-Tutto; return }
  if ($gioco) { Set-Tasto $o.tasto $o.tastoAI }
  if ($null -ne $script:suono -and $o.suono -gt $script:suono) { if ($avviso) { $avviso.Play() } else { [System.Media.SystemSounds]::Asterisk.Play() } }   # un oggetto buono sotto il mouse
  $script:suono = $o.suono
  if (-not $gioco) { return }
  $r = New-Object Ov+R; $m = New-Object Ov+R; $p = New-Object Ov+P
  [void][Ov]::GetClientRect($g, [ref]$r); [void][Ov]::ClientToScreen($g, [ref]$p)
  $script:area = @{ x = $p.X; y = $p.Y; w = $r.Rt; h = $r.B }
  $pila = Show-Riquadri $o $p $r
  Show-Segno $o.segno $p $r
  if (-not $o.titolo) { $w.Hide(); return }
  $testo = ConvertTo-Json @($o.titolo, $o.colore, $o.righe) -Depth 4 -Compress
  if ($testo -ne $script:ultimo) { $script:ultimo = $testo; Show-Righe $principale $o }
  $w.Show(); $w.UpdateLayout(); [void][Ov]::GetWindowRect($h, [ref]$m)
  $lar = $m.Rt - $m.L; $alt = $m.B - $m.T; $x = [int]($r.Rt * 0.012); $y = $pila   # senza un oggetto: a sinistra, sotto gli altri riquadri
  if ($o.pos) {   # accanto al riquadro del gioco, mai sopra: dall'altro lato se lì non c'è posto
    $sx = $o.pos.sx - $lar; $dx = $o.pos.dx
    $x = if (($o.pos.lato -eq 'dx' -and $dx + $lar -le $r.Rt) -or $sx -lt 0) { $dx } else { $sx }
    $x = [Math]::Max(0, [Math]::Min($x, $r.Rt - $lar)); $y = [Math]::Max(0, [Math]::Min($o.pos.y, $r.B - $alt))
  }
  [void][Ov]::SetWindowPos($h, [IntPtr](-1), $p.X + $x, $p.Y + $y, 0, 0, 0x11)
}
$timer = New-Object System.Windows.Threading.DispatcherTimer
$timer.Interval = [TimeSpan]::FromMilliseconds(150)
$timer.Add_Tick({ try { Update-Overlay } catch { Hide-Tutto } })
$timer.Start()
[System.Windows.Threading.Dispatcher]::Run()
