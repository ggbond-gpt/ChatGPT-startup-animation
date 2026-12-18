# Run from a Windows PowerShell or PowerShell terminal on Windows 10 or 11.
$ErrorActionPreference = 'Stop'
$framework = Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319'
if (-not (Test-Path -LiteralPath "$framework\csc.exe")) {
    $framework = Join-Path $env:WINDIR 'Microsoft.NET\Framework\v4.0.30319'
}
$refs = @('WindowsBase','PresentationCore','PresentationFramework','UIAutomationClient','UIAutomationTypes') |
    ForEach-Object { "/reference:$framework\WPF\$_.dll" }
$target = Join-Path $PSScriptRoot 'SnowBoot.exe'
& "$framework\csc.exe" /nologo /target:winexe /platform:anycpu /optimize+ /codepage:65001 /utf8output `
    "/out:$target" "/win32icon:$PSScriptRoot\src\Snow.ico" "/reference:$framework\System.Xaml.dll" `
    "/reference:$framework\Microsoft.CSharp.dll" $refs "$PSScriptRoot\src\SnowBoot.cs"
if ($LASTEXITCODE -ne 0) { throw "C# build failed ($LASTEXITCODE)" }
Write-Output "Built $target"
