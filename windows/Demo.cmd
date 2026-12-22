@echo off
rem Double-clic : ouvre la demonstration, avec des donnees inventees. Rien n est installe.
cd /d "%~dp0"
start "" cmd /c "ping -n 6 127.0.0.1 >nul & start http://localhost:3000"
node.exe server\demo.ts
pause
