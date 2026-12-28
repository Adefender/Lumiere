// Shared by the launcher and the installer. Compiled by pack.js with the C# 5 compiler that is part of Windows.
using System;
using System.Diagnostics;
using System.IO;
using System.Windows.Forms;

static class Stremio
{
    public static readonly string Folder = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Programs", "Stremio");
    public static readonly string Shell = Path.Combine(Folder, "stremio-shell-ng.exe");
    public static readonly string Runtime = Path.Combine(Folder, "stremio-runtime.exe");
    const string Download = "https://www.stremio.com/downloads";

    public static bool Installed { get { return File.Exists(Shell) && File.Exists(Runtime); } }

    public static bool Running { get { return Process.GetProcessesByName("stremio-shell-ng").Length > 0; } }

    /** Offers the download when Stremio is missing. */
    public static bool Require()
    {
        if (Installed) return true;
        if (App.Ask("Lumière needs the Stremio app for Windows, which provides the player.\n\nOpen Stremio's download page? Start Lumière again once it's installed."))
            Process.Start(Download);
        return false;
    }

    /** Asks before closing it; false when it stays open. */
    public static bool Close(string question)
    {
        if (!Running) return true;
        if (!App.Ask(question)) return false;
        foreach (Process process in Process.GetProcessesByName("stremio-shell-ng"))
        {
            try { process.Kill(); process.WaitForExit(5000); } catch (Exception) { }
        }
        // Its streaming server and Lumière's web server end by themselves.
        for (int i = 0; i < 40 && Process.GetProcessesByName("stremio-runtime").Length > 0; i++) System.Threading.Thread.Sleep(250);
        return !Running;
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
