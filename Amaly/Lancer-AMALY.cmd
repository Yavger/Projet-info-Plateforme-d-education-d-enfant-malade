@echo off
setlocal
cd /d "%~dp0"
title AMALY - Demonstration
set "AMALY_NODE=node"
if exist "%ProgramFiles%\nodejs\node.exe" set "AMALY_NODE=%ProgramFiles%\nodejs\node.exe"
"%AMALY_NODE%" -e "process.exit(Number(process.versions.node.split('.')[0]) >= 24 ? 0 : 1)" >nul 2>&1
if errorlevel 1 (
  echo Installez Node.js 26 LTS pour Windows, puis relancez AMALY.
  echo https://nodejs.org/fr/download
  pause
  exit /b 1
)
echo Ouverture de la demonstration AMALY...
"%AMALY_NODE%" "amaly-react\lancer-amaly.mjs"
if errorlevel 1 (
  pause
  exit /b 1
)
endlocal
