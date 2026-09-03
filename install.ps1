[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
# XJadeo Video Sync for Bitwig Studio - One-Click Installer
# Compatible with Windows 10/11 & PowerShell 5.1+ / 7+

$ErrorActionPreference = 'Stop'

Write-Host "================================================================" -ForegroundColor Cyan
Write-Host "  XJadeo Video Sync для Bitwig Studio 6.x — Автоустановка" -ForegroundColor Cyan
Write-Host "================================================================" -ForegroundColor Cyan
Write-Host ""

# 1. Определение целевой папки Bitwig Studio Controller Scripts
$myDocuments = [Environment]::GetFolderPath('MyDocuments')
$targetDir = Join-Path $myDocuments "Bitwig Studio\Controller Scripts\XJadeo"

Write-Host "[1/4] Поиск папки контроллеров Bitwig..." -ForegroundColor Yellow
Write-Host "      Целевая папка: $targetDir"

if (-not (Test-Path -LiteralPath $targetDir)) {
    New-Item -ItemType Directory -Path $targetDir -Force | Out-Null
}

$resourceTarget = Join-Path $targetDir "resource"
if (-not (Test-Path -LiteralPath $resourceTarget)) {
    New-Item -ItemType Directory -Path $resourceTarget -Force | Out-Null
}

# 2. Определение расположения исходных файлов
$scriptDir = $PSScriptRoot

$candidates = @(
    $scriptDir,
    (Join-Path $scriptDir "src"),
    (Join-Path $scriptDir "dist\XJadeo_Video_Sync_Bitwig_6_1_0.4.0")
)

$sourceDir = $null
foreach ($c in $candidates) {
    if (Test-Path -LiteralPath (Join-Path $c "XJadeo Video Sync.control.js")) {
        $sourceDir = $c
        break
    }
}

if (-not $sourceDir) {
    Write-Host "[ERROR] Не удалось найти 'XJadeo Video Sync.control.js'." -ForegroundColor Red
    exit 1
}

Write-Host "[2/4] Копирование файлов скрипта..." -ForegroundColor Yellow

$filesToCopy = @(
    "XJadeo Video Sync.control.js",
    "launch XJadeo.bat",
    "launch-xjadeo.sh",
    "launch-xjadeo.command"
)

foreach ($file in $filesToCopy) {
    $src = Join-Path $sourceDir $file
    if (Test-Path -LiteralPath $src) {
        Copy-Item -LiteralPath $src -Destination $targetDir -Force
        Write-Host "      + Скопирован: $file"
    }
}

# Копирование документации
$docSources = @($sourceDir, $scriptDir)
foreach ($dir in $docSources) {
    $ruGuide = Get-ChildItem -LiteralPath $dir -File -Filter "*_RU.md" -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($ruGuide) {
        Copy-Item -LiteralPath $ruGuide.FullName -Destination (Join-Path $targetDir $ruGuide.Name) -Force
        Write-Host "      + Скопирован: $($ruGuide.Name)"
        break
    }
}

$optionalFiles = @("LICENSE", "XJadeo Video Sync.html", "changelog.html")
foreach ($file in $optionalFiles) {
    foreach ($dir in @($sourceDir, $scriptDir, (Join-Path $scriptDir "dist\XJadeo_Video_Sync_Bitwig_6_1_0.4.0"))) {
        $filePath = Join-Path $dir $file
        if (Test-Path -LiteralPath $filePath) {
            Copy-Item -LiteralPath $filePath -Destination (Join-Path $targetDir $file) -Force
            break
        }
    }
}

# Копирование ресурсов справки
foreach ($rDir in @((Join-Path $sourceDir "resource"), (Join-Path $scriptDir "doc\resource"))) {
    if (Test-Path -LiteralPath $rDir) {
        Copy-Item -Path (Join-Path $rDir "*") -Destination $resourceTarget -Recurse -Force -ErrorAction SilentlyContinue
        break
    }
}

Write-Host "      Все файлы успешно скопированы!" -ForegroundColor Green

# 3. Проверка наличия плеера XJadeo
Write-Host "[3/4] Проверка наличия видеоплеера XJadeo..." -ForegroundColor Yellow

$xjadeoCheckPaths = @(
    "$env:ProgramFiles\xjadeo\xjadeo.exe",
    "$env:ProgramFiles\Apps\xjadeo\xjadeo.exe",
    "${env:ProgramFiles(x86)}\xjadeo\xjadeo.exe",
    (Join-Path $targetDir "xjadeo.exe")
)

$foundXJadeo = $null
foreach ($path in $xjadeoCheckPaths) {
    if (Test-Path -LiteralPath $path) {
        $foundXJadeo = $path
        break
    }
}

if (-not $foundXJadeo) {
    $cmd = Get-Command xjadeo.exe -ErrorAction SilentlyContinue
    if ($cmd) {
        $foundXJadeo = $cmd.Source
    }
}

if ($foundXJadeo) {
    Write-Host "      [OK] XJadeo обнаружен: $foundXJadeo" -ForegroundColor Green
} else {
    Write-Host "      [!] XJadeo пока не установлен в системе." -ForegroundColor Yellow
    Write-Host "          Для воспроизведения видео скачайте бесплатный плеер XJadeo (0.8.15+):" -ForegroundColor Yellow
    Write-Host "          https://xjadeo.sourceforge.net/download.html" -ForegroundColor Cyan
}

# 4. Создание ярлыка на Рабочем столе
Write-Host "[4/4] Создание ярлыка на Рабочем столе..." -ForegroundColor Yellow

try {
    $desktopPath = [Environment]::GetFolderPath('Desktop')
    $shortcutPath = Join-Path $desktopPath "XJadeo (Bitwig Video Sync).lnk"
    $wsh = New-Object -ComObject WScript.Shell
    $shortcut = $wsh.CreateShortcut($shortcutPath)
    $shortcut.TargetPath = (Join-Path $targetDir "launch XJadeo.bat")
    $shortcut.WorkingDirectory = $targetDir
    $shortcut.Description = "Запуск видеоплеера XJadeo с OSC-сервером для Bitwig Studio"
    $shortcut.Save()
    Write-Host "      [OK] Ярлык создан: 'XJadeo (Bitwig Video Sync)'" -ForegroundColor Green
} catch {
    Write-Host "      [INFO] Не удалось создать ярлык на рабочем столе (не критично)."
}

Write-Host ""
Write-Host "================================================================" -ForegroundColor Green
Write-Host "                 УСТАНОВКА УСПЕШНО ЗАВЕРШЕНА!                   " -ForegroundColor Green
Write-Host "================================================================" -ForegroundColor Green
Write-Host ""
Write-Host "Что делать дальше:" -ForegroundColor White
Write-Host " 1. Запустите плеер через ярлык на Рабочем столе" -ForegroundColor White
Write-Host "    'XJadeo (Bitwig Video Sync)' (или файл 'launch XJadeo.bat')." -ForegroundColor Gray
Write-Host " 2. Откройте Bitwig Studio." -ForegroundColor White
Write-Host " 3. В Bitwig перейдите в:" -ForegroundColor White
Write-Host "    Settings (значок Bitwig) -> Controllers -> Add Controller" -ForegroundColor Cyan
Write-Host " 4. Выберите Vendor: 'XJadeo', Product: 'XJadeo Video Sync' -> Add." -ForegroundColor Cyan
Write-Host " 5. В панели 'Studio I/O' проекта Bitwig укажите полный путь к видеофайлу." -ForegroundColor White
Write-Host ""
Write-Host "Подробная инструкция открывается по кнопке '?' в настройках контроллера" -ForegroundColor Gray
Write-Host "или в файле ИНСТРУКЦИЯ_RU.md." -ForegroundColor Gray
Write-Host "================================================================" -ForegroundColor Green
