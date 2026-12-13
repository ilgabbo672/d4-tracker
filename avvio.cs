// D4 Tracker.exe: contiene l'app e Node.js. Alla prima apertura li copia in %LOCALAPPDATA%\D4 Tracker, poi avvia il tracker senza finestra nera.
// I dati stanno nella cartella "dati" accanto all'exe se esiste, altrimenti in %LOCALAPPDATA%\D4 Tracker\dati. Si compila con crea-exe.ps1.
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.IO.Compression;
using System.Net;
using System.Reflection;
using System.Security.Cryptography;
using System.Threading;
using System.Web.Script.Serialization;
using System.Windows.Forms;

[assembly: AssemblyTitle("D4 Tracker")]
[assembly: AssemblyProduct("D4 Tracker")]
[assembly: AssemblyVersion("1.4.0.0")]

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

  // Mentre l'app è aperta scarica la versione nuova, controlla l'impronta data da GitHub e la mette al posto di questa: parte alla prossima apertura.
  static void Aggiorna() {
    string nuovo = io + ".nuovo";
    try {
      if (File.Exists(vecchio)) File.Delete(vecchio);
      ServicePointManager.SecurityProtocol = SecurityProtocolType.Tls12;
      using (var web = new WebClient()) {
        web.Headers["User-Agent"] = "D4-Tracker";
        var uscita = new JavaScriptSerializer().Deserialize<Dictionary<string, object>>(web.DownloadString("https://api.github.com/repos/" + ARCHIVIO + "/releases/latest"));
        if (new Version(((string)uscita["tag_name"]).TrimStart('v')) <= new Version(Application.ProductVersion)) return;
        foreach (Dictionary<string, object> file in (System.Collections.ArrayList)uscita["assets"]) {
          string indirizzo = (string)file["browser_download_url"], impronta = file.ContainsKey("digest") ? file["digest"] as string : null;
          if (!indirizzo.StartsWith("https://github.com/" + ARCHIVIO + "/") || !indirizzo.EndsWith(".exe") || impronta == null) continue;
          web.Headers["User-Agent"] = "D4-Tracker";
          web.DownloadFile(indirizzo, nuovo);
          string vera;
          using (Stream s = File.OpenRead(nuovo)) using (SHA256 h = SHA256.Create()) vera = "sha256:" + BitConverter.ToString(h.ComputeHash(s)).Replace("-", "").ToLowerInvariant();
          if (vera != impronta) return;
          File.Move(io, vecchio);   // Windows lascia rinominare un programma aperto, non sovrascriverlo
          try { File.Move(nuovo, io); } catch { File.Move(vecchio, io); throw; }
          return;
        }
      }
    } catch (Exception) {   // senza rete o senza permessi si resta alla versione attuale e si riprova alla prossima apertura
    } finally { try { File.Delete(nuovo); } catch (Exception) { } }
  }
  static void Errore(string testo) { MessageBox.Show(testo, "D4 Tracker", MessageBoxButtons.OK, MessageBoxIcon.Error); }

  [STAThread] static void Main() {
    try {
      string casa = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "D4 Tracker");
      Directory.CreateDirectory(casa);
      string app = Prepara(casa), accanto = Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "dati");
      var info = new ProcessStartInfo(Path.Combine(app, "node.exe"), "server.mjs") { WorkingDirectory = app, UseShellExecute = false, CreateNoWindow = true, RedirectStandardError = true };
      info.EnvironmentVariables["D4_DATI"] = Directory.Exists(accanto) ? accanto : Path.Combine(casa, "dati");
      info.EnvironmentVariables["D4_VERSIONE"] = Application.ProductVersion;
      if (ARCHIVIO != "") new Thread(Aggiorna) { IsBackground = true }.Start();
      using (Process p = Process.Start(info)) {
        string errori = p.StandardError.ReadToEnd();
        p.WaitForExit();
        if (p.ExitCode != 0) Errore("The tracker stopped / Il tracker si è fermato:\n\n" + (errori.Length > 1500 ? errori.Substring(errori.Length - 1500) : errori));
      }
    } catch (Exception e) { Errore(e.Message); }
  }
}
