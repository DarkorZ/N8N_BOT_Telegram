[CmdletBinding(SupportsShouldProcess)]
param([string]$TunnelUrl)

. "$PSScriptRoot/demo-common.ps1"
Invoke-Docker info --format '{{.ServerVersion}}' | Out-Null
Invoke-Docker compose version | Out-Null
if (!(Get-Command cloudflared -CommandType Application -ErrorAction SilentlyContinue)) {
    throw 'Install Cloudflared and reopen PowerShell.'
}
if (!$TunnelUrl) { $TunnelUrl = Read-Host 'Quick Tunnel HTTPS URL' }
if ($TunnelUrl -notmatch '\Ahttps://[a-z0-9-]+\.trycloudflare\.com/?\z') {
    throw 'Enter the HTTPS origin of the current Cloudflare Quick Tunnel.'
}
$TunnelUrl = $TunnelUrl.TrimEnd('/') + '/'
if (Test-Path Env:N8N_WEBHOOK_URL) { throw 'Clear N8N_WEBHOOK_URL from the PowerShell environment first.' }
if ((Invoke-Docker volume ls --format '{{.Name}}') -notcontains $DemoVolume) {
    throw 'Restore the private backup before starting the demo.'
}
$file = Join-Path $ProjectRoot '.env'
if (!(Test-Path -LiteralPath $file -PathType Leaf)) { throw 'Copy .env.example to .env first.' }
$bytes = [IO.File]::ReadAllBytes($file)
$encoding = [Text.UTF8Encoding]::new($false, $true)
$original = $encoding.GetString($bytes)
$pattern = [regex]'(?m)(?<=^|\uFEFF)[ \t]*N8N_WEBHOOK_URL[ \t]*=[^\r\n]*'
if ($pattern.Matches($original).Count -ne 1) { throw 'Expected exactly one N8N_WEBHOOK_URL assignment in .env.' }
if (!$PSCmdlet.ShouldProcess('n8n_telegram', 'Update the tunnel address and start the demo')) { return }
$updated = $pattern.Replace($original, "N8N_WEBHOOK_URL=$TunnelUrl")
try {
    [IO.File]::WriteAllBytes($file, $encoding.GetBytes($updated))
    Invoke-Docker @ComposeArgs config --quiet 2>$null | Out-Null
    if ((Invoke-Docker @ComposeArgs config --images) -ne $DemoImage) { throw 'Unexpected Compose image.' }
    Invoke-Docker @ComposeArgs up -d --no-deps n8n | Out-Null
} catch {
    [IO.File]::WriteAllBytes($file, $bytes)
    throw 'Demo startup failed. The original .env was restored.'
}
Write-Output 'Open http://localhost:5678 and sign in. Publish the Telegram workflow in the editor.'
Write-Output 'If already published, unpublish and publish it again if the webhook needs to be registered.'
Write-Output 'Send /start in Telegram and verify the menu without listening for a test event.'
