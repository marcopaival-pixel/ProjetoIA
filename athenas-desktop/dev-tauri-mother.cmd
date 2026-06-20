@echo off
setlocal

set "VCVARS=C:\Program Files (x86)\Microsoft Visual Studio\2022\BuildTools\VC\Auxiliary\Build\vcvars64.bat"
if not exist "%VCVARS%" (
  echo Visual Studio Build Tools nao encontrado.
  echo Instale: winget install Microsoft.VisualStudio.2022.BuildTools --override "--wait --passive --add Microsoft.VisualStudio.Workload.VCTools --includeRecommended"
  exit /b 1
)

cd /d "%~dp0"

call "%~dp0stop-tauri.cmd"

timeout /t 2 /nobreak >nul

call "%VCVARS%"
set "PATH=%USERPROFILE%\.cargo\bin;%PATH%"
npm run tauri:dev:mother
