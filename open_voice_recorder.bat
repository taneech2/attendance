@echo off
rem Voice recorder - double-click to open
cd /d "%~dp0"
rem start the local server in the background (no window); it keeps running after this window closes
powershell -NoProfile -Command "if (-not (Get-NetTCPConnection -LocalPort 5555 -State Listen -ErrorAction SilentlyContinue)) { Start-Process -WindowStyle Hidden -FilePath 'C:\Users\tanee\AppData\Local\Programs\Python\Python314\pythonw.exe' -ArgumentList 'serve.py','5555' -WorkingDirectory (Get-Location).Path }"
timeout /t 2 /nobreak >nul
rem open in Chrome (same browser as AI Studio / YouTube, so "silent record" can pick those tabs); fall back to Edge
set "CHROME=C:\Program Files\Google\Chrome\Application\chrome.exe"
if exist "%CHROME%" (
  start "" "%CHROME%" --app=http://localhost:5555/voice-recorder.html --window-size=820,900
) else (
  start "" "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" --app=http://localhost:5555/voice-recorder.html --window-size=820,900
)
