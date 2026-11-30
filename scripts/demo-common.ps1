$ErrorActionPreference = 'Stop'
$ProjectRoot = Split-Path -Parent $PSScriptRoot
$ComposeArgs = @('compose', '-p', 'n8n_telegram', '--project-directory', $ProjectRoot,
    '-f', (Join-Path $ProjectRoot 'docker-compose.yml'))
$privateOverride = Join-Path $ProjectRoot 'docker-compose.override.yml'
if (Test-Path -LiteralPath $privateOverride -PathType Leaf) {
    $ComposeArgs += @('-f', $privateOverride)
}
$DemoVolume = 'n8n_telegram_n8n_data'
$HelperImage = 'alpine:3.22'
$DemoImage = 'n8nio/n8n:2.49.6'
$DemoVersion = '2.49.6'

function Invoke-Docker {
    & docker @args
    if ($LASTEXITCODE -ne 0) { throw "Docker failed (exit $LASTEXITCODE)." }
}

function Get-DemoContainer {
    $id = Invoke-Docker @ComposeArgs ps -aq n8n
    if (!$id) { throw 'The project container was not found.' }
    $container = (Invoke-Docker inspect $id | Out-String | ConvertFrom-Json)
    $mount = @($container.Mounts | Where-Object Destination -eq '/home/node/.n8n')
    if ($container.Name -ne '/n8n_telegram' -or $mount.Count -ne 1 -or $mount[0].Name -ne $DemoVolume) {
        throw 'Unexpected project container or data mount.'
    }
    if ($container.Config.Image -ne $DemoImage) { throw 'Unexpected n8n image.' }
    $container
}

function Assert-PrivateDirectory([string]$Directory) {
    $path = [IO.Path]::GetFullPath($Directory).TrimEnd('\')
    if ($path -eq $ProjectRoot -or $path.StartsWith("$ProjectRoot\", [StringComparison]::OrdinalIgnoreCase)) {
        throw 'Use a private directory outside the repository.'
    }
    if ($path.Contains(',')) { throw 'Docker bind mount paths cannot contain commas.' }
    $path
}

function Test-Archive([string]$Directory, [string]$Name, [switch]$N8n) {
    $mount = "type=bind,source=$Directory,target=/backup,readonly"
    $listing = Invoke-Docker run --rm --network none --mount $mount $HelperImage tar -tzf "/backup/$Name"
    $details = Invoke-Docker run --rm --network none --mount $mount $HelperImage tar -tvzf "/backup/$Name"
    if (!$listing -or @($listing | Where-Object {
        $_ -notmatch '^\./' -or $_ -match '(^|/)\.\.(/|$)|\\|:'
    }).Count -or @($details | Where-Object { $_ -notmatch '^[-d]' }).Count) {
        throw 'Unexpected paths or file types in the archive.'
    }
    if ($N8n -and ('./database.sqlite' -cnotin $listing -or './config' -cnotin $listing)) {
        throw 'The archive must contain database.sqlite and config.'
    }
}

function Write-Checksum([string]$Path) {
    $hash = (Get-FileHash -LiteralPath $Path -Algorithm SHA256).Hash.ToLowerInvariant()
    [IO.File]::WriteAllText("$Path.sha256", "$hash  $([IO.Path]::GetFileName($Path))`n")
    Confirm-Checksum $Path
}

function Confirm-Checksum([string]$Path) {
    $name = [regex]::Escape([IO.Path]::GetFileName($Path))
    $checksum = [IO.File]::ReadAllText("$Path.sha256").Trim()
    if ($checksum -notmatch "^([a-f0-9]{64})  $name$" -or
        (Get-FileHash -LiteralPath $Path -Algorithm SHA256).Hash -ne $Matches[1]) {
        throw 'SHA-256 verification failed.'
    }
}
