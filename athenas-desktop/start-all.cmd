@echo off
setlocal

echo === Parando instancias antigas ===
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":3000" ^| findstr "LISTENING"') do taskkill /PID %%a /F >nul 2>&1
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":1420" ^| findstr "LISTENING"') do taskkill /PID %%a /F >nul 2>&1
taskkill /IM athenas-desktop.exe /F >nul 2>&1

echo === PostgreSQL ===
docker start nexus-db >nul 2>&1
timeout /t 3 /nobreak >nul

echo === Nexus AI (porta 3000) ===
start "Nexus AI" cmd /k "cd /d c:\Projetos\IA\nexus-ai && npm run dev"

timeout /t 8 /nobreak >nul

echo === Athenas Desktop ===
cd /d "%~dp0"
call "%~dp0dev-tauri.cmd"
