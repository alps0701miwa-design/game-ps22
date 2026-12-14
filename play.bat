@echo off
cd /d "%~dp0"
echo Starting PRIPYAT 1986 PS2 Playable Demo at http://localhost:8765 ...
start "" "http://localhost:8765"
python -m http.server 8765
