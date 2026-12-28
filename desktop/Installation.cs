// What the installer puts on the computer, for this Windows user only, and how it is taken away again.
using System;
using System.IO;
using System.Reflection;
using Microsoft.Win32;

static class Installation
{
    const string UninstallKey = @"Software\Microsoft\Windows\CurrentVersion\Uninstall\Lumiere";
    public static readonly string[] Files = { "Lumiere.exe", "Uninstall.exe", "web-server.js", "LICENSE.md", "LICENSE-shell.md" };
    /** From 1.1.0. */
    public static readonly string[] OldFiles = { "launch.js", "allow-lumiere.js" };
    /** The page's data, such as the login. Its name comes from Lumiere.exe. */
    const string Profile = "Lumiere.exe.WebView2";

    public static string DefaultFolder { get { return Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Programs", "Lumiere"); } }

    static string[] Shortcuts
    {
        get
        {
            return new[] {
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.Programs), "Lumière.lnk"),
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory), "Lumière.lnk"),
            };
        }
    }

    public static void Register(string folder, string version, long bytes)
    {
        string program = Path.Combine(folder, "Lumiere.exe"), uninstaller = Path.Combine(folder, "Uninstall.exe");
        bool update = false;
        using (RegistryKey old = Registry.CurrentUser.OpenSubKey(UninstallKey)) update = old != null;
        // An update doesn't bring back a desktop shortcut that was deleted.
        AddShortcut(Shortcuts[0], program);
        if (!update) AddShortcut(Shortcuts[1], program);
        using (RegistryKey key = Registry.CurrentUser.CreateSubKey(UninstallKey))
        {
            key.SetValue("DisplayName", App.Name);
            key.SetValue("DisplayVersion", version);
            key.SetValue("DisplayIcon", program);
            key.SetValue("Publisher", "Adefender");
            key.SetValue("URLInfoAbout", "https://github.com/Adefender/Lumiere");
            key.SetValue("InstallLocation", folder);
            key.SetValue("UninstallString", "\"" + uninstaller + "\"");
            key.SetValue("QuietUninstallString", "\"" + uninstaller + "\" --quiet");
            key.SetValue("EstimatedSize", (int)(bytes / 1024), RegistryValueKind.DWord);
            key.SetValue("NoModify", 1, RegistryValueKind.DWord);
            key.SetValue("NoRepair", 1, RegistryValueKind.DWord);
        }
    }

    static void AddShortcut(string file, string program)
    {
        // The scripting object may not know the letter è, so the file gets its name afterwards.
        string plain = Path.Combine(Path.GetDirectoryName(file), "Lumiere-new.lnk");
        Type type = Type.GetTypeFromProgID("WScript.Shell");
        object shell = Activator.CreateInstance(type);
        object link = type.InvokeMember("CreateShortcut", BindingFlags.InvokeMethod, null, shell, new object[] { plain });
        Type linkType = link.GetType();
        linkType.InvokeMember("TargetPath", BindingFlags.SetProperty, null, link, new object[] { program });
        linkType.InvokeMember("WorkingDirectory", BindingFlags.SetProperty, null, link, new object[] { Path.GetDirectoryName(program) });
        linkType.InvokeMember("Save", BindingFlags.InvokeMethod, null, link, null);
        File.Delete(file);
        File.Move(plain, file);
    }

    /** Only deletes what was installed; anything else in the folder stays. */
    public static void Remove(string folder)
    {
        if (!File.Exists(Path.Combine(folder, "web-server.js"))) throw new IOException("it isn't in " + folder);
        foreach (string shortcut in Shortcuts) File.Delete(shortcut);
        foreach (string name in new[] { "web", Profile })
        {
            string directory = Path.Combine(folder, name);
            Programs.Retry(() => { if (Directory.Exists(directory)) Directory.Delete(directory, true); });
        }
        foreach (string file in Files) Programs.Retry(() => File.Delete(Path.Combine(folder, file)));
        foreach (string data in new[] { Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData), Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData) })
        {
            // The window's position, and downloaded updates.
            string directory = Path.Combine(data, "Lumiere");
            if (Directory.Exists(directory)) Directory.Delete(directory, true);
        }
        if (Directory.GetFileSystemEntries(folder).Length == 0) Directory.Delete(folder);
        Registry.CurrentUser.DeleteSubKeyTree(UninstallKey, false);
    }
}
