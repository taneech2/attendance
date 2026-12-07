@echo off
rem Voice recorder - double-click to open
cd /d "%~dp0"
rem start the local server in the background (no window); it keeps running after this window closes
powershell -NoProfile -Command "if (-not (Get-NetTCPConnection -LocalPort 5555 -State Listen -ErrorAction SilentlyContinue)) { Start-Process -WindowStyle Hidden -FilePath 'C:\Users\tanee\AppData\Local\Programs\Python\Python314\pythonw.exe' -ArgumentList 'serve.py','5555' -WorkingDirectory (Get-Location).Path }"
timeout /t 2 /nobreak >nul
start "" "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" --app=http://localhost:5555/voice-recorder.html --window-size=820,900
