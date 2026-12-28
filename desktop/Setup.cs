// Lumiere-Setup-<version>.exe: puts Lumière into this user's programs, no administrator needed. The files are inside it, as files.zip.
// "--quiet" installs without questions, "--folder <path>" somewhere else.
using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.IO.Compression;
using System.Reflection;
using System.Threading;
using System.Windows.Forms;

static class Setup
{
    static readonly string Version = Assembly.GetExecutingAssembly().GetName().Version.ToString(3);

    [STAThread]
    static int Main(string[] args)
    {
        Application.EnableVisualStyles();
        App.Quiet = Array.IndexOf(args, "--quiet") >= 0;
        int at = Array.IndexOf(args, "--folder");
        string folder = at >= 0 && at + 1 < args.Length ? Path.GetFullPath(args[at + 1]) : Installation.DefaultFolder;
        bool update = File.Exists(Path.Combine(folder, "Lumiere.exe"));

        if (!App.Ask(update ? "Update Lumière to version " + Version + "?" : "Install Lumière " + Version + "?\n\nIt opens in the Stremio app, which stays as it is.")) return 1;
        if (!Stremio.Require()) return 1;
        if (!Stremio.Close("Stremio has to close first. Close it now?")) return 1;

        Exception problem = null;
        using (Form window = Progress())
        {
            Thread work = new Thread(() =>
            {
                try { Installation.Register(folder, Version, Extract(folder)); }
                catch (Exception error) { problem = error; }
                if (!App.Quiet) window.BeginInvoke(new Action(window.Close));
            });
            work.SetApartmentState(ApartmentState.STA);
            if (App.Quiet) { work.Start(); work.Join(); }
            else { window.Shown += (sender, e) => work.Start(); Application.Run(window); work.Join(); }
        }
        if (problem != null)
        {
            App.Fail("Lumière couldn't be installed: " + problem.Message);
            return 1;
        }
        if (!App.Quiet && App.Ask("Lumière is installed. You'll find it in the Start menu.\n\nOpen it now?")) Process.Start(Path.Combine(folder, "Lumiere.exe"));
        return 0;
    }

    static Form Progress()
    {
        Form form = new Form { Text = App.Name, FormBorderStyle = FormBorderStyle.FixedDialog, StartPosition = FormStartPosition.CenterScreen, ControlBox = false, AutoScaleMode = AutoScaleMode.Dpi, ClientSize = new Size(340, 90), Font = SystemFonts.MessageBoxFont };
        form.Icon = Icon.ExtractAssociatedIcon(Assembly.GetExecutingAssembly().Location);
        form.Controls.Add(new Label { Text = "Installing Lumière…", AutoSize = true, Location = new Point(18, 16) });
        form.Controls.Add(new ProgressBar { Style = ProgressBarStyle.Marquee, Location = new Point(20, 46), Size = new Size(300, 20) });
        return form;
    }

    /** Returns how much space it takes. The old files go only once all new ones are there. */
    static long Extract(string folder)
    {
        string fresh = Path.Combine(folder, "new"), web = Path.Combine(folder, "web");
        if (Directory.Exists(fresh)) Directory.Delete(fresh, true);
        Directory.CreateDirectory(fresh);
        long bytes = 0;
        using (Stream stream = Assembly.GetExecutingAssembly().GetManifestResourceStream("files.zip"))
        using (ZipArchive zip = new ZipArchive(stream, ZipArchiveMode.Read))
        {
            zip.ExtractToDirectory(fresh);
            foreach (ZipArchiveEntry entry in zip.Entries) bytes += entry.Length;
        }
        if (Directory.Exists(web)) Directory.Delete(web, true);
        Directory.Move(Path.Combine(fresh, "web"), web);
        foreach (string file in Installation.Files)
        {
            File.Delete(Path.Combine(folder, file));
            File.Move(Path.Combine(fresh, file), Path.Combine(folder, file));
        }
        Directory.Delete(fresh, true);
        return bytes;
    }
}
