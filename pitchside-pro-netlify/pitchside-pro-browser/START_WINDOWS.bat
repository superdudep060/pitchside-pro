@echo off
cd /d "%~dp0"
title PITCHSIDE PRO Launcher
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is required. Install the LTS version from https://nodejs.org/ and run this file again.
  pause
  exit /b 1
)
if not exist node_modules (
  echo Installing PITCHSIDE PRO dependencies for the first time...
  call npm install
  if errorlevel 1 (echo Dependency installation failed.& pause & exit /b 1)
)
start "PITCHSIDE PRO Server" cmd /k "cd /d "%~dp0" && npm run dev"
timeout /t 3 /nobreak >nul
start "" http://127.0.0.1:5173
