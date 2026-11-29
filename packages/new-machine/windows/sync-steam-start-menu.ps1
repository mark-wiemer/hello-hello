[CmdletBinding(SupportsShouldProcess)]
param(
  [string]$ShortcutDirectory = (Join-Path $env:APPDATA 'Microsoft\Windows\Start Menu\Programs\Steam Games')
)

$ErrorActionPreference = 'Stop'

function Get-SteamInstallPath {
  $registryPaths = @(
    'HKCU:\Software\Valve\Steam',
    'HKLM:\SOFTWARE\WOW6432Node\Valve\Steam',
    'HKLM:\SOFTWARE\Valve\Steam'
  )

  foreach ($registryPath in $registryPaths) {
    $properties = Get-ItemProperty -Path $registryPath -ErrorAction SilentlyContinue
    if ($properties.InstallPath -and (Test-Path $properties.InstallPath)) {
      return $properties.InstallPath
    }

    if ($properties.SteamPath -and (Test-Path $properties.SteamPath)) {
      return $properties.SteamPath
    }
  }

  throw 'Steam installation was not found in the registry.'
}

function Get-SteamLibraryPaths {
  param([Parameter(Mandatory)][string]$SteamPath)

  $libraryFile = Join-Path $SteamPath 'steamapps\libraryfolders.vdf'
  if (-not (Test-Path $libraryFile)) {
    return @($SteamPath)
  }

  $paths = [System.Collections.Generic.List[string]]::new()
  $null = $paths.Add($SteamPath)
  $content = Get-Content -Path $libraryFile -Raw
  foreach ($match in [regex]::Matches($content, '(?m)^\s*"path"\s+"([^"]+)"')) {
    $libraryPath = $match.Groups[1].Value -replace '\\\\', '\'
    if ((Test-Path $libraryPath) -and -not $paths.Contains($libraryPath)) {
      $null = $paths.Add($libraryPath)
    }
  }

  return $paths
}

function Get-InstalledSteamGames {
  param([Parameter(Mandatory)][string[]]$LibraryPaths)

  $seenAppIds = @{}
  foreach ($libraryPath in $LibraryPaths) {
    $steamAppsPath = Join-Path $libraryPath 'steamapps'
    if (-not (Test-Path $steamAppsPath)) {
      continue
    }

    foreach ($manifest in Get-ChildItem $steamAppsPath -Filter 'appmanifest_*.acf' -File) {
      $content = Get-Content -Path $manifest.FullName -Raw
      $appId = [regex]::Match($manifest.BaseName, '\d+').Value
      $name = [regex]::Match($content, '"name"\s+"([^"]+)"').Groups[1].Value
      $installDirectoryName = [regex]::Match($content, '"installdir"\s+"([^"]+)"').Groups[1].Value

      if (
        -not $appId -or
        -not $name -or
        $name -match 'Redistributable|Steamworks' -or
        -not $installDirectoryName
      ) {
        continue
      }

      if ($seenAppIds.ContainsKey($appId)) {
        continue
      }

      $installDirectory = Join-Path (Join-Path $libraryPath 'steamapps\common') $installDirectoryName
      if (Test-Path $installDirectory) {
        $seenAppIds[$appId] = $true
        [pscustomobject]@{
          AppId = $appId
          InstallDirectory = $installDirectory
          Name = $name
        }
      }
    }
  }
}

function Get-SafeShortcutName {
  param([Parameter(Mandatory)][string]$Name)

  return ($Name -replace '[<>:"/\\|?*]', '-')
}

function Get-ShortcutIcon {
  param(
    [Parameter(Mandatory)]$Game,
    [Parameter(Mandatory)][string]$TaskbarDirectory,
    [Parameter(Mandatory)][string]$SteamExecutable,
    [Parameter(Mandatory)]$Shell
  )

  $safeName = Get-SafeShortcutName $Game.Name
  $taskbarShortcut = Get-ChildItem $TaskbarDirectory -Filter "$safeName.lnk" -File -ErrorAction SilentlyContinue
  if ($taskbarShortcut) {
    $pinnedShortcut = $Shell.CreateShortcut($taskbarShortcut.FullName)
    if ($pinnedShortcut.IconLocation) {
      return $pinnedShortcut.IconLocation
    }
  }

  $gameExecutable = Get-ChildItem $Game.InstallDirectory -Filter '*.exe' -File -ErrorAction SilentlyContinue |
    Where-Object { $_.Name -notmatch 'crash|helper|createdump|jabswitch|jaccess|java(w)?|uninstall' } |
    Select-Object -First 1
  if ($gameExecutable) {
    return "$($gameExecutable.FullName),0"
  }

  return "$SteamExecutable,0"
}

$steamPath = Get-SteamInstallPath
$steamExecutable = Join-Path $steamPath 'steam.exe'
$taskbarDirectory = Join-Path $env:APPDATA 'Microsoft\Internet Explorer\Quick Launch\User Pinned\TaskBar'
$shell = New-Object -ComObject WScript.Shell
$games = @(Get-InstalledSteamGames -LibraryPaths (Get-SteamLibraryPaths -SteamPath $steamPath))
$expectedShortcuts = @{}

if ($PSCmdlet.ShouldProcess($ShortcutDirectory, 'Create Steam game shortcut directory')) {
  New-Item -ItemType Directory -Path $ShortcutDirectory -Force | Out-Null
}

foreach ($game in $games) {
  $safeName = Get-SafeShortcutName $game.Name
  $shortcutPath = Join-Path $ShortcutDirectory "$safeName.lnk"
  $expectedShortcuts[$shortcutPath] = $true
  $icon = Get-ShortcutIcon -Game $game -TaskbarDirectory $taskbarDirectory -SteamExecutable $steamExecutable -Shell $shell

  if ($PSCmdlet.ShouldProcess($shortcutPath, "Create or update shortcut for $($game.Name)")) {
    $shortcut = $shell.CreateShortcut($shortcutPath)
    $shortcut.TargetPath = $steamExecutable
    $shortcut.Arguments = "-applaunch $($game.AppId)"
    $shortcut.WorkingDirectory = $steamPath
    $shortcut.Description = "Launch $($game.Name) through Steam"
    $shortcut.IconLocation = $icon
    $shortcut.Save()
  }
}

if (Test-Path $ShortcutDirectory) {
  foreach ($shortcutPath in Get-ChildItem $ShortcutDirectory -Filter '*.lnk' -File) {
    $shortcut = $shell.CreateShortcut($shortcutPath.FullName)
    $isSteamGameShortcut = (
      [string]::Equals($shortcut.TargetPath, $steamExecutable, [System.StringComparison]::OrdinalIgnoreCase) -and
      $shortcut.Arguments -match '^\s*-applaunch\s+\d+\s*$'
    )
    if ($isSteamGameShortcut -and -not $expectedShortcuts.ContainsKey($shortcutPath.FullName)) {
      if ($PSCmdlet.ShouldProcess($shortcutPath.FullName, 'Remove stale Steam game shortcut')) {
        Remove-Item $shortcutPath.FullName
      }
    }
  }
}

Write-Output "Synchronized $($games.Count) installed Steam game shortcut(s) in $ShortcutDirectory."
