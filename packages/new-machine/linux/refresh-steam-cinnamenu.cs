using System.Diagnostics;
using System.Text;
using System.Text.RegularExpressions;

// Test runs redirect Steam paths to an isolated temporary directory.
var testRoot = Environment.GetEnvironmentVariable("STEAM_TEST_ROOT");
var testSteamApps = Environment.GetEnvironmentVariable("STEAM_TEST_STEAMAPPS");

var homeDirectory = testRoot is not null
    ? testRoot
    : Environment.GetFolderPath(Environment.SpecialFolder.UserProfile);

if (string.IsNullOrWhiteSpace(homeDirectory))
{
    Console.Error.WriteLine("Unable to determine the home directory.");
    Environment.Exit(1);
}

var applicationDirectory = testRoot is not null
    ? Path.Combine(testRoot, "applications")
    : Path.Combine(homeDirectory, ".local", "share", "applications");

var steamAppsRoots = testSteamApps is not null
    ? [testSteamApps]
    : new[]
    {
        Path.Combine(homeDirectory, ".steam", "debian-installation", "steamapps"),
        Path.Combine(homeDirectory, ".local", "share", "Steam", "steamapps"),
        Path.Combine(homeDirectory, ".steam", "steam", "steamapps"),
        Path.Combine(homeDirectory, ".var", "app", "com.valvesoftware.Steam", ".local", "share", "Steam", "steamapps")
    };

var steamCommand = testRoot is not null
    ? "steam"
    : File.Exists("/usr/games/steam")
        ? "/usr/games/steam"
        : "steam";

Directory.CreateDirectory(applicationDirectory);

var rootsSeen = new HashSet<string>(StringComparer.Ordinal);
foreach (var steamAppsRoot in steamAppsRoots)
{
    if (Directory.Exists(steamAppsRoot))
    {
        rootsSeen.Add(steamAppsRoot);
    }

    var libraryFolders = Path.Combine(steamAppsRoot, "libraryfolders.vdf");
    if (!File.Exists(libraryFolders))
    {
        continue;
    }

    var text = File.ReadAllText(libraryFolders);
    foreach (Match match in Regex.Matches(text, "\"path\"\\s*\"([^\"]*)\"", RegexOptions.IgnoreCase))
    {
        var libraryPath = match.Groups[1].Value.Replace(@"\\", @"\");
        var candidate = Path.Combine(libraryPath, "steamapps");
        if (Directory.Exists(candidate))
        {
            rootsSeen.Add(candidate);
        }
    }
}

// Remove only entries previously created by this app, identified by X-Steam-AppId.
foreach (var desktopFile in Directory.EnumerateFiles(applicationDirectory, "*.desktop"))
{
    if (File.ReadLines(desktopFile).Any(line => line.StartsWith("X-Steam-AppId=", StringComparison.Ordinal)))
    {
        File.Delete(desktopFile);
    }
}

var appIdsSeen = new HashSet<string>(StringComparer.Ordinal);
foreach (var steamAppsRoot in rootsSeen)
{
    foreach (var manifest in Directory.EnumerateFiles(steamAppsRoot, "appmanifest_*.acf"))
    {
        var fields = ReadVdfFields(File.ReadAllText(manifest));
        var appId = fields.GetValueOrDefault("appid")
            ?? Path.GetFileNameWithoutExtension(manifest)["appmanifest_".Length..];
        var name = fields.GetValueOrDefault("name");
        var stateFlagsText = fields.GetValueOrDefault("stateflags");

        if (string.IsNullOrWhiteSpace(appId) || string.IsNullOrWhiteSpace(name))
        {
            continue;
        }

        if (int.TryParse(stateFlagsText, out var stateFlags) && (stateFlags & 4) == 0)
        {
            continue;
        }

        // Exclude Steam clients and compatibility components that are not games.
        if (IsExcludedSteamApp(name))
        {
            continue;
        }

        if (!appIdsSeen.Add(appId))
        {
            continue;
        }

        var safeName = name
            .Replace("/", "_")
            .Replace("\"", "")
            .Replace('\n', ' ')
            .Replace('\r', ' ');
        var desktopFile = Path.Combine(applicationDirectory, $"{safeName}.desktop");

        // Use the largest existing Steam Hicolor icon without generating or resizing icons.
        var icon = FindSteamIcon(homeDirectory, appId);
        var iconLine = icon is null ? "" : $"Icon={icon}";

        var desktop = string.Join(
            Environment.NewLine,
            "[Desktop Entry]",
            $"Name={name}",
            "Comment=Play this game on Steam",
            $"Exec={steamCommand} steam://rungameid/{appId}",
            iconLine,
            "Terminal=false",
            "Type=Application",
            "Categories=Game;",
            $"X-Steam-AppId={appId}",
            "");

        File.WriteAllText(desktopFile, desktop, new UTF8Encoding(false));
    }
}

RunUpdateDesktopDatabase(applicationDirectory);

Console.WriteLine($"Refreshed {appIdsSeen.Count} Steam game entries in {applicationDirectory}");

static Dictionary<string, string> ReadVdfFields(string text)
{
    var fields = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);
    foreach (Match match in Regex.Matches(text, "\"([^\"]+)\"\\s*\"([^\"]*)\""))
    {
        fields[match.Groups[1].Value.ToLowerInvariant()] = match.Groups[2].Value;
    }

    return fields;
}

static bool IsExcludedSteamApp(string name)
{
    return name.StartsWith("Steam Linux Runtime", StringComparison.Ordinal)
        || name.Equals("Steamworks Common Redistributables", StringComparison.Ordinal)
        || name.StartsWith("Proton ", StringComparison.Ordinal)
        || name.Equals("Proton EasyAntiCheat Runtime", StringComparison.Ordinal)
        || name.Contains("Redistributables", StringComparison.Ordinal);
}

static string? FindSteamIcon(string homeDirectory, string appId)
{
    var iconSizes = new[] { 256, 128, 64, 48, 32, 16 };
    foreach (var iconSize in iconSizes)
    {
        var candidate = Path.Combine(
            homeDirectory,
            ".local",
            "share",
            "icons",
            "hicolor",
            $"{iconSize}x{iconSize}",
            "apps",
            $"steam_icon_{appId}.png");
        if (File.Exists(candidate))
        {
            return candidate;
        }
    }

    return null;
}

static void RunUpdateDesktopDatabase(string applicationDirectory)
{
    try
    {
        using var process = Process.Start(new ProcessStartInfo
        {
            FileName = "update-desktop-database",
            ArgumentList =
            {
                applicationDirectory
            },
            RedirectStandardOutput = true,
            RedirectStandardError = true,
            UseShellExecute = false
        });
        process?.WaitForExit();
    }
    catch
    {
        // Desktop database refresh is optional.
    }
}
