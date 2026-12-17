// D4 Tracker.exe: contiene l'app e Node.js. Alla prima apertura li copia in %LOCALAPPDATA%\D4 Tracker, poi avvia il tracker senza finestra nera.
// I dati stanno nella cartella "dati" accanto all'exe se esiste, altrimenti in %LOCALAPPDATA%\D4 Tracker\dati. Si compila con crea-exe.ps1.
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.IO.Compression;
using System.Net;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Security.Cryptography;
using System.Text;
using System.Threading;
using System.Web.Script.Serialization;
using System.Windows.Forms;

[assembly: AssemblyTitle("D4 Tracker")]
[assembly: AssemblyProduct("D4 Tracker")]
[assembly: AssemblyVersion("1.8.0.0")]

static class Avvio {
  static Stream Pacchetto() { return Assembly.GetExecutingAssembly().GetManifestResourceStream("app.zip"); }

  static string Prepara(string casa) {
    string versione;
    using (Stream s = Pacchetto()) using (SHA256 h = SHA256.Create()) versione = BitConverter.ToString(h.ComputeHash(s), 0, 6).Replace("-", "");
    string app = Path.Combine(casa, "app-" + versione);
    if (Directory.Exists(app)) return app;
    string prova = Path.Combine(casa, "nuova-" + Guid.NewGuid().ToString("N"));   // copia a metà = mai usata
    using (Stream s = Pacchetto()) using (ZipArchive z = new ZipArchive(s)) z.ExtractToDirectory(prova);
    Directory.Move(prova, app);
    foreach (string vecchia in Directory.GetDirectories(casa, "app-*"))
      if (vecchia != app) try { Directory.Delete(vecchia, true); } catch (IOException) { } catch (UnauthorizedAccessException) { }
    return app;
  }
  // Aggiornamenti: "proprietario/nome" su GitHub. Vuoto = spenti.
  const string ARCHIVIO = "ilgabbo672/d4-tracker";
  static readonly string io = Assembly.GetExecutingAssembly().Location, vecchio = io + ".vecchio";

