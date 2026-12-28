// Lumiere.exe: opens Lumière in the window of the installed Stremio app. launch.js does the rest, run by Stremio's own Node.js.
// "Lumiere.exe --uninstall" removes what the installer added.
using System;
using System.Diagnostics;
using System.IO;
using System.Net;
using System.Net.Sockets;
using System.Reflection;
using System.Windows.Forms;

static class Launcher
{
    const int Port = 11480;

    [STAThread]
    static int Main(string[] args)
    {
        Application.EnableVisualStyles();
        string folder = AppDomain.CurrentDomain.BaseDirectory;
        if (args.Length > 0 && args[0] == "--uninstall") return Uninstall(args);

        if (!Stremio.Require()) return 1;
        bool portTaken = !PortFree();
        if (portTaken && Stremio.Running)
        {
            // Already open: Stremio shows its window when it is started again.
            Process.Start(Stremio.Shell);
            return 0;
        }
        if (!Stremio.Close("Stremio is open. Close it and open Lumière?")) return 1;
        for (int i = 0; i < 20 && !PortFree(); i++) System.Threading.Thread.Sleep(250);
        if (!PortFree())
        {
            App.Fail("Another program is using port " + Port + ". Close it or restart the computer, then try again.");
            return 1;
        }
        Process.Start(new ProcessStartInfo(Stremio.Runtime, "\"" + Path.Combine(folder, "launch.js") + "\"") { UseShellExecute = false, CreateNoWindow = true, WorkingDirectory = folder });
        return 0;
    }

    static bool PortFree()
    {
        TcpListener probe = new TcpListener(IPAddress.Loopback, Port);
        probe.ExclusiveAddressUse = true;
        try { probe.Start(); return true; }
        catch (SocketException) { return false; }
        finally { probe.Stop(); }
    }

    /** A running program can't delete itself, so a copy in the temporary folder does it. */
    static int Uninstall(string[] args)
    {
        bool copy = args.Length > 1 && args[1] == "--from";
        App.Quiet = Array.IndexOf(args, "--quiet") >= 0;
        if (!copy)
        {
            if (!App.Ask("Remove Lumière from this computer?\n\nStremio stays installed, and your settings stay in your Stremio account.")) return 1;
            if (!Stremio.Close("Stremio has to close first. Close it now?")) return 1;
            string temporary = Path.Combine(Path.GetTempPath(), "Lumiere-uninstall.exe");
            File.Copy(Assembly.GetExecutingAssembly().Location, temporary, true);
            string folder = AppDomain.CurrentDomain.BaseDirectory.TrimEnd('\\');
            Process process = Process.Start(new ProcessStartInfo(temporary, "--uninstall --from \"" + folder + "\"" + (App.Quiet ? " --quiet" : "")) { UseShellExecute = false, WorkingDirectory = Path.GetTempPath() });
            return process == null ? 1 : 0;
        }
        System.Threading.Thread.Sleep(1000);
        try
        {
            Installation.Remove(args[2]);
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
