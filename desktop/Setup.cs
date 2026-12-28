// Lumiere-Setup-<version>.exe: puts Lumière into this user's programs, no administrator needed. The files are inside it, as files.zip.
// "--quiet" installs without questions, "--folder <path>" somewhere else. Lumière itself starts it with "--update" when the user
// chose to update: no questions, but the progress and any problem are shown, and the new version opens.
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
        string program = Path.Combine(folder, "Lumiere.exe");
        bool update = File.Exists(program);

        bool fromApp = Array.IndexOf(args, "--update") >= 0;

        if (fromApp)
        {
            // It is closing by itself.
            for (int i = 0; i < 40 && Programs.Lumiere(folder).Count > 0; i++) Thread.Sleep(250);
            foreach (Process process in Programs.Lumiere(folder)) Programs.End(process);
        }
        else
        {
            if (!App.Ask(update ? "Update Lumière to version " + Version + "?" : "Install Lumière " + Version + "?")) return 1;
            if (!Stremio.Require()) return 1;
            if (!Programs.CloseLumiere(folder)) return 1;
            if (File.Exists(Path.Combine(folder, "launch.js")) && Stremio.Running)
            {
                if (!App.Ask("Stremio has to close first, because the old version of Lumière runs in it. Close it now?")) return 1;
                Stremio.CloseOldLumiere();
            }
        }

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
            if (fromApp && File.Exists(program)) Process.Start(program);
            return 1;
        }
        if (fromApp || (!App.Quiet && App.Ask("Lumière is installed. You'll find it in the Start menu.\n\nOpen it now?"))) Process.Start(program);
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
        // The program first: if it is still locked, the old version stays whole.
        Programs.Retry(() => File.Delete(Path.Combine(folder, "Lumiere.exe")));
        Programs.Retry(() => { if (Directory.Exists(web)) Directory.Delete(web, true); });
        Programs.Retry(() => Directory.Move(Path.Combine(fresh, "web"), web));
        foreach (string file in Installation.Files)
        {
            File.Delete(Path.Combine(folder, file));
            File.Move(Path.Combine(fresh, file), Path.Combine(folder, file));
        }
        foreach (string file in Installation.OldFiles) File.Delete(Path.Combine(folder, file));
        Directory.Delete(fresh, true);
        return bytes;
    }
}
