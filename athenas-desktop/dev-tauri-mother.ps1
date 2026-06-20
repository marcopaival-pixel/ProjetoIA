# Inicializa ambiente MSVC + roda Tauri dev para IA MÃE
$vcvars = 'C:\Program Files (x86)\Microsoft Visual Studio\2022\BuildTools\VC\Auxiliary\Build\vcvars64.bat'
if (-not (Test-Path $vcvars)) {
  Write-Error "Visual Studio Build Tools nao encontrado. Instale com C++ workload."
  exit 1
}

$projectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
cmd.exe /c "`"$vcvars`" && set PATH=%USERPROFILE%\.cargo\bin;%PATH% && cd /d `"$projectRoot`" && npm run tauri:dev:mother"
