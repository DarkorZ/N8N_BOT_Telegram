[CmdletBinding(SupportsShouldProcess, ConfirmImpact = 'High')]
param([string]$BackupDirectory = (Join-Path $env:USERPROFILE 'Documents\ResidencialAdm_Backup'))

. "$PSScriptRoot/demo-common.ps1"
$directory = Assert-PrivateDirectory $BackupDirectory
Invoke-Docker info --format '{{.ServerVersion}}' | Out-Null
$configImages = Invoke-Docker @ComposeArgs config --images
if ($configImages -ne $DemoImage) { throw 'Compose must use the demo image.' }
$version = [IO.File]::ReadAllText((Join-Path $directory 'n8n-version.txt')).Trim()
if ($version -ne $DemoVersion) { throw 'Use the exact n8n version recorded in the backup.' }
$archive = 'n8n_backup.tar.gz'
$dataArchive = 'data_backup.tar.gz'
Confirm-Checksum (Join-Path $directory $archive)
$hasData = Test-Path -LiteralPath (Join-Path $directory $dataArchive)
if ($hasData) { Confirm-Checksum (Join-Path $directory $dataArchive) }
$data = Join-Path $ProjectRoot 'data'

function Assert-FreshTarget {
    if ((Invoke-Docker volume ls --format '{{.Name}}') -contains $DemoVolume -or
        (Invoke-Docker ps -a --format '{{.Names}}') -contains 'n8n_telegram') {
        throw 'The target container or volume already exists. Choose a clean Docker instance.'
    }
    if ($hasData -and (Test-Path -LiteralPath $data)) {
        $item = Get-Item -LiteralPath $data -Force
        if (!$item.PSIsContainer -or ($item.Attributes -band [IO.FileAttributes]::ReparsePoint) -or
            (Get-ChildItem -LiteralPath $data -Force | Where-Object Name -ne '.gitkeep')) {
            throw 'The target data directory must be empty.'
        }
    }
}

Assert-FreshTarget
if (!$PSCmdlet.ShouldProcess($DemoVolume, 'Restore into a new volume and copy private files')) { return }
Invoke-Docker pull $HelperImage | Out-Null
Invoke-Docker pull $DemoImage | Out-Null
if ((Invoke-Docker run --rm --network none $DemoImage --version) -ne $version) {
    throw 'The downloaded image reports an incompatible version.'
}
Test-Archive $directory $archive -N8n
if ($hasData) { Test-Archive $directory $dataArchive }
Assert-FreshTarget
$source = "type=bind,source=$directory,target=/backup,readonly"
Invoke-Docker volume create --label com.docker.compose.project=n8n_telegram --label com.docker.compose.volume=n8n_data $DemoVolume | Out-Null
if (Invoke-Docker ps -aq --filter "volume=$DemoVolume") { throw 'The target volume is already attached.' }
Invoke-Docker run --rm --network none --mount $source --mount "type=volume,source=$DemoVolume,target=/target,volume-nocopy" $HelperImage sh -ec '! find /target -mindepth 1 -maxdepth 1 | grep -q . && tar -xzkf /backup/n8n_backup.tar.gz -C /target && test -s /target/database.sqlite && test -s /target/config'
if ($hasData) {
    New-Item -ItemType Directory -Path $data -Force | Out-Null
    Invoke-Docker run --rm --network none --mount $source --mount "type=bind,source=$data,target=/target" $HelperImage tar -xzkf "/backup/$dataArchive" -C /target
}
Write-Output 'Backup restored. Run start-demo.ps1 after the original bot instance is stopped.'
