@echo off
setlocal

echo Encerrando Athenas Desktop / Vite / Cargo...

for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":1420" ^| findstr "LISTENING"') do (
  echo Matando processo na porta 1420: PID %%a
  taskkill /PID %%a /F >nul 2>&1
)

for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":1421" ^| findstr "LISTENING"') do (
  echo Matando processo na porta 1421: PID %%a
  taskkill /PID %%a /F >nul 2>&1
)

taskkill /IM athenas-desktop.exe /F >nul 2>&1
taskkill /IM cargo.exe /F >nul 2>&1
taskkill /IM rustc.exe /F >nul 2>&1

echo Pronto.
