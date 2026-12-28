// Shared by the installer and the uninstaller. Compiled by pack.js with the C# 5 compiler that is part of Windows.
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Windows.Forms;

static class Stremio
{
    static readonly string Folder = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Programs", "Stremio");
    const string Download = "https://www.stremio.com/downloads";

    static bool Installed { get { return File.Exists(Path.Combine(Folder, "libmpv-2.dll")) && File.Exists(Path.Combine(Folder, "stremio-runtime.exe")); } }

    /** Offers the download when Stremio is missing. */
    public static bool Require()
    {
        if (Installed) return true;
        if (App.Ask("Lumière needs the Stremio app for Windows, which provides the player.\n\nOpen Stremio's download page? Install it, then open this installer again."))
            Process.Start(Download);
        return false;
    }

    /** Lumière up to 1.1.0 ran inside Stremio's own program, which then has to close for an update. */
    public static void CloseOldLumiere()
    {
        foreach (Process process in Process.GetProcessesByName("stremio-shell-ng")) Programs.End(process);
        for (int i = 0; i < 40 && Process.GetProcessesByName("stremio-runtime").Length > 0; i++) System.Threading.Thread.Sleep(250);
    }

    public static bool Running { get { return Process.GetProcessesByName("stremio-shell-ng").Length > 0; } }
}

static class Programs
{
    public static void End(Process process)
    {
        try { process.Kill(); process.WaitForExit(5000); } catch (Exception) { }
    }

    /** The running Lumière of this folder; its streaming server ends with it. */
    public static List<Process> Lumiere(string folder)
    {
        List<Process> found = new List<Process>();
        string program = Path.Combine(folder, "Lumiere.exe");
        foreach (Process process in Process.GetProcessesByName("Lumiere"))
        {
            try { if (string.Equals(process.MainModule.FileName, program, StringComparison.OrdinalIgnoreCase)) found.Add(process); }
            catch (Exception) { }
        }
        return found;
    }

    /** Asks before closing it; false when it stays open. */
    public static bool CloseLumiere(string folder)
    {
        List<Process> running = Lumiere(folder);
        if (running.Count == 0) return true;
        if (!App.Ask("Lumière has to close first. Close it now?")) return false;
        foreach (Process process in running) End(process);
        return Lumiere(folder).Count == 0;
    }

    /** Files of a program that just ended can stay locked for a moment. */
    public static void Retry(Action action)
    {
        for (int attempt = 0; ; attempt++)
        {
            try { action(); return; }
            catch (Exception error)
            {
                if (attempt >= 40 || !(error is IOException || error is UnauthorizedAccessException)) throw;
                System.Threading.Thread.Sleep(250);
            }
        }
    }
}

static class App
{
    public const string Name = "Lumière";
    public static bool Quiet;

    public static bool Ask(string text)
    {
        return Quiet || MessageBox.Show(text, Name, MessageBoxButtons.YesNo, MessageBoxIcon.Question) == DialogResult.Yes;
    }

    public static void Tell(string text)
    {
        if (!Quiet) MessageBox.Show(text, Name, MessageBoxButtons.OK, MessageBoxIcon.Information);
    }

    public static void Fail(string text)
    {
        if (Quiet) Console.Error.WriteLine(text);
        else MessageBox.Show(text, Name, MessageBoxButtons.OK, MessageBoxIcon.Warning);
    }
}
