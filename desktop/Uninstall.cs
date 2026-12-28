// Uninstall.exe: removes what the installer added. Windows' Installed apps opens it.
using System;
using System.Diagnostics;
using System.IO;
using System.Reflection;
using System.Windows.Forms;

static class Uninstaller
{
    /** A running program can't delete itself, so a copy in the temporary folder does it. */
    [STAThread]
    static int Main(string[] args)
    {
        Application.EnableVisualStyles();
        App.Quiet = Array.IndexOf(args, "--quiet") >= 0;
        if (args.Length < 2 || args[0] != "--from")
        {
            string folder = AppDomain.CurrentDomain.BaseDirectory.TrimEnd('\\');
            if (!App.Ask("Remove Lumière from this computer?\n\nStremio stays installed, and your library and settings stay in your Stremio account.")) return 1;
            if (!Programs.CloseLumiere(folder)) return 1;
            string copy = Path.Combine(Path.GetTempPath(), "Lumiere-uninstall.exe");
            File.Copy(Assembly.GetExecutingAssembly().Location, copy, true);
            Process.Start(new ProcessStartInfo(copy, "--from \"" + folder + "\"" + (App.Quiet ? " --quiet" : "")) { UseShellExecute = false, WorkingDirectory = Path.GetTempPath() });
            return 0;
        }
        try
        {
            Installation.Remove(args[1]);
            App.Tell("Lumière was removed.");
            return 0;
        }
        catch (Exception error)
        {
            App.Fail("Lumière couldn't be removed completely: " + error.Message);
            return 1;
        }
    }
}
