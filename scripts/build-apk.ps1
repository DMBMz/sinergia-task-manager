# Script to package and install Sinergia APK on device via USB (ADB)
$ErrorActionPreference = "Stop"

$tempRoot = [System.IO.Path]::GetTempPath()
$work = Join-Path $tempRoot "sinergia_apk_build"
$projectRoot = if ($PSScriptRoot) { (Resolve-Path "$PSScriptRoot\..").Path } else { Get-Location }
$signerJar = "$env:USERPROFILE\uber-apk-signer.jar"
$apktoolJar = "$env:USERPROFILE\apktool.jar"
$adbExe = "$env:USERPROFILE\platform-tools\adb.exe"
$foundJre = Get-ChildItem -Path $env:USERPROFILE -Filter "java.exe" -Recurse -ErrorAction SilentlyContinue | Select-Object -First 1
$javaExe = if (Get-Command java -ErrorAction SilentlyContinue) { "java" } elseif ($foundJre) { $foundJre.FullName } else { "java" }

if (-not (Test-Path $signerJar)) {
    Write-Host ">>> Downloading uber-apk-signer.jar..."
    [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
    Invoke-WebRequest -Uri "https://github.com/patrickfav/uber-apk-signer/releases/download/v1.3.0/uber-apk-signer-1.3.0.jar" -OutFile $signerJar -UseBasicParsing
}

if (-not (Test-Path $apktoolJar)) {
    Write-Host ">>> Downloading apktool.jar..."
    [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
    Invoke-WebRequest -Uri "https://bitbucket.org/iBotPeaches/apktool/downloads/apktool_2.9.3.jar" -OutFile $apktoolJar -UseBasicParsing
}

if (-not (Test-Path $adbExe)) {
    Write-Host ">>> Downloading Android platform-tools (ADB)..."
    $ptZip = Join-Path $tempRoot "platform-tools.zip"
    [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
    Invoke-WebRequest -Uri "https://dl.google.com/android/repository/platform-tools-latest-windows.zip" -OutFile $ptZip -UseBasicParsing
    Expand-Archive -Path $ptZip -DestinationPath $env:USERPROFILE -Force
}

Write-Host ">>> Cleaning temp directory: $work"
if (Test-Path $work) {
    Remove-Item $work -Recurse -Force
}
New-Item -ItemType Directory -Path $work -Force | Out-Null

$baseApk = Join-Path $projectRoot "mobile\www\sinergia.apk"
$decodeDir = Join-Path $work "decoded"

Write-Host ">>> Decompiling base APK with apktool -s (preserving raw DEX byte-for-byte)..."
& $javaExe -jar $apktoolJar d -s $baseApk -o $decodeDir -f

$manifestPath = Join-Path $decodeDir "AndroidManifest.xml"
if (Test-Path $manifestPath) {
    Write-Host ">>> Inserindo permissao RECORD_AUDIO e MODIFY_AUDIO_SETTINGS no AndroidManifest..."
    $manifestXml = [IO.File]::ReadAllText($manifestPath, [System.Text.Encoding]::UTF8)
    if ($manifestXml -notmatch "android.permission.RECORD_AUDIO") {
        $manifestXml = $manifestXml -replace '(<uses-permission android:name="android.permission.CAMERA"/>)', "`$1`r`n    <uses-permission android:name=`"android.permission.RECORD_AUDIO`"/>`r`n    <uses-permission android:name=`"android.permission.MODIFY_AUDIO_SETTINGS`"/>"
        [IO.File]::WriteAllText($manifestPath, $manifestXml, [System.Text.Encoding]::UTF8)
        Write-Host ">>> Permissoes de audio injetadas com sucesso no manifesto."
    } else {
        Write-Host ">>> Permissoes de audio ja presentes no manifesto."
    }
}

Write-Host ">>> Atualizando index.html e imagens nos assets do APK..."
$destHtml = Join-Path $decodeDir "assets\public\index.html"
Copy-Item (Join-Path $projectRoot "docs\index.html") $destHtml -Force

$logoFile = Join-Path $projectRoot "docs\logo.png"
if (Test-Path $logoFile) {
    Copy-Item $logoFile (Join-Path $decodeDir "assets\public\logo.png") -Force
}
$favFile = Join-Path $projectRoot "docs\favicon.png"
if (Test-Path $favFile) {
    Copy-Item $favFile (Join-Path $decodeDir "assets\public\favicon.png") -Force
}

Write-Host ">>> Atualizando icones do aplicativo em res/mipmap-*..."
$resMipmaps = Get-ChildItem -Path (Join-Path $projectRoot "mobile\res_icons") -Directory
foreach ($mDir in $resMipmaps) {
    $targetRes = Join-Path $decodeDir "res\$($mDir.Name)"
    if (Test-Path $targetRes) {
        Copy-Item (Join-Path $mDir.FullName "*") $targetRes -Force
        Write-Host "    Icones injetados com sucesso em res\$($mDir.Name)"
    }
}

# Remover qualquer APK aninhado caso exista
$nestedApk = Join-Path $decodeDir "assets\public\sinergia.apk"
if (Test-Path $nestedApk) { Remove-Item $nestedApk -Force }

$builtApk = Join-Path $work "sinergia_built.apk"
Write-Host ">>> Empacotando APK com apktool (mantendo classes.dex intactos)..."
& $javaExe -jar $apktoolJar b $decodeDir -o $builtApk

Write-Host ">>> Assinando com uber-apk-signer (v1, v2, v3 + zipalign alinhado a 4 bytes)..."
& $javaExe -jar $signerJar --apks $builtApk -o $work --allowResign

$signedApks = Get-ChildItem -Path $work -Filter "sinergia_built-aligned-debugSigned.apk"
if ($signedApks.Count -eq 0) {
    $signedApks = Get-ChildItem -Path $work -Filter "*-aligned-debugSigned.apk"
}
if ($signedApks.Count -eq 0) {
    throw "Signing failed! No signed APK generated."
}

$finalApk = $signedApks[0].FullName
Write-Host ">>> Signed APK created: $finalApk (Size: $((Get-Item $finalApk).Length) bytes)"

# Atualizar as copias no repositorio
Copy-Item $finalApk $baseApk -Force
$docsApk = Join-Path $projectRoot "docs\sinergia.apk"
Copy-Item $finalApk $docsApk -Force
Write-Host ">>> Updated $baseApk e $docsApk"

# Checar conexao com celular via ADB
Write-Host ">>> Checking ADB devices..."
$deviceLines = & $adbExe devices | Where-Object { $_ -match "\S" -and $_ -notmatch "List of devices attached" -and $_ -notmatch "daemon" }
Write-Host ($deviceLines -join "`n")

$deviceIds = @()
foreach ($line in $deviceLines) {
    if ($line -match "^([^\s]+)\s+device") {
        $deviceIds += $matches[1]
    }
}

if ($deviceIds.Count -eq 0) {
    Write-Warning "Nenhum celular/emulador detectado pelo ADB!"
    Write-Host ">>> APK compilado e disponivel em: $finalApk"
    return
}

Write-Host ">>> $($deviceIds.Count) dispositivo(s) detectado(s): $($deviceIds -join ', ')"

foreach ($dev in $deviceIds) {
    Write-Host ">>> Instalando no dispositivo $dev..."
    $ErrorActionPreference = "Continue"
    $res = & $adbExe -s $dev install -r $finalApk 2>&1
    $ErrorActionPreference = "Stop"
    Write-Host $res

    if ($res -match "INSTALL_FAILED_UPDATE_INCOMPATIBLE" -or $res -match "signatures do not match") {
        Write-Host ">>> Reinstalando com limpeza previa em $dev..."
        & $adbExe -s $dev uninstall com.sinergia.app
        & $adbExe -s $dev install $finalApk
    }

    Write-Host ">>> Concedendo permissoes de microfone e camera em $dev..."
    & $adbExe -s $dev shell pm grant com.sinergia.app android.permission.RECORD_AUDIO 2>&1 | Out-Null
    & $adbExe -s $dev shell pm grant com.sinergia.app android.permission.CAMERA 2>&1 | Out-Null

    Write-Host ">>> Iniciando aplicativo no celular $dev..."
    & $adbExe -s $dev shell am force-stop com.sinergia.app
    & $adbExe -s $dev shell am start -n com.sinergia.app/.MainActivity
}

Write-Host ">>> SUCESSO! Aplicativo atualizado e aberto em todos os $($deviceIds.Count) celulares conectados."
