@echo off
setlocal EnableExtensions DisableDelayedExpansion
cd /d "%~dp0"
rem Optional portable Node downloaded from nodejs.org; never installed automatically.
if exist ".local\tools\node-v24.22.1-win-x64\node.exe" set "PATH=%CD%\.local\tools\node-v24.22.1-win-x64;%PATH%"
where.exe /q node.exe || (
  echo Node.js not found. See README.md for Node.js 24.22.1 setup.
  if not defined QUIZFLOW_NO_PAUSE pause
  exit /b 1
)
node.exe tools/launch.mjs %*
set "RESULT=%ERRORLEVEL%"
if not "%RESULT%"=="0" if not defined QUIZFLOW_NO_PAUSE pause
exit /b %RESULT%
