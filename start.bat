@echo off
rem Starts the Data Analysis Tool on this computer only (127.0.0.1) and opens it in the browser.
rem Your data never leaves this computer. Close this window to stop the tool.
cd /d "%~dp0"
set PORT=8765
set URL=http://127.0.0.1:%PORT%/
where py >nul 2>nul
if %errorlevel%==0 (set PY=py) else (set PY=python)
%PY% --version >nul 2>nul
if errorlevel 1 (
  echo Python 3 is needed to start the tool. Please install it from https://www.python.org/ and try again.
  pause
  exit /b 1
)
echo Starting the Data Analysis Tool at %URL%
echo Keep this window open while you use the tool. Close it to stop.
start "server" /b %PY% -m http.server %PORT% --bind 127.0.0.1
timeout /t 2 /nobreak >nul
start "" "%URL%"
echo.
echo The tool is running. Close this window when you are finished.
pause >nul
