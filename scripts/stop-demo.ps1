[CmdletBinding(SupportsShouldProcess, ConfirmImpact = 'High')]
param()

. "$PSScriptRoot/demo-common.ps1"
Invoke-Docker info --format '{{.ServerVersion}}' | Out-Null
$container = Get-DemoContainer
if ($PSCmdlet.ShouldProcess($container.Name, 'Stop the n8n service')) {
    Invoke-Docker @ComposeArgs stop n8n | Out-Null
    Write-Output 'Close the matching Cloudflare Quick Tunnel with Ctrl+C in its terminal.'
    Write-Output 'Keep only one instance of this Telegram bot active.'
}
