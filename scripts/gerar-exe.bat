@echo off
rem Gera os executaveis (instalador e portable) na pasta release\ para testar antes de publicar.
cd /d "%~dp0.."

if not exist node_modules (
    call npm install || goto erro
)
if not exist frontend\node_modules (
    call npm install --prefix frontend || goto erro
)

call npm run dist || goto erro
echo.
echo Executaveis gerados em release\
start "" "%cd%\release"
pause
exit /b 0

:erro
echo.
echo Falha ao gerar os executaveis.
pause
exit /b 1
