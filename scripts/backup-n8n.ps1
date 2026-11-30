[CmdletBinding(SupportsShouldProcess, ConfirmImpact = 'High')]
param([string]$BackupDirectory = (Join-Path $env:USERPROFILE 'Documents\ResidencialAdm_Backup'))

. "$PSScriptRoot/demo-common.ps1"
$directory = Assert-PrivateDirectory $BackupDirectory
Invoke-Docker info --format '{{.ServerVersion}}' | Out-Null
$container = Get-DemoContainer
if ($container.State.Status -notin @('running', 'exited', 'created')) { throw 'Unexpected container state.' }
$archive = 'n8n_backup.tar.gz'
$dataArchive = 'data_backup.tar.gz'
foreach ($name in @($archive, "$archive.sha256", $dataArchive, "$dataArchive.sha256", 'n8n-version.txt')) {
    if (Test-Path -LiteralPath (Join-Path $directory $name)) { throw 'A backup already exists. Choose a new private directory.' }
}
if (!$PSCmdlet.ShouldProcess('n8n_telegram', 'Stop temporarily if running and create a private backup')) { return }
Invoke-Docker pull $HelperImage | Out-Null
$version = if ($container.State.Running) { Invoke-Docker exec $container.Id n8n --version } else {
    Invoke-Docker run --rm --network none $container.Image --version
}
if ($version -ne $DemoVersion) { throw 'Unexpected n8n version.' }

New-Item -ItemType Directory -Path $directory -Force | Out-Null
$staging = New-Item -ItemType Directory -Path (Join-Path $directory ([guid]::NewGuid().ToString()))
$volumeMount = "type=volume,source=$DemoVolume,target=/source,readonly"
$destination = "type=bind,source=$($staging.FullName),target=/backup"
try {
    if ($container.State.Running) { Invoke-Docker stop $container.Id | Out-Null }
    if (Invoke-Docker ps -q --filter "volume=$DemoVolume") { throw 'The source volume still has a running container.' }
    Invoke-Docker run --rm --network none --mount $volumeMount --mount $destination $HelperImage tar -czf "/backup/$archive" -C /source .
    $data = Join-Path $ProjectRoot 'data'
    if ((Test-Path -LiteralPath $data) -and (Get-ChildItem -LiteralPath $data -Force | Where-Object Name -ne '.gitkeep')) {
        Invoke-Docker run --rm --network none --mount "type=bind,source=$data,target=/source,readonly" --mount $destination $HelperImage tar -czf "/backup/$dataArchive" -C /source .
    }
} finally {
    if ($container.State.Running) { Invoke-Docker start $container.Id | Out-Null }
}

Test-Archive $staging.FullName $archive -N8n
Write-Checksum (Join-Path $staging.FullName $archive)
if (Test-Path -LiteralPath (Join-Path $staging.FullName $dataArchive)) {
    Test-Archive $staging.FullName $dataArchive
    Write-Checksum (Join-Path $staging.FullName $dataArchive)
}
[IO.File]::WriteAllText((Join-Path $staging.FullName 'n8n-version.txt'), "$DemoVersion`n")
foreach ($file in Get-ChildItem -LiteralPath $staging.FullName -File) {
    [IO.File]::Move($file.FullName, (Join-Path $directory $file.Name))
}
[IO.Directory]::Delete($staging.FullName)
foreach ($name in @($archive, $dataArchive)) {
    $path = Join-Path $directory $name
    if (Test-Path -LiteralPath $path) {
        Confirm-Checksum $path
        Write-Output "$path | $((Get-Item -LiteralPath $path).Length) bytes | SHA-256 OK"
    }
}
if ($container.Config.Env -match '^N8N_ENCRYPTION_KEY(_FILE)?=.+') {
    Write-Output 'Transfer the external encryption key privately before starting the restored instance.'
}
