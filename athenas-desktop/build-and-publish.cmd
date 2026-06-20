@echo off
setlocal
cd /d "%~dp0"

set DEST=..\nexus-ai\public\downloads
if not exist "%DEST%" mkdir "%DEST%"

echo Building Athenas Desktop (Client)...
call npm run tauri:build:client
if errorlevel 1 exit /b 1
for %%F in ("src-tauri\target\release\bundle\nsis\*.exe") do (
  copy /Y "%%F" "%DEST%\Athenas-Desktop-Setup.exe"
  goto :mother
)

:mother
echo Building Athenas Nexus (Mother)...
call npm run tauri:build:mother
if errorlevel 1 exit /b 1
for %%F in ("src-tauri\target\release\bundle\nsis\*.exe") do (
  copy /Y "%%F" "%DEST%\Athenas-Nexus-Setup.exe"
  goto :done
)

:done
echo.
echo Instaladores copiados para nexus-ai/public/downloads/
dir "%DEST%\*.exe" 2>nul
