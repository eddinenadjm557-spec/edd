# SOVARION — Python Windows Desktop Rebuild

This is a new standalone Python application on a separate Git branch. The original browser-game files are preserved and untouched.

## Technology
- Python 3.11+
- Panda3D for the real-time 3D desktop window, camera, lighting and globe scene
- Pillow for a locally generated stylized Earth texture
- Python dataclasses, JSON campaign persistence, simulation rules and unit tests
- PyInstaller for Windows executable packaging

## Quick start on Windows
Double-click `run_windows.bat`. On first launch it creates a virtual environment, installs Python dependencies and opens the game. An internet connection is required for the first dependency installation.

## Run from source
Open PowerShell in this folder:

```powershell
py -3.11 -m venv .venv
. .\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
python -m pip install -e ".[build]"
python -m sovarion.main
```

The campaign save is written to saves/campaign.json. Press F5 to save, Space to advance one day, drag the globe to rotate and use the mouse wheel to zoom.

## Build Windows executable
Run:

```powershell
.\build_windows.ps1
```

PyInstaller creates an onedir build in dist/SOVARION/. This packaging mode is preferable for Panda3D resources. It has not yet been built on a Windows runner.

## Implemented desktop foundation
- Panda3D window with a 3D sphere, stylized local Earth texture, lighting, stars and latitude/longitude grid.
- Selectable 24-nation campaign roster and curated location dropdown.
- Treasury, GDP sandbox model, stability, approval, readiness, industry, energy, food and election countdown.
- Policy actions, bilateral treaty records, research projects and daily AI progression.
- Land, air and naval formation recruitment, travel orders with great-circle movement, supply drain and abstract engagement resolution.
- Versioned JSON campaign saves with atomic file replacement.
- Headless simulation mode and unit tests for core rules.

## Honest limitations
The Earth texture is a generated stylized illustration, not satellite imagery or a verified political map. The current roster contains 24 curated nations, not all 195 sovereign states. City, port and airport coordinates are approximate gameplay markers. Province/wilaya polygon boundaries, verified geographic datasets, real road/rail/sea lanes, terrain-aware pathfinding, detailed military models, multiplayer, cloud saves, audio, campaign missions and a native 4K asset pipeline are not included yet. Economic, political and military values are fictional gameplay rules, not real-world statistics or commands.

This is the first Python desktop foundation, not a finished commercial AAA title. The next milestones are validated world GIS data, full country coverage and regional layers, production art/audio, deeper tested simulation, Windows packaging and device performance profiling.
