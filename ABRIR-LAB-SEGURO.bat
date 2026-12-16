@echo off
title Padaria Pao Quente - modo SEGURO
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js nao encontrado. Instale em https://nodejs.org & pause & exit /b)
echo.
echo  Abrindo o laboratorio (modo SEGURO) no navegador...
echo  Para DESLIGAR o site, feche esta janela.
start "" cmd /c "timeout /t 2 >nul & start http://127.0.0.1:3001"
set PORTA=3001
node server.mjs --seguro
pause
