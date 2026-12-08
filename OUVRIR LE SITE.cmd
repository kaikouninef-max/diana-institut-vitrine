@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js n'est pas installe : la reservation en ligne ne peut pas fonctionner.
  echo Installez Node.js 22 ou plus recent depuis https://nodejs.org puis relancez.
  echo Ouverture de la vitrine seule...
  start "" "%~dp0dist\index.html"
  pause
  exit /b
)
echo Demarrage du site Diana (fermez cette fenetre pour l'arreter)...
start "" "http://127.0.0.1:4173/"
node server.mjs
pause
