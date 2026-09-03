$ErrorActionPreference = 'Stop'

$projectRoot = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$distRoot = [System.IO.Path]::GetFullPath((Join-Path $projectRoot 'dist'))
$releaseName = 'XJadeo_Video_Sync_Bitwig_6_1_0.4.0'
$targetDirectory = [System.IO.Path]::GetFullPath((Join-Path $distRoot $releaseName))
$zipPath = [System.IO.Path]::GetFullPath((Join-Path $distRoot ($releaseName + '.zip')))

if (-not $targetDirectory.StartsWith($distRoot + [System.IO.Path]::DirectorySeparatorChar, [System.StringComparison]::OrdinalIgnoreCase)) {
    throw 'Refusing to build outside the dist directory.'
}

New-Item -ItemType Directory -Path $distRoot -Force | Out-Null

if (Test-Path -LiteralPath $targetDirectory) {
    $targetItem = Get-Item -LiteralPath $targetDirectory -Force
    if ($targetItem.Attributes -band [System.IO.FileAttributes]::ReparsePoint) {
        throw 'Refusing to replace a release directory that is a reparse point.'
    }
    Remove-Item -LiteralPath $targetDirectory -Recurse -Force
}

New-Item -ItemType Directory -Path $targetDirectory | Out-Null
New-Item -ItemType Directory -Path (Join-Path $targetDirectory 'resource') | Out-Null

Copy-Item -LiteralPath (Join-Path $projectRoot 'src/XJadeo Video Sync.control.js') -Destination $targetDirectory
Copy-Item -LiteralPath (Join-Path $projectRoot 'src/launch XJadeo.bat') -Destination $targetDirectory
Copy-Item -LiteralPath (Join-Path $projectRoot 'src/launch-xjadeo.sh') -Destination $targetDirectory
Copy-Item -LiteralPath (Join-Path $projectRoot 'src/launch-xjadeo.command') -Destination $targetDirectory
Copy-Item -LiteralPath (Join-Path $projectRoot 'install.bat') -Destination $targetDirectory
Copy-Item -LiteralPath (Join-Path $projectRoot 'install.ps1') -Destination $targetDirectory
Copy-Item -LiteralPath (Join-Path $projectRoot 'install.sh') -Destination $targetDirectory
Copy-Item -LiteralPath (Join-Path $projectRoot 'LICENSE') -Destination $targetDirectory
$russianGuides = @(Get-ChildItem -LiteralPath $projectRoot -File -Filter '*_RU.md')
if ($russianGuides.Count -ne 1) {
    throw 'Expected exactly one Russian guide matching *_RU.md.'
}
Copy-Item -LiteralPath $russianGuides[0].FullName -Destination $targetDirectory
Copy-Item -LiteralPath (Join-Path $projectRoot 'doc/resource/help.css') -Destination (Join-Path $targetDirectory 'resource')
Copy-Item -LiteralPath (Join-Path $projectRoot 'doc/resource/xjadeo-console-original-frame-rate.png') -Destination (Join-Path $targetDirectory 'resource')

& node (Join-Path $projectRoot 'scripts/render-docs.js') `
    (Join-Path $projectRoot 'doc/help.md') `
    (Join-Path $projectRoot 'Changelog.md') `
    $targetDirectory

if ($LASTEXITCODE -ne 0) {
    throw 'Documentation rendering failed.'
}

if (Test-Path -LiteralPath $zipPath) {
    Remove-Item -LiteralPath $zipPath -Force
}

Compress-Archive -Path (Join-Path $targetDirectory '*') -DestinationPath $zipPath -CompressionLevel Optimal

Write-Output "Built: $zipPath"
