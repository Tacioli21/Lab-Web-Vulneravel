@echo off
title Padaria Pao Quente - modo VULNERAVEL
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js nao encontrado. Instale em https://nodejs.org & pause & exit /b)
echo.
echo  Abrindo o laboratorio no navegador...
echo  Para DESLIGAR o site, feche esta janela.
start "" cmd /c "timeout /t 2 >nul & start http://127.0.0.1:3000"
node server.mjs
pause
