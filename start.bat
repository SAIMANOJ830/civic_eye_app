@echo off
echo Starting CivicEye Backend...
start cmd /k "cd c:\iomp\backend && uvicorn app.main:app --port 8000"

echo Starting CivicEye Frontend...
start cmd /k "cd c:\iomp\frontend && npm run dev"

echo.
echo Both servers have been launched in separate windows!
echo Once they start, open your browser and go to http://localhost:5173
echo Close the black terminal windows to stop the servers.
pause
