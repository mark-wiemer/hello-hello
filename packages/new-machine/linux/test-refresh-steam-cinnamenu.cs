using System.Diagnostics;

var scriptDirectory = FindParentDirectory(Directory.GetCurrentDirectory(), "packages");
scriptDirectory = scriptDirectory is null
    ? Directory.GetCurrentDirectory()
    : Path.Combine(scriptDirectory, "packages", "new-machine", "linux");
var script = Path.Combine(scriptDirectory, "refresh-steam-cinnamenu.cs");

if (!File.Exists(script))
{
    Console.Error.WriteLine($"FAIL: refresh app is missing: {script}");
    Environment.Exit(1);
}

var tempDirectory = Directory.CreateTempSubdirectory("steam-cinnamenu-test");

try
{
    var steamApps = Path.Combine(tempDirectory.FullName, "steamapps");
    Directory.CreateDirectory(steamApps);

    File.WriteAllText(
        Path.Combine(steamApps, "appmanifest_123.acf"),
        """
        "AppState"
        {
            "appid"        "123"
            "name"         "Test Game"
            "StateFlags"   "4"
        }
        """);

    File.WriteAllText(
        Path.Combine(steamApps, "appmanifest_456.acf"),
        """
        "AppState"
        {
            "appid"        "456"
            "name"         "Steam Linux Runtime 1.0"
            "StateFlags"   "4"
        }
        """);

    var iconDirectory = Path.Combine(tempDirectory.FullName, ".local", "share", "icons", "hicolor", "256x256", "apps");
    Directory.CreateDirectory(iconDirectory);
    File.WriteAllBytes(Path.Combine(iconDirectory, "steam_icon_123.png"), []);

    RunRefresh(script, tempDirectory.FullName, steamApps);

    var applicationDirectory = Path.Combine(tempDirectory.FullName, "applications");
    var desktopFile = Path.Combine(applicationDirectory, "Test Game.desktop");
    Assert(File.Exists(desktopFile), "Test game desktop entry was not created");

    var desktop = File.ReadAllText(desktopFile);
    Assert(desktop.Contains("Name=Test Game"), "Test game name is missing");
    Assert(desktop.Contains("Exec=steam steam://rungameid/123"), "Steam launch URI is missing");
    Assert(desktop.Contains("X-Steam-AppId=123"), "Steam app ID marker is missing");
    Assert(
        desktop.Contains($"Icon={iconDirectory}/steam_icon_123.png"),
        "Existing Steam Hicolor icon was not used");

    Assert(
        !File.Exists(Path.Combine(applicationDirectory, "Steam Linux Runtime 1.0.desktop")),
        "Steam runtime desktop entry was created");

    File.Delete(Path.Combine(steamApps, "appmanifest_123.acf"));
    RunRefresh(script, tempDirectory.FullName, steamApps);

    Assert(!File.Exists(desktopFile), "Stale Steam desktop entry was not removed");
    Console.WriteLine("PASS");
}
finally
{
    tempDirectory.Delete(recursive: true);
}

static void RunRefresh(string script, string testRoot, string steamApps)
{
    var startInfo = new ProcessStartInfo
    {
        FileName = "dotnet",
        ArgumentList =
        {
            "run",
            script
        },
        RedirectStandardOutput = true,
        RedirectStandardError = true,
        UseShellExecute = false
    };
    startInfo.Environment["STEAM_TEST_ROOT"] = testRoot;
    startInfo.Environment["STEAM_TEST_STEAMAPPS"] = steamApps;

    var process = Process.Start(startInfo)!;

    var output = process.StandardOutput.ReadToEnd();
    var error = process.StandardError.ReadToEnd();
    process.WaitForExit();

    if (process.ExitCode != 0)
    {
        throw new InvalidOperationException($"Refresh app failed:\n{output}\n{error}");
    }
}

static void Assert(bool condition, string message)
{
    if (!condition)
    {
        throw new InvalidOperationException($"FAIL: {message}");
    }
}

static string? FindParentDirectory(string start, string directoryName)
{
    var directory = new DirectoryInfo(start);
    while (directory is not null)
    {
        if (directory.GetDirectories(directoryName).Length > 0)
        {
            return directory.FullName;
        }

        directory = directory.Parent;
    }

    return null;
}
