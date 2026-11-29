@echo off
setlocal
cd /d "%~dp0"
if not exist ".venv\\Scripts\\python.exe" (
  py -3.11 -m venv .venv
  if errorlevel 1 goto :error
)
call ".venv\\Scripts\\activate.bat"
python -m pip install --upgrade pip
if errorlevel 1 goto :error
python -m pip install -e .
if errorlevel 1 goto :error
python -m sovarion.main
if errorlevel 1 goto :error
goto :eof
:error
echo SOVARION setup or launch failed. Check that Python 3.11+ is installed and internet is available for first-time dependencies.
pause
exit /b 1
