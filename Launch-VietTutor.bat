@echo off
cd /d "%~dp0"
echo Starting VietTutor AI on Windows...
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0server.ps1"
