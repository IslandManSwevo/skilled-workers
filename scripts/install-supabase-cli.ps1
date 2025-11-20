param(
    [string]$Version,
    [string]$InstallDir = "$HOME\tools\supabase",
    [switch]$AddToPath
)

Set-StrictMode -Version Latest

function Get-LatestReleaseVersion {
    $releaseUri = 'https://api.github.com/repos/supabase/cli/releases/latest'
    try {
        $response = Invoke-RestMethod -Uri $releaseUri -Headers @{ 'User-Agent' = 'SupabaseCLIInstaller' }
    } catch {
        throw "Unable to reach GitHub releases: $_"
    }
    return $response.tag_name.TrimStart('v')
}

if (-not $Version) {
    Write-Host 'Resolving latest Supabase CLI release...'
    $Version = Get-LatestReleaseVersion
}

$NormalizedVersion = if ($Version.StartsWith('v')) { $Version.TrimStart('v') } else { $Version }
$Tag = "v$NormalizedVersion"
$Arch = 'amd64'
$Platform = "windows_$Arch"
$AssetName = "supabase_${Platform}.tar.gz"
$DownloadUrl = "https://github.com/supabase/cli/releases/download/$Tag/$AssetName"

$TempArchive = Join-Path $env:TEMP "supabase_${Platform}_$NormalizedVersion.tar.gz"
$TempExtractDir = Join-Path $env:TEMP "supabase_install_${Platform}_$NormalizedVersion"

Write-Host "Downloading Supabase CLI $Tag from GitHub..."
Invoke-WebRequest -Uri $DownloadUrl -OutFile $TempArchive -UseBasicParsing -ErrorAction Stop

if (Test-Path $TempExtractDir) {
    Remove-Item -Recurse -Force $TempExtractDir
}
New-Item -ItemType Directory -Force $TempExtractDir | Out-Null

$Tar = Get-Command tar -ErrorAction SilentlyContinue
if (-not $Tar) {
    throw 'tar.exe is required but not found in PATH. Install Windows Subsystem for Linux or the "tar" feature.'
}

& $Tar.Source -xzf $TempArchive -C $TempExtractDir

$ExtractedExe = Join-Path $TempExtractDir 'supabase.exe'
if (-not (Test-Path $ExtractedExe)) {
    throw 'supabase.exe was not found after extracting the archive.'
}

New-Item -ItemType Directory -Force $InstallDir | Out-Null
Copy-Item -Path $ExtractedExe -Destination (Join-Path $InstallDir 'supabase.exe') -Force

Write-Host "Supabase CLI $Tag installed to $InstallDir"

if ($AddToPath) {
    $currentPath = [Environment]::GetEnvironmentVariable('Path', 'User') ?? ''
    $pathParts = $currentPath.Split(';', [System.StringSplitOptions]::RemoveEmptyEntries)
    if (-not ($pathParts -contains $InstallDir)) {
        $newPath = if ($currentPath) { "$currentPath;$InstallDir" } else { $InstallDir }
        [Environment]::SetEnvironmentVariable('Path', $newPath, 'User')
        Write-Host "Added $InstallDir to user PATH. Restart your shell to use the updated PATH."
    } else {
        Write-Host "Install directory already present in user PATH."
    }
}

Remove-Item -Force $TempArchive -ErrorAction SilentlyContinue
Remove-Item -Recurse -Force $TempExtractDir -ErrorAction SilentlyContinue
Write-Host 'Installation complete. Run "supabase version" to verify.'
