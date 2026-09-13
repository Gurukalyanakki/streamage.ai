@echo off
cd /d "%~dp0"

echo ===================================================
echo   Starting Streamage Backend and Frontend...
echo ===================================================

:: 1. Launch Backend (FastAPI) in a separate window
start "Streamage - Backend (Port 8000)" /D "%~dp0backend" cmd /k python run.py

:: 2. Launch Frontend (Vite) in a separate window
start "Streamage - Frontend (Port 5173)" /D "%~dp0frontend" cmd /k npm run dev

:: 3. Wait 3 seconds and open browser safely
ping 127.0.0.1 -n 4 >nul
start http://localhost:5173

echo.
echo Both servers are now running in separate windows!
echo Backend:  http://127.0.0.1:8000
echo Frontend: http://localhost:5173
echo.
pause