  // All'apertura: se su GitHub c'è una versione nuova la scarica fuori da questa cartella, controlla l'impronta, la mette al posto di questo file
  // con lo stesso nome e la riapre; questa si chiude. Il file vecchio lo cancella la versione nuova appena parte.
  static bool Aggiorna(string casa) {
    string nuovo = Path.Combine(casa, "scaricato.tmp");
    for (int i = 0; i < 20 && File.Exists(vecchio); i++) { try { File.Delete(vecchio); } catch (Exception) { Thread.Sleep(250); } }   // la copia vecchia può metterci un attimo a chiudersi
    try {
      ServicePointManager.SecurityProtocol = SecurityProtocolType.Tls12;
      var chiedi = (HttpWebRequest)WebRequest.Create("https://api.github.com/repos/" + ARCHIVIO + "/releases/latest");
      chiedi.UserAgent = "D4-Tracker"; chiedi.Timeout = 5000;   // senza rete si parte subito con questa
      string testo; using (var r = chiedi.GetResponse()) using (var s = new StreamReader(r.GetResponseStream())) testo = s.ReadToEnd();
      var uscita = new JavaScriptSerializer().Deserialize<Dictionary<string, object>>(testo);
      if (new Version(((string)uscita["tag_name"]).TrimStart('v')) <= new Version(Application.ProductVersion)) return false;
      foreach (Dictionary<string, object> file in (System.Collections.ArrayList)uscita["assets"]) {
        string indirizzo = (string)file["browser_download_url"], impronta = file.ContainsKey("digest") ? file["digest"] as string : null;
        if (!indirizzo.StartsWith("https://github.com/" + ARCHIVIO + "/") || !indirizzo.EndsWith(".exe") || impronta == null) continue;
        using (var web = new WebClient()) { web.Headers["User-Agent"] = "D4-Tracker"; web.DownloadFile(indirizzo, nuovo); }
        string vera;
        using (Stream s = File.OpenRead(nuovo)) using (SHA256 h = SHA256.Create()) vera = "sha256:" + BitConverter.ToString(h.ComputeHash(s)).Replace("-", "").ToLowerInvariant();
        if (vera != impronta) return false;
        File.Move(io, vecchio);   // Windows lascia rinominare un programma aperto, non sovrascriverlo
        try { File.Move(nuovo, io); } catch { File.Move(vecchio, io); throw; }
        try { File.SetAttributes(vecchio, FileAttributes.Hidden); } catch (Exception) { }   // resta solo finché questa copia si chiude
        Process.Start(new ProcessStartInfo(io) { UseShellExecute = false, WorkingDirectory = Path.GetDirectoryName(io) });
        return true;
      }
    } catch (Exception) {   // senza rete o senza permessi si resta alla versione attuale e si riprova alla prossima apertura
    } finally { try { File.Delete(nuovo); } catch (Exception) { } }
    return false;
  }
  // La finestra è di Chrome senza schede: senza queste etichette la barra delle applicazioni la chiama "Google Chrome" e fissandola si fissa Chrome.
  [StructLayout(LayoutKind.Sequential)] struct Chiave { public Guid g; public uint n; public Chiave(uint n) { g = new Guid("9F4C2855-9F79-4B39-A8D0-E1D42DE1D5F3"); this.n = n; } }
  [StructLayout(LayoutKind.Sequential)] struct Valore { public ushort tipo, a, b, c; public IntPtr p, q; }
  [ComImport, Guid("886D8EEB-8CF2-4446-8D02-CDBA1DBDCF99"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface IProprieta {
    void GetCount(out uint n); void GetAt(uint i, out Chiave k); void GetValue(ref Chiave k, out Valore v); void SetValue(ref Chiave k, ref Valore v); void Commit(); }
  [DllImport("shell32.dll", PreserveSig = false)] static extern void SHGetPropertyStoreForWindow(IntPtr h, ref Guid id, out IProprieta p);
  [DllImport("ole32.dll")] static extern int PropVariantClear(ref Valore v);
  delegate bool Giro(IntPtr h, IntPtr x);
  [DllImport("user32.dll")] static extern bool EnumWindows(Giro f, IntPtr x);
  [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr h);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetWindowText(IntPtr h, StringBuilder s, int n);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetClassName(IntPtr h, StringBuilder s, int n);
  static void Metti(IProprieta p, uint n, string testo) {
    var k = new Chiave(n); var v = new Valore { tipo = 31, p = Marshal.StringToCoTaskMemUni(testo) };
    try { p.SetValue(ref k, ref v); } finally { PropVariantClear(ref v); }
  }
  static int Etichetta(string titolo) {
    const string ID = "D4Tracker.App"; int fatte = 0; var s = new StringBuilder(64); Guid quale = typeof(IProprieta).GUID;
    EnumWindows((h, x) => {
      GetWindowText(h, s, 64); if (s.ToString() != titolo || !IsWindowVisible(h)) return true;
      GetClassName(h, s, 64); if (!s.ToString().StartsWith("Chrome_WidgetWin")) return true;
      try {
        IProprieta p; SHGetPropertyStoreForWindow(h, ref quale, out p); var k = new Chiave(5); Valore v; p.GetValue(ref k, out v);
        string ora = v.tipo == 31 ? Marshal.PtrToStringUni(v.p) : ""; PropVariantClear(ref v); if (ora == ID) return true;
        Metti(p, 2, "\"" + io + "\""); Metti(p, 3, io + ",0"); Metti(p, 4, "D4 Tracker"); Metti(p, 5, ID); p.Commit(); fatte++;
      } catch (Exception) { }   // solo estetica: l'app funziona lo stesso
      return true;
    }, IntPtr.Zero);
    return fatte;
  }
  static void Errore(string testo) { MessageBox.Show(testo, "D4 Tracker", MessageBoxButtons.OK, MessageBoxIcon.Error); }

  [STAThread] static void Main() {
    try {
      string casa = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "D4 Tracker");
      Directory.CreateDirectory(casa);
      if (ARCHIVIO != "" && Aggiorna(casa)) return;   // è partita la versione nuova
      string app = Prepara(casa), accanto = Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "dati");
      var info = new ProcessStartInfo(Path.Combine(app, "node.exe"), "server.mjs") { WorkingDirectory = app, UseShellExecute = false, CreateNoWindow = true, RedirectStandardError = true };
      info.EnvironmentVariables["D4_DATI"] = Directory.Exists(accanto) ? accanto : Path.Combine(casa, "dati");
      info.EnvironmentVariables["D4_VERSIONE"] = Application.ProductVersion;
      new Thread(() => { while (true) { Etichetta("D4 Tracker"); Thread.Sleep(1000); } }) { IsBackground = true }.Start();   // anche per le finestre aperte dopo
      using (Process p = Process.Start(info)) {
        string errori = p.StandardError.ReadToEnd();
        p.WaitForExit();
        if (p.ExitCode != 0) Errore("The tracker stopped / Il tracker si è fermato:\n\n" + (errori.Length > 1500 ? errori.Substring(errori.Length - 1500) : errori));
      }
    } catch (Exception e) { Errore(e.Message); }
  }
}
