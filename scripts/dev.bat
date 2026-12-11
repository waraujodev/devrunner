@echo off
rem Sobe o DevRunner em modo dev (Electron + backend + ng serve).
rem Instala as dependencias na primeira vez, se faltarem.
cd /d "%~dp0.."

if not exist node_modules (
    call npm install || goto erro
)
if not exist frontend\node_modules (
    call npm install --prefix frontend || goto erro
)

call npm run dev || goto erro
exit /b 0

:erro
echo.
echo Falha ao subir o modo dev.
pause
exit /b 1
