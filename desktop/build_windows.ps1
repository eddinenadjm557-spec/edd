$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot
py -3.11 -m venv .venv
. .\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
python -m pip install -e ".[build]"
python -m unittest discover -s tests -v
python -m PyInstaller --noconfirm --clean --windowed --name SOVARION --paths . --collect-all panda3d --collect-all direct sovarion/main.py
Write-Host "Build complete: desktop\dist\SOVARION\SOVARION.exe"
