@echo off
cd /d "%~dp0"
powershell.exe -NoProfile -Command "$ErrorActionPreference='Stop'; $listener=Get-NetTCPConnection -State Listen -LocalAddress 127.0.0.1 -LocalPort 8768 -ErrorAction SilentlyContinue; if($listener){$proc=Get-CimInstance Win32_Process -Filter ('ProcessId='+$listener.OwningProcess); $script=(Resolve-Path .\start_8768.py).Path; if(-not $proc.CommandLine.Contains($script)){throw 'Port 8768 is already in use. Close the existing server first.'}; Stop-Process -Id $listener.OwningProcess; Start-Sleep -Seconds 1}"
if errorlevel 1 goto done
python "%cd%\start_8768.py"
:done
pause
