const fs = require('fs');
const path = require('path');

const targetFile = path.resolve('scripts/build-apk.ps1');
let content = fs.readFileSync(targetFile, 'utf8').replace(/\r\n/g, '\n');

const startStr = '# Checar conexao com celular via ADB';
const startIndex = content.indexOf(startStr);

if (startIndex === -1) {
  console.error('Start string not found!');
  process.exit(1);
}

const replacement = `# Checar conexao com celular via ADB
Write-Host ">>> Checking ADB devices..."
$deviceLines = & $adbExe devices | Where-Object { $_ -match "\\S" -and $_ -notmatch "List of devices attached" -and $_ -notmatch "daemon" }
Write-Host ($deviceLines -join "\`n")

$deviceIds = @()
foreach ($line in $deviceLines) {
    if ($line -match "^([^\\s]+)\\s+device") {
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
`;

content = content.slice(0, startIndex) + replacement;
fs.writeFileSync(targetFile, content.replace(/\n/g, '\r\n'), 'utf8');
console.log('Successfully updated build-apk.ps1 with multi-device support!');
